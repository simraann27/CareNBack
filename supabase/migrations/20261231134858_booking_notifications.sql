-- Only publish recipient-scoped, preformatted booking events. No case, patient,
-- contact or free-form note data is placed in the realtime stream.
create table public.booking_alerts (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 audience text not null check (audience in ('agency_admin','client','provider')),
 subject text not null,
 body text not null,
 created_at timestamptz not null default clock_timestamp(),
 read_at timestamptz
);
create index booking_inbox on public.booking_alerts(recipient_id,audience,created_at desc,id desc);
create index booking_unread on public.booking_alerts(recipient_id,audience) where read_at is null;
alter table public.booking_alerts enable row level security;
revoke all on public.booking_alerts from public,anon,authenticated;
grant select on public.booking_alerts to authenticated;
create policy own_booking_alerts on public.booking_alerts for select to authenticated using (
 recipient_id=(select auth.uid()) and private.has_role(audience::public.app_role)
);
do $$
begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='booking_alerts') then
   alter publication supabase_realtime add table public.booking_alerts;
 end if;
end $$;

create function private.booking_inbox(_audience text,_page integer default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
   'unread',(select count(*) from public.booking_alerts where recipient_id=auth.uid() and audience=_audience and read_at is null),
   'items',array(select jsonb_build_object('id',id,'subject',subject,'body',body,'read_at',read_at,'created_at',created_at)
     from public.booking_alerts where recipient_id=auth.uid() and audience=_audience
     order by created_at desc,id desc limit 11 offset 10*least(greatest(_page,0),100000)))
