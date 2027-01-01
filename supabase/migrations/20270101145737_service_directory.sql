-- Separate public details from private registration and vendor workspace data.
-- Existing listings retain null details until an administrator opts in.
alter table public.provider_public_profiles
  add column directory_city text check(length(btrim(directory_city)) between 2 and 80),
  add column directory_phone text check(directory_phone ~ '^[+][1-9][0-9]{7,14}$'),
  add column directory_service text check(length(btrim(directory_service)) between 2 and 100),
  add column directory_price_cents bigint check(directory_price_cents between 0 and 99999999999),
  add column directory_currency text check(directory_currency in ('INR','USD')),
  add constraint directory_pricing check (
    (directory_price_cents is null and directory_currency is null)
    or (directory_price_cents is not null and directory_service is not null and directory_currency is not null)
  );

-- Existing admin-only write policies and verified publication checks still apply.
grant update(directory_city,directory_phone,directory_service,directory_price_cents,directory_currency)
  on public.provider_public_profiles to authenticated;
grant insert(directory_city,directory_phone,directory_service,directory_price_cents,directory_currency)
  on public.provider_public_profiles to authenticated;
create index directory_public_names on public.provider_public_profiles(display_name,provider_profile_id)
  where is_published;
