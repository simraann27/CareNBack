export type ClientProfileRecord = {
  id: string;
  full_name: string | null;
  phone: string | null;
  country_code: string | null;
  created_at: string;
  updated_at: string;
};

export type UpdateClientProfileInput = {
  full_name: string;
  phone: string | null;
  country_code: string | null;
};

export type CareRecipientType = 'self' | 'family_member';

export type ClientDetailsRecord = {
  profile_id: string;
  emergency_contact_phone?: string | null;
  care_recipient: CareRecipientType | null;
  patient_name: string | null;
  patient_date_of_birth: string | null;
  patient_age: number | null;
  patient_relationship: string | null;
  country_of_residence: string | null;
  preferred_language: string | null;
  time_zone: string | null;
  travel_preferences: string | null;
  created_at: string;
  updated_at: string;
};

export type UpdatePatientDetailsInput = {
  care_recipient: CareRecipientType;
  patient_name: string | null;
  patient_date_of_birth: string | null;
  patient_age: number | null;
  patient_relationship: string | null;
};

export type UpdateTravelPreferencesInput = {
  country_of_residence: string | null;
  preferred_language: string | null;
  time_zone: string | null;
  travel_preferences: string | null;
};
