# Technical Architecture — Recommended Baseline

See [Technology Stack](technology-stack.md) for the layer-by-layer technology recommendation. These choices are a planning baseline, not yet owner-approved or implemented.

## Logical components
- Flutter Parent App
- Flutter Driver App
- Next.js Admin / School frontend
- NestJS backend API modules
- PostgreSQL + PostGIS primary database
- Redis for ephemeral/cache/coordination use
- WebSocket gateway for active journey updates
- FCM notification delivery
- Private encrypted object storage for verification documents

## Deployment approach
Start with a modular monolith in NestJS and strict domain/module boundaries. Keep the Admin API boundary organized separately in the repository, but share core domain logic rather than duplicating it. Decide whether Admin API is a separately deployed process only after scale, team ownership and security isolation needs are known.

## Main domain modules
Identity and sessions; organizations/schools; users and roles; guardians and child relationships; children; drivers and verification; vehicles; routes and schedules; journeys and assignments; location ingestion and delivery; pickup/drop events; notifications; audit and incident records.

## End-to-end journey flow
1. Admin configures organization, approved drivers/vehicles/routes and assigns a journey.
2. Driver receives only assigned journey details.
3. Driver starts the journey; backend validates assignment and state transition.
4. Driver app sends timestamped location updates.
5. Backend validates each update and makes current location available only to authorized guardians and operations staff.
6. Pickup/drop events are validated, stored durably and audited.
7. Parent receives journey milestones; stale/offline status is shown honestly.
8. Journey completion stops live location sharing.

Detailed sequence and exception flows are in [End-to-End Product Flow](../product/end-to-end-flow.md).

## Data and trust boundaries
- All clients communicate with APIs over HTTPS.
- API authentication is not a substitute for resource-level authorization.
- Organization and guardian/child scope must be checked server-side.
- PostgreSQL is the durable source of truth; Redis is not.
- Store sensitive files in private object storage, never public buckets.
- Encrypt sensitive data at rest and manage keys outside the database and source repository.

## Engineering constraints
- Restrict precise location to authorized active journeys.
- Display stale GPS and offline conditions clearly.
- Minimize location history and apply approved retention.
- Keep secrets out of source control.
- Add audit events for sensitive reads and administrative writes.
