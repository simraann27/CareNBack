create table public.provider_locations (
  provider_profile_id uuid not null
    references public.provider_profiles (id) on delete cascade,
  city_id uuid not null
    references public.india_cities (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (provider_profile_id, city_id)
);

create index provider_locations_city_provider_idx
  on public.provider_locations (city_id, provider_profile_id);

alter table public.provider_locations enable row level security;

create policy provider_locations_public_read
on public.provider_locations for select to anon, authenticated
using (
  (select private.is_public_provider(provider_profile_id))
  and exists (
    select 1 from public.india_cities c
    join public.india_regions r on r.id = c.region_id
    where c.id = city_id and c.is_active and r.is_active
  )
);

create policy provider_locations_owner_read
on public.provider_locations for select to authenticated
using (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
  )
);

create policy provider_locations_admin_manage
on public.provider_locations for all to authenticated
using ((select private.has_role('agency_admin')))
with check ((select private.has_role('agency_admin')));

create policy provider_locations_owner_insert
on public.provider_locations for insert to authenticated
with check (
  (select private.has_role('provider'))
  and exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
  )
  and exists (
    select 1 from public.india_cities c
    join public.india_regions r on r.id = c.region_id
    where c.id = city_id and c.is_active and r.is_active
  )
);

create policy provider_locations_owner_delete
on public.provider_locations for delete to authenticated
using (
  (select private.has_role('provider'))
  and exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and p.owner_profile_id = (select auth.uid())
  )
);

revoke all on public.provider_locations from public, anon, authenticated;
grant select on public.provider_locations to anon, authenticated;
grant insert, delete on public.provider_locations to authenticated;
