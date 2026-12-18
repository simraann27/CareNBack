# API Documentation (PROPOSED)

> **Status: PROPOSED MODULE LIST.** No backend endpoints or Supabase Edge Functions have been implemented yet. Standard CRUD reads/writes secured by PostgreSQL RLS may use the Supabase client directly; stateful, privileged, or external-integration workflows belong in the Edge Function modules below.

## 1. Proposed Backend Module Surface (`backend/modules/` & `backend/edge-functions/`)

| Module | Intended Responsibility | Primary Actors |
| :--- | :--- | :--- |
| **`auth-onboarding`** | Post-signup role provisioning, profile bootstrap, and invite handling for agency staff | Client, Provider, Agency Admin |
| **`provider-onboarding`** | Category selection validation, credential upload signed URLs, and submission for review | Service Provider |
| **`provider-approval`** | Admin review actions (approve, reject, request updates, suspend) controlling public visibility | Agency Admin |
| **`catalog`** | Public listing of approved Delhi NCR providers, individual services, and concierge packages | Public, Client |
| **`inquiries`** | Client inquiry submission (services/packages + requirements), triage status updates, concierge assignment | Client, Agency Admin |
| **`plans-quotes`** | Creation of personalized care/travel plans and itemized quotes; client approval or revision requests | Agency Admin, Client |
| **`payments`** | Checkout session creation for authorized agency fees and signed payment webhook verification | Client, Payment Webhook |
| **`journey-coordination`** | Booking coordination records, milestone updates (appointments, travel, hotels), and post-care follow-up | Agency Admin, Client, Provider (scoped) |
| **`notifications`** | Email/SMS triggers for inquiry receipt, quote readiness, payment confirmation, and journey updates | System / Edge Functions |
| **`documents`** | Generating short-lived signed URLs for private medical and credential files in Supabase Storage | Client, Provider, Agency Admin |

## 2. Cross-Cutting Middleware & Validators (`backend/middleware/`, `backend/validators/`)

- **Auth Middleware:** Extracts and verifies Supabase JWT; resolves user role from authoritative database records.
- **Role Guard Middleware:** Enforces `client`, `agency_admin`, or `provider` access per operation.
- **Schema Validation:** Validates request payloads before executing domain logic; returns consistent error envelopes.
