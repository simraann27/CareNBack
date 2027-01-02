-- Staff records verified, external transactions here. Stripe tests never use these functions.
create index invoices_client_history on public.invoices(client_profile_id, issued_at desc, id desc);
create index invoices_quote_lookup on public.invoices(quote_id);
create index payments_client_history on public.payments(client_profile_id, created_at desc, id desc);
create index refunds_payment_lookup on public.refunds(payment_id, status);
create index refunds_invoice_lookup on public.refunds(invoice_id);

-- Fail on existing duplicates instead of silently modifying financial records.
create unique index payments_settled_reference on public.payments(btrim(external_reference))
  where status in ('succeeded','partially_refunded','refunded');
create unique index refunds_settled_reference on public.refunds(btrim(external_refund_ref))
  where status = 'processed';

revoke insert, update, delete on public.payments from authenticated;
revoke update, delete on public.refunds from authenticated;
revoke update, delete on public.invoices from authenticated;

create function private.record_invoice_payment(_invoice uuid, _entry jsonb)
returns public.payments language plpgsql security definer set search_path = '' as $$
declare
  inv public.invoices;
  p public.payments;
  cents bigint := (_entry->>'amount')::bigint;
  outcome text := _entry->>'status';
  scope text := _entry->>'scope';
  source text := coalesce(_entry->>'verification','unverified');
  target bigint;
  applied bigint;
begin
  if not private.has_role('agency_admin') then raise exception 'Admin required' using errcode='42501'; end if;
  select * into strict inv from public.invoices where id=_invoice for update;
  if _entry ? 'previous' and inv.amount_paid_cents is distinct from (_entry->>'previous')::bigint then
    raise exception 'Invoice changed. Refresh the balance before recording payment.';
  end if;
  if inv.status not in ('issued','overdue','partially_paid') or inv.currency <> 'USD'
    or cents is null or cents <= 0 or outcome not in ('pending','failed','succeeded')
    or source not in ('unverified','bank_reconciled','manual_override')
    or (outcome='succeeded' and source='unverified') then
    raise exception 'Invalid invoice, amount or verification';
  end if;
  target := case when scope='agency_fee' then inv.agency_fee_amount_cents else inv.third_party_amount_cents end;
  if outcome='succeeded' then
    select coalesce(sum(t.amount_cents - coalesce((
      select sum(r.amount_cents) from public.refunds r where r.payment_id=t.id and r.status='processed'
    ),0)),0) into applied from public.payments t
      where t.invoice_id=inv.id and t.payment_scope=scope and t.status in ('succeeded','partially_refunded');
    if cents > target-applied or cents > inv.agency_fee_amount_cents+inv.third_party_amount_cents-inv.amount_paid_cents then
      raise exception 'Payment exceeds remaining balance';
    end if;
  end if;
  insert into public.payments(invoice_id,case_id,client_profile_id,payment_scope,payment_method_label,
    provider_name,external_reference,receipt_number,amount_cents,status,verification_source,verified_at,
    failure_reason,recorded_by)
  values(inv.id,inv.case_id,inv.client_profile_id,scope,_entry->>'method',_entry->>'provider',
    nullif(btrim(_entry->>'reference'),''),_entry->>'receipt',cents,outcome,source,
    case when source <> 'unverified' then now() end,
    case when outcome='failed' then _entry->>'reason' end,auth.uid()) returning * into p;
  if outcome='succeeded' then
    update public.invoices set amount_paid_cents=amount_paid_cents+cents,
      status=case when amount_paid_cents+cents=agency_fee_amount_cents+third_party_amount_cents
        then 'paid' else 'partially_paid' end where id=inv.id;
  end if;
  perform private.record_audit('payment.recorded_'||outcome,'payment',p.id::text,'Recorded external payment',
    jsonb_build_object('amount',cents,'invoice_id',inv.id,'verification',source),'security');
  return p;
end $$;

create function public.record_invoice_payment(_invoice uuid, _entry jsonb) returns public.payments
language sql security invoker set search_path = '' as $$
  select private.record_invoice_payment(_invoice,_entry)
$$;
revoke all on function private.record_invoice_payment(uuid,jsonb), public.record_invoice_payment(uuid,jsonb) from public,anon;
grant execute on function private.record_invoice_payment(uuid,jsonb), public.record_invoice_payment(uuid,jsonb) to authenticated;

create function private.validate_refund_request() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.payments;
begin
  if not private.has_role('agency_admin') then raise exception 'Admin required' using errcode='42501'; end if;
  select * into strict p from public.payments where id=new.payment_id for update;
  if new.status <> 'requested' or p.status not in ('succeeded','partially_refunded')
    or new.invoice_id is distinct from p.invoice_id or new.currency <> p.currency
    or new.amount_cents > p.amount_cents - (select coalesce(sum(amount_cents),0) from public.refunds
      where payment_id=p.id and status <> 'rejected') then
    raise exception 'Invalid refund or amount exceeds available payment';
  end if;
  new.requested_by := auth.uid();
  new.external_refund_ref := null;
  new.reviewed_at := null;
  new.reviewed_by := null;
  return new;
end $$;
create trigger validate_refund_request before insert on public.refunds
  for each row execute function private.validate_refund_request();

create or replace function public.review_refund_request(
  _refund_id uuid, _status text, _external_refund_ref text default null, _notes text default null
) returns public.refunds language plpgsql security definer set search_path = '' as $$
declare r public.refunds; p public.payments; total bigint;
begin
  if not private.has_role('agency_admin') then raise exception 'Admin required' using errcode='42501'; end if;
  select * into strict r from public.refunds where id=_refund_id for update;
  if r.status in ('processed','rejected') or _status not in ('approved','rejected','processed')
    or (_status='approved' and r.status <> 'requested') then raise exception 'Invalid refund transition'; end if;
  if _status='processed' then
    if r.status <> 'approved' or nullif(btrim(_external_refund_ref),'') is null then
      raise exception 'Approval and refund reference required';
    end if;
    select * into strict p from public.payments where id=r.payment_id for update;
    select coalesce(sum(amount_cents),0)+r.amount_cents into total from public.refunds
      where payment_id=p.id and status='processed';
    if total>p.amount_cents or p.status not in ('succeeded','partially_refunded')
      or r.invoice_id is distinct from p.invoice_id or r.currency<>p.currency then
      raise exception 'Invalid refund balance';
    end if;
    update public.payments set status=case when total=amount_cents then 'refunded' else 'partially_refunded' end
      where id=p.id;
    if p.invoice_id is not null then
      update public.invoices set amount_paid_cents=amount_paid_cents-r.amount_cents,
        status=case when amount_paid_cents>r.amount_cents then 'partially_paid'
          when due_date<current_date then 'overdue' else 'issued' end
        where id=p.invoice_id and status <> 'void' and amount_paid_cents>=r.amount_cents;
      if not found then raise exception 'Invoice balance mismatch'; end if;
    end if;
  end if;
  update public.refunds set status=_status,review_notes=_notes,reviewed_by=auth.uid(),reviewed_at=now(),
    external_refund_ref=case when _status='processed' then btrim(_external_refund_ref) end
    where id=r.id returning * into r;
  perform private.record_audit('refund.'||_status,'refund',r.id::text,'Reviewed refund',
    jsonb_build_object('payment_id',r.payment_id,'amount',r.amount_cents),'security');
  return r;
end $$;
