# KID-T Complete Database Schema — Proposed Design

> Status: **Proposed logical schema for review; not a verified description of the current production database.**
>
> This document consolidates the product rules currently agreed in discussion. Before implementation, compare every table and column with the repository's actual migrations, ORM models, and deployed PostgreSQL schema. Do not drop or rename existing columns until dependencies and existing data have been assessed.

## 1. Design principles and confirmed product rules

1. KID-T connects parents/guardians and drivers. Schools are not part of the operating model.
2. A single `users` account represents one authenticated person. Parent and driver profiles extend that account.
3. The mobile number belongs to the account holder (parent/guardian or driver), **never to the child**.
4. A mobile number is stored once on `users`; child records must not duplicate it.
5. If a person signs in with email and has no mobile number, collect the account holder's mobile number when required by onboarding (including before adding a child), send an OTP, and save it only after successful verification.
6. If a verified mobile number already exists on the account, do not ask for it again.
7. Email may be collected as an optional contact detail after mobile login. Saving an unverified email does not make it an eligible login identity. Verify email ownership before enabling email login.
8. Email-first accounts must add and verify a mobile number before completing the parent/driver onboarding requirement.
9. Authentication is passwordless. Do not use passwords for new login flows. Remove a legacy password column only after checking code, migrations, integrations, and existing account recovery paths.
10. Admin/staff panel has no public sign-up. An authorized administrator provisions staff accounts and roles. Unknown identities must not self-register into the panel.
11. Parent and driver account linking must never silently merge two accounts. Require proof of control of the existing account and the new identity, and handle conflicts explicitly.
12. Do not claim live tracking, journey verification, notifications, or other features are available until the corresponding implementation exists.

## 2. Conventions

- Database: PostgreSQL.
- Primary keys: use the project's existing ID convention. The definitions below use `UUID` for illustrative new tables; do not convert existing string IDs without a migration plan.
- Timestamps: `TIMESTAMPTZ`, stored in UTC.
- Money: `NUMERIC(12,2)` with an explicit currency code; never floating point.
- Phone: store normalized E.164 value (for example, `+919876543210`) in a `VARCHAR(20)`; retain display formatting separately only if needed.
- Email: trim and normalize case for lookup; enforce uniqueness for verified login identities. Decide product policy for case-insensitive uniqueness before migration.
- Every mutable business table should normally include `created_at` and `updated_at`; add `deleted_at` only where soft deletion is justified.
- Use foreign keys, check constraints, unique constraints, and indexes to enforce invariants in the database as well as in application code.
- Avoid storing OTP plaintext. Store a keyed hash or secure verifier, expiry, attempt counters, and consumption time.

## 3. Table catalogue

### Identity and authentication

| Table | Purpose |
|---|---|
| `users` | Canonical person/account and primary contact details |
| `auth_otps` | Short-lived OTP challenges for phone/email verification and sign-in |
| `user_sessions` | Refresh-token/device sessions and revocation state |
| `user_auth_events` | Security/audit trail for sign-in, verification, and account changes |
| `staff_roles` | Staff role definitions |
| `staff_permissions` | Permission catalogue |
| `staff_role_permissions` | Many-to-many role/permission mapping |
| `user_staff_roles` | Staff role assignments to user accounts |

### Parent, guardian, child, and driver

| Table | Purpose |
|---|---|
| `parent_profiles` | Parent-specific profile linked one-to-one to users |
| `children` | Child profile; no parent/guardian mobile field |
| `child_guardians` | Links children to one or more parent/guardian user accounts |
| `driver_profiles` | Driver-specific profile linked one-to-one to users |
| `driver_documents` | Driver identity/licence/vehicle document metadata and review status |
| `vehicles` | Vehicle details and legal seating capacity |
| `driver_vehicles` | Driver-to-vehicle assignment and effective dates |
| `parent_addresses` | Saved pickup/drop addresses for a parent household |

### Discovery, requests, and agreements

| Table | Purpose |
|---|---|
| `driver_service_areas` | Areas/routes/stops a driver is willing to serve |
| `transport_requests` | Parent-published request for child transport |
| `transport_request_children` | Children included in a request |
| `transport_request_offers` | Driver response/offer against a request |
| `parent_driver_connections` | Parent's saved/known driver relationship |
| `transport_agreements` | Accepted parent-driver service terms, schedule, and price |

### Routes and journeys

| Table | Purpose |
|---|---|
| `routes` | Reusable driver route definition |
| `route_stops` | Ordered route stops |
| `ride_schedules` | Planned recurring or one-off service schedule |
| `journeys` | Actual journey instance for a date/slot |
| `journey_children` | Children travelling on a journey |
| `journey_events` | Append-only pickup, drop, delay, and status events |
| `journey_locations` | Time-stamped location samples, subject to retention policy |
| `journey_verifications` | Pickup/drop verification evidence and actor |

### Payments, notifications, support, and operations

