# Kid T — Complete Database Table & Index Catalogue

**Scope:** Parent App, Child passenger workflow, and private Auto Driver App only.
**Excluded:** Schools, school admins, school buses, school vans and school ERP.
**Database:** PostgreSQL + PostGIS.
**Status:** The additive SQL migration in this branch is a proposal. It has NOT been applied to any database.

## 1. Confirmed product workflow

1. Parent registers and verifies account; creates child profile and Student ID QR.
2. Parent enters regular auto driver's mobile number and requests a connection.
3. Driver accepts the child onto their roster.
4. Driver creates routes, ordered stops, and morning/return schedules.
5. Parent assigns the child's pickup and drop stops.
6. Driver starts the daily route; linked parents receive alerts.
7. Backend triggers a 2-minute approach countdown based on driver GPS proximity.
8. Driver scans the Student ID QR to confirm pickup.
9. Parent receives pickup time/location, tracks live auto location and speed (km/h), and receives drop confirmation.
10. Parent referrals can earn points after the approved qualifying action.

There is no per-ride booking or per-ride driver acceptance in this confirmed recurring flow. A child is a passenger profile, not a separate login.

## 2. Database conventions

- Primary keys: application-generated opaque TEXT IDs, consistent with the existing schema.
- Timestamps: TIMESTAMP(3) stored in UTC. Local schedules store an IANA timezone (default Asia/Kolkata).
- Coordinates: validated latitude/longitude plus PostGIS GEOGRAPHY(POINT,4326) for spatial queries.
- Money: if payments are approved later, use NUMERIC(12,2) and ISO currency; never floating point.
- Sensitive values: application-layer authenticated encryption (e.g. AES-256-GCM), keys in KMS/HSM. Use keyed HMAC blind indexes for exact-match lookup. Never store OTP or QR secrets in plaintext.
- organizations remains the platform operating/account boundary in the current codebase; it is NOT a school entity.
- Define child/location retention and anonymization before production.

## 3. Table catalogue

### A. Existing foundation tables

