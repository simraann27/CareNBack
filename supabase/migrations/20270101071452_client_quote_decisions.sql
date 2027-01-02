-- A portal offer freezes the version and itemized terms the client sees.
create table private.quote_offers (
  quote_id uuid primary key references public.quotes(id),
  revision uuid not null default gen_random_uuid(),
  items jsonb not null,
  decision text check(decision in ('accepted','rejected')),
  decided_at timestamptz,
  reason text,
  invoice_id uuid unique references public.invoices(id)
);
alter table private.quote_offers enable row level security;
revoke all on private.quote_offers from public,anon,authenticated;

create function private.publish_quote(_quote uuid) returns void
language plpgsql security definer set search_path='' as $$
declare q public.quotes; lines jsonb; agency bigint; estimates bigint;
begin
  if not private.has_role('agency_admin') then raise exception 'Active administrator required'; end if;
  select * into q from public.quotes where id=_quote and status='draft' for update;
  if not found or q.client_profile_id=auth.uid() or q.valid_until<current_date or q.version<1 or not exists(
    select from public.cases where id=q.case_id and client_profile_id=q.client_profile_id
  ) then raise exception 'Choose a current draft for the correct client'; end if;
  select jsonb_agg(jsonb_build_object('label',description,'bucket',cost_bucket,
    'quantity',quantity,'amount',quantity*unit_amount_cents) order by sort_order,id),
    coalesce(sum(quantity*unit_amount_cents) filter(where cost_bucket='agency_fee'),0),
    coalesce(sum(quantity*unit_amount_cents) filter(where cost_bucket='third_party_estimate'),0)
    into lines,agency,estimates from public.quote_items where quote_id=q.id;
  if agency<=0 or exists(select from public.quote_items where quote_id=q.id and
    (btrim(description)='' or quantity*unit_amount_cents<>line_total_cents)) then
    raise exception 'Provide valid itemized charges including an agency fee'; end if;
  update public.quotes set agency_fee_total_cents=agency,third_party_estimate_cents=estimates,
    grand_total_cents=agency+estimates,status='pending',sent_at=now(),sent_channel='portal',
    delivery_status='logged_internal' where id=q.id;
  insert into private.quote_offers(quote_id,items) values(q.id,lines);
  perform private.record_audit('quote.shared','quote',q.id::text,'Quote available in client portal');
end $$;

-- Prevent stale approvals and the legacy admin approval RPC from changing an offer.
create function private.lock_offer() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if exists(select from private.quote_offers where quote_id=old.id) and
    ((new.notes,new.sent_channel,new.created_by,new.case_id,new.client_profile_id,new.version,new.currency,new.valid_until,new.agency_fee_total_cents,
      new.third_party_estimate_cents,new.grand_total_cents,new.quote_number)
     is distinct from (old.notes,old.sent_channel,old.created_by,old.case_id,old.client_profile_id,old.version,old.currency,old.valid_until,
      old.agency_fee_total_cents,old.third_party_estimate_cents,old.grand_total_cents,old.quote_number)
     or new.status is distinct from (select coalesce(decision,'pending') from private.quote_offers where quote_id=old.id))
    then raise exception 'Portal quote terms and client decisions are locked'; end if;
  return new;
end $$;
create trigger lock_portal_quote before update on public.quotes for each row execute function private.lock_offer();

create function private.review_quote(_quote uuid,_revision uuid,_choice text,_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare q public.quotes; offer private.quote_offers; inv public.invoices;
begin
  select * into q from public.quotes where id=_quote and (client_profile_id=auth.uid() and private.has_role('client')
    or private.has_role('agency_admin')) for update;
  if not found then raise exception 'Quote unavailable'; end if;
  select * into offer from private.quote_offers where quote_id=q.id;
  if not found then raise exception 'Quote unavailable'; end if;
  if _choice='view' then
    return jsonb_build_object('revision',offer.revision,'items',offer.items,'decision',offer.decision,'terms',q.notes,
      'reason',offer.reason,'decided',offer.decided_at,'expired',coalesce(q.valid_until<current_date,false),
      'caseNumber',(select case_number from public.cases where id=q.case_id and client_profile_id=q.client_profile_id),
      'invoice',(select invoice_number from public.invoices where id=offer.invoice_id));
  end if;
  if q.client_profile_id<>auth.uid() or not private.has_role('client') or q.created_by=auth.uid()
    or _choice is null or _choice not in ('accepted','rejected') or _revision is distinct from offer.revision
    or q.status<>'pending' or offer.decision is not null or q.valid_until<current_date
    or length(coalesce(_reason,''))>500
    or not exists(select from public.cases where id=q.case_id and client_profile_id=auth.uid())
    then raise exception 'Quote is no longer available for this decision'; end if;
  if _choice='accepted' then
    if exists(select from public.invoices where quote_id=q.id) then raise exception 'Invoice already exists'; end if;
    insert into public.invoices(quote_id,case_id,client_profile_id,currency,agency_fee_amount_cents,
      third_party_amount_cents,created_by)
      values(q.id,q.case_id,q.client_profile_id,q.currency,q.agency_fee_total_cents,0,auth.uid())
      returning * into inv;
  end if;
  update private.quote_offers set decision=_choice,decided_at=now(),invoice_id=inv.id,
    reason=case when _choice='rejected' then nullif(btrim(_reason),'') end where quote_id=q.id;
  update public.quotes set status=_choice,client_approved_at=case when _choice='accepted' then now() end
    where id=q.id;
  perform private.record_audit('quote.'||_choice,'quote',q.id::text,'Client reviewed quote',
    jsonb_build_object('version',q.version,'invoice_id',inv.id));
  return jsonb_build_object('decision',_choice,'invoice',inv.invoice_number);
end $$;

create function public.publish_quote(_quote uuid) returns void language sql security invoker set search_path=''
as $$ select private.publish_quote(_quote) $$;
create function public.review_quote(_quote uuid,_revision uuid default null,_choice text default 'view',_reason text default null)
returns jsonb language sql security invoker set search_path=''
as $$ select private.review_quote(_quote,_revision,_choice,_reason) $$;
revoke all on function private.lock_offer(),private.publish_quote(uuid),public.publish_quote(uuid),
 private.review_quote(uuid,uuid,text,text),public.review_quote(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function private.publish_quote(uuid),public.publish_quote(uuid),
 private.review_quote(uuid,uuid,text,text),public.review_quote(uuid,uuid,text,text) to authenticated;
