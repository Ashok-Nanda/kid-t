# KID-T Database Schema Structure

**Repository:** `Ashok-Nanda/kid-t`  
**Source of truth:** `services/api/prisma/schema.prisma`  
**Database:** PostgreSQL; PostGIS is used for geographic queries when enabled.  
**Document status:** Design and implementation inventory of the current Prisma schema. This document is not a claim that the live database has been migrated or validated.

## 1. Architecture principles

1. **One account, multiple identities.** `User` is the account record. `UserIdentity` stores separately verified email and phone identities. Identity values are encrypted at the application layer; exact-match lookup uses keyed blind indexes.
2. **Organization-scoped access.** A user receives organization access through `OrganizationMembership`. A role is not trusted from a client request; the API resolves active membership for the organization being accessed.
3. **Explicit authentication lifecycle.** OTP challenges are purpose- and channel-scoped. Sessions store refresh-token hashes, expiry and revocation state. Recovery and invitation tokens are stored as hashes.
4. **Separate account and operational profiles.** A user account is distinct from a parent profile, driver profile, child record, vehicle, route and journey.
5. **Auditable safety operations.** Pickup/drop events, location samples, incidents, notifications and administrative actions are stored as separate records.
6. **Tenant boundaries.** Organization-owned records carry `organizationId`. API authorization and database relationships must prevent cross-organization references; the presence of an `organizationId` column alone is not sufficient.
7. **Additive migration strategy.** Keep legacy columns while application and client consumers are migrated. Do not drop or make required fields nullable until dependency and data audits are complete.

## 2. Table groups and relationships

### A. Organization, account and access control

| Table | Responsibility | Key relationship |
|---|---|---|
| `organizations` | Tenant/operator account, slug, timezone and status | Parent of memberships and operational records |
| `users` | Global login account and basic profile | One user can join many organizations |
| `user_identities` | Verified email/phone identity registry | Many identities belong to one user |
| `organization_memberships` | User's role and status in an organization | Unique organization + user |
| `permissions` | Permission catalogue | Referenced by role mappings |
| `organization_role_permissions` | Role-to-permission mapping | Role + permission |
| `staff_invitations` | Admin-issued, recipient-bound staff invitation | Organization, inviter, recipient |
| `identity_link_requests` | Request to add/link another verified identity | User and requested identity |
| `account_recovery_requests` | One-time account recovery lifecycle | User |
| `sessions` | Refresh-token session and device lifecycle | User + organization |
| `audit_events` | Authentication and administrative audit trail | Optional organization and actor |

### B. Parent, child and guardian

| Table | Responsibility | Key relationship |
|---|---|---|
| `parent_profiles` | Parent-specific profile data | One profile per user |
| `children` | Child/student record within an organization | Organization |
| `guardian_children` | Guardian-to-child relationship, proof and verification | Guardian user + child |
| `addresses` | Saved parent/household locations | User + organization |
| `parent_driver_links` | Parent and driver relationship | Parent + driver |
| `driver_child_assignments` | Parent-authorized driver/child assignment | Parent + driver + child |
| `student_id_cards` | Child ID-card lifecycle and evidence | Child |
| `child_route_assignments` | Child's assigned route/stop | Child + route/stop |

### C. Driver and transport operations

| Table | Responsibility | Key relationship |
|---|---|---|
| `drivers` | Driver profile and verification state | User + organization |
| `driver_verifications` | Verification evidence and review history | Driver + reviewer |
| `vehicles` | Organization vehicle and capacity | Organization |
| `routes` | Named transport route | Organization |
| `route_stops` | Ordered route stops and coordinates | Route |
| `schedules` | Recurring route schedule | Route |
| `journeys` | Planned/published/active/completed trip | Route + driver + vehicle |
| `journey_passengers` | Children assigned to a journey | Journey + child |
| `location_samples` | Time-series GPS samples | Journey + driver |
| `pickup_drop_events` | Idempotent pickup/drop evidence | Journey + child + actor |
| `incidents` | Transport/safety incident and resolution | Organization + optional journey |
| `driver_roster_links` | Parent/driver roster authorization | Organization + parent + driver |
| `recurring_rides` | Recurring ride definition | Organization + route/driver/child context |
| `recurring_ride_events` | Events generated for recurring rides | Recurring ride |
| `manual_confirmation_requests` | Parent confirmation for manual pickup/drop | Ride + child + parent + driver |
| `driver_trip_summaries` | Completed-trip operational summary | Driver + route + optional recurring ride |
| `route_schedules` | Additional route timetable records | Organization + route |
| `daily_journey_runs` | Daily operational run | Organization + route/journey context |
| `journey_child_stops` | Child-specific stop progress | Journey run + child |
| `journey_events` | Event timeline for journey/child | Organization + journey + child + actor |

