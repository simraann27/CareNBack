# Trusted admin provisioning

Public signup creates a `client` role only. Never add a role to signup metadata,
frontend code, or an RPC available to anonymous users.

## First agency admin

1. Create the operator account through the normal Auth signup flow and verify
   the account. Require a strong password and MFA before granting privileges.
2. As a trusted operator, confirm the Auth user's identity and obtain the exact
   UUID from Supabase Auth. Do not trust an email or UUID supplied by the user.
3. In the Supabase SQL Editor or another audited database-owner session, run
   the following once, replacing the UUID with the verified Auth user's UUID:

```sql
do $$
declare
  _first_admin_id uuid := '00000000-0000-0000-0000-000000000000';
begin
  if not exists (
    select 1 from public.profiles where id = _first_admin_id
  ) then
    raise exception 'verified Auth profile does not exist';
  end if;

  insert into public.user_roles (profile_id, role, granted_by)
  values (_first_admin_id, 'agency_admin', null)
  on conflict (profile_id, role) do nothing;
end;
$$;
```

4. Verify the inserted role using a trusted database session, then sign in as
   that operator and verify admin-only operations. Keep the database-owner
   credential out of application code and rotate/restrict it under the
   organization's secret-management process.

## First Super Admin

Before enabling staff checks, independently verify the owner and their active agency admin role.
A trusted database administrator must create the matching active admin_staff record
with staff_role set to super_admin and is_super_admin set to true. Verify that the
owner can sign in and manage staff before deactivating any other administrator.
Never select an owner based on the order or number of existing accounts.

Provider access is granted through process_provider_application after credential review.
Publish the listing separately in Providers.