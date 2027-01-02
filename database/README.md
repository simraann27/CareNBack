# Care & Back database

The canonical SQL history is in [supabase/migrations](../supabase/migrations).
The first 14 files through 202612290003 match the objects found in the existing
project during the read-only audit. The project had no migration ledger.
The [baseline](baseline.json) pins those files using SHA-256 with LF endings.
It records local source history only. Do not replay the original SQL on this project.

## Validation

Run npm ci and npm test in this folder. The test creates an in-memory PostgreSQL
instance with simulated Auth and Storage tables. It exercises sign-up, roles,
credential access, corrections, approval, publication, suspension and reactivation.
It does not exercise the hosted API, actual file transfers or browser sessions.

## Hosted verification

Supabase recorded `20270101071452_client_quote_decisions`. The regular local
admin and client panels use hosted quotes and invoices. Sharing a draft
publishes it in the client portal only. Approval issues an agency-fee invoice.
The separate billing review servers below remain isolated.

Supabase recorded `20261230143856_access_and_provider_applications`,
`20261230144137_provider_storage_owner` and `20261230150347_vendor_workspace`.
The second disambiguates the Storage
owner column from the applicant variable. The initial owner was provisioned
separately. Do not repeat that operation.

Supabase also recorded the six migrations from `20261231124150_client_care_workflow`
through `20261231134905_booking_message_previews`. Booking alerts use Supabase
Realtime. Email and WhatsApp content is stored for preview only.

The [rollback test](tests/provider-rollback.sql) passed on the hosted database.
It uses temporary Auth and Storage metadata inside a subtransaction, checks
application, correction, rejection, verification, publication and role changes,
then rolls back its fixtures. It does not sign in through the browser, transfer
file bytes, create signed URLs or send messages.

## Before the next deployment

1. Take a backup. Confirm the target project, compare the current schema with the
   14-file baseline and reconcile those versions as already applied in the remote
   migration ledger. Keep the recorded versions intact. Never push the 14
   historical files to the existing project as new migrations.
2. Verify the [seven approved categories](../docs/VENDOR_WORKSPACE.md) in Services.
   They were activated on the hosted project independently of the schema migrations.
3. Validate both web apps with distinct signed-in test accounts. Verify upload,
   signed links, corrections, approval, workspace switching and listing visibility.
   Publication remains a separate action in Providers.

## Local billing review

Run `npm run review:billing` from the database folder. The two loopback servers
share one temporary PostgreSQL database. Restarting clears the review records.
The ordinary development servers do not enable this mode.

1. Sign in manually at [Admin Quotes](http://127.0.0.1:5222/quotes). Choose an
   existing case belonging to a different client account. Share a test quote
   with a positive agency fee and optional estimates.
2. Sign in with the case owner's account at [Client Payments](http://127.0.0.1:5221/portal/client/payments).
   Check the case number, version and amounts. Reject a quote and check the
   feedback in Admin Quotes. Create another quote and approve it.
3. Open [Admin Payments](http://127.0.0.1:5222/payments). Simulate a failed
   payment, then two installments. Check the balance in both panels after
   switching tabs or clicking Refresh.

Only these billing views are isolated. Other pages still connect to the
configured Supabase project. The billing middleware validates the current
session with Supabase Auth and reads account permissions and case identifiers.
It never writes hosted billing data. No demo sign-in, gateway or notification
transport is used. The local simulation is separate from real payment records.
