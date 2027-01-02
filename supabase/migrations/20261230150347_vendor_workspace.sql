-- Private vendor workspace. Agency publication, pricing and booking confirmation remain independent.
alter table public.provider_profiles add column professional_details jsonb not null default '{}';
alter table public.provider_notifications add column read_at timestamptz;
alter table public.support_tickets add column provider_profile_id uuid references public.provider_profiles(id) on delete restrict;
alter table public.support_messages drop constraint support_messages_sender_check;
alter table public.support_messages add constraint support_messages_sender_check
  check (sender_type in ('client','staff','system','vendor'));

create table public.provider_offerings (
  id uuid primary key default gen_random_uuid(),
  provider_profile_id uuid not null references public.provider_profiles(id) on delete cascade,
  category_id uuid not null references public.service_categories(id) on delete restrict,
  name text not null check(length(trim(name)) between 2 and 120),
  description text not null default '' check(length(description)<=1200),
  availability text not null check(availability in ('available','limited','paused','archived')),
  fee_cents bigint check(fee_cents between 0 and 99999999999),
  currency text not null check(currency in ('USD','INR')),
  updated_at timestamptz not null default now()
);
create unique index offerings_name on public.provider_offerings(provider_profile_id,category_id,lower(name));
create index offerings_category on public.provider_offerings(category_id);
create table public.provider_booking_responses (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  provider_profile_id uuid not null references public.provider_profiles(id) on delete cascade,
  decision text not null check(decision in ('accept','reschedule','decline')),
  note text not null default '' check(length(note)<=800),
  responded_at timestamptz not null default now()
);
create index vendor_response_owner on public.provider_booking_responses(provider_profile_id);
alter table public.provider_offerings enable row level security;
alter table public.provider_booking_responses enable row level security;
revoke all on public.provider_offerings,public.provider_booking_responses from public,anon,authenticated;
grant select on public.provider_offerings,public.provider_booking_responses to authenticated;
create policy agency_read_offerings on public.provider_offerings for select to authenticated
  using ((select private.has_role('agency_admin')));
create policy agency_read_responses on public.provider_booking_responses for select to authenticated
  using ((select private.has_role('agency_admin')));
create index vendor_schedule on public.bookings(provider_profile_id,scheduled_start,id);
create index vendor_tickets on public.support_tickets(provider_profile_id,last_message_at desc);
create index vendor_alerts on public.provider_notifications(provider_profile_id,created_at desc);
create index vendor_unread on public.provider_notifications(provider_profile_id)
  where read_at is null and channel='in_app';
create unique index vendor_credential_path on public.provider_documents(storage_path);

create function private.vendor_id() returns uuid language sql stable security definer set search_path='' as $$
  select id from public.provider_profiles where owner_profile_id=auth.uid()
    and approval_status='approved' and private.has_role('provider')
$$;
revoke all on function private.vendor_id() from public, anon;
grant execute on function private.vendor_id() to authenticated;

