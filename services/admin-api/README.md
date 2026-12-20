# Kid T Operations API Boundary

**Status (Confirmed 2026-12-19):** Implemented as dedicated, modular NestJS boundaries inside the shared Kid T backend (`services/api`), without duplicating domain rules or authorization logic:

- `services/api/src/modules/admin/` — operations tenant summary, members, and audit log endpoints (`/api/v1/admin/*`)
- `services/api/src/modules/operations/` — children, guardian-child authorization, auto driver verification, autos, routes, schedules, and ride publishing
- `services/api/src/modules/incidents/` — operational exception and safety escalation tracking
- `services/api/src/modules/rides/` — direct Parent ↔ Auto Driver ride lifecycle with server-enforced pickup and handover OTP verification

## Security
- Enforce staff roles and resource-level permissions server-side.
- Audit sensitive child and location reads.
- Minimize returned personal/location data.
- Record verification decisions with reviewer, reason, and timestamp.
- Never expose production secrets or private credentials.

See `docs/production/end-to-end-production-specification.md` and `docs/engineering/admin-panel.md`.