| Table | Purpose |
|---|---|
| `payments` | Payment attempts and provider references |
| `payment_transactions` | Captured, refunded, failed, or adjusted financial transactions |
| `invoices` | Parent-facing bills/receipts |
| `notifications` | Notification intent and delivery status |
| `notification_devices` | Push notification device tokens |
| `support_tickets` | Parent/driver support cases |
| `support_ticket_messages` | Conversation entries on a ticket |
| `incidents` | Safety/service incident reports and resolution |
| `audit_logs` | Administrative and sensitive business changes |

This is a proposed logical catalogue, not a mandate to create every table immediately. Implement only tables required by confirmed features and split or combine tables where repository conventions justify it.

## 4. Core table definitions and field usage

### 4.1 `users`

One row per person/account. Parent, driver, and staff profiles reference this row.

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID or existing project ID | Yes | Primary key |
| `display_name` | VARCHAR(120) | Yes | Account holder's name |
| `mobile_number` | VARCHAR(20) | No initially | Account holder's normalized phone; never child's phone |
| `mobile_verified_at` | TIMESTAMPTZ | No | Non-null only after OTP verification |
| `email` | VARCHAR(254) | No | Optional account-holder email/contact |
| `email_verified_at` | TIMESTAMPTZ | No | Non-null only after email ownership verification |
| `account_status` | VARCHAR(20) | Yes | e.g. pending, active, suspended, closed |
| `created_at` | TIMESTAMPTZ | Yes | Creation time |
| `updated_at` | TIMESTAMPTZ | Yes | Last update |

Constraints:
- Unique normalized mobile among non-null values.
- Unique normalized email among verified login identities, according to the chosen case-insensitive policy.
- Do not infer verification from a non-null value.
- If the current system supports multiple emails/phones per user, use a separate `user_auth_identities` table instead of adding multiple columns. Do not implement both patterns simultaneously without a clear reason.

### 4.2 `parent_profiles`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `user_id` | FK users.id | Yes | Parent account; unique |
| `profile_status` | VARCHAR(20) | Yes | Parent onboarding/approval state |
| `created_at`, `updated_at` | TIMESTAMPTZ | Yes | Audit timestamps |

Parent's phone/email stay in `users`, not duplicated here.

### 4.3 `children`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `display_name` | VARCHAR(120) | Yes | Child's name |
| `date_of_birth` | DATE | No | Only if age-related product rules require it |
| `profile_status` | VARCHAR(20) | Yes | active/inactive |
| `created_at`, `updated_at` | TIMESTAMPTZ | Yes | Audit timestamps |

Do not add `parent_mobile`, `guardian_mobile`, or an account-holder phone to this table.

### 4.4 `child_guardians`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `child_id` | FK children.id | Yes | Child being linked |
| `parent_user_id` | FK users.id | Yes | Adult account authorized for this child |
| `relationship` | VARCHAR(30) | Yes | parent, guardian, or other approved relationship |
| `is_primary` | BOOLEAN | Yes | Primary contact/decision-maker |
| `can_manage_transport` | BOOLEAN | Yes | Permission to create/manage transport |
| `created_at`, `updated_at` | TIMESTAMPTZ | Yes | Audit timestamps |

Constraints: unique (`child_id`, `parent_user_id`). Validate that the linked user has an eligible parent/guardian role. A child can have multiple authorized guardians.

### 4.5 `driver_profiles`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `user_id` | FK users.id | Yes | Driver account; unique |
| `verification_status` | VARCHAR(20) | Yes | pending, approved, rejected, expired |
| `availability_status` | VARCHAR(20) | Yes | available, unavailable, paused |
| `service_notes` | TEXT | No | Non-sensitive operational notes |
| `created_at`, `updated_at` | TIMESTAMPTZ | Yes | Audit timestamps |

Driver's own phone remains in `users`.

### 4.6 `vehicles`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `registration_number` | VARCHAR(30) | Yes | Unique normalized vehicle registration |
| `vehicle_type` | VARCHAR(30) | Yes | Vehicle category |
| `legal_child_capacity` | SMALLINT | Yes | Approved child/passenger capacity, not an assumed seat count |
| `status` | VARCHAR(20) | Yes | active, inactive, under_review |
| `created_at`, `updated_at` | TIMESTAMPTZ | Yes | Audit timestamps |

Capacity must be based on applicable law and verified vehicle details, not merely physical vacant seats.

### 4.7 `driver_vehicles`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `driver_id` | FK driver_profiles.id | Yes | Assigned driver |
| `vehicle_id` | FK vehicles.id | Yes | Assigned vehicle |
| `valid_from` | TIMESTAMPTZ | Yes | Assignment start |
| `valid_until` | TIMESTAMPTZ | No | Assignment end |
| `is_primary` | BOOLEAN | Yes | Preferred vehicle |

Prevent overlapping active assignments where business rules require one active vehicle per driver.