### D. Direct rides, referrals and rewards

| Table | Responsibility | Key relationship |
|---|---|---|
| `direct_rides` | One-off parent ride request and lifecycle | Organization + parent + driver/route context |
| `referrals` | Referral attribution and qualification | Organization + referrer/referred user |
| `referral_codes` | Unique referral code owned by a user | User |
| `reward_points_ledger` | Append-only credit/debit/reversal/expiry ledger | User + optional referral |

### E. Notifications, support, payments and integrations

| Table | Responsibility | Key relationship |
|---|---|---|
| `device_tokens` | Push token registration and device metadata | User + organization |
| `notifications` | User-facing notification record | Organization + recipient |
| `notification_deliveries` | Per-channel provider delivery attempts | Notification |
| `support_tickets` | Support case and assignment | Organization + creator + assignee |
| `support_ticket_messages` | Private ticket conversation and attachment key | Ticket + sender |
| `organization_integrations` | Organization provider configuration and encrypted secrets | Organization |
| `parent_subscriptions` | Parent's child-specific service subscription | Organization + parent + child |
| `payment_transactions` | Payment provider order/payment lifecycle | Organization + parent + child + optional subscription |

## 2A. Subscription collection, driver coin wallet and payout engines

The existing `parent_subscriptions` and `payment_transactions` cover the parent subscription and payment side. They do not, by themselves, represent driver earnings or bank withdrawals.

The proposed financial design separates three engines:

- **Subscription collection:** existing `parent_subscriptions` and `payment_transactions`.
- **Driver earnings and wallet:** proposed `subscription_driver_assignments`, `driver_earning_rules`, `driver_subscription_earnings`, `driver_wallets`, and `driver_wallet_ledger_entries`.
- **Bank payout:** proposed `driver_payout_methods`, `driver_payout_requests`, and `driver_payout_transfers`.

Coin conversion proposal: 1 coin = 1 paise. Example only: an admin rule of 1,100 coins per confirmed successful monthly subscription payment credits the eligible driver's wallet with ₹11.00. This is an admin-configured reward, not an assumed percentage of the parent's payment.

Only server-verified successful payments can create an earning. Each credit must be idempotent and atomic. Refunds/chargebacks use compensating ledger entries. Driver withdrawals reserve wallet balance and are completed only after provider-confirmed bank payout. The wallet ledger is append-only; integer paise and integer coins are used instead of floating-point money.

**These eight tables are proposed, not yet part of the executable Prisma schema or SQL migrations.** Driver eligibility, mid-period driver changes, refund recovery, withdrawal minimum/fees and approval policy must be finalized before implementation.

Detailed design: [KID-T Subscription, Driver Wallet and Payment Engines](KID-T-Subscription-Driver-Wallet-Payment-Engines.md).

## 3. Authentication and identity lifecycle

### User and identity separation

- `users`: stable internal account ID, display name, profile preferences, active state and legacy authentication fields.
- `user_identities`: identity type (`EMAIL` or `PHONE`), encrypted value, blind index, verification timestamp/method, primary marker and last-used timestamp.
- Only verified identities should be eligible for authentication.
- Identity linking must require proof of control of the new identity. Do not silently merge two existing accounts.
- The current required `users.emailEncrypted` / `emailBlindIndex` and `passwordHash` fields are compatibility fields. They must not be removed until API, clients, seeds, tests and stored data have been migrated and audited.

### OTP

`otp_challenges` should record:
- user reference where known;
- purpose and channel;
- destination blind index;
- code hash (never plaintext OTP);
- expiry and consumption timestamps;
- attempt count and maximum attempts;
- lock/supersede state and resend cooldown;
- privacy-preserving request/risk hashes.