| Table | Fields | Purpose and important indexes |
|---|---|---|
| organizations | id TEXT PK, slug, name, timezone, status, createdAt, updatedAt | Platform operating boundary. UNIQUE(slug). |
| users | id, displayName, emailEncrypted, emailBlindIndex, phoneEncrypted?, passwordHash, isActive, timestamps; extension: phoneBlindIndex?, avatarObjectKey?, lastLoginAt? | Shared login identity. UNIQUE(emailBlindIndex); partial UNIQUE(phoneBlindIndex) when not null. |
| organization_memberships | id, organizationId FK, userId FK, role, status, timestamps | Role membership. UNIQUE(organizationId,userId); INDEX(organizationId,role). |
| sessions | id, userId FK, organizationId FK, refreshTokenHash, userAgent?, ipAddress?, expiresAt, revokedAt?, replacedBySessionId?, createdAt | Rotating/revocable sessions. UNIQUE(refreshTokenHash); INDEX(userId,organizationId); INDEX(expiresAt). |
| audit_events | id, organizationId?, actorUserId?, actorRole?, action, resourceType, resourceId?, outcome, metadata JSONB?, ipAddress?, createdAt | Security and privileged-action audit. INDEX(organizationId,createdAt DESC), INDEX(actorUserId,createdAt DESC), INDEX(action,createdAt DESC). |
| children | id, organizationId, displayCode, fullNameEncrypted, gradeOrGroup?, isActive, timestamps; extension: dateOfBirth?, photoObjectKey?, studentCardStatus | Passenger profile. UNIQUE(organizationId,displayCode); INDEX(organizationId,isActive). |
| guardian_children | id, organizationId, guardianUserId, childId, relationship, status, proofReference?, verifiedByUserId?, verifiedAt?, revokedAt?, timestamps | Guardian authority. UNIQUE(organizationId,guardianUserId,childId); INDEX(organizationId,childId,status). |
| drivers | id, organizationId, userId, licenseNumberEncrypted, verificationStatus, isActive, timestamps; extension: displayName?, phoneEncrypted?, phoneBlindIndex?, profilePhotoObjectKey?, availabilityStatus | Auto driver profile. UNIQUE(organizationId,userId); INDEX(organizationId,verificationStatus); partial UNIQUE(organizationId,phoneBlindIndex). |
| driver_verifications | id, organizationId, driverId, evidenceObjectKey, status, reviewerUserId?, reviewNotes?, reviewedAt?, expiresAt?, timestamps | Driver/licence review. Store private object key only. INDEX(organizationId,driverId,status). |
| vehicles | id, organizationId, registrationNumber, capacity, status, timestamps; extension: driverId?, vehicleType, make?, model?, color?, registrationDocumentObjectKey?, insuranceExpiry?, permitExpiry?, fitnessExpiry? | Auto-rickshaw and compliance. UNIQUE(organizationId,registrationNumber); INDEX(organizationId,status); INDEX(driverId,status). |
| routes | id, organizationId, code, name, isActive, timestamps | Driver-created route template. UNIQUE(organizationId,code). |
| route_stops | id, organizationId, routeId, sequence, name, latitude, longitude, createdAt; extension: stopType, location GEOGRAPHY?, estimatedArrivalOffsetMinutes?, isActive | Ordered route stops. UNIQUE(routeId,sequence); INDEX(organizationId,routeId); GiST(location). |
| schedules | id, organizationId, routeId, name, daysOfWeek TEXT[], departureTimeUtc TEXT, isActive, timestamps | Legacy schedule table. New recurring flow uses route_schedules with direction/local time. |
| journeys | id, organizationId, routeId, scheduleId?, driverId, vehicleId, serviceDate, status, startedAt?, completedAt?, cancelledAt?, timestamps; extension: direction, startedByUserId?, lastLocationAt?, serviceTimezone | Daily actual route run. INDEX(organizationId,serviceDate,status); INDEX(driverId,status). |
| journey_passengers | id, organizationId, journeyId, childId, pickupStopId?, dropStopId?, createdAt | Child assigned to a daily journey. UNIQUE(journeyId,childId); INDEX(organizationId,childId). |
| location_samples | id, organizationId, journeyId, driverId, latitude, longitude, accuracyMeters?, recordedAt, createdAt; extension: speedKmh?, headingDegrees?, location GEOGRAPHY?, source | Driver GPS/speed while journey active. INDEX(journeyId,recordedAt DESC); INDEX(organizationId,createdAt DESC); GiST(location). |
| pickup_drop_events | id, organizationId, journeyId, childId, stopId?, actorUserId, eventType, idempotencyKey, notes?, recordedAt, createdAt; extension: verificationMethod?, verificationResult, location GEOGRAPHY?, photoObjectKey? | Durable pickup/drop proof. UNIQUE(journeyId,idempotencyKey); INDEX(organizationId,journeyId,childId); INDEX(childId,createdAt DESC). |
| incidents | id, organizationId, journeyId?, reportedByUserId, category, status, summary, resolutionNotes?, resolvedByUserId?, resolvedAt?, timestamps | Missed pickup, absent child, breakdown, GPS outage, dispute. INDEX(organizationId,status,createdAt DESC). |
| device_tokens | id, organizationId, userId, platform, token, isActive, timestamps | Push device registration. UNIQUE(token); INDEX(organizationId,userId,isActive); INDEX(userId,isActive). |
| notifications | id, organizationId, userId, journeyId?, eventType, title, body, readAt?, createdAt | Parent/driver inbox. INDEX(organizationId,userId,createdAt DESC). Avoid child full names and precise coordinates in push text. |

### B. New feature tables in this branch

