# KID-T Authentication Implementation Plan

**Status:** Approved engineering plan draft — implementation not yet started  
**Repository baseline:** `main`  
**Prepared:** 2026-12-30  
**Related documents:**
- [Authentication Engineering Specification](./KID-T-Authentication-Engineering-Spec.md)
- [Complete Database Schema](./KID-T-Complete-Database-Schema.md)

## 1. Goal

Deliver one passwordless identity and session system for Parent/Guardian, Driver, and staff users without weakening role boundaries or losing existing account data.

## 2. Decisions to preserve

1. Parent/Guardian and Driver can register through verified mobile OTP.
2. Email-first registration/sign-in is supported only after verified Google identity or email OTP; an account using email-first must verify an account-holder mobile during onboarding before transport operations that require mobile contact.
3. Email is optional for mobile-first accounts. An email address is not a login identity until verified.
4. The account-holder mobile is stored canonically on `users`. A child's record never owns the guardian's phone number.
5. Staff accounts are provisioned by an authorized administrator. Public OTP or Google login must never create staff memberships or elevate a role.
6. Existing `OtpChallenge`, `Session`, `OrganizationMembership`, `GuardianChild`, `ParentProfile`, and `Driver` models are reused and evolved; do not create duplicate equivalents.
7. TOTP/backup-code 2FA remains a second factor and is separate from first-factor OTP delivery.
8. Never auto-merge accounts solely because email or phone strings appear similar. Identity linking requires proof of control and conflict handling.

## 3. Target authentication flows

### 3.1 Mobile-first Parent/Guardian

1. Enter mobile number.
2. API normalizes the number and sends a purpose-bound SMS OTP.
3. Verify OTP with expiry, attempt limit, resend cooldown, and atomic single-use consumption.
4. Existing verified phone: authenticate the existing account.
5. New phone: create a Parent/Guardian user and the correct organization membership; provision ParentProfile as required.
6. Return access and refresh tokens only after the role and organization context are validated.
7. Email can be added later; it remains unverified and unusable as a login identity until email verification succeeds.

### 3.2 Mobile-first Driver

1. Driver enters mobile and verifies SMS OTP.
2. Existing verified phone: authenticate existing Driver account.
3. New phone: create a Driver user and Driver profile, with a pending verification status where applicable.
4. Driver approval and vehicle/permit verification remain separate from authentication.
5. Use `users.phoneEncrypted/phoneBlindIndex` as canonical phone identity. Reconcile legacy `drivers.phoneEncrypted/phoneBlindIndex` before deprecating those fields.

### 3.3 Email-first Parent/Guardian or Driver

1. User completes Google sign-in with a verified Google ID token, or verifies an email OTP.
2. API finds or creates the user using a verified email identity.
3. User is required to add and verify an account-holder mobile during onboarding before the account is considered fully onboarded for transport operations.
4. If that mobile is already linked to another account, stop and route to a secure account-recovery/linking process; never merge automatically.
5. Role profile and organization membership are created only for permitted public roles.

### 3.4 Staff sign-in

1. Staff enters the provisioned mobile or verified email identity and completes OTP / Google identity verification according to enabled staff policy.
2. API looks up an existing user and active staff membership.
3. Unknown user, inactive user, missing membership, or non-staff role is denied. No user or membership is created by public staff login.
4. Organization and role are derived from trusted server-side membership and selected organization context, never accepted as an authority from the client.
5. TOTP challenge is applied if enabled.
6. Authorized administrator provisions, changes, suspends, and revokes staff membership through a separately guarded admin workflow with audit events.

## 4. Data model and migration plan

Migrations must be additive and staged. Do not combine schema changes, destructive cleanup, and auth behavior changes in one release.

### Phase A — discovery and preflight

- Inventory every read/write of `User.emailEncrypted`, `emailBlindIndex`, `phoneEncrypted`, `phoneBlindIndex`, `passwordHash`, and Driver phone fields across API, web apps, mobile apps, jobs, seeds, tests, and admin tools.
- Capture production counts: users with/without email and phone, duplicate/conflicting driver/user phone blind indexes, existing password hashes, memberships by role/status, and OTP/session records.
- Confirm current deployed schema and migration history from the live database before generating SQL.
- Take a verified backup and test restore.

**Exit:** dependency inventory and data report reviewed; no unresolved ownership conflicts.

### Phase B — identity verification fields

