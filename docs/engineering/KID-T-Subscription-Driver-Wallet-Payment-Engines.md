# KID-T Subscription, Driver Coin Wallet and Payment Engines

**Status:** Proposed database structure for table-list approval.  
**Repository:** `Ashok-Nanda/kid-t`  
**Important:** The tables in this document are proposed additions. They have not yet been added to `schema.prisma`, no SQL migration has been created or executed for them, and no database was accessed.

## 1. Business concept

When a parent successfully pays for a child's subscription for a billing period, KID-T credits a configured number of coins to the eligible driver's wallet.

- Coin value: **1 coin = 1 paise**.
- Example: Admin configures **1,100 coins** for one successful monthly subscription payment.
- The parent pays ₹20.00.
- After payment is confirmed as successful, the eligible driver's wallet receives 1,100 coins, equivalent to ₹11.00.
- The driver can request withdrawal of the available balance to a verified bank account.
- The wallet is an internal earnings ledger, not a bank account or a payment instrument.

The ₹20 and 1,100-coin values are illustrative. Admin configuration determines the actual reward. The system must never assume that the driver's earning is a fixed percentage of the parent's payment.

## 2. Keep three engines separate

### A. Parent Subscription and Collection Engine

Responsibilities:
- Manage subscription plan, child, parent, billing period, renewal and subscription state.
- Create a payment order for each billing period.
- Verify payment provider webhook/signature and record the final payment state.
- Treat only a confirmed successful payment as eligible for driver reward.
- Handle failed, pending, refunded and disputed payments.

Existing tables to retain and evolve:
- `parent_subscriptions`
- `payment_transactions`

### B. Driver Coin Wallet and Earnings Engine

Responsibilities:
- Resolve the driver eligible for the child's subscription service period.
- Read the effective admin reward rule.
- Calculate and credit coins once per successful subscription payment.
- Maintain an immutable ledger of credits, reversals and adjustments.
- Show driver available, pending, withdrawn and lifetime earnings.

Proposed tables:
- `driver_wallets`
- `driver_wallet_ledger_entries`
- `subscription_driver_assignments`
- `driver_earning_rules`
- `driver_subscription_earnings`

### C. Driver Bank Payout Engine

Responsibilities:
- Store verified payout destination details securely.
- Let a driver request withdrawal within available balance and configured limits.
- Reserve funds while a payout is pending.
- Submit payout to the payment/banking provider.
- Record provider reference, success/failure, retry and reconciliation state.
- Release reserved funds if payout fails or is cancelled.

Proposed tables:
- `driver_payout_methods`
- `driver_payout_requests`
- `driver_payout_transfers`

Parent collection and driver payout are separate financial flows. A parent payment must not be represented as a direct bank transfer to a driver.

## 3. Proposed table responsibilities and fields

### 3.1 `driver_wallets`

One wallet per driver and organization.

Suggested fields:
- `id`
- `organizationId`
- `driverId`
- `currency` (default INR)
- `coinValuePaise` (default 1; versioned policy should be explicit)
- `availableCoins`
- `pendingCoins`
- `reservedCoins`
- `lifetimeCreditedCoins`
- `lifetimeWithdrawnCoins`
- `status` (ACTIVE, FROZEN, CLOSED)
- `createdAt`, `updatedAt`

Constraints:
- Unique `organizationId + driverId`.
- Non-negative balances.
- Balance fields are cached totals; ledger entries remain the financial source of truth.
- Balance changes and ledger insertion must happen in one database transaction with row locking or an equivalent concurrency-safe mechanism.

### 3.2 `driver_wallet_ledger_entries`

Append-only financial record. Never edit or delete a posted entry; corrections use compensating entries.

Suggested fields:
- `id`
- `organizationId`
- `walletId`
- `driverId`
- `entryType` (SUBSCRIPTION_EARNING, REFUND_REVERSAL, ADMIN_CREDIT, ADMIN_DEBIT, PAYOUT_RESERVE, PAYOUT_RELEASE, PAYOUT_SETTLED, MANUAL_ADJUSTMENT)
- `coinAmount` (signed integer)
- `amountPaise` (signed integer snapshot)
- `balanceAfterCoins`
- `sourceType`
- `sourceId`
- `idempotencyKey` (unique)
- `description`
- `createdByUserId` (nullable for system action)
- `createdAt`

