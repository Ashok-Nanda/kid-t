-- CreateTable: parent_subscriptions
CREATE TABLE IF NOT EXISTS "parent_subscriptions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "parentUserId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "planCode" TEXT NOT NULL DEFAULT 'MONTHLY_29',
    "amountInr" INTEGER NOT NULL DEFAULT 29,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "source" TEXT NOT NULL DEFAULT 'RAZORPAY',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "autoRenew" BOOLEAN NOT NULL DEFAULT false,
    "lastPaymentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parent_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: payment_transactions
CREATE TABLE IF NOT EXISTS "payment_transactions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "parentUserId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'RAZORPAY',
    "amountInr" INTEGER NOT NULL DEFAULT 29,
    "amountPaise" INTEGER NOT NULL DEFAULT 2900,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "referralPointsUsed" INTEGER NOT NULL DEFAULT 0,
    "receipt" TEXT NOT NULL,
    "failureReason" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "parent_subscriptions_organizationId_childId_key" ON "parent_subscriptions"("organizationId", "childId");
CREATE INDEX IF NOT EXISTS "parent_subscriptions_organizationId_parentUserId_idx" ON "parent_subscriptions"("organizationId", "parentUserId");
CREATE INDEX IF NOT EXISTS "parent_subscriptions_organizationId_expiresAt_idx" ON "parent_subscriptions"("organizationId", "expiresAt");

CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_razorpayOrderId_key" ON "payment_transactions"("razorpayOrderId");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_razorpayPaymentId_key" ON "payment_transactions"("razorpayPaymentId");
CREATE INDEX IF NOT EXISTS "payment_transactions_organizationId_parentUserId_createdAt_idx" ON "payment_transactions"("organizationId", "parentUserId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "payment_transactions_organizationId_status_createdAt_idx" ON "payment_transactions"("organizationId", "status", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "parent_subscriptions" ADD CONSTRAINT "parent_subscriptions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "parent_subscriptions" ADD CONSTRAINT "parent_subscriptions_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "parent_subscriptions" ADD CONSTRAINT "parent_subscriptions_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "parent_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
