import { supabase } from '@/lib/supabase';
import {
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  type ClientDetailsRecord,
  type ClientDocumentRecord,
  type ClientOverviewData,
  type ClientProfileRecord,
  type DocumentCategoryGroup,
  type ServiceCategoryRecord,
  type UpdateClientProfileInput,
  type UpdatePatientDetailsInput,
  type UpdateTravelPreferencesInput,
} from '@/features/clients/types';

const CLIENT_DETAILS_COLUMNS =
  'profile_id, emergency_contact_phone, care_recipient, patient_name, patient_date_of_birth, patient_age, patient_relationship, country_of_residence, preferred_language, time_zone, travel_preferences, created_at, updated_at';

const CLIENT_DOCUMENTS_COLUMNS =
  'id, profile_id, category_group, category_slug, file_name, storage_path, mime_type, file_size_bytes, description, created_at, updated_at';

const CLIENT_DOCUMENTS_BUCKET = 'client-documents';

export async function fetchClientProfile(
  userId: string,
): Promise<ClientProfileRecord | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, country_code, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateClientProfile(
  userId: string,
  input: UpdateClientProfileInput,
): Promise<ClientProfileRecord> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: input.full_name,
      phone: input.phone,
      country_code: input.country_code,
    })
    .eq('id', userId)
    .select('id, full_name, phone, country_code, created_at, updated_at')
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new Error(
      'Your profile record could not be updated. Please try again.',
    );
  }
  return data;
}

