# Kid T — Rollback & Security Incident Response Runbook

## 1. Application Rollback / Forward-Fix Procedure
- **Prefer forward-fix** for schema-breaking issues; keep Prisma migrations strictly additive (expand-and-contract) before production launch.
- **Container rollback:**
  1. Re-deploy the previous verified immutable image digest for `kid-t-api` and `kid-t-admin-panel`.
  2. Verify `GET /api/v1/health` returns `200 OK`.
  3. Confirm no active journeys were orphaned and check `GET /api/v1/admin/incidents`.

## 2. Compromised Account or Device
1. Revoke all active sessions for the affected user (`sessions.revokedAt = NOW()`).
2. If a refresh token is reused, `AuthService.refresh` automatically revokes all sessions for that user+organization and logs `auth.refresh.reuse_detected`.
3. For a lost/stolen driver device: set `drivers.isActive = false` and complete/reassign any active journey immediately so live GPS ingestion stops.
4. For a disputed guardian account: revoke the `guardian_children` link (`POST /api/v1/admin/children/:childId/guardians/:linkId/revoke`).

## 3. Suspected Key Exposure
- **JWT_ACCESS_SECRET exposed:** Rotate secret immediately in secrets manager and redeploy API; all existing access tokens become invalid within seconds.
- **FIELD_ENCRYPTION_KEY_HEX exposed:** Trigger envelope-key rotation procedure, re-encrypt affected columns (`users`, `children`, `drivers`), audit access logs, and initiate breach notification workflow per launch-jurisdiction legal counsel.

## 4. Escalation Contacts (Populate Before Pilot)
- Product Owner: _TBD (assign before pilot)_
- On-Call Backend / DevOps Lead: _TBD (assign before pilot)_
- Security / Privacy Reviewer: _TBD (assign before pilot)_
- School / Transport Operations Representative: _TBD (assign before pilot)_
