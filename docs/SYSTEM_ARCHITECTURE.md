# System Architecture

## 1. Architectural Overview (Confirmed Stack)

Care & Back uses a decoupled web client backed by **Supabase** managed infrastructure within a single repository.

```
[ Browser (Desktop / Tablet / Mobile) ]
                 │
                 ▼
[ Frontend: React + TypeScript + Vite + Tailwind ]
       │                            │
       │ (Auth / Direct RLS reads)  │ (Privileged / Workflow calls)
       ▼                            ▼
[ Supabase Auth & Storage ]   [ Backend: Supabase Edge Functions ]
       │                            │
       └────────────┬───────────────┘
                    ▼
        [ PostgreSQL + Row-Level Security ]
```

## 2. Layer Responsibilities

### Frontend (`frontend/`)
- Renders responsive UI for Public Website, Client Portal, Provider Portal, and Agency Admin Dashboard.
- Manages client-side routing, session state, and form validation.
- Reads permitted data directly via Supabase client (enforced by PostgreSQL RLS) and invokes Edge Functions for multi-step or privileged operations (quote publishing, payments, admin approvals, notifications).
- Does **not** hold service-role secrets or trust client-side role checks for security.

### Backend (`backend/`)
- Runs server-side business logic on **Supabase Edge Functions** (Deno runtime).
- Enforces server-side input validation (`validators/`), JWT & role verification (`middleware/`), and transactional workflows (`modules/`).
- Integrates with external services (`services/`): payment processor webhooks, transactional email/SMS notifications, and privileged Storage signed URLs.
- Acts as the security boundary for operations that cannot safely run in the browser.

### Database & Storage (`database/` & Supabase)
- **PostgreSQL:** System of record for users, profiles, vendor approvals, inquiries, itemized quotes, fee payments, and journey milestones.
- **Row-Level Security (RLS):** Enforces tenant/role isolation at the database row level so clients only see their own cases, providers see approved/assigned items, and agency admins manage operations.
- **Supabase Storage:** Private buckets for sensitive files (client medical requirements, provider verification credentials) and public/controlled buckets for approved provider showcase imagery.

## 3. Key Architectural Decisions (Proposed)

- **RLS-First Reads + Edge Function Mutations:** Simple reads and profile updates can leverage Supabase PostgREST + RLS; complex state transitions (quote approval, payment confirmation, provider approval) route through Edge Functions for auditability and side effects (emails, logs).
- **Single Repository, Independent Tooling:** `frontend/`, `backend/`, and `database/` share documentation and CI pipelines without coupling build runtimes.
