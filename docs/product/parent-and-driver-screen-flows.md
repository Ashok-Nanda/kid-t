# Kid T — Parent and Driver App Screen-to-Screen Flows

**Product:** Kid T  
**Tagline:** Trust. Tracking. Transport.  
**Document type:** Product flow specification  
**Status:** Proposed UX and functional flow

## 1. Purpose

This document defines the end-to-end screen flows for the Kid T Parent App and Driver App, from first launch through daily pickup, live journey monitoring, authorized drop-off, and trip completion.

The two apps must reflect the same trip events: the parent requests and monitors the journey; the driver carries out the assigned journey and records each required safety milestone.

## 2. Core principles

- Child safety and correct handover take priority over speed or convenience.
- Only approved parents/guardians can access a child's journey information.
- Location sharing is limited to an authorized active journey and permitted access window.
- Show the location's last-updated time. Never present stale location as live.
- Show ETA only when the underlying location and route data are sufficiently reliable.
- Pickup and drop-off events must be timestamped, attributable, and auditable.
- Enforce permissions and trip-state transitions on the server, not only in the app.
- Do not expose home/school coordinates in public screens or unnecessary notifications.
- Driver workflows must minimize distraction while the vehicle is moving.

## 3. Parent App flow

### 3.1 First-time launch and account setup

| Step | Screen | Main content / action | Next |
|---|---|---|---|
| P01 | Splash | Kid T logo and “Trust. Tracking. Transport.” | Welcome |
| P02 | Welcome / Onboarding | Explain live tracking, verified drivers, pickup/drop updates and safety notifications | Login / Register |
| P03 | Login / Register | Enter registered mobile number; choose sign-in or account creation | OTP Verification |
| P04 | OTP Verification | Enter and verify one-time password | Profile Setup or Home |
| P05 | Parent Profile Setup | Name, contact details; optional email and profile photo | Add Child |

Existing users who authenticate successfully proceed to the Home Dashboard.

### 3.2 Child, school, and transport setup

| Step | Screen | Main content / action | Next |
|---|---|---|---|
| P06 | Add Child | Child name, photo, date of birth, class/grade, school | School Details |
| P07 | School Details | Select school and campus/branch; student/admission ID if required | Address Setup |
| P08 | Pickup and Drop Address | Add address, map pin, pickup point, drop point and optional authorized alternate address | Transport Setup |
| P09 | Transport Setup | Select available service, route/pickup point, morning/evening service and schedule; review charges | Submit Request |
| P10 | Request Status | Show Pending, Approved, Rejected/Changes Requested, or Active | Dashboard when active |

The child becomes available for active journey tracking only after the required school/transport approval and assignment steps are complete.

### 3.3 Daily parent journey

| Step | Screen / event | Parent experience | Result |
|---|---|---|---|
| P11 | Home Dashboard | Child cards, today's journey status, morning/evening schedule, driver/vehicle summary, Track My Kid and notifications | Open journey |
| P12 | Pickup Reminder | Receive reminder that pickup is scheduled soon | Open Journey Details |
| P13 | Driver Assigned | View driver name/photo, verification status, vehicle number/details and permitted contact options | Open Live Tracking |
| P14 | Live Tracking — Track My Kid | Map, vehicle location, route/destination, journey status, last update time, reliable ETA if available, driver/vehicle summary | Monitor journey |
| P15 | Arrived at Pickup | Receive notification that vehicle has arrived at pickup point | View tracking / permitted contact |
| P16 | Child Picked Up | Receive confirmed pickup alert and timestamp | Journey becomes On the Way |
| P17 | Journey in Progress | Continue tracking and receive relevant safety or delay notifications | Await arrival |
| P18 | Reached Destination | Receive destination/drop-off confirmation and timestamp | Journey completed |
| P19 | Journey Completed | View completion state, pickup/drop timestamps, journey history and report-issue action | Return to dashboard |

### 3.4 Parent secondary screens

| Screen | Purpose |
|---|---|
| My Children | View and manage multiple children |
| Child Details | Student information |
| Journey History | Previous completed trips |
| Notifications | Pickup, drop, delay and safety alerts |
| Driver Details | Assigned driver and verification details |
| Vehicle Details | Assigned vehicle information |
| Address Management | Manage authorized addresses |
| Transport Schedule | View service days and timings |
| Help & Support | Contact support and report an issue |
| Profile & Settings | Account and app settings |
| Authorized Guardians | Manage approved guardians and access, where enabled |