Verification must use the exact challenge ID and atomically consume a valid challenge. It must check purpose, channel, destination, expiry, attempt limit, lock and supersede state. Resend must invalidate the previous challenge and enforce cooldown.

### Sessions and devices

- Store only a cryptographic hash of refresh tokens.
- Rotate refresh tokens atomically and reject replay.
- Enforce expiry and revocation on every refresh.
- Support per-device and all-device revocation.
- Treat IP and user-agent as risk signals, not identity proof.
- Device push-token encryption/hash migration must be completed before removing the legacy raw token field.

### Staff access and recovery

- Staff invitation must be initiated by an authorized organization administrator.
- Invitation token is high entropy and stored only as a hash; role is fixed on the invitation and cannot be selected by the accepting client.
- Invitation acceptance must verify the invited identity and atomically create/activate membership.
- Recovery responses must not reveal whether an account exists.
- Recovery token is single-use, hashed, expiring and attempt-limited; successful recovery should revoke sessions according to policy.

## 4. Authorization model

1. Authenticate the user.
2. Resolve the requested organization.
3. Load the user's active `OrganizationMembership` for that organization.
4. Resolve the membership role against `organization_role_permissions` and `permissions`.
5. Enforce resource ownership and organization scope on every query and mutation.
6. Record sensitive administrative and security outcomes in `audit_events`.

`PLATFORM_ADMIN` must use a separate platform-level authorization policy. It must not accidentally inherit organization-wide access through a normal organization role mapping.

## 5. Data protection rules

- Encrypt PII at the application layer using authenticated encryption; keep encryption keys outside the database.
- Use keyed HMAC blind indexes for exact-match identity lookup. Never use an ordinary unsalted hash for phone/email.
- Never log passwords, OTPs, refresh tokens, recovery tokens, invitation tokens, raw push tokens or decrypted PII.
- Store private object-storage keys for verification evidence; do not expose public object URLs for sensitive documents.
- Define retention and deletion policies for GPS samples, child data, audit logs, support attachments and payment records.
- Apply least-privilege access to child, guardian, driver-license and location data.

## 6. Current Prisma model inventory — scalar fields

The following is the scalar-field inventory from the current `schema.prisma`. Relation fields are intentionally omitted here; relationships are summarized above. Prisma attributes (primary keys, defaults, unique constraints and indexes) remain defined in the source schema.

### `Organization`
  - `id String @id @default(uuid())`
  - `slug String @unique`
  - `name String`
  - `timezone String @default("UTC")`
  - `status OrganizationStatus @default(ACTIVE)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `User`
  - `id String @id @default(uuid())`
  - `displayName String`
  - `emailEncrypted String`
  - `emailBlindIndex String @unique`
  - `phoneEncrypted String?`
  - `phoneBlindIndex String? @unique`
  - `avatarObjectKey String?`
  - `preferredLanguage String @default("en")`
  - `twoFactorEnabled Boolean @default(false)`
  - `twoFactorSecretEncrypted String?`
  - `twoFactorBackupCodesEncrypted String?`
  - `twoFactorEnabledAt DateTime?`
  - `lastLoginAt DateTime?`
  - `passwordHash String // Argon2id hash (never SHA-256)`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `UserIdentity`
  - `id String @id @default(uuid())`
  - `userId String`
  - `type UserIdentityType`
  - `encryptedValue String`
  - `blindIndex String`
  - `verifiedAt DateTime?`
  - `verificationMethod IdentityVerificationMethod?`
  - `lastUsedAt DateTime?`
  - `isPrimary Boolean @default(false)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Permission`
  - `id String @id @default(uuid())`
  - `code String @unique`
  - `description String`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `OrganizationRolePermission`
  - `id String @id @default(uuid())`
  - `role OrganizationRole`
  - `permissionId String`
  - `createdAt DateTime @default(now())`

