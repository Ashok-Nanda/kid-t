# Kid T — Admin API Boundary

**Status (Confirmed 2026-12-19):** Per project owner decision recorded in `docs/planning/open-questions.md`, the Admin API is currently implemented as strict, dedicated NestJS modules inside the single modular monolith (`services/api`):

- `services/api/src/modules/admin/` — organization summary, members, and audit log endpoints (`/api/v1/admin/organization`, `/members`, `/audit-events`)
- `services/api/src/modules/operations/` — children, guardian-child authorization, driver verification, vehicles, routes, stops, schedules, and journey publishing (`/api/v1/admin/*`)
- `services/api/src/modules/incidents/` — operational exception tracking (`/api/v1/admin/incidents`)

This directory is preserved as the logical boundary so the Admin API can be extracted into a separately deployed NestJS service later if scale, team ownership, or security isolation requires it.
