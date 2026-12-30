# KID-T Authentication Engineering Specification

**Owner:** Authentication Engineering (separate workstream)  
**Repository:** `Ashok-Nanda/kid-t`  
**Status:** Requirements specification; implementation must be validated against current API, Prisma schema, migrations, and deployed database.

## 1. Scope and ownership

Authentication is a separate engineering workstream. The engineer assigned to this workstream owns the authentication design, implementation, tests, migration plan, security review, and operational handover. Keep authentication-specific decisions and tasks in this document and do not mix them into unrelated transport, journey, or landing-page implementation.

The authentication engineer must coordinate schema changes with the database owner and API/mobile/web engineers. This document does not authorize production schema changes by itself.

## 2. Product rules confirmed by the owner

1. Authentication is passwordless; there is no password entry in the intended user experience.
2. Parent and Driver apps use one identity-entry screen. A verified existing identity signs in; a new verified identity enters registration/onboarding.
3. Admin/staff panel has sign-in only. There is no public staff registration. An authorized administrator provisions staff accounts and grants access.
4. A person may sign in with a mobile number or email address, subject to verification.
5. The account holder's mobile number is the Parent/Guardian's or Driver's own number. It is not the child's number.
6. The account-holder mobile number is stored on the canonical `users` record, not duplicated in `children`.
7. Mobile-first onboarding: after mobile OTP sign-in, offer email as an optional contact detail. Saving it without verification does not make it a verified login identity. Verify it before enabling email sign-in.
8. Email-first onboarding: after email OTP sign-in, collect the account holder's mobile number as a required onboarding item, send SMS OTP, and save it only after successful verification.
9. When a parent adds a child, if the parent's account mobile is already verified, do not ask for it again. If missing, collect and verify the Parent/Guardian's own mobile before completing the required onboarding step. Never request the child's mobile as the parent's account contact.
10. Drivers follow the same account-holder identity rule for their own mobile.
11. If an email or mobile is already linked to another account, do not silently overwrite, merge, or transfer it. Use an audited recovery/account-linking process.
12. Existing password hashes and endpoints must not be dropped until all code and data dependencies are assessed and the passwordless migration is safely deployed.

## 3. Separate authentication responsibilities

### Authentication engineer

- Owns OTP issue/verify, identity resolution, account creation, sign-in, session refresh/rotation, logout, account linking, staff access checks, rate limiting, audit events, and security tests.
- Documents API contracts and state transitions.
- Reviews encryption, blind-index lookup, replay prevention, brute-force protections, and privacy-safe error responses.
- Maintains backward-compatible migrations and rollback/forward-fix instructions.
- Reports actual test/build results; never marks an unrun check as passed.

### Database engineer

- Owns Prisma model and migration integrity.
- Confirms encrypted contact fields and blind-index uniqueness.
- Confirms constraints and migration ordering.
- Does not independently change authentication behavior without coordination.

### App engineers

- Parent/Driver apps implement the single identity-entry screen and onboarding prompts.
- Admin panel implements sign-in only and hides/removes public sign-up.
- Apps must not treat an unverified email as a login credential.

## 4. Required flows

### 4.1 Mobile-first Parent/Driver

1. Normalize the submitted phone number to E.164.
2. Issue an SMS OTP with purpose-specific challenge and rate limits.
3. Verify OTP once; enforce expiry and attempt limits.
4. Resolve account by phone blind index.
5. Existing account: sign in and create/rotate a session.
6. New account: create the user only after successful verification, then start the correct Parent or Driver onboarding path.
7. Offer optional email entry. Save as unverified contact only if product permits; email login remains disabled until verified.
8. When email verification is requested, issue an email OTP and set verified state only after successful verification.

### 4.2 Email-first Parent/Driver

1. Normalize email and issue an email OTP.
2. Verify OTP and resolve account using the verified email blind index.
3. Existing account: sign in. New account: create the account only after verification.
4. If the account has no verified mobile, require the account holder's mobile during onboarding.
5. Issue SMS OTP; save encrypted phone and phone blind index only after successful verification.
6. If the phone blind index is already associated with a different account, stop and route to recovery. Never auto-merge.

### 4.3 Child onboarding

1. Require authenticated Parent/Guardian access to the child.
2. Check the guardian account's verified phone.
3. If absent, collect the guardian's own number and verify by SMS.
4. Store the phone on `users` only.
5. Create `children` and the guardian-child relationship.
6. Do not add guardian phone to the child row.

