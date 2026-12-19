create type public.provider_approval_status as enum (
  'pending', 'approved', 'rejected', 'suspended'
);

create table public.provider_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null unique
    references public.profiles (id) on delete cascade,
  business_name text not null,
  contact_phone text,
  approval_status public.provider_approval_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint provider_review_consistency_check check (
    (approval_status = 'pending' and reviewed_at is null and reviewed_by is null)
    or (approval_status <> 'pending' and reviewed_at is not null)
  )
);

create index provider_profiles_approval_created_idx
  on public.provider_profiles (approval_status, created_at);

create trigger provider_profiles_set_updated_at
before update on public.provider_profiles
for each row execute function private.set_updated_at();

create table public.provider_public_profiles (
  provider_profile_id uuid primary key
    references public.provider_profiles (id) on delete cascade,
  display_name text not null,
  description text,
  website_url text,
  is_published boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint provider_public_website_check check (
    website_url is null or website_url ~ '^https://[^[:space:]]+$'
  )
);

create index provider_public_profiles_published_idx
  on public.provider_public_profiles (provider_profile_id)
  where is_published;

create trigger provider_public_profiles_set_updated_at
before update on public.provider_public_profiles
for each row execute function private.set_updated_at();

create table public.provider_categories (
  provider_profile_id uuid not null
    references public.provider_profiles (id) on delete cascade,
  category_id uuid not null
    references public.service_categories (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (provider_profile_id, category_id)
);

create index provider_categories_category_provider_idx
  on public.provider_categories (category_id, provider_profile_id);

create function private.is_public_provider(_provider_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1
    from public.provider_profiles p
    join public.provider_public_profiles pp
      on pp.provider_profile_id = p.id
    where p.id = _provider_profile_id
      and p.approval_status = 'approved'
      and pp.is_published
  );
$$;

revoke all on function private.is_public_provider(uuid) from public;
grant usage on schema private to anon;
grant execute on function private.is_public_provider(uuid) to anon, authenticated;
