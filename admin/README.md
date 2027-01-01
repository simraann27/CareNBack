# Care & Back — Standalone Agency Admin Portal (`admin/`)

Isolated React + TypeScript + Vite web application for Care & Back agency operators. Hosted and deployed **separately** from the public website and client portal (`frontend/`).

## Why This App Is Separate

- The public site (`frontend/`) exposes **no** `/admin` or `/portal/admin` routes, no admin UI bundles, and no admin navigation links.
- This admin app is deployed to its own domain/subdomain (for example, `admin.careandback.example`) with `noindex` headers, `robots.txt` disallowing crawling, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.
- Sessions use a dedicated Supabase Auth storage key (`care-and-back-admin-auth`) and strictly verify the `agency_admin` role in `public.user_roles`.
- **Important:** Real security is enforced at the database layer via PostgreSQL Row-Level Security (RLS) and `SECURITY DEFINER` RPC checks — not by URL secrecy or frontend route guards alone. Public self-signup is disabled in this app; operators must be provisioned via trusted SQL ([ADMIN_PROVISIONING.md](../docs/ADMIN_PROVISIONING.md)).

## Local Development

1. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key.
2. Add your admin URL(s) (e.g., `http://localhost:5174/**` and `https://admin.<your-domain>/**`) to **Supabase Auth → URL Configuration → Redirect URLs** so password reset links work.
3. Run:

```bash
npm install
npm run dev      # http://localhost:5174
npm run typecheck
npm run lint
npm run build
```

## Separate Hosting (Vercel)

Create a **separate** Vercel project pointing at the same repository:

- **Root Directory:** `admin`
- **Framework Preset:** Vite
- **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_ADMIN_SITE_URL`, and optionally `VITE_PUBLIC_SITE_URL`
- **Domain:** Assign a dedicated admin subdomain (e.g., `admin.yourdomain.com`)

For stronger defense in depth on the admin deployment, consider enabling Cloudflare Access, Vercel Deployment Protection / Password Protection, or IP allowlisting in front of the admin domain, plus mandatory MFA on all `agency_admin` accounts.