| Table | Fields | Purpose and important indexes |
|---|---|---|
| parent_profiles | id PK, organizationId FK, userId FK UNIQUE, fullNameEncrypted, preferredLanguage, timestamps | Parent profile separate from login identity. INDEX(organizationId,createdAt DESC). |
| addresses | id, organizationId, ownerUserId, label, addressEncrypted, landmarkEncrypted?, latitude, longitude, location GEOGRAPHY, isDefault, isActive, timestamps | Saved home/pickup/drop locations. INDEX(ownerUserId,isActive); GiST(location); partial UNIQUE(ownerUserId) for one active default. |
| parent_driver_links | id, organizationId, parentUserId, driverId, status, requestedAt, respondedAt?, revokedAt?, timestamps | Parent connects to regular driver by phone; driver accepts. UNIQUE(parentUserId,driverId); INDEX(driverId,status); INDEX(parentUserId,status). |
| driver_child_assignments | id, organizationId, driverId, childId, parentUserId, parentDriverLinkId?, status, acceptedAt?, endedAt?, timestamps | Accepted child roster. UNIQUE(driverId,childId); indexes driver/parent/child + status. |
| student_id_cards | id, organizationId, childId, tokenHash UNIQUE, issuedAt, expiresAt?, revokedAt?, status, createdAt | Student ID QR. QR contains opaque random token; only hash stored. INDEX(childId,status). |
| route_schedules | id, organizationId, routeId, driverId, direction MORNING/RETURN, daysOfWeek SMALLINT[], departureLocalTime TIME, timezone, validFrom, validUntil?, status, timestamps | Recurring route schedule by direction. INDEX(driverId,status,direction); INDEX(status,validFrom,validUntil). |
| child_route_assignments | id, organizationId, driverChildAssignmentId, routeId, pickupStopId, dropStopId, direction, validFrom, validUntil?, status, timestamps | Parent chooses child's pickup/drop stops. UNIQUE(driverChildAssignmentId,direction,validFrom); INDEX(routeId,status); INDEX(pickupStopId,status). |
| daily_journey_runs | id, organizationId, routeScheduleId, journeyId UNIQUE, serviceDate, direction, status, generatedAt | One daily journey instance per schedule/date. UNIQUE(routeScheduleId,serviceDate); INDEX(organizationId,serviceDate,status). |
| journey_child_stops | id, organizationId, journeyId, childId, childRouteAssignmentId, pickupStopId, dropStopId, approachAlertSentAt?, countdownStartedAt?, pickupAt?, dropAt?, status | Per-child daily stop execution and 2-minute countdown. UNIQUE(journeyId,childId); INDEX(journeyId,status); INDEX(childId,pickupAt DESC). |
| journey_events | id, organizationId, journeyId, childId?, actorUserId?, eventType, idempotencyKey, payload JSONB, occurredAt, createdAt | Append-only timeline: start, countdown, scan, pickup, drop and exceptions. UNIQUE(journeyId,idempotencyKey); indexes journey/time and child/time. |
| notification_deliveries | id, notificationId, channel, status, providerMessageId?, attemptCount, lastErrorCode?, nextAttemptAt?, sentAt?, deliveredAt?, createdAt | Push/in-app/SMS/email delivery attempts. INDEX(status,nextAttemptAt); INDEX(notificationId). |
| otp_challenges | id, userId?, purpose, channel, destinationBlindIndex, codeHash, expiresAt, consumedAt?, attemptCount, createdAt | OTP expiry, attempt limits and replay prevention. Index destination+expiry and user+created time. No plaintext OTP. |
| referral_codes | id, ownerUserId UNIQUE, code UNIQUE, status, createdAt | One active referral identity per referring parent. |
| referrals | id, referrerUserId, referredUserId UNIQUE, referralCodeId, status, qualifiedAt?, createdAt | Referral attribution and qualification. INDEX(referrerUserId,status,createdAt DESC); self-referral blocked. |
| reward_points_ledger | id, userId, referralId?, entryType, points CHECK > 0, reason, idempotencyKey UNIQUE, createdAt | Immutable reward credits/debits/reversals. INDEX(userId,createdAt DESC); balance is sum of entries, not an editable counter. |
| support_tickets | id, organizationId, createdByUserId, assignedToUserId?, journeyId?, category, priority, status, subject, descriptionEncrypted, resolvedAt?, timestamps | Parent/driver help and incident support. INDEX(organizationId,status,createdAt DESC); INDEX(createdByUserId,createdAt DESC). |
| support_ticket_messages | id, ticketId, senderUserId, messageEncrypted, attachmentObjectKey?, createdAt | Private support conversation. INDEX(ticketId,createdAt). |