### `OrganizationMembership`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `userId String`
  - `role OrganizationRole`
  - `status MembershipStatus @default(ACTIVE)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `StaffInvitation`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `invitedByUserId String`
  - `recipientType UserIdentityType`
  - `recipientBlindIndex String`
  - `role OrganizationRole`
  - `tokenHash String @unique`
  - `status StaffInvitationStatus @default(PENDING)`
  - `expiresAt DateTime`
  - `acceptedAt DateTime?`
  - `revokedAt DateTime?`
  - `acceptedByUserId String?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `IdentityLinkRequest`
  - `id String @id @default(uuid())`
  - `userId String`
  - `identityType UserIdentityType`
  - `encryptedValue String`
  - `blindIndex String`
  - `status IdentityLinkStatus @default(PENDING)`
  - `otpChallengeId String?`
  - `expiresAt DateTime`
  - `verifiedAt DateTime?`
  - `revokedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `AccountRecoveryRequest`
  - `id String @id @default(uuid())`
  - `userId String`
  - `tokenHash String @unique`
  - `status AccountRecoveryStatus @default(PENDING)`
  - `expiresAt DateTime`
  - `completedAt DateTime?`
  - `revokedAt DateTime?`
  - `attemptCount Int @default(0)`
  - `maxAttempts Int @default(5)`
  - `requestIpHash String?`
  - `requestDeviceHash String?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Session`
  - `id String @id @default(uuid())`
  - `userId String`
  - `organizationId String`
  - `refreshTokenHash String @unique`
  - `userAgent String?`
  - `ipAddress String?`
  - `expiresAt DateTime`
  - `revokedAt DateTime?`
  - `revokeReason String?`
  - `replacedBySessionId String?`
  - `deviceId String?`
  - `deviceName String?`
  - `platform String?`
  - `ipAddressHash String?`
  - `userAgentHash String?`
  - `lastSeenAt DateTime?`
  - `createdAt DateTime @default(now())`

### `AuditEvent`
  - `id String @id @default(uuid())`
  - `organizationId String?`
  - `actorUserId String?`
  - `actorRole OrganizationRole?`
  - `action String`
  - `resourceType String`
  - `resourceId String?`
  - `outcome AuditOutcome`
  - `metadata Json?`
  - `ipAddress String?`
  - `createdAt DateTime @default(now())`

### `Child`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `displayCode String`
  - `fullNameEncrypted String`
  - `gradeOrGroup String?`
  - `dateOfBirth DateTime? @db.Date`
  - `photoObjectKey String?`
  - `studentCardStatus String @default("NOT_ISSUED")`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `GuardianChild`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `guardianUserId String`
  - `childId String`
  - `relationship String`
  - `status GuardianLinkStatus @default(PENDING)`
  - `proofReference String?`
  - `verifiedByUserId String?`
  - `verifiedAt DateTime?`
  - `revokedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Driver`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `userId String`
  - `licenseNumberEncrypted String`
  - `displayName String?`
  - `phoneEncrypted String?`
  - `phoneBlindIndex String?`
  - `profilePhotoObjectKey String?`
  - `availabilityStatus String @default("OFFLINE")`
  - `verificationStatus DriverVerificationStatus @default(PENDING)`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `DriverVerification`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverId String`
  - `evidenceObjectKey String // Private object-storage key only (never public URL)`
  - `status DriverVerificationStatus @default(PENDING)`
  - `reviewerUserId String?`
  - `reviewNotes String?`
  - `reviewedAt DateTime?`
  - `expiresAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Vehicle`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverId String?`
  - `vehicleType String @default("AUTO_RICKSHAW")`
  - `make String?`
  - `model String?`
  - `color String?`
  - `registrationDocumentObjectKey String?`
  - `insuranceExpiry DateTime? @db.Date`
  - `permitExpiry DateTime? @db.Date`
  - `fitnessExpiry DateTime? @db.Date`
  - `registrationNumber String`
  - `capacity Int`
  - `status VehicleStatus @default(PENDING)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Route`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverId String?`
  - `code String`
  - `name String`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `RouteStop`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `routeId String`
  - `sequence Int`
  - `name String`
  - `latitude Float`
  - `longitude Float`
  - `geofenceRadiusMeters Float @default(50)`
  - `scheduledTime String?`
  - `stopType String @default("PICKUP_DROP")`
  - `estimatedArrivalOffsetMinutes Int?`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`

### `Schedule`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `routeId String`
  - `name String`
  - `daysOfWeek String[]`
  - `departureTimeUtc String`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Journey`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `routeId String`
  - `scheduleId String?`
  - `driverId String`
  - `vehicleId String`
  - `serviceDate DateTime`
  - `status JourneyStatus @default(PLANNED)`
  - `direction String @default("MORNING")`
  - `startedByUserId String?`
  - `lastLocationAt DateTime?`
  - `serviceTimezone String @default("Asia/Kolkata")`
  - `startedAt DateTime?`
  - `completedAt DateTime?`
  - `cancelledAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `JourneyPassenger`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `journeyId String`
  - `childId String`
  - `pickupStopId String?`
  - `dropStopId String?`
  - `createdAt DateTime @default(now())`

### `LocationSample`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `journeyId String`
  - `driverId String`
  - `latitude Float`
  - `longitude Float`
  - `accuracyMeters Float?`
  - `speedKmh Float?`
  - `headingDegrees Float?`
  - `source String @default("GPS")`
  - `recordedAt DateTime`
  - `createdAt DateTime @default(now())`

### `PickupDropEvent`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `journeyId String`
  - `childId String`
  - `stopId String?`
  - `actorUserId String`
  - `eventType PickupDropEventType`
  - `idempotencyKey String`
  - `notes String?`
  - `verificationMethod String?`
  - `verificationResult String @default("PENDING")`
  - `photoObjectKey String?`
  - `recordedAt DateTime`
  - `createdAt DateTime @default(now())`

### `Incident`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `journeyId String?`
  - `reportedByUserId String`
  - `category IncidentCategory`
  - `status IncidentStatus @default(OPEN)`
  - `summary String`
  - `resolutionNotes String?`
  - `resolvedByUserId String?`
  - `resolvedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `DeviceToken`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `userId String`
  - `platform String // ios | android | web`
  - `token String @unique // Legacy raw push token; replace with encrypted/hash storage after provider integration audit.`
  - `tokenHash String? @unique`
  - `tokenEncrypted String?`
  - `deviceId String?`
  - `lastSeenAt DateTime?`
  - `revokedAt DateTime?`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Notification`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `userId String`
  - `journeyId String?`
  - `eventType String`
  - `title String`
  - `body String // Must never contain child full names or precise GPS coordinates`
  - `readAt DateTime?`
  - `createdAt DateTime @default(now())`

