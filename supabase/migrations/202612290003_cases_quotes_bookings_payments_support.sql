-- ============================================================================
-- Migration: 202612290003_cases_quotes_bookings_payments_support.sql
-- Purpose:   Client cases, notes/activity, quotes & items, invoices,
--            bookings/itinerary, payments & refunds (NO card/CVV storage!),
--            support inbox & messages, RLS policies, and transactional RPCs.
--
-- Prerequisites:
--   202612290001_admin_core_rbac_audit_staff.sql
--   202612290002_catalog_services_packages_providers.sql
-- ============================================================================

-- Sequences for human-readable operational references
create sequence if not exists public.case_number_seq start 1001;
create sequence if not exists public.quote_number_seq start 1001;
create sequence if not exists public.invoice_number_seq start 1001;
create sequence if not exists public.ticket_number_seq start 1001;

-- 1. Cases
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  case_number text not null unique default ('CB-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.case_number_seq')::text, 4, '0')),
  client_profile_id uuid not null references public.profiles (id) on delete restrict,
  package_id uuid references public.packages (id) on delete set null,
  assigned_staff_id uuid references public.admin_staff (id) on delete set null,
  title text not null,
  summary text,
  status text not null default 'new_contacted',
  priority text not null default 'normal',
  next_action text,
  next_action_due_at timestamptz,
  preferred_travel_dates text,
  destination_city text not null default 'Delhi NCR',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cases_status_check check (
    status in (
      'new_contacted', 'doctor_match_quote', 'approved_payment_due',
      'preparing_confirmed', 'in_india_returning', 'followup_completed',
      'on_hold', 'cancelled'
    )
  ),
  constraint cases_priority_check check (priority in ('low', 'normal', 'high', 'urgent'))
);

create index if not exists cases_status_idx on public.cases (status, updated_at desc);
create index if not exists cases_client_idx on public.cases (client_profile_id);
create index if not exists cases_staff_idx on public.cases (assigned_staff_id);

drop trigger if exists cases_set_updated_at on public.cases;
create trigger cases_set_updated_at before update on public.cases for each row execute function private.set_updated_at();

create table if not exists public.case_services (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  service_label text not null,
  status text not null default 'requested',
  notes text,
  created_at timestamptz not null default now(),
  constraint case_services_status_check check (status in ('requested', 'coordinating', 'confirmed', 'completed', 'cancelled'))
);

create table if not exists public.case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  visibility text not null default 'internal',
  body text not null,
  created_at timestamptz not null default now(),
  constraint case_notes_visibility_check check (visibility in ('internal', 'client_visible'))
);

create index if not exists case_notes_case_idx on public.case_notes (case_id, created_at desc);

create table if not exists public.case_activity (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists case_activity_case_idx on public.case_activity (case_id, created_at desc);

-- 2. Quotes & itemized lines (agency fee strictly separated from third-party estimates)
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique default ('QT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.quote_number_seq')::text, 4, '0')),
  case_id uuid not null references public.cases (id) on delete restrict,
  client_profile_id uuid not null references public.profiles (id) on delete restrict,
  version integer not null default 1,
  status text not null default 'draft',
  currency text not null default 'USD',
  agency_fee_total_cents bigint not null default 0,
  third_party_estimate_cents bigint not null default 0,
  grand_total_cents bigint not null default 0,
  valid_until date,
  sent_at timestamptz,
  sent_channel text,
  delivery_status text not null default 'not_sent',
  client_approved_at timestamptz,
  approval_notes text,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quotes_status_check check (status in ('draft', 'pending', 'accepted', 'rejected', 'expired')),
  constraint quotes_delivery_check check (delivery_status in ('not_sent', 'queued_no_provider', 'logged_internal', 'sent', 'failed')),
  constraint quotes_totals_check check (agency_fee_total_cents >= 0 and third_party_estimate_cents >= 0 and grand_total_cents >= 0)
);

create index if not exists quotes_status_idx on public.quotes (status, updated_at desc);
create index if not exists quotes_case_idx on public.quotes (case_id);

