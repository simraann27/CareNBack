# Vendor workspace

Every account starts as a client. In Admin > Clients, open the active client and
choose **Grant vendor access**. The client retains both roles. Sign in on the separate vendor site at `http://127.0.0.1:5213/sign-in`. The client dashboard contains no vendor controls. Application approval opens the vendor workspace automatically on focus or within 15 seconds in a visible tab. Document verification alone does not grant operational access. Only invited clients
can upload registration credentials. The provider type dropdown uses active
service categories. Doctor, hospital, pharmacy, hotel, diagnostic-lab, travel-agency,
travel-transport and other use dedicated fields. New categories use the general form.
The setup screen stays available during review and corrections. Only approved
vendors can access operational data.

## Review and access

1. Open Provider Applications in the admin app. Check the private details and
   open the newest credential. Request corrections or verify the credential.
2. Approve the application. The applicant can refresh their access from the
   application page. Their client workspace remains available.
3. In Providers, review the public listing separately before publishing it.
   Vendors edit private details and proposed rates. Agency staff control
   published details, client quotes and booking confirmations.

## Daily workflows

| Vendor page under /portal/provider | Agency view |
| --- | --- |
| Overview | Counts open assignments, response requests, services, pending credentials and open threads. |
| Business profile | Providers and Provider Applications show the submitted professional details. |
| Services | Providers shows private vendor rates, currency and availability. Archiving preserves service history. |
| Credentials | Providers shows new documents. Open the file before changing its verification status. |
| Bookings | Bookings & Itinerary shows the response and proposed changes. A revised assignment clears the earlier response. |
| Messages | Support Inbox separates vendor-visible replies from staff notes. Agency staff can initiate a conversation in Providers. |
| Notifications | Booking updates, credential decisions, listing changes and agency replies appear in the portal. |

Use venue-local times and an IANA time zone. The vendor receives the booking
type, reference, schedule, address and status. Keep patient information out of
addresses, message subjects and responses. Vendors cannot see case notes or
patient files through the workspace. In-app notifications refresh on navigation
or manual refresh. They do not send external email, SMS or push messages.

## Validation

- In database, run `npm ci` then `npm test` for migration replay and access checks.
- In admin, run `node --experimental-strip-types --test tests/core.test.ts` with Node 22.17 or later.
- Install the frontend and admin dependencies. In tests/e2e, run `npm ci` and
  `npm test`. The suite launches local Vite instances and headless Chrome with
  simulated sessions and mocked API responses. Set PW_CHANNEL for another installed channel.
- Before release, use separate signed-in staging accounts to check real file
  transfer, signed URL expiry, agency review, the workspace switch and booking replies.
  Database rollback tests use file metadata only.

## Provider workspaces

The shared navigation uses the approved profile's active service categories. The
four specialised dashboards open automatically after approval. Each page is
also reachable under /portal/provider/work/{category-slug}. Overview and
Bookings remain available in the same panel. Doctors and labs can open the
appointment tool, transport vendors have transfers, and other providers have
service requests.

- Hotels manage one current record per room. Check-in and check-out describe
  the current stay. The room register does not hold a future reservation calendar.
- Hospitals schedule visits by resource code. Concurrent visits using the same
  resource are rejected. Only use non-identifying references.
- Pharmacies track order counts, pickup or delivery, dispatch and fulfilment.
  Do not enter prescriptions or patient details.
- Travel agencies enter routes, passenger counts, dates and amounts.

Time fields use India Standard Time and prices use INR. Dashboard counts exclude
archived entries. Edit a record in the Archived filter to restore it. Operations
are private to a vendor and separate from agency bookings. Agency staff confirm
the shared itinerary through Bookings.

## Local review

Start with node database/tests/review.mjs. The in-memory demo uses client,
admin, doctor and setup accounts on ports 5181 to 5184, followed by hotel,
hospital, pharmacy and travel agency on 5185 to 5188. Use /portal/provider
on each vendor port. Demo credential uploads store metadata only. Restarting
the process clears all demo records.

For browser tests, run a separate instance with REVIEW_OFFSET=10 in the
environment, then use the same environment for node tests/e2e/vendor-access.mjs
and node tests/e2e/operations.mjs. The access test needs a fresh client account.

## Shared booking tracking

Open Admin > Bookings > Add Arrangement and use DEMO-001 for local review.
Choose a type before selecting a matching provider. Use Hotel / stay, Hospital
visit, Pharmacy or Travel agency booking to reach the corresponding dashboard.
The vendor can accept, decline or request a change directly from Agency
assignments. Staff confirm with a reference after acceptance. The vendor can
then share the next milestone and staff can mark the booking complete.
Completed and cancelled assignments move to the common Bookings page.

The client sees the current status and up to 30 timestamped updates in My
Journey and My Bookings. Only predefined labels are shared. The same short
booking ID appears in all panels. The database sends a booking alert to the client, assigned vendor and
active administrators. Alerts contain a predefined status, service type and
short reference. They exclude notes and personal details. A reassigned
vendor receives an assignment removal notice. Read state belongs to each
recipient and portal separately.

The local demo uses PostgreSQL NOTIFY and a same-origin server-sent event
stream to refresh the signed-in account after commits. The normal Supabase
client subscribes to changes on booking_alerts. A reconnect reconciles missed
events. If the stream is unavailable, visible pages retry every 30 seconds.
A changed booking opens a warning in the admin editor to prevent lost edits.

For local end-to-end testing, run tests/e2e/review.mjs
with REVIEW_OFFSET=10 followed by tests/e2e/booking-tracking.mjs.

To exercise simultaneous delivery, start a fresh demo with REVIEW_CASE=1
and REVIEW_OFFSET=10. Run node tests/e2e/booking-live.mjs and then
node tests/e2e/booking-reconnect.mjs. These tests use local Chrome and
synthetic data. No external delivery service is involved.

## Email and WhatsApp previews

Each new booking alert stores one pair of message previews in the same
transaction. These are review records only. No email addresses, phone numbers,
booking titles, notes, service categories, locations or confirmation codes
are included. Opening a preview does not mark the alert read. Reassignment
gives the former vendor an assignment removal message.

In the local review app, open Admin > Bookings > Message previews and choose
a recipient role and update. Use Email and WhatsApp to compare formats.
Clients can expand an alert from Booking alerts. Vendors can expand a booking
update under Notifications. Clients and vendors only see their own previews.
There is no send button, delivery queue, third-party integration or retry job.
The demo database is in memory and resets with the review server.

On a fresh review instance with REVIEW_OFFSET=10 and REVIEW_CASE=1, run
node tests/e2e/booking-live.mjs followed immediately by
node tests/e2e/booking-messages.mjs. The latter expects the seven updates
created by the live test. Run the reconnect test afterwards.