### 4.4 Admin/staff panel

1. No public registration route, endpoint, or UI.
2. Admin provisions a staff account and assigns an authorized organization role.
3. Staff signs in with an allowed verified identity and OTP.
4. Backend validates active account, active organization membership, and permitted staff role on every protected request.
5. Unknown or non-staff identities receive a privacy-safe unauthorized response.
6. Revoked/suspended membership must prevent access and refresh.
7. Role and membership changes are audit logged.

## 5. Data and security requirements

- Current project uses encrypted contact fields and keyed blind indexes; preserve this approach and never query encrypted values directly.
- OTPs must be hashed/securely verifiable, single-use, purpose-bound, and short-lived.
- Apply resend cooldowns, per-destination/account/IP/device rate limits, attempt limits, and abuse monitoring.
- Do not log OTP, raw refresh tokens, secrets, backup codes, or decrypted sensitive PII.
- Refresh tokens must be hashed at rest, rotated, and revocable.
- Use generic public errors that do not disclose whether an email/phone is registered.
- Account linking requires authenticated ownership of the existing account and verification of the new identity.
- If a contact identity belongs to another user, do not move it automatically.
- Use audit events for sign-in success/failure, OTP outcomes, identity changes, staff provisioning, role changes, and session revocation.
- Protect child, guardian, and driver data with server-side authorization; UI visibility is not authorization.

## 6. API contract checklist

The engineer must inspect existing route naming before finalizing endpoints. At minimum, provide equivalent operations for:

- Request OTP: channel, normalized destination, purpose.
- Verify OTP: challenge reference and code; return authenticated session or short-lived verified onboarding token.
- Complete Parent/Driver onboarding.
- Add/verify optional email.
- Add/verify required mobile.
- Refresh session with rotation.
- Logout current session and revoke sessions where supported.
- Admin provision staff and assign/revoke role (admin-only).
- Admin/staff sign-in using the approved identity flow.
- Account recovery/linking for identity conflicts.

Never trust a client-provided role to grant authorization. Role comes from server-side membership/authorization data.

## 7. Existing repository findings to verify before implementation

The repository's current Prisma schema and migration history already show:
- `users` has encrypted email, email blind index, encrypted phone, optional phone blind index, and a required `passwordHash`.
- `users.emailEncrypted` and `emailBlindIndex` are currently required in the Prisma model.
- `organization_memberships` assigns organization roles such as platform admin, organization admin, transport coordinator, safety reviewer, support agent, driver, and guardian.
- `sessions` stores refresh-token hashes, expiry, revocation, and replacement-session linkage.
- `otp_challenges` exists in the current schema/catalogue.
- `drivers` also has phone-related fields, so the proposed single-source-of-truth rule needs a deliberate migration and compatibility review before removing or deprecating driver phone fields.
- `parent_profiles` exists separately from `users`.
- `guardian_children` links users to children.
- A two-factor migration adds 2FA fields; determine how this relates to the intended OTP login rather than assuming it is the same flow.

These are repository-source findings, not proof of the deployed production database state. Confirm deployed schema using a safe read-only database inspection before any migration.

## 8. Required engineering deliverables

1. Current authentication flow diagram (as implemented).
2. Target passwordless flow diagram.
3. API request/response contract and error-state matrix.
4. Current-vs-target Prisma/database field mapping.
5. Migration plan for required/optional email, phone blind index, driver phone fields, and passwordHash.
6. Test suite for new/existing mobile, new/existing email, cross-account identity conflict, optional email, mandatory mobile onboarding, child creation, staff-only access, revoked membership, OTP expiry/replay/rate limiting, and refresh rotation.
7. Security review and deployment/rollback plan.
8. Handover notes for parent app, driver app, and admin panel engineers.

## 9. Definition of done

- No public staff sign-up exists.
- Parent/Driver identity entry correctly distinguishes verified existing account from new verified identity.
- Mobile and email are verified before being used as login identities.
- Email-first onboarding requires the account holder's verified mobile.
- Mobile-first onboarding allows optional email, but unverified email cannot be used to sign in.
- Parent/Guardian and Driver mobile belong to the user account; child does not store the account-holder phone.
- Duplicate identity conflicts never auto-merge accounts.
- Passwordless flow works end-to-end; legacy passwordHash removal is only done after dependency and migration checks.
- Sessions, audit logs, abuse controls, and server-side authorization are tested.
- All relevant tests and builds are run and results recorded accurately.