drop trigger if exists quotes_set_updated_at on public.quotes;
create trigger quotes_set_updated_at before update on public.quotes for each row execute function private.set_updated_at();

create table if not exists public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  cost_bucket text not null default 'agency_fee',
  item_type text not null default 'service',
  description text not null,
  quantity integer not null default 1,
  unit_amount_cents bigint not null default 0,
  line_total_cents bigint not null default 0,
  service_id uuid references public.services (id) on delete set null,
  package_id uuid references public.packages (id) on delete set null,
  provider_profile_id uuid references public.provider_profiles (id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint quote_items_bucket_check check (cost_bucket in ('agency_fee', 'third_party_estimate')),
  constraint quote_items_type_check check (
    item_type in ('package', 'service', 'addon', 'medical', 'medicine', 'flight', 'visa', 'hotel', 'transport', 'other')
  ),
  constraint quote_items_qty_check check (quantity >= 1),
  constraint quote_items_amount_check check (unit_amount_cents >= 0 and line_total_cents >= 0)
);

-- 3. Invoices
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default ('INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 4, '0')),
  quote_id uuid not null references public.quotes (id) on delete restrict,
  case_id uuid not null references public.cases (id) on delete restrict,
  client_profile_id uuid not null references public.profiles (id) on delete restrict,
  currency text not null default 'USD',
  agency_fee_amount_cents bigint not null default 0,
  third_party_amount_cents bigint not null default 0,
  deposit_required_cents bigint not null default 0,
  amount_paid_cents bigint not null default 0,
  status text not null default 'issued',
  issued_at timestamptz not null default now(),
  due_date date,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_status_check check (status in ('issued', 'partially_paid', 'paid', 'void', 'overdue')),
  constraint invoices_amounts_check check (
    agency_fee_amount_cents >= 0 and third_party_amount_cents >= 0 and
    deposit_required_cents >= 0 and amount_paid_cents >= 0
  )
);

drop trigger if exists invoices_set_updated_at on public.invoices;
create trigger invoices_set_updated_at before update on public.invoices for each row execute function private.set_updated_at();

-- 4. Bookings & Itinerary (strictly prevents marking confirmed without confirmation ref & timestamp)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases (id) on delete restrict,
  provider_profile_id uuid references public.provider_profiles (id) on delete set null,
  booking_type text not null,
  title text not null,
  status text not null default 'planned',
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  timezone text not null default 'Asia/Kolkata',
  address text,
  contact_name text,
  contact_phone text,
  confirmation_reference text,
  confirmed_at timestamptz,
  change_notes text,
  cancellation_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_type_check check (
    booking_type in ('doctor_appointment', 'hospital_visit', 'diagnostic_test', 'hotel', 'airport_transfer', 'local_transport', 'pharmacy', 'other')
  ),
  constraint bookings_status_check check (
    status in ('planned', 'pending_confirmation', 'confirmed', 'changed', 'completed', 'cancelled')
  ),
  constraint bookings_confirmation_required_check check (
    status <> 'confirmed' or (
      confirmation_reference is not null
      and length(btrim(confirmation_reference)) > 0
      and confirmed_at is not null
    )
  )
);

create index if not exists bookings_case_idx on public.bookings (case_id);
create index if not exists bookings_schedule_idx on public.bookings (scheduled_start asc) where status in ('planned', 'pending_confirmation', 'confirmed', 'changed');

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at before update on public.bookings for each row execute function private.set_updated_at();

