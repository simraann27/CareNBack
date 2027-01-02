-- Isolated, rolled-back workspace test. No outbound mail, public uploads or real patient data.
do $test$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); staff uuid:=gen_random_uuid();
  cat uuid:=gen_random_uuid(); vid uuid; second_id uuid; uid uuid; pid uuid; path text;
  operation uuid; form jsonb;
  job uuid; caseid uuid; topic uuid; ver timestamptz; payload jsonb; service uuid;
begin
  begin
    insert into auth.users(id,raw_user_meta_data) values(a,'{}'),(b,'{}'),(staff,'{}');
    insert into public.user_roles(profile_id,role) values(staff,'agency_admin');
    insert into public.admin_staff(profile_id,staff_role,job_title) values(staff,'agency_admin','Test reviewer');
    insert into public.service_categories(id,name,slug) values(cat,'Test '||cat,'test-'||cat);
    set local role authenticated;
    perform set_config('request.jwt.claim.sub',staff::text,true);
    perform public.grant_provider_role(a);
    perform public.grant_provider_role(b);
    foreach uid in array array[a,b] loop
      perform set_config('request.jwt.claim.sub',uid::text,true);
      path:=uid||'/'||gen_random_uuid()||'.pdf';
      insert into storage.objects(bucket_id,name,metadata) values('provider-documents',path,'{"size":1024,"mimetype":"application/pdf"}');
      pid:=public.vendor_profile('Test clinic','12345678','Delhi',null,null,
        jsonb_build_object(cat::text,jsonb_build_object('Specialty','Test')),array[cat],path,'test.pdf');
      perform set_config('request.jwt.claim.sub',staff::text,true);
      update public.provider_documents set verification_status='verified',reviewed_by=staff,reviewed_at=now() where provider_profile_id=pid;
      perform public.process_provider_application(pid,'approve');
      if uid=a then vid:=pid; else second_id:=pid; end if;
    end loop;
    insert into public.cases(case_number,client_profile_id,title) values('test-'||a,staff,'Internal case') returning id into caseid;
    insert into public.bookings(case_id,provider_profile_id,booking_type,title,scheduled_start,change_notes)
      values(caseid,vid,'other','Private title',now()+interval '1 day','Staff only') returning id,updated_at into job,ver;
    perform set_config('request.jwt.claim.sub',a::text,true);
    form:='{"reference":"REF-1","detail":"Service","resource":"Desk","quantity":1,"status":"Requested"}';
    operation:=public.save_vendor_operation(cat,null,null,form);
    perform public.save_vendor_operation(cat,operation,1,form);
    begin
      perform public.save_vendor_operation(cat,operation,1,form);
      raise exception 'Stale record edit accepted';
    exception when raise_exception then if sqlerrm not like 'Record changed%' then raise; end if; end;
    begin
      perform public.save_vendor_operation(gen_random_uuid(),null,null,form);
      raise exception 'Wrong type accepted';
    exception when raise_exception then if sqlerrm not like 'Approved provider type%' then raise; end if; end;
    if public.vendor_operations_page(cat,'Requested','ref-1',0)#>>'{records,0,id}' is distinct from operation::text then raise exception 'Missing record'; end if;
    perform public.vendor_profile('Updated clinic','12345678','Delhi','test@example.invalid',null,
      jsonb_build_object(cat::text,jsonb_build_object('Specialty','Consultation')));
    if public.vendor_view('profile')#>>'{items,business_name}'<>'Updated clinic' then raise exception 'Profile save failed'; end if;
    path:=a||'/'||gen_random_uuid()||'.pdf';
    insert into storage.objects(bucket_id,name,metadata) values('provider-documents',path,'{"size":2048,"mimetype":"application/pdf"}');
    perform public.vendor_credential(path,'renewal.pdf','licence',current_date+100);
    if jsonb_array_length(public.vendor_view('documents')->'items')<>2 then raise exception 'Missing document'; end if;
    perform public.vendor_offering(null,cat,'Test service','Description','available',12345,'INR');
    service:=(public.vendor_view('services')#>>'{items,0,id}')::uuid;
    perform public.vendor_offering(service,cat,'Test service','Description','paused',12345,'INR');
    payload:=public.vendor_view('bookings');
    if payload#>>'{items,0,id}' is distinct from job::text or payload::text like '%Staff only%'
      or payload::text like '%Private title%' or payload::text like '%'||caseid||'%'
      or exists(select from public.bookings where id=job) then raise exception 'Booking visibility'; end if;
    perform public.vendor_response(job,ver,'reschedule','Tomorrow at 10 IST');
    topic:=public.vendor_message(null,'Test message','How do I update this?');
    perform set_config('request.jwt.claim.sub',b::text,true);
    if public.vendor_operations_page(cat,'','',0)->'records'<>'[]'::jsonb then raise exception 'Cross-vendor record leak'; end if;
    begin
      perform public.save_vendor_operation(cat,operation,2,form);
      raise exception 'Cross-vendor record edit accepted';
    exception when raise_exception then if sqlerrm not like 'Record changed%' then raise; end if; end;
    if public.vendor_view('bookings')->'items'<>'[]'::jsonb or public.vendor_view('services')->'items'<>'[]'::jsonb
      or public.vendor_view('messages')->'items'<>'[]'::jsonb then raise exception 'Cross-vendor disclosure'; end if;
    begin
      perform public.vendor_response(job,ver,'accept','');
      raise exception 'Cross-vendor response succeeded';
    exception when raise_exception then if sqlerrm not like 'Assignment changed%' then raise; end if; end;
    begin
      perform public.vendor_message(topic,null,'Wrong vendor');
      raise exception 'Cross-vendor reply succeeded';
    exception when raise_exception then if sqlerrm not like 'Conversation unavailable%' then raise; end if; end;
    perform set_config('request.jwt.claim.sub',staff::text,true);
    perform public.start_vendor_conversation(vid,'Agency follow-up','Second thread');
    if not exists(select from public.provider_offerings where id=service and availability='paused')
      or not exists(select from public.provider_booking_responses where booking_id=job and decision='reschedule')
      then raise exception 'Admin visibility'; end if;
    insert into public.support_messages(ticket_id,sender_type,body,visibility) values
      (topic,'staff','Secret note','internal_note'),(topic,'staff','Agency reply','public_reply');
    update public.bookings set scheduled_start=now()+interval '2 days' where id=job;
    if public.booking_inbox('agency_admin')#>>'{items,0,subject}' not like 'Rescheduled%' then raise exception 'Reschedule alert'; end if;
    if public.booking_message_previews(null,'client',0)#>>'{0,whatsapp_body}' not like '%proposed a new time%' then raise exception 'Reschedule message'; end if;
    if exists(select from public.provider_booking_responses where booking_id=job) then raise exception 'Stale response'; end if;
    perform set_config('request.jwt.claim.sub',a::text,true);
    if jsonb_array_length(public.vendor_view('messages')->'items')<>2 then raise exception 'Agency conversation'; end if;
    payload:=public.vendor_view('messages',0,topic);
    if payload::text like '%Secret note%' or payload::text not like '%Agency reply%' then raise exception 'Message visibility'; end if;
    perform public.vendor_message(topic,null,'Thank you');
    if (public.vendor_view('notifications')#>>'{summary,unread}')::int<2 then raise exception 'Alerts missing'; end if;
    perform public.vendor_read(null);
    if (public.vendor_view('overview')#>>'{summary,unread}')::int<>0 then raise exception 'Alerts not read'; end if;
    perform set_config('request.jwt.claim.sub',staff::text,true);
    update public.bookings set provider_profile_id=second_id,status='pending_confirmation' where id=job returning updated_at into ver;
    perform set_config('request.jwt.claim.sub',a::text,true);
    if public.booking_inbox('provider')#>>'{items,0,subject}' is distinct from 'Assignment removed' then raise exception 'Previous vendor alert'; end if;
    if public.vendor_view('assignments')->'items'<>'[]'::jsonb then raise exception 'Previous vendor retained assignment'; end if;
    perform set_config('request.jwt.claim.sub',b::text,true);
    if public.vendor_view('assignments')#>>'{items,0,id}' is distinct from job::text then raise exception 'Reassignment missing'; end if;
    perform set_config('request.jwt.claim.sub',staff::text,true);
    update public.bookings set status='cancelled' where id=job;
    perform set_config('request.jwt.claim.sub',b::text,true);
    if public.vendor_view('assignments')->'items'<>'[]'::jsonb or public.vendor_view('bookings')#>>'{items,0,status}' is distinct from 'cancelled' then raise exception 'Cancellation missing'; end if;
    raise exception 'Rollback' using errcode='ZX020';
  exception when sqlstate 'ZX020' then null;
  end;
  if exists(select from auth.users where id in (a,b,staff)) or exists(select from public.support_tickets where id=topic)
    or exists(select from public.provider_profiles where id in (vid,second_id)) then raise exception 'Fixture cleanup'; end if;
end $test$;
select 'Vendor workspace checks passed and rolled back' as result;