## 4. Feature-to-table mapping

| Feature | Tables |
|---|---|
| Registration, OTP, login, refresh/logout | users, otp_challenges, sessions, organization_memberships |
| Parent profile | parent_profiles, users |
| Child profile and guardian access | children, guardian_children |
| Student ID QR and scan | student_id_cards, pickup_drop_events |
| Saved pickup/home/drop addresses | addresses |
| Parent connects to driver by mobile number | users, drivers, parent_driver_links |
| Driver accepts child roster | parent_driver_links, driver_child_assignments |
| Driver identity/licence/auto review | drivers, driver_verifications, vehicles |
| Driver route and ordered stops | routes, route_stops, route_schedules |
| Parent assigns child stops | child_route_assignments |
| Morning and return daily trips | route_schedules, daily_journey_runs, journeys, journey_passengers, journey_child_stops |
| Start ride and timeline | journeys, daily_journey_runs, journey_events |
| 2-minute approaching alert | location_samples, route_stops, journey_child_stops, journey_events |
| Pickup/drop verification | student_id_cards, pickup_drop_events, journey_child_stops, journey_events |
| Live map and speed km/h | location_samples, journeys, authorized API/WebSocket |
| Notifications and retries | notifications, notification_deliveries, device_tokens |
| Incidents and support | incidents, support_tickets, support_ticket_messages, journey_events |
| Referral points | referral_codes, referrals, reward_points_ledger |
| Operations review and audit | organization_memberships, driver_verifications, audit_events |

## 5. Indexing rules

1. Unique indexes protect identity, QR tokens, route ordering, one child per daily run, schedule/date generation, parent-driver connection and idempotency.
2. Composite B-tree indexes match the main screens and jobs: organization+date+status, driver+status, parent+status, journey+recordedAt DESC, user+createdAt DESC.
3. Partial indexes are used for non-null phone blind indexes and one active default address.
4. GiST indexes on PostGIS geography columns support radius/proximity lookups.
5. Do not index every column. Measure real queries with EXPLAIN (ANALYZE, BUFFERS); every index adds write/storage cost.
6. Partition location_samples by time only when measured volume requires it. Set retention rules before production. Redis is only the short-lived current-location cache, not the durable source of truth.
7. Indexes do not provide authorization. Every query must enforce organization, guardian-child, driver-child and active-journey access on the server.

## 6. Not included until the owner approves the business rules

Payments, wallet, subscriptions, invoices, driver payouts, commission, fare calculation, chat, masked calling, SOS, ratings/reviews, advanced route optimization, traffic prediction and analytics warehouse. No school, school-bus, school-van or school ERP tables.

## 7. Migration checklist and implementation status

- [ ] Review the additive SQL against the actual database and migration history.
- [ ] Synchronize added fields/models in services/api/prisma/schema.prisma before using Prisma Client for these features.
- [ ] Confirm application-generated TEXT IDs on every insert.
- [ ] Validate PostGIS extension privileges and GiST indexes.
- [ ] Add tenant/resource authorization and cross-table organization checks.
- [ ] Add migration integration tests, duplicate-schedule tests and rollback/forward-fix runbook.
- [ ] Test QR revocation, OTP expiry/rate limits, pickup/drop idempotency and referral reward idempotency.
- [ ] Define GPS frequency, approach radius, stale threshold, location retention and deletion policy.
- [ ] Run in disposable local DB, then staging; do not apply directly to production.

## 8. Related files

- Additive SQL proposal: services/api/prisma/migrations/20261221000000_parent_child_auto_features/migration.sql
- Existing Prisma schema: services/api/prisma/schema.prisma
- Existing migrations: services/api/prisma/migrations/

This catalogue documents the proposed table and index design. It does not claim the SQL has been executed or that all listed features are already implemented.
