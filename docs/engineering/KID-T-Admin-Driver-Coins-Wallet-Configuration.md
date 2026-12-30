# KID-T Admin Configuration: Driver Coins and Wallet

**Status:** Business rules and admin UX specification based on the owner's clarified concept.  
**Repository:** `Ashok-Nanda/kid-t`  
**Scope:** Admin configuration, driver coin earning calculation, wallet and settlement controls.  
**Database boundary:** Design only. This document does not modify Prisma models, create SQL migrations, or access any database.

## 1. Admin navigation

Add a dedicated section in the Admin Panel:

**Configuration → Driver Coins & Wallet**

The section must be understandable without technical knowledge. Use clear labels, short descriptions, examples, validation messages and a preview of the calculation. Do not mix these settings with parent payment-provider credentials.

Suggested page tabs:
1. **Earning Rules**
2. **Calculation & Settlement**
3. **Wallet & Withdrawals**
4. **History & Audit**

Show a top summary: active earning rule, coin-to-rupee value, 30-day cycle policy, pending earnings, credited coins and payout totals.

## 2. Earning Rules

Admin controls:
- Enable/disable driver coin earnings.
- Set the reward pool in coins for one complete 30-day subscription cycle.
- Set coin value. Owner's stated baseline: **1 coin = 1 paise** (1,000 coins = ₹10).
- Choose rule scope: organization-wide default, with optional subscription-plan override if required.
- Set effective-from date and optional end date.
- Save as draft, activate, pause or retire a rule.
- Show who created/changed/activated a rule and when.

Every earning calculation must snapshot the exact rule and coin value used. Changing a rule must not rewrite earlier earnings.

## 2A. Admin payment eligibility toggle (owner-confirmed)

Admin must control whether a particular subscription is eligible to pay driver coins.

- Add a clear **Pay driver from this subscription** toggle to the subscription's Admin detail/configuration view.
- **ON:** The subscription is eligible for driver coin earnings under the active earning rule and assignment/proration policy.
- **OFF:** No driver coin earning is created for that subscription while disabled. Do not create a payable earning and do not silently queue it for later.
- Show the current state, who changed it, when it changed and an optional mandatory reason for audit.
- Only authorized admins can change this toggle.
- The toggle controls **future driver assignments**, not retroactive changes to an existing assignment.
- When the toggle is ON, each driver assignment created after the ON change is eligible for coins under the active earning rule.
- When the toggle is turned OFF, driver assignments created after that OFF change are not eligible for coins. This applies immediately to the next/new assignment.
- When turned ON again, assignments created after that ON change become eligible again.
- Snapshot the toggle decision on each driver assignment (for example, `coinEarningEnabledAtAssignment`, `earningControlId`, and `earningControlVersion`). Do not recalculate old assignments from the latest toggle state.
- Coins already earned or credited before an OFF change must not be removed. An assignment that was eligible when created keeps its eligibility under that snapshot; an assignment created while OFF is not payable, even if the toggle is later turned ON.
- At subscription creation, the organization default may prefill the toggle, but an authorized admin can override it per subscription. The per-subscription value is authoritative for that subscription.

Recommended UI:
- Organization Configuration: **Driver coin earning enabled by default** (master switch).
- Subscription detail: **Pay driver from this subscription** (per-subscription switch).
- If the organization master switch is OFF, the per-subscription switch cannot create earnings. Display why it is inactive.
- If the per-subscription switch is OFF, show **Driver coin payment disabled for this subscription**.

## 3. Subscription cycle and driver assignment

- A subscription earning cycle is **30 consecutive elapsed calendar days from that subscription's own start date/time**. It is not the calendar month.
- Weekdays, weekends and public holidays all count. Do not count only school days or only completed trips.
- A parent has authority to stop the child's association with the currently assigned driver. The driver cannot unilaterally decide that the child is removed from the parent's assignment.
- Record the parent-authorized stop time and the effective end of that driver's assignment.
- A replacement driver, if assigned by the parent/authorized workflow, receives a new assignment record. Never overwrite the previous assignment history.
- Each driver earns only for their own eligible assigned duration. A driver who is stopped does not receive the remaining period's reward.
- The unearned remainder stays with the platform/organization. **Do not transfer it to the next driver and do not create a new reward pool for the replacement driver.**
- Prevent overlapping eligible assignments for the same child/subscription unless an explicitly supported shared-driver policy is later approved.

