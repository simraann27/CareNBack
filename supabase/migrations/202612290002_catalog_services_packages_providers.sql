-- ============================================================================
-- Migration: 202612290002_catalog_services_packages_providers.sql
-- Purpose:   Services catalog, packages & pricing history, provider extensions,
--            provider documents, affiliations, review history, applicant
--            notifications, and transactional provider onboarding RPC.
--
-- Prerequisites:
--   202612190001–202612190008, 202612290001_admin_core_rbac_audit_staff.sql
-- ============================================================================

-- 1. Concrete services linked to service_categories
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories (id) on delete restrict,
  slug text not null unique,
  name text not null,
  description text,
  availability_status text not null default 'available',
  is_visible boolean not null default true,
  is_archived boolean not null default false,
  default_agency_fee_cents bigint not null default 0,
  currency text not null default 'USD',
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint services_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint services_availability_check check (availability_status in ('available', 'limited', 'paused', 'archived')),
  constraint services_fee_check check (default_agency_fee_cents >= 0),
  constraint services_currency_check check (currency ~ '^[A-Z]{3}$')
);

create index if not exists services_category_idx on public.services (category_id, sort_order);
create index if not exists services_active_idx on public.services (is_archived, is_visible);

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at
before update on public.services
for each row execute function private.set_updated_at();

-- 2. Concierge packages (Basic / Popular / Custom)
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  tier text not null,
  name text not null,
  summary text,
  agency_fee_cents bigint,
  currency text not null default 'USD',
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  third_party_disclaimer text not null default 'Medical treatment, medicines, flights, visa fees, hotels, and other third-party costs are billed separately unless explicitly authorized.',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  current_version integer not null default 1,
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint packages_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint packages_tier_check check (tier in ('basic', 'popular', 'custom')),
  constraint packages_fee_check check (agency_fee_cents is null or agency_fee_cents >= 0),
  constraint packages_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint packages_version_check check (current_version >= 1)
);

drop trigger if exists packages_set_updated_at on public.packages;
create trigger packages_set_updated_at
before update on public.packages
for each row execute function private.set_updated_at();

create table if not exists public.package_addons (
  id uuid primary key default gen_random_uuid(),
  package_id uuid references public.packages (id) on delete cascade,
  name text not null,
  description text,
  fee_cents bigint not null default 0,
  fee_type text not null default 'agency_fee',
  currency text not null default 'USD',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint package_addons_fee_check check (fee_cents >= 0),
  constraint package_addons_fee_type_check check (fee_type in ('agency_fee', 'third_party_estimate')),
  constraint package_addons_currency_check check (currency ~ '^[A-Z]{3}$')
);

drop trigger if exists package_addons_set_updated_at on public.package_addons;
create trigger package_addons_set_updated_at
before update on public.package_addons
for each row execute function private.set_updated_at();

