-- Apply once after reconciling the 14 historical versions and confirming the owner.
do $$
begin
  if exists (select from public.user_roles where role='agency_admin') and not exists (
    select from public.admin_staff s join public.user_roles r using(profile_id)
    join public.profiles p on p.id=s.profile_id
    where r.role='agency_admin' and s.is_super_admin and s.is_active and p.account_status='active'
  ) then
    raise exception 'Provision a verified active super admin before enabling staff enforcement';
  end if;
end $$;

create function private.active_account() returns boolean language sql stable security definer
set search_path='' as $$
  select exists(select from public.profiles where id=auth.uid() and account_status='active')
$$;
revoke all on function private.active_account() from public, anon;
grant execute on function private.active_account() to authenticated;

create or replace function private.has_role(_role public.app_role)
returns boolean language sql stable security definer set search_path='' as $$
  select private.active_account() and exists (
    select from public.user_roles r where r.profile_id=auth.uid() and r.role=_role
    and (_role <> 'agency_admin' or exists (
      select from public.admin_staff s where s.profile_id=r.profile_id and s.is_active
      and s.staff_role in ('super_admin','agency_admin')))
    and (_role <> 'provider' or exists (
      select from public.provider_profiles p where p.owner_profile_id=r.profile_id and p.approval_status='approved'))
  )
$$;

