# Frontend (`frontend/`)

Responsive web application for **Care & Back** built with React, TypeScript, Vite, and Tailwind CSS. Supports desktop, tablet, and mobile browsers (Phase 1 excludes a native mobile app).

## Directory Responsibilities

- `public/` – Static assets served directly (favicons, robots, manifest)
- `src/assets/` – Bundled images, icons, and fonts
- `src/components/common/` – Shared domain-agnostic widgets (loaders, empty states, error boundaries)
- `src/components/layout/` – Page shells, navigation bars, sidebars, and footers
- `src/components/ui/` – Base design-system primitives (buttons, inputs, modals, cards)
- `src/features/` – Feature-sliced modules aligned to user flows:
  - `authentication/` – Registration, login, password reset, session state
  - `public-website/` – Landing pages, service catalog, Delhi NCR showcase, inquiry entry
  - `clients/` – Patient profile, requirements submission, quote approval, journey tracker
  - `providers/` – Vendor onboarding, credentials submission, profile management
  - `agency-admin/` – Inquiry triage, concierge assignment, vendor approval, itinerary/quote builder
- `src/hooks/` – Reusable React hooks
- `src/lib/` – Third-party client initialization (e.g., Supabase client wrapper)
- `src/routes/` – Route definitions and role-based route guards
- `src/services/` – Typed client-side calls to Supabase and backend Edge Functions
- `src/types/` – Shared frontend TypeScript interfaces and view models
- `src/utils/` – Formatting, date/timezone, currency, and validation helpers

> **Status:** Folder scaffold only; no React components or Vite packages installed yet.
