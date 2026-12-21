create function public.grant_provider_role(_profile_id uuid)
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
  if not exists (select 1 from public.profiles p where p.id = _profile_id) then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  insert into public.user_roles (profile_id, role, granted_by)
  values (_profile_id, 'provider', (select auth.uid()))
  on conflict (profile_id, role) do nothing;
end;
$$;

create function public.revoke_provider_role(_profile_id uuid)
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

  update public.provider_public_profiles pp
  set is_published = false
  from public.provider_profiles p
  where p.id = pp.provider_profile_id
    and p.owner_profile_id = _profile_id;

  delete from public.user_roles
  where profile_id = _profile_id and role = 'provider';
end;
$$;

revoke all on function public.grant_provider_role(uuid) from public, anon;
revoke all on function public.revoke_provider_role(uuid) from public, anon;
grant execute on function public.grant_provider_role(uuid) to authenticated;
grant execute on function public.revoke_provider_role(uuid) to authenticated;
