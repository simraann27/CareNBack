# API documentation

## Local Stripe API

Run the frontend on `http://127.0.0.1:5211` and admin on `http://127.0.0.1:5212`. Both apps must use the same Supabase project. The Node server reads the Supabase URL and publishable key from `frontend/.env.local`. It verifies each bearer token with Supabase Auth and reads active profiles, roles, admin access and client invoices using that user's permissions.

Copy the Stripe section from `.env.example` to the root `.env.local` if absent. Keep secrets outside both app folders. Start the API from the repository root with `node --env-file=.env.local backend/stripe-local.mjs`. Restart after changes.

### Review without Stripe credentials

1. Use `STRIPE_MODE=simulator`. Sign in to the client portal and visit [Invoices](http://127.0.0.1:5211/portal/client/payments?tab=invoices).
2. Select **Test checkout** for an issued, overdue or partially paid USD agency invoice. The balance must be between 50 and 99,999,999 cents. Mixed third-party invoices are excluded.
3. Simulate failure or cancellation first and retry from Invoices. A successful test creates a test receipt and prevents duplicate success for that invoice in the same ledger.
4. Compare [client test history](http://127.0.0.1:5211/portal/client/payments/stripe) and [admin test history](http://127.0.0.1:5212/payments/stripe). Refresh or refocus to reload. Avoid the separate manual payment form, which records actual Supabase payments.

SQLite stores test attempts under `backend/.local/` separately for each project and mode. Test results leave hosted payments and invoice balances untouched. To reset test data, stop the server and move the corresponding SQLite file out of that directory.

### Stripe sandbox

Use a dedicated [Stripe sandbox](https://docs.stripe.com/testing) and a test-only secret key. Set `STRIPE_MODE=test`, `STRIPE_TEST_SECRET_KEY` and `STRIPE_TEST_WEBHOOK_SECRET` in the root file. Hosted Checkout needs no browser secret. The live placeholders are unused and should stay empty.

With an authenticated sandbox Stripe CLI, run `stripe listen --events checkout.session.completed,checkout.session.expired --forward-to http://127.0.0.1:5230/api/stripe/webhook` and use the listener's signing secret. Keep it running while testing. Use synthetic contact information and Stripe test cards only. The server sends an opaque attempt ID, a generic fee label, the USD amount and local return URLs. It does not send clinical details.

### Routes

POST JSON to `http://127.0.0.1:5230/api/stripe/` with a Supabase bearer token from one of the two allowed origins. The webhook uses Stripe's signature instead. No service-role key is required.

| Endpoint | Input | Result |
| --- | --- | --- |
| `checkout` | `invoice` UUID | Client only. Create or resume checkout using the server balance. Returns a URL. |
| `history` | Empty object or client `attempt` UUID | Returns mode and the latest 100 permitted test transactions or one matching transaction. |
| `simulate` | `attempt` UUID and `outcome` of paid, failed or cancelled | Client simulator only. Returns the persisted state. |
| `sync` | `attempt` UUID | Check a pending session directly with Stripe in test mode. |
| `webhook` | Raw signed Stripe event | Test mode only. Verify signature, timestamp, session, reference, amount and currency. Repeated deliveries cannot issue a second receipt. |

Client routes under `/portal/client/payments/` include `checkout`, `success`, `cancel` and `stripe`. A redirect alone never marks an attempt paid. In hosted Checkout, returning via Cancel leaves an open session resumable until it expires. Card declines can be retried within Checkout. Use **Check with Stripe** if webhook delivery is delayed.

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
