export type AppRole = 'client' | 'provider' | 'agency_admin';

export type AccountStatus = 'active' | 'inactive' | 'suspended';

export type StaffRole =
  | 'super_admin'
  | 'agency_admin'
  | 'coordinator'
  | 'support'
  | 'finance';

export type CaseStatus =
  | 'new_contacted'
  | 'doctor_match_quote'
  | 'approved_payment_due'
  | 'preparing_confirmed'
  | 'in_india_returning'
  | 'followup_completed'
  | 'on_hold'
  | 'cancelled';

export type CasePriority = 'low' | 'normal' | 'high' | 'urgent';

export type ProviderApprovalStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type ProviderDocumentStatus =
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'expired';

export type ServiceAvailabilityStatus =
  | 'available'
  | 'limited'
  | 'paused'
  | 'archived';

export type PackageTier = 'basic' | 'popular' | 'custom';

export type QuoteStatus =
  | 'draft'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'expired';

export type CostBucket = 'agency_fee' | 'third_party_estimate';

export type QuoteItemType =
  | 'package'
  | 'service'
  | 'addon'
  | 'medical'
  | 'medicine'
  | 'flight'
  | 'visa'
  | 'hotel'
  | 'transport'
  | 'other';

export type InvoiceStatus =
  | 'issued'
  | 'partially_paid'
  | 'paid'
  | 'void'
  | 'overdue';

export type BookingType =
  | 'doctor_appointment'
  | 'hospital_visit'
  | 'diagnostic_test'
  | 'hotel'
  | 'travel_booking'
  | 'airport_transfer'
  | 'local_transport'
  | 'pharmacy'
  | 'other';

export type BookingStatus =
  | 'planned'
  | 'pending_confirmation'
  | 'confirmed'
  | 'changed'
  | 'completed'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'succeeded'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type PaymentVerificationSource =
  | 'unverified'
  | 'webhook_verified'
  | 'bank_reconciled'
  | 'manual_override';

export type RefundStatus = 'requested' | 'approved' | 'rejected' | 'processed';

export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_client'
  | 'resolved'
  | 'closed';

export type SupportChannel =
  | 'web_form'
  | 'email'
  | 'whatsapp'
  | 'phone'
  | 'portal';

export type DeliveryStatus =
  | 'not_sent'
  | 'logged_internal'
  | 'queued_no_provider'
  | 'sent'
  | 'failed';

export type ProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  country_code: string | null;
  account_status?: AccountStatus;
  account_status_reason?: string | null;
  account_status_changed_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type UserRoleRow = {
  profile_id: string;
  role: AppRole;
  granted_at: string;
  granted_by: string | null;
};

export type ClientDetailsRow = {
  profile_id: string;
  care_recipient: 'self' | 'family_member' | null;
  patient_name: string | null;
  patient_relationship: string | null;
  country_of_residence: string | null;
  preferred_language: string | null;
  time_zone: string | null;
  travel_preferences: string | null;
  created_at: string;
  updated_at: string;
};

export type ClientDocumentMetaRow = {
  id: string;
  profile_id: string;
  category_group: string;
  category_slug: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
};

export type AdminStaffRow = {
  id: string;
  profile_id: string;
  job_title: string;
  department: string;
  staff_role: StaffRole;
  is_super_admin: boolean;
  is_active: boolean;
  max_active_cases: number;
  permissions: Record<string, boolean>;
  notes: string | null;
  created_at: string;
  updated_at: string;
  profile?: {
    id: string;
    full_name: string | null;
    country_code: string | null;
    phone: string | null;
  } | null;
};

export type ServiceCategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ServiceRow = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string | null;
  availability_status: ServiceAvailabilityStatus;
  is_visible: boolean;
  is_archived: boolean;
  default_agency_fee_cents: number;
  currency: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: { id: string; name: string } | null;
};

