-- One agency booking, with private vendor inventory kept separate.
alter table public.bookings drop constraint bookings_type_check;
alter table public.bookings add constraint bookings_type_check check (
 booking_type in ('doctor_appointment','hospital_visit','diagnostic_test','hotel','airport_transfer','local_transport','pharmacy','travel_booking','other')
);
alter table public.bookings add column vendor_progress text;

create function private.allowed_booking_types(slug text) returns text[]
language sql immutable set search_path='' as $$
 select case slug
 when 'hotel' then array['hotel']
 when 'doctor' then array['doctor_appointment']
 when 'hospital' then array['hospital_visit','doctor_appointment','diagnostic_test']
 when 'pharmacy' then array['pharmacy']
 when 'diagnostic-lab' then array['diagnostic_test']
 when 'travel-agency' then array['travel_booking','airport_transfer','local_transport']
 when 'travel-transport' then array['airport_transfer','local_transport']
 else array['other'] end
$$;

create view private.assignable_vendors as
 select p.id, array_agg(distinct t.kind) as types
 from public.provider_profiles p join public.profiles u on u.id=p.owner_profile_id
 join public.user_roles r on r.profile_id=u.id and r.role='provider'
 join public.provider_categories pc on pc.provider_profile_id=p.id
 join public.service_categories c on c.id=pc.category_id and c.is_active
 cross join lateral unnest(private.allowed_booking_types(c.slug)) t(kind)
 where p.approval_status='approved' and u.account_status='active'
 and (p.verification_expires_at is null or p.verification_expires_at>=current_date)
 group by p.id;
revoke all on private.assignable_vendors from public,anon,authenticated;

create function private.booking_providers() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'business_name',p.business_name,'types',coalesce(v.types,'{}')) order by p.business_name,p.id),'[]')
 from public.provider_profiles p left join private.assignable_vendors v on v.id=p.id
 where (select private.has_role('agency_admin'))
$$;

create function private.next_booking_step(kind text,progress text) returns text[]
language sql immutable set search_path='' as $$
 with stages as (select case
 when kind='hotel' then array['Room ready','Checked in','Checked out']
 when kind in ('doctor_appointment','hospital_visit','diagnostic_test') then array['Checked in','In progress','Visit finished']
 when kind='pharmacy' then array['Preparing order','Order ready','Order fulfilled']
 when kind in ('travel_booking','airport_transfer','local_transport') then array['Ready for departure','In transit','Arrived']
 else array['In progress','Service finished'] end as steps)
 select case when progress is null then steps else steps[array_position(steps,progress)+1:] end from stages
$$;

create function private.guard_tracking() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.provider_profile_id is not null and (tg_op='INSERT' or new.provider_profile_id is distinct from old.provider_profile_id
     or (new.status='confirmed' and old.status<>'confirmed')) then
   if not exists(select from private.assignable_vendors v where v.id=new.provider_profile_id and new.booking_type=any(v.types))
     then raise exception 'Choose a verified vendor for this booking type'; end if;
 end if;
 if new.status='completed' and new.provider_profile_id is not null and
    (tg_op='INSERT' or old.status not in ('confirmed','completed') or new.provider_profile_id is distinct from old.provider_profile_id)
    then raise exception 'Confirm the assigned booking before completing it'; end if;
 if tg_op='INSERT' or new.provider_profile_id is distinct from old.provider_profile_id or new.status not in ('confirmed','completed') then
    new.vendor_progress:=null;
 elsif new.vendor_progress is distinct from old.vendor_progress then
    if new.status<>'confirmed' or old.status<>'confirmed' or private.vendor_id() is distinct from new.provider_profile_id
      or new.provider_profile_id is null or new.vendor_progress is null or
      new.vendor_progress is distinct from (private.next_booking_step(old.booking_type,old.vendor_progress))[1]
      then raise exception 'Invalid booking progress'; end if;
 end if;
 return new;
end $$;
create trigger track_guard before insert or update on public.bookings for each row execute function private.guard_tracking();

create table private.booking_history(
 id bigint generated always as identity primary key,
 booking_id uuid not null references public.bookings(id) on delete cascade,
 label text not null, created_at timestamptz not null default clock_timestamp()
);
create index booking_history_lookup on private.booking_history(booking_id,id desc);
alter table private.booking_history enable row level security;
revoke all on private.booking_history from public,anon,authenticated;