### 4.8 `parent_addresses`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `parent_user_id` | FK users.id | Yes | Account holder |
| `label` | VARCHAR(40) | No | Home, alternate, etc. |
| `address_text` | TEXT | Yes | Human-readable address |
| `latitude`, `longitude` | NUMERIC(10,7) | No | Coordinates |
| `is_default` | BOOLEAN | Yes | Default pickup/drop selection |
| `created_at`, `updated_at` | TIMESTAMPTZ | Yes | Audit timestamps |

Restrict access to child-related location data to authorized users and operational roles.

### 4.9 `auth_otps`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Primary key |
| `user_id` | FK users.id | No | Known account, if resolved |
| `destination` | VARCHAR(254) | Yes | Normalized phone or email destination |
| `channel` | VARCHAR(10) | Yes | sms or email |
| `purpose` | VARCHAR(30) | Yes | sign_in, verify_mobile, verify_email, link_identity |
| `code_hash` | TEXT | Yes | Secure OTP verifier; never plaintext |
| `expires_at` | TIMESTAMPTZ | Yes | Expiry |
| `attempt_count` | SMALLINT | Yes | Brute-force protection |
| `consumed_at` | TIMESTAMPTZ | No | One-time use marker |
| `created_at` | TIMESTAMPTZ | Yes | Challenge creation |

Apply rate limits by destination, IP/device, and account. Never log OTP values.

### 4.10 `user_sessions`

| Field | Type | Required | Usage |
|---|---|---:|---|
| `id` | UUID/project ID | Yes | Session/device identifier |
| `user_id` | FK users.id | Yes | Session owner |
| `refresh_token_hash` | TEXT | Yes | Hashed refresh token |
| `device_id` | VARCHAR(160) | No | App device identifier |
| `device_label` | VARCHAR(120) | No | User-readable device label |
| `expires_at` | TIMESTAMPTZ | Yes | Session expiry |
| `revoked_at` | TIMESTAMPTZ | No | Logout/revocation |
| `created_at` | TIMESTAMPTZ | Yes | Session creation |

Rotate refresh tokens and revoke the previous token/session on successful rotation.

### 4.11 Staff authorization tables

- `staff_roles(id, code, name, description, created_at, updated_at)`: role definitions such as super_admin, operations, support.
- `staff_permissions(id, code, description, created_at)`: granular actions such as users.read or staff.manage.
- `staff_role_permissions(role_id, permission_id, created_at)`: composite primary key mapping.
- `user_staff_roles(id, user_id, role_id, assigned_by_user_id, created_at, revoked_at)`: provision and revoke staff access.

Staff sign-in must resolve to a pre-existing active user with a non-revoked staff role. Public staff registration is disabled. Enforce authorization on backend APIs, not only by hiding UI controls.

## 5. Operational table field catalogues

The following are the minimum proposed fields. Add project-specific fields only when a documented workflow requires them.

### Parent/driver discovery and service

- `driver_service_areas`: `id`, `driver_id`, `area_type`, `area_reference`, `center_latitude`, `center_longitude`, `radius_km`, `is_active`, timestamps. Defines the area a driver is willing to serve.
- `transport_requests`: `id`, `parent_user_id`, `status`, `pickup_address_id`, `drop_address_id`, `requested_start_at`, `requested_end_at`, `delivery_frequency`, `notes`, timestamps. Parent-published request.
- `transport_request_children`: `id`, `request_id`, `child_id`, `created_at`. Associates children with a request; unique request/child pair.
- `transport_request_offers`: `id`, `request_id`, `driver_id`, `vehicle_id`, `offered_price`, `currency`, `proposed_pickup_at`, `message`, `status`, timestamps. Driver's offer/response; enforce one active offer per intended policy.
- `parent_driver_connections`: `id`, `parent_user_id`, `driver_id`, `connection_source`, `status`, timestamps. Saved/known driver relationship. A mobile-number search must resolve a verified driver identity without exposing private details to arbitrary users.
- `transport_agreements`: `id`, `parent_user_id`, `driver_id`, `request_id`, `agreed_price`, `currency`, `pickup_address_id`, `drop_address_id`, `schedule_summary`, `valid_from`, `valid_until`, `status`, timestamps. Records mutually accepted terms and changes.

### Routes and journeys

- `routes`: `id`, `driver_id`, `vehicle_id`, `name`, `status`, `effective_from`, `effective_until`, timestamps.
- `route_stops`: `id`, `route_id`, `sequence_number`, `address_id`, `latitude`, `longitude`, `planned_arrival_time`, `stop_type`, timestamps. Unique route/sequence.
- `ride_schedules`: `id`, `agreement_id`, `day_of_week` or `scheduled_date`, `pickup_time`, `drop_time`, `active_from`, `active_until`, `status`, timestamps. Validate recurring vs one-off schedule shape.
- `journeys`: `id`, `agreement_id`, `driver_id`, `vehicle_id`, `route_id`, `journey_date`, `journey_slot`, `status`, `started_at`, `completed_at`, timestamps. One actual operational trip.
- `journey_children`: `id`, `journey_id`, `child_id`, `pickup_stop_id`, `drop_stop_id`, `status`, timestamps. Unique journey/child.
- `journey_events`: `id`, `journey_id`, `child_id` nullable, `event_type`, `event_at`, `actor_user_id`, `metadata` JSONB, `created_at`. Append-only event history.
- `journey_locations`: `id`, `journey_id`, `latitude`, `longitude`, `accuracy_m`, `speed_mps`, `heading_degrees`, `recorded_at`, `received_at`. Apply access controls and a defined retention policy.
- `journey_verifications`: `id`, `journey_id`, `child_id`, `verification_type`, `verified_by_user_id`, `method`, `verified_at`, `result`, `metadata` JSONB. Store minimum evidence needed; do not expose sensitive evidence broadly.

