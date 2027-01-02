-- Preview snapshots only. No destinations, send queue, credentials or transport.
-- Store the two channel variants together, exactly once for each recipient alert.
create table private.booking_message_previews (
  alert_id uuid primary key references public.booking_alerts(id) on delete cascade,
  booking_ref text not null,
  email_subject text not null,
  email_body text not null,
  whatsapp_body text not null
);
alter table private.booking_message_previews enable row level security;
revoke all on private.booking_message_previews from public, anon, authenticated;
create index booking_alert_review_order on public.booking_alerts(created_at desc,id desc);
create index booking_alert_review_role on public.booking_alerts(audience,created_at desc,id desc);

create function private.preview_booking_messages() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  ref text:=substring(new.body from 'Booking ([a-f0-9]{8})');
  event text:=split_part(new.subject,' · ',1);
  portal text:=case new.audience when 'agency_admin' then 'Admin Bookings'
    when 'provider' then 'Vendor Bookings' else 'My Bookings' end;
  introduction text;
  instruction text;
  heading text;
begin
  -- Only use the short reference and predefined status. Never interpolate the
  -- booking title, service category, address, notes, profile or phone number.
  ref:=coalesce(ref,'');
  heading:=case when ref='' then 'Booking update' else 'Booking '||ref end;
  introduction:=case event
    when 'Assigned' then case new.audience
      when 'provider' then 'A new booking has been assigned to you.'
      when 'client' then 'Your coordinator has requested a booking with a provider.'
      else 'A vendor has been assigned to this booking.' end
    when 'Reassigned' then case new.audience
      when 'provider' then 'This booking is now assigned to you.'
      else 'This booking has been assigned to a different provider.' end
    when 'Assignment removed' then 'This booking is no longer assigned to you.'
    when 'Vendor accepted' then case when new.audience='provider' then 'The agency received your acceptance.'
      else 'The provider accepted the request.' end
    when 'Vendor unavailable' then case when new.audience='provider' then 'The agency received your decline.'
      else 'The provider is unavailable.' end
    when 'Time change requested' then 'A different time has been requested. The schedule is under review.'
    when 'Rescheduled' then 'The agency proposed a new time for this booking.'
    when 'Booking changed' then 'The agency updated this booking.'
    when 'Confirmed by agency' then 'The agency confirmed this booking.'
    when 'Completed' then 'This booking is complete.'
    when 'Cancelled' then 'The agency cancelled this booking.'
    when 'Agency planning' then 'The agency is arranging this booking.'
    else 'The provider updated the booking status to “'||event||'”.' end;
  instruction:=case
    when event in ('Assignment removed','Cancelled') then 'No further action is needed.'
    when event='Completed' then case new.audience
      when 'client' then 'You can review the completed booking in My Bookings.'
      when 'provider' then 'The completed assignment is in Vendor Bookings.'
      else 'Review the final status in Admin Bookings.' end
    when event='Confirmed by agency' then 'Check the confirmed details in '||portal||'.'
    when event in ('Assigned','Reassigned','Rescheduled','Booking changed') then case new.audience
      when 'provider' then 'Review the request in Vendor Bookings and accept, decline or propose a new time.'
      when 'agency_admin' then 'Check Admin Bookings for the vendor response before confirming.'
      else 'Wait for agency confirmation before making plans. Follow the request in My Bookings.' end
    when event='Vendor accepted' then case new.audience
      when 'agency_admin' then 'Verify the details and enter a confirmation reference in Admin Bookings.'
      else 'Wait for final agency confirmation in '||portal||'.' end
    when event in ('Time change requested','Vendor unavailable') then case new.audience
      when 'agency_admin' then 'Review the vendor response and arrange an alternative in Admin Bookings.'
      else 'Check '||portal||' for the agency decision.' end
    else 'Review the latest details in '||portal||'.' end;
  insert into private.booking_message_previews(alert_id,booking_ref,email_subject,email_body,whatsapp_body)
  values(new.id,ref,'Care & Back | '||heading||' | '||event,
    case new.audience when 'agency_admin' then 'Hello coordination team,'
         when 'provider' then 'Hello service partner,' else 'Hello,' end
    ||E'\n\n'||introduction||E'\n\n'||heading||E'\n'||instruction||E'\n\nCare & Back',
    'Care & Back · '||heading||E'\n'||introduction||E'\n'||instruction)
  on conflict (alert_id) do nothing;
  return new;
end $$;
revoke all on function private.preview_booking_messages() from public,anon,authenticated;
create trigger prepare_booking_messages after insert on public.booking_alerts
for each row execute function private.preview_booking_messages();

-- A recipient can inspect a specific message in their inbox. Only active
-- administrators can browse previews for all roles. No contact data is returned.
create function private.booking_message_previews(_alert uuid,_audience text,_page integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare admin_access boolean:=private.has_role('agency_admin');
begin
  if _page is null or _page not between 0 and 99999 or _audience is null
     or _audience not in ('all','agency_admin','client','provider') then
    raise exception 'Invalid preview filter';
  end if;
  if not admin_access and (_alert is null or _audience='all' or not private.has_role(_audience::public.app_role))
    then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x) from (
    select a.id,a.audience,a.created_at,a.subject as event,p.booking_ref,
      p.email_subject,p.email_body,p.whatsapp_body
    from public.booking_alerts a join private.booking_message_previews p on p.alert_id=a.id
    where (admin_access or a.recipient_id=auth.uid())
      and (_audience='all' or a.audience=_audience)
      and (_alert is null or a.id=_alert)
    order by a.created_at desc,a.id desc limit 11 offset 10*_page
  ) x),'[]'::jsonb);
end $$;
create function public.booking_message_previews(_alert uuid,_audience text,_page integer)
returns jsonb language sql stable security invoker set search_path='' as $$
  select private.booking_message_previews(_alert,_audience,_page)
$$;
revoke all on function public.booking_message_previews(uuid,text,integer),private.booking_message_previews(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.booking_message_previews(uuid,text,integer),private.booking_message_previews(uuid,text,integer) to authenticated;
