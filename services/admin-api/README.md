# Kid T Operations API Boundary

**Status:** Planned logical module. This folder currently contains documentation only. Do not assume it is a separately deployable service.

## Purpose
Provide role-protected operations capabilities through the shared Kid T backend: driver and auto verification, ride operations, exception/support workflows, authorized monitoring and audit.

## Architecture
Prefer a modular NestJS backend initially. Implement this as a module/boundary in the shared API unless an approved architecture decision justifies a separate deployment. Do not duplicate domain rules or authorization logic.

## Security
- Enforce staff roles and resource-level permissions server-side.
- Audit sensitive child and location reads.
- Minimize returned personal/location data.
- Record verification decisions with reviewer, reason and timestamp.
- Never expose production secrets or private credentials.

See docs/production/end-to-end-production-specification.md and docs/engineering/admin-panel.md.
