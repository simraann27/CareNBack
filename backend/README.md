# Backend (`backend/`)

Server-side logic for **Care & Back**, executed via **Supabase Edge Functions** (Deno/TypeScript) alongside Supabase Auth, PostgreSQL (RLS), and Supabase Storage.

## Directory Responsibilities

- `edge-functions/` – HTTP-triggered Supabase Edge Function entrypoints (webhooks, quotes, payments, notifications, admin workflows)
- `modules/` – Domain-grouped handlers and business rules (inquiries, quotes, providers, journeys)
- `middleware/` – Request authentication, role verification, CORS, and error formatting
- `validators/` – Input schema validation before processing requests
- `services/` – Integrations with Supabase Admin client, email/notification providers, and payment gateways
- `types/` – Shared request/response contracts and domain DTOs

> **Status:** Folder scaffold only; no Edge Functions or API endpoints implemented yet. See [API Documentation](../docs/API_DOCUMENTATION.md) for the proposed module list.
