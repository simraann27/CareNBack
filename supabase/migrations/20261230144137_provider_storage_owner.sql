-- The hosted storage.objects table also has an owner_id column.
create or replace function public.submit_provider_application(
  _business text, _phone text, _city text, _categories uuid[], _path text, _filename text
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  applicant_id uuid := auth.uid();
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