### `DriverRosterLink`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `parentUserId String`
  - `childId String`
  - `studentIdCardCode String`
  - `driverId String`
  - `driverMobileNormalized String`
  - `status RosterLinkStatus @default(PENDING_DRIVER_ACCEPT)`
  - `routeId String?`
  - `pickupStopId String?`
  - `dropStopId String?`
  - `acceptedAt DateTime?`
  - `revokedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `RecurringRide`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverId String`
  - `routeId String`
  - `direction RecurringRideDirection`
  - `status RecurringRideStatus @default(ACTIVE)`
  - `latestLatitude Float?`
  - `latestLongitude Float?`
  - `latestSpeedKmh Float?`
  - `etaSecondsToNextStop Int?`
  - `countdownActive Boolean @default(false)`
  - `latestLocationAt DateTime?`
  - `startedAt DateTime @default(now())`
  - `completedAt DateTime?`
  - `updatedAt DateTime @updatedAt`

### `RecurringRideEvent`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `rideId String`
  - `childId String`
  - `studentIdCardCode String`
  - `eventType PickupDropEventType`
  - `onboardType String @default("ID_SCAN")`
  - `locationLabel String`
  - `recordedLatitude Float?`
  - `recordedLongitude Float?`
  - `recordedAt DateTime @default(now())`

### `ManualConfirmationRequest`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `rideId String`
  - `childId String`
  - `parentUserId String`
  - `driverId String`
  - `eventType PickupDropEventType`
  - `stopName String`
  - `latitude Float`
  - `longitude Float`
  - `status ConfirmationRequestStatus @default(PENDING)`
  - `respondedAt DateTime?`
  - `createdAt DateTime @default(now())`

