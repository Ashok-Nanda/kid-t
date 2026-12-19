# Product Requirements — Initial Baseline

**Status:** Draft. This captures only the requirements recoverable from prior discussion. Proposed details require confirmation.

## Actors
| Actor | Initial purpose | Still to define |
|---|---|---|
| Parent / guardian | View an authorized child's journey | Onboarding, guardian linking, multiple guardians |
| Driver | Operate an assigned journey | Verification, vehicle checks, assignment rules |
| School / transport admin | Oversee transport operations | Roles, permissions, operating model |
| Child | Passenger whose journey is tracked | Minimum profile data and privacy controls |

## Functional requirements
### FR-01 — Live journey location
Show location for an active journey to authorized parents/guardians and operational users.
Acceptance details pending: update interval, stale threshold, map provider, offline behavior, access start/end rules.

### FR-02 — Driver identity verification
Support a verification process for drivers.
Acceptance details pending: evidence, reviewer, approval lifecycle, expiry, reverification, failed-check handling.

### FR-03 — Pickup updates
Communicate when a child is picked up.
Acceptance details pending: who confirms, guardian acknowledgement, correction and exception flows.

### FR-04 — Drop updates
Communicate when a child is dropped off.
Acceptance details pending: authorized recipient, handover evidence, incorrect/missed drop handling.

### FR-05 — Arrival status
Help parents understand when a child has arrived.
The exact meaning and evidence for “arrived safely” must be defined before implementation.

### FR-06 — Admin / school operations
An Admin / School Platform is part of the concept. Candidate capabilities such as managing users, drivers, vehicles, routes, and assignments are proposals, not approved scope.

## Non-functional requirements to validate
- Security: authentication, least-privilege authorization, secure secrets.
- Privacy: data minimization, consent/guardian authority, retention and deletion.
- Reliability: clear offline and stale-location states.
- Auditability: record sensitive access and administrative changes.
- Accessibility: clear, readable status and alerts.
- Performance: measurable targets based on expected scale.

## Not confirmed / do not assume
Payments, attendance, SOS, geofencing, route optimization, chat/calling, school ERP integrations, and billing have not been confirmed.

## Release gate
Do not process children's live location in production until guardian authorization, access controls, retention, incident response, and applicable legal/privacy requirements have been reviewed.