- Add explicit `emailVerifiedAt` and `phoneVerifiedAt` timestamps, or an equivalent normalized identity-verification model if the codebase needs multiple identities per user.
- Make email columns nullable only after every consumer has been updated to handle null.
- Keep blind indexes unique when present; use partial unique indexes for nullable identities.
- Ensure phone OTP only marks the exact normalized phone as verified after successful challenge consumption.
- Ensure Google identity is verified from the server-validated ID token; do not trust client-supplied `email_verified`.
- Email OTP must be purpose-bound and use the same hardened OTP challenge infrastructure.

**Exit:** schema migration and backfill tests pass; all login queries require verified identity.

### Phase C — OTP and identity service hardening

- Bind each OTP challenge to purpose, channel, destination, and account/registration context.
- Enforce expiration, maximum attempts, resend cooldown, per-destination and per-IP/device rate limits, and abuse monitoring.
- Consume challenges atomically to prevent concurrent replay.
- Do not reveal whether an account exists in public responses where that would enable account enumeration.
- Make OTP generation cryptographically secure; remove fixed/default debug OTP from any production-capable path.
- Add audit events for successful and denied login, registration, identity verification, linking, and staff provisioning.

**Exit:** negative, replay, brute-force, enumeration, and concurrency tests pass.

### Phase D — role-safe registration and staff policy

- Split public Parent/Driver registration from staff authentication in service-level APIs.
- Public registration accepts only explicitly allowed roles and ignores/rejects client attempts to request staff roles.
- Staff login is lookup-only and requires a pre-existing active staff membership.
- Move staff role assignment to an admin-guarded provisioning operation.
- Resolve organization membership deterministically; require explicit organization selection when a user has multiple eligible memberships.
- Never silently select the first membership when the result is ambiguous.

**Exit:** tests prove unknown staff cannot create accounts or memberships, and users cannot self-assign privileged roles.

### Phase E — passwordless cutover

- Remove password mode from Admin Panel and all user-facing clients.
- Remove or deprecate password login endpoint only after all known clients have migrated and telemetry shows no supported usage.
- Retain `passwordHash` temporarily during compatibility period; do not immediately drop or overwrite existing hashes.
- After confirmed no dependencies and an approved retention decision, create a separate migration to remove password storage and password-only code.
- Remove password DTO, service methods, validation, UI, tests, and documentation consistently.

**Exit:** all clients use approved passwordless methods; no password login requests remain in telemetry; rollback plan is tested.

### Phase F — canonical Driver phone

- Compare Driver phone fields against related User phone fields using keyed blind indexes.
- Produce a conflict report; do not overwrite conflicting values automatically.
- Backfill missing User phone values only when ownership is verified.
- Update all lookups and writes to use User phone identity.
- Keep legacy Driver columns read-only during a compatibility window.
- Drop legacy columns only in a later migration after no code reads or writes them and backup/rollback checks pass.

**Exit:** no active application path depends on Driver-level phone fields; conflict report is resolved.

## 5. API contract changes

Proposed route grouping (final names must match existing API conventions):

- Public identity: send/verify mobile OTP; send/verify email OTP; Google ID-token exchange.
- Session: refresh, logout, current session, revoke session(s).
- Staff: sign-in only; no public registration endpoint.
- Admin-only staff provisioning: create/invite staff, assign role, suspend/revoke membership.

For all authentication responses:
- Never return raw OTP, password hash, encrypted identity fields, blind indexes, or refresh-token hashes.
- Return tokens only after identity, user status, membership status, role, and organization checks.
- Use consistent generic failure messages where account enumeration is a concern.
- Apply request validation and throttling at controller and service boundaries.

## 6. Frontend work

- Parent app: mobile OTP registration/login; email OTP and Google sign-in; verified mobile onboarding gate for email-first.
- Driver app: mobile OTP login/registration; email identity support if enabled; driver verification remains a separate workflow.
- Admin Panel: remove public staff registration and password mode; allow only approved staff sign-in; show clear denial for unprovisioned staff without revealing account existence.
- All apps: handle expired OTP, resend cooldown, session expiry, refresh failure, logout, and 2FA challenge consistently.
- Do not store refresh tokens in insecure browser storage; follow the existing platform secure-storage design.

## 7. Test matrix

