# KID-T Database Schema Audit — 2026-12-30

## Scope and safety boundary

This is a repository-source audit only. No Render, local, staging, or production database was accessed. No migration was executed. This report describes the GitHub `main` branch source as inspected on 2026-12-30; it does not claim that the deployed database matches it.

## Inventory reviewed

- Prisma schema: `services/api/prisma/schema.prisma` (1,481 lines).
- Prisma migration directory: 20 migration folders, including the five authentication/security migrations dated 2026-12-30.
- API package scripts and Prisma version declaration.
- Prisma seed script.
- Existing authentication implementation plan and schema documentation.

## Schema domains represented in Prisma

1. Organization and membership: `Organization`, `OrganizationMembership`, `OrganizationRole`, `MembershipStatus`.
2. User identity and authentication: `User`, `UserIdentity`, `OtpChallenge`, `Session`, `DeviceToken`, `AuditEvent`.
3. Staff access: `StaffInvitation`, `Permission`, `OrganizationRolePermission`.
4. Identity lifecycle: `IdentityLinkRequest`, `AccountRecoveryRequest`.
5. Parent/child and guardian relationships: `ParentProfile`, `Child`, `GuardianChild`, `Address`, and related assignments.
6. Driver, vehicle, route and journey operations.
7. Journey events, location samples, pickup/drop, incidents and manual confirmation.
8. Recurring rides, referrals and rewards.
9. Notifications, support, integrations, subscriptions and payments.

## Confirmed migration-chain risks

### A. OTP purpose enum conversion can fail

The existing OTP table migration defines the purpose values as `REGISTER`, `LOGIN`, `PHONE_CHANGE`, and `ACCOUNT_RECOVERY`. The new `OtpChallengePurpose` enum contains `REGISTER`, `LOGIN`, `EMAIL_VERIFY`, `PHONE_VERIFY`, `IDENTITY_LINK`, and `ACCOUNT_RECOVERY`, but omits `PHONE_CHANGE`.

The migration converts every existing `otp_challenges.purpose` value to the new enum. If even one retained row has `PHONE_CHANGE`, the cast fails. Do not run this migration until the compatibility decision is made. Preferred safe approach: preserve `PHONE_CHANGE` as a supported legacy enum value for the migration, then deprecate it in a later application-aware migration after all rows and code paths are reconciled.

### B. Duplicate migration timestamp prefix

Two migration folders use the same timestamp prefix `20261222020000`:
- `20261222020000_add_support_agent_role`
- `20261222020000_driver_trip_summaries`

Their full names sort deterministically, but timestamp collision is confusing for migration history and tooling. Because migration folders may already have been applied in some environments, do not rename either folder blindly. Establish whether either has been deployed; if neither has, rename one to a unique later timestamp and update references. If either has been deployed, preserve the existing folder name and record the collision as historical.

### C. Device token legacy-to-secure transition is incomplete by design

The existing notifications migration stores a required raw `device_tokens.token` and has a unique index on it. The new migration adds nullable `tokenHash` and `tokenEncrypted`, plus a second unique index on `tokenHash`. This is a safe additive starting point, but it is not a completed token-storage transition. Application code must dual-write or backfill safely, verify push delivery, then stop using the raw token before a later drop migration. No raw token should be copied into logs or documentation.

### D. User email remains mandatory

The foundation migration and current Prisma model require `users.emailEncrypted` and `users.emailBlindIndex`. Therefore the new identity registry does not yet enable mobile-only account creation. Keep these columns until API, seed, tests and every client consumer are updated; then use a staged nullable/backfill/constraint migration. Do not simply make the fields nullable without auditing all consumers.

### E. Role/permission schema needs authorization and tenant-scope verification

The permission catalogue maps global enum roles to permissions, while actual membership is organization-scoped. This can work, but every authorization check must resolve the active membership for the requested organization and must not trust role/permission claims sent by clients. `PLATFORM_ADMIN` must be handled by a separate platform-level policy, not accidentally granted organization-wide permissions by the seeded catalogue.

### F. Identity primary flag semantics need explicit policy

The SQL migration enforces at most one primary identity per user and identity type (one primary email and one primary phone). That is a reasonable policy, but Prisma cannot express this partial unique index directly. Migration drift checks must account for this intentional SQL-only constraint, and application code must define how primary identity changes are serialized.

## Validation not yet performed

- Prisma CLI `validate` and `format`.
- Prisma migration diff against a disposable PostgreSQL database.
- Full migration replay from an empty disposable database.
- Prisma schema-to-SQL comparison for every model, field, enum, index and foreign key.
- API and client reference inventory for identity/password/device-token fields.
- Seed execution against a disposable database.
- CI workflow results for the current schema commit.

These checks cannot be truthfully marked passed from source inspection alone.

## Safe completion sequence

1. Resolve the OTP enum compatibility issue and duplicate timestamp policy.
2. Compare every Prisma model and enum with the ordered SQL migration chain.
3. Correct missing or mismatched columns, defaults, indexes, unique constraints and foreign keys using additive migrations where possible.
4. Review tenant-boundary integrity for organization-owned records and cross-organization references.
5. Review identity, OTP, staff invitation, recovery, permission, session and push-token constraints.
6. Audit seed data and all API/client references before any nullable or destructive transition.
7. Run Prisma validation, format check, migration replay and generated-client checks in a disposable environment.
8. Update the complete schema documentation with final table/field purposes and migration instructions.
9. Report completion only after the repository checks above have actually passed.

## Current conclusion

The repository contains a broad schema covering the major KID-T domains, but the schema/migration set is not yet proven complete or deployment-safe. The OTP enum conversion is a concrete migration blocker. No database was accessed or changed as part of this audit.