create table if not exists public.package_services (
  package_id uuid not null references public.packages (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (package_id, service_id)
);

create table if not exists public.package_price_history (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete cascade,
  version integer not null,
  agency_fee_cents bigint,
  currency text not null default 'USD',
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  change_reason text,
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists package_price_history_pkg_idx
  on public.package_price_history (package_id, version desc);

-- 3. Additive provider_profiles columns (preserving existing columns & approval_status enum)
alter table public.provider_profiles
  add column if not exists email text,
  add column if not exists website_url text,
  add column if not exists city_label text default 'Delhi NCR',
  add column if not exists verification_notes text,
  add column if not exists correction_notes text,
  add column if not exists correction_requested_at timestamptz,
  add column if not exists verification_expires_at date;

-- 4. Provider verification documents metadata
create table if not exists public.provider_documents (
  id uuid primary key default gen_random_uuid(),
  provider_profile_id uuid not null references public.provider_profiles (id) on delete cascade,
  document_type text not null,
  file_name text not null,
  storage_path text not null,
  mime_type text,
  file_size_bytes bigint,
  verification_status text not null default 'pending',
  expires_at date,
  review_notes text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint provider_docs_status_check
    check (verification_status in ('pending', 'verified', 'rejected', 'expired'))
);

create index if not exists provider_documents_provider_idx
  on public.provider_documents (provider_profile_id);
create index if not exists provider_documents_expiry_idx
  on public.provider_documents (expires_at) where expires_at is not null;

drop trigger if exists provider_documents_set_updated_at on public.provider_documents;
create trigger provider_documents_set_updated_at
before update on public.provider_documents
for each row execute function private.set_updated_at();

-- 5. Hospital & doctor / partner affiliations
create table if not exists public.provider_affiliations (
  id uuid primary key default gen_random_uuid(),
  provider_profile_id uuid not null references public.provider_profiles (id) on delete cascade,
  affiliated_provider_id uuid not null references public.provider_profiles (id) on delete cascade,
  relationship_type text not null default 'partner_hospital',
  notes text,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint provider_affiliations_not_self check (provider_profile_id <> affiliated_provider_id),
  constraint provider_affiliations_type_check check (
    relationship_type in ('attending_doctor', 'partner_hospital', 'referral_lab', 'preferred_hotel', 'transport_partner', 'other')
  ),
  unique (provider_profile_id, affiliated_provider_id, relationship_type)
);

-- 6. Immutable provider application & review history
create table if not exists public.provider_review_history (
  id uuid primary key default gen_random_uuid(),
  provider_profile_id uuid not null references public.provider_profiles (id) on delete cascade,
  action text not null,
  previous_status text,
  new_status text,
  notes text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint provider_review_history_action_check check (
    action in (
      'submitted', 'approved', 'rejected', 'corrections_requested',
      'suspended', 'reactivated', 'published', 'unpublished',
      'role_granted', 'role_revoked', 'document_reviewed'
    )
  )
);

create index if not exists provider_review_history_provider_idx
  on public.provider_review_history (provider_profile_id, created_at desc);

-- 7. Applicant outcome notification outbox (honest delivery tracking)
create table if not exists public.provider_notifications (
  id uuid primary key default gen_random_uuid(),
  provider_profile_id uuid not null references public.provider_profiles (id) on delete cascade,
  recipient_profile_id uuid references public.profiles (id) on delete set null,
  subject text not null,
  body text not null,
  channel text not null default 'email',
  delivery_status text not null default 'queued_no_provider',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint provider_notif_channel_check check (channel in ('email', 'in_app')),
  constraint provider_notif_delivery_check check (delivery_status in ('queued_no_provider', 'logged_internal', 'sent', 'failed'))
);

-- 8. Row-Level Security
alter table public.services enable row level security;
alter table public.packages enable row level security;
alter table public.package_addons enable row level security;
alter table public.package_services enable row level security;
alter table public.package_price_history enable row level security;
alter table public.provider_documents enable row level security;
alter table public.provider_affiliations enable row level security;
alter table public.provider_review_history enable row level security;
alter table public.provider_notifications enable row level security;

-- Public read for active/visible catalog items; full admin management
drop policy if exists services_read_public on public.services;
create policy services_read_public on public.services for select to anon, authenticated
using (is_visible and not is_archived and availability_status <> 'archived');
drop policy if exists services_admin_manage on public.services;
create policy services_admin_manage on public.services for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

drop policy if exists packages_read_public on public.packages;
create policy packages_read_public on public.packages for select to anon, authenticated
using (is_active);
drop policy if exists packages_admin_manage on public.packages;
create policy packages_admin_manage on public.packages for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

drop policy if exists package_addons_read_public on public.package_addons;
create policy package_addons_read_public on public.package_addons for select to anon, authenticated
using (is_active);
drop policy if exists package_addons_admin_manage on public.package_addons;
create policy package_addons_admin_manage on public.package_addons for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

drop policy if exists package_services_read_public on public.package_services;
create policy package_services_read_public on public.package_services for select to anon, authenticated using (true);
drop policy if exists package_services_admin_manage on public.package_services;
create policy package_services_admin_manage on public.package_services for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

drop policy if exists package_price_history_admin_read on public.package_price_history;
create policy package_price_history_admin_read on public.package_price_history for select to authenticated
using ((select private.has_role('agency_admin')));
drop policy if exists package_price_history_admin_insert on public.package_price_history;
create policy package_price_history_admin_insert on public.package_price_history for insert to authenticated
with check ((select private.has_role('agency_admin')));

-- Provider documents: owner or admin read; admin manage
drop policy if exists provider_docs_read_owner_or_admin on public.provider_documents;
create policy provider_docs_read_owner_or_admin on public.provider_documents for select to authenticated
using (
  (select private.has_role('agency_admin'))
  or exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id and p.owner_profile_id = (select auth.uid())
  )
);
drop policy if exists provider_docs_admin_manage on public.provider_documents;
create policy provider_docs_admin_manage on public.provider_documents for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

-- Provider affiliations: public if both approved+published; admin manage
drop policy if exists provider_affil_read_public on public.provider_affiliations;
create policy provider_affil_read_public on public.provider_affiliations for select to anon, authenticated
using (
  is_active
  and (select private.is_public_provider(provider_profile_id))
  and (select private.is_public_provider(affiliated_provider_id))
);
drop policy if exists provider_affil_admin_manage on public.provider_affiliations;
create policy provider_affil_admin_manage on public.provider_affiliations for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

-- Review history & notifications: admin only
drop policy if exists provider_review_history_admin_read on public.provider_review_history;
create policy provider_review_history_admin_read on public.provider_review_history for select to authenticated
using ((select private.has_role('agency_admin')));

drop policy if exists provider_notifications_admin_read on public.provider_notifications;
create policy provider_notifications_admin_read on public.provider_notifications for select to authenticated
using ((select private.has_role('agency_admin')));

-- Allow agency admins to update operational columns on provider_profiles & provider_public_profiles
drop policy if exists provider_private_admin_update on public.provider_profiles;
create policy provider_private_admin_update on public.provider_profiles for update to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

drop policy if exists provider_public_admin_manage on public.provider_public_profiles;
create policy provider_public_admin_manage on public.provider_public_profiles for all to authenticated
using ((select private.has_role('agency_admin'))) with check ((select private.has_role('agency_admin')));

grant select on public.services, public.packages, public.package_addons, public.package_services, public.provider_affiliations to anon, authenticated;
grant insert, update, delete on public.services, public.packages, public.package_addons, public.package_services, public.provider_documents, public.provider_affiliations to authenticated;
grant select, insert on public.package_price_history to authenticated;
grant select on public.provider_documents, public.provider_review_history, public.provider_notifications to authenticated;
grant update (business_name, contact_phone, email, website_url, city_label, verification_notes, verification_expires_at)
  on public.provider_profiles to authenticated;
grant insert, update (display_name, description, website_url, is_published)
  on public.provider_public_profiles to authenticated;

-- 9. Transactional RPC: Provider application review, role grant, publish, history & notification outbox
create or replace function public.process_provider_application(
  _provider_profile_id uuid,
  _action text,
  _notes text default null,
  _publish_if_approved boolean default false,
  _verification_expires_at date default null,
  _notify_applicant boolean default true
)
returns public.provider_profiles
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _prov public.provider_profiles;
  _prev_status text;
  _new_status public.provider_approval_status;
  _updated public.provider_profiles;
  _notif_subject text;
  _notif_body text;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  if _action not in ('approve', 'reject', 'request_corrections', 'suspend', 'reactivate') then
    raise exception 'invalid provider review action' using errcode = '22023';
  end if;

  select * into _prov from public.provider_profiles where id = _provider_profile_id;
  if not found then
    raise exception 'provider profile not found' using errcode = 'P0002';
  end if;

  _prev_status := _prov.approval_status::text;

  if _action = 'approve' then
    _new_status := 'approved';
    update public.provider_profiles
    set approval_status = 'approved',
        reviewed_by = (select auth.uid()),
        reviewed_at = now(),
        verification_notes = coalesce(nullif(btrim(coalesce(_notes, '')), ''), verification_notes),
        correction_notes = null,
        correction_requested_at = null,
        verification_expires_at = coalesce(_verification_expires_at, verification_expires_at)
    where id = _provider_profile_id
    returning * into _updated;

    -- Securely grant provider role ONLY after admin approval
    insert into public.user_roles (profile_id, role, granted_by)
    values (_prov.owner_profile_id, 'provider', (select auth.uid()))
    on conflict (profile_id, role) do nothing;

    insert into public.provider_review_history (provider_profile_id, action, previous_status, new_status, notes, actor_id)
    values (_provider_profile_id, 'role_granted', _prev_status, 'approved', 'Provider role ensured upon approval', (select auth.uid()));

    if _publish_if_approved then
      if exists (
        select 1 from public.provider_public_profiles pp
        where pp.provider_profile_id = _provider_profile_id and length(btrim(pp.display_name)) > 0
      ) and exists (
        select 1 from public.provider_categories pc
        join public.service_categories c on c.id = pc.category_id
        where pc.provider_profile_id = _provider_profile_id and c.is_active
      ) then
        update public.provider_public_profiles set is_published = true where provider_profile_id = _provider_profile_id;
        insert into public.provider_review_history (provider_profile_id, action, previous_status, new_status, notes, actor_id)
        values (_provider_profile_id, 'published', 'approved', 'approved', 'Published during approval workflow', (select auth.uid()));
      end if;
    end if;

    _notif_subject := format('Provider application approved: %s', _prov.business_name);
    _notif_body := coalesce(nullif(btrim(coalesce(_notes, '')), ''), 'Your provider profile has been approved by Care & Back.');

  elsif _action = 'reject' then
    _new_status := 'rejected';
    update public.provider_profiles
    set approval_status = 'rejected',
        reviewed_by = (select auth.uid()),
        reviewed_at = now(),
        verification_notes = nullif(btrim(coalesce(_notes, '')), '')
    where id = _provider_profile_id
    returning * into _updated;

    update public.provider_public_profiles set is_published = false where provider_profile_id = _provider_profile_id;

    _notif_subject := format('Provider application update: %s', _prov.business_name);
    _notif_body := coalesce(nullif(btrim(coalesce(_notes, '')), ''), 'Your provider application was not approved at this time.');

  elsif _action = 'request_corrections' then
    if length(btrim(coalesce(_notes, ''))) = 0 then
      raise exception 'correction notes are required' using errcode = '22023';
    end if;
    _new_status := 'pending';
    update public.provider_profiles
    set approval_status = 'pending',
        reviewed_by = null,
        reviewed_at = null,
        correction_notes = btrim(_notes),
        correction_requested_at = now()
    where id = _provider_profile_id
    returning * into _updated;

    update public.provider_public_profiles set is_published = false where provider_profile_id = _provider_profile_id;

    _notif_subject := format('Corrections requested: %s', _prov.business_name);
    _notif_body := btrim(_notes);

  elsif _action = 'suspend' then
    _new_status := 'suspended';
    update public.provider_profiles
    set approval_status = 'suspended',
        reviewed_by = (select auth.uid()),
        reviewed_at = now(),
        verification_notes = nullif(btrim(coalesce(_notes, '')), '')
    where id = _provider_profile_id
    returning * into _updated;

    update public.provider_public_profiles set is_published = false where provider_profile_id = _provider_profile_id;

    _notif_subject := format('Provider listing suspended: %s', _prov.business_name);
    _notif_body := coalesce(nullif(btrim(coalesce(_notes, '')), ''), 'Your provider listing has been suspended by Care & Back.');

  elsif _action = 'reactivate' then
    _new_status := 'approved';
    update public.provider_profiles
    set approval_status = 'approved',
        reviewed_by = (select auth.uid()),
        reviewed_at = now(),
        verification_notes = coalesce(nullif(btrim(coalesce(_notes, '')), ''), verification_notes)
    where id = _provider_profile_id
    returning * into _updated;

    _notif_subject := format('Provider listing reactivated: %s', _prov.business_name);
    _notif_body := coalesce(nullif(btrim(coalesce(_notes, '')), ''), 'Your provider account has been reactivated. Listing publication is managed separately.');
  end if;

  insert into public.provider_review_history (provider_profile_id, action, previous_status, new_status, notes, actor_id)
  values (
    _provider_profile_id,
    case _action
      when 'approve' then 'approved'
      when 'reject' then 'rejected'
      when 'request_corrections' then 'corrections_requested'
      when 'suspend' then 'suspended'
      when 'reactivate' then 'reactivated'
    end,
    _prev_status,
    _new_status::text,
    nullif(btrim(coalesce(_notes, '')), ''),
    (select auth.uid())
  );

  if _notify_applicant then
    -- Honest delivery status: external email provider is not connected yet.
    insert into public.provider_notifications (
      provider_profile_id, recipient_profile_id, subject, body, channel, delivery_status, created_by
    )
    values (
      _provider_profile_id, _prov.owner_profile_id, _notif_subject, _notif_body, 'email', 'queued_no_provider', (select auth.uid())
    );
  end if;

  perform private.record_audit(
    format('provider.%s', _action),
    'provider_profile',
    _provider_profile_id::text,
    format('Provider "%s" %s', _prov.business_name, replace(_action, '_', ' ')),
    jsonb_build_object('previous_status', _prev_status, 'new_status', _new_status::text, 'publish', _publish_if_approved),
    case when _action in ('suspend', 'reject') then 'warning' else 'info' end
  );

  return _updated;
end;
$$;

revoke all on function public.process_provider_application(uuid, text, text, boolean, date, boolean) from public, anon;
grant execute on function public.process_provider_application(uuid, text, text, boolean, date, boolean) to authenticated;

-- 10. Transactional RPC: Save package pricing change with immutable version history
create or replace function public.update_package_pricing(
  _package_id uuid,
  _agency_fee_cents bigint,
  _inclusions text[],
  _exclusions text[],
  _change_reason text default null
)
returns public.packages
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _pkg public.packages;
  _next_version integer;
  _updated public.packages;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  select * into _pkg from public.packages where id = _package_id;
  if not found then
    raise exception 'package not found' using errcode = 'P0002';
  end if;

  _next_version := _pkg.current_version + 1;

  insert into public.package_price_history (
    package_id, version, agency_fee_cents, currency, inclusions, exclusions, change_reason, changed_by
  )
  values (
    _package_id, _pkg.current_version, _pkg.agency_fee_cents, _pkg.currency, _pkg.inclusions, _pkg.exclusions,
    nullif(btrim(coalesce(_change_reason, '')), ''), (select auth.uid())
  );

  update public.packages
  set agency_fee_cents = _agency_fee_cents,
      inclusions = coalesce(_inclusions, '{}'),
      exclusions = coalesce(_exclusions, '{}'),
      current_version = _next_version
  where id = _package_id
  returning * into _updated;

  perform private.record_audit(
    'package.pricing_updated',
    'package',
    _package_id::text,
    format('Updated package "%s" pricing to v%s', _pkg.name, _next_version),
    jsonb_build_object('previous_fee_cents', _pkg.agency_fee_cents, 'new_fee_cents', _agency_fee_cents, 'version', _next_version),
    'info'
  );

  return _updated;
end;
$$;

revoke all on function public.update_package_pricing(uuid, bigint, text[], text[], text) from public, anon;
grant execute on function public.update_package_pricing(uuid, bigint, text[], text[], text) to authenticated;
