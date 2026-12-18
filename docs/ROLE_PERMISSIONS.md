# Role & Permissions Matrix

## 1. Confirmed Roles

1. **Client / Patient** (`client`)
2. **Agency Admin** (`agency_admin`)
3. **Service Provider / Vendor** (`provider`)

*(Unauthenticated visitors access only the public website and approved catalog listings.)*

## 2. Permission Matrix

> **Legend:** Rules tied to core workflows are **[Confirmed]**; granular sub-permissions marked **[Proposed]** should be verified before writing PostgreSQL RLS policies.

| Capability / Resource | Public | Client / Patient | Service Provider / Vendor | Agency Admin |
| :--- | :---: | :---: | :---: | :---: |
| View public website & concierge packages **[Confirmed]** | Yes | Yes | Yes | Yes |
| View **approved** providers in Delhi NCR **[Confirmed]** | Yes | Yes | Yes | Yes |
| View **pending / unapproved** providers **[Confirmed]** | No | No | Own profile only | Yes |
| Register as Provider & upload credentials **[Confirmed]** | No | No | Own profile | Review all |
| Approve / reject provider for public listing **[Confirmed]** | No | No | No | Yes |
| Submit service/package inquiry & requirements **[Confirmed]** | No (Prompt login/signup) | Own inquiries | No | View & manage all |
| Assign concierge to inquiry **[Confirmed]** | No | No | No | Yes |
| Create personalized plan & itemized quote **[Confirmed]** | No | View own quotes | No | Create & send |
| Approve quote & pay authorized agency fees **[Confirmed]** | No | Own quotes/payments | No | View payment status |
| Coordinate appointments, hotels, transport **[Confirmed]** | No | View own journey | View assigned bookings **[Proposed]** | Full coordination |
| Track journey updates & return follow-up **[Confirmed]** | No | Own journey | Update assigned service status **[Proposed]** | Full management |
| Manage system catalogs & vendor categories **[Proposed]** | No | No | No | Yes |

## 3. Security Enforcement Rules (Proposed)

- **Zero Trust on Client State:** UI route guards improve UX only; every data boundary must be enforced by PostgreSQL **Row-Level Security (RLS)** and server-side checks in Supabase Edge Functions.
- **Document Isolation:** Client medical files and provider credential documents reside in private Supabase Storage buckets accessible only via short-lived signed URLs authorized for the owner and assigned Agency Admins.
