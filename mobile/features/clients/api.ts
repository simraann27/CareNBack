import { safeUserErrorMessage } from '@/lib/errors';
import { requireSupabase } from '@/lib/supabase';
import type {
  ClientDetailsRecord,
  ClientPortalSnapshot,
  ClientProfileRecord,
  UpdateClientProfileInput,
  UpdatePatientDetailsInput,
  UpdateTravelPreferencesInput,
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

  if (error) {
    throw new Error(
      safeUserErrorMessage(error, 'Unable to load your personal profile.'),
    );
  }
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

  if (error) {
    throw new Error(
      safeUserErrorMessage(error, 'Unable to update your personal profile.'),
    );
  }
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

  if (error) {
    throw new Error(
      safeUserErrorMessage(error, 'Unable to load patient and travel details.'),
    );
  }
  return data;
}

async function saveClientDetailsSection(
  userId: string,
  hasExistingRecord: boolean,
  changes: Partial<UpdatePatientDetailsInput & UpdateTravelPreferencesInput>,
): Promise<ClientDetailsRecord> {
  const client = requireSupabase();

  if (hasExistingRecord) {
    const { data, error } = await client
      .from('client_profiles')
      .update(changes)
      .eq('profile_id', userId)
      .select(CLIENT_DETAILS_COLUMNS)
      .maybeSingle();

    if (error) {
      throw new Error(
        safeUserErrorMessage(error, 'Unable to update your details.'),
      );
    }
    if (!data) {
      throw new Error('Your profile details could not be updated.');
    }
    return data;
  }

  const { data, error } = await client
    .from('client_profiles')
    .insert({ profile_id: userId, ...changes })
    .select(CLIENT_DETAILS_COLUMNS)
    .single();

  if (error) {
    throw new Error(
      safeUserErrorMessage(error, 'Unable to save your details.'),
    );
  }
  return data;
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

export async function fetchClientPortalSnapshot(
  userId: string,
): Promise<ClientPortalSnapshot> {
  const client = requireSupabase();
  const [profile, details, docsResult, categoriesResult] = await Promise.all([
    fetchClientProfile(userId),
    fetchClientDetails(userId),
    client
      .from('client_documents')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', userId),
    client
      .from('service_categories')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
  ]);

  return {
    profile,
    details,
    documentCount: docsResult.error ? 0 : (docsResult.count ?? 0),
    serviceCategoryCount: categoriesResult.error ? 0 : (categoriesResult.count ?? 0),
  };
}