-- 5. Payments & Refunds (NO card numbers, CVVs, or payment credentials!)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.invoices (id) on delete restrict,
  case_id uuid references public.cases (id) on delete restrict,
  client_profile_id uuid not null references public.profiles (id) on delete restrict,
  payment_scope text not null default 'agency_fee',
  payment_method_label text,
  provider_name text,
  external_reference text,
  receipt_number text,
  amount_cents bigint not null,
  currency text not null default 'USD',
  status text not null default 'pending',
  verification_source text not null default 'unverified',
  verified_at timestamptz,
  failure_reason text,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_amount_check check (amount_cents > 0),
  constraint payments_scope_check check (payment_scope in ('agency_fee', 'authorized_third_party')),
  constraint payments_status_check check (status in ('pending', 'succeeded', 'failed', 'refunded', 'partially_refunded')),
  constraint payments_verification_check check (
    verification_source in ('unverified', 'webhook_verified', 'bank_reconciled', 'manual_override')
  ),
  constraint payments_verified_required_check check (
    status <> 'succeeded' or (
      external_reference is not null
      and length(btrim(external_reference)) > 0
      and verification_source in ('webhook_verified', 'bank_reconciled', 'manual_override')
    )
  )
);

create index if not exists payments_status_idx on public.payments (status, created_at desc);
create index if not exists payments_invoice_idx on public.payments (invoice_id);

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at before update on public.payments for each row execute function private.set_updated_at();

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete restrict,
  invoice_id uuid references public.invoices (id) on delete restrict,
  amount_cents bigint not null,
  currency text not null default 'USD',
  reason text not null,
  status text not null default 'requested',
  external_refund_ref text,
  review_notes text,
  requested_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint refunds_amount_check check (amount_cents > 0),
  constraint refunds_status_check check (status in ('requested', 'approved', 'rejected', 'processed'))
);

drop trigger if exists refunds_set_updated_at on public.refunds;
create trigger refunds_set_updated_at before update on public.refunds for each row execute function private.set_updated_at();

-- 6. Support Inbox & Messages
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique default ('SUP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.ticket_number_seq')::text, 4, '0')),
  client_profile_id uuid references public.profiles (id) on delete set null,
  case_id uuid references public.cases (id) on delete set null,
  requester_name text not null,
  requester_email text,
  subject text not null,
  channel text not null default 'web_form',
  priority text not null default 'normal',
  status text not null default 'open',
  assigned_staff_id uuid references public.admin_staff (id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_tickets_channel_check check (channel in ('web_form', 'email', 'whatsapp', 'phone', 'portal')),
  constraint support_tickets_priority_check check (priority in ('low', 'normal', 'high', 'urgent')),
  constraint support_tickets_status_check check (status in ('open', 'in_progress', 'waiting_client', 'resolved', 'closed'))
);

create index if not exists support_tickets_status_idx on public.support_tickets (status, last_message_at desc);

drop trigger if exists support_tickets_set_updated_at on public.support_tickets;
create trigger support_tickets_set_updated_at before update on public.support_tickets for each row execute function private.set_updated_at();

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  sender_type text not null default 'staff',
  sender_id uuid references public.profiles (id) on delete set null,
  visibility text not null default 'public_reply',
  body text not null,
  delivery_channel text not null default 'internal',
  delivery_status text not null default 'logged_internal',
  created_at timestamptz not null default now(),
  constraint support_messages_sender_check check (sender_type in ('client', 'staff', 'system')),
  constraint support_messages_visibility_check check (visibility in ('public_reply', 'internal_note')),
  constraint support_messages_delivery_check check (delivery_status in ('logged_internal', 'queued_no_provider', 'sent', 'failed'))
);

create index if not exists support_messages_ticket_idx on public.support_messages (ticket_id, created_at asc);

-- 7. Row-Level Security (Strict isolation: clients only see own non-internal records; admins manage operations)
do $$
declare
  _tbl text;
begin
  foreach _tbl in array array[
    'cases','case_services','case_notes','case_activity',
    'quotes','quote_items','invoices','bookings',
    'payments','refunds','support_tickets','support_messages'
  ] loop
    execute format('alter table public.%I enable row level security', _tbl);
    execute format('drop policy if exists %I_admin_all on public.%I', _tbl, _tbl);
    execute format(
      'create policy %I_admin_all on public.%I for all to authenticated using ((select private.has_role(''agency_admin''))) with check ((select private.has_role(''agency_admin'')))',
      _tbl, _tbl
    );
    execute format('revoke all on public.%I from public, anon, authenticated', _tbl);
    execute format('grant select, insert, update, delete on public.%I to authenticated', _tbl);
  end loop;
