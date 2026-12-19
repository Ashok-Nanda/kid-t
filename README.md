# Kid T — Kids Transport & Tracking

**Working tagline:** Trust. Tracking. Transport.

Kid T is a child-transport visibility and safety platform. This repository currently contains the discovery baseline, proposed architecture, project checklist and documentation. Application implementation has not started.

## Product surfaces
- **Parent App:** authorized guardian journey visibility and pickup/drop communication.
- **Driver App:** assigned journeys, location sharing during active journeys, pickup/drop workflows.
- **Admin / School Panel:** web operations frontend and backend API for authorized school/transport staff.

## Core product goals
- Live location tracking during an authorized active journey.
- Driver identity verification.
- Pickup and drop updates.
- Parent visibility into arrival status.

## Recommended technology baseline
- Parent and Driver mobile apps: Flutter + Dart.
- Admin web frontend: Next.js + React + TypeScript + Tailwind CSS.
- Backend: NestJS + TypeScript.
- Database: PostgreSQL + PostGIS.
- Cache / ephemeral state: Redis.
- Real-time: WebSocket gateway.
- Push: Firebase Cloud Messaging.
- API: REST + OpenAPI.
- Local development: Docker Compose.
- CI: GitHub Actions.

These are recommended planning choices, not yet owner-approved or implemented. See [Technology Stack](docs/engineering/technology-stack.md).

## Start here
1. [End-to-end product flow](docs/product/end-to-end-flow.md)
2. [Project checklist](docs/planning/project-checklist.md)
3. [Technology stack](docs/engineering/technology-stack.md)
4. [Product requirements](docs/product/requirements.md)
5. [Architecture](docs/engineering/architecture.md)
6. [Security and privacy](docs/engineering/security-and-privacy.md)
7. [Open decisions](docs/planning/open-questions.md)

## Repository map
- `docs/product/` — product overview, requirements, journeys and end-to-end flow.
- `docs/design/` — UX structure and brand direction.
- `docs/engineering/` — stack, architecture, data model, API, security and Admin Panel design.
- `docs/planning/` — roadmap, checklist and open decisions.
- `apps/parent-app/` — future Flutter parent app.
- `apps/driver-app/` — future Flutter driver app.
- `apps/admin-panel/frontend/` — future Next.js Admin / School frontend.
- `services/api/` — shared/core NestJS API boundary, to be finalized.
- `services/admin-api/` — Admin API boundary, proposed NestJS.
- `packages/shared/` — future shared API contracts and utilities.
- `platform/admin-school/` — Admin / School platform entry point.
- `infrastructure/` — deployment and operations.
- `assets/brand/` — approved brand assets.

**Current phase:** Product discovery and technical planning.  
**Implementation status:** Not started.  
**Important:** SHA-256 is a hash function, not encryption. See the security document for the recommended password hashing and sensitive-data encryption approach.
