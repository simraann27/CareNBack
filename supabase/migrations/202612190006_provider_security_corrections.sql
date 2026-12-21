-- Invalid historical reviews return to pending and any listing is unpublished.
update public.provider_public_profiles pp
set is_published = false
where exists (
  select 1 from public.provider_profiles p
  where p.id = pp.provider_profile_id
    and p.approval_status <> 'pending'
    and (p.reviewed_by is null or p.reviewed_at is null)
);

update public.provider_profiles
set approval_status = 'pending', reviewed_by = null, reviewed_at = null
where approval_status <> 'pending'
  and (reviewed_by is null or reviewed_at is null);

alter table public.provider_profiles
  drop constraint provider_review_consistency_check;
alter table public.provider_profiles
  add constraint provider_review_consistency_check check (
    (approval_status = 'pending' and reviewed_at is null and reviewed_by is null)
    or (approval_status <> 'pending'
      and reviewed_at is not null and reviewed_by is not null)
  );

create or replace function private.is_public_provider(_provider_profile_id uuid)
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
    join public.provider_public_profiles pp on pp.provider_profile_id = p.id
    join public.user_roles ur
      on ur.profile_id = p.owner_profile_id and ur.role = 'provider'
    where p.id = _provider_profile_id
      and p.approval_status = 'approved'
      and pp.is_published
  );
$$;

create policy provider_categories_admin_insert
on public.provider_categories for insert to authenticated
with check ((select private.has_role('agency_admin')));

drop policy provider_categories_delete_owner on public.provider_categories;
create policy provider_categories_delete_owner
on public.provider_categories for delete to authenticated
using (
  exists (
    select 1 from public.provider_profiles p
    where p.id = provider_profile_id
      and (
        (p.owner_profile_id = (select auth.uid())
          and (select private.has_role('provider')))
        or (select private.has_role('agency_admin'))
      )
  )
);

create or replace function public.review_provider_profile(
  _provider_profile_id uuid,
  _status public.provider_approval_status
)
returns void
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;
  if _status = 'pending' then
    raise exception 'review status cannot be pending' using errcode = '22023';
  end if;

  update public.provider_profiles
  set approval_status = _status,
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = _provider_profile_id;
  if not found then
    raise exception 'provider profile not found' using errcode = 'P0002';
  end if;

  if _status <> 'approved' then
    update public.provider_public_profiles
    set is_published = false
    where provider_profile_id = _provider_profile_id;
  end if;
end;
$$;

create or replace function public.set_provider_listing_published(
  _provider_profile_id uuid,
  _is_published boolean
)
returns void
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
begin
  if not (select private.has_role('agency_admin')) then
    raise exception 'agency admin role required' using errcode = '42501';
  end if;
  if _is_published and not exists (
    select 1 from public.provider_profiles p
    join public.provider_public_profiles pp
      on pp.provider_profile_id = p.id
    where p.id = _provider_profile_id
      and p.approval_status = 'approved'
      and length(btrim(pp.display_name)) > 0
  ) then
    raise exception 'provider must be approved and have a public profile'
      using errcode = '22023';
  end if;
  if _is_published and not exists (
    select 1
    from public.provider_categories pc
    join public.service_categories c on c.id = pc.category_id
    where pc.provider_profile_id = _provider_profile_id and c.is_active
  ) then
    raise exception 'provider must have an active category to be published'
      using errcode = '22023';
  end if;

  update public.provider_public_profiles
  set is_published = _is_published
  where provider_profile_id = _provider_profile_id;
  if not found then
    raise exception 'public provider profile not found' using errcode = 'P0002';
  end if;
end;
$$;
