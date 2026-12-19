-- One-time idempotent backfill for Auth users created before on_auth_user_created.
-- Preserves all existing profiles and existing provider / agency_admin roles.

insert into public.profiles (id, full_name, phone, country_code)
select
  u.id,
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'name'), '')
  ),
  nullif(btrim(u.raw_user_meta_data ->> 'phone'), ''),
  case
    when upper(btrim(u.raw_user_meta_data ->> 'country_code')) ~ '^[A-Z]{2}$'
      then upper(btrim(u.raw_user_meta_data ->> 'country_code'))
    else null
  end
from auth.users u
where not exists (
  select 1
  from public.profiles p
  where p.id = u.id
)
on conflict (id) do nothing;

insert into public.user_roles (profile_id, role)
select
  p.id,
  'client'::public.app_role
from public.profiles p
join auth.users u on u.id = p.id
where not exists (
  select 1
  from public.user_roles ur
  where ur.profile_id = p.id
)
on conflict (profile_id, role) do nothing;