### `DriverTripSummary`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverId String`
  - `routeId String`
  - `recurringRideId String? @unique`
  - `routeName String`
  - `direction RecurringRideDirection`
  - `status String @default("COMPLETED")`
  - `startedAt DateTime`
  - `completedAt DateTime`
  - `durationSeconds Int @default(0)`
  - `totalKids Int @default(0)`
  - `handledKids Int @default(0)`
  - `totalStops Int @default(0)`
  - `completedStops Int @default(0)`
  - `idScanCount Int @default(0)`
  - `manualConfirmCount Int @default(0)`
  - `studentSummaries Json`
  - `createdAt DateTime @default(now())`

### `Referral`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `referrerUserId String`
  - `referredUserId String? @unique`
  - `referralCodeId String?`
  - `referredName String`
  - `referredContactMasked String`
  - `status ReferralStatus @default(WAITING_FOR_SUBSCRIPTION)`
  - `pointsAwarded Int @default(0)`
  - `qualifiedAt DateTime?`
  - `subscribedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `DirectRide`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `parentUserId String`
  - `childId String`
  - `childDisplayCode String`
  - `pickupAddress String`
  - `dropoffAddress String`
  - `instructions String?`
  - `status DirectRideStatus @default(REQUESTED)`
  - `driverId String?`
  - `driverUserId String?`
  - `driverName String?`
  - `autoRegistration String?`
  - `pickupVerificationCode String`
  - `handoverVerificationCode String`
  - `failedPickupAttempts Int @default(0)`
  - `failedHandoverAttempts Int @default(0)`
  - `pickupConfirmedAt DateTime?`
  - `handoverConfirmedAt DateTime?`
  - `completedAt DateTime?`
  - `declinedByDriverIds String[] @default([])`
  - `latestLatitude Float?`
  - `latestLongitude Float?`
  - `latestAccuracyMeters Float?`
  - `latestLocationAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `ParentProfile`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `userId String @unique`
  - `fullNameEncrypted String`
  - `preferredLanguage String @default("en")`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `Address`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `ownerUserId String`
  - `label String`
  - `addressEncrypted String`
  - `landmarkEncrypted String?`
  - `latitude Float`
  - `longitude Float`
  - `isDefault Boolean @default(false)`
  - `isActive Boolean @default(true)`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `ParentDriverLink`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `parentUserId String`
  - `driverId String`
  - `status String @default("PENDING")`
  - `requestedAt DateTime @default(now())`
  - `respondedAt DateTime?`
  - `revokedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `DriverChildAssignment`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverId String`
  - `childId String`
  - `parentUserId String`
  - `parentDriverLinkId String?`
  - `status String @default("PENDING")`
  - `acceptedAt DateTime?`
  - `endedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `StudentIdCard`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `childId String`
  - `tokenHash String @unique`
  - `issuedAt DateTime @default(now())`
  - `expiresAt DateTime?`
  - `revokedAt DateTime?`
  - `status String @default("ACTIVE")`
  - `createdAt DateTime @default(now())`

### `RouteSchedule`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `routeId String`
  - `driverId String`
  - `direction String`
  - `daysOfWeek Int[] @db.SmallInt`
  - `departureLocalTime String`
  - `timezone String @default("Asia/Kolkata")`
  - `validFrom DateTime @db.Date`
  - `validUntil DateTime? @db.Date`
  - `status String @default("ACTIVE")`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `ChildRouteAssignment`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `driverChildAssignmentId String`
  - `routeId String`
  - `pickupStopId String`
  - `dropStopId String`
  - `direction String`
  - `validFrom DateTime @db.Date`
  - `validUntil DateTime? @db.Date`
  - `status String @default("ACTIVE")`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `DailyJourneyRun`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `routeScheduleId String`
  - `journeyId String @unique`
  - `serviceDate DateTime @db.Date`
  - `direction String`
  - `status String @default("PLANNED")`
  - `generatedAt DateTime @default(now())`

### `JourneyChildStop`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `journeyId String`
  - `childId String`
  - `childRouteAssignmentId String`
  - `pickupStopId String`
  - `dropStopId String`
  - `approachAlertSentAt DateTime?`
  - `countdownStartedAt DateTime?`
  - `pickupAt DateTime?`
  - `dropAt DateTime?`
  - `status String @default("WAITING")`

### `JourneyEvent`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `journeyId String`
  - `childId String?`
  - `actorUserId String?`
  - `eventType String`
  - `idempotencyKey String`
  - `payload Json @default("{}")`
  - `occurredAt DateTime`
  - `createdAt DateTime @default(now())`

### `NotificationDelivery`
  - `id String @id @default(uuid())`
  - `notificationId String`
  - `channel String`
  - `status String @default("PENDING")`
  - `providerMessageId String?`
  - `attemptCount Int @default(0)`
  - `lastErrorCode String?`
  - `nextAttemptAt DateTime?`
  - `sentAt DateTime?`
  - `deliveredAt DateTime?`
  - `createdAt DateTime @default(now())`

### `OtpChallenge`
  - `id String @id @default(uuid())`
  - `userId String?`
  - `purpose OtpChallengePurpose`
  - `channel OtpChannel`
  - `destinationBlindIndex String`
  - `codeHash String`
  - `expiresAt DateTime`
  - `consumedAt DateTime?`
  - `supersededAt DateTime?`
  - `lockedAt DateTime?`
  - `attemptCount Int @default(0)`
  - `maxAttempts Int @default(5)`
  - `resendAvailableAt DateTime?`
  - `requestIpHash String?`
  - `requestDeviceHash String?`
  - `createdAt DateTime @default(now())`

### `ReferralCode`
  - `id String @id @default(uuid())`
  - `ownerUserId String @unique`
  - `code String @unique`
  - `status String @default("ACTIVE")`
  - `createdAt DateTime @default(now())`

### `RewardPointsLedger`
  - `id String @id @default(uuid())`
  - `userId String`
  - `referralId String?`
  - `entryType String`
  - `points Int`
  - `reason String`
  - `idempotencyKey String @unique`
  - `createdAt DateTime @default(now())`

### `SupportTicket`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `createdByUserId String`
  - `assignedToUserId String?`
  - `journeyId String?`
  - `category String`
  - `priority String @default("NORMAL")`
  - `status String @default("OPEN")`
  - `subject String`
  - `descriptionEncrypted String`
  - `resolvedAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `SupportTicketMessage`
  - `id String @id @default(uuid())`
  - `ticketId String`
  - `senderUserId String`
  - `messageEncrypted String`
  - `attachmentObjectKey String?`
  - `createdAt DateTime @default(now())`

