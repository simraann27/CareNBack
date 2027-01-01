-- A guest inquiry is never linked solely by matching a typed address.
create table public.care_inquiries (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  client_profile_id uuid references public.profiles(id) on delete restrict,
  case_id uuid unique references public.cases(id) on delete restrict,
  full_name text not null check(length(full_name) between 2 and 120),
  email text not null check(length(email)<=254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  phone text not null check(length(phone) between 6 and 32),
  country text not null check(length(country) between 2 and 100),
  care_for text not null check(care_for in ('myself','family-member')),
  services text[] not null check(cardinality(services)<=12),
  plan text not null check(plan in ('','Basic','Popular','Custom')),
  travel_dates text not null check(length(travel_dates)<=160),
  details text not null check(length(details)<=1200),
  consent_at timestamptz not null default now(),
  status text not null default 'received' check(status in ('received','contacted','assigned','closed')),
  created_at timestamptz not null default now(),
  check ((status='assigned')=(case_id is not null)),
  check (case_id is null or client_profile_id is not null)
);
alter table public.care_inquiries enable row level security;
revoke all on public.care_inquiries from public,anon,authenticated;
grant select(id,client_profile_id,case_id,full_name,email,phone,country,care_for,services,plan,travel_dates,details,consent_at,status,created_at)
  on public.care_inquiries to authenticated;
create policy intake_staff on public.care_inquiries for select to authenticated using ((select private.has_role('agency_admin')));
create index intake_owner on public.care_inquiries(client_profile_id,created_at desc);
create index intake_queue on public.care_inquiries(status,created_at desc);
create index intake_limits on public.care_inquiries(email,created_at desc);
create index journey_services on public.case_services(case_id,created_at);
create index journey_bookings on public.bookings(case_id,scheduled_start);
create index journey_activity on public.case_activity(case_id,created_at desc) where event_type='status_changed';

create function private.submit_care_inquiry(_request uuid,_form jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid:=auth.uid(); address text:=lower(trim(_form->>'email'));
  choices text[]; existing public.care_inquiries; ref uuid;
begin
  if uid is not null and not private.has_role('client') then raise exception 'Active client account required'; end if;
  if _request is null or _form is null or octet_length(_form::text)>12000
    or _form->'consentAccepted' is distinct from 'true'::jsonb
    or jsonb_typeof(_form->'selectedServices') is distinct from 'array'
    then raise exception 'Check your details and contact consent'; end if;
  select coalesce(array_agg(distinct trim(v)),'{}') into choices
    from jsonb_array_elements_text(_form->'selectedServices') v;
  if exists(select from unnest(choices) s where s is null or length(s) not between 1 and 100)
    then raise exception 'Check requested services'; end if;
  perform pg_advisory_xact_lock(hashtextextended(address,78));
  select * into existing from public.care_inquiries where request_id=_request;
  if found then
    if existing.email<>address or existing.client_profile_id is distinct from uid
      or existing.full_name<>trim(_form->>'fullName') or existing.phone<>trim(_form->>'phone')
      or existing.services<>choices or existing.plan<>coalesce(_form->>'preferredPlan','')
      or existing.country<>trim(_form->>'country') or existing.care_for<>_form->>'careFor'
      or existing.details<>trim(coalesce(_form->>'additionalInfo',''))
      or existing.travel_dates<>trim(coalesce(_form->>'preferredDates',''))
    then raise exception 'Request already submitted. Check your journey before retrying.'; end if;
    return jsonb_build_object('reference',existing.id,'linked',uid is not null);
  end if;
  if (select count(*) from public.care_inquiries where email=address and created_at>now()-interval '1 hour')>=5 then
    raise exception 'Too many requests. Try again later.'; end if;
  insert into public.care_inquiries(request_id,client_profile_id,full_name,email,phone,country,care_for,services,plan,travel_dates,details)
    values(_request,uid,trim(_form->>'fullName'),address,trim(_form->>'phone'),trim(_form->>'country'),
      _form->>'careFor',choices,coalesce(_form->>'preferredPlan',''),trim(coalesce(_form->>'preferredDates','')),
      trim(coalesce(_form->>'additionalInfo',''))) returning id into ref;
  return jsonb_build_object('reference',ref,'linked',uid is not null);
exception when check_violation or not_null_violation then
  raise exception 'Check your contact information and service preferences';
end $$;

create function private.link_care_inquiry(_reference uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('client') then raise exception 'Active client required'; end if;
  update public.care_inquiries i set client_profile_id=auth.uid()
    where i.id=_reference and i.client_profile_id is null and i.status in ('received','contacted')
    and exists(select from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null
      and lower(trim(u.email))=i.email);
  if not found then raise exception 'Check the reference and sign in with the verified email used for this inquiry.'; end if;
end $$;

create function private.manage_care_inquiry(_id uuid,_action text,_staff uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare i public.care_inquiries; cid uuid; pkg uuid;
begin
  if not private.has_role('agency_admin') then raise exception 'Active admin required'; end if;
  select * into strict i from public.care_inquiries where id=_id for update;
  if i.case_id is not null then
    if _action='assign' then return i.case_id; end if;
    raise exception 'Inquiry already assigned';
  end if;
  if _action in ('contacted','closed','received') then
    update public.care_inquiries set status=_action where id=_id;
  elsif _action='assign' then
    if i.status='closed' or i.client_profile_id is null or not exists(
      select from public.user_roles r join public.profiles p on p.id=r.profile_id
      where r.profile_id=i.client_profile_id and r.role='client' and p.account_status='active'
    ) then raise exception 'An active linked client is required'; end if;
    if _staff is null then raise exception 'Choose a coordinator'; end if;
    select id into pkg from public.packages where is_active and tier=lower(i.plan)
      order by sort_order,id limit 1;
    insert into public.cases(client_profile_id,assigned_staff_id,package_id,title,preferred_travel_dates,created_by)
      values(i.client_profile_id,_staff,pkg,coalesce(nullif(i.plan,'')||' plan',i.services[1],'Concierge inquiry'),
        nullif(i.travel_dates,''),auth.uid()) returning id into cid;
    insert into public.case_services(case_id,service_label) select cid,unnest(i.services);
    update public.care_inquiries set case_id=cid,status='assigned' where id=_id;
    insert into public.case_activity(case_id,actor_id,event_type,summary)
      values(cid,auth.uid(),'case_created','Created from a client inquiry');
  else raise exception 'Invalid intake action'; end if;
  perform private.record_audit('inquiry.'||_action,'inquiry',i.id::text,'Inquiry reviewed',jsonb_build_object('case_id',cid));
  return cid;
end $$;

create function private.guard_case_assignment() returns trigger
language plpgsql security definer set search_path='' as $$
declare capacity integer;
begin
  if tg_op='UPDATE' and new.client_profile_id<>old.client_profile_id then
    raise exception 'The case owner cannot change'; end if;
  if new.assigned_staff_id is not null and (tg_op='INSERT' or new.assigned_staff_id is distinct from old.assigned_staff_id) then
    select s.max_active_cases into capacity from public.admin_staff s join public.profiles p on p.id=s.profile_id
      where s.id=new.assigned_staff_id and s.is_active and p.account_status='active'
      and s.staff_role in ('coordinator','agency_admin','super_admin') for update of s;
    if not found then raise exception 'Choose an active coordinator or administrator'; end if;
    if (select count(*) from public.cases where assigned_staff_id=new.assigned_staff_id and id<>new.id
      and status not in ('cancelled','followup_completed'))>=capacity then raise exception 'Coordinator has reached capacity'; end if;
  end if;
  return new;
end $$;
create trigger check_case_owner before insert or update of client_profile_id,assigned_staff_id on public.cases
  for each row execute function private.guard_case_assignment();

create function private.log_case_assignment() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.assigned_staff_id is distinct from old.assigned_staff_id then
    insert into public.case_activity(case_id,actor_id,event_type,summary,metadata)
      values(new.id,auth.uid(),'assignment','Coordinator assignment changed',jsonb_build_object('staff_id',new.assigned_staff_id));
  end if;
  return new;
end $$;
create trigger case_assignment_event after insert or update of assigned_staff_id on public.cases
  for each row execute function private.log_case_assignment();
revoke all on function private.guard_case_assignment(),private.log_case_assignment() from public,anon,authenticated;

-- Only expose a client-safe projection. Internal next actions, contact records,
-- change notes, staff identifiers and raw activity summaries never leave this boundary.
drop policy cases_client_read_own on public.cases;
drop policy case_notes_client_read_visible on public.case_notes;
drop policy bookings_client_read_own on public.bookings;

create function private.client_journey() returns jsonb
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
     'address',b.address,'provider',v.business_name,
     'reference',case when b.status in ('confirmed','completed') then b.confirmation_reference end)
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

create function private.check_care_booking() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and new.case_id<>old.case_id then raise exception 'Create a separate booking for another case'; end if;
 if tg_op='UPDATE' and new.booking_type<>old.booking_type then raise exception 'Create a separate booking for a different service'; end if;
 if new.scheduled_end is not null and (new.scheduled_start is null or new.scheduled_end<=new.scheduled_start) then
   raise exception 'End time must follow start time'; end if;
 if new.status not in ('cancelled','completed') and exists(
   select from public.cases where id=new.case_id and status in ('cancelled','on_hold','followup_completed')
 ) then raise exception 'Resume this case before booking'; end if;
 if new.status='confirmed' and new.provider_profile_id is not null and
   (tg_op='INSERT' or old.status<>'confirmed' or new.provider_profile_id is distinct from old.provider_profile_id
    or (new.scheduled_start,new.scheduled_end,new.timezone,new.address,new.title) is distinct from
       (old.scheduled_start,old.scheduled_end,old.timezone,old.address,old.title)) then
   if tg_op='INSERT' or new.provider_profile_id is distinct from old.provider_profile_id
    or (new.scheduled_start,new.scheduled_end,new.timezone,new.address,new.title,new.booking_type) is distinct from
       (old.scheduled_start,old.scheduled_end,old.timezone,old.address,old.title,old.booking_type)
    or not exists(select from public.provider_booking_responses where booking_id=new.id and decision='accept')
   then raise exception 'Save the request and obtain vendor acceptance before confirming'; end if;
 end if;
 return new;
end $$;
revoke all on function private.check_care_booking() from public,anon,authenticated;
create trigger check_care_booking before insert or update on public.bookings
 for each row execute function private.check_care_booking();

create function public.submit_care_inquiry(_request uuid,_form jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select private.submit_care_inquiry(_request,_form) $$;
revoke all on function private.submit_care_inquiry(uuid,jsonb),public.submit_care_inquiry(uuid,jsonb) from public,anon,authenticated;
grant execute on function private.submit_care_inquiry(uuid,jsonb),public.submit_care_inquiry(uuid,jsonb) to authenticated,anon;

create function public.link_care_inquiry(_reference uuid) returns void
language sql security invoker set search_path='' as $$ select private.link_care_inquiry(_reference) $$;
revoke all on function private.link_care_inquiry(uuid),public.link_care_inquiry(uuid) from public,anon,authenticated;
grant execute on function private.link_care_inquiry(uuid),public.link_care_inquiry(uuid) to authenticated;

create function public.manage_care_inquiry(_id uuid,_action text,_staff uuid default null) returns uuid
language sql security invoker set search_path='' as $$ select private.manage_care_inquiry(_id,_action,_staff) $$;
revoke all on function private.manage_care_inquiry(uuid,text,uuid),public.manage_care_inquiry(uuid,text,uuid) from public,anon,authenticated;
grant execute on function private.manage_care_inquiry(uuid,text,uuid),public.manage_care_inquiry(uuid,text,uuid) to authenticated;

create function public.client_journey() returns jsonb
language sql security invoker set search_path='' as $$ select private.client_journey() $$;
revoke all on function private.client_journey(),public.client_journey() from public,anon,authenticated;
grant execute on function private.client_journey(),public.client_journey() to authenticated;
