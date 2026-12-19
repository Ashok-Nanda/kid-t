# Kid T — End-to-End Product Flow

**Status:** Product and system flow baseline. Confirmed concepts are separated from proposed operational steps. Exact policies and screens remain open decisions.

## 1. Actors and surfaces

- **Parent/guardian:** Parent mobile app. May view only children for whom an active, verified guardian relationship exists.
- **Driver:** Driver mobile app. May access only assigned journeys and the minimum passenger information required to perform them.
- **School/transport administrator:** Admin / School Panel. May manage only the organization and records covered by their role.
- **Kid T platform:** Backend APIs, PostgreSQL/PostGIS, Redis, real-time gateway, notification service and private file storage.

## 2. Organization and onboarding flow (proposed)

1. School/transport organization is registered and verified by an authorized platform process.
2. Organization owner/admin invites staff and assigns least-privilege roles.
3. Parent/guardian creates an account and completes the selected identity/contact verification.
4. Child record is created or imported by an authorized process.
5. Guardian relationship is established using a verified invitation/code or documented proof process.
6. Driver profile is created; required identity and eligibility documents are submitted to private storage.
7. Authorized reviewer verifies driver and records decision, reviewer, timestamps and expiry where applicable.
8. Vehicle and route records are created and approved according to organization policy.
9. Admin assigns a verified driver, vehicle and route/schedule.

**Open policy:** Decide whether a school, parent, or transport operator initiates each relationship and who can approve/revoke it.

## 3. Journey planning and assignment

1. Admin creates a planned journey/run for a service date and time.
2. System resolves the route, stops, assigned vehicle, verified driver and eligible passengers.
3. Backend validates that the driver and vehicle are active and that each child is linked to the correct organization and authorized guardian(s).
4. Admin publishes the assignment.
5. Driver app receives only the assigned journey and minimum operational passenger data.
6. Parent app shows planned journey information only where the guardian relationship and notification preferences permit it.

## 4. Active journey and live tracking

1. Driver signs in and obtains a short-lived authenticated session.
2. Driver opens the assigned journey and explicitly starts it through the approved workflow.
3. Backend validates assignment, driver status, vehicle status, journey schedule and allowed state transition.
4. Driver app requests/uses location permission and sends timestamped location samples with accuracy and device metadata minimized.
5. Backend validates token, assignment, active journey, payload, rate limits and timestamp; rejects out-of-scope updates.
6. Latest location is made available to authorized guardians and authorized operations staff through the real-time gateway/API.
7. Clients display last update time and a clear stale/offline state; do not imply a stale point is live.
8. Push notifications are sent for defined milestones such as journey started or pickup/drop recorded.
9. When journey ends or is cancelled, location sharing stops and active subscriptions are closed.

## 5. Pickup flow (proposed)

1. Driver reaches the approved pickup stop.
2. Driver confirms pickup for the correct child using a defined confirmation method.
3. Backend validates that the child is on the assigned journey and prevents duplicate/conflicting events.
4. Pickup event is timestamped and audited.
5. Parent receives the pickup update.
6. Any correction requires an authorized, audited action; never silently overwrite the original event.

## 6. Drop-off and safe-arrival flow (proposed)

1. Driver reaches the approved drop stop.
2. Driver records the drop event using the approved handover/confirmation policy.
3. Backend validates child, journey, stop, driver assignment and journey state.
4. Drop event is stored with timestamp and audit metadata.
5. Parent receives a drop/arrival update.
6. Journey completion is allowed only after required passenger events and exception rules are satisfied.
7. Any missed, disputed or incorrect drop enters an exception/escalation workflow; the system must not falsely report a child as safely handed over.

**Critical open decision:** Define what “safe arrival” means, who is permitted to confirm handover, and what evidence is required. A driver tapping “drop” alone may not be sufficient for every operating model.

## 7. Exceptions and incident handling (must be designed before pilot)

- Driver does not start or is late.
- Driver, vehicle or route assignment changes.
- Child is absent or not collected.
- Child is dropped at a different/incorrect stop.
- GPS permission is disabled, location is stale, device is offline or battery is depleted.
- Network is unavailable and events need safe retry/idempotency.
- Parent disputes a pickup/drop event.
- Driver account/device is compromised.
- Emergency/SOS process, escalation owner and response SLA.

For every exception define: who detects it, who is notified, who can act, how the event is audited, and how the parent sees the current status. Emergency/SOS is not yet a confirmed feature.

## 8. Data and event flow

`Mobile/Web Client → HTTPS API → Authentication + Authorization → Domain Validation → PostgreSQL/PostGIS`

For live updates:

`Driver GPS → HTTPS/WebSocket ingress → Assignment/Journey validation → latest-location cache (Redis, short TTL) + approved durable records → WebSocket fan-out to authorized Parent/Admin clients`

For notifications:

`Domain event → notification worker/queue → FCM → device`

Redis is not the authoritative record store. Durable journey and pickup/drop events belong in PostgreSQL. Location history collection and retention must be explicitly approved; do not retain every GPS point indefinitely.

## 9. End-to-end acceptance gates

- Guardian cannot access an unlinked child.
- Driver cannot access an unassigned journey or unrelated child.
- Admin cannot access another organization's data without explicit platform-level authority.
- Location is unavailable outside an authorized active journey.
- Ended/cancelled journeys stop live location delivery.
- Stale/offline location is visibly labelled.
- Pickup/drop events are idempotent, timestamped and auditable.
- Sensitive data is encrypted and access is logged.
- Notifications do not reveal unnecessary child/location details on lock screens.
- Recovery, incident, retention and deletion procedures are tested before production pilot.

## 10. Confirmed versus pending

**Confirmed concept:** Parent App, Driver App, Admin / School Panel; live tracking; driver identity verification; pickup/drop updates; parent visibility into arrival.

**Pending:** onboarding authority, consent/guardian verification, journey state machine, pickup/drop proof, safe-arrival definition, exception handling, SOS, route optimization, attendance, payment, exact notification policy, retention, and launch operating model.