export type PackageRow = {
  id: string;
  slug: string;
  tier: PackageTier;
  name: string;
  summary: string | null;
  agency_fee_cents: number | null;
  currency: string;
  inclusions: string[];
  exclusions: string[];
  third_party_disclaimer: string;
  is_active: boolean;
  is_featured: boolean;
  current_version: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type PackageAddonRow = {
  id: string;
  package_id: string | null;
  name: string;
  description: string | null;
  fee_cents: number;
  fee_type: CostBucket;
  currency: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type PackagePriceHistoryRow = {
  id: string;
  package_id: string;
  version: number;
  agency_fee_cents: number | null;
  currency: string;
  inclusions: string[];
  exclusions: string[];
  change_reason: string | null;
  changed_by: string | null;
  created_at: string;
};

export type ProviderProfileRow = {
  id: string;
  owner_profile_id: string;
  business_name: string;
  contact_phone: string | null;
  email?: string | null;
  website_url?: string | null;
  city_label?: string | null;
  verification_notes?: string | null;
  correction_notes?: string | null;
  correction_requested_at?: string | null;
  verification_expires_at?: string | null;
  approval_status: ProviderApprovalStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProviderPublicProfileRow = {
  provider_profile_id: string;
  display_name: string;
  description: string | null;
  website_url: string | null;
  is_published: boolean;
  updated_at: string;
};

export type ProviderDocumentRow = {
  id: string;
  provider_profile_id: string;
  document_type: string;
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  verification_status: ProviderDocumentStatus;
  expires_at: string | null;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type ProviderAffiliationRow = {
  id: string;
  provider_profile_id: string;
  affiliated_provider_id: string;
  relationship_type:
    | 'attending_doctor'
    | 'partner_hospital'
    | 'referral_lab'
    | 'preferred_hotel'
    | 'transport_partner'
    | 'other';
  notes: string | null;
  is_active: boolean;
  created_at: string;
};

export type ProviderReviewHistoryRow = {
  id: string;
  provider_profile_id: string;
  action: string;
  previous_status: string | null;
  new_status: string | null;
  notes: string | null;
  actor_id: string | null;
  created_at: string;
};

export type ProviderNotificationRow = {
  id: string;
  provider_profile_id: string;
  recipient_profile_id: string | null;
  subject: string;
  body: string;
  channel: string;
  delivery_status: DeliveryStatus;
  created_at: string;
};

export type CaseRow = {
  id: string;
  case_number: string;
  client_profile_id: string;
  package_id: string | null;
  assigned_staff_id: string | null;
  title: string;
  summary: string | null;
  status: CaseStatus;
  priority: CasePriority;
  next_action: string | null;
  next_action_due_at: string | null;
  preferred_travel_dates: string | null;
  destination_city: string;
  created_at: string;
  updated_at: string;
};

export type CaseServiceRow = {
  id: string;
  case_id: string;
  service_id: string | null;
  service_label: string;
  status: string;
  notes: string | null;
  created_at: string;
};

export type CaseNoteRow = {
  id: string;
  case_id: string;
  author_id: string | null;
  visibility: 'internal' | 'client_visible';
  body: string;
  created_at: string;
};

export type CaseActivityRow = {
  id: string;
  case_id: string;
  actor_id: string | null;
  event_type: string;
  summary: string;
  created_at: string;
};

export type QuoteRow = {
  id: string;
  quote_number: string;
  case_id: string;
  client_profile_id: string;
  version: number;
  status: QuoteStatus;
  currency: string;
  agency_fee_total_cents: number;
  third_party_estimate_cents: number;
  grand_total_cents: number;
  valid_until: string | null;
  sent_at: string | null;
  sent_channel: string | null;
  delivery_status: DeliveryStatus;
  client_approved_at: string | null;
  approval_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type QuoteItemRow = {
  id: string;
  quote_id: string;
  cost_bucket: CostBucket;
  item_type: QuoteItemType;
  description: string;
  quantity: number;
  unit_amount_cents: number;
  line_total_cents: number;
  service_id: string | null;
  package_id: string | null;
  provider_profile_id: string | null;
  sort_order: number;
};

export type InvoiceRow = {
  id: string;
  invoice_number: string;
  quote_id: string;
  case_id: string;
  client_profile_id: string;
  currency: string;
  agency_fee_amount_cents: number;
  third_party_amount_cents: number;
  deposit_required_cents: number;
  amount_paid_cents: number;
  status: InvoiceStatus;
  issued_at: string;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type BookingRow = {
 vendor_progress?:string|null;
  response?: { decision: string; note: string; responded_at: string } | null;
  id: string;
  case_id: string;
  provider_profile_id: string | null;
  booking_type: BookingType;
  title: string;
  status: BookingStatus;
  scheduled_start: string | null;
  scheduled_end: string | null;
  timezone: string;
  address: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  confirmation_reference: string | null;
  confirmed_at: string | null;
  change_notes: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentRow = {
  id: string;
  invoice_id: string | null;
  case_id: string | null;
  client_profile_id: string;
  payment_scope: 'agency_fee' | 'authorized_third_party';
  payment_method_label: string | null;
  provider_name: string | null;
  external_reference: string | null;
  receipt_number: string | null;
  amount_cents: number;
  currency: string;
  status: PaymentStatus;
  verification_source: PaymentVerificationSource;
  verified_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type RefundRow = {
  id: string;
  payment_id: string;
  invoice_id: string | null;
  amount_cents: number;
  currency: string;
  reason: string;
  status: RefundStatus;
  external_refund_ref: string | null;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SupportTicketRow = {
  provider_profile_id: string | null;
  id: string;
  ticket_number: string;
  client_profile_id: string | null;
  case_id: string | null;
  requester_name: string;
  requester_email: string | null;
  subject: string;
  channel: SupportChannel;
  priority: CasePriority;
  status: SupportTicketStatus;
  assigned_staff_id: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
};

export type SupportMessageRow = {
  id: string;
  ticket_id: string;
  sender_type: 'client' | 'vendor' | 'staff' | 'system';
  sender_id: string | null;
  visibility: 'public_reply' | 'internal_note';
  body: string;
  delivery_channel: string;
  delivery_status: DeliveryStatus;
  created_at: string;
};

export type AuditLogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  severity: 'info' | 'warning' | 'security';
  created_at: string;
};

export type SecurityEventRow = {
  id: string;
  actor_id: string | null;
  target_profile_id: string | null;
  event_type: string;
  detail: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type PlatformSettingRow = {
  key: string;
  category: string;
  value: Record<string, unknown>;
  description: string | null;
  updated_by: string | null;
  updated_at: string;
};

export const CASE_STATUS_OPTIONS: { value: CaseStatus; label: string }[] = [
  { value: 'new_contacted', label: 'New / Contacted' },
  { value: 'doctor_match_quote', label: 'Doctor Match / Quote Ready' },
  { value: 'approved_payment_due', label: 'Approved / Payment Due' },
  { value: 'preparing_confirmed', label: 'Preparing / Confirmed' },
  { value: 'in_india_returning', label: 'In India / Returning' },
  { value: 'followup_completed', label: 'Follow-up / Completed' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const CASE_STATUS_LABEL: Record<CaseStatus, string> = {
  new_contacted: 'New / Contacted',
  doctor_match_quote: 'Doctor Match / Quote Ready',
  approved_payment_due: 'Approved / Payment Due',
  preparing_confirmed: 'Preparing / Confirmed',
  in_india_returning: 'In India / Returning',
  followup_completed: 'Follow-up / Completed',
  on_hold: 'On Hold',
  cancelled: 'Cancelled',
};

export const PROVIDER_CATEGORIES_STANDARD = [
  'Doctor',
  'Hospital',
  'Pharmacy',
  'Hotel',
  'Diagnostic Lab',
  'Travel Agency',
  'Travel / Transport',
  'Other',
] as const;

export const BOOKING_TYPE_LABEL: Record<BookingType, string> = {
  doctor_appointment: 'Doctor appointment',
  hospital_visit: 'Hospital visit',
  diagnostic_test: 'Diagnostic lab test',
  hotel: 'Hotel / stay',
  travel_booking: 'Travel agency booking',
  airport_transfer: 'Airport transfer',
  local_transport: 'Local transport',
  pharmacy: 'Pharmacy',
  other: 'Other arrangement',
};

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  super_admin: 'Super Admin',
  agency_admin: 'Agency Admin',
  coordinator: 'Concierge Coordinator',
  support: 'Support Specialist',
  finance: 'Finance Officer',
};
