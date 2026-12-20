# Kid T — End-to-End Production Implementation Specification

**Status:** Implementation baseline for review; not evidence that the applications are already implemented.  
**Product scope:** Parent App, Child journey workflow, Auto Driver App, and a supporting Kid T Operations Panel.  
**Out of scope:** School management, school buses, school vans, school-admin workflows, school ERP, and a standalone child login/app in the initial release.

## 1. Product outcome

Deliver a complete, connected child-transport product—not static HTML, placeholder screens, or a visual-only demo.

A successful first release must support this **confirmed recurring parent–auto-driver journey** (**Tagline: Trust. Track. Transparency.** — no per-ride booking or per-ride driver acceptance):

### One-Time Setup
1. A parent registers, verifies their account, and adds their child profile (with a scannable **Student ID Card** code).
2. An auto driver registers on the Driver App, completes identity/licence/auto verification, and gets approved by Kid T operations.
3. The parent attaches their child to their regular Auto Driver by entering the **Driver's Mobile Number**.
4. The registered Auto Driver accepts that child onto their roster once.
5. The Auto Driver creates their daily **Route & Stops** (home pickup stops ↔ school/destination drop).
6. The parent assigns their child's **Pickup Stop & Drop Stop** from the driver's route stops.

### Daily Recurring Ride (Morning: Stops → School/Destination, & Return: School/Destination → Stops)
7. Without any booking or request, the Auto Driver simply taps **Start Ride**; all parents on that route receive an instant ride-started notification.
8. Based on the driver's live GPS location, **2 minutes before reaching a child's stop**, a **2:00 live countdown** starts for that parent.
9. At the stop, the driver **scans the child's Student ID Card** to confirm pickup; the parent receives an instant notification with **pickup time and location**.
10. During transit, Kid T shares the auto's **live map location and live driving speed (`km/h`)** with authorized parents.
11. At drop-off (school/destination in the morning, or the child's home stop on the return trip), the driver confirms drop-off and the parent receives an instant drop notification; live GPS stops automatically once the ride ends.
12. Exceptions (absent child, GPS/network failure, breakdown, or delay) are handled without falsely reporting a safe pickup/drop.

The exact pricing, matching, cancellation, child verification, recipient verification, and emergency policies are product decisions. Implement them only after the Product Owner approves them; do not silently invent business rules.

## 2. Applications and boundaries

### 2.1 Parent App — Flutter

The Parent App is a real mobile application with authenticated, persistent, API-backed screens.

Required feature areas:
- Splash, onboarding, login/register, OTP verification, session restore, logout.
- Parent profile and account settings.
- Child list, add child, edit child, child details, deactivate/archive with policy.
- Saved addresses: add, edit, select, map pin, address validation and delete confirmation.
- Ride request: choose child, pickup, drop-off, date/time, ride type if approved, instructions.
- Driver matching/request status: searching, pending, accepted, declined, expired, no driver available.
- Driver/auto details after assignment, including only approved and necessary information.
- Active trip: driver approach, arrived, pickup confirmed, in transit, drop-off arrived, handover confirmed, completed.
- Live map, last update time, GPS freshness, stale/offline state, ETA only when reliable.
- Push/in-app notifications and notification history.
- Ride history and trip details.
- Help/support, report issue, cancellation where permitted.
- Loading, empty, validation, permission-denied, offline, retry, and server-error states.

Every screen must have working navigation, validation, loading/error/empty states, and real API integration. No dead buttons or fake success states.

### 2.2 Child workflow — shared domain, not a separate initial app

The child is a passenger profile and journey participant, not an independent app account in the initial release.

Required capabilities:
- Parent creates and manages the child profile.
- Child is explicitly attached to a ride.
- Only the assigned driver sees the minimum child information required for that trip.
- Pickup verification identifies the correct child before pickup is confirmed.
- Handover verification confirms the authorized recipient at drop-off.
- Parent receives truthful, timestamped pickup and handover events.
- A child cannot be added to or moved between rides through an untrusted client-side action.
- Child records and trip data are visible only to authorized guardians and narrowly authorized operations staff.

The team must not invent a standalone child login, child tracking app, or child-facing feature set without a separate approved product decision.

### 2.3 Auto Driver App — Flutter

Required feature areas:
- Splash, onboarding, login/register, OTP verification, session restore.
- Driver profile and contact details.
- Identity and driving-licence submission, upload progress, document status, resubmission.
- Auto-rickshaw details, registration information, required document/photo uploads.
- Verification status: draft, submitted, under review, approved, rejected with reason, expired/suspended.
- Availability controls only when approved and operationally permitted.
- Ride request list and request detail, accept/decline with server validation and expiry handling.
- Upcoming/assigned trips and active trip.
- Navigation hand-off or map directions.
- Arrived-at-pickup action, child verification, pickup confirmation.
- In-trip state and location sharing during the authorized trip window.
- Arrived-at-drop-off action, authorized handover verification, trip completion.
- Trip history and earnings/fare details only if pricing/earnings are approved.
- Delay, child absent, breakdown, GPS unavailable, network lost, cancellation, support and emergency escalation flows as approved.
- Driver profile, document renewal, settings and logout.

Driver UX must minimize distraction. Critical trip actions should require the vehicle to be safely stopped or use an explicitly approved safe interaction pattern.

### 2.4 Kid T Operations Panel — responsive web

This is a Kid T internal operations panel, not a school-management panel.

Required role-based modules:
- Secure staff login, session controls, MFA if selected, role/permission enforcement.
- Operations dashboard: pending driver reviews, ride requests, active rides, exceptions, service health indicators.
- Parent account lookup and support view with masked/minimized personal data.
- Child profile lookup only for authorized support purposes, with audit logging and restricted fields.
- Driver review queue: documents, verification checklist, approve/reject/request-resubmission, reason, reviewer and timestamps.
- Auto/vehicle records and document expiry status.
- Ride operations: search/filter, ride detail, assignment state, event timeline, authorized reassignment/cancellation.
- Live active-ride monitoring for authorized operational roles; location access must be justified and audited.
- Exception and incident queue: failed pickup/handover, breakdown, location loss, disputes and escalation status.
- Notifications/communication templates and delivery status where supported.
- Audit log for sensitive reads and writes.
- Staff roles, permissions and operational settings.
- Reporting with privacy-safe aggregate metrics.
- Support case history and resolution notes.

Every privileged action must be authorized by the backend, recorded in an audit trail, and visible only to roles that need it. Hiding a button in the frontend is not authorization.

## 3. Shared backend and platform capabilities

Use the repository's recommended stack as a proposal pending project-owner approval: Flutter/Dart mobile apps; Next.js/React/TypeScript Operations Panel; NestJS/TypeScript modular backend; PostgreSQL/PostGIS; Redis for ephemeral state; WebSockets for active-trip updates; FCM for push notifications; REST/OpenAPI contracts; private encrypted document storage.

Required backend domains:
1. Identity, authentication, sessions and account recovery.
2. Roles, permissions and authorization policies.
3. Parent, guardian and child profiles/relationships.
4. Driver, licence, identity and vehicle verification.
5. Addresses and geospatial validation.
6. Ride request, matching, acceptance and assignment.
7. Journey state machine and immutable event history.
8. Pickup and authorized handover verification.
9. Location ingestion, freshness, authorized real-time fan-out and retention.
10. Notifications and delivery tracking.
11. Support, exceptions and incident records.
12. Audit logging, privacy controls and data lifecycle.
13. Operations Panel APIs and reporting.
14. Health checks, metrics, structured logs and background jobs.

Start with a modular monolith unless a documented technical reason justifies separate services. Do not create microservices merely to make the architecture look advanced.

## 4. Core journey state machine

The backend is the source of truth. Clients request transitions; the backend validates and records them.

Normal lifecycle:
- REQUESTED
- MATCHING
- DRIVER_ASSIGNED
- DRIVER_EN_ROUTE_TO_PICKUP
- ARRIVED_AT_PICKUP
- PICKUP_VERIFICATION_PENDING
- PICKUP_CONFIRMED
- IN_TRANSIT
- ARRIVED_AT_DROPOFF
- HANDOVER_VERIFICATION_PENDING
- HANDOVER_CONFIRMED
- COMPLETED

Possible exception states/events, subject to approved policy:
- DECLINED, EXPIRED, NO_DRIVER_AVAILABLE, CANCELLED
- DRIVER_DELAYED, CHILD_ABSENT, PICKUP_FAILED
- GPS_STALE, GPS_UNAVAILABLE, DEVICE_OFFLINE
- VEHICLE_BREAKDOWN, HANDOVER_DISPUTED, INCIDENT_OPENED

Rules:
- Reject illegal, out-of-order and unauthorized transitions.
- Make retryable commands idempotent.
- Preserve prior events; never silently overwrite a pickup/drop event.
- Store actor, ride, child, event type, server timestamp, client timestamp where useful, verification outcome and audit metadata.
- Do not label a ride “safe” solely because a driver tapped a completion button. The Product Owner must approve the handover evidence and recipient policy.

## 5. UX/UI production standard

The reference mockups are visual direction, not permission to ship a static mockup.

For every application:
- Establish a shared design system: colors, typography, spacing, grid, elevation, iconography, buttons, fields, cards, dialogs, bottom sheets and status indicators.
- Define responsive layouts and supported device sizes.
- Use realistic, consistent content hierarchy and clear primary/secondary actions.
- Provide complete screen states: initial, loading, success, empty, validation error, API error, offline, permission denied, stale location, disabled/restricted and retry.
- Use accessible contrast, readable type, touch targets, semantics/screen-reader labels and localization-ready strings.
- Provide coherent navigation, back behavior, deep links where required, and session-expiry handling.
- Use real map components and real API data in integrated builds; never hardcode a moving vehicle or pretend GPS is live.
- Use skeletons/progress indicators only while data is loading; show actionable empty/error states.
- Include polished app icon, splash, onboarding, typography and release assets.
- Do not use lorem ipsum, placeholder names, fake dashboards, dead links, empty routes, or buttons with no implemented behavior in release candidates.

Required design deliverables before implementation:
- Information architecture for Parent App, Driver App and Operations Panel.
- Complete user flows and navigation map.
- Screen inventory with purpose, fields, actions, validations and states.
- High-fidelity screen designs for all critical flows.
- Reusable design tokens and component specifications.
- Clickable prototype for critical end-to-end journeys.
- Responsive breakpoints for web panel and mobile layouts.
- Design review and Product Owner approval.

## 6. API, data and integration contracts

- Publish OpenAPI schemas before client integration.
- Define request/response examples, error codes, pagination, filtering, idempotency and auth requirements.
- Generate or maintain typed clients from the contract; do not duplicate incompatible DTOs across apps.
- Use database migrations with review, rollback/forward-fix strategy and staging rehearsal.
- Enforce ownership/tenant boundaries in service/domain layer and database queries.
- Use synthetic test data; never copy production child or location data into development/staging.
- Keep secrets out of source control, app bundles, logs, screenshots and issue descriptions.
- Treat mobile map keys as public client credentials: restrict by app identity/API/quotas. Keep private server credentials server-side.
- Define location update frequency, stale threshold, background permission behavior, retention and access window before production use.

## 7. Testing and quality requirements

Testing is continuous and parallel with implementation.

### Required test layers
- Unit tests for domain rules, validation, state transitions and permission policies.
- API integration tests for authentication, ride lifecycle, documents, location and notifications.
- Database migration and repository tests.
- Contract tests between backend and all clients.
- Flutter widget and integration tests for Parent and Driver Apps.
- Web component and end-to-end tests for Operations Panel.
- Device tests for background location, permission changes, battery restrictions, network loss and app resume.
- Security tests for cross-parent/child access, unassigned driver access, staff privilege escalation, upload access and replay/duplicate events.
- Regression tests for every fixed defect.
- Performance/load tests for expected concurrent active rides and location fan-out.
- Accessibility and responsive layout checks.
- Backup/restore and deployment rollback rehearsal.

### Non-negotiable acceptance tests
1. Parent A cannot access Parent B's child or ride.
2. Driver A cannot view an unassigned child's data or another driver's trip.
3. An unapproved/suspended driver cannot accept or start a ride.
4. A child cannot be picked up without the approved verification process.
5. A ride cannot be marked completed without the approved handover process.
6. Location is shared only with authorized viewers during the approved ride window.
7. Stale/offline GPS is explicitly labelled; no false live state or false ETA.
8. Duplicate or replayed pickup/drop commands do not create duplicate events.
9. Operations roles cannot exceed their assigned permissions.
10. Sensitive reads/writes and verification decisions are auditable.
11. Failed network requests do not create false success states or corrupt the ride lifecycle.
12. Each app can be built from a clean checkout using documented commands.

A release candidate is blocked by any unresolved critical/high safety, security, data-loss or child-privacy defect.

## 8. Parallel implementation tracks

All application workstreams start in parallel after the shared product/API/design contracts are baselined. Parallel does not mean independent incompatible implementations.

| Track | Primary deliverable | Depends on | Reports to |
|---|---|---|---|
| Parent App | Complete Flutter Parent App | UX system, API contracts, auth/ride APIs | Mobile Lead |
| Child workflow | Child profile and safety journey flows across clients/backend | Product rules, data model, verification policy | Product Lead + Backend Lead |
| Driver App | Complete Flutter Auto Driver App | UX system, driver/vehicle APIs, ride state machine | Mobile Lead |
| Operations Panel | Complete responsive web operations UI | Roles, admin APIs, design system | Web Lead |
| Backend | Auth, domain modules, APIs, events, integrations | Approved requirements/data model | Technical Lead |
| UI/UX | High-fidelity designs and component system for all surfaces | Product decisions | Product Lead |
| QA | Test plans, automation, device/regression/security verification | Acceptance criteria and test builds | QA Lead |
| DevOps | CI, staging, preview environments, monitoring, release automation | Build instructions and deployment decisions | Technical Lead |
| Security/Privacy | Threat model, privacy review and authorization testing | Data flows and architecture | Product Owner / Technical Lead |

## 9. Definition of Done

A feature is not done merely because a screen renders or a build succeeds.

A feature is Done only when:
- Approved requirement and acceptance criteria are linked.
- UX design and all screen states are implemented.
- Backend/API/database work is complete where required.
- Client integration uses real contracts and data.
- Unit, integration and relevant end-to-end tests pass.
- Authorization, privacy and audit behavior are verified.
- Accessibility and responsive/device behavior are checked.
- QA evidence and screenshots/video are attached to the issue.
- No placeholder, mock-only, dead-button or hardcoded production behavior remains.
- Documentation and release notes are updated.
- Reviewer and QA sign-off are recorded.

## 10. Release gates

- Gate A — Product baseline approved: scope, policies, journeys, acceptance criteria.
- Gate B — Design baseline approved: all critical flows and reusable components.
- Gate C — Foundation verified: clean builds, auth, roles, migrations, CI, staging.
- Gate D — Vertical slice verified: one complete ride from parent request through driver pickup, tracking and handover.
- Gate E — Feature complete: all agreed MVP capabilities and exception paths.
- Gate F — QA/security approved: required suites pass and critical/high findings closed.
- Gate G — Production readiness: monitoring, backups, support, incident response, privacy/legal review, app-store readiness and rollback rehearsal.

Do not skip a gate to make the dashboard look complete.

## 11. Explicit exclusions and unresolved decisions

Out of scope unless the Product Owner later approves:
- School, school-admin and school-transport management.
- School bus, school van and fleet/school route management.
- Standalone child login/app.
- Payments, subscriptions, wallet, ratings, chat/calls, SOS, recurring rides, route optimization or third-party integrations unless approved in the MVP.

Open decisions must be recorded with owner, options, impact and decision date. If an open decision blocks safe implementation, mark the dependent task Blocked; do not guess.

## 12. Build evidence expected from each application

Every implementation report must include:
- App/service name and exact branch/commit.
- Environment and build command.
- Build result and test command/result.
- Implemented screen/feature inventory.
- API endpoints and database migrations used.
- Screenshots or short recordings for critical flows.
- Known limitations and open defects.
- QA reviewer and acceptance status.

A pretty dashboard screenshot is not proof of an end-to-end application. The evidence must show real authentication, persisted data, API integration and a complete test journey.
