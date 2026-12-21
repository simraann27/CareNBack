alter table public.provider_profiles enable row level security;
alter table public.provider_public_profiles enable row level security;
alter table public.provider_categories enable row level security;

create policy provider_private_read_owner_or_admin
on public.provider_profiles for select to authenticated
using (
  owner_profile_id = (select auth.uid())
  or (select private.has_role('agency_admin'))
);
create policy provider_private_insert_owner
on public.provider_profiles for insert to authenticated
with check (
  owner_profile_id = (select auth.uid())
  and approval_status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and (select private.has_role('provider'))
);
create policy provider_private_update_owner
on public.provider_profiles for update to authenticated
using (
  owner_profile_id = (select auth.uid())
  and (select private.has_role('provider'))
)
with check (
  owner_profile_id = (select auth.uid())
  and (select private.has_role('provider'))
);

create policy provider_public_read_listing
on public.provider_public_profiles for select to anon, authenticated
using ((select private.is_public_provider(provider_profile_id)));
create policy provider_public_read_owner_or_admin
on public.provider_public_profiles for select to authenticated
using (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and (p.owner_profile_id = (select auth.uid())
        or (select private.has_role('agency_admin')))
  )
);
create policy provider_public_insert_owner
on public.provider_public_profiles for insert to authenticated
with check (
  is_published = false
  and exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
      and (select private.has_role('provider'))
  )
);
create policy provider_public_update_owner
on public.provider_public_profiles for update to authenticated
using (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
      and (select private.has_role('provider'))
  )
)
with check (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
      and (select private.has_role('provider'))
  )
);

create policy provider_categories_read_public
on public.provider_categories for select to anon, authenticated
using ((select private.is_public_provider(provider_profile_id)));
create policy provider_categories_read_owner_or_admin
on public.provider_categories for select to authenticated
using (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and (p.owner_profile_id = (select auth.uid())
        or (select private.has_role('agency_admin')))
  )
);
create policy provider_categories_insert_owner
on public.provider_categories for insert to authenticated
with check (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
      and (select private.has_role('provider'))
  )
  and exists (
    select 1 from public.service_categories c
    where c.id = category_id and c.is_active
  )
);
create policy provider_categories_delete_owner
on public.provider_categories for delete to authenticated
using (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and (p.owner_profile_id = (select auth.uid())
        or (select private.has_role('agency_admin')))
  )
);

revoke all on public.provider_profiles, public.provider_public_profiles,
  public.provider_categories from public, anon, authenticated;
grant select on public.provider_profiles to authenticated;
grant insert (owner_profile_id, business_name, contact_phone)
  on public.provider_profiles to authenticated;
grant update (business_name, contact_phone) on public.provider_profiles
  to authenticated;
grant select on public.provider_public_profiles, public.provider_categories
  to anon, authenticated;
grant insert (provider_profile_id, display_name, description, website_url)
  on public.provider_public_profiles to authenticated;
grant update (display_name, description, website_url)
  on public.provider_public_profiles to authenticated;
grant insert, delete on public.provider_categories to authenticated;
