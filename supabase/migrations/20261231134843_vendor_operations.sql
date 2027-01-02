-- Private vendor records. Agency confirmations continue through public.bookings.
create table private.vendor_operations (
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.provider_profiles(id) on delete cascade,
 category_id uuid not null references public.service_categories(id),
 reference text not null check(length(reference) between 1 and 64),
 detail text not null check(length(detail) between 1 and 100),
 resource text not null check(length(resource) between 1 and 100),
 quantity int not null check(quantity between 1 and 10000),
 rate numeric(12,2) check(rate>=0 and rate<'Infinity'::numeric),
 starts timestamp,
 ends timestamp,
 status text not null,
 version integer not null default 1,
 updated_at timestamptz not null default clock_timestamp(),
 check (ends is null or (starts is not null and ends>starts))
);
alter table private.vendor_operations enable row level security;
revoke all on private.vendor_operations from public,anon,authenticated;
create unique index operations_reference on private.vendor_operations(provider_id,category_id,lower(reference));
create index operations_by_status on private.vendor_operations(provider_id,category_id,status,starts);
create index operations_latest on private.vendor_operations(provider_id,category_id,updated_at desc);

create function private.operation_statuses(slug text) returns text[]
language sql immutable set search_path='' as $$
 select case
 when slug='hotel' then array['Available','Reserved','Occupied','Cleaning','Maintenance','Archived']
 when slug in ('hospital','doctor','diagnostic-lab') then array['Scheduled','Checked in','Completed','Cancelled','Archived']
 when slug='pharmacy' then array['Received','Preparing','Ready','Dispatched','Fulfilled','Cancelled','Archived']
 when slug in ('travel-agency','travel-transport') then array['Requested','Reserved','In transit','Completed','Cancelled','Archived']
 else array['Requested','Scheduled','In progress','Completed','Cancelled','Archived'] end
$$;

create function private.vendor_operations_page(_category uuid,_filter text,_search text,_page integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare pid uuid:=private.vendor_id(); kind text; counts jsonb; records jsonb;
begin
 select c.slug into kind from public.provider_categories pc join public.service_categories c on c.id=pc.category_id
 where pc.provider_profile_id=pid and c.id=_category and c.is_active;
 if not found then raise exception 'Approved provider type required'; end if;
 if _page is null or _page not between 0 and 99999 or length(_search)>100 then raise exception 'Invalid filter'; end if;
 select jsonb_object_agg(status,total) into counts from (
   select status,count(*) total from private.vendor_operations
   where provider_id=pid and category_id=_category group by status
 ) s;
 select jsonb_agg(to_jsonb(x)) into records from (
   select id,reference,detail,resource,quantity,rate,starts,ends,status,version
   from private.vendor_operations where provider_id=pid and category_id=_category
   and (case when _filter='' then status<>'Archived' else status=_filter end)
   and (_search='' or strpos(lower(reference||' '||detail||' '||resource),lower(trim(_search)))>0)
   order by updated_at desc,id limit 21 offset _page*20
 ) x;
 return jsonb_build_object('statuses',private.operation_statuses(kind),'counts',coalesce(counts,'{}'),'records',coalesce(records,'[]'));
end $$;

create function private.save_vendor_operation(_category uuid,_id uuid,_version integer,_form jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare pid uuid:=private.vendor_id(); kind text; item private.vendor_operations; saved uuid;
begin
 -- Serialize writes per vendor so concurrent appointment edits cannot double book a resource.
 perform 1 from public.provider_profiles where id=pid for update;
 select c.slug into kind from public.provider_categories pc join public.service_categories c on c.id=pc.category_id
 where pc.provider_profile_id=pid and c.id=_category and c.is_active;
 if not found then raise exception 'Approved provider type required'; end if;
 if _form is null or octet_length(_form::text)>4096 then raise exception 'Check record details'; end if;
 item.reference:=trim(_form->>'reference'); item.detail:=trim(_form->>'detail');
 item.resource:=trim(_form->>'resource'); item.quantity:=(_form->>'quantity')::int;
 item.rate:=nullif(_form->>'rate','')::numeric; item.status:=_form->>'status';
 item.starts:=nullif(_form->>'starts','')::timestamp; item.ends:=nullif(_form->>'ends','')::timestamp;
 if item.status is null or not item.status=any(private.operation_statuses(kind)) then raise exception 'Invalid status for provider type'; end if;
 if item.ends is not null and (item.starts is null or item.ends<=item.starts) then raise exception 'End must be after start'; end if;
 if kind='hotel' and (item.rate is null or (item.status in ('Reserved','Occupied') and item.ends is null)) then
   raise exception 'Enter a nightly rate and dates for reserved or occupied rooms';
 end if;
 if kind in ('hospital','doctor','diagnostic-lab','travel-agency','travel-transport') and item.ends is null then raise exception 'Enter start and end times'; end if;
 if kind in ('hospital','doctor','diagnostic-lab') and item.status in ('Scheduled','Checked in') and exists(
   select from private.vendor_operations where provider_id=pid and category_id=_category
   and id is distinct from _id and lower(resource)=lower(item.resource) and status in ('Scheduled','Checked in')
   and starts<item.ends and ends>item.starts
 ) then raise exception 'This resource already has an appointment at that time'; end if;
 if _id is null then
   insert into private.vendor_operations(provider_id,category_id,reference,detail,resource,quantity,rate,starts,ends,status)
   values(pid,_category,item.reference,item.detail,item.resource,item.quantity,item.rate,item.starts,item.ends,item.status)
   returning id into saved;
 else
   update private.vendor_operations set reference=item.reference,detail=item.detail,resource=item.resource,
   quantity=item.quantity,rate=item.rate,starts=item.starts,ends=item.ends,status=item.status,
   version=version+1,updated_at=clock_timestamp()
   where provider_id=pid and category_id=_category and id=_id and version=_version returning id into saved;
   if not found then raise exception 'Record changed or unavailable. Refresh and reopen it.'; end if;
 end if;
 perform private.record_audit('vendor.operation_saved','vendor_operation',saved::text,'Private vendor record saved');
 return saved;
exception when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
 raise exception 'Check the required fields, quantity and amount';
end $$;

create function public.vendor_operations_page(_category uuid,_filter text,_search text,_page integer)
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.vendor_operations_page(_category,_filter,_search,_page)
$$;
create function public.save_vendor_operation(_category uuid,_id uuid,_version integer,_form jsonb)
returns uuid language sql security invoker set search_path='' as $$
 select private.save_vendor_operation(_category,_id,_version,_form)
$$;
revoke all on function private.operation_statuses(text),private.vendor_operations_page(uuid,text,text,integer),
 public.vendor_operations_page(uuid,text,text,integer),private.save_vendor_operation(uuid,uuid,integer,jsonb),
 public.save_vendor_operation(uuid,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function private.vendor_operations_page(uuid,text,text,integer),public.vendor_operations_page(uuid,text,text,integer),
 private.save_vendor_operation(uuid,uuid,integer,jsonb),public.save_vendor_operation(uuid,uuid,integer,jsonb) to authenticated;