Constraints:
- Unique idempotency key prevents duplicate credits on repeated webhooks/retries.
- Index by wallet and creation time.
- Link subscription earnings and payout actions to their source records.
- Posted ledger entries are immutable.
- Do not store floating-point money values; use integer paise and integer coins.

### 3.3 `subscription_driver_assignments`

Defines which driver is eligible to earn from a child's subscription during a specific period.

Suggested fields:
- `id`
- `organizationId`
- `subscriptionId`
- `childId`
- `driverId`
- `effectiveFrom`
- `effectiveTo` (nullable)
- `allocationBasis` (FULL, PER_SERVICE_DAY, SHARE)
- `shareBasisPoints` (nullable; 10,000 = 100%)
- `status` (ACTIVE, ENDED, CANCELLED)
- `assignedByUserId`
- `createdAt`, `updatedAt`

Rules:
- Assignment must be explicit and auditable.
- A driver change must not rewrite historical earnings.
- If more than one driver shares a subscription period, the sum of allocation shares must not exceed 10,000 basis points.
- Define the eligible driver/assignment snapshot for each paid billing period before crediting.
- If no eligible driver exists, place the earning in an exception/pending state; do not credit an arbitrary driver.

### 3.4 `driver_earning_rules`

Admin-configurable, versioned reward policy.

Suggested fields:
- `id`
- `organizationId`
- `name`
- `subscriptionPlanCode` (nullable for all plans)
- `coinsPerSuccessfulPayment`
- `effectiveFrom`
- `effectiveTo` (nullable)
- `status` (DRAFT, ACTIVE, PAUSED, RETIRED)
- `createdByUserId`
- `createdAt`, `updatedAt`

Rules:
- Only authorized admins can activate or change rules.
- Rules are versioned by effective date; never silently change old earning calculations.
- Each earning record stores a snapshot of the applied rule and coin amount.
- Define priority if plan-specific and organization-default rules both match.
- Rule changes apply to future eligible payment events, not historical credits.

### 3.5 `driver_subscription_earnings`

One earning calculation per successful subscription payment and eligible driver allocation.

Suggested fields:
- `id`
- `organizationId`
- `subscriptionId`
- `paymentTransactionId`
- `billingPeriodStart`
- `billingPeriodEnd`
- `driverId`
- `walletId`
- `assignmentId`
- `earningRuleId`
- `coinsCredited`
- `amountPaise`
- `status` (PENDING, CREDITED, REVERSED, HELD, CANCELLED)
- `creditedAt`
- `reversedAt`
- `createdAt`, `updatedAt`

Constraints:
- Unique payment + driver + assignment allocation (or a stable allocation key) to prevent duplicate earning.
- Store payment, billing period, driver, assignment and rule snapshots for audit.
- A verified successful payment event creates the earning and wallet ledger credit atomically.
- Refund/chargeback creates a compensating reversal ledger entry; never delete the original earning.
- If the earning has already been withdrawn, the reversal policy must define whether future earnings are offset or the driver's wallet becomes a recoverable negative balance. Do not silently debit a bank account.

### 3.6 `driver_payout_methods`

Verified bank account or supported payout destination.

Suggested fields:
- `id`
- `organizationId`
- `driverId`
- `provider`
- `beneficiaryNameEncrypted`
- `accountNumberEncrypted`
- `accountNumberBlindIndex`
- `ifscEncrypted` (or validated non-secret routing code where appropriate)
- `providerBeneficiaryId`
- `isVerified`
- `isDefault`
- `status` (PENDING_VERIFICATION, ACTIVE, BLOCKED, REMOVED)
- `verifiedAt`
- `createdAt`, `updatedAt`

Rules:
- Encrypt bank account details; use a keyed blind index only for duplicate lookup.
- Never store internet banking passwords, PINs, OTPs or card credentials.
- Mask account details in driver/admin UI.
- Require verification before payout.
- Apply one active default payout method per driver/organization.

### 3.7 `driver_payout_requests`

Driver's withdrawal request and reservation lifecycle.