| Scenario | Expected result |
|---|---|
| New Parent mobile + valid OTP | Parent account and permitted membership created |
| Existing Parent verified mobile + valid OTP | Existing account signs in |
| New Driver mobile + valid OTP | Driver account created; profile starts in required verification state |
| Unknown staff mobile + valid OTP | Denied; no user or staff membership created |
| Existing staff without active membership | Denied |
| Parent attempts staff role in request | Rejected or safely ignored; no privilege elevation |
| Verified Google email | Correct account signs in or eligible public account is created |
| Unverified Google email / invalid token | Denied |
| Email-first account without verified mobile | Onboarding incomplete; restricted from required transport actions |
| Email already owned by another account | Conflict; no auto-merge |
| OTP expired, replayed, or over attempt limit | Denied |
| Concurrent OTP verification | Exactly one successful consumption |
| Refresh token replay/reuse | Old session rejected and rotation policy enforced |
| Revoked user or membership | New session denied |
| Multiple memberships | Explicit, authorized organization context required |
| 2FA enabled | First factor followed by valid TOTP/backup-code challenge |

## 8. Deployment and rollback

1. Verify backup and restore procedure.
2. Deploy additive schema migration first.
3. Deploy backend supporting old and new identity records.
4. Deploy Parent, Driver, and Admin clients in a coordinated sequence.
5. Monitor auth success/failure, OTP delivery, throttling, account conflicts, staff denials, refresh failures, and 2FA completion.
6. Keep legacy password and Driver phone fields until the compatibility window closes.
7. Remove deprecated fields only in separate reviewed migrations.

Rollback must not delete newly verified identities or invalidate all sessions unexpectedly. Prefer rolling back application behavior while retaining additive columns/tables. Destructive cleanup is a later, separately approved operation.

## 9. Definition of done

- Passwordless Parent/Guardian and Driver flows pass end-to-end tests.
- Email-first and mobile-first onboarding both work with explicit verification.
- Staff cannot self-register or self-assign roles.
- No unverified identity can be used as a login identity.
- Session rotation, revocation, logout, and 2FA tests pass.
- Driver phone conflicts are reconciled and legacy references removed before column deletion.
- All migrations are tested against a production-like database snapshot.
- Live deployed schema and migration history are verified.
- Security review and operational handover are complete.

## 10. Current execution boundary

This document is an implementation plan based on repository source inspection. It does not claim that the plan has been implemented, that migrations have run, or that the deployed database matches the repository. The next engineering action is Phase A discovery and preflight, not a production schema change.


## 11. Phase A — verified source-code findings (2026-12-30)

The following findings were confirmed by re-reading the current `main` branch files. They are repository findings, not live-database findings.

### 11.1 Blocking issues confirmed

- `User.emailEncrypted`, `emailBlindIndex`, and `passwordHash` are currently required in the Prisma `User` model. Mobile-only users cannot be represented cleanly without a staged schema and application change.
- `POST /auth/login` still accepts email and password. `LoginDto` requires both.
- `POST /auth/otp/send` and `POST /auth/otp/verify` accept role values including `ORG_ADMIN` and `SUPPORT_AGENT`.
- `verifyOtp()` creates a user and active organization membership using the requested role when the phone is not found. Therefore an unknown phone can currently create a staff-role membership if the endpoint accepts that role.
- `loginWithGoogle()` also accepts a requested role and creates an active membership for a new user. Its non-production fallback accepts a plain email without a Google ID token. This fallback must never be available in production or treated as verified email.
- `sendOtp()` currently uses the service's debug OTP value and creates an OTP challenge, but the inspected method does not show an SMS provider delivery call. Delivery integration and production OTP generation must be verified separately.
- OTP verification currently finds the latest unconsumed, unexpired challenge by destination only. It does not visibly bind verification to a requested purpose/channel, and the read-then-update consumption is not atomic. Attempt count is incremented, but an enforced maximum is not visible in the inspected method.
- The controller Swagger summary explicitly documents a common non-production debug OTP. Ensure this behavior is impossible in production and remove misleading public API documentation before release.
- `updateProfile()` writes email and phone blind indexes directly without verification timestamps or a verification challenge. Under the target design, changing an identity must not make it login-eligible until ownership is verified.
- `getProfile()` decrypts `emailEncrypted` unconditionally. Making email nullable requires null-safe reads in this and every other consumer.
- `updateProfile()` still supports password changes and requires `passwordHash`; passwordless cutover must cover profile DTOs, service methods, frontend callers, tests, seeds and any admin workflows.
- `restoreLocalSession()` accepts a requested role and selects a session based on that role. Although guarded to non-production loopback, it needs explicit test coverage and must remain impossible to activate in production.

