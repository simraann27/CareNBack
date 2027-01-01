-- Synthetic records in an isolated transaction.
do $test$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); staff uuid:=gen_random_uuid();
  cat uuid:=gen_random_uuid(); vid uuid; sid uuid; path text;
  job uuid; cid uuid; ver timestamptz; payload jsonb; ref uuid; request uuid:=gen_random_uuid();
  form jsonb:=jsonb_build_object('fullName','Test Client','phone','12345678','email',a||'@example.invalid',
    'country','India','consentAccepted',true,'careFor','myself','selectedServices',array['Transport','Doctor']);
begin
 begin
  insert into auth.users(id,email,email_confirmed_at) values(a,a||'@example.invalid',now()),(b,b||'@example.invalid',now()),(staff,null,now());
  insert into public.user_roles(profile_id,role) values(staff,'agency_admin');
  insert into public.admin_staff(profile_id,staff_role,job_title) values(staff,'agency_admin','Test reviewer') returning id into sid;
  insert into public.service_categories(id,name,slug) values(cat,'Test '||cat,'test-'||cat);
  set local role anon;
  ref:=(public.submit_care_inquiry(request,form)->>'reference')::uuid;
  if public.submit_care_inquiry(request,form)->>'reference' is distinct from ref::text then raise exception 'Duplicate'; end if;
  begin perform public.client_journey(); raise exception 'Guest read'; exception when insufficient_privilege then null; end;
  set local role authenticated;
    perform set_config('request.jwt.claim.sub',staff::text,true);
    perform public.grant_provider_role(b);
  perform set_config('request.jwt.claim.sub',staff::text,true);
  begin perform public.manage_care_inquiry(ref,'assign',sid); raise exception 'Unverified assignment';
   exception when raise_exception then if sqlerrm not like 'An active linked%' then raise; end if; end;
  perform public.manage_care_inquiry(ref,'contacted');
  perform set_config('request.jwt.claim.sub',b::text,true);
  begin perform public.link_care_inquiry(ref); raise exception 'Wrong client linked';
   exception when raise_exception then if sqlerrm not like 'Check the reference%' then raise; end if; end;
  path:=b||'/'||gen_random_uuid()||'.pdf';
  insert into storage.objects(bucket_id,name,metadata) values('provider-documents',path,'{"size":1024,"mimetype":"application/pdf"}');
  vid:=public.vendor_profile('Test clinic','12345678','Delhi',null,null,
        jsonb_build_object(cat::text,jsonb_build_object('Specialty','Test')),array[cat],path,'test.pdf');
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.link_care_inquiry(ref);
  if public.client_journey()#>>'{inquiries,0,status}' is distinct from 'contacted' then raise exception 'Missing inquiry'; end if;
  begin perform public.manage_care_inquiry(ref,'assign',sid); raise exception 'Client assigned';
   exception when raise_exception then if sqlerrm not like 'Active admin%' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',staff::text,true);
  update public.provider_documents set verification_status='verified',reviewed_by=staff,reviewed_at=now() where provider_profile_id=vid;
  perform public.process_provider_application(vid,'approve');
  cid:=public.manage_care_inquiry(ref,'assign',sid);
  if public.manage_care_inquiry(ref,'assign',sid) is distinct from cid then raise exception 'Double assignment'; end if;
  begin
    insert into public.bookings(case_id,provider_profile_id,booking_type,title) values(cid,vid,'hotel','Wrong category');
    raise exception 'Wrong assignment accepted';
  exception when raise_exception then if sqlerrm not like 'Choose a verified vendor%' then raise; end if; end;
  insert into public.bookings(case_id,provider_profile_id,booking_type,title,scheduled_start,change_notes,status)
    values(cid,vid,'other','Consultation',now()+interval '1 day','Secret','pending_confirmation') returning id,updated_at into job,ver;
  if public.booking_inbox('agency_admin')#>>'{items,0,subject}' not like 'Assigned%' or
     (public.booking_inbox('agency_admin')->>'unread')::int<>1 then raise exception 'Admin assignment alert'; end if;
  payload:=public.booking_message_previews(null,'all',0);
  if jsonb_array_length(payload)<>3 or payload::text like '%Secret%' or payload::text like '%Consultation%'
     or payload::text not like '%Review the request in Vendor Bookings%'
     or payload::text not like '%Wait for agency confirmation%'
     or payload::text not like '%Check Admin Bookings%' then raise exception 'Assignment message snapshots'; end if;
  if exists(select from jsonb_array_elements(payload) m where (m->>'booking_ref') is distinct from left(job::text,8)
     or nullif(m->>'email_subject','') is null or nullif(m->>'email_body','') is null
     or nullif(m->>'whatsapp_body','') is null) then raise exception 'Missing channel'; end if;
  begin update public.bookings set status='confirmed',confirmation_reference='ABC',confirmed_at=now() where id=job;
    raise exception 'Premature confirmation';
    exception when raise_exception then if sqlerrm not like 'Save the request%' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.client_journey()->'cases'<>'[]'::jsonb or public.vendor_view('bookings')#>>'{items,0,id}' is distinct from job::text then raise exception 'Vendor isolation'; end if;
  begin perform public.advance_booking(job,ver,'In progress');
    raise exception 'Unconfirmed progress';
  exception when raise_exception then if sqlerrm not like 'Booking changed%' then raise; end if; end;
  perform public.vendor_response(job,ver,'accept','Secret');
  if (public.booking_inbox('provider')->>'unread')::int<>2 or public.vendor_view('notifications')#>>'{items,0,subject}' not like 'Vendor accepted%' then raise exception 'Vendor alerts'; end if;
  if public.booking_message_previews(null,'all',0)<>'[]'::jsonb or
     public.booking_message_previews((public.booking_inbox('provider')#>>'{items,0,id}')::uuid,'provider',0)#>>'{0,whatsapp_body}' not like '%agency received your acceptance%' then raise exception 'Vendor preview permission'; end if;
  if public.booking_inbox('client')->'items'<>'[]'::jsonb or public.booking_inbox('agency_admin')->'items'<>'[]'::jsonb then raise exception 'Cross-role alert'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  payload:=public.client_journey();
  if payload::text like '%Secret%' or payload#>>'{cases,0,bookings,0,history,0,label}' not like 'Vendor accepted%' then raise exception 'Unsafe response'; end if;
  perform set_config('request.jwt.claim.sub',staff::text,true);
  begin update public.bookings set booking_type='hotel' where id=job;
    raise exception 'Stale vendor acceptance';
    exception when raise_exception then if sqlerrm not like 'Create a separate booking%' then raise; end if; end;
  update public.bookings set status='confirmed',confirmation_reference='ABC',confirmed_at=now() where id=job;
  select updated_at into ver from public.bookings where id=job;
  perform set_config('request.jwt.claim.sub',a::text,true);
  begin perform public.advance_booking(job,ver,'In progress');
    raise exception 'Client progress';
  exception when raise_exception then if sqlerrm not like 'Booking changed%' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  begin perform public.advance_booking(job,ver,'Service finished');
    raise exception 'Skipped step';
  exception when raise_exception then if sqlerrm not like 'Booking changed%' then raise; end if; end;
  perform public.advance_booking(job,ver,'In progress');
  perform set_config('request.jwt.claim.sub',staff::text,true);
  perform public.transition_case_status(cid,'doctor_match_quote','Secret');
  insert into public.case_notes(case_id,visibility,body) values(cid,'internal','Secret'),(cid,'client_visible','Welcome');
  perform set_config('request.jwt.claim.sub',a::text,true);
  payload:=public.client_journey();
  if payload#>>'{cases,0,bookings,0,history,0,label}' is distinct from 'In progress' or payload::text like '%Secret%' or payload#>>'{cases,0,bookings,0,reference}' is distinct from 'ABC'
    or payload#>>'{cases,0,updates,0,body}' is distinct from 'Welcome'
    or payload#>>'{cases,0,milestones,0,status}' is distinct from 'doctor_match_quote'
    or jsonb_array_length(payload#>'{cases,0,services}')<>2 or exists(select from public.cases where id=cid)
    or exists(select from public.bookings where id=job) then raise exception 'Journey isolation or projection failed'; end if;
  payload:=public.booking_inbox('client');
  if (payload->>'unread')::int<>4 or payload::text like '%Secret%' or payload#>>'{items,1,subject}' is distinct from 'Confirmed by agency' then raise exception 'Client alerts'; end if;
  if public.booking_message_previews((payload#>>'{items,0,id}')::uuid,'client',0)#>>'{0,email_body}' not like '%In progress%' then raise exception 'Client progress preview'; end if;
  if public.booking_message_previews(null,'client',0)<>'[]'::jsonb then raise exception 'Client accessed preview list'; end if;
  perform public.read_booking_alerts('client',(payload#>>'{items,0,id}')::uuid);
  if (public.booking_inbox('client')->>'unread')::int<>3 then raise exception 'Read one'; end if;
  perform set_config('request.jwt.claim.sub',staff::text,true);
  if (public.booking_inbox('agency_admin')->>'unread')::int<>4 then raise exception 'Read isolation'; end if;
  update public.bookings set status='completed' where id=job;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.booking_inbox('client')#>>'{items,0,subject}' is distinct from 'Completed' then raise exception 'Completion alert'; end if;
  if jsonb_array_length(public.booking_message_previews((public.booking_inbox('client')#>>'{items,0,id}')::uuid,'client',0))<>1 then raise exception 'Client message missing'; end if;
  perform public.read_booking_alerts('client');
  if (public.booking_inbox('client')->>'unread')::int<>0 then raise exception 'Read all'; end if;
  if public.submit_care_inquiry(gen_random_uuid(),form)->>'linked' is distinct from 'true' then raise exception 'Signed in submit'; end if;
  perform set_config('request.jwt.claim.sub',staff::text,true);
  payload:=public.booking_message_previews(null,'client',0);
  if jsonb_array_length(payload)<>5 or payload#>>'{0,email_subject}' not like '%Completed'
    or payload#>>'{0,whatsapp_body}' not like '%complete%' or payload::text like '%Secret%'
    or payload::text like '%ABC%' then raise exception 'Unexpected notification body or duplicate snapshot'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if public.booking_message_previews((payload#>>'{0,id}')::uuid,'client',0)<>'[]'::jsonb then raise exception 'Cross-account preview'; end if;
  raise exception 'Rollback' using errcode='ZX021';
 exception when sqlstate 'ZX021' then null;
 end;
 if exists(select from auth.users where id=a) or exists(select from public.care_inquiries where id=ref) then raise exception 'Cleanup'; end if;
end $test$;