### 3.5 Parent bottom navigation

1. Home
2. Track
3. Children
4. Notifications
5. Profile

The Track entry should open the active child's journey when one exists. If multiple children or journeys are active, make the child/journey selection explicit.

## 4. Driver App flow

### 4.1 First-time launch and driver activation

| Step | Screen | Main content / action | Next |
|---|---|---|---|
| D01 | Splash | Kid T branding | Welcome |
| D02 | Welcome | Explain safe journeys, verified drivers and reliable school transport | Login |
| D03 | Driver Login | Registered mobile number and OTP authentication | Account Status |
| D04 | Driver Verification | Identity, license, assigned vehicle and approval status | Profile / Dashboard |
| D05 | Driver Profile Setup | Driver photo, personal information, emergency contact and vehicle assignment if applicable | Dashboard |

Account states include Pending Verification, Approved, Rejected/Documents Required, and Suspended. Only approved and eligible drivers may start assigned trips.

### 4.2 Daily driver journey

| Step | Screen / event | Driver action | Result |
|---|---|---|---|
| D06 | Driver Dashboard | Review today's assigned trips, schedule, vehicle, child count and trip status | Open Trip Details |
| D07 | Assigned Trip Details | Review route, trip type, pickup/drop points, child list and stop sequence | Pre-Trip Check |
| D08 | Pre-Trip Safety Check | Confirm assigned vehicle, vehicle readiness, driver identity and GPS/location availability; report issues | Start Trip when checks pass |
| D09 | Start Trip | Confirm trip and begin authorized location updates | Trip In Progress |
| D10 | Navigation / Next Stop | View current location, next stop, route instructions, remaining stops and permitted child details | Arrived at Pickup |
| D11 | Arrived at Pickup | Confirm arrival at the correct pickup point; view child identity and authorized pickup details | Pickup Verification |
| D12 | Pickup Confirmation | Confirm correct child and complete configured identity/handover checks; record event | Notify parent; next stop |
| D13 | All Pickups Completed | Review picked-up, absent and unresolved children; account for all assigned children | Proceed to destination |
| D14 | Destination Arrival | Navigate to school or authorized drop location | Drop-off |
| D15 | Drop-off Confirmation | Select child, confirm correct authorized handover and record drop-off time | Next child / Complete Trip |
| D16 | Trip Completion | Confirm all children are accounted for and required drop-offs are confirmed; submit trip | Dashboard |

### 4.3 Driver secondary screens

| Screen | Purpose |
|---|---|
| My Trips | Today's and upcoming trips |
| Trip Details | Route, stops and assigned children |
| Navigation | Directions to next stop |
| Student Details | Authorized pickup/drop information |
| Pickup Confirmation | Record child pickup |
| Drop-off Confirmation | Record child handover |
| Trip History | Completed trips |
| Notifications | Trip assignments and changes |
| Vehicle Details | Assigned vehicle |
| Report Issue | Breakdown, delay, absent child or emergency |
| Help & Support | Contact operations/support |
| Profile | Driver details and verification |

### 4.4 Driver bottom navigation

1. Home
2. My Trips
3. History
4. Notifications
5. Profile

During an active trip, prioritize the navigation and next-stop workflow. Avoid requiring the driver to navigate through unrelated menus while driving.

## 5. Connected parent and driver journey

The following table describes the shared morning-trip event sequence.

| Sequence | Driver App event/action | Shared trip event | Parent App result |
|---|---|---|---|
| 1 | Opens assigned trip | Assignment available | Pickup schedule visible |
| 2 | Completes pre-trip checks | Driver/vehicle ready | Driver and vehicle details visible when assigned |
| 3 | Starts trip | Trip started; permitted location updates begin | Tracking becomes available |
| 4 | Marks arrival at pickup | Arrived at pickup | Arrival notification |
| 5 | Confirms child pickup | Child picked up | Pickup confirmation and timestamp |
| 6 | Continues route | Journey in progress / location updates | Live tracking and relevant alerts |
| 7 | Arrives at destination | Destination arrival | Arrival notification when configured |
| 8 | Confirms authorized drop-off | Child dropped off | Drop confirmation and timestamp |
| 9 | Completes trip | Trip completed | Journey completion and history |

