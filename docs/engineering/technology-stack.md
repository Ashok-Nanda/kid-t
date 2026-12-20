# Kid T — Recommended Technology Stack

**Status:** Recommended baseline; choices require explicit project-owner approval. This document describes target architecture, not proof of completed implementation.

## Applications

| Surface | Technology | Responsibility |
|---|---|---|
| Parent App | Flutter + Dart | Parent registration, child profiles, addresses, ride request, tracking, notifications and history |
| Auto Driver App | Flutter + Dart | Driver onboarding, verification, ride handling, pickup, trip and handover |
| Operations Panel | Next.js + React + TypeScript | Internal driver verification, ride operations, support, exceptions and audit |
| Child workflow | Shared backend/domain and Parent/Driver UI | Child passenger profile and ride verification; no standalone child app initially |

## Backend and infrastructure

| Layer | Recommended technology | Purpose |
|---|---|---|
| Backend | NestJS + TypeScript | Modular APIs, domain validation and authorization |
| Database | PostgreSQL | Transactional source of truth |
| Geospatial | PostGIS | Address and geographic queries |
| Cache | Redis | Short-lived location state, rate limits and coordination; not durable source of truth |
| Real-time | NestJS WebSocket gateway | Authorized active-ride updates |
| Push notifications | Firebase Cloud Messaging | Mobile notifications |
| Maps | Google Maps Platform or approved alternative | Map display and routing; evaluate pricing and terms |
| API contract | REST + OpenAPI | Shared client/server contract |
| File storage | Private encrypted object storage | Driver identity/licence/vehicle documents |
| Local development | Docker Compose | Reproducible dependencies |
| CI/CD | GitHub Actions | Lint, analysis, tests, build and deployment automation |
| Observability | Structured logs, metrics, traces and error monitoring | Reliability and incident diagnosis |

## Repository boundaries (proposed)

- `apps/parent-app/`: Flutter Parent App.
- `apps/driver-app/`: Flutter Auto Driver App.
- `apps/admin-panel/frontend/`: Next.js Operations Panel.
- `services/api/`: Core NestJS API for identity, parent/child, driver, rides and location.
- `packages/contracts/`: OpenAPI source/generated clients and shared API contracts.
- `docs/`: product, design, engineering, operations and agent instructions.

Actual existing repository layout must be inspected before moving or creating folders. Do not create a duplicate service solely to match this proposal.

## Architecture guidance

Start with a modular monolith in NestJS and a single PostgreSQL database with explicit module and authorization boundaries. Keep background jobs and real-time delivery logically separated. Split deployable services only when scale, ownership or security isolation justifies it.

## Environment and deployment

Use distinct development, staging and production environments. Keep production secrets in a server-side secret manager or protected environment configuration. Do not commit real `.env` files. Use synthetic child/ride/location data outside production. Mobile/browser map keys are client-visible credentials and must be restricted by app identity, API and quota; private credentials remain server-side.

## Approval checklist

- [ ] Approve Flutter for both mobile apps.
- [ ] Approve Next.js/React/TypeScript for Operations Panel.
- [ ] Approve NestJS/TypeScript backend.
- [ ] Approve PostgreSQL/PostGIS and Redis.
- [ ] Select WebSocket and FCM approach.
- [ ] Select map provider after pricing/terms review.
- [ ] Select hosting region, private storage, KMS/secrets manager and monitoring.
- [ ] Confirm modular-monolith deployment boundary.