export async function fetchClientDetails(
  userId: string,
): Promise<ClientDetailsRecord | null> {
  const { data, error } = await supabase
    .from('client_profiles')
    .select(CLIENT_DETAILS_COLUMNS)
    .eq('profile_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function saveClientDetailsSection(
  userId: string,
  hasExistingRecord: boolean,
  changes: Partial<UpdatePatientDetailsInput & UpdateTravelPreferencesInput & Pick<ClientDetailsRecord, 'emergency_contact_phone'>>,
): Promise<ClientDetailsRecord> {
  if (hasExistingRecord) {
    const { data, error } = await supabase
      .from('client_profiles')
      .update(changes)
      .eq('profile_id', userId)
      .select(CLIENT_DETAILS_COLUMNS)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Your profile details could not be updated.');
    }
    return data;
  }

  const { data, error } = await supabase
    .from('client_profiles')
    .insert({ profile_id: userId, ...changes })
    .select(CLIENT_DETAILS_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export function saveEmergencyContact(userId: string, hasRecord: boolean, phone: string | null) {
  return saveClientDetailsSection(userId, hasRecord, { emergency_contact_phone: phone });
}

export async function savePatientDetails(
  userId: string,
  hasExistingRecord: boolean,
  input: UpdatePatientDetailsInput,
): Promise<ClientDetailsRecord> {
  return saveClientDetailsSection(userId, hasExistingRecord, input);
}

export async function saveTravelPreferences(
  userId: string,
  hasExistingRecord: boolean,
  input: UpdateTravelPreferencesInput,
): Promise<ClientDetailsRecord> {
  return saveClientDetailsSection(userId, hasExistingRecord, input);
}

export async function fetchActiveServiceCategories(): Promise<
  ServiceCategoryRecord[]
> {
  const { data, error } = await supabase
    .from('service_categories')
    .select('id, slug, name, description, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function fetchClientOverviewData(
  userId: string,
): Promise<ClientOverviewData> {
  const [{ data, count, error }, invoices] = await Promise.all([
    supabase.from('client_documents')
      .select('id, category_slug, file_name, created_at', { count: 'exact' })
      .eq('profile_id', userId).order('created_at', { ascending: false }).limit(4),
    supabase.from('invoices').select('id', { count: 'exact', head: true })
      .eq('client_profile_id', userId).in('status', ['issued', 'partially_paid', 'overdue']),
  ]);

  if (error) throw error;

  return {
    pendingInvoices: invoices.error ? null : invoices.count,
    uploadedDocumentsCount: count ?? 0,
    recentDocuments: data ?? [],
  };
}

export async function fetchClientDocuments(
  userId: string,
): Promise<ClientDocumentRecord[]> {
  const { data, error } = await supabase
    .from('client_documents')
    .select(CLIENT_DOCUMENTS_COLUMNS)
    .eq('profile_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

function getSafeFileExtension(file: File): string | null {
  const parts = file.name.toLowerCase().split('.');
  const rawExt = parts.length > 1 ? parts[parts.length - 1] : '';
  if (
    ALLOWED_DOCUMENT_EXTENSIONS.includes(
      rawExt as (typeof ALLOWED_DOCUMENT_EXTENSIONS)[number],
    )
  ) {
    return rawExt;
  }
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type === 'image/jpeg') return 'jpg';
  if (file.type === 'image/png') return 'png';
  return null;
}

export function validateDocumentFile(file: File): string | null {
  if (file.size <= 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return 'File size must be 10 MB or smaller.';
  }
  const mimeAllowed = ALLOWED_DOCUMENT_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number],
  );
  const ext = getSafeFileExtension(file);
  if (!mimeAllowed || !ext) {
    return 'Only PDF, JPG, JPEG, and PNG files are supported.';
  }
  return null;
}

export type UploadDocumentInput = {
  userId: string;
  file: File;
  categoryGroup: DocumentCategoryGroup;
  categorySlug: string;
  description: string | null;
  onProgress?: (percent: number) => void;
};

export async function uploadClientDocument({
  userId,
  file,
  categoryGroup,
  categorySlug,
  description,
  onProgress,
}: UploadDocumentInput): Promise<ClientDocumentRecord> {
  const validationIssue = validateDocumentFile(file);
  if (validationIssue) {
    throw new Error(validationIssue);
  }

  const ext = getSafeFileExtension(file);
  if (!ext) {
    throw new Error('Only PDF, JPG, JPEG, and PNG files are supported.');
  }

  const documentId = crypto.randomUUID();
  const storagePath = `${userId}/${documentId}.${ext}`;
  const cleanName = file.name.trim().slice(0, 255) || `document.${ext}`;

  onProgress?.(25);

  const { error: uploadError } = await supabase.storage
    .from(CLIENT_DOCUMENTS_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Unable to upload file.');
  }

  onProgress?.(75);

  const { data, error: insertError } = await supabase
    .from('client_documents')
    .insert({
      id: documentId,
      profile_id: userId,
      category_group: categoryGroup,
      category_slug: categorySlug,
      file_name: cleanName,
      storage_path: storagePath,
      mime_type: file.type,
      file_size_bytes: file.size,
      description,
    })
    .select(CLIENT_DOCUMENTS_COLUMNS)
    .single();

  if (insertError) {
    // Clean up orphaned storage file if metadata insert fails
    await supabase.storage.from(CLIENT_DOCUMENTS_BUCKET).remove([storagePath]);
    throw new Error(
      insertError.message || 'Unable to save document details.',
    );
  }

  onProgress?.(100);
  return data;
}

export async function createDocumentSignedUrl(
  storagePath: string,
  downloadFileName?: string,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(CLIENT_DOCUMENTS_BUCKET)
    .createSignedUrl(
      storagePath,
      60,
      downloadFileName ? { download: downloadFileName } : undefined,
    );

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to open this document right now.');
  }

  return data.signedUrl;
}

export async function deleteClientDocument(
  userId: string,
  document: ClientDocumentRecord,
): Promise<void> {
  const { error: deleteRowError } = await supabase
    .from('client_documents')
    .delete()
    .eq('id', document.id)
    .eq('profile_id', userId);

  if (deleteRowError) {
    throw new Error(
      deleteRowError.message || 'Unable to delete this document.',
    );
  }

  const { error: removeFileError } = await supabase.storage
    .from(CLIENT_DOCUMENTS_BUCKET)
    .remove([document.storage_path]);

  if (removeFileError) {
    throw new Error(
      removeFileError.message ||
        'Document entry removed, but file cleanup could not be completed.',
    );
  }
}