-- Each selected category carries a separate set of private registration details.
create function private.check_vendor_details(_categories uuid[], _details jsonb)
returns void language plpgsql set search_path='' as $$
declare cat uuid; fields jsonb;
begin
  if _details is null or jsonb_typeof(_details)<>'object' or octet_length(_details::text)>24000
     or (select count(*) from jsonb_object_keys(_details))<>cardinality(_categories)
    then raise exception 'Check category details'; end if;
  foreach cat in array _categories loop
    fields := _details->cat::text;
    if fields is null or jsonb_typeof(fields)<>'object' or fields='{}' or exists (
      select from jsonb_each(fields) f where length(f.key)>80 or jsonb_typeof(f.value)<>'string'
        or length(trim(f.value #>> '{}')) not between 1 and 500
    ) then raise exception 'Complete every selected category'; end if;
  end loop;
end $$;
revoke all on function private.check_vendor_details(uuid[],jsonb) from public,anon,authenticated;

create function private.vendor_profile(_business text,_phone text,_city text,_email text,_website text,
  _details jsonb,_categories uuid[] default null,_path text default null,_filename text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare pid uuid; cats uuid[]; website text:=nullif(trim(_website),''); clean_email text:=nullif(trim(_email),'');
begin
  if auth.uid() is null or coalesce(length(trim(_business)),0) not between 2 and 150
     or coalesce(length(trim(_phone)),0) not between 6 and 32
     or coalesce(length(trim(_city)),0) not between 2 and 100
     or (website is not null and (website !~ '^https://[^[:space:]]+$' or length(website)>500))
     or (clean_email is not null and (clean_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(clean_email)>254))
    then raise exception 'Check contact details'; end if;
  if _categories is not null then
    pid := public.submit_provider_application(_business,_phone,_city,_categories,_path,_filename);
  else
    pid:=private.vendor_id();
    if pid is null then raise exception 'Active vendor required'; end if;
  end if;
  perform 1 from public.provider_profiles where id=pid for update;
  select coalesce(array_agg(category_id),'{}') into cats from public.provider_categories where provider_profile_id=pid;
  perform private.check_vendor_details(cats,_details);
  update public.provider_profiles set business_name=trim(_business),contact_phone=trim(_phone),
    city_label=trim(_city),email=clean_email,website_url=website,professional_details=_details
    where id=pid;
  perform private.record_audit('provider.profile_saved','provider_profile',pid::text,'Private business details saved');
  return pid;
end $$;

-- Only registered clients can submit, and only approved vendors can add renewals.
create policy vendor_upload_renewal on storage.objects for insert to authenticated with check (
  bucket_id='provider-documents' and (select private.vendor_id()) is not null
  and name ~ ('^'||(select auth.uid())::text||'/[a-f0-9-]{36}[.](pdf|png|jpg)$')
);
create function private.vendor_credential(_path text,_filename text,_kind text,_expiry date)
returns void language plpgsql security definer set search_path='' as $$
declare pid uuid:=private.vendor_id(); meta jsonb;
begin
  if pid is null or coalesce(length(trim(_filename)),0) not between 1 and 255
     or _kind not in ('registration','licence','insurance','accreditation','other')
     or _expiry<current_date then raise exception 'Check credential details'; end if;
  select o.metadata into strict meta from storage.objects o where o.bucket_id='provider-documents'
    and o.name=_path and split_part(o.name,'/',1)=auth.uid()::text for update;
  insert into public.provider_documents(provider_profile_id,document_type,file_name,storage_path,mime_type,file_size_bytes,expires_at,created_at)
    values(pid,_kind,_filename,_path,meta->>'mimetype',(meta->>'size')::bigint,_expiry,clock_timestamp());
  perform private.record_audit('provider.document_added','provider_profile',pid::text,'Credential submitted for review');
end $$;

create function private.vendor_offering(_id uuid,_category uuid,_name text,_description text,
  _availability text,_fee bigint,_currency text)
returns void language plpgsql security definer set search_path='' as $$
declare pid uuid:=private.vendor_id();
begin
  if pid is null or not exists(
    select from public.provider_categories pc join public.service_categories c on c.id=pc.category_id
    where pc.provider_profile_id=pid and c.id=_category and (c.is_active or _availability='archived')
  ) then raise exception 'Select an approved category'; end if;
  if _id is null then
    insert into public.provider_offerings(provider_profile_id,category_id,name,description,availability,fee_cents,currency)
      values(pid,_category,trim(_name),trim(_description),_availability,_fee,_currency);
  else
    update public.provider_offerings set category_id=_category,name=trim(_name),description=trim(_description),
      availability=_availability,fee_cents=_fee,currency=_currency,updated_at=now()
      where id=_id and provider_profile_id=pid;
    if not found then raise exception 'Service unavailable'; end if;
  end if;
  perform private.record_audit('provider.service_saved','provider_profile',pid::text,'Vendor service updated');
end $$;

create function private.vendor_notice(pid uuid,heading text,detail text)
returns void language sql security definer set search_path='' as $$
  insert into public.provider_notifications(provider_profile_id,recipient_profile_id,subject,body,channel,delivery_status,created_by)
  select id,owner_profile_id,heading,detail,'in_app','logged_internal',auth.uid() from public.provider_profiles where id=pid
$$;
revoke all on function private.vendor_notice(uuid,text,text) from public,anon,authenticated;

create function private.vendor_event() returns trigger language plpgsql security definer set search_path='' as $$
declare pid uuid;
begin
  if tg_table_name='bookings' then
    if tg_op='UPDATE' then
      if (old.provider_profile_id,old.status,old.scheduled_start,old.scheduled_end,old.address,old.title,old.timezone)
        is not distinct from (new.provider_profile_id,new.status,new.scheduled_start,new.scheduled_end,new.address,new.title,new.timezone)
        then return new; end if;
      if old.provider_profile_id is distinct from new.provider_profile_id then
        perform private.vendor_notice(old.provider_profile_id,'Assignment removed','The agency reassigned a booking.');
      end if;
      delete from public.provider_booking_responses where booking_id=new.id;
    end if;
    if new.provider_profile_id is not null then
      if new.status not in ('completed','cancelled') and not exists(
        select from public.provider_profiles p join public.profiles u on u.id=p.owner_profile_id
        where p.id=new.provider_profile_id and p.approval_status='approved' and u.account_status='active'
        and (p.verification_expires_at is null or p.verification_expires_at>=current_date)
      ) then raise exception 'Assign an approved provider with current verification'; end if;
      perform private.vendor_notice(new.provider_profile_id,'Booking update',
        replace(new.booking_type,'_',' ')||' · '||replace(new.status,'_',' '));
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
revoke all on function private.vendor_event() from public,anon,authenticated;
create trigger notify_booking after insert or update on public.bookings for each row execute function private.vendor_event();
create trigger notify_document after update of verification_status on public.provider_documents for each row execute function private.vendor_event();
create trigger notify_reply after insert on public.support_messages for each row execute function private.vendor_event();
create trigger notify_listing after update of is_published on public.provider_public_profiles for each row execute function private.vendor_event();

create function private.vendor_response(_booking uuid,_version timestamptz,_decision text,_note text)
returns void language plpgsql security definer set search_path='' as $$
declare pid uuid:=private.vendor_id();
begin
  if pid is null or not exists(select from public.bookings b where b.id=_booking and b.provider_profile_id=pid
    and b.updated_at=_version and b.status in ('planned','pending_confirmation','changed','confirmed')
    and (b.status<>'confirmed' or _decision<>'accept') for update)
    then raise exception 'Assignment changed. Refresh bookings.'; end if;
  if _decision<>'accept' and coalesce(trim(_note),'')='' then raise exception 'Provide a reason or proposed time'; end if;
  insert into public.provider_booking_responses(booking_id,provider_profile_id,decision,note)
    values(_booking,pid,_decision,trim(_note)) on conflict(booking_id) do update set
    decision=excluded.decision,note=excluded.note,responded_at=now();
  perform private.record_audit('booking.vendor_response','booking',_booking::text,
    'Vendor response received',jsonb_build_object('decision',_decision));
end $$;

create function private.vendor_message(_ticket uuid,_subject text,_body text)
returns uuid language plpgsql security definer set search_path='' as $$
declare pid uuid:=private.vendor_id(); tid uuid:=_ticket;
begin
  if pid is null or coalesce(length(trim(_body)),0) not between 1 and 4000
    then raise exception 'Active vendor and message required'; end if;
  if tid is null then
    if coalesce(length(trim(_subject)),0) not between 2 and 150 then raise exception 'Subject required'; end if;
    insert into public.support_tickets(provider_profile_id,requester_name,subject,channel)
      select id,business_name,trim(_subject),'portal' from public.provider_profiles where id=pid returning id into tid;
  else
    update public.support_tickets set last_message_at=clock_timestamp(),status='open'
      where id=tid and provider_profile_id=pid and status<>'closed';
    if not found then raise exception 'Conversation unavailable or closed'; end if;
  end if;
  insert into public.support_messages(ticket_id,sender_id,sender_type,body,visibility,delivery_channel,delivery_status,created_at)
    values(tid,auth.uid(),'vendor',trim(_body),'public_reply','portal','sent',clock_timestamp());
  return tid;
end $$;

create function private.vendor_read(_notice uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  update public.provider_notifications set read_at=now() where provider_profile_id=private.vendor_id()
    and recipient_profile_id=auth.uid() and channel='in_app' and read_at is null and (_notice is null or id=_notice);
end $$;

-- Each request returns the selected page only. Never return case IDs, clinical notes or staff-only messages.
create function private.vendor_view(_section text,_page integer default 0,_ticket uuid default null)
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
  if _section in ('overview','bookings') then
    select jsonb_agg(x) into items from (
      select b.id,b.booking_type,b.status,b.scheduled_start,b.scheduled_end,b.timezone,b.address,
        b.updated_at,r.decision,r.note from public.bookings b left join public.provider_booking_responses r
        on r.booking_id=b.id and r.provider_profile_id=pid where b.provider_profile_id=pid
        and (_section='bookings' or b.status not in ('completed','cancelled'))
        order by (b.status in ('completed','cancelled')),b.scheduled_start nulls last,b.id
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

create function public.vendor_profile(_business text,_phone text,_city text,_email text,_website text,_details jsonb,_categories uuid[] default null,_path text default null,_filename text default null)
returns uuid language sql security invoker set search_path='' as $$
  select private.vendor_profile(_business,_phone,_city,_email,_website,_details,_categories,_path,_filename)
$$;
revoke all on function private.vendor_profile(text,text,text,text,text,jsonb,uuid[],text,text), public.vendor_profile(text,text,text,text,text,jsonb,uuid[],text,text) from public, anon;
grant execute on function private.vendor_profile(text,text,text,text,text,jsonb,uuid[],text,text), public.vendor_profile(text,text,text,text,text,jsonb,uuid[],text,text) to authenticated;

create function public.vendor_credential(_path text,_filename text,_kind text,_expiry date)
returns void language sql security invoker set search_path='' as $$
  select private.vendor_credential(_path,_filename,_kind,_expiry)
$$;
revoke all on function private.vendor_credential(text,text,text,date), public.vendor_credential(text,text,text,date) from public, anon;
grant execute on function private.vendor_credential(text,text,text,date), public.vendor_credential(text,text,text,date) to authenticated;

create function public.vendor_offering(_id uuid,_category uuid,_name text,_description text,_availability text,_fee bigint,_currency text)
returns void language sql security invoker set search_path='' as $$
  select private.vendor_offering(_id,_category,_name,_description,_availability,_fee,_currency)
$$;
revoke all on function private.vendor_offering(uuid,uuid,text,text,text,bigint,text), public.vendor_offering(uuid,uuid,text,text,text,bigint,text) from public, anon;
grant execute on function private.vendor_offering(uuid,uuid,text,text,text,bigint,text), public.vendor_offering(uuid,uuid,text,text,text,bigint,text) to authenticated;

create function public.vendor_response(_booking uuid,_version timestamptz,_decision text,_note text)
returns void language sql security invoker set search_path='' as $$
  select private.vendor_response(_booking,_version,_decision,_note)
$$;
revoke all on function private.vendor_response(uuid,timestamptz,text,text), public.vendor_response(uuid,timestamptz,text,text) from public, anon;
grant execute on function private.vendor_response(uuid,timestamptz,text,text), public.vendor_response(uuid,timestamptz,text,text) to authenticated;

create function public.vendor_message(_ticket uuid,_subject text,_body text)
returns uuid language sql security invoker set search_path='' as $$
  select private.vendor_message(_ticket,_subject,_body)
$$;
revoke all on function private.vendor_message(uuid,text,text), public.vendor_message(uuid,text,text) from public, anon;
grant execute on function private.vendor_message(uuid,text,text), public.vendor_message(uuid,text,text) to authenticated;

create function public.vendor_read(_notice uuid)
returns void language sql security invoker set search_path='' as $$
  select private.vendor_read(_notice)
$$;
revoke all on function private.vendor_read(uuid), public.vendor_read(uuid) from public, anon;
grant execute on function private.vendor_read(uuid), public.vendor_read(uuid) to authenticated;

create function public.vendor_view(_section text,_page integer default 0,_ticket uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
  select private.vendor_view(_section,_page,_ticket)
$$;
revoke all on function private.vendor_view(text,integer,uuid), public.vendor_view(text,integer,uuid) from public, anon;
grant execute on function private.vendor_view(text,integer,uuid), public.vendor_view(text,integer,uuid) to authenticated;

-- Staff start a portal conversation without exposing private contact details.
create function public.start_vendor_conversation(_provider uuid,_subject text,_body text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare tid uuid;
begin
  if not private.has_role('agency_admin') or coalesce(length(trim(_subject)),0) not between 2 and 150
    or coalesce(length(trim(_body)),0) not between 1 and 4000 then raise exception 'Invalid vendor conversation'; end if;
  insert into public.support_tickets(provider_profile_id,requester_name,subject,channel)
    select id,business_name,trim(_subject),'portal' from public.provider_profiles where id=_provider and approval_status='approved'
    returning id into strict tid;
  insert into public.support_messages(ticket_id,sender_id,sender_type,body,visibility,delivery_channel,delivery_status)
    values(tid,auth.uid(),'staff',trim(_body),'public_reply','portal','sent');
  return tid;
end $$;
revoke all on function public.start_vendor_conversation(uuid,text,text) from public,anon;
grant execute on function public.start_vendor_conversation(uuid,text,text) to authenticated;