## 4. Prorated earning calculation

Let:
- `cycleRewardCoins` = admin-configured reward for a complete 30-day cycle.
- `eligibleDays` = eligible elapsed days for this driver, capped at 30.
- `cycleDays` = 30.

Formula:

`driverEarnedCoins = floor(cycleRewardCoins × eligibleDays ÷ 30)`

Use integer arithmetic only. Do not use floating point. Define a deterministic rounding policy for the final remaining coins so that the sum of all driver allocations never exceeds the configured reward pool.

Example (illustrative):
- Full-cycle reward: 1,100 coins.
- Driver A is assigned for 2 eligible elapsed days before the parent stops the assignment.
- Driver A earns 1,100 × 2 ÷ 30 = 73 whole coins (under floor rounding).
- The remaining unearned coins are retained by the platform. They are not automatically assigned to Driver B.
- Driver B earns only for Driver B's own eligible assignment duration, calculated against the same cycle's defined reward basis only if the owner-approved allocation policy permits it.

**Important policy detail to preserve:** The owner's explicit instruction is that a stopped driver receives only the coins for the days served and the unearned remainder is not assigned to another driver. Before implementing multiple-driver proration, the business must define whether each replacement driver's daily rate is based on the original 30-day reward divided by 30, or whether the total 30-day pool is shared and capped across all drivers. The first interpretation can exceed the original pool if multiple drivers serve the same cycle; the second needs a shared remaining-pool calculation. Do not silently choose between these models in code.

## 5. Calculation preview in Admin

Provide an interactive preview (read-only until saved) with:
- Subscription cycle start and end.
- Configured full-cycle coins and coin value.
- Driver assignment start and parent-authorized stop date/time.
- Eligible elapsed days.
- Calculated earned coins and rupee equivalent.
- Unearned coins retained by platform.
- Rounding explanation.
- Warning if multiple assignments could exceed the cycle reward cap.

Example display:
- Full-cycle reward: 1,100 coins (₹11.00)
- Driver eligible duration: 2 days
- Driver earning: 73 coins (₹0.73)
- Unallocated remainder: 1,027 coins
- Status: Awaiting settlement / Ready to credit (depending on configured settlement timing)

## 6. Settlement and wallet controls

Admin-configurable controls:
- **Owner-confirmed settlement timing:** For a driver who remains assigned through the subscription cycle, credit finalized coins at the end of that 30-day cycle. If the parent stops the driver before the cycle ends, calculate that driver's eligible coins and credit them immediately at the stop event; do not wait for cycle end.
- Whether finalized earnings are held for admin review or become available immediately after the applicable settlement event. The owner-confirmed timing above determines when to finalize and credit; any additional review hold must be explicitly enabled and communicated.
- Minimum withdrawal amount.
- Maximum withdrawal amount (optional).
- Withdrawal fee: fixed paise or percentage, with explicit preview.
- Admin approval required: on/off, with risk threshold if applicable.
- Allowed payout methods and verification requirements.
- Wallet freeze/unfreeze permission and reason requirement.

Record the settlement reason and timestamp on every earning. Normal completion is credited at cycle end; parent-authorized early stop is credited immediately after the stop event and prorated calculation.

## 7. Driver wallet view

Driver app should show:
- Available coins and rupee equivalent.
- Pending coins awaiting settlement.
- Reserved coins for withdrawal requests.
- Lifetime coins earned and total withdrawn.
- Transaction history with date, type, amount, status and a human-readable reason.
- Masked payout account details.

A driver can request withdrawal only from available balance and only to a verified payout method. The app must not allow withdrawal of pending or reserved coins.

## 8. Admin history and audit

Provide searchable, filterable history by subscription, child, parent, driver, cycle, status and date.

For each earning show:
- Subscription and 30-day cycle.
- Driver assignment history and parent-authorized stop event.
- Rule version and coin value snapshot.
- Eligible duration, formula inputs, rounding and calculated coins.
- Pending/credited/reversed/held status and timestamps.
- Related wallet ledger entry and payout request, if any.

