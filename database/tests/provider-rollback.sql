-- Run as database owner. All fixtures are confined to a rolled-back subtransaction.
-- Simulates Auth and Storage metadata only. No user credentials or file bodies.
do $test$
declare
  applicant uuid := gen_random_uuid();
  other_client uuid := gen_random_uuid();
  reviewer uuid := gen_random_uuid();
  category uuid := gen_random_uuid();
  provider uuid;
  path text;
  original_path text;
  rejected uuid;
  rejected_path text;
begin
  begin
    insert into auth.users(id, raw_user_meta_data)
    values (applicant,'{}'), (other_client,'{}'), (reviewer,'{}');
    insert into public.user_roles(profile_id,role) values(reviewer,'agency_admin');
    insert into public.admin_staff(profile_id,staff_role,job_title)
    values(reviewer,'agency_admin','Temporary reviewer');
    insert into public.service_categories(id,name,slug)
    values(category,'Rollback test '||category,'rollback-'||category);

    set local role authenticated;
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.grant_provider_role(applicant);
    perform public.grant_provider_role(other_client);
    perform set_config('request.jwt.claim.sub',applicant::text,true);
    if not private.has_role('client') or private.has_role('provider') then
      raise exception 'Unexpected default roles';
    end if;
    original_path := applicant||'/'||gen_random_uuid()||'.pdf';
    insert into storage.objects(bucket_id,name,metadata)
      values('provider-documents',original_path,'{"size":100,"mimetype":"application/pdf"}');
    provider := public.submit_provider_application('Rollback test','12345678','Delhi',array[category],original_path,'initial.pdf');
    if not exists(select from public.provider_profiles where id=provider and approval_status='pending')
       or private.has_role('provider') then raise exception 'Pending application failed'; end if;
    begin
      perform public.process_provider_application(provider,'approve');
      raise exception 'Applicant could approve';
    exception when raise_exception then
      if sqlerrm <> 'Active admin required' then raise; end if;
    end;

    perform set_config('request.jwt.claim.sub',other_client::text,true);
    if exists(select from public.provider_profiles where id=provider)
      or exists(select from storage.objects where bucket_id='provider-documents' and name=original_path)
      or exists(select from public.provider_documents where provider_profile_id=provider)
      then raise exception 'Cross-client access'; end if;

    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    if not exists(select from storage.objects where bucket_id='provider-documents' and name=original_path)
      then raise exception 'Reviewer cannot read credential'; end if;
    begin
      perform public.process_provider_application(provider,'approve');
      raise exception 'Unverified approval accepted';
    exception when raise_exception then
      if sqlerrm <> 'Verify the latest credential before approval' then raise; end if;
    end;
    perform public.process_provider_application(provider,'request_corrections','Replace credential');
    perform set_config('request.jwt.claim.sub',applicant::text,true);
    if not exists(select from public.provider_profiles where id=provider and correction_notes='Replace credential')
      then raise exception 'Missing correction request'; end if;
    path := applicant||'/'||gen_random_uuid()||'.pdf';
    insert into storage.objects(bucket_id,name,metadata)
      values('provider-documents',path,'{"size":120,"mimetype":"application/pdf"}');
    if public.submit_provider_application('Rollback test','12345678','Delhi',array[category],path,'revised.pdf')
       is distinct from provider then raise exception 'Resubmission failed'; end if;
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    update public.provider_documents set verification_status='verified', reviewed_by=reviewer, reviewed_at=now()
      where provider_profile_id=provider and storage_path=original_path;
    begin
      perform public.process_provider_application(provider,'approve');
      raise exception 'An earlier credential satisfied the new submission';
    exception when raise_exception then
      if sqlerrm <> 'Verify the latest credential before approval' then raise; end if;
    end;
    update public.provider_documents set verification_status='verified', reviewed_by=reviewer, reviewed_at=now()
      where provider_profile_id=provider and storage_path=path;
    if not found then raise exception 'Credential review failed'; end if;
    perform public.process_provider_application(provider,'approve');
    perform set_config('request.jwt.claim.sub',applicant::text,true);
    if not private.has_role('client') or not private.has_role('provider')
      or private.is_public_provider(provider) then raise exception 'Approval or listing isolation failed'; end if;
    perform public.update_provider_phone('87654321');
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.set_provider_listing_published(provider,true);
    update public.provider_public_profiles set directory_service='Visit',directory_city='Delhi',
      directory_price_cents=150000,directory_currency='INR',directory_phone='+911234567890'
      where provider_profile_id=provider;
    set local role anon;
    if not exists(select from public.provider_public_profiles where provider_profile_id=provider
      and directory_price_cents=150000 and directory_phone='+911234567890')
      then raise exception 'Publication failed'; end if;
    if has_table_privilege('anon','public.provider_profiles','select') or
       has_table_privilege('anon','public.provider_offerings','select')
      then raise exception 'Private provider fields exposed'; end if;
    set local role authenticated;
    update public.provider_profiles set verification_expires_at=current_date-1 where id=provider;
    set local role anon;
    if exists(select from public.provider_public_profiles where provider_profile_id=provider)
      then raise exception 'Expired listing is visible'; end if;
    set local role authenticated;
    update public.provider_profiles set verification_expires_at=current_date+30 where id=provider;
    perform set_config('request.jwt.claim.sub',applicant::text,true);
    update public.provider_public_profiles set directory_price_cents=0 where provider_profile_id=provider;
    if found then raise exception 'Vendor changed a public price'; end if;
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.process_provider_application(provider,'suspend');
    perform set_config('request.jwt.claim.sub',applicant::text,true);
    if private.has_role('provider') or private.is_public_provider(provider)
      then raise exception 'Suspension failed'; end if;
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.process_provider_application(provider,'reactivate');
    if not exists(select from public.provider_review_history where provider_profile_id=provider and action='approved')
      or not exists(select from public.provider_notifications where provider_profile_id=provider and delivery_status='queued_no_provider')
      then raise exception 'Missing review history or notification'; end if;
    perform set_config('request.jwt.claim.sub',applicant::text,true);
    if not private.has_role('provider') or private.is_public_provider(provider)
      then raise exception 'Reactivation must keep listing hidden'; end if;
    perform set_config('request.jwt.claim.sub',other_client::text,true);
    rejected_path := other_client||'/'||gen_random_uuid()||'.pdf';
    insert into storage.objects(bucket_id,name,metadata)
      values('provider-documents',rejected_path,'{"size":100,"mimetype":"application/pdf"}');
    rejected := public.submit_provider_application('Rejection test','12345678','Delhi',array[category],rejected_path,'test.pdf');
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.process_provider_application(rejected,'reject','Rejected fixture');
    perform set_config('request.jwt.claim.sub',other_client::text,true);
    if not exists(select from public.provider_profiles where id=rejected and approval_status='rejected')
      or private.has_role('provider') or private.is_public_provider(rejected)
      then raise exception 'Rejection failed'; end if;
    raise exception 'Roll back passing test' using errcode='ZX019';
  exception when sqlstate 'ZX019' then null;
  end;
  if exists(select from auth.users where id in (applicant,other_client,reviewer))
    or exists(select from public.service_categories where id=category)
    or exists(select from public.provider_profiles where id in (provider,rejected))
    or exists(select from storage.objects where name in (original_path,path,rejected_path))
    then raise exception 'Fixture rollback failed'; end if;
end $test$;
select 'provider lifecycle passed, fixtures rolled back' as result;
