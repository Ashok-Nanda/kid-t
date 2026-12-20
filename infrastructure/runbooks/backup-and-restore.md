# Kid T — PostgreSQL + PostGIS Backup & Restore Runbook

**Scope:** Primary PostgreSQL + PostGIS database (`organizations`, `users`, `children`, `guardian_children`, `drivers`, `journeys`, `pickup_drop_events`, `audit_events`, `incidents`).

## Security Requirements
- Backups MUST be encrypted at rest using KMS/HSM-managed keys separate from the database server.
- Never store `FIELD_ENCRYPTION_KEY_HEX` or `BLIND_INDEX_KEY_HEX` inside PostgreSQL or alongside database dumps.
- Without the KMS-wrapped field encryption keys, restored PII columns remain unreadable — back up KMS key policies and recovery procedures separately.

## 1. Logical Backup Procedure
```bash
TIMESTAMP=$(date -u +"%Y%m%dT%H%M%SZ")
pg_dump "$DATABASE_URL" --format=custom --no-owner --no-privileges \
  --file="kid-t-${TIMESTAMP}.dump"
```
Upload `kid-t-${TIMESTAMP}.dump` to private encrypted object storage with object lock/versioning and delete the local file immediately.

## 2. Restore Drill Verification (Required Before Production Pilot)
1. Provision an isolated scratch PostgreSQL + PostGIS database.
2. Restore the dump:
   ```bash
   pg_restore --clean --if-exists --no-owner --no-privileges \
     --dbname="$SCRATCH_DATABASE_URL" "kid-t-${TIMESTAMP}.dump"
   ```
3. Verify schema & integrity:
   - Confirm `prisma migrate status` reports all migrations applied.
   - Verify row counts on `organizations`, `audit_events`, and `journeys`.
   - Confirm application health check (`GET /api/v1/health`) returns `200 OK`.
4. Record restore duration (RTO) and backup age (RPO) in the pilot readiness log.
5. Destroy the scratch database after verification.
