# Database (`database/`)

PostgreSQL schema, versioned migrations, and reference seed artifacts for **Care & Back** on Supabase.

## Directory Responsibilities

- `schema/` – Declarative reference SQL or entity definitions for documentation and review
- `migrations/` – Ordered, immutable SQL migration scripts applied via Supabase CLI / CI
- `seeds/` – Non-production reference data (e.g., vendor categories, Delhi NCR service catalogs) for local and staging environments

> **Status:** Folder scaffold only; Supabase has not been initialized and no tables exist yet. See [Database Design](../docs/DATABASE_DESIGN.md) for the draft entity model.