-- Only predefined labels are shared. No vendor notes, client identifiers or contact details.
create function private.track_booking() returns trigger language plpgsql security definer set search_path='' as $$
declare job uuid; event text;
begin
 if tg_table_name='provider_booking_responses' then
   if tg_op='UPDATE' and new.decision=old.decision then return new; end if;
   job:=new.booking_id;
   event:=case new.decision when 'accept' then 'Vendor accepted · Awaiting agency confirmation'
     when 'decline' then 'Vendor unavailable · Agency reviewing alternatives'
     when 'reschedule' then 'Time change requested · Agency reviewing' end;
 else
   job:=new.id;
   if tg_op='UPDATE' and new.vendor_progress is distinct from old.vendor_progress and new.vendor_progress is not null then
     event:=new.vendor_progress;
   elsif tg_op='INSERT' or (new.provider_profile_id,new.status,new.scheduled_start,new.scheduled_end,new.address,new.title,new.timezone)
     is distinct from (old.provider_profile_id,old.status,old.scheduled_start,old.scheduled_end,old.address,old.title,old.timezone) then
     event:=case new.status when 'confirmed' then 'Confirmed by agency' when 'completed' then 'Completed'
       when 'cancelled' then 'Cancelled' when 'changed' then 'Booking changed · Awaiting confirmation'
       else case when new.provider_profile_id is null then 'Agency planning' else 'Assigned · Awaiting vendor' end end;
   end if;
 end if;
 if event is not null then insert into private.booking_history(booking_id,label) values(job,event); end if;
 return new;
end $$;
create trigger track_assignment after insert or update on public.bookings for each row execute function private.track_booking();
create trigger track_response after insert or update on public.provider_booking_responses for each row execute function private.track_booking();

create function private.advance_booking(_booking uuid,_version timestamptz,_step text)
returns void language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 select * into b from public.bookings where id=_booking and provider_profile_id=private.vendor_id() for update;
 if not found or b.updated_at is distinct from _version or b.status<>'confirmed' or _step is null
    or _step is distinct from (private.next_booking_step(b.booking_type,b.vendor_progress))[1]
    or exists(select from public.provider_booking_responses where booking_id=b.id and decision in ('reschedule','decline'))
 then raise exception 'Booking changed or awaiting agency review. Refresh bookings.'; end if;
 update public.bookings set vendor_progress=_step where id=b.id;
 perform private.record_audit('booking.progress','booking',b.id::text,'Vendor updated booking progress',jsonb_build_object('step',_step));
end $$;
create function public.advance_booking(_booking uuid,_version timestamptz,_step text)
returns void language sql security invoker set search_path='' as $$ select private.advance_booking(_booking,_version,_step) $$;
create function public.booking_providers() returns jsonb language sql stable security invoker set search_path='' as $$ select private.booking_providers() $$;
revoke all on function private.guard_tracking(),private.track_booking(),private.next_booking_step(text,text),
 private.allowed_booking_types(text),private.advance_booking(uuid,timestamptz,text),public.advance_booking(uuid,timestamptz,text),
 private.booking_providers(),public.booking_providers() from public,anon,authenticated;
grant execute on function private.advance_booking(uuid,timestamptz,text),public.advance_booking(uuid,timestamptz,text),
 private.booking_providers(),public.booking_providers() to authenticated;

