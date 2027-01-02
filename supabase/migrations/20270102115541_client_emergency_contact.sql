-- The existing owner and admin read policies apply. Only the client may edit their own row.
alter table public.client_profiles
  add column emergency_contact_phone text
  constraint client_emergency_contact_format check (
    emergency_contact_phone is null or emergency_contact_phone ~ '^[+]?[0-9]{7,15}$'
  );

grant insert (emergency_contact_phone), update (emergency_contact_phone)
  on public.client_profiles to authenticated;
