# Kid T — Kids Transport & Tracking

**Working tagline:** Trust. Tracking. Transport.

Kid T is an early-stage concept for safer, more transparent child and school transportation. This repository is documentation-first; application frameworks and infrastructure choices remain subject to discovery and approval.

## Product surfaces
- **Parent App** — journey visibility and pickup/drop communication for authorized guardians.
- **Driver App** — driver-facing journey and pickup/drop workflows.
- **Admin / School Panel** — web-based operational tools for authorized school and transport staff, with a dedicated frontend and backend boundary.

## Initial goals discussed
- Live location tracking during an active journey.
- Driver identity verification.
- Pickup and drop updates.
- Parent visibility into a child's arrival status.

These are initial discussion outcomes, not a complete or approved specification. Proposed ideas and unresolved decisions are labelled in the documentation.

## Repository structure
- `docs/product/` — overview, requirements, user journeys.
- `docs/design/` — UX and brand direction.
- `docs/engineering/` — architecture, data model, API, security, Admin Panel design.
- `docs/planning/` — roadmap and open decisions.
- `apps/parent-app/` — future parent mobile app.
- `apps/driver-app/` — future driver mobile app.
- `apps/admin-panel/frontend/` — Admin / School Panel web frontend.
- `services/api/` — shared/core API placeholder; service boundary to be decided.
- `services/admin-api/` — Admin / School Panel backend API.
- `platform/admin-school/` — Admin / School platform overview and entry point.
- `packages/shared/` — future shared contracts and utilities.
- `infrastructure/` — future deployment and operations.
- `assets/brand/` — approved brand assets.

## Start here
1. [Project overview](docs/product/project-overview.md)
2. [Requirements baseline](docs/product/requirements.md)
3. [User journeys](docs/product/user-journeys.md)
4. [Architecture proposal](docs/engineering/architecture.md)
5. [Admin Panel frontend/backend scope](docs/engineering/admin-panel.md)
6. [Open questions](docs/planning/open-questions.md)

**Current phase:** Discovery and documentation.  
**Implementation status:** Application scaffolding not started.  
**Technology stack:** To be selected after discovery.
