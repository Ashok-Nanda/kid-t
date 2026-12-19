# Technical Architecture — Proposal

No Kid T-specific framework, language, database, cloud, map provider, or notification provider has been confirmed. Select these after requirements, team capability, cost, scale, and privacy constraints are reviewed.

## Logical components
- Parent mobile app
- Driver mobile app
- Admin / School Panel frontend
- Admin / School backend API
- Shared/core backend capabilities (deployment boundary to be decided)
- Relational data store
- Real-time journey/location delivery
- Push notification service
- Monitoring and audit trail

## Repository boundaries
- `apps/parent-app/` — parent mobile client.
- `apps/driver-app/` — driver mobile client.
- `apps/admin-panel/frontend/` — admin/school web client.
- `services/admin-api/` — backend API boundary for admin/school workflows.
- `services/api/` — placeholder for shared/core API capabilities; whether this is a separate deployable service or shared module remains undecided.
- `packages/shared/` — future shared types and API contracts.

## Conceptual journey flow
1. An authorized driver starts an assigned journey.
2. The driver app obtains location permission and sends updates during the active journey.
3. The backend validates the driver, journey, and access scope.
4. The backend stores only the data needed under an approved retention policy.
5. Authorized parent/admin clients receive journey state and pickup/drop events.
6. Push notifications communicate important status changes.

## Suggested logical modules
Identity/authentication; organizations/schools; guardians and child relationships; children; drivers and verification; vehicles; routes/schedules; journey lifecycle; location updates; pickup/drop events; notifications; audit/incident records.

## Engineering constraints
- Enforce resource-level authorization on the server.
- Restrict location sharing to authorized active journeys.
- Display stale GPS and offline conditions clearly.
- Keep secrets out of source control.
- Minimize sensitive data in logs and analytics.

See [Admin Panel frontend/backend scope](admin-panel.md) for its proposed responsibilities and unresolved architecture decisions.
