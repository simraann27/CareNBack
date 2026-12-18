# Database Design (DRAFT)

> **Status: DRAFT.** This document outlines proposed PostgreSQL entities and relationships. No Supabase instance has been initialized and no tables or migrations exist yet.

## 1. Core Design Principles (Proposed)

- Link user accounts to Supabase `auth.users` via a primary `profiles` table.
- Enforce strict Row-Level Security (RLS) on every table containing user, medical, quote, or payment data.
- Track state transitions explicitly (e.g., provider approval status, inquiry lifecycle, quote status, journey milestones) with audit timestamps.

## 2. Proposed Entities

### Identity & Roles
- **`profiles`**: Extends `auth.users` (`id`, `role` [`client` | `agency_admin` | `provider`], `full_name`, `email`, `phone`, `timezone`, `created_at`).
- **`client_profiles`**: US-specific patient metadata (`profile_id`, `city_state`, `emergency_contact`, `preferred_contact_method`).

### Service Providers & Catalog
- **`vendor_categories`**: Reference table for the 7 confirmed categories (`Doctors`, `Hospitals`, `Pharmacies`, `Hotels`, `Diagnostic laboratories`, `Travel and transport providers`, `Other service providers`).
- **`providers`**: Vendor business profile (`id`, `owner_profile_id`, `category_id`, `display_name`, `city` [default `Delhi NCR`], `approval_status` [`pending` | `approved` | `rejected` | `suspended`], `approved_by`, `approved_at`).
- **`provider_credentials`**: Verification documents stored in private Storage (`id`, `provider_id`, `document_type`, `storage_path`, `verification_status`, `reviewed_by`).
- **`services` / `concierge_packages`**: Catalog items and bundled packages offered by Care & Back or approved providers (`id`, `type`, `title`, `description`, `is_active`).

### Inquiries, Planning & Quotes
- **`inquiries`**: Client case intake (`id`, `client_id`, `package_id`, `assigned_concierge_id`, `status` [`submitted` | `under_review` | `assigned` | `coordinating` | `quoted` | `approved` | `active` | `completed` | `cancelled`], `requirements_summary`, `preferred_travel_dates`).
- **`inquiry_services`**: Join table for individual services selected in an inquiry.
- **`inquiry_documents`**: References to client-uploaded medical/travel files in private Storage.
- **`care_plans`**: Personalized itinerary and clinical/travel plan prepared by the concierge (`id`, `inquiry_id`, `version`, `summary`, `status`).
- **`quotes` & `quote_items`**: Itemized pricing tied to a `care_plan` (`id`, `inquiry_id`, `currency` [`USD`], `agency_fee_amount`, `estimated_total`, `status` [`draft` | `sent` | `approved` | `revision_requested`], `approved_at`).

### Payments & Journey Tracking
- **`payments`**: Authorized agency fee transactions (`id`, `quote_id`, `client_id`, `amount`, `currency`, `payment_provider_ref`, `status` [`pending` | `paid` | `failed` | `refunded`], `paid_at`).
- **`journey_milestones`**: Scheduled appointments, hotel bookings, transport pickups, and follow-ups (`id`, `inquiry_id`, `provider_id`, `category`, `title`, `scheduled_at`, `status`, `notes`).
- **`communication_logs` / `audit_logs`**: Case activity and agency-client touchpoint history.

## 3. High-Level Relationships (Draft)

```mermaid
erDiagram
    PROFILES ||--o| CLIENT_PROFILES : extends
    PROFILES ||--o{ PROVIDERS : owns
    VENDOR_CATEGORIES ||--o{ PROVIDERS : classifies
    PROVIDERS ||--o{ PROVIDER_CREDENTIALS : submits
    PROFILES ||--o{ INQUIRIES : "submits (client)"
    PROFILES ||--o{ INQUIRIES : "manages (concierge)"
    INQUIRIES ||--o{ INQUIRY_SERVICES : includes
    INQUIRIES ||--o{ CARE_PLANS : has
    INQUIRIES ||--o{ QUOTES : receives
    QUOTES ||--o{ QUOTE_ITEMS : contains
    QUOTES ||--o{ PAYMENTS : settles
    INQUIRIES ||--o{ JOURNEY_MILESTONES : tracks
```
