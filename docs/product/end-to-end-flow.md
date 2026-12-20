# Kid T — End-to-End Product Flow

**Scope:** Parent App, Child passenger workflow, Auto Driver App and internal Kid T Operations Panel.  
**Out of scope:** School management, school buses, school vans, school-admin workflows and school ERP.

## 1. Actors and surfaces

- **Parent/guardian:** Registers, manages child profiles and addresses, requests rides, monitors active rides and receives pickup/handover updates.
- **Child:** Passenger profile attached to a ride; no separate initial app/login.
- **Auto driver:** Registers, submits identity/licence/auto details for review, accepts rides and performs pickup, trip and handover actions.
- **Kid T operations staff:** Uses an internal role-based panel to verify drivers, support rides and handle exceptions.
- **Platform:** Backend APIs, PostgreSQL/PostGIS, Redis for ephemeral state, real-time gateway, notification worker and private document storage.

## 2. Parent onboarding

1. Parent registers/logs in using the approved contact verification process.
2. Parent completes profile details.
3. Parent creates one or more child profiles.
4. Backend establishes the guardian-child relationship and enforces ownership.
5. Parent adds and validates pickup/drop-off addresses.
6. Parent reviews privacy, notification and location-sharing explanations.
7. Parent reaches the authenticated home screen.

## 3. Driver onboarding and review

1. Driver registers and verifies their contact information.
2. Driver submits profile, identity, driving licence and auto-rickshaw details/documents.
3. Files are uploaded to private storage using short-lived authorized upload/download access.
4. Operations reviewer inspects the submission and records approve, reject or request-resubmission with reason and audit metadata.
5. Only an approved, eligible driver can become available for rides.
6. Expired, rejected or suspended status blocks accepting/starting rides as defined by policy.

## 4. Ride request and assignment

1. Parent selects an authorized child and pickup/drop-off addresses.
2. Parent chooses the approved date/time and ride options.
3. Backend validates guardian authority, address eligibility and request data.
4. Backend creates a ride request and records its state.
5. Matching selects eligible drivers according to the approved policy; do not invent matching/pricing rules.
6. Driver receives a request with minimum necessary information.
7. Driver accepts or declines; backend resolves race conditions so only a valid assignment is made.
8. Parent sees searching, pending, accepted, declined, expired or no-driver status truthfully.

## 5. Pickup

1. Driver navigates to the pickup location.
2. Driver records arrival only when permitted by the ride state and location policy.
3. Driver performs the approved child verification process.
4. Backend verifies the driver assignment, child membership, ride state and verification evidence.
5. Backend records a timestamped, idempotent pickup event.
6. Parent receives pickup confirmation only after server acceptance.
7. Any failed or disputed pickup enters an exception workflow; never show a false pickup success.

## 6. Active trip and location

1. Driver starts the trip after valid pickup confirmation.
2. Driver app requests/uses location permission and sends timestamped location samples during the authorized window.
3. Backend validates identity, assignment, active ride, timestamp, accuracy, payload and rate limits.
4. Authorized parent and narrowly authorized operations users receive updates through API/WebSocket.
5. Clients show last update time and distinguish live, delayed, stale and unavailable location.
6. ETA is shown only when data is sufficiently fresh and route calculation is reliable.
7. Location sharing stops when the ride ends or is cancelled; retention follows the approved policy.

## 7. Drop-off and handover

1. Driver reaches the approved destination and records arrival.
2. Driver follows the approved recipient/handover verification process.
3. Backend validates assignment, ride state and verification evidence.
4. Backend records a timestamped handover event and audit metadata.
5. Parent receives the handover update only after server acceptance.
6. Ride becomes completed only when required events and exception rules are satisfied.
7. Disputed, failed or unauthorized handover triggers escalation; never claim safe handover without required evidence.

## 8. Exceptions

Design and test the complete detection, notification, action, audit and resolution path for:
- No driver accepts / request expires.
- Driver late, unavailable, reassigned or suspended.
- Child absent or incorrect child selected.
- Parent/authorized recipient unavailable.
- GPS permission denied, stale location, offline device or network interruption.
- Auto breakdown, route interruption or trip cancellation.
- Pickup/handover disputed or verification fails.
- Driver account/device compromise or suspected unauthorized access.
- Emergency process, only after its policy and responsible responder are approved.

## 9. Data and event flow

Standard API flow:

`Mobile/Web Client → HTTPS API → Authentication → Authorization → Domain Validation → PostgreSQL/PostGIS`

Location flow:

`Driver GPS → Authenticated location ingress → Ride/driver validation → Short-lived location cache + approved durable records → Authorized Parent/Operations clients`

Notification flow:

`Domain event → Notification worker → FCM → Device`

PostgreSQL is the durable source of truth for rides and verification events. Redis is not the authoritative record store. Do not retain every GPS sample indefinitely without an approved retention purpose and policy.

## 10. Non-negotiable acceptance checks

- A parent cannot access another parent's child or ride.
- A driver cannot access an unassigned child or ride.
- Operations staff cannot exceed role permissions.
- Unapproved drivers cannot accept/start a ride.
- Pickup and handover cannot be completed without the approved verification policy.
- Location is shared only with authorized viewers during the approved ride window.
- Stale/offline GPS is visibly labelled.
- Duplicate/out-of-order events cannot corrupt the ride state.
- Sensitive reads/writes and verification decisions are auditable.
- Failed network calls never create false success states.
- A complete staging ride can be demonstrated from parent request through driver acceptance, pickup, tracking and handover.

## 11. Pending product decisions

Ride matching, pricing, scheduled/recurring ride options, multiple children per ride, guardian invitation/authorization, pickup verification, recipient handover proof, cancellation/waiting rules, emergency escalation, location update frequency and retention, support contact model and launch geography. Record each decision with owner and impact before implementing dependent behavior.
