# Kid T — Project Delivery Checklist

Use this as the project execution checklist. Items are not complete until evidence (document, code, test, approval, or deployment) is linked.

## Phase 0 — Product discovery
- [ ] Confirm target operating model: school bus, private van, transport operator, or mixed.
- [ ] Confirm buyer, payer and operational owner.
- [ ] Confirm launch geography and applicable legal/privacy obligations.
- [ ] Confirm MVP scope and explicitly defer non-MVP features.
- [ ] Define parent, driver, school admin and platform admin roles.
- [ ] Define guardian-child linking, verification, consent, revocation and multiple-guardian rules.
- [ ] Define driver identity verification, review ownership and expiry.
- [ ] Define pickup, drop, handover and “safe arrival”.
- [ ] Define missed pickup/drop, late journey, route change, GPS outage and emergency workflows.
- [ ] Define success metrics and pilot acceptance criteria.

## Phase 1 — UX and system design
- [ ] Approve Parent App user flows and wireframes.
- [ ] Approve Driver App user flows and wireframes.
- [ ] Approve Admin Panel navigation, screens and permissions.
- [ ] Approve journey lifecycle/state machine.
- [ ] Approve end-to-end flow document.
- [ ] Approve technology stack and deployment topology.
- [ ] Approve API contracts and OpenAPI specification.
- [ ] Approve logical/physical database schema and migrations.
- [ ] Complete threat model and privacy/data-flow review.
- [ ] Define data classification, encryption, retention and deletion.
- [ ] Define backup, disaster recovery, monitoring and incident response.

## Phase 2 — Repository and engineering foundation
- [ ] Approve branch, commit and pull-request conventions.
- [ ] Add CI checks: formatting, lint, type-check, unit tests and dependency/security scans.
- [ ] Add environment templates with placeholders only.
- [ ] Add Docker-based local development setup.
- [ ] Configure development/staging/production separation.
- [ ] Configure secrets manager and KMS; no secrets in Git.
- [ ] Configure database migrations and seed data using synthetic data only.
- [ ] Add API documentation and client generation workflow.
- [ ] Add logging, metrics, tracing and error monitoring.

## Phase 3 — Backend foundation
- [ ] Authentication, session rotation, logout and account recovery.
- [ ] Organization and role/permission model.
- [ ] Server-side resource/tenant authorization.
- [ ] Guardian-child relationship and revocation.
- [ ] Driver profile and verification workflow.
- [ ] Vehicle and route/schedule management.
- [ ] Journey creation, assignment and state machine.
- [ ] Location ingestion, validation, freshness and access control.
- [ ] Pickup/drop event handling with idempotency and audit.
- [ ] Notification pipeline and retry handling.
- [ ] Retention/deletion jobs and audit access.

## Phase 4 — Applications
- [ ] Parent account and authorized child access.
- [ ] Parent journey status, map and location freshness.
- [ ] Parent pickup/drop notifications.
- [ ] Driver authentication and verification status.
- [ ] Driver assigned journey and start/end flow.
- [ ] Driver GPS permission and background-location behavior.
- [ ] Driver pickup/drop event workflow.
- [ ] Admin authentication and role-based navigation.
- [ ] Admin school/organization, child/guardian, driver and vehicle workflows.
- [ ] Admin routes, schedules and assignments.
- [ ] Admin live journey monitoring and exception workflows.

## Phase 5 — Quality, security and pilot
- [ ] Unit, integration, API contract and end-to-end tests.
- [ ] Authorization tests for cross-child and cross-organization access.
- [ ] Encryption/key rotation and backup restore tests.
- [ ] GPS accuracy, stale location, offline retry and battery tests.
- [ ] Notification delivery and duplicate-event tests.
- [ ] Load and resilience tests for concurrent active journeys.
- [ ] Mobile device permission and background execution tests.
- [ ] Security review and independent penetration test.
- [ ] Privacy/legal review for launch jurisdictions.
- [ ] Support playbooks, incident escalation and rollback plan.
- [ ] Controlled pilot sign-off.

## Phase 6 — Launch and operations
- [ ] Production readiness review and approvals.
- [ ] Production backups and restore drill.
- [ ] Monitoring alerts and on-call ownership.
- [ ] Admin/driver/parent onboarding and support material.
- [ ] App release and rollback procedures.
- [ ] Post-launch review and prioritized improvement backlog.

## Definition of Done
A feature is done only when its requirements, UX, API contract, authorization, data handling, automated tests, monitoring, documentation and acceptance criteria are complete. Child safety and privacy checks are mandatory, not optional polish.
