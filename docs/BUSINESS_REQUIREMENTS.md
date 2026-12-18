# Business Requirements

> **Legend:** Sections marked **[Confirmed]** reflect approved business rules. Sections marked **[Suggested / TBD]** require product confirmation before implementation.

## 1. Account Types **[Confirmed]**

1. **Client / Patient**
2. **Agency Admin**
3. **Service Provider / Vendor**

## 2. Vendor Categories **[Confirmed]**

Providers must select one (or more, TBD) of the following categories during registration:

- Doctors
- Hospitals
- Pharmacies
- Hotels
- Diagnostic laboratories
- Travel and transport providers
- Other service providers

## 3. Core Business Workflow **[Confirmed]**

1. **Client Registration:** Client creates an account.
2. **Service Selection:** Client selects individual services or a curated concierge package.
3. **Requirement Submission:** Client submits medical/travel preferences and supporting requirements.
4. **Inquiry Triage:** Agency receives and reviews the inquiry.
5. **Concierge Assignment:** Agency assigns a dedicated concierge to the case.
6. **Initial Outreach:** Agency contacts the client to clarify needs and expectations.
7. **Medical Coordination:** Agency coordinates with verified doctors and hospitals.
8. **Plan & Quote Delivery:** Agency prepares a personalized care/travel plan and an itemized quote.
9. **Approval & Payment:** Client approves the plan/quote and pays the authorized agency fees.
10. **Logistics Execution:** Agency coordinates appointments, travel, accommodation, and other selected services.
11. **Journey Tracking:** Client tracks real-time/milestone journey updates through the portal.
12. **Return & Follow-up:** Agency manages departure logistics, return to the US, and post-care follow-up.

## 4. Provider Onboarding & Approval **[Confirmed]**

1. Provider registers and selects a vendor category.
2. Provider submits profile details and required credentials/documents.
3. Submission enters a pending review queue.
4. **Gate:** Provider cannot appear on public listings or receive bookings until an **Agency Admin** reviews and approves the profile.

## 5. Non-Functional Requirements

- **Responsiveness [Confirmed]:** Web UI must work seamlessly across desktop, tablet, and mobile browsers.
- **Compliance & Privacy [Suggested / TBD]:** Because US patients share medical requirements, define HIPAA-alignment boundaries, consent forms, and encryption/retention rules for uploaded medical records before storing PHI.
- **Multi-Currency & Timezone [Suggested / TBD]:** Quotes may need USD display for US clients alongside INR vendor cost tracking, and clear IST/US timezone indicators for scheduled calls and appointments.
