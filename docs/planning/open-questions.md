# Open Questions and Decision Log

## Confirmed from prior discussion
- Working name: **Kid T**.
- Working concept: **Kids Transport & Tracking**.
- Working tagline: **Trust. Tracking. Transport.**
- Platform components: Parent App, Driver App, Admin / School Platform.
- Initial goals: live location tracking, driver identity verification, pickup/drop updates, and child arrival safety.
- Preferred logo direction: third iteration; T-derived human-like mark, white symbol on solid dark green, no gradient, no shield, no legs. Exact original asset still needs to be added.
- GitHub repository: `Ashok-Nanda/kid-t`.
- **2026-12-19 (Owner confirmed):** Technology stack baseline approved for Slot 2 foundation: NestJS + TypeScript, PostgreSQL + PostGIS, Redis, Next.js + React + TypeScript + Tailwind CSS, and Flutter + Dart for mobile apps.
- **2026-12-19 (Owner confirmed):** Admin API starts as a dedicated `AdminModule` inside the single NestJS modular monolith (`services/api`) rather than a separately deployed service, keeping module boundaries strict so it can be split later if needed.
- **2026-12-19 (Owner confirmed):** Target operating model is strictly **Parents and private Auto-Rickshaw Drivers** (no schools, no school buses, and no school vans). All UI surfaces (`Admin Panel`, `Parent App`, `Driver App`) follow `docs/design/mock-ups/` adapted to Parent + Auto Driver rides.
- **2026-12-20 (Owner confirmed — Core Product Flow & Tagline):**
  - Tagline: **Trust. Track. Transparency.**
  - **No per-ride booking and no per-ride driver request acceptance.**
  - **One-Time Setup:** Parent adds child → attaches child to their regular Auto Driver using the **Driver's Mobile Number** → registered Auto Driver accepts the child onto their roster → Driver creates their daily route & stops → Parent assigns their child's stop(s) from the Driver's route.
  - **Daily Recurring Rides (Morning & Return):** Driver taps **Start Ride** → Parents notified immediately → **2-minute live countdown** starts before each child's stop based on driver's live location → Driver **scans the child's Student ID Card** at pickup → Parent receives instant notification (**time & location**) → Parent tracks **live auto location & driving speed (`km/h`)** → Driver drops child at school/destination (or home stops on return) and sends instant drop notification.
  - **Parent Referrals:** Parent refers another parent → waits for referred parent to subscribe → credits reward points upon subscription.

## Decisions still required
1. Who pays: parent, school, transport operator, or combination?
2. First launch segment: school buses, private vans, contracted fleets, or all?
3. Launch geography and applicable jurisdictions?
4. Exact MVP boundary?
5. How are children linked to guardians and tracking authorization approved?
6. Who verifies drivers and which evidence is required?
7. Is vehicle verification required?
8. Are routes fixed, dynamically assigned, or both?
9. What exactly counts as pickup, drop, and safe arrival?
10. Can multiple guardians track one child?
11. What happens when GPS/network connectivity is lost?
12. Location update interval and historical retention?
13. Map and push notification providers?
14. Technology stack, database, hosting, and deployment process?
15. Admin roles and permission boundaries?
16. Are SOS, geofencing, route optimization, payments, attendance, or school ERP integrations required?
17. Languages and accessibility requirements?
18. Expected schools, vehicles, drivers, children, and concurrent journeys?

## Decision rule
Do not silently turn an open question into a requirement. Record each confirmed decision with owner, date, and rationale.
