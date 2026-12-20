# Kid T — Internal Operations Panel

**Product boundary:** This is a Kid T internal operations/support panel. It is not a school-management or school-admin platform.

## Proposed repository location

- Frontend: `apps/admin-panel/frontend/`
- Backend: use the shared NestJS API and role-protected operations modules initially. A separately deployable admin API is not required unless an approved architecture decision justifies it.

Inspect the actual repository before creating or moving folders.

## Frontend modules

- Staff sign-in and session management.
- Role-aware operations dashboard.
- Driver identity/licence/auto document review queue.
- Approve, reject or request-resubmission with reason.
- Driver and vehicle status/expiry records.
- Ride search, detail, assignment and event timeline.
- Authorized active-ride monitoring.
- Exception and incident queue.
- Parent/ride support lookup with data minimization.
- Audit history and privacy-safe operational reporting.
- Staff roles and permissions where approved.

## Backend requirements

- Backend-enforced staff authentication and permissions.
- Strict access scope for parent, child, driver, ride and location data.
- Verification decision records with reviewer, reason and timestamps.
- Audited access to sensitive child and live-location information.
- Validated ride state transitions and authorized operational actions.
- API contracts documented before frontend integration.

## UX and quality requirements

Every module needs loading, empty, error, permission-denied and success states. Forms need validation and clear submission outcomes. Tables need search/filter/pagination where appropriate. Sensitive actions require confirmation and audit context. A dashboard with static cards and non-functional buttons is not acceptable.

## Explicit exclusions

No school registration, school-admin roles, school bus/van fleet, school timetable or school ERP workflows.

## Decisions pending

Final staff roles, MFA requirement, exact operational permissions, hosting/deployment boundary, reporting scope and audit retention.