### 11.2 Existing useful foundations

- `OrganizationMembership` already carries organization, role and status and has a unique organization/user constraint.
- `Session` already stores hashed refresh tokens, expiry, revocation and replacement linkage.
- `OtpChallenge` already stores purpose, channel, destination blind index, code hash, expiry, consumption and attempt count.
- `AuditEvent` and the audit service are available for authentication outcomes.
- The auth service already validates Google ID tokens against configured audiences in production and checks the verified-email claim condition before using the email. Preserve server-side token validation.

### 11.3 Required Phase A follow-up inventory

Before writing migrations or changing behavior, inspect and record:

1. All references to `passwordHash`, `emailEncrypted`, `emailBlindIndex`, `phoneEncrypted`, and `phoneBlindIndex` across the complete repository, including generated/shared types, seeds, fixtures, jobs and all client applications.
2. All DTOs and frontend request payloads that send `role` to OTP and Google endpoints.
3. Every call site for `/auth/login`, `/auth/otp/send`, `/auth/otp/verify`, `/auth/google`, `/auth/profile`, and local session restore.
4. The complete migration chain and production `_prisma_migrations` state, plus null/duplicate/conflicting identity counts from a read-only live DB inspection.
5. Whether SMS delivery, email delivery, provider credentials, rate limiting, and OTP throttling are implemented elsewhere in the repository or deployment.

### 11.4 Phase A decision

Do not start a destructive or nullable-column migration yet. First complete the repository-wide reference inventory and obtain a read-only production database report. The immediate highest-priority security fix is to prevent public OTP and Google endpoints from creating privileged staff memberships; this must be addressed before enabling those endpoints for staff sign-in.


## 12. Schema-only work completed (2026-12-30)

Per the instruction to work on repository schemas only and not access any database:

- Added `UserIdentityType` (`EMAIL`, `PHONE`) to the Prisma schema.
- Added `UserIdentity` with encrypted identity value, blind index, nullable verification timestamp, primary marker, user relation, unique identity constraint and lookup index.
- Added additive SQL migration `20261230000000_user_identity_registry`.
- Retained all existing User email/phone/password columns and Driver phone columns to avoid breaking current application code before the service/client migration is implemented.
- Did not inspect, connect to, query, or modify any database.
- Did not modify backend authentication service, API DTOs, controllers, or frontend code.

### Schema-only validation still required

Before deployment, run Prisma schema validation and migration diff checks in a development environment, inspect the generated SQL, and test migration apply/rollback against a disposable database. This repository change does not prove that the migration has been applied or that the live schema matches.


## 13. Identity and OTP schema review completed (2026-12-30)

Both requested structures have now been reviewed and updated in the repository schema:

- Identity registry: verification method and last-used timestamp added.
- OTP challenge: typed purpose and channel, attempt ceiling, lock/supersede state, resend cooldown timestamp, privacy-preserving request hashes, and purpose/channel-scoped active lookup index added.
- Existing `otp_challenges` table is reused. No duplicate OTP table was introduced.
- Added migration `20261230010000_identity_otp_hardening` after the identity registry migration.
- The original user and driver phone/email/password columns remain in place for compatibility.

### Service behavior required later

The API must accept the exact OTP challenge ID when verifying. It must not search for the latest challenge by destination alone. Challenge consumption must be atomic, and verification must enforce purpose, channel, destination, expiry, attempt limit, lock and supersede state. Resend must invalidate the previous challenge and enforce the cooldown. Identity verification timestamps/methods are written only after successful proof.

No database was accessed and neither migration was executed. No authentication service or frontend code was changed in this schema-only stage.


## 14. Staff provisioning, identity linking and recovery schema (2026-12-30)

Added three schema models and an additive migration:
- `StaffInvitation`: administrator-issued, recipient-bound, hashed-token invitations; role allowlist excludes platform admin, driver and guardian.
- `IdentityLinkRequest`: pending verified addition of an email or mobile identity; does not auto-merge accounts.
- `AccountRecoveryRequest`: hashed one-time recovery token, expiry, attempt limit and lifecycle status.