end;
$$;

-- Scoped client read policies (strictly own cases, client_visible notes, own quotes/invoices/bookings/payments)
drop policy if exists cases_client_read_own on public.cases;
create policy cases_client_read_own on public.cases for select to authenticated
using (client_profile_id = (select auth.uid()));

drop policy if exists case_notes_client_read_visible on public.case_notes;
create policy case_notes_client_read_visible on public.case_notes for select to authenticated
using (
  visibility = 'client_visible'
  and exists (select 1 from public.cases c where c.id = case_id and c.client_profile_id = (select auth.uid()))
);

drop policy if exists quotes_client_read_own on public.quotes;
create policy quotes_client_read_own on public.quotes for select to authenticated
using (client_profile_id = (select auth.uid()) and status <> 'draft');

drop policy if exists invoices_client_read_own on public.invoices;
create policy invoices_client_read_own on public.invoices for select to authenticated
using (client_profile_id = (select auth.uid()));

drop policy if exists bookings_client_read_own on public.bookings;
create policy bookings_client_read_own on public.bookings for select to authenticated
using (exists (select 1 from public.cases c where c.id = case_id and c.client_profile_id = (select auth.uid())));

drop policy if exists payments_client_read_own on public.payments;
create policy payments_client_read_own on public.payments for select to authenticated
using (client_profile_id = (select auth.uid()));

-- 8. Transactional RPCs
create or replace function public.transition_case_status(
  _case_id uuid,
  _new_status text,
  _note text default null
)
returns public.cases
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _prev public.cases;
  _updated public.cases;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  select * into _prev from public.cases where id = _case_id;
  if not found then
    raise exception 'case not found' using errcode = 'P0002';
  end if;

  update public.cases set status = _new_status where id = _case_id returning * into _updated;

  insert into public.case_activity (case_id, actor_id, event_type, summary, metadata)
  values (
    _case_id,
    (select auth.uid()),
    'status_changed',
    coalesce(nullif(btrim(coalesce(_note, '')), ''), format('Status changed from %s to %s', _prev.status, _new_status)),
    jsonb_build_object('from', _prev.status, 'to', _new_status)
  );

  perform private.record_audit(
    'case.status_changed', 'case', _case_id::text,
    format('Case %s moved to %s', _prev.case_number, _new_status),
    jsonb_build_object('from', _prev.status, 'to', _new_status), 'info'
  );

  return _updated;
end;
$$;

revoke all on function public.transition_case_status(uuid, text, text) from public, anon;
grant execute on function public.transition_case_status(uuid, text, text) to authenticated;

create or replace function public.recalculate_quote_totals(_quote_id uuid)
returns public.quotes
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _agency bigint;
  _third bigint;
  _updated public.quotes;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  select
    coalesce(sum(case when cost_bucket = 'agency_fee' then line_total_cents else 0 end), 0),
    coalesce(sum(case when cost_bucket = 'third_party_estimate' then line_total_cents else 0 end), 0)
  into _agency, _third
  from public.quote_items
  where quote_id = _quote_id;

  update public.quotes
  set agency_fee_total_cents = _agency,
      third_party_estimate_cents = _third,
      grand_total_cents = _agency + _third
  where id = _quote_id
  returning * into _updated;

  if not found then
    raise exception 'quote not found' using errcode = 'P0002';
  end if;

  return _updated;
end;
$$;

revoke all on function public.recalculate_quote_totals(uuid) from public, anon;
grant execute on function public.recalculate_quote_totals(uuid) to authenticated;

