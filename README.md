# Care & Back

**Care & Back – Private Medical Travel Concierge** is a medical tourism and concierge platform for US-based patients seeking healthcare and related travel services in India (initial launch: **Delhi NCR**).

> **Project Status:** Architecture and documentation phase only. Application source code, packages, and database schemas have not been implemented yet.

## Planned Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS (responsive web; desktop, tablet, mobile)
- **Backend & Auth:** Supabase (PostgreSQL, Supabase Auth, Edge Functions, Storage)
- **Testing:** Vitest, integration tests, and end-to-end tests
- **CI/CD:** GitHub Actions

## Repository Structure

- `frontend/` – Client, provider, agency admin, and public web application
- `backend/` – Supabase Edge Functions and server-side domain modules
- `database/` – PostgreSQL schema definitions, migrations, and seed specifications
- `tests/` – Unit, integration, and end-to-end test suites
- `docs/` – Product, architecture, database, API, and workflow documentation
- `.github/workflows/` – CI/CD automation pipelines

## Quick Links

- [Frontend Guide](frontend/README.md)
- [Backend Guide](backend/README.md)
- [Database Guide](database/README.md)
