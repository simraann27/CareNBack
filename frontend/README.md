# Frontend (`frontend/`)

Responsive web application for **Care & Back** built with React, TypeScript, Vite, and Tailwind CSS. Supports desktop, tablet, and mobile browsers 

## Separate local sign-ins

Run each command from the repository root in a separate terminal.

| Site | Command | Address |
| --- | --- | --- |
| Client | `npm --prefix frontend run dev -- --host 127.0.0.1 --port 5211 --strictPort` | [Client sign-in](http://127.0.0.1:5211/sign-in) |
| Admin | `npm --prefix admin run dev -- --host 127.0.0.1 --port 5212 --strictPort` | [Admin](http://127.0.0.1:5212/) |
| Vendor | `npm --prefix frontend run dev:vendor` | [Vendor sign-in](http://127.0.0.1:5213/sign-in) |

The vendor site uses the existing account email and password with independent session storage.
Grant access from Admin → Clients. The account retains its client dashboard. The vendor site opens setup until the agency approves the provider, then loads the category workspace. Supabase permissions still control data access. Old client-site vendor links redirect without carrying authentication credentials.

For separate builds, set `VITE_CLIENT_SITE_URL` and `VITE_VENDOR_SITE_URL` to distinct HTTPS origins in the frontend build environment. Run `npm --prefix frontend run build` for `frontend/dist` and `npm --prefix frontend run build:vendor` for `vendor/dist`. Each site needs its own fallback to its own index.html for browser routes.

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
  *(Agency Admin lives in the separate `../admin/` application and is hosted independently.)*
- `src/hooks/` – Reusable React hooks
- `src/lib/` – Third-party client initialization (e.g., Supabase client wrapper)
- `src/routes/` – Route definitions and role-based route guards
- `src/services/` – Typed client-side calls to Supabase and backend Edge Functions
- `src/types/` – Shared frontend TypeScript interfaces and view models
- `src/utils/` – Formatting, date/timezone, currency, and validation helpers