create or replace function private.vendor_view(_section text,_page integer default 0,_ticket uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare pid uuid:=private.vendor_id(); items jsonb; summary jsonb; skip integer:=_page*20;
begin
  if pid is null or _page is null or _page<0 then raise exception 'Active vendor required'; end if;
  select jsonb_build_object(
    'unread',(select count(*) from public.provider_notifications where provider_profile_id=pid
      and recipient_profile_id=auth.uid() and channel='in_app' and read_at is null),
    'bookings',(select count(*) from public.bookings where provider_profile_id=pid and status not in ('completed','cancelled')),
    'pending',(select count(*) from public.bookings b where provider_profile_id=pid
      and status in ('planned','pending_confirmation','changed') and not exists(
        select from public.provider_booking_responses r where r.booking_id=b.id)),
    'services',(select count(*) from public.provider_offerings where provider_profile_id=pid and availability<>'archived'),
    'documents',(select count(*) from public.provider_documents where provider_profile_id=pid and verification_status='pending'),
    'messages',(select count(*) from public.support_tickets where provider_profile_id=pid and status not in ('resolved','closed'))
  ) into summary;
  if _section in ('overview','bookings','assignments') then
    select jsonb_agg(x) into items from (
      select b.id,b.booking_type,b.status,b.scheduled_start,b.scheduled_end,b.timezone,b.address,
        b.updated_at,r.decision,r.note,b.vendor_progress,
        case when b.status='confirmed' and r.decision is null then (private.next_booking_step(b.booking_type,b.vendor_progress))[1] end next_step from public.bookings b left join public.provider_booking_responses r
        on r.booking_id=b.id and r.provider_profile_id=pid where b.provider_profile_id=pid
        and (_section='bookings' or b.status not in ('completed','cancelled'))
        order by (b.status in ('completed','cancelled')), (b.status='confirmed' or r.decision is not null),b.scheduled_start nulls last,b.id
        limit case when _section='overview' then 4 else 21 end offset skip
    ) x;
  elsif _section='services' then
    select jsonb_agg(x) into items from (select id,category_id,name,description,fee_cents,currency,availability
      from public.provider_offerings where provider_profile_id=pid order by updated_at desc,id limit 21 offset skip) x;
  elsif _section='documents' then
    select jsonb_agg(x) into items from (select id,document_type,file_name,storage_path,verification_status,expires_at,created_at
      from public.provider_documents where provider_profile_id=pid order by created_at desc,id desc limit 21 offset skip) x;
  elsif _section='messages' and _ticket is null then
    select jsonb_agg(x) into items from (select id,subject,ticket_number,status,last_message_at
      from public.support_tickets where provider_profile_id=pid order by last_message_at desc,id limit 21 offset skip) x;
  elsif _section='messages' then
    select jsonb_build_object('subject',subject,'status',status,'ticket_number',ticket_number) into strict items
      from public.support_tickets where provider_profile_id=pid and id=_ticket;
    summary:=summary||jsonb_build_object('thread',items);
    select jsonb_agg(x) into items from (select id,sender_type,body,created_at from public.support_messages
      where ticket_id=_ticket and visibility='public_reply' order by created_at desc,id desc limit 21 offset skip) x;
  elsif _section='notifications' then
    select jsonb_agg(x) into items from (select id,subject,body,read_at,created_at from public.provider_notifications
      where provider_profile_id=pid and recipient_profile_id=auth.uid() and channel='in_app'
      order by created_at desc,id desc limit 21 offset skip) x;
  elsif _section='profile' then
    select jsonb_build_object('id',p.id,'business_name',p.business_name,'contact_phone',p.contact_phone,
      'email',p.email,'city_label',p.city_label,'website_url',p.website_url,'professional_details',p.professional_details,
      'published',private.is_public_provider(pid),'verification_expires_at',p.verification_expires_at,
      'categories',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'slug',c.slug,'is_active',c.is_active)
       order by c.sort_order,c.name) from public.provider_categories pc join public.service_categories c on c.id=pc.category_id
       where pc.provider_profile_id=pid),'[]'::jsonb))
      into items from public.provider_profiles p where p.id=pid;
  else raise exception 'Unknown vendor page'; end if;
  return jsonb_build_object('summary',summary,'items',coalesce(items,'[]'::jsonb),
    'profile',case when _section='profile' then items else (
      select jsonb_build_object('business_name',p.business_name,'city_label',p.city_label,'published',private.is_public_provider(pid),
        'categories',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'slug',c.slug,'is_active',c.is_active) order by c.sort_order,c.name)
         from public.provider_categories pc join public.service_categories c on c.id=pc.category_id where pc.provider_profile_id=pid),'[]'::jsonb))
      from public.provider_profiles p where p.id=pid) end);
end $$;

create or replace function private.client_journey() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'inquiries',array(select jsonb_build_object('id',i.id,'created_at',i.created_at,'services',i.services,'status',i.status,'plan',i.plan)
   from public.care_inquiries i where i.client_profile_id=(select auth.uid()) and i.case_id is null
    and (select private.has_role('client')) order by i.created_at desc),
 'cases',array(select jsonb_build_object(
   'id',c.id,'case_number',c.case_number,'title',c.title,'status',c.status,'created_at',c.created_at,
   'destination',c.destination_city,'travel_dates',c.preferred_travel_dates,
   'coordinator',coalesce(nullif(p.full_name,''),s.job_title),
   'services',array(select jsonb_build_object('label',v.service_label,'status',v.status)
     from public.case_services v where v.case_id=c.id order by v.created_at,v.service_label),
   'bookings',array(select jsonb_build_object('id',b.id,'title',b.title,'status',b.status,
     'start',b.scheduled_start,'end',b.scheduled_end,'timezone',b.timezone,
     'history',array(select jsonb_build_object('label',h.label,'at',h.created_at)
       from private.booking_history h where h.booking_id=b.id order by h.id desc limit 30),
     'address',b.address,'provider',v.business_name,
     'reference',case when b.status in ('confirmed','completed') and not exists(
       select from public.provider_booking_responses r where r.booking_id=b.id and r.decision in ('reschedule','decline')
     ) then b.confirmation_reference end)
     from public.bookings b left join public.provider_profiles v on v.id=b.provider_profile_id
     where b.case_id=c.id order by (b.status in ('cancelled','completed')),b.scheduled_start,b.id),
   'updates',array(select jsonb_build_object('body',n.body,'created_at',n.created_at) from public.case_notes n
     where n.case_id=c.id and n.visibility='client_visible' order by n.created_at desc),
   'milestones',array(select jsonb_build_object('status',a.metadata->>'to','created_at',a.created_at)
     from public.case_activity a where a.case_id=c.id and a.event_type='status_changed' order by a.created_at desc)
 ) from public.cases c left join public.admin_staff s on s.id=c.assigned_staff_id and s.is_active
 left join public.profiles p on p.id=s.profile_id and p.account_status='active'
 where c.client_profile_id=(select auth.uid()) and (select private.has_role('client'))
 order by (c.status in ('cancelled','followup_completed')),c.updated_at desc))
$$;
