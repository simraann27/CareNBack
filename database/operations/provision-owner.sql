-- One-time database-owner operation, separate from replayable migrations.
-- Supply careback.verified_owner_id in the same transaction after confirming the owner.
do $owner$
declare
  target uuid := nullif(current_setting('careback.verified_owner_id',true),'')::uuid;
  staff_id uuid;
begin
  if target is null then raise exception 'Confirmed owner ID required'; end if;
  lock table public.admin_staff in share row exclusive mode;
  if exists(select from public.admin_staff where is_super_admin or profile_id=target) then
    raise exception 'Staff record exists. Verify it separately.';
  end if;
  perform 1 from public.user_roles r
    join public.profiles p on p.id=r.profile_id
    join auth.users u on u.id=r.profile_id
    where r.role='agency_admin' and r.profile_id=target and p.account_status='active'
      and u.email_confirmed_at is not null and u.last_sign_in_at is not null
      and u.deleted_at is null and not u.is_anonymous
      and (u.banned_until is null or u.banned_until<=now())
    for update of r,p;
  if not found then raise exception 'Existing active verified administrator required'; end if;
  insert into public.admin_staff(profile_id,job_title,staff_role,is_super_admin,is_active)
    values(target,'Super Admin','super_admin',true,true) returning id into staff_id;
  perform private.record_audit('staff.owner_provisioned','admin_staff',staff_id::text,
    'Initial Super Admin provisioned by database operator',jsonb_build_object('profile_id',target),'security');
end $owner$;
