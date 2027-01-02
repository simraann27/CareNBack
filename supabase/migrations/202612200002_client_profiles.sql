-- Dedicated client profile details for patient recipient and travel preferences.
-- Sensitive medical documents and clinical records must stay in private Storage, never here.

create table public.client_profiles (
  profile_id uuid primary key
    references public.profiles (id) on delete cascade,
  care_recipient text,
  patient_name text,
  patient_date_of_birth date,
  patient_age integer,
  patient_relationship text,
  country_of_residence text,
  preferred_language text,
  time_zone text,
  travel_preferences text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_profiles_care_recipient_check
    check (care_recipient is null or care_recipient in ('self', 'family_member')),
  constraint client_profiles_patient_name_check
    check (
      patient_name is null
      or (length(btrim(patient_name)) >= 2 and length(btrim(patient_name)) <= 120)
    ),
  constraint client_profiles_family_name_check
    check (
      care_recipient is distinct from 'family_member'
      or (patient_name is not null and length(btrim(patient_name)) >= 2)
    ),
  constraint client_profiles_dob_check
    check (
      patient_date_of_birth is null
      or (patient_date_of_birth >= date '1900-01-01' and patient_date_of_birth <= current_date)
    ),
  constraint client_profiles_age_check
    check (patient_age is null or (patient_age >= 0 and patient_age <= 130)),
  constraint client_profiles_relationship_check
    check (
      patient_relationship is null
      or (length(btrim(patient_relationship)) >= 2 and length(btrim(patient_relationship)) <= 80)
    ),
  constraint client_profiles_residence_check
    check (
      country_of_residence is null
      or (length(btrim(country_of_residence)) >= 2 and length(btrim(country_of_residence)) <= 100)
    ),
  constraint client_profiles_language_check
    check (
      preferred_language is null
      or (length(btrim(preferred_language)) >= 2 and length(btrim(preferred_language)) <= 80)
    ),
  constraint client_profiles_timezone_check
    check (
      time_zone is null
      or (length(btrim(time_zone)) >= 2 and length(btrim(time_zone)) <= 80)
    ),
  constraint client_profiles_travel_notes_check
    check (travel_preferences is null or length(travel_preferences) <= 1000)
);

create trigger client_profiles_set_updated_at
before update on public.client_profiles
for each row execute function private.set_updated_at();

alter table public.client_profiles enable row level security;

create policy client_profiles_read_self_or_admin
on public.client_profiles for select to authenticated
using (
  profile_id = (select auth.uid())
  or (select private.has_role('agency_admin'))
);

create policy client_profiles_insert_self
on public.client_profiles for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and (select private.has_role('client'))
);

create policy client_profiles_update_self
on public.client_profiles for update to authenticated
using (
  profile_id = (select auth.uid())
  and (select private.has_role('client'))
)
with check (
  profile_id = (select auth.uid())
  and (select private.has_role('client'))
);

revoke all on public.client_profiles from public, anon, authenticated;
grant select on public.client_profiles to authenticated;
grant insert (
  profile_id,
  care_recipient,
  patient_name,
  patient_date_of_birth,
  patient_age,
  patient_relationship,
  country_of_residence,
  preferred_language,
  time_zone,
  travel_preferences
) on public.client_profiles to authenticated;
grant update (
  care_recipient,
  patient_name,
  patient_date_of_birth,
  patient_age,
  patient_relationship,
  country_of_residence,
  preferred_language,
  time_zone,
  travel_preferences
) on public.client_profiles to authenticated;
