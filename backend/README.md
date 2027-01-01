# Backend (`backend/`)

Server-side logic for **Care & Back**, executed via **Supabase Edge Functions** (Deno/TypeScript) alongside Supabase Auth, PostgreSQL (RLS), and Supabase Storage.

## Directory Responsibilities

- `edge-functions/` – HTTP-triggered Supabase Edge Function entrypoints (webhooks, quotes, payments, notifications, admin workflows)
- `modules/` – Domain-grouped handlers and business rules (inquiries, quotes, providers, journeys)
- `middleware/` – Request authentication, role verification, CORS, and error formatting
- `validators/` – Input schema validation before processing requests
- `services/` – Integrations with Supabase Admin client, email/notification providers, and payment gateways
- `types/` – Shared request/response contracts and domain DTOs

## Local payment review

The [local Stripe API](../docs/API_DOCUMENTATION.md) runs on Node 22.17 with built-in SQLite. It has no deployed Edge Function. Start it from the repository root with `node --env-file=.env.local backend/stripe-local.mjs`. Run its offline tests with `node --test backend/stripe.test.mjs`.
