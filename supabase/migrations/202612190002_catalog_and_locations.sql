create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_categories_slug_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create index service_categories_active_order_idx
  on public.service_categories (sort_order, name)
  where is_active;

create trigger service_categories_set_updated_at
before update on public.service_categories
for each row execute function private.set_updated_at();

create table public.india_regions (
  id uuid primary key default gen_random_uuid(),
  iso_code text not null unique,
  name text not null unique,
  slug text not null unique,
  region_type text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint india_regions_iso_code_check
    check (iso_code ~ '^IN-[A-Z0-9-]{2,5}$'),
  constraint india_regions_slug_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint india_regions_type_check
    check (region_type in ('state', 'union_territory'))
);

create table public.india_cities (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.india_regions (id) on delete restrict,
  name text not null,
  slug text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (region_id, slug),
  constraint india_cities_slug_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create index india_cities_region_active_name_idx
  on public.india_cities (region_id, name)
  where is_active;

alter table public.service_categories enable row level security;
alter table public.india_regions enable row level security;
alter table public.india_cities enable row level security;

create policy categories_read_active
on public.service_categories for select to anon, authenticated
using (is_active);
create policy categories_admin_manage
on public.service_categories for all to authenticated
using ((select private.has_role('agency_admin')))
with check ((select private.has_role('agency_admin')));

create policy regions_read_active
on public.india_regions for select to anon, authenticated
using (is_active);
create policy regions_admin_manage
on public.india_regions for all to authenticated
using ((select private.has_role('agency_admin')))
with check ((select private.has_role('agency_admin')));

create policy cities_read_active
on public.india_cities for select to anon, authenticated
using (
  is_active
  and exists (
    select 1 from public.india_regions r
    where r.id = region_id and r.is_active
  )
);
create policy cities_admin_manage
on public.india_cities for all to authenticated
using ((select private.has_role('agency_admin')))
with check ((select private.has_role('agency_admin')));

revoke all on public.service_categories, public.india_regions, public.india_cities
  from public, anon, authenticated;
grant select on public.service_categories, public.india_regions, public.india_cities
  to anon, authenticated;
grant insert, update, delete on public.service_categories, public.india_regions,
  public.india_cities to authenticated;

-- Geography and category rows are intentionally not seeded with placeholder data.
