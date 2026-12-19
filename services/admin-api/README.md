# Admin / School Panel — Backend API

Backend service for the Kid T Admin / School Panel. It may share approved domain services and data contracts with the parent and driver applications, but must enforce authorization centrally.

## Responsibilities
- Admin/school authentication and session lifecycle.
- Organization, role, and permission enforcement.
- Operational APIs for approved child/guardian, driver, vehicle, route, journey, and assignment workflows.
- Journey status and pickup/drop event access.
- Audit logging for sensitive administrative actions.
- Integration with approved notification and real-time delivery components.

## Suggested module boundaries
- auth/
- organizations/
- users-and-roles/
- children-and-guardians/
- drivers-and-verification/
- vehicles/
- routes-and-schedules/
- journeys/
- assignments/
- notifications/
- audit/

These are logical boundaries only. Final API contracts, persistence model, and module ownership must be agreed before implementation.

## Technology
Framework, database, ORM, transport protocol, and deployment are not selected yet. Do not assume a stack from another project.

## Security requirements
- Enforce resource-level authorization on every endpoint.
- Verify school/organization scope server-side.
- Minimize child and precise-location data returned.
- Validate and audit sensitive changes.
- Never commit credentials, private keys, or production environment files.
