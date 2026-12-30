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

## 2A. Implemented organization-level earning toggle

The Admin Panel exposes **Configuration → Driver Coins & Wallet → Pay Drivers for New Assignments**.

- ON: a driver assignment accepted after the setting is saved snapshots coin earning as eligible.
- OFF: a driver assignment accepted after the setting is saved snapshots coin earning as ineligible.
- Turning ON again affects only assignments accepted after that change.
- Existing assignment snapshots never change when the current setting changes.
- Coins already earned or credited are never removed by switching OFF.
- The setting is organization-scoped, versioned and audited. Only users with `ORG_MANAGE` permission can change it.
- Admin configures the reward for a complete 30-day cycle. The stored coin value is fixed at 1 coin = 1 paise.
- A positive reward must be configured before the toggle can be enabled.

The backend reads the current setting when a driver accepts a parent roster request or when an accepted driver-child assignment is first created through route assignment. The resulting eligibility, settings version and enabled timestamp are stored on `driver_child_assignments`.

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

## 10. Implemented toggle data model

The toggle implementation adds:
- `driver_coin_settings` — one organization-level configuration row containing ON/OFF state, reward coins per 30-day cycle, fixed coin value, version and last admin actor.
- `driver_child_assignments.coinEarningEligible` — assignment-time ON/OFF snapshot.
- `driver_child_assignments.coinEarningSettingsVersion` — version of the organization setting used when the assignment was accepted.
- `driver_child_assignments.coinEarningEnabledAt` — timestamp when the assignment snapshot was eligible.
- `driver_coin_assignment_snapshots` — append-only history for every newly accepted assignment eligibility decision, including the setting version and acceptance timestamp.

The existing `audit_events` table records setting changes. This toggle does not itself calculate or credit wallet earnings; that is the next separate implementation stage for the earning, ledger and payout engines.

## 11. Remaining wallet-engine decisions

1. Multiple-driver reward allocation and the maximum total coins per 30-day subscription cycle.
2. Exact elapsed-day rounding and parent stop effective-time boundary.
3. Refund/chargeback reversal policy.
4. Minimum withdrawal, fees, approval rules and payout provider.

These decisions do not block the organization-level toggle and assignment snapshot implemented in this branch.