-- Apply the account check to owner-only policies as well as role-based policies.
do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','client_profiles','client_documents','admin_staff',
    'provider_profiles','provider_public_profiles','provider_categories','provider_locations',
    'provider_documents','provider_notifications','cases','case_services','case_notes','case_activity',
    'quotes','quote_items','invoices','payments','refunds','bookings','support_tickets','support_messages']
  loop
    execute format('create policy active_account_required on public.%I as restrictive for all to authenticated
      using ((select private.active_account())) with check ((select private.active_account()))',t);
  end loop;
end $$;

revoke all on public.services, public.packages, public.package_addons, public.package_services,
  public.package_price_history, public.provider_documents, public.provider_affiliations,
  public.provider_review_history, public.provider_notifications from public, anon, authenticated;
grant select on public.services, public.packages, public.package_addons, public.package_services,
  public.provider_affiliations to anon, authenticated;
grant insert,update,delete on public.services, public.packages, public.package_addons,
  public.package_services,public.provider_affiliations to authenticated;
grant select on public.package_price_history,public.provider_documents,
  public.provider_review_history,public.provider_notifications to authenticated;
grant update(verification_status,review_notes,reviewed_by,reviewed_at,expires_at)
  on public.provider_documents to authenticated;

-- Applications and changes to reviewed data go through controlled operations.
drop policy provider_private_insert_owner on public.provider_profiles;
drop policy provider_private_update_owner on public.provider_profiles;
drop policy provider_public_insert_owner on public.provider_public_profiles;
drop policy provider_public_update_owner on public.provider_public_profiles;
drop policy provider_categories_insert_owner on public.provider_categories;
drop policy provider_categories_delete_owner on public.provider_categories;
create policy provider_categories_admin_delete on public.provider_categories for delete to authenticated
using ((select private.has_role('agency_admin')));
revoke insert on public.provider_public_profiles from authenticated;
grant insert(provider_profile_id,display_name,description,website_url) on public.provider_public_profiles to authenticated;
revoke update(is_published) on public.provider_public_profiles from authenticated;
revoke execute on function public.review_provider_profile(uuid,public.provider_approval_status),
  public.grant_provider_role(uuid),public.revoke_provider_role(uuid) from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('provider-documents','provider-documents',false,10485760,array['application/pdf','image/jpeg','image/png']);

create policy provider_upload on storage.objects for insert to authenticated with check (
  bucket_id='provider-documents' and (select private.has_role('client'))
  and name ~ ('^'||(select auth.uid())::text||'/[a-f0-9-]{36}[.](pdf|png|jpg)$')
  and not exists (select from public.provider_profiles p where p.owner_profile_id=auth.uid()
    and (p.approval_status<>'pending' or p.correction_requested_at is null))
);
create policy provider_read_files on storage.objects for select to authenticated using (
  bucket_id='provider-documents' and (
    ((select private.has_role('client')) and split_part(name,'/',1)=(select auth.uid())::text)
    or ((select private.has_role('agency_admin')) and exists (
      select from public.provider_documents d where d.storage_path=objects.name))
  )
);
create policy provider_cleanup on storage.objects for delete to authenticated using (
  bucket_id='provider-documents' and (select private.has_role('client'))
  and split_part(name,'/',1)=(select auth.uid())::text
  and not exists (select from public.provider_documents d where d.storage_path=objects.name)
);

create function public.submit_provider_application(
  _business text, _phone text, _city text, _categories uuid[], _path text, _filename text
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  p public.provider_profiles;
  meta jsonb;
begin
  if not private.has_role('client') then raise exception 'Active client required'; end if;
  if coalesce(length(trim(_business)),0) not between 2 and 150
    or coalesce(length(trim(_phone)),0) not between 6 and 32
    or coalesce(length(trim(_city)),0) not between 2 and 100
    or coalesce(length(trim(_filename)),0) not between 1 and 255
    or coalesce(cardinality(_categories),0)=0
    or cardinality(_categories)<>(select count(*) from public.service_categories where is_active and id=any(_categories))
    then raise exception 'Check business details and active categories'; end if;
  select * into p from public.provider_profiles where owner_profile_id=owner_id for update;
  if found and (p.approval_status<>'pending' or p.correction_requested_at is null)
    then raise exception 'Application is not open for changes'; end if;
  select metadata into meta from storage.objects where bucket_id='provider-documents'
    and name=_path and split_part(name,'/',1)=owner_id::text for update;
  if not found or exists(select from public.provider_documents where storage_path=_path)
    then raise exception 'Upload a new credential'; end if;
  if p.id is null then
    insert into public.provider_profiles(owner_profile_id,business_name,contact_phone,city_label)
    values(owner_id,trim(_business),trim(_phone),trim(_city)) returning * into p;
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

-- Preserve audit and notification logic but enforce transitions before calling it.
alter function public.process_provider_application(uuid,text,text,boolean,date,boolean) set schema private;
revoke all on function private.process_provider_application(uuid,text,text,boolean,date,boolean) from public,anon,authenticated;
create function public.process_provider_application(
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
  if p.approval_status='approved' then
    insert into public.user_roles(profile_id,role,granted_by) values(p.owner_profile_id,'provider',auth.uid())
      on conflict(profile_id,role) do nothing;
  else
    delete from public.user_roles where profile_id=p.owner_profile_id and role='provider';
  end if;
  return p;
end $$;
revoke all on function public.process_provider_application(uuid,text,text,boolean,date,boolean) from public,anon;
grant execute on function public.process_provider_application(uuid,text,text,boolean,date,boolean) to authenticated;

-- Approved vendors may update their private contact number without editing review fields.
create function public.update_provider_phone(_phone text) returns void
language plpgsql security definer set search_path='' as $$
declare provider_id uuid;
begin
  if not private.has_role('provider') or coalesce(length(trim(_phone)),0) not between 6 and 32 then
    raise exception 'An approved provider and a valid contact number are required';
  end if;
  update public.provider_profiles set contact_phone=trim(_phone)
    where owner_profile_id=auth.uid() and approval_status='approved' returning id into strict provider_id;
  perform private.record_audit('provider.contact_updated','provider_profile',provider_id::text,
    'Provider updated their contact number');
end $$;
revoke all on function public.update_provider_phone(text) from public,anon;
grant execute on function public.update_provider_phone(text) to authenticated;

-- An inactive staff member must not retain the admin UI through their own role row.
create policy effective_role_membership on public.user_roles as restrictive for select to authenticated
using (profile_id <> (select auth.uid()) or private.has_role(role));

create or replace function private.is_public_provider(_provider_profile_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select from public.provider_profiles p
    join public.profiles owner_profile on owner_profile.id=p.owner_profile_id
    join public.provider_public_profiles pp on pp.provider_profile_id=p.id
    join public.user_roles r on r.profile_id=p.owner_profile_id and r.role='provider'
    where p.id=_provider_profile_id and p.approval_status='approved' and pp.is_published
      and owner_profile.account_status='active'
      and (p.verification_expires_at is null or p.verification_expires_at>=current_date)
  )
$$;
