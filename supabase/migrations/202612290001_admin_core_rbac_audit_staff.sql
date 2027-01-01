-- ============================================================================
-- Migration: 202612290001_admin_core_rbac_audit_staff.sql
-- Purpose:   Staff RBAC (super_admin vs agency_admin vs operational staff),
--            account status controls, immutable audit logs, security events,
--            and platform settings.
--
-- Prerequisites:
--   202612190001_profiles_and_roles.sql (profiles, user_roles, app_role,
--     private.has_role, private.set_updated_at)
--
-- Deployment:
--   Run manually in Supabase SQL Editor or via `supabase db push` AFTER
--   reviewing against your target environment. Does NOT modify existing rows
--   destructively.
-- ============================================================================

-- 1. Additive account lifecycle columns on public.profiles
alter table public.profiles
  add column if not exists account_status text not null default 'active',
  add column if not exists account_status_reason text,
  add column if not exists account_status_changed_at timestamptz,
  add column if not exists account_status_changed_by uuid references public.profiles (id) on delete set null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_account_status_check'
  ) then
    alter table public.profiles
      add constraint profiles_account_status_check
      check (account_status in ('active', 'inactive', 'suspended'));
  end if;
end;
$$;

create index if not exists profiles_account_status_idx
  on public.profiles (account_status);

-- 2. Concierge team & staff permissions table
create table if not exists public.admin_staff (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  job_title text not null,
  department text not null default 'Operations',
  staff_role text not null default 'coordinator',
  is_super_admin boolean not null default false,
  is_active boolean not null default true,
  max_active_cases integer not null default 15,
  permissions jsonb not null default '{}'::jsonb,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_staff_role_check
    check (staff_role in ('super_admin', 'agency_admin', 'coordinator', 'support', 'finance')),
  constraint admin_staff_max_cases_check
    check (max_active_cases >= 0 and max_active_cases <= 500),
  constraint admin_staff_super_admin_consistency_check
    check ((not is_super_admin) or staff_role = 'super_admin')
);

create index if not exists admin_staff_active_role_idx
  on public.admin_staff (is_active, staff_role);

drop trigger if exists admin_staff_set_updated_at on public.admin_staff;
create trigger admin_staff_set_updated_at
before update on public.admin_staff
for each row execute function private.set_updated_at();

-- Helper: true ONLY when caller has active agency_admin role AND explicit super_admin record.
create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.admin_staff s on s.profile_id = ur.profile_id
    where ur.profile_id = (select auth.uid())
      and ur.role = 'agency_admin'
      and s.is_super_admin = true
      and s.is_active = true
  );
$$;

revoke all on function private.is_super_admin() from public, anon;
grant execute on function private.is_super_admin() to authenticated;

-- 3. Immutable administrative audit log
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  severity text not null default 'info',
  created_at timestamptz not null default now(),
  constraint audit_logs_severity_check
    check (severity in ('info', 'warning', 'security'))
);

create index if not exists audit_logs_created_idx
  on public.audit_logs (created_at desc);
create index if not exists audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id);
create index if not exists audit_logs_severity_idx
  on public.audit_logs (severity, created_at desc);

-- 4. Security event records
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  target_profile_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  detail text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists security_events_created_idx
  on public.security_events (created_at desc);

-- 5. Platform configuration & settings
create table if not exists public.platform_settings (
  key text primary key,
  category text not null default 'general',
  value jsonb not null default '{}'::jsonb,
  description text,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint platform_settings_key_check
    check (key ~ '^[a-z0-9_]+$')
);

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at
before update on public.platform_settings
for each row execute function private.set_updated_at();