create or replace function public.approve_quote_and_generate_invoice(
  _quote_id uuid,
  _deposit_required_cents bigint default 0,
  _due_date date default null,
  _approval_notes text default null
)
returns public.invoices
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _quote public.quotes;
  _inv public.invoices;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  select * into _quote from public.quotes where id = _quote_id;
  if not found then
    raise exception 'quote not found' using errcode = 'P0002';
  end if;
  if _quote.status = 'accepted' then
    raise exception 'quote is already accepted' using errcode = '22023';
  end if;

  perform public.recalculate_quote_totals(_quote_id);
  select * into _quote from public.quotes where id = _quote_id;

  update public.quotes
  set status = 'accepted',
      client_approved_at = now(),
      approval_notes = nullif(btrim(coalesce(_approval_notes, '')), '')
  where id = _quote_id;

  insert into public.invoices (
    quote_id, case_id, client_profile_id, currency,
    agency_fee_amount_cents, third_party_amount_cents,
    deposit_required_cents, amount_paid_cents, status, due_date, notes, created_by
  )
  values (
    _quote_id, _quote.case_id, _quote.client_profile_id, _quote.currency,
    _quote.agency_fee_total_cents, _quote.third_party_estimate_cents,
    greatest(0, coalesce(_deposit_required_cents, 0)), 0, 'issued', _due_date,
    nullif(btrim(coalesce(_approval_notes, '')), ''), (select auth.uid())
  )
  returning * into _inv;

  insert into public.case_activity (case_id, actor_id, event_type, summary, metadata)
  values (
    _quote.case_id, (select auth.uid()), 'quote_approved',
    format('Quote %s approved; invoice %s issued', _quote.quote_number, _inv.invoice_number),
    jsonb_build_object('quote_id', _quote_id, 'invoice_id', _inv.id)
  );

  perform private.record_audit(
    'quote.approved_invoice_issued', 'invoice', _inv.id::text,
    format('Approved %s and issued %s', _quote.quote_number, _inv.invoice_number),
    jsonb_build_object('agency_fee_cents', _quote.agency_fee_total_cents), 'info'
  );

  return _inv;
end;
$$;

revoke all on function public.approve_quote_and_generate_invoice(uuid, bigint, date, text) from public, anon;
grant execute on function public.approve_quote_and_generate_invoice(uuid, bigint, date, text) to authenticated;

create or replace function public.review_refund_request(
  _refund_id uuid,
  _status text,
  _external_refund_ref text default null,
  _notes text default null
)
returns public.refunds
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _ref public.refunds;
  _pay public.payments;
  _updated public.refunds;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;
  if _status not in ('approved', 'rejected', 'processed') then
    raise exception 'invalid refund review status' using errcode = '22023';
  end if;

  select * into _ref from public.refunds where id = _refund_id;
  if not found then
    raise exception 'refund request not found' using errcode = 'P0002';
  end if;
  select * into _pay from public.payments where id = _ref.payment_id;

  if _status = 'processed' and length(btrim(coalesce(_external_refund_ref, ''))) = 0 then
    raise exception 'external refund reference is required to mark processed' using errcode = '22023';
  end if;

  update public.refunds
  set status = _status,
      external_refund_ref = coalesce(nullif(btrim(coalesce(_external_refund_ref, '')), ''), external_refund_ref),
      review_notes = nullif(btrim(coalesce(_notes, '')), ''),
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = _refund_id
  returning * into _updated;

  if _status = 'processed' then
    update public.payments
    set status = case when _ref.amount_cents >= _pay.amount_cents then 'refunded' else 'partially_refunded' end
    where id = _pay.id;

    if _pay.invoice_id is not null then
      update public.invoices
      set amount_paid_cents = greatest(0, amount_paid_cents - _ref.amount_cents)
      where id = _pay.invoice_id;
    end if;
  end if;

  perform private.record_audit(
    format('refund.%s', _status), 'refund', _refund_id::text,
    format('Refund %s (%s cents)', _status, _ref.amount_cents),
    jsonb_build_object('payment_id', _ref.payment_id, 'external_ref', _external_refund_ref),
    'security'
  );

  return _updated;
end;
$$;

revoke all on function public.review_refund_request(uuid, text, text, text) from public, anon;
grant execute on function public.review_refund_request(uuid, text, text, text) to authenticated;
