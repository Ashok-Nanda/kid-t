# Kid T — Product Requirements Baseline

**Status:** Working requirements baseline. Business policies marked pending must be approved before implementation.  
**Scope:** Parent App, Child passenger workflow, Auto Driver App and internal Kid T Operations Panel.

## Actors

| Actor | Purpose | Access boundary |
|---|---|---|
| Parent / guardian | Manage own profile, authorized child profiles, addresses and rides | Only children and rides for which an active guardian relationship exists |
| Child | Passenger on a ride; no separate initial app/login | Minimum necessary trip data; no independent account in MVP |
| Auto driver | Submit verification, accept eligible rides and operate trips | Only assigned/accepted rides and minimum passenger information |
| Kid T operations staff | Verify drivers, support rides and handle exceptions | Role-based access; sensitive reads/writes audited |

## Functional requirements

### Parent App
- **PR-01 Authentication:** Register/login with approved phone verification, session restore, logout and account recovery.
- **PR-02 Parent profile:** View/update allowed account details and privacy settings.
- **PR-03 Child profiles:** Add, view and update child profiles; enforce guardian ownership and approved data minimization.
- **PR-04 Addresses:** Save, edit, select and remove pickup/drop-off addresses with validated location data.
- **PR-05 Ride request:** Select child, pickup, drop-off and approved date/time/options; review before submission.
- **PR-06 Driver assignment:** Show truthful searching, pending, accepted, declined, expired and no-driver states.
- **PR-07 Trip tracking:** Show driver/auto details, trip state, authorized location, last update time and reliable ETA only.
- **PR-08 Notifications/history:** Show ride events, notification history and completed trip details.
- **PR-09 Support/exceptions:** Provide approved cancellation, report and support flows.

### Child passenger workflow
- **CH-01 Ride membership:** A child must be explicitly attached to a valid ride by an authorized server-side operation.
- **CH-02 Pickup verification:** The correct child must be verified using the approved policy before pickup is confirmed.
- **CH-03 Handover verification:** Drop-off completion must follow the approved authorized-recipient policy.
- **CH-04 Data minimization:** Child data is visible only to authorized guardians, assigned driver and specifically authorized operations roles.
- **CH-05 Event integrity:** Pickup/handover events are timestamped, auditable, idempotent and cannot be silently overwritten.

### Auto Driver App
- **DR-01 Onboarding:** Driver registers and verifies contact information.
- **DR-02 Driver/vehicle verification:** Submit identity, driving licence, auto-rickshaw details and required documents; show review status and reasons.
- **DR-03 Eligibility:** Unapproved, expired or suspended drivers cannot accept/start rides.
- **DR-04 Ride handling:** View eligible requests, accept/decline within policy and view assigned rides.
- **DR-05 Journey operations:** Navigate, report arrival, verify pickup, share authorized trip location and complete handover.
- **DR-06 Exceptions:** Report delay, absent child, GPS/network issue, breakdown, cancellation or safety concern through approved workflows.
- **DR-07 History/settings:** View permitted trip history, profile and document renewal state.

### Operations Panel
- **OP-01 Staff access:** Secure login and backend-enforced role permissions.
- **OP-02 Driver review:** Review submitted documents and approve/reject/request resubmission with reason and audit metadata.
- **OP-03 Ride operations:** Search and view rides, assignments, event timeline and authorized reassignment/cancellation.
- **OP-04 Exceptions/support:** Triage incidents and record resolution.
- **OP-05 Monitoring:** Authorized active-ride monitoring with reasoned, audited location access.
- **OP-06 Audit/reporting:** Audit sensitive access and provide privacy-safe operational reporting.

## Non-functional requirements

- Security: least-privilege authorization, secure sessions, encrypted transport/storage, protected uploads and secret management.
- Privacy: guardian authorization, data minimization, location access windows, retention/deletion policy and audit.
- Reliability: explicit offline, stale GPS, retry and service-error states.
- Integrity: server-authoritative ride state transitions and idempotent event handling.
- Accessibility: readable status, accessible controls and screen-reader semantics.
- Performance: measurable API, location freshness and concurrent active-ride targets to be approved.
- Maintainability: reproducible builds, documented APIs, automated tests and backward-compatible migrations.

## Not confirmed — do not assume

Pricing model, driver matching algorithm, recurring rides, multi-child ride rules, cancellation/waiting charges, emergency/SOS policy, calls/chat, ratings, payments, route optimization, and location retention duration. Each requires a recorded Product Owner decision.

## Release gate

Do not process real children's identity or live location in production until guardian authorization, driver verification, pickup/handover policy, access controls, retention/deletion, incident response and applicable legal/privacy review are approved and tested.