Suggested fields:
- `id`
- `organizationId`
- `driverId`
- `walletId`
- `payoutMethodId`
- `requestedCoins`
- `requestedAmountPaise`
- `feePaise`
- `netAmountPaise`
- `status` (REQUESTED, APPROVED, PROCESSING, PAID, FAILED, REJECTED, CANCELLED)
- `requestedAt`
- `reviewedByUserId`
- `reviewedAt`
- `failureCode`
- `failureReason`
- `createdAt`, `updatedAt`

Rules:
- Validate minimum/maximum withdrawal and available balance.
- Reserve coins atomically when request is accepted; do not allow two concurrent requests to spend the same balance.
- Make admin approval configurable by organization policy and risk threshold.
- A request cannot be paid twice.
- A failed/rejected/cancelled request releases the reserved amount through a ledger entry.

### 3.8 `driver_payout_transfers`

Provider execution and reconciliation record.

Suggested fields:
- `id`
- `organizationId`
- `payoutRequestId`
- `provider`
- `providerTransferId`
- `idempotencyKey`
- `amountPaise`
- `currency`
- `status` (CREATED, SUBMITTED, PROCESSING, SUCCESS, FAILED, REVERSED)
- `submittedAt`
- `settledAt`
- `providerResponseCode`
- `providerReference`
- `failureReason`
- `createdAt`, `updatedAt`

Rules:
- Provider calls must use idempotency keys.
- Verify signed provider webhooks before changing payout state.
- A timeout is not proof of failure; query/reconcile provider status before retrying.
- Record provider reference and settlement state for finance reconciliation.

## 4. Example flow

Assumptions:
- Parent monthly payment: ₹20.00 = 2,000 paise.
- Admin rule: 1,100 coins per successful payment.
- Coin value: 1 coin = 1 paise.
- Eligible driver assignment is active for the billing period.

1. Parent starts/renews the child's subscription.
2. Subscription engine creates a payment transaction.
3. Payment provider confirms success; backend verifies signature and amount.
4. Payment transaction is marked successful exactly once.
5. Earnings engine resolves the effective driver assignment for that billing period.
6. Earnings engine resolves the active earning rule and snapshots 1,100 coins.
7. In one atomic transaction, create the earning record, append a +1,100 wallet ledger entry and update wallet balance.
8. Driver app displays 1,100 available coins, equivalent to ₹11.00.
9. Driver requests withdrawal.
10. Wallet engine reserves the requested coins; payout engine submits the net rupee amount to the verified bank destination.
11. On provider-confirmed success, the reservation is settled and ledger records the payout.
12. On confirmed failure/cancellation, reserved coins are released. On ambiguous timeout, keep funds reserved until reconciliation.

## 5. Important business decisions to confirm before executable schema

The table design can be prepared now, but these policy choices affect constraints and state transitions:

1. **Driver eligibility:** Is the earning assigned to the driver currently mapped to the child, the driver who completed the service, or a route/period allocation? Recommended default: explicit subscription-period assignment snapshot.
2. **Credit timing:** Credit immediately after successful parent payment, or after the first service is delivered? Your described concept is immediate after confirmed payment; fraud/refund risk can be handled with a pending/hold policy if needed.
3. **Driver changes mid-month:** Keep the original assigned driver for the whole paid period, or split earnings by actual service days? Recommended default: assignment effective dates and an explicit allocation policy.
4. **Refunds:** Reverse unwithdrawn earnings; for already withdrawn earnings, offset future earnings or create a recoverable balance. Never silently pull money from the driver's bank.
5. **Withdrawal controls:** Minimum amount, fees, payout schedule, and whether admin approval is required.
6. **Coin policy:** Keep 1 coin = 1 paise permanently, or allow versioned coin-value policies? Recommended default: fixed 1:1 integer mapping for simplicity, with the value snapshotted on each ledger entry.
7. **Earning-rule scope:** One rule per organization, or different coin rewards per plan/child/driver/route? Recommended default: organization default plus optional plan-specific override.

## 6. Financial integrity and security

- Use integer paise and integer coins only; no floating-point calculations.
- Every financial mutation must be transactional and idempotent.
- The ledger is append-only; cached wallet balances must reconcile to ledger totals.
- Never credit from a client callback alone. Credit only after verified server-side payment confirmation.
- Never treat a browser redirect as proof of payment.
- Use provider webhooks, signature verification, replay protection and reconciliation.
- Separate parent collection, driver earning, wallet accounting and bank payout permissions.
- Keep admin adjustments reasoned, permission-checked and audited.
- Add daily reconciliation for payment transactions, earnings, wallet ledger and payout provider statements.
- Define applicable KYC, tax, accounting and payment-provider requirements before enabling real-money withdrawals.

