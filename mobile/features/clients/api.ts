import { requireSupabase } from '@/lib/supabase';
import type {
  ClientDetailsRecord,
  ClientPortalSnapshot,
  ClientProfileRecord,
  UpdateClientProfileInput,
} from '@/types/client';

const CLIENT_DETAILS_COLUMNS =
  'profile_id, care_recipient, patient_name, patient_date_of_birth, patient_age, patient_relationship, country_of_residence, preferred_language, time_zone, travel_preferences, created_at, updated_at';

export async function fetchClientProfile(
  userId: string,
): Promise<ClientProfileRecord | null> {
  const client = requireSupabase();
  const { data, error } = await client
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
  const client = requireSupabase();
  const { data, error } = await client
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
    throw new Error('Your profile record could not be updated.');
  }
  return data;
}

export async function fetchClientDetails(
  userId: string,
): Promise<ClientDetailsRecord | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('client_profiles')
    .select(CLIENT_DETAILS_COLUMNS)
    .eq('profile_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function fetchClientPortalSnapshot(
  userId: string,
): Promise<ClientPortalSnapshot> {
  const client = requireSupabase();
  const [profile, details, docsResult] = await Promise.all([
    fetchClientProfile(userId),
    fetchClientDetails(userId),
    client
      .from('client_documents')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId),
  ]);

  return {
    profile,
    details,
    documentCount: docsResult.error ? 0 : (docsResult.count ?? 0),
  };
}
