# Kid T Core Backend API

**Status:** Planned backend. This folder currently contains documentation only, not a completed NestJS service.

## Purpose
Shared source of truth for authentication, guardian-child relationships, driver and vehicle verification, ride requests and assignment, ride state transitions, pickup and handover verification, authorized location updates, notifications, support and audit.

## Target technology
NestJS and TypeScript, PostgreSQL/PostGIS, Redis for ephemeral state, WebSockets for authorized active-trip updates and FCM for push notifications. Subject to project-owner approval.

## Required engineering standards
- Publish OpenAPI contracts before client integration.
- Enforce resource-level authorization on the server.
- Validate every ride state transition.
- Make retryable commands idempotent.
- Store durable ride and verification events in PostgreSQL.
- Treat Redis as cache/ephemeral state, not the source of truth.
- Protect secrets and private uploads.
- Include unit, integration, contract and security tests.

See docs/production/end-to-end-production-specification.md and docs/engineering/architecture.md.

## Completion evidence
Clean build, migrations, API documentation, passing tests and an integrated Parent-to-Driver-to-Operations staging journey. This README is not evidence of an implemented backend.
