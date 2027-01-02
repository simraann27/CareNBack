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
  emergency_contact_phone: string | null;
  profile_id: string;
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

export type ServiceCategoryRecord = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
};

export type DocumentCategoryGroup =
  | 'medical_records'
  | 'travel_documents'
  | 'treatment_documents'
  | 'other';

export type DocumentCategoryOption = {
  group: DocumentCategoryGroup;
  groupLabel: string;
  slug: string;
  label: string;
};

export const DOCUMENT_CATEGORY_GROUPS: {
  group: DocumentCategoryGroup;
  label: string;
  options: { slug: string; label: string }[];
}[] = [
  {
    group: 'medical_records',
    label: 'Medical records',
    options: [
      { slug: 'medical_reports', label: 'Medical reports' },
      { slug: 'blood_test_reports', label: 'Blood test reports' },
      { slug: 'diagnostic_reports', label: 'Diagnostic reports' },
      { slug: 'xrays_and_scans', label: 'X-rays and scans' },
      { slug: 'prescriptions', label: 'Prescriptions' },
      { slug: 'medical_history', label: 'Medical history documents' },
    ],
  },
  {
    group: 'travel_documents',
    label: 'Travel documents',
    options: [
      { slug: 'passport', label: 'Passport' },
      { slug: 'visa_documents', label: 'Visa documents' },
      { slug: 'flight_tickets', label: 'Flight tickets' },
      { slug: 'travel_insurance', label: 'Travel insurance' },
      { slug: 'other_travel_documents', label: 'Other travel documents' },
    ],
  },
  {
    group: 'treatment_documents',
    label: 'Treatment documents',
    options: [
      { slug: 'treatment_plans', label: 'Treatment plans' },
      { slug: 'doctor_recommendations', label: 'Doctor recommendations' },
      { slug: 'discharge_summaries', label: 'Discharge summaries' },
      { slug: 'followup_reports', label: 'Follow-up reports' },
    ],
  },
  {
    group: 'other',
    label: 'Other',
    options: [
      { slug: 'companion_documents', label: 'Companion documents' },
      {
        slug: 'agency_requested_documents',
        label: 'Additional documents requested by the agency',
      },
      { slug: 'other_supporting_files', label: 'Other supporting files' },
    ],
  },
];

export const ALL_DOCUMENT_CATEGORIES: DocumentCategoryOption[] =
  DOCUMENT_CATEGORY_GROUPS.flatMap((grp) =>
    grp.options.map((opt) => ({
      group: grp.group,
      groupLabel: grp.label,
      slug: opt.slug,
      label: opt.label,
    })),
  );

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export const ALLOWED_DOCUMENT_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'] as const;

export type ClientDocumentRecord = {
  id: string;
  profile_id: string;
  category_group: DocumentCategoryGroup;
  category_slug: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type OverviewDocumentSummary = Pick<
  ClientDocumentRecord,
  'id' | 'category_slug' | 'file_name' | 'created_at'
>;

export type ClientOverviewData = {
  pendingInvoices: number | null;
  uploadedDocumentsCount: number;
  recentDocuments: OverviewDocumentSummary[];
};
