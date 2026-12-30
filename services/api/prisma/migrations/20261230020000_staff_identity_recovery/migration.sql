-- Staff invitations, identity linking and account recovery.
-- Additive schema only. This migration is authored but must not be executed here.

CREATE TYPE "StaffInvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED');
CREATE TYPE "IdentityLinkStatus" AS ENUM ('PENDING', 'VERIFIED', 'REVOKED', 'EXPIRED');
CREATE TYPE "AccountRecoveryStatus" AS ENUM ('PENDING', 'COMPLETED', 'REVOKED', 'EXPIRED');

CREATE TABLE "staff_invitations" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "invitedByUserId" TEXT NOT NULL,
  "recipientType" "UserIdentityType" NOT NULL,
  "recipientBlindIndex" TEXT NOT NULL,
  "role" "OrganizationRole" NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "status" "StaffInvitationStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "acceptedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "staff_invitations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "staff_invitations_staff_role_check" CHECK ("role" IN ('ORG_ADMIN', 'TRANSPORT_COORDINATOR', 'SAFETY_REVIEWER', 'SUPPORT_AGENT')),
  CONSTRAINT "staff_invitations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "staff_invitations_invitedByUserId_fkey" FOREIGN KEY ("invitedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "staff_invitations_acceptedByUserId_fkey" FOREIGN KEY ("acceptedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "staff_invitations_tokenHash_key" ON "staff_invitations"("tokenHash");
CREATE INDEX "staff_invitations_organizationId_status_expiresAt_idx" ON "staff_invitations"("organizationId", "status", "expiresAt");
CREATE INDEX "staff_invitations_recipientType_recipientBlindIndex_status_idx" ON "staff_invitations"("recipientType", "recipientBlindIndex", "status");
CREATE INDEX "staff_invitations_invitedByUserId_createdAt_idx" ON "staff_invitations"("invitedByUserId", "createdAt" DESC);
CREATE UNIQUE INDEX "staff_invitations_one_pending_recipient_per_org"
  ON "staff_invitations"("organizationId", "recipientType", "recipientBlindIndex")
  WHERE "status" = 'PENDING';

CREATE TABLE "identity_link_requests" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "identityType" "UserIdentityType" NOT NULL,
  "encryptedValue" TEXT NOT NULL,
  "blindIndex" TEXT NOT NULL,
  "status" "IdentityLinkStatus" NOT NULL DEFAULT 'PENDING',
  "otpChallengeId" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "verifiedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "identity_link_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "identity_link_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "identity_link_requests_userId_status_expiresAt_idx" ON "identity_link_requests"("userId", "status", "expiresAt");
CREATE INDEX "identity_link_requests_identityType_blindIndex_status_idx" ON "identity_link_requests"("identityType", "blindIndex", "status");

CREATE TABLE "account_recovery_requests" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "status" "AccountRecoveryStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "completedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  "requestIpHash" TEXT,
  "requestDeviceHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "account_recovery_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "account_recovery_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "account_recovery_requests_attempts_check" CHECK ("attemptCount" >= 0 AND "maxAttempts" > 0)
);
CREATE UNIQUE INDEX "account_recovery_requests_tokenHash_key" ON "account_recovery_requests"("tokenHash");
CREATE INDEX "account_recovery_requests_userId_status_expiresAt_idx" ON "account_recovery_requests"("userId", "status", "expiresAt");
CREATE UNIQUE INDEX "account_recovery_requests_one_pending_per_user"
  ON "account_recovery_requests"("userId")
  WHERE "status" = 'PENDING';
