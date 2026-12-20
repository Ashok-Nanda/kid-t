# Kid T — Slot 6 Production Readiness & Launch Checklist

Do **not** launch a real-child pilot until every mandatory gate below has recorded owner sign-off.

## Engineering & Security Gates
- [x] Reproducible multi-stage container builds (`infrastructure/docker/api.Dockerfile`, `infrastructure/docker/admin-panel.Dockerfile`).
- [x] CI runs build, typecheck, governance validation, API security tests, and Flutter analyze/tests (`.github/workflows/ci.yml`).
- [x] Argon2id password hashing + AES-256-GCM PII encryption + HMAC-SHA-256 blind indexes implemented and unit-tested.
- [x] Rotating refresh tokens with reuse detection & family revocation tested.
- [x] Cross-tenant, unverified-driver, unapproved-vehicle, unlinked-guardian, and completed-journey location-hiding gates tested.
- [ ] Secrets stored exclusively in cloud KMS/Secrets Manager (no `.env` files on production hosts).
- [ ] TLS 1.2+/1.3 enforced end-to-end on API, Admin Panel, database, and Redis.
- [ ] Backup & restore drill executed and RTO/RPO verified against `infrastructure/runbooks/backup-and-restore.md`.
- [ ] Production monitoring, alerting, and centralized structured logging verified without PII/secret leakage.
- [ ] Independent security/penetration review completed and all critical/high findings closed.

## Product, Legal & Operational Gates
- [ ] Qualified privacy/legal review completed for launch jurisdiction child-data and location laws.
- [ ] Product Owner signs off MVP scope and pilot acceptance criteria.
- [ ] School / Transport Operations Representative trained on incident escalation and exception workflows.
- [ ] Rollback path tested in staging before controlled pilot rollout.
