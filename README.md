# Care & Back

**Care & Back – Private Medical Travel Concierge** is a medical tourism and concierge platform for US-based patients seeking healthcare and related travel services in India 

## Planned Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS (responsive web; desktop, tablet, mobile)
- **Backend & Auth:** Supabase (PostgreSQL, Supabase Auth, Edge Functions, Storage)
- **Testing:** Vitest, integration tests, and end-to-end tests
- **CI/CD:** GitHub Actions

## Repository Structure

- `frontend/` – Client, provider, and public web application
- `admin/` – Standalone Agency Admin portal (deployed separately on its own URL)
- `mobile/` – Expo / React Native client mobile application
- `backend/` – Supabase Edge Functions and server-side domain modules
- `supabase/` – Supabase configuration and ordered SQL migrations
- `database/` – Isolated database tests and baseline notes
- `tests/` – Unit, integration, and end-to-end test suites
- `docs/` – Product, architecture, database, API, and workflow documentation
- `.github/workflows/` – CI/CD automation pipelines

## Quick Links

- [Frontend Guide](frontend/README.md)
- [Admin Portal Guide](admin/README.md)
- [Vendor Workspace Guide](docs/VENDOR_WORKSPACE.md)
- [Backend Guide](backend/README.md)
- [Database Guide](database/README.md)
