# Admin / School Panel — Frontend

Web frontend for authorized school and transport operations staff.

## Responsibilities
- Authentication and role-aware navigation.
- Operational dashboard and journey monitoring.
- Manage authorized child/guardian, driver, vehicle, route, and assignment records as product scope is approved.
- Display pickup/drop status and operational exceptions.
- Consume the Admin API through documented contracts.

## Suggested feature areas
- auth/
- dashboard/
- organizations/
- children-guardians/
- drivers/
- vehicles/
- routes/
- journeys/
- assignments/
- notifications/
- audit/
- settings/

These are proposed feature boundaries, not approved screens or permissions.

## Technology
Framework, routing, UI library, state management, and build tooling are intentionally undecided. Record approved choices in the architecture documentation before scaffolding application code.

## Rules
- Never rely on frontend-only authorization; the API must enforce every permission.
- Do not expose child/location data beyond the signed-in user's authorized scope.
- Make stale or unavailable location data explicit.
- Keep secrets out of browser bundles and source control.