### `OrganizationIntegration`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `category String`
  - `provider String`
  - `mode String @default("SANDBOX")`
  - `isEnabled Boolean @default(false)`
  - `config Json @default("{}")`
  - `secretsEncrypted String?`
  - `updatedByUserId String?`
  - `lastTestedAt DateTime?`
  - `lastTestStatus String?`
  - `lastTestMessage String?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `ParentSubscription`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `parentUserId String`
  - `childId String`
  - `planCode String @default("MONTHLY_29")`
  - `amountInr Int @default(29)`
  - `status String @default("ACTIVE")`
  - `source String @default("RAZORPAY")`
  - `startedAt DateTime @default(now())`
  - `expiresAt DateTime`
  - `autoRenew Boolean @default(false)`
  - `lastPaymentId String?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

### `PaymentTransaction`
  - `id String @id @default(uuid())`
  - `organizationId String`
  - `parentUserId String`
  - `childId String`
  - `subscriptionId String?`
  - `provider String @default("RAZORPAY")`
  - `amountInr Int @default(29)`
  - `amountPaise Int @default(2900)`
  - `currency String @default("INR")`
  - `status String @default("CREATED")`
  - `razorpayOrderId String? @unique`
  - `razorpayPaymentId String? @unique`
  - `razorpaySignature String?`
  - `referralPointsUsed Int @default(0)`
  - `receipt String`
  - `failureReason String?`
  - `paidAt DateTime?`
  - `createdAt DateTime @default(now())`
  - `updatedAt DateTime @updatedAt`

## 7. Enum inventory

