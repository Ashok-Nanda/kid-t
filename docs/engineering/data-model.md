# Conceptual Data Model — For Review

**Status:** Logical model proposal only. No physical schema, column types, indexes or migrations are approved.

| Entity | Purpose | Key relationships |
|---|---|---|
| Organization | School or transport operator tenant | Has users, children, drivers, vehicles and routes |
| User | Login identity | May have one or more organization roles |
| Role / Permission | Authorization policy | Scoped to organization and actions |
| Guardian | Adult account/profile | Linked to child through verified relationship |
| Child | Passenger profile | Belongs to organization; has authorized guardians |
| GuardianChild | Consent/authority relationship | Status, proof reference, verified/revoked timestamps |
| Driver | Driver profile and verification status | Linked to user and organization |
| DriverVerification | Reviewable evidence and decision | Private evidence reference, reviewer, outcome, expiry |
| Vehicle | Vehicle record and approval | Assigned to journeys |
| Route / Stop | Planned path and stops | Used by schedules and journeys |
| Schedule | Recurring or dated plan | Generates journeys |
| Journey | One actual transport run | Has driver, vehicle, route, date and lifecycle state |
| JourneyAssignment | Assignment history | Driver/vehicle/passenger membership |
| LocationSample | Time-stamped location | Linked to active journey and driver |
| PickupDropEvent | Passenger handover event | Linked to child, journey, stop and actor |
| Notification | Delivery attempts/status | Triggered by approved domain events |
| AuditEvent | Security and administrative history | Actor, action, resource, timestamp and outcome |
| Incident | Exception/escalation record | Linked to journey and responsible operator |

## Suggested data boundaries
- Keep identity/contact fields separate from journey/location records where practical.
- Use organization/tenant IDs on tenant-owned records and enforce tenant scope in every query.
- Keep verification documents in private object storage; database stores only opaque object references and review metadata.
- Store durable journey, pickup/drop and audit events in PostgreSQL.
- Use Redis only for short-lived current-location/cache/coordination data with explicit TTL. Decide separately whether a limited location history is required and lawful.

## Encryption and hashing requirements

**Important: SHA-256 is hashing, not encryption.** It is one-way and cannot be decrypted. It is not suitable by itself for password storage or reversible protection of personal data.

| Data | Recommended protection |
|---|---|
| Passwords | Argon2id password hashing with unique salts and tuned parameters; never SHA-256 alone |
| Sensitive personal data (phone, email, address, child details where required) | Authenticated application-level encryption such as AES-256-GCM; keys managed by cloud KMS/HSM or equivalent |
| Database/storage disks and backups | Provider-managed encryption at rest, with access-controlled keys |
| Data in transit | TLS 1.2+ (prefer TLS 1.3 where supported) |
| Lookup of encrypted values | Keyed HMAC-SHA-256 blind index where exact-match lookup is needed; do not use plain SHA-256 of phone/email |
| Integrity/checksums | SHA-256 where a non-secret integrity digest is appropriate |
| API/session tokens | Cryptographically random tokens; store only secure hashes/digests where token verification design permits; rotate and revoke sessions |

Use envelope encryption: data-encryption keys encrypt field values; a KMS-managed key protects/wraps those data keys. Keep key material out of PostgreSQL, app source, logs and Git. Define key rotation and recovery procedures.

Encryption makes indexed search and sorting harder. Design required search fields and blind indexes deliberately; do not weaken encryption by storing plaintext duplicates. Avoid deterministic encryption unless a reviewed design explicitly requires it.

## Schema design gates
Before migrations are written, define: account identity model; tenant isolation; guardian consent/revocation; minimum child fields; journey state machine; event idempotency; location precision/frequency/retention; audit retention; deletion/anonymization; indexes and PostGIS use; encryption key ownership and rotation.

Do not derive production migrations directly from this conceptual model.