insert into public.platform_settings (key, category, value, description)
values
  (
    'business_profile',
    'business',
    jsonb_build_object(
      'brand_name', 'Care & Back',
      'legal_entity', '',
      'primary_market', 'Delhi NCR, India',
      'client_market', 'United States',
      'support_email', '',
      'support_phone', '',
      'default_currency', 'USD',
      'default_timezone', 'Asia/Kolkata'
    ),
    'Core agency business profile and operational contact details.'
  ),
  (
    'notification_preferences',
    'notifications',
    jsonb_build_object(
      'provider_application_alerts', true,
      'case_assignment_alerts', true,
      'quote_approval_alerts', true,
      'payment_event_alerts', true,
      'external_email_enabled', false,
      'external_sms_enabled', false,
      'external_whatsapp_enabled', false
    ),
    'Operational alerting preferences. External delivery stays disabled until provider credentials are verified.'
  ),
  (
    'security_policies',
    'security',
    jsonb_build_object(
      'require_mfa_for_admins', true,
      'min_password_length', 12,
      'session_idle_timeout_minutes', 60,
      'allow_public_admin_signup', false,
      'allow_ordinary_admin_promote_super_admin', false
    ),
    'Administrative security posture policy settings (enforced alongside Supabase Auth & RLS).'
  ),
  (
    'document_access_policy',
    'privacy',
    jsonb_build_object(
      'signed_url_ttl_seconds', 60,
      'restrict_medical_docs_on_overview', true,
      'allowed_mime_types', jsonb_build_array('application/pdf', 'image/jpeg', 'image/png'),
      'max_file_size_mb', 10
    ),
    'Private document access rules for client medical records and provider credentials.'
  )
on conflict (key) do nothing;

-- 6. Row-Level Security
alter table public.admin_staff enable row level security;
alter table public.audit_logs enable row level security;
alter table public.security_events enable row level security;
alter table public.platform_settings enable row level security;

drop policy if exists admin_staff_read_admin on public.admin_staff;
create policy admin_staff_read_admin
on public.admin_staff for select to authenticated
using ((select private.has_role('agency_admin')) or profile_id = (select auth.uid()));

drop policy if exists audit_logs_read_admin on public.audit_logs;
create policy audit_logs_read_admin
on public.audit_logs for select to authenticated
using ((select private.has_role('agency_admin')));

drop policy if exists security_events_read_admin on public.security_events;
create policy security_events_read_admin
on public.security_events for select to authenticated
using ((select private.has_role('agency_admin')));

drop policy if exists platform_settings_read_admin on public.platform_settings;
create policy platform_settings_read_admin
on public.platform_settings for select to authenticated
using ((select private.has_role('agency_admin')));

drop policy if exists platform_settings_update_admin on public.platform_settings;
create policy platform_settings_update_admin
on public.platform_settings for update to authenticated
using ((select private.has_role('agency_admin')))
with check ((select private.has_role('agency_admin')));

revoke all on public.admin_staff, public.audit_logs, public.security_events, public.platform_settings
  from public, anon, authenticated;
grant select on public.admin_staff, public.audit_logs, public.security_events, public.platform_settings
  to authenticated;
grant update (value, updated_by) on public.platform_settings to authenticated;

-- 7. Internal audit helper (never directly callable by public/anon)
create or replace function private.record_audit(
  _action text,
  _entity_type text,
  _entity_id text,
  _summary text,
  _metadata jsonb default '{}'::jsonb,
  _severity text default 'info'
)
returns uuid
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _log_id uuid;
begin
  insert into public.audit_logs (
    actor_id, action, entity_type, entity_id, summary, metadata, severity
  )
  values (
    (select auth.uid()),
    _action,
    _entity_type,
    _entity_id,
    _summary,
    coalesce(_metadata, '{}'::jsonb),
    case when _severity in ('info', 'warning', 'security') then _severity else 'info' end
  )
  returning id into _log_id;
  return _log_id;
end;
$$;

revoke all on function private.record_audit(text, text, text, text, jsonb, text) from public, anon, authenticated;

-- 8. Admin RPC: log a client-initiated security/navigation event safely
create or replace function public.log_admin_audit(
  _action text,
  _entity_type text,
  _entity_id text,
  _summary text,
  _metadata jsonb default '{}'::jsonb,
  _severity text default 'info'
)
returns uuid
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;
  return private.record_audit(_action, _entity_type, _entity_id, _summary, _metadata, _severity);
end;
$$;

revoke all on function public.log_admin_audit(text, text, text, text, jsonb, text) from public, anon;
grant execute on function public.log_admin_audit(text, text, text, text, jsonb, text) to authenticated;