- **OtpChallengePurpose**: REGISTER, LOGIN, PHONE_CHANGE // Retained for compatibility with existing OTP challenge rows., EMAIL_VERIFY, PHONE_VERIFY, IDENTITY_LINK, ACCOUNT_RECOVERY
- **OtpChannel**: SMS, EMAIL
- **IdentityVerificationMethod**: SMS_OTP, EMAIL_OTP, GOOGLE_OAUTH
- **StaffInvitationStatus**: PENDING, ACCEPTED, REVOKED, EXPIRED
- **IdentityLinkStatus**: PENDING, VERIFIED, REVOKED, EXPIRED
- **AccountRecoveryStatus**: PENDING, COMPLETED, REVOKED, EXPIRED
- **UserIdentityType**: EMAIL, PHONE
- **OrganizationStatus**: ACTIVE, SUSPENDED
- **OrganizationRole**: PLATFORM_ADMIN, ORG_ADMIN, TRANSPORT_COORDINATOR, SAFETY_REVIEWER, SUPPORT_AGENT, DRIVER, GUARDIAN
- **MembershipStatus**: ACTIVE, INVITED, REVOKED
- **AuditOutcome**: SUCCESS, DENIED, FAILURE
- **GuardianLinkStatus**: PENDING, VERIFIED, REVOKED
- **DriverVerificationStatus**: PENDING, APPROVED, REJECTED, EXPIRED, SUSPENDED
- **VehicleStatus**: PENDING, APPROVED, SUSPENDED, RETIRED
- **JourneyStatus**: PLANNED, PUBLISHED, ACTIVE, COMPLETED, CANCELLED
- **PickupDropEventType**: PICKUP, DROP
- **IncidentCategory**: MISSED_PICKUP, INCORRECT_DROP, LATE_JOURNEY, GPS_OUTAGE, DISPUTED_EVENT, VEHICLE_BREAKDOWN, OTHER
- **IncidentStatus**: OPEN, ACKNOWLEDGED, RESOLVED
- **RosterLinkStatus**: PENDING_DRIVER_ACCEPT, ACCEPTED, REVOKED
- **RecurringRideDirection**: TO_DESTINATION, TO_HOME
- **RecurringRideStatus**: ACTIVE, COMPLETED
- **ReferralStatus**: WAITING_FOR_SUBSCRIPTION, SUBSCRIBED
- **DirectRideStatus**: REQUESTED, DRIVER_ASSIGNED, EN_ROUTE_TO_PICKUP, ARRIVED_AT_PICKUP, IN_TRANSIT, ARRIVED_AT_DROPOFF, COMPLETED, CANCELLED
- **ConfirmationRequestStatus**: PENDING, CONFIRMED, DECLINED, EXPIRED

## 8. Known compatibility and migration cautions

1. `PHONE_CHANGE` is retained in `OtpChallengePurpose` for compatibility with existing OTP challenge rows. Deprecate only after data and code-path reconciliation.
2. Two migration directories currently share timestamp prefix `20261222020000`. Do not rename already-deployed migrations; establish deployment history first.
3. Device token encryption/hash fields are additive. The legacy raw token remains until provider and application consumers are migrated and verified.
4. User email and password columns remain required for backward compatibility. Do not switch to nullable/drop until every API, mobile/web client, seed, fixture and job is audited.
5. The permission catalogue must be validated against real authorization guards and organization scoping.
6. Prisma schema validation, migration replay and seed testing have not been established by this documentation commit.

## 9. Recommended implementation and validation order

1. Freeze the current schema baseline and inventory all migration names.
2. Resolve migration timestamp history without rewriting deployed migrations.
3. Validate enum compatibility and SQL casts, including legacy OTP values.
4. Compare every Prisma model with the full migration chain: columns, types, nullability, defaults, indexes, unique constraints, foreign keys and delete behavior.
5. Validate tenant isolation and cross-organization relationship integrity.
6. Validate identity, OTP, invitation, recovery, RBAC, session and device-token lifecycle constraints.
7. Run `npx prisma format` and `npx prisma validate` in the API workspace.
8. Replay the full migration chain against a disposable PostgreSQL database; inspect generated SQL and migration drift.
9. Run seed and API/client integration tests against disposable data.
10. Only after passing those checks, prepare a deployment migration plan. Production migrations must be run by the owner/operator through the approved deployment process.

## 10. What this document does and does not mean

- This commit adds the schema-structure document only.
- It does not create or alter database tables.
- It does not execute Prisma migrations.
- It does not connect to Render or any other database.
- It does not claim Prisma validation, migration replay, seed tests or application integration tests have passed.
- The authoritative executable schema remains `services/api/prisma/schema.prisma`; SQL migration history remains under `services/api/prisma/migrations/`.
