create function public.review_provider_profile(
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

end;
$$;

create function public.set_provider_listing_published(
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
    where p.id = _provider_profile_id and p.approval_status = 'approved'
  ) then
    raise exception 'only approved providers can be published' using errcode = '22023';
  end if;

  update public.provider_public_profiles
  set is_published = _is_published
  where provider_profile_id = _provider_profile_id;

  if not found then
    raise exception 'public provider profile not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.review_provider_profile(
  uuid, public.provider_approval_status
) from public, anon;
revoke all on function public.set_provider_listing_published(uuid, boolean)
  from public, anon;
grant execute on function public.review_provider_profile(
  uuid, public.provider_approval_status
) to authenticated;
grant execute on function public.set_provider_listing_published(uuid, boolean)
  to authenticated;