$$;
create function private.read_booking_alerts(_audience text,_notice uuid default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if _audience not in ('client','agency_admin','provider') or not private.has_role(_audience::public.app_role) then
    raise exception 'Active account required'; end if;
 update public.booking_alerts set read_at=now()
 where recipient_id=auth.uid() and audience=_audience and read_at is null and (_notice is null or id=_notice);
end $$;
create function public.booking_inbox(_audience text,_page integer default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.booking_inbox(_audience,_page)
$$;
create function public.read_booking_alerts(_audience text,_notice uuid default null)
returns void language sql security invoker set search_path='' as $$
 select private.read_booking_alerts(_audience,_notice)
$$;
revoke all on function private.booking_inbox(text,integer),public.booking_inbox(text,integer),
 private.read_booking_alerts(text,uuid),public.read_booking_alerts(text,uuid) from public,anon,authenticated;
grant execute on function private.booking_inbox(text,integer),public.booking_inbox(text,integer),
 private.read_booking_alerts(text,uuid),public.read_booking_alerts(text,uuid) to authenticated;

-- One committed history entry drives all three role inboxes atomically.
create function private.deliver_booking_alerts() returns trigger
language plpgsql security definer set search_path='' as $$
declare job public.bookings; description text;
begin
 select * into strict job from public.bookings where id=new.booking_id;
 description:=initcap(replace(job.booking_type,'_',' '))||' · Booking '||left(job.id::text,8);
 insert into public.booking_alerts(recipient_id,audience,subject,body)
 select recipients.uid,recipients.audience,new.label,description from (
    select c.client_profile_id uid,'client'::text audience from public.cases c where c.id=job.case_id
    union all
    select v.owner_profile_id,'provider' from public.provider_profiles v where v.id=job.provider_profile_id
    union all
    select s.profile_id,'agency_admin' from public.admin_staff s
    join public.profiles p on p.id=s.profile_id and p.account_status='active'
    join public.user_roles r on r.profile_id=s.profile_id and r.role='agency_admin'
    where s.is_active and s.staff_role in ('agency_admin','super_admin')
 ) recipients where recipients.uid is not null;
 return new;
end $$;
revoke all on function private.deliver_booking_alerts() from public,anon,authenticated;
create trigger booking_alert_delivery after insert on private.booking_history for each row execute function private.deliver_booking_alerts();



create or replace function private.track_booking() returns trigger language plpgsql security definer set search_path='' as $$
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
   elsif tg_op='UPDATE' and new.status not in ('confirmed','cancelled','completed')
     and new.provider_profile_id is not distinct from old.provider_profile_id
     and (new.scheduled_start,new.scheduled_end,new.timezone) is distinct from (old.scheduled_start,old.scheduled_end,old.timezone) then
     event:='Rescheduled · Awaiting confirmation';
   elsif tg_op='UPDATE' and new.provider_profile_id is distinct from old.provider_profile_id
     and new.provider_profile_id is not null and new.status not in ('cancelled','completed') then
     event:=case when old.provider_profile_id is null then 'Assigned · Awaiting vendor' else 'Reassigned · Awaiting vendor' end;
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

create or replace function private.vendor_event() returns trigger language plpgsql security definer set search_path='' as $$
declare pid uuid;
begin
  if tg_table_name='bookings' then
    if tg_op='UPDATE' then
      if (old.provider_profile_id,old.status,old.scheduled_start,old.scheduled_end,old.address,old.title,old.timezone)
        is not distinct from (new.provider_profile_id,new.status,new.scheduled_start,new.scheduled_end,new.address,new.title,new.timezone)
        then return new; end if;
      if old.provider_profile_id is distinct from new.provider_profile_id then
        insert into public.booking_alerts(recipient_id,audience,subject,body)
        select owner_profile_id,'provider','Assignment removed','Booking '||left(old.id::text,8)||' is no longer assigned to you.'
        from public.provider_profiles where id=old.provider_profile_id;
      end if;
      delete from public.provider_booking_responses where booking_id=new.id;
    end if;
    if new.provider_profile_id is not null then
      if new.status not in ('completed','cancelled') and not exists(
        select from public.provider_profiles p join public.profiles u on u.id=p.owner_profile_id
        where p.id=new.provider_profile_id and p.approval_status='approved' and u.account_status='active'
        and (p.verification_expires_at is null or p.verification_expires_at>=current_date)
      ) then raise exception 'Assign an approved provider with current verification'; end if;
    end if;
  elsif tg_table_name='provider_documents' then
    if new.verification_status is distinct from old.verification_status then
      perform private.vendor_notice(new.provider_profile_id,'Credential review',new.file_name||' · '||new.verification_status);
    end if;
  elsif tg_table_name='support_messages' then
    if new.sender_type='staff' and new.visibility='public_reply' then
      select provider_profile_id into pid from public.support_tickets where id=new.ticket_id;
      perform private.vendor_notice(pid,'Agency reply','Open Messages to read the latest reply.');
    end if;
  elsif tg_table_name='provider_public_profiles' then
    if new.is_published is distinct from old.is_published then
      perform private.vendor_notice(new.provider_profile_id,'Listing update',
        case when new.is_published then 'Your listing was published.' else 'Your listing was hidden.' end);
    end if;
  end if;
  return new;
end $$;

create or replace function private.vendor_view(_section text,_page integer default 0,_ticket uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare pid uuid:=private.vendor_id(); items jsonb; summary jsonb; skip integer:=_page*20;
begin
  if pid is null or _page is null or _page<0 then raise exception 'Active vendor required'; end if;
  select jsonb_build_object(
    'unread',(select count(*) from public.booking_alerts where recipient_id=auth.uid() and audience='provider' and read_at is null)
      +(select count(*) from public.provider_notifications where provider_profile_id=pid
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
      union all
      select id,subject,body,read_at,created_at from public.booking_alerts
      where recipient_id=auth.uid() and audience='provider'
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

create or replace function private.vendor_read(_notice uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.read_booking_alerts('provider',_notice);
  update public.provider_notifications set read_at=now() where provider_profile_id=private.vendor_id()
    and recipient_profile_id=auth.uid() and channel='in_app' and read_at is null and (_notice is null or id=_notice);
end $$;