Both apps must consume the same authoritative server-side trip and child-journey state. A local screen change alone must not be treated as a confirmed safety event.

## 6. Exceptional and safety flows

| Event | Driver App behavior | Parent App behavior |
|---|---|---|
| Child absent | Mark absent with a reason according to policy | Receive absence notification |
| Parent/guardian unavailable | Report issue and follow the configured escalation procedure | Receive contact/issue notification |
| Driver delayed | Report delay and reason | Receive delay alert; revised ETA only if reliable |
| Vehicle breakdown | Raise breakdown/emergency issue and follow operations procedure | Receive breakdown alert and support instructions |
| GPS unavailable | Show GPS/location error; do not imply tracking is live | Show location unavailable and last update time |
| Network lost | Indicate offline state; safely retry/queue only permitted events | Show stale/unavailable state and last update time |
| Wrong child selected | Prevent or require correction before confirmation | Do not send a false pickup/drop confirmation |
| Unauthorized handover | Block completion and trigger configured escalation | Raise safety alert through configured workflow |
| Trip cancelled | Allow only authorized cancellation flow and record reason | Receive cancellation notification |
| Emergency | Trigger emergency workflow and contact operations | Receive emergency notification and instructions |

### 6.1 Safety requirements

- A driver must not be able to confirm pickup/drop-off for a child outside the assigned trip.
- Confirmation must follow the configured identity and handover procedure.
- Record actor, child, trip, event type, timestamp, and relevant verification outcome for each event.
- Protect against duplicate submissions and out-of-order trip events.
- Server-side authorization must verify the guardian's relationship and access window.
- Stop or restrict location sharing when the authorized journey window ends.
- Clearly distinguish live, delayed, stale, and unavailable location states.
- Provide a safe exception path for missed pickup, failed handover, vehicle issue, and emergency.
- Do not encourage driver interaction with the phone while the vehicle is moving; use safe-stop or voice/navigation patterns where appropriate.

## 7. Suggested journey state model

The exact state names should be finalized with backend/API design. A proposed high-level sequence is:

1. Scheduled
2. Driver Assigned
3. Driver Ready
4. Trip Started
5. Arrived at Pickup
6. Child Picked Up
7. In Transit
8. Arrived at Destination
9. Child Dropped Off
10. Trip Completed

Exception states/events may include Absent, Delayed, Cancelled, GPS Unavailable, Breakdown, Handover Issue, and Emergency. Exceptions should be modeled explicitly rather than silently overwriting the normal journey history.

## 8. Recommended implementation milestones

| Milestone | Scope | Acceptance outcome |
|---|---|---|
| M1 | Parent authentication, profile, child, school and address setup | Parent can create an account and submit a transport request |
| M2 | Driver authentication, verification and profile | Approved driver can access the driver app |
| M3 | Driver dashboard, trip assignment and pre-trip check | Driver can review and prepare an assigned trip |
| M4 | Navigation, pickup and pickup confirmation | Driver can record pickup and parent receives the confirmed event |
| M5 | Parent live tracking | Authorized parent can view active journey and accurate location freshness |
| M6 | Destination, drop-off and trip completion | Driver can confirm authorized drop-off and complete the trip |
| M7 | Notifications, exceptions and journey history | Common safety exceptions are handled and auditable |

**First end-to-end milestone:** Complete one morning journey from parent registration and child setup through driver assignment, pickup, live tracking, and confirmed school drop-off. Then implement the reverse evening journey.

## 9. Items requiring product decisions

The following details need confirmation before final UI and API contracts are locked:

- Whether parents select a transport route or submit a request for school/operations assignment.
- Whether driver-to-parent calls are direct, masked, or routed through operations.
- The exact child identity and authorized handover verification method.
- Whether a child can have multiple authorized guardians and how guardian access is approved.
- The policy for absent children, late pickup, failed handover and emergency escalation.
- The permitted location-sharing window before and after each trip.
- Whether the same driver/vehicle can be assigned to multiple routes or trips in one day.
- Whether pickup/drop confirmation requires an OTP, QR, staff confirmation, or another approved method.

---

**Document note:** This is a proposed product flow specification based on the current Kid T product direction. It is not a statement that every listed screen, policy, or backend behavior has already been implemented.
