# Kid T Technology Stack

**Status:** Recommended baseline for planning and initial scaffolding. The project owner has not yet explicitly approved these choices. Do not treat this document as proof that applications are implemented.

| Layer | Recommended technology | Purpose |
|---|---|---|
| Parent mobile app | Flutter + Dart | Android/iOS parent experience |
| Driver mobile app | Flutter + Dart | Driver journey, GPS and pickup/drop workflows |
| Admin / School frontend | Next.js + React + TypeScript | Responsive web operations panel |
| UI styling | Tailwind CSS | Admin panel styling |
| Backend APIs | NestJS + TypeScript | Modular APIs and authorization |
| Primary database | PostgreSQL | Transactional application data |
| Geospatial database features | PostGIS | Geographic queries and service areas |
| Cache / ephemeral state | Redis | Short-lived state, rate limits, queues coordination; not source of truth |
| Real-time updates | NestJS WebSocket gateway (Socket.IO or native WebSocket, choose during implementation) | Active journey status and location delivery |
| Push notifications | Firebase Cloud Messaging (FCM) | Mobile push delivery |
| Maps / navigation | Google Maps Platform (provider recommendation; validate cost and terms) | Map display and route visualization |
| API contract | REST + OpenAPI | Typed client/server integration |
| File/object storage | Private object storage with server-side encryption | Driver verification documents and approved uploads |
| Local development | Docker Compose | Repeatable local dependencies |
| CI | GitHub Actions | Lint, type-check, tests, security checks |
| Observability | Structured logs + error monitoring + metrics/traces (provider TBD) | Reliability and incident diagnosis |

## Suggested repository implementation boundaries

- `apps/parent-app/`: Flutter application.
- `apps/driver-app/`: Flutter application.
- `apps/admin-panel/frontend/`: Next.js web application.
- `services/api/`: NestJS core API for shared identity, guardian/child relationships and journey domain.
- `services/admin-api/`: initially a separately organized Admin API boundary. Prefer a modular NestJS application or module sharing core domain packages; do not duplicate business rules. Decide whether it is a separate deployment after load/security requirements are known.
- `packages/shared/`: OpenAPI-generated clients, shared TypeScript contracts and validation where appropriate. Dart models are generated/maintained for Flutter clients from the API contract rather than sharing TypeScript source.

## Architecture recommendation

Start with a **modular monolith** in NestJS and a single PostgreSQL database with strict module boundaries. Keep real-time delivery and background jobs logically separated, but avoid premature microservices. Split deployable services only when scale, team ownership, or security isolation justifies it.

## Environment and deployment

Use separate development, staging, and production environments. Provider, region, backup policy, secrets manager/KMS, and deployment topology are not yet selected. Production child/location data must not be copied into development.

## Approval checklist

- [ ] Approve Flutter for both mobile apps.
- [ ] Approve Next.js/React/TypeScript/Tailwind for Admin.
- [ ] Approve NestJS/TypeScript for backend.
- [ ] Approve PostgreSQL/PostGIS and Redis.
- [ ] Approve WebSocket approach and FCM.
- [ ] Select map provider after pricing/terms review.
- [ ] Select hosting, region, object storage, KMS/secrets manager and monitoring.
- [ ] Confirm modular-monolith deployment boundary.