-- 9. Admin RPC: update permitted profile fields for a client
create or replace function public.admin_update_profile(
  _profile_id uuid,
  _full_name text,
  _phone text default null,
  _country_code text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _clean_country text;
  _updated public.profiles;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  _clean_country := nullif(upper(btrim(coalesce(_country_code, ''))), '');
  if _clean_country is not null and _clean_country !~ '^[A-Z]{2}$' then
    raise exception 'country_code must be a 2-letter ISO code' using errcode = '22023';
  end if;

  update public.profiles
  set full_name = nullif(btrim(coalesce(_full_name, '')), ''),
      phone = nullif(btrim(coalesce(_phone, '')), ''),
      country_code = _clean_country
  where id = _profile_id
  returning * into _updated;

  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  perform private.record_audit(
    'profile.updated',
    'profile',
    _profile_id::text,
    'Updated client profile details',
    jsonb_build_object('country_code', _clean_country),
    'info'
  );

  return _updated;
end;
$$;

revoke all on function public.admin_update_profile(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_profile(uuid, text, text, text) to authenticated;

-- 10. Admin RPC: activate/deactivate/suspend account status safely
create or replace function public.set_client_account_status(
  _profile_id uuid,
  _status text,
  _reason text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _is_target_admin boolean;
  _updated public.profiles;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  if _status not in ('active', 'inactive', 'suspended') then
    raise exception 'invalid account status' using errcode = '22023';
  end if;

  if _profile_id = (select auth.uid()) and _status <> 'active' then
    raise exception 'cannot deactivate your own administrator account' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.user_roles
    where profile_id = _profile_id and role = 'agency_admin'
  ) into _is_target_admin;

  if _is_target_admin and not (select private.is_super_admin()) then
    raise exception 'super admin authorization required to change an admin account status'
      using errcode = '42501';
  end if;

  update public.profiles
  set account_status = _status,
      account_status_reason = nullif(btrim(coalesce(_reason, '')), ''),
      account_status_changed_at = now(),
      account_status_changed_by = (select auth.uid())
  where id = _profile_id
  returning * into _updated;

  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  insert into public.security_events (actor_id, target_profile_id, event_type, detail, metadata)
  values (
    (select auth.uid()),
    _profile_id,
    'account_status_changed',
    format('Account status set to %s', _status),
    jsonb_build_object('status', _status, 'reason', nullif(btrim(coalesce(_reason, '')), ''))
  );

  perform private.record_audit(
    'account.status_changed',
    'profile',
    _profile_id::text,
    format('Account status changed to %s', _status),
    jsonb_build_object('status', _status, 'reason', nullif(btrim(coalesce(_reason, '')), '')),
    case when _status = 'suspended' then 'security' else 'warning' end
  );

  return _updated;
end;
$$;

revoke all on function public.set_client_account_status(uuid, text, text) from public, anon;
grant execute on function public.set_client_account_status(uuid, text, text) to authenticated;

-- 11. Admin RPC: manage concierge staff (blocks ordinary admins from creating/editing super_admin/agency_admin)
create or replace function public.upsert_admin_staff(
  _profile_id uuid,
  _job_title text,
  _department text,
  _staff_role text,
  _is_active boolean default true,
  _max_active_cases integer default 15,
  _permissions jsonb default '{}'::jsonb,
  _notes text default null
)
returns public.admin_staff
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _caller_is_super boolean;
  _existing public.admin_staff;
  _result public.admin_staff;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  if _staff_role not in ('super_admin', 'agency_admin', 'coordinator', 'support', 'finance') then
    raise exception 'invalid staff role' using errcode = '22023';
  end if;

  if length(btrim(coalesce(_job_title, ''))) = 0 then
    raise exception 'job title is required' using errcode = '22023';
  end if;

  if not exists (select 1 from public.profiles where id = _profile_id) then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  _caller_is_super := (select private.is_super_admin());

  select * into _existing from public.admin_staff where profile_id = _profile_id;

  -- Ordinary agency admins CANNOT create/modify super_admin or agency_admin staff tiers.
  if (_staff_role in ('super_admin', 'agency_admin') or coalesce(_existing.is_super_admin, false) or coalesce(_existing.staff_role, '') in ('super_admin', 'agency_admin'))
     and not _caller_is_super then
    raise exception 'super admin authorization required to manage privileged admin roles'
      using errcode = '42501';
  end if;

  insert into public.admin_staff (
    profile_id, job_title, department, staff_role, is_super_admin,
    is_active, max_active_cases, permissions, notes, created_by
  )
  values (
    _profile_id,
    btrim(_job_title),
    coalesce(nullif(btrim(_department), ''), 'Operations'),
    _staff_role,
    (_staff_role = 'super_admin'),
    coalesce(_is_active, true),
    greatest(0, least(500, coalesce(_max_active_cases, 15))),
    coalesce(_permissions, '{}'::jsonb),
    nullif(btrim(coalesce(_notes, '')), ''),
    (select auth.uid())
  )
  on conflict (profile_id) do update set
    job_title = excluded.job_title,
    department = excluded.department,
    staff_role = excluded.staff_role,
    is_super_admin = excluded.is_super_admin,
    is_active = excluded.is_active,
    max_active_cases = excluded.max_active_cases,
    permissions = excluded.permissions,
    notes = excluded.notes
  returning * into _result;

  -- Only a super_admin can grant the underlying agency_admin app role.
  if _staff_role in ('super_admin', 'agency_admin') and _caller_is_super and _is_active then
    insert into public.user_roles (profile_id, role, granted_by)
    values (_profile_id, 'agency_admin', (select auth.uid()))
    on conflict (profile_id, role) do nothing;
  end if;

  perform private.record_audit(
    'staff.upserted',
    'admin_staff',
    _result.id::text,
    format('Saved staff member %s (%s)', _result.job_title, _result.staff_role),
    jsonb_build_object('profile_id', _profile_id, 'staff_role', _staff_role, 'is_active', _is_active),
    case when _staff_role in ('super_admin', 'agency_admin') then 'security' else 'info' end
  );

  return _result;
end;
$$;

revoke all on function public.upsert_admin_staff(uuid, text, text, text, boolean, integer, jsonb, text) from public, anon;
grant execute on function public.upsert_admin_staff(uuid, text, text, text, boolean, integer, jsonb, text) to authenticated;

-- 12. Admin RPC: toggle staff active state
create or replace function public.set_admin_staff_active(
  _staff_id uuid,
  _is_active boolean
)
returns public.admin_staff
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  _target public.admin_staff;
  _updated public.admin_staff;
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;

  select * into _target from public.admin_staff where id = _staff_id;
  if not found then
    raise exception 'staff member not found' using errcode = 'P0002';
  end if;

  if _target.profile_id = (select auth.uid()) and not _is_active then
    raise exception 'cannot deactivate your own staff record' using errcode = '42501';
  end if;

  if (_target.is_super_admin or _target.staff_role = 'agency_admin') and not (select private.is_super_admin()) then
    raise exception 'super admin authorization required' using errcode = '42501';
  end if;

  update public.admin_staff set is_active = _is_active where id = _staff_id
  returning * into _updated;

  perform private.record_audit(
    case when _is_active then 'staff.activated' else 'staff.deactivated' end,
    'admin_staff',
    _staff_id::text,
    format('Staff member %s', case when _is_active then 'activated' else 'deactivated' end),
    jsonb_build_object('profile_id', _target.profile_id),
    'warning'
  );

  return _updated;
end;
$$;

revoke all on function public.set_admin_staff_active(uuid, boolean) from public, anon;
grant execute on function public.set_admin_staff_active(uuid, boolean) to authenticated;

-- 13. Ensure agency admins can read client_profiles/client_documents metadata when those tables exist
--     (Does not create duplicate tables or modify client-owned policies.)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'client_profiles'
  ) then
    execute 'drop policy if exists client_profiles_read_admin on public.client_profiles';
    execute $p$
      create policy client_profiles_read_admin
      on public.client_profiles for select to authenticated
      using ((select private.has_role('agency_admin')))
    $p$;
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'client_documents'
  ) then
    execute 'drop policy if exists client_documents_read_admin on public.client_documents';
    execute $p$
      create policy client_documents_read_admin
      on public.client_documents for select to authenticated
      using ((select private.has_role('agency_admin')))
    $p$;
  end if;
end;
$$;