## 10. Authentication implementation audit — repository source checked 2026-12-30

Files inspected on `main`: `services/api/src/modules/auth/auth.controller.ts`, `auth.service.ts`, `dto/login.dto.ts`, `services/api/prisma/schema.prisma`, and `apps/admin-panel/frontend/src/features/panel/layout/AuthScreen.tsx`.

### Current behavior observed in source

- API exposes `POST /auth/login` with email/password, `POST /auth/otp/send`, `POST /auth/otp/verify`, and `POST /auth/google`, plus refresh, logout, profile, session, and 2FA routes.
- Password login verifies `User.passwordHash` using the password crypto service.
- Phone OTP lookup uses `User.phoneBlindIndex`. If no user is found, OTP verification creates a new user, creates an active organization membership using the requested role, and provisions the corresponding profile. This is an automatic sign-up path.
- Google login verifies a Google ID token in production and requires a verified Google email. In non-production, an email-only fallback is accepted. If no matching user exists, it creates a user and active membership.
- The Admin Panel `AuthScreen.tsx` currently offers both Mobile OTP and Email & Password modes. Its OTP flow displays a message that a new number will create an account as the requested staff role. This directly conflicts with the agreed staff-only, no-public-sign-up policy.
- The Admin Panel chooses a requested role from the active panel (support or organization admin), but the backend must not trust a client-selected role to provision staff access.
- `twoFactorEnabled` and TOTP/backup-code routes are additional second-factor functionality; they are not the same as first-factor email/SMS OTP sign-in.
- `Session` already stores a refresh-token hash, expiry, revocation, and replacement-session link.

### Required changes mapped to the confirmed requirements

| Area | Current repository behavior | Required target |
|---|---|---|
| Admin panel | Password mode and OTP mode; OTP path can auto-create a user/membership | Sign-in only; no public staff account creation; reject unknown/non-staff identities |
| Staff provisioning | OTP verify may create a membership from requested role | Admin-only provisioning and role assignment; backend checks existing active membership |
| Parent/Driver mobile | Phone OTP auto-creates account when unknown | Keep verified phone-first registration for Parent/Driver only |
| Email-first | Google login can create a user; email field is currently required in schema | Support verified email-first account creation/sign-in, then require and verify account-holder mobile during onboarding |
| Optional email after phone login | Schema requires email and Google path treats it as identity | Permit optional email contact; do not allow email login until verified |
| Password | Password endpoint, DTO, UI, service and required DB hash exist | Remove password UX/API dependency in a staged migration; do not drop hash until compatibility checks and migration complete |
| Parent/Guardian phone | User phone exists, nullable and unique blind index | Canonical verified account-holder phone in `users`; child never stores it |
| Driver phone | Duplicate phone encrypted/blind-index fields exist on `drivers` | Backfill/reconcile with `users`; make `users` canonical; deprecate driver duplicate only after all queries are migrated |
| Email/phone verification | No explicit verified-at fields in inspected User model | Add explicit verification state/timestamps and enforce verified-only login identities |
| OTP | Existing OTP challenge with hash, expiry, consumed time and attempt count | Reuse; add purpose-specific checks, resend cooldowns, attempt/rate limits, and audit coverage |
| Session | Refresh-token hash and rotation fields exist | Reuse and test rotation/revocation across roles |

### High-priority security/design issues to resolve

1. Prevent OTP verification from creating `ORG_ADMIN` or `SUPPORT_AGENT` memberships based on a client-supplied role. Staff creation must be a separate protected admin operation.
2. Remove the Admin Panel's “new staff user will be created” path and password mode only as part of a coordinated frontend/backend release.
3. Review role resolution for users with multiple memberships; do not simply use the first active membership when organization/role context is ambiguous.
4. Enforce verified identity status before issuing sessions and before identity lookup can authenticate an account.
5. Add OTP rate limiting, resend throttling, challenge purpose binding, and atomic single-use consumption. The inspected service increments attempts but a full abuse-control review remains necessary.
6. Review the non-production email-only Google fallback and ensure it cannot be enabled in production.
7. Keep TOTP second factor distinct from OTP delivery used for login.
8. Check whether a verified phone or email already belongs to another account before linking; never auto-merge.

### Audit boundary

This is a source-code audit of the named files on GitHub `main`. It is not a runtime test, deployment inspection, or live PostgreSQL verification. No application code or database migration was changed in this audit update.
