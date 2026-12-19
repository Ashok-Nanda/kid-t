# Admin / School Panel — Frontend and Backend

## Repository locations
- Frontend: `apps/admin-panel/frontend/`
- Backend: `services/admin-api/`

The Admin / School Panel is a separate web product surface. Its backend is a separately deployable logical service boundary for now; whether it becomes a standalone service or a module in a shared API is an architecture decision still to be made.

## Frontend scope (proposed)
Admin sign-in; role-aware dashboard; operational journey monitoring; child/guardian records; driver verification status; vehicle and route records; journey assignments; pickup/drop exceptions; audit history; settings.

## Backend scope (proposed)
Authentication and sessions; organizations; roles and permissions; child/guardian authorization; driver and vehicle records; route/schedule and assignment operations; journey status; pickup/drop events; notifications; audit events.

## Cross-cutting requirements
- The backend is the authority for authentication, organization scope, and permissions.
- The frontend must not receive data outside the current user's authorized scope.
- Sensitive child and location access must be auditable.
- Location visibility must follow active-journey and retention policies.
- API contracts should be versioned and documented before client implementation.

## Decisions still open
Technology stack, shared-versus-separate API deployment, admin roles, school onboarding, exact screens, reporting, and integrations.