## 7. Proposed table list to add to KID-T

| Engine | Tables |
|---|---|
| Subscription collection | Existing `parent_subscriptions`, `payment_transactions` |
| Driver earnings | `subscription_driver_assignments`, `driver_earning_rules`, `driver_subscription_earnings` |
| Wallet | `driver_wallets`, `driver_wallet_ledger_entries` |
| Payout | `driver_payout_methods`, `driver_payout_requests`, `driver_payout_transfers` |

**Eight proposed new tables** are required for the first complete version. Existing `RewardPointsLedger` is for referral/reward points and should not be reused as a driver's cash-equivalent earnings wallet.

## 8. Implementation sequence after table-list approval

1. Finalize driver assignment and earning eligibility policy.
2. Finalize refund/reversal and payout approval policies.
3. Add Prisma enums and the nine proposed models with relations, indexes and constraints.
4. Create additive SQL migration(s), preserving existing subscription/payment records.
5. Add admin configuration and permission checks.
6. Implement payment-success event handling and idempotent earning credit.
7. Implement driver wallet read APIs and app balance/history views.
8. Implement payout request, provider transfer, webhook and reconciliation.
9. Test duplicate webhooks, concurrent withdrawals, payment refunds, driver reassignment, provider timeout and failed payout in a disposable database.
10. Only after tests pass, prepare deployment instructions. No production database changes are implied by this design.

## 8C. Owner-confirmed toggle behavior for future assignments

The per-subscription driver coin toggle is prospective and is evaluated when a new driver assignment is created:

- ON: new assignments created while ON are eligible for driver coin earnings.
- OFF: new assignments created while OFF are not eligible for driver coin earnings.
- Turning OFF does not revoke or erase coins already earned/credited, and does not change eligibility snapshots on assignments created while ON.
- Turning ON again enables only assignments created after the ON change; it does not make assignments created while OFF payable retroactively.
- Store the toggle/control version and enabled state on each assignment so later toggle changes cannot rewrite historical eligibility.
- The next driver assignment after an OFF change must not earn coins. The next driver assignment after a subsequent ON change can earn coins.

## 8A. Owner-confirmed driver replacement and 30-day earning rules

The following clarified requirements supersede any conflicting generic examples above:

- The subscription cycle is 30 consecutive days from that subscription's own start date/time, like a recharge validity period. It is not a calendar month. Weekends, weekdays and holidays all count.
- The parent decides whether to stop the child's current driver association. The driver does not decide on the parent's behalf.
- Preserve each driver assignment as a separate effective-dated record. A parent-authorized stop closes that driver's eligible period; a replacement driver gets a new assignment record.
- A stopped driver earns only the prorated coins for their eligible duration. The unearned remainder is retained by the platform/organization and must not automatically be transferred to the replacement driver.
- Do not generate a fresh full-cycle reward for each replacement driver.
- The owner requested an Admin **Configuration → Driver Coins & Wallet** section for all coin and wallet settings, with clear labels, calculation preview, settlement controls, withdrawal settings, history and audit. Detailed UX and controls are specified in `KID-T-Admin-Driver-Coins-Wallet-Configuration.md`.

Two implementation-critical decisions remain open and must not be guessed:
1. For replacement drivers, confirm whether the daily rate is the original full-cycle reward divided by 30, with all drivers' total capped at the original pool, or another explicitly defined rule. A shared pool is the safer interpretation; otherwise total payouts can exceed the configured reward.
2. **Settlement timing is confirmed:** if the driver remains assigned through the full 30-day cycle, credit at cycle end. If the parent stops the driver before cycle end, calculate the driver's eligible coins and credit immediately at the stop event. This settlement timing is owner-confirmed and must be implemented as stated.

Assignment day rounding (exact elapsed 24-hour periods versus calendar-day counting) and exact stop-time boundary also require explicit policy before implementation.

## 9. Current scope boundary

This is a proposal and table-list addition only. No Prisma models or SQL migrations for these eight tables have been written in this document commit. No database was accessed or changed.