Existing `OrganizationMembership`, `UserIdentity`, and `OtpChallenge` are reused. Invitation acceptance must atomically provision membership from the stored invitation role after verifying the invited identity. Recovery must not reveal account existence and must invalidate or revoke sessions according to policy.

No database was accessed. The migration was authored only and has not been executed. No API or frontend code was changed. Prisma CLI validation and migration testing remain outstanding.


## 15. Driver phone and role-permission schema review (2026-12-30)

Added a permission catalogue and role mapping migration using the existing `OrganizationRole` enum and `OrganizationMembership`; no parallel staff-role assignment table was introduced. Initial mappings are seeded for organization admin, transport coordinator, safety reviewer and support agent. Platform-admin authorization remains a separate platform-scope concern.

Driver phone duplication was reviewed. `User` / verified `UserIdentity` are the canonical account identity; nullable `Driver.phoneEncrypted` and `Driver.phoneBlindIndex` remain for compatibility. They must not be dropped until all code paths and existing records have been audited and reconciled. No data backfill was attempted.

No database was accessed and no migration was executed. No backend or frontend code was changed. Prisma CLI validation and migration testing remain outstanding.


## 16. Passwordless transition and session/device security schema review (2026-12-30)

### Passwordless compatibility decision

The current `User.passwordHash` remains required in Prisma and in the existing foundation migration, and the inspected API login service still verifies it for email/password login. OTP-created users currently receive a generated opaque password hash. Therefore, this schema-only stage must not make the column nullable or drop it. Doing so before application code and all call sites are migrated would break login, profile updates, tests, or deployment compatibility.

Target transition:
1. Implement and test verified email OTP and phone OTP as first-factor login paths.
2. Remove password login UI/API and password update/reset paths only after client and service migration.
3. Audit every `passwordHash` read/write and test fixture, plus any external integration.
4. Backfill/confirm all accounts have at least one verified usable identity and recovery path.
5. In a later migration, make `passwordHash` nullable, deploy compatible code, then remove the column only after a separate deprecation window and dependency audit.

Two-factor TOTP remains an optional additional factor and is not the same as first-factor OTP login.

### Session security additions

The `Session` model now includes optional device ID/name/platform, last-seen timestamp, revocation reason, and privacy-preserving IP/user-agent hashes. Existing refresh-token hash uniqueness, expiry, revocation and replacement chain remain.

API requirements:
- Generate high-entropy refresh tokens; persist only a cryptographic hash.
- Rotate refresh tokens atomically; reject replay and revoke the affected session/token family according to policy.
- Enforce expiry and revoked state on every refresh.
- Update lastSeenAt on authenticated activity with throttling.
- Revoke one device session or all user sessions on security-sensitive recovery/account compromise.
- Treat IP/user-agent as risk signals, not stable identity. Store hashes only where sufficient; never log raw credentials or tokens.
- Ensure logout revokes the server-side session and associated refresh token.

### Device token additions

The `DeviceToken` model now has optional tokenHash, tokenEncrypted, deviceId, lastSeenAt and revokedAt, and a User relation. The legacy raw `token` column remains for compatibility. Before switching push delivery to encrypted storage, audit provider requirements and all registration/send/delete paths. Then migrate tokens with encryption, stop returning/logging raw tokens, and remove the legacy column only after all code paths are updated.

### Validation boundary

Schema and migration files were committed only. No database was accessed and no migration was executed. Prisma CLI validation, migration-chain testing against a disposable PostgreSQL instance, and application integration tests remain required.


### Migration-chain audit note (2026-12-30)

The session migration's new DeviceToken-to-User foreign key is added as `NOT VALID` so existing legacy rows are not rejected during constraint creation. PostgreSQL still enforces the constraint for new/updated rows; a later data audit must resolve any pre-existing orphaned user IDs and then run `VALIDATE CONSTRAINT`.

**Migration dependency verified:** `device_tokens` is created by `services/api/prisma/migrations/20261219040000_notifications/migration.sql`, before `20261230040000_session_device_security`. The creation migration defines `userId` as required but does not add a User foreign key; the later security migration adds that FK as `NOT VALID`, so new/updated rows are checked while existing rows still require an orphan audit followed by `VALIDATE CONSTRAINT`. Before applying the security migration, confirm the deployment has applied the notifications migration. Also audit existing DeviceToken rows and push-token consumers before switching to encrypted token storage or removing the legacy raw token column.