### Finance, communications, and support

- `payments`: `id`, `payer_user_id`, `agreement_id`, `amount`, `currency`, `provider`, `provider_order_id`, `status`, timestamps.
- `payment_transactions`: `id`, `payment_id`, `transaction_type`, `provider_reference`, `amount`, `currency`, `status`, `processed_at`, `metadata` JSONB. Idempotently record provider callbacks.
- `invoices`: `id`, `invoice_number`, `payer_user_id`, `agreement_id`, `subtotal`, `tax_amount`, `total_amount`, `currency`, `status`, `issued_at`, `due_at`.
- `notifications`: `id`, `user_id`, `channel`, `template_code`, `payload` JSONB, `status`, `sent_at`, `read_at`, timestamps.
- `notification_devices`: `id`, `user_id`, `platform`, `push_token`, `last_seen_at`, `revoked_at`, timestamps. Protect tokens as credentials.
- `support_tickets`: `id`, `created_by_user_id`, `assigned_to_user_id`, `category`, `priority`, `status`, `subject`, timestamps.
- `support_ticket_messages`: `id`, `ticket_id`, `sender_user_id`, `message`, `attachment_reference`, `created_at`.
- `incidents`: `id`, `journey_id`, `reported_by_user_id`, `category`, `severity`, `description`, `status`, `resolution_notes`, timestamps.
- `audit_logs`: `id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `before_data` JSONB, `after_data` JSONB, `ip_address`, `created_at`. Restrict access and redact secrets/OTP/token values.

## 6. Authentication flows

### A. Mobile-first parent or driver

1. User enters mobile number.
2. Backend normalizes it and sends a sign-in/registration OTP.
3. User submits OTP; backend verifies challenge and rate limits.
4. If an account exists, sign in. Otherwise create a user and the appropriate onboarding/profile record only after successful verification.
5. If email is offered as an optional contact, save it as unverified. Do not enable email login until verified.
6. User can verify the email later through an explicit verification flow.

### B. Email-first parent or driver

1. User enters email; send email OTP for sign-in or account verification.
2. Resolve an existing account by verified email; otherwise create the account after successful email verification.
3. Require the account holder's mobile number during required onboarding.
4. Send SMS OTP and save the normalized mobile to `users` only after successful verification.
5. If the number is already linked to another account, stop and provide a secure account-recovery/linking path. Never merge automatically.

### C. Child creation

1. Confirm the authenticated account has parent/guardian permission.
2. If `users.mobile_number` is missing or unverified, collect the parent's/guardian's own mobile and verify it.
3. Create the child record and `child_guardians` relationship.
4. Do not copy the parent's number into `children`.
5. Do not request the child's own mobile number as a required field.

### D. Admin/staff panel

1. No public sign-up endpoint or UI.
2. An authorized admin creates/provisions a staff user and assigns a role.
3. Staff signs in using an allowed verified identity and OTP.
4. Backend checks active staff assignment and permissions on every protected operation.
5. Deactivated/revoked staff cannot obtain or refresh an authorized panel session.

## 7. Account linking and identity conflicts

- Adding an email or mobile to an authenticated account requires a fresh authenticated session and verification of the new identity before it becomes a login method.
- An unverified email may be retained as a contact field, but it must be clearly marked unverified.
- If the new identity is already attached to a different user, do not overwrite, merge, or move it automatically.
- Account merge, if ever supported, must be a separate audited recovery process with proof of control of both accounts and conflict resolution for parent/driver roles, payments, children, and journeys.
- Do not reveal whether a phone/email belongs to another account in public responses; use privacy-preserving messages.

## 8. Relationships (high-level)

- `users 1—0..1 parent_profiles`
- `users 1—0..1 driver_profiles`
- `users 1—many user_sessions`
- `users 1—many auth_otps` (when resolved)
- `users many—many children` through `child_guardians`
- `driver_profiles many—many vehicles` through `driver_vehicles`
- `parent user 1—many transport_requests`
- `transport_requests 1—many transport_request_offers`
- `transport_agreements 1—many journeys`
- `journeys many—many children` through `journey_children`
- `journeys 1—many journey_events / journey_locations / journey_verifications`

## 9. Indexes and constraints to plan

At minimum, evaluate:
- Unique index on normalized non-null `users.mobile_number`.
- Unique case-insensitive index for verified `users.email` (or a dedicated identity table).
- Index `child_guardians(parent_user_id)` and unique `(child_id, parent_user_id)`.
- Index request status, requested time, and pickup geography for driver discovery.
- Index `transport_request_offers(request_id, status)` and `transport_request_offers(driver_id, status)`.
- Index `journeys(driver_id, journey_date, status)`, `journey_children(child_id, journey_id)`, and `journey_locations(journey_id, recorded_at)`.
- Unique provider transaction reference for payment idempotency.
- Index OTP destination/purpose/expiry and session user/expiry/revocation.
- Check constraints for positive capacity, valid latitude/longitude, non-negative amounts, valid status values, and valid time ranges.
- Use PostGIS or the project's existing geospatial strategy for radius/route matching; do not store computed route results as authoritative facts without a freshness strategy.

## 10. Data protection and child safety

- Collect only child details needed to provide the service.
- Do not store a child's mobile number as the parent's account contact.
- Limit child profile, address, route, and location visibility to authorized guardians and operational staff with a need to know.
- Encrypt sensitive data in transit and at rest where appropriate; keep secrets and tokens out of logs.
- Define retention/deletion rules for GPS samples, OTP challenges, identity documents, and incident records.
- Log privileged access and administrative changes.
- Never use a child's location or journey data for public discovery.

## 11. Passwordless migration plan

Do not immediately drop `password` from the database.

1. Search backend/frontend/mobile code, ORM entities, DTOs, guards, reset-password endpoints, tests, and integrations for password usage.
2. Confirm whether any active users depend on passwords and define a safe transition.
3. Implement and test OTP sign-in, refresh-token rotation, logout, rate limits, and recovery.
4. Stop accepting password credentials in API routes and remove password UI.
5. Deploy a compatibility release if required; monitor sign-in failures.
6. Back up and migrate existing accounts safely.
7. Drop the password column only in a later migration after confirming no code or data workflow needs it.
8. Remove obsolete password reset endpoints and tests only after migration is complete.

## 12. Implementation sequence

1. Inventory actual repository migrations, ORM models, SQL, API DTOs, and deployed schema.
2. Produce a current-vs-proposed table/column diff.
3. Confirm ID types, naming conventions, existing auth/session design, and profile relationships.
4. Finalize the logical ERD and constraints.
5. Implement additive migrations first; preserve existing data.
6. Update models, services, repositories, DTO validation, and API contracts.
7. Add unit/integration tests for OTP, duplicate identity, email/mobile linking, child creation, staff authorization, and role boundaries.
8. Run migrations against a disposable database, then run lint, typecheck, tests, and production build using the repository's actual scripts.
9. Review migration rollback and production deployment order before release.

## 13. Acceptance criteria

- Parent/guardian mobile is stored on `users`, not `children`.
- Driver's own mobile is stored on `users`.
- A verified existing mobile is not requested again during child onboarding.
- An email-first parent cannot complete the required mobile onboarding step without successful SMS OTP verification.
- An optional email entered after mobile login is not treated as verified or usable for email login until verified.
- No password is required by the new authentication flow.
- Public staff sign-up is unavailable; only provisioned staff with valid roles can access the panel.
- Duplicate mobile/email identities cannot silently create or merge accounts.
- Every child relationship is represented through an authorized guardian link.
- Tests cover these cases and migrations preserve existing user/profile relationships.

## 14. Items requiring product confirmation before schema freeze

1. Can one user account hold both parent and driver profiles, or must these be separate accounts?
2. Can a child have multiple guardians, and which guardian can approve transport changes?
3. Is email optional contact-only until the user explicitly verifies it, or should email OTP be sent immediately when email is added?
4. Does the current project already have a canonical address table, session table, OTP table, or staff-role system that should be reused?
5. What is the approved retention period for precise journey GPS data?
6. What legal/operational vehicle capacity fields and document checks are required for the launch geography?

**Do not generate production SQL migrations from this proposal until the current repository schema is inventoried and these product decisions are resolved.**


## 15. Repository schema audit — source inspection on 2026-12-30

The following findings were checked against the current `main` branch's `services/api/prisma/schema.prisma`, `docs/engineering/database-schema-catalogue.md`, and the foundation/user-profile migrations. These are repository-source findings only; the deployed database has not been queried.

### Confirmed existing models

- `users`: `id`, `displayName`, `emailEncrypted`, `emailBlindIndex`, optional `phoneEncrypted`, optional unique `phoneBlindIndex`, avatar key, language, 2FA fields, `lastLoginAt`, required `passwordHash`, active flag, timestamps.
- `organization_memberships`: user/organization membership, role and status. Existing roles include platform admin, organization admin, transport coordinator, safety reviewer, support agent, driver and guardian.
- `sessions`: user and organization, unique refresh-token hash, expiry, revocation and replacement-session linkage.
- `otp_challenges`: optional user, purpose, channel, destination blind index, code hash, expiry, consumed time and attempt count.
- `parent_profiles`: one-to-one user profile, organization, encrypted full name and preferred language.
- `children`: organization, display code, encrypted full name, optional grade/date of birth/photo, student-card status and active flag. No parent mobile field is present.
- `guardian_children`: guardian user to child relationship, status, proof reference, verifier and timestamps.
- `drivers`: user link, encrypted licence number, optional display name, **separate optional encrypted phone and phone blind index**, profile photo, availability and verification status.
- `audit_events`: organization, actor, role, action, resource, outcome, metadata and IP address.

### Important gaps / conflicts against the newly confirmed requirements

1. **Passwordless conflict:** `User.passwordHash` is currently required in Prisma and the foundation SQL migration. The current repository is not yet passwordless. Do not drop it until auth code, API contracts, tests, existing accounts and deployment sequence are reviewed.
2. **Email-first onboarding conflict:** `User.emailEncrypted` and `emailBlindIndex` are currently required. The target requirement allows mobile-first users to omit email. This needs an additive, carefully planned nullability migration and review of every code path that assumes email exists.
3. **Phone verification state:** the current `User` model has encrypted phone and blind index, but the inspected model does not show a dedicated `phoneVerifiedAt` field. Add an explicit verification state/timestamp before treating a phone as a verified login identity.
4. **Email verification state:** the inspected `User` model does not show an explicit email verification timestamp/state. Add one before allowing optional email to become a login identity.
5. **Duplicate driver phone:** `Driver.phoneEncrypted` and `Driver.phoneBlindIndex` duplicate the proposed account-holder phone on `User`. Decide a compatibility migration: use `User` as canonical identity phone, backfill/compare existing driver values, update driver search queries to use the user blind index, then deprecate/remove driver phone columns only after safe migration and code updates.
6. **Staff access:** `OrganizationMembership` already provides roles and status; a separate proposed `staff_roles` system may be redundant. Reuse the existing RBAC model unless a concrete permission gap is proven. Ensure only admin-provisioned staff receive staff roles and no public staff sign-up path exists.
7. **OTP challenge exists:** `OtpChallenge` already contains challenge hash, expiry, consumption and attempt count. Extend it only if required for resend throttling, purpose/channel constraints or audit needs; do not create a duplicate OTP table.
8. **Parent-child relation exists:** `GuardianChild` is the existing relationship model. Reuse it rather than introducing a second `child_guardians` table.
9. **Parent/driver profile separation:** `ParentProfile` and `Driver` already extend `User`; keep this architecture. The user account may have one or both profiles only if product policy allows it.
10. **Tenant boundary:** the existing `organizations` and `organization_memberships` model is part of the schema. It is an operating/account boundary, not a school entity. Preserve organization scoping and enforce it in authorization.

### Immediate audit actions still required

- Inspect all authentication controllers/services/guards, DTOs, mobile and admin login screens, and tests for `passwordHash`, email requiredness, phone lookup, OTP, 2FA, sessions and staff role checks.
- Inspect all migration SQL in timestamp order, including the catalogue-alignment migration and any later auth-related migrations.
- Compare Prisma schema with generated SQL and actual staging/production schema using read-only introspection.
- Produce a field-by-field current-versus-target diff before authoring migrations.
- Verify whether phone/email blind-index encryption utilities and unique constraints support nullable email and verified-only identity uniqueness.
- Confirm whether 2FA is an additional security factor or the existing OTP login path; do not conflate the two.

**Audit status:** Prisma models and selected migration/catalogue files inspected. Application-code audit and deployed-database verification remain outstanding. No production migration or runtime code was changed as part of this documentation update.


## 16. Authentication source-code comparison — checked 2026-12-30

In addition to the Prisma schema and migration review, the following repository files were inspected: `services/api/src/modules/auth/auth.controller.ts`, `auth.service.ts`, `dto/login.dto.ts`, and `apps/admin-panel/frontend/src/features/panel/layout/AuthScreen.tsx`.

### Confirmed current API and UI

- Current API routes include password login (`POST /auth/login`), SMS OTP send/verify (`POST /auth/otp/send`, `POST /auth/otp/verify`), and Google login (`POST /auth/google`).
- Current password login requires `email` and `password` in `LoginDto`; service verifies `passwordHash`.
- Current SMS OTP verification creates a user and active organization membership if the phone is unknown. It also provisions the requested role profile. Therefore, phone-first automatic registration is currently implemented.
- Current Google login verifies a Google ID token in production and requires a verified Google email. An email-only fallback exists in non-production. Unknown Google email creates a user and active membership.
- Current Admin Panel UI has Mobile OTP and Email & Password modes. The OTP UI explicitly tells a new staff number that an account will be created as the selected staff role. This violates the agreed no-public-staff-registration requirement.
- Existing TOTP/backup-code 2FA is separate from SMS/email OTP login.
- Existing sessions use hashed refresh tokens, expiry, revocation and replacement-session linkage.

### Required correction matrix

| Component | Existing | Target |
|---|---|---|
| `users.emailEncrypted` / `emailBlindIndex` | Required | Nullable for phone-first users; verified email required only when used as login identity |
| `users.phoneEncrypted` / `phoneBlindIndex` | Nullable | Canonical account-holder mobile; require verified state for phone login |
| User verification state | No explicit email/phone verified timestamps in inspected model | Add `emailVerifiedAt` and `phoneVerifiedAt` (or an equivalent identity table) |
| `users.passwordHash` | Required and used by API | Stage passwordless transition; remove only after all callers and data migration are handled |
| `drivers.phoneEncrypted` / `phoneBlindIndex` | Duplicate phone storage | Reconcile and migrate to canonical `users` phone; remove later, not immediately |
| `otp_challenges` | Exists | Reuse and harden; do not create a duplicate OTP table |
| `sessions` | Exists | Reuse refresh rotation and revocation |
| `organization_memberships` | Existing RBAC roles/status | Reuse; staff roles must be provisioned by authorized admin only |
| Admin `AuthScreen.tsx` | Password and OTP modes; OTP auto-sign-up hint | Sign-in only, with backend denial for users without pre-provisioned staff membership |
| `guardian_children` | Existing guardian-child relation | Reuse; do not add another equivalent relation table |

### Safe implementation order

1. Add verification timestamps/state and nullable email support only after identifying every code path that assumes email is non-null.
2. Implement Parent/Driver email OTP and required account-holder mobile verification; preserve current phone-first registration behavior for those roles.
3. Separate staff authentication from public Parent/Driver registration. Make staff OTP verification lookup-only and require an existing active staff membership.
4. Update Admin Panel UI to remove password and public registration options in the same release as backend enforcement.
5. Reconcile driver phone duplicates with user phone using a data audit and backfill. Do not drop driver columns until read/write/search paths no longer depend on them.
6. Migrate password login to passwordless, retain compatibility until verified, then remove password API/DTO/service/schema dependencies.
7. Add tests for each flow and identity conflict before deployment.

**No SQL migration is generated by this audit.** Production migrations require a field-by-field data assessment and confirmation of the deployed database schema.


## 17. Passwordless identity registry — schema change (2026-12-30)

The repository schema now includes a normalized `UserIdentity` model and `UserIdentityType` enum.

- Each identity belongs to one user and is typed as `EMAIL` or `PHONE`.
- The raw identity is stored encrypted; exact lookup uses a keyed blind index.
- `verifiedAt` is nullable. An identity is not login-eligible until verification is established by the authentication service.
- A unique constraint on `(type, blindIndex)` prevents the same email or phone identity from being linked to multiple users.
- A partial unique index allows at most one primary identity per user and type.
- Existing `users.emailEncrypted`, `emailBlindIndex`, `phoneEncrypted`, `phoneBlindIndex`, `passwordHash`, and legacy `drivers` phone fields remain unchanged for compatibility in this schema-only stage.
- Existing data is not backfilled or assumed verified by the new migration. The application migration must explicitly reconcile and verify identities.

**Migration file:** `services/api/prisma/migrations/20261230000000_user_identity_registry/migration.sql`

This is an additive migration artifact only. It has not been applied to any database. The earlier audit statement that no SQL migration was generated describes the audit stage; the new identity-registry migration was subsequently authored as a repository schema artifact, not executed.


## 18. Identity verification and OTP challenge refinement (2026-12-30)

### Identity registry refinements

`UserIdentity` now records:
- `verificationMethod`: `SMS_OTP`, `EMAIL_OTP`, or `GOOGLE_OAUTH`.
- `lastUsedAt`: last successful use of this identity, maintained by the authentication service.

A verified identity requires a non-null `verifiedAt` and a valid verification method. Google identity must only be marked verified after server-side ID-token validation and verified-email claim validation. The schema does not itself authenticate a Google token.

### Existing OTP challenge refinements

The existing `OtpChallenge` model is retained and strengthened:
- Typed `purpose`: `REGISTER`, `LOGIN`, `EMAIL_VERIFY`, `PHONE_VERIFY`, `IDENTITY_LINK`, `ACCOUNT_RECOVERY`.
- Typed `channel`: `SMS` or `EMAIL`.
- `maxAttempts` with a default of five.
- `supersededAt` and `lockedAt` for invalidating old challenges and locking exhausted challenges.
- `resendAvailableAt` for resend cooldown enforcement.
- `requestIpHash` and `requestDeviceHash` for privacy-preserving abuse correlation; store hashes only, never raw IP/device identifiers in these fields.
- An active lookup index scoped to destination, channel, purpose and expiry.

The client must verify using the exact challenge ID returned by the send endpoint, not by selecting the latest challenge for a destination. The service must atomically consume a challenge and enforce `attemptCount < maxAttempts`, expiry, purpose, channel, destination, and non-superseded/non-locked state. Resend must supersede the prior active challenge and enforce cooldown/rate limits. These are service-layer requirements; schema fields alone do not enforce them.

**Migration:** `20261230010000_identity_otp_hardening/migration.sql`. It adds typed enums and columns to the existing OTP table; it does not create a second OTP table.


## 19. Staff invitation, identity linking and account recovery (2026-12-30)

### StaffInvitation

Staff access is provisioned through an invitation created by an already-authorized administrator. The invitation stores the recipient identity type and blind index, a hash of the one-time invitation token, the intended role, expiry, status, inviter and optional accepting user. The raw invitation token must never be stored.

Only these organization staff roles may be invited: `ORG_ADMIN`, `TRANSPORT_COORDINATOR`, `SAFETY_REVIEWER`, and `SUPPORT_AGENT`. `PLATFORM_ADMIN`, `DRIVER`, and `GUARDIAN` are not staff-invitation roles. The SQL migration enforces this role allowlist. The API must additionally authorize the inviter and prevent privilege escalation (including who may invite an ORG_ADMIN).

Accepting an invitation requires successful verification of the exact invited identity, a valid unexpired token, and a pending invitation. Acceptance must atomically create or activate the corresponding `OrganizationMembership` with the invitation's role, then mark the invitation accepted. The client must never submit an arbitrary role during acceptance.

### IdentityLinkRequest

This model represents a pending request to add a second verified identity to an existing account. The user must prove control of the new email/mobile through the existing `OtpChallenge` flow (or the approved Google verification flow for email). Only after successful proof should the API create/update `UserIdentity` and mark the request verified. If the identity is already owned by another user, reject the link; never auto-merge accounts. `otpChallengeId` is a reference value for service-level validation and is not a new OTP store.

### AccountRecoveryRequest

Recovery uses a random high-entropy one-time token; store only its hash. Enforce expiry, attempt ceiling, single-use completion, resend/request rate limits, and revocation of outstanding sessions after a successful recovery where policy requires. Do not expose whether an email or phone is registered in public recovery responses.

### Important boundary

These models describe persistence only. Authorization, atomic state transitions, token generation, OTP verification, rate limiting, notifications and audit events must be implemented and tested in the API. No public staff registration is allowed.


## 20. Canonical driver phone and granular role permissions (2026-12-30)

### Canonical driver phone identity

The account-holder phone is canonical in `User.phoneEncrypted` / `User.phoneBlindIndex` and, after verified identity migration, in `UserIdentity` with type `PHONE`. The nullable `Driver.phoneEncrypted` / `Driver.phoneBlindIndex` fields are legacy compatibility fields only and must not be treated as an independent login identity.

Do not drop or blindly overwrite the legacy Driver fields in a schema-only migration. Before removal, the implementation/data migration must:
1. Inventory all Driver phone reads, writes, search paths and integrations.
2. Compare existing driver phone blind indexes with the linked User phone blind index, without exposing decrypted values in logs.
3. Produce a conflict report for missing, mismatched, or duplicate identities.
4. Backfill or reconcile only records with verified ownership and an explicit conflict policy.
5. Switch all reads/writes/searches to the canonical User/UserIdentity record and verify with tests.
6. Remove legacy columns only in a later migration after code and data verification.

A phone mismatch must not be silently resolved by overwriting either value. A driver's phone must belong to the driver account holder, not a child.

### Permission catalogue

The existing `OrganizationMembership` remains the source of organization membership and role assignment. The new `Permission` catalogue stores stable permission codes; `OrganizationRolePermission` maps the existing `OrganizationRole` enum to those codes. Do not create a parallel user-staff-role table.

Initial mappings:
- `ORG_ADMIN`: all organization-level permissions in the catalogue.
- `TRANSPORT_COORDINATOR`: transport operations, routes, journeys, authorized location and incident management.
- `SAFETY_REVIEWER`: verification and safety oversight.
- `SUPPORT_AGENT`: support operations and limited read access.

These are baseline defaults, not a substitute for endpoint-level authorization. API guards must check active membership, organization scope and permission on every protected request. Never trust roles or permissions supplied by the client. `PLATFORM_ADMIN` requires a separate platform-scoped authorization policy; it is not granted organization permissions by this mapping. Driver and guardian self-service permissions must be enforced through their own account/resource ownership checks.


## 21. Session and device security metadata (2026-12-30)

`Session` retains hashed refresh-token storage, expiry, revocation and replacement-chain fields, and adds optional device ID/name/platform, last-seen time, revocation reason, and IP/user-agent hashes. These hashes are risk/audit signals, not authentication factors.

`DeviceToken` adds optional token hash, encrypted token, device ID, last-seen and revocation timestamp, plus an explicit User relation. The existing raw token field remains temporarily for compatibility; do not remove it until push-provider and application read/write paths are migrated and verified.

## 22. Passwordless transition compatibility

Do not drop or relax `User.passwordHash` in the current schema-only stage. Existing API login code still reads it and the foundation migration requires it. Implement passwordless OTP paths and migrate all API/client/test dependencies first. Make the column nullable and remove it only through later, separately verified migrations after a compatibility window. TOTP two-factor remains distinct from first-factor passwordless OTP.