Admin adjustments require a permission check, mandatory reason and immutable audit event. Posted wallet ledger entries must never be edited or deleted; corrections use compensating entries.

## 8A. Admin permissions

Use the existing KID-T role/permission system; do not create a parallel authentication mechanism. Add or map these permission keys:

- `driver_coins.config.view` — view coin and wallet configuration.
- `driver_coins.config.manage` — create, edit, activate, pause and retire earning rules.
- `driver_coins.subscription.toggle` — enable/disable earning for an individual subscription.
- `driver_coins.earnings.view` — view driver earning calculations and history.
- `driver_wallets.view` — view wallet balances and ledger.
- `driver_wallets.adjust` — issue audited manual credit/debit adjustments.
- `driver_payouts.review` — approve/reject payout requests and reconcile payout exceptions.

Every write action must validate organization membership and permission on the server. UI hiding is not authorization. Manual wallet adjustments and payout approvals must record actor, reason and audit event.

## 9. Backend and financial safety requirements

- Only server-authoritative parent stop/assignment events can close an earning period. Do not trust a client-side event alone.
- Use integer coins and integer paise.
- Use idempotency keys for assignment-stop processing, earning finalization, wallet credits and payout operations.
- Finalize earning and append wallet ledger entry atomically.
- Never credit the same earning twice after webhook retries or repeated stop events.
- Keep wallet ledger append-only; cached wallet balances must reconcile to ledger totals.
- Refunds/chargebacks require explicit compensating entries and a documented recovery policy.
- Bank payout provider timeouts must be reconciled before retry; a timeout is not a confirmed failure.
- Enforce organization and role permissions on every admin setting and financial action.

## 10. Related database tables

The proposed engine design uses:
- `driver_earning_rules` — versioned admin reward configuration and organization-level master enable policy.
- `subscription_driver_earning_controls` — per-subscription admin ON/OFF decision, effective timestamp, actor and reason.
- `subscription_driver_assignments` — effective-dated parent-authorized driver assignment history.
- `driver_subscription_earnings` — per-driver calculation and settlement snapshot.
- `driver_wallets` — cached wallet balances.
- `driver_wallet_ledger_entries` — immutable financial ledger.
- `driver_payout_methods`, `driver_payout_requests`, `driver_payout_transfers` — payout lifecycle.

The existing `RewardPointsLedger` is not a cash-equivalent driver wallet and must not be reused for driver earnings.

## 11. Decisions that must not be guessed during implementation

1. **Multiple-driver cap:** Is each driver's daily earning based on the full-cycle reward divided by 30, with total cycle credits capped at the reward pool; or does every driver independently earn that daily rate even if the sum exceeds the pool? The owner's statement that unearned remainder stays with the platform suggests a shared pool, but the exact replacement-driver calculation needs confirmation.
2. **Settlement timing:** Credit a stopped driver's finalized coins immediately when the parent stops the assignment, or hold until the subscription's 30-day cycle end?
3. **Day boundary:** Count partial first/last days as full days, or calculate exact elapsed 24-hour periods from assignment start? The cycle itself starts from the subscription timestamp; assignment-day rounding must be explicitly selected.
4. **Parent stop effective time:** Use the exact stop timestamp or next day boundary?
5. **Payout policy:** Minimum, fees, approval and provider are not yet confirmed.

Do not implement these unresolved choices as hidden assumptions. Present them in Admin configuration where appropriate, and request owner approval for any rule that changes the amount paid to a driver.

## 12. Proposed schema addition for subscription toggle

Add a dedicated `subscription_driver_earning_controls` table rather than relying only on a UI toggle or a mutable boolean with no audit trail.

Suggested fields:
- `id`
- `organizationId`
- `subscriptionId` (unique per subscription)
- `isEnabled` (boolean; admin-controlled eligibility)
- `effectiveAt` (server timestamp)
- `reason` (nullable or required by organization policy)
- `changedByUserId`
- `createdAt`, `updatedAt`

Keep a separate immutable audit event/history for every toggle transition (ON/OFF), including previous value, new value, actor, reason and timestamp. The organization-level master switch belongs in versioned organization earning configuration; it must not overwrite individual subscription decisions. A subscription can earn only when both the organization master switch and its per-subscription toggle are ON.

