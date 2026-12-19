# Security, Child Safety & Privacy

This is a security design baseline, not legal advice, a completed security review, or a claim of compliance.

## Critical correction: SHA-256 is not encryption
SHA-256 is a one-way cryptographic hash. It cannot be decrypted and must not be described as database encryption. Do not store passwords as plain SHA-256 hashes.

## Recommended protection by data type
- **Passwords:** Argon2id with unique salts and appropriately tuned work factors. Use a vetted authentication library.
- **Sensitive personal data:** authenticated encryption such as AES-256-GCM at the application layer, with encryption keys protected by a managed KMS/HSM and envelope encryption.
- **Database disks, snapshots and backups:** enable provider-managed encryption at rest.
- **Network traffic:** HTTPS/TLS 1.2+ for all clients and service-to-service connections; prefer TLS 1.3 where supported.
- **Exact-match lookup of encrypted phone/email:** use a keyed HMAC-SHA-256 blind index only when required. A plain SHA-256 digest of predictable values like phone numbers or email addresses can be brute-forced.
- **Integrity:** SHA-256 may be used for checksums/integrity where appropriate; it does not provide confidentiality.
- **Sessions:** short-lived access tokens, rotating refresh tokens, server-side revocation, secure device/session records and rate limits.

## Key management
- Keep keys outside the database, source repository, client apps and logs.
- Use KMS/HSM-backed key encryption and envelope encryption for field-level data.
- Define key access roles, rotation, revocation, backup and recovery before production.
- Never hardcode keys or commit .env files.

## Child and location safeguards
- Verify guardian authority before granting child/journey access.
- Apply least-privilege roles to guardians, drivers, school staff and platform admins.
- Enforce organization and resource scope server-side on every request and real-time subscription.
- Restrict precise location to authorized active journeys; stop sharing when journey ends.
- Make stale, delayed and unavailable GPS states explicit.
- Minimize location precision, frequency and retention to what the service needs.
- Audit access to sensitive child and location records.
- Avoid child names, identity evidence, tokens and precise coordinates in logs, analytics, push notification previews or public URLs.
- Store identity evidence in private object storage with short-lived authorized access, not public buckets.
- Provide guardian revocation, lost-device, compromised-account and incident-response procedures.

## Database implementation checklist
- [ ] Classify every field (public, internal, personal, sensitive, child/location).
- [ ] Encrypt sensitive columns at application layer using authenticated encryption.
- [ ] Enable managed encryption for database, snapshots and backups.
- [ ] Store encryption keys in KMS/HSM, not PostgreSQL.
- [ ] Implement Argon2id password hashing; verify parameters and migration strategy.
- [ ] Use keyed HMAC blind indexes only for required equality lookups.
- [ ] Restrict database roles and network access; use least privilege.
- [ ] Audit privileged reads/writes and key-management operations.
- [ ] Test key rotation, backup restoration, deletion and breach response.
- [ ] Verify secrets and sensitive values are absent from logs and Git history.

## Operational safety
Define GPS-unavailable/stale behavior, driver/vehicle verification ownership, missed pickup, incorrect drop, emergency escalation, support ownership and incident response.

## Required before launch
Obtain qualified privacy/legal review for applicable child-data, consent, school-transport and location-data obligations in launch jurisdictions. Complete threat modelling, security testing and incident-response exercises before a real-child pilot.
