-- Private client documents storage bucket, metadata table, and strict owner/admin RLS policies.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'client-documents',
  'client-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

create table public.client_documents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null
    references public.profiles (id) on delete cascade,
  category_group text not null,
  category_slug text not null,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size_bytes bigint not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_documents_group_check
    check (
      category_group in (
        'medical_records',
        'travel_documents',
        'treatment_documents',
        'other'
      )
    ),
  constraint client_documents_category_check
    check (
      (category_group = 'medical_records' and category_slug in (
        'medical_reports',
        'blood_test_reports',
        'diagnostic_reports',
        'xrays_and_scans',
        'prescriptions',
        'medical_history'
      ))
      or (category_group = 'travel_documents' and category_slug in (
        'passport',
        'visa_documents',
        'flight_tickets',
        'travel_insurance',
        'other_travel_documents'
      ))
      or (category_group = 'treatment_documents' and category_slug in (
        'treatment_plans',
        'doctor_recommendations',
        'discharge_summaries',
        'followup_reports'
      ))
      or (category_group = 'other' and category_slug in (
        'companion_documents',
        'agency_requested_documents',
        'other_supporting_files'
      ))
    ),
  constraint client_documents_filename_check
    check (length(btrim(file_name)) >= 1 and length(btrim(file_name)) <= 255),
  constraint client_documents_storage_path_check
    check (
      storage_path ~ (
        '^' || profile_id::text || '/[0-9a-f-]{36}\.(pdf|jpg|jpeg|png)$'
      )
    ),
  constraint client_documents_mime_check
    check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  constraint client_documents_size_check
    check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  constraint client_documents_description_check
    check (description is null or length(description) <= 500)
);

create index client_documents_profile_created_idx
  on public.client_documents (profile_id, created_at desc);

create trigger client_documents_set_updated_at
before update on public.client_documents
for each row execute function private.set_updated_at();

alter table public.client_documents enable row level security;

create policy client_documents_read_self_or_admin
on public.client_documents for select to authenticated
using (
  profile_id = (select auth.uid())
  or (select private.has_role('agency_admin'))
);

create policy client_documents_insert_self
on public.client_documents for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and (select private.has_role('client'))
);

create policy client_documents_delete_self
on public.client_documents for delete to authenticated
using (
  profile_id = (select auth.uid())
  and (select private.has_role('client'))
);

revoke all on public.client_documents from public, anon, authenticated;
grant select, delete on public.client_documents to authenticated;
grant insert (
  id,
  profile_id,
  category_group,
  category_slug,
  file_name,
  storage_path,
  mime_type,
  file_size_bytes,
  description
) on public.client_documents to authenticated;

-- Storage object policies for private bucket 'client-documents'
-- Path format: <profile_id>/<document_uuid>.<ext>

create policy client_documents_storage_read
on storage.objects for select to authenticated
using (
  bucket_id = 'client-documents'
  and (
    (
      (select private.has_role('client'))
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
    or (select private.has_role('agency_admin'))
  )
);

create policy client_documents_storage_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'client-documents'
  and (select private.has_role('client'))
  and array_length(storage.foldername(name), 1) = 1
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy client_documents_storage_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'client-documents'
  and (select private.has_role('client'))
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
