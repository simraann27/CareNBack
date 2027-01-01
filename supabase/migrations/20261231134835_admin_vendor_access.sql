-- An admin grants portal access. Approved-vendor operations still require
-- private.has_role('provider') and private.vendor_id(), including after suspension.
insert into public.service_categories(name,slug,sort_order)
select 'Travel Agency','travel-agency',65
where not exists(select from public.service_categories where slug='travel-agency' or lower(name)='travel agency');

create or replace function public.grant_provider_role(_profile_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('agency_admin') or _profile_id=auth.uid() then
    raise exception 'Only an active administrator can grant another client vendor access';
  end if;
  perform 1 from public.profiles p where p.id=_profile_id and p.account_status='active'
    and exists(select from public.user_roles r where r.profile_id=p.id and r.role='client')
    and not exists(select from public.user_roles r where r.profile_id=p.id and r.role='agency_admin')
    for update;
  if not found then raise exception 'Choose an active client account'; end if;
  if exists(select from public.provider_profiles where owner_profile_id=_profile_id
    and approval_status in ('rejected','suspended')) then
    raise exception 'Review this account in Providers before restoring access'; end if;
  insert into public.user_roles(profile_id,role,granted_by) values(_profile_id,'provider',auth.uid())
    on conflict(profile_id,role) do nothing;
  if found then
    perform private.record_audit('vendor.access_granted','profile',_profile_id::text,'Vendor portal access granted');
  end if;
end $$;
revoke all on function public.grant_provider_role(uuid) from public,anon;
grant execute on function public.grant_provider_role(uuid) to authenticated;

create function private.vendor_portal_access() returns boolean
language sql stable security definer set search_path='' as $$
  select private.has_role('client') and exists(
    select from public.user_roles where profile_id=auth.uid() and role='provider'
  ) and not exists(
    select from public.provider_profiles where owner_profile_id=auth.uid() and approval_status in ('rejected','suspended')
  )
$$;
revoke all on function private.vendor_portal_access() from public,anon;
grant execute on function private.vendor_portal_access() to authenticated;
alter policy effective_role_membership on public.user_roles using (
  profile_id<>(select auth.uid()) or private.has_role(role)
  or (role='provider' and (select private.vendor_portal_access()))
);
create policy vendor_registration_access on storage.objects as restrictive for insert to authenticated
  with check (bucket_id<>'provider-documents' or (select private.vendor_portal_access()) or (select private.has_role('provider')));

create or replace function public.submit_provider_application(
  _business text, _phone text, _city text, _categories uuid[], _path text, _filename text
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  applicant_id uuid := auth.uid();
  p public.provider_profiles;
  meta jsonb;
begin
  if not private.vendor_portal_access() then raise exception 'Vendor access must be granted by an administrator'; end if;
  if cardinality(_categories) is distinct from 1 then raise exception 'Select one provider type'; end if;
  if coalesce(length(trim(_business)),0) not between 2 and 150
    or coalesce(length(trim(_phone)),0) not between 6 and 32
    or coalesce(length(trim(_city)),0) not between 2 and 100
    or coalesce(length(trim(_filename)),0) not between 1 and 255
    or coalesce(cardinality(_categories),0)=0
    or cardinality(_categories)<>(select count(*) from public.service_categories where is_active and id=any(_categories))
    then raise exception 'Check business details and active categories'; end if;
  select * into p from public.provider_profiles where owner_profile_id=applicant_id for update;
  if found and (p.approval_status<>'pending' or p.correction_requested_at is null)
    then raise exception 'Application is not open for changes'; end if;
  select metadata into meta from storage.objects where bucket_id='provider-documents'
    and name=_path and split_part(name,'/',1)=applicant_id::text for update;
  if not found or exists(select from public.provider_documents where storage_path=_path)
    then raise exception 'Upload a new credential'; end if;
  if p.id is null then
    insert into public.provider_profiles(owner_profile_id,business_name,contact_phone,city_label)
    values(applicant_id,trim(_business),trim(_phone),trim(_city)) returning * into p;
  else
    update public.provider_profiles set business_name=trim(_business),contact_phone=trim(_phone),
      city_label=trim(_city),correction_notes=null,correction_requested_at=null where id=p.id;
    delete from public.provider_categories where provider_profile_id=p.id;
  end if;
  insert into public.provider_public_profiles(provider_profile_id,display_name)
    values(p.id,trim(_business)) on conflict(provider_profile_id) do update
    set display_name=excluded.display_name,is_published=false;
  insert into public.provider_categories(provider_profile_id,category_id)
    select p.id,unnest(_categories);
  insert into public.provider_documents(provider_profile_id,document_type,file_name,storage_path,mime_type,file_size_bytes,created_at)
    values(p.id,'credential',_filename,_path,meta->>'mimetype',(meta->>'size')::bigint,clock_timestamp());
  return p.id;
end $$;
revoke all on function public.submit_provider_application(text,text,text,uuid[],text,text) from public,anon;
grant execute on function public.submit_provider_application(text,text,text,uuid[],text,text) to authenticated;

-- Retain access when the reviewer requests corrections.
create or replace function public.process_provider_application(
  _provider_profile_id uuid, _action text, _notes text default null,
  _publish_if_approved boolean default false, _verification_expires_at date default null,
  _notify_applicant boolean default true
) returns public.provider_profiles language plpgsql security definer set search_path='' as $$
declare p public.provider_profiles;
begin
  if not private.has_role('agency_admin') then raise exception 'Active admin required'; end if;
  select * into strict p from public.provider_profiles where id=_provider_profile_id for update;
  if p.owner_profile_id=auth.uid() or _publish_if_approved or _action is null or not (
    (p.approval_status='pending' and _action in ('approve','reject','request_corrections'))
    or (p.approval_status='approved' and _action='suspend')
    or (p.approval_status='suspended' and _action='reactivate')
  ) then raise exception 'Invalid review transition or publication request'; end if;
  if _action in ('approve','reactivate') and (p.correction_requested_at is not null or
    not exists(select from public.provider_documents d where d.provider_profile_id=p.id
      and d.verification_status='verified' and (d.expires_at is null or d.expires_at>=current_date)
      and d.id=(select id from public.provider_documents where provider_profile_id=p.id
                order by created_at desc,id desc limit 1)))
    then raise exception 'Verify the latest credential before approval'; end if;
  p := private.process_provider_application(p.id,_action,_notes,false,_verification_expires_at,_notify_applicant);
  if p.approval_status in ('approved','pending') then
    insert into public.user_roles(profile_id,role,granted_by) values(p.owner_profile_id,'provider',auth.uid())
      on conflict(profile_id,role) do nothing;
  else
    delete from public.user_roles where profile_id=p.owner_profile_id and role='provider';
  end if;
  return p;
end $$;

-- The portal can open for setup without returning any operational vendor data.
create or replace function public.vendor_view(_section text,_page integer default 0,_ticket uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
  select case when not private.has_role('provider') and private.vendor_portal_access()
    then jsonb_build_object('setup',true)
    else private.vendor_view(_section,_page,_ticket) end
$$;
