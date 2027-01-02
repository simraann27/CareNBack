import { supabase } from '@/lib/supabase';
import {
  type ClientDetailsRecord,
  type ClientProfileRecord,
  type UpdateClientProfileInput,
  type UpdatePatientDetailsInput,
  type UpdateTravelPreferencesInput,
} from '@/features/clients/types';

// The profile editor uses the whole owner-scoped details row. Older schemas lack the optional phone.
const CLIENT_DETAILS_COLUMNS = '*';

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
