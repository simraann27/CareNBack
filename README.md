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

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| [Project Overview](docs/PROJECT_OVERVIEW.md) | Product purpose, scope, and target users |
| [Business Requirements](docs/BUSINESS_REQUIREMENTS.md) | Confirmed account types, vendor categories, and core workflow |
| [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md) | Planned build phases and task sequence |
| [System Architecture](docs/SYSTEM_ARCHITECTURE.md) | Frontend, backend, and database boundaries |
| [Database Design](docs/DATABASE_DESIGN.md) | Draft entity model and relationships |
| [API Documentation](docs/API_DOCUMENTATION.md) | Proposed server-side module surface |
| [Role Permissions](docs/ROLE_PERMISSIONS.md) | Access control matrix across roles |
| [Git Workflow](docs/GIT_WORKFLOW.md) | Branching, commits, and PR standards |
| [Testing Strategy](docs/TESTING_STRATEGY.md) | Lint, type-check, unit, integration, and E2E gates |
| [Deployment Guide](docs/DEPLOYMENT_GUIDE.md) | Target environments and release pipeline |

## Quick Links

- [Frontend Guide](frontend/README.md)
- [Backend Guide](backend/README.md)
- [Database Guide](database/README.md)
