# Kid T — Parent, Child and Auto Driver App Flows

**Tagline:** Trust. Tracking. Transport.  
**Scope:** Parent, child, and auto-rickshaw driver only.  
**Status:** Proposed product and UX specification.

> Kid T is a direct parent-to-auto-driver child transport service. It is not a school management, school bus, or school van platform. Schools, school administrators, buses, and vans are outside this product scope.

## 1. Product roles

- **Parent / Guardian:** Creates the account, adds and manages child profiles, sets pickup and drop-off details, requests or schedules rides, and monitors the journey.
- **Child:** The passenger whose pickup, journey, and handover are tracked. The child does not need a separate app account in the initial flow.
- **Auto Driver:** Registers, submits identity and auto-rickshaw details for verification, receives ride requests or assigned trips, transports the child, and confirms pickup and handover through the Driver App.

## 2. Parent App — first-time flow

| Step | Screen | Content and action | Next |
|---|---|---|---|
| P01 | Splash | Kid T logo and “Trust. Tracking. Transport.” | Welcome |
| P02 | Welcome | Explain verified auto drivers, child pickup confirmation, live tracking and safe handover | Login / Register |
| P03 | Mobile Login / Register | Enter mobile number | OTP |
| P04 | OTP Verification | Verify mobile number | Parent Profile |
| P05 | Parent Profile | Name, phone number, optional email and photo | Add Child |
| P06 | Add Child | Child name, photo, age/date of birth and any essential care or travel notes | Child Profile |
| P07 | Add Another Child | Add another child or continue | Address Setup |
| P08 | Add Address | Save home and other permitted pickup/drop-off addresses with map pins and clear labels | Ride Setup |
| P09 | Permissions | Explain and request notification/location permissions where relevant | Home |

Existing users go from successful login to Home.

### 2.1 Parent home and child management

| Screen | Content and actions |
|---|---|
| Home Dashboard | Child cards, upcoming ride, active ride, quick Book a Ride / Schedule Ride action, notifications |
| My Children | Add, view, edit, or deactivate a child profile |
| Child Details | Child photo, name, age, parent-defined notes and permitted pickup/drop-off details |
| Saved Addresses | Add, edit, select, and remove authorized addresses |
| Ride History | Past rides, driver, route summary, pickup/drop timestamps and fare |
| Notifications | Ride request, driver acceptance, approaching auto, pickup, delay, drop-off and safety alerts |
| Profile & Settings | Parent account, emergency contacts, privacy, support and settings |

## 3. Parent App — book or schedule a ride

| Step | Screen | Content and action | Next |
|---|---|---|---|
| P10 | Book a Ride | Choose the child who will travel | Select Pickup |
| P11 | Pickup Location | Select saved address or choose a map pin | Select Drop-off |
| P12 | Drop-off Location | Select saved address or choose a map pin | Ride Details |
| P13 | Ride Details | Choose one-way / return if supported, ride date and pickup time; add relevant instructions | Find Auto |
| P14 | Available Auto Drivers | Show eligible verified auto drivers, profile, photo, auto details, estimated arrival and fare/price information where available | Driver Details |
| P15 | Driver Details | Review driver identity/verification status, auto registration details, rating if available and estimated fare | Confirm Request |
| P16 | Confirm Ride Request | Review child, pickup, drop-off, date/time and fare estimate | Waiting for Driver |
| P17 | Waiting for Driver | Show request pending, accepted, declined, or expired states | Ride Confirmed / Retry |
| P18 | Ride Confirmed | Show driver and auto details, confirmed pickup time and contact/help actions | Track Ride |

If the product uses automatic driver matching rather than parent selection, P14–P15 become a matching screen followed by the matched driver's details. The final matching policy is a product decision.

## 4. Parent App — active ride flow

| Step | Screen / event | Parent experience |
|---|---|---|
| P19 | Driver on the Way | See assigned auto's live location, driver details and ETA when reliable |
| P20 | Auto Arrived | Receive arrival notification; see that the auto has reached the pickup point |
| P21 | Child Pickup Confirmation | Receive confirmation only after the driver completes the required child verification/pickup process |
| P22 | Track My Kid | View auto location, route, destination, ride status, last location update and reliable ETA |
| P23 | Delay / Issue | Receive driver-reported delay, route issue, or emergency notification with appropriate next steps |
| P24 | Reached Drop-off | Receive arrival and handover status |
| P25 | Ride Completed | See completed status, pickup/drop timestamps, ride summary and fare |
| P26 | Rate / Report | Optionally rate the ride or report an issue |

### 4.1 Parent active-ride screen

The Track My Kid screen should prioritize:

- Child name and photo.
- Driver name and photo.
- Driver verification indicator.
- Auto-rickshaw registration number and vehicle details.
- Live auto location and route.
- Pickup and drop-off points.
- Ride status: Driver on the Way, Arrived, Child Picked Up, In Transit, Arrived at Drop-off, Completed.
- Last location update time.
- ETA only when location and route data are reliable.
- Call/contact and emergency/help actions according to product policy.

Never label an old location as live. Clearly show stale or unavailable location.

## 5. Driver App — registration and verification

| Step | Screen | Content and action | Next |
|---|---|---|---|
| D01 | Splash | Kid T branding | Welcome |
| D02 | Welcome | Explain child transport trips, verification, pickup and handover responsibilities | Register / Login |
| D03 | Mobile Login / Register | Enter mobile number | OTP |
| D04 | OTP Verification | Verify mobile number | Driver Profile |
| D05 | Personal Details | Name, photo, phone and emergency contact | Identity Verification |
| D06 | Identity Verification | Submit required identity information/documents | License Details |
| D07 | Driving License | Enter and submit driving license details/documents | Auto Details |
| D08 | Auto-Rickshaw Details | Registration number, vehicle photos, make/model and required vehicle documents | Review |
| D09 | Review & Submit | Review driver and auto details; submit for verification | Verification Status |
| D10 | Verification Status | Pending, Approved, Rejected / Documents Required, or Suspended | Dashboard when approved |

Only approved drivers with an eligible auto-rickshaw may accept or start child transport rides. Required documents and verification rules must be finalized for the operating region.

## 6. Driver App — accept and complete a ride

| Step | Screen / event | Driver action | Result |
|---|---|---|---|
| D11 | Driver Dashboard | View availability, ride requests, upcoming rides and active ride | Open request |
| D12 | Ride Request Details | Review pickup/drop-off area, time, child travel requirements and fare/earnings details as permitted | Accept / Decline |
| D13 | Accept Ride | Accept within request validity | Ride Confirmed |
| D14 | Ride Confirmed | Review child, parent contact, pickup point and trip instructions | Start to Pickup |
| D15 | Navigate to Pickup | Navigate to pickup; share location during the authorized approach/journey window | Arrived |
| D16 | Arrived at Pickup | Mark arrival; follow safe pickup procedure | Verify Child |
| D17 | Child Pickup Verification | Confirm the correct child using the configured parent/child verification method | Confirm Pickup |
| D18 | Pickup Confirmed | Record pickup time and update ride status | Start Journey |
| D19 | In-Trip Navigation | Navigate to destination; provide authorized location updates | Arrived at Drop-off |
| D20 | Arrived at Drop-off | Mark arrival and follow authorized handover procedure | Verify Handover |
| D21 | Child Handover Confirmation | Confirm the child is handed to the authorized recipient using the configured verification method | Complete Ride |
| D22 | Ride Completed | Submit final status and trip summary | Dashboard |
| D23 | Ride Summary | View completed ride, duration, fare/earnings and any reported issue | Home |

The driver must not mark a child picked up or dropped off merely by tapping a status button. The required verification and handover procedure must be completed.

## 7. Connected parent and driver journey

| Sequence | Driver App | Shared ride event | Parent App |
|---|---|---|---|
| 1 | Receives ride request | Ride request created | Sees request status |
| 2 | Accepts request | Driver assigned | Sees driver and auto details |
| 3 | Starts toward pickup | Driver en route | Sees approach and reliable ETA |
| 4 | Marks arrived | Arrived at pickup | Receives arrival alert |
| 5 | Verifies child and confirms pickup | Child picked up | Receives pickup confirmation |
| 6 | Navigates to destination | In transit / location updates | Tracks the child's journey |
| 7 | Marks arrival | Arrived at drop-off | Receives arrival alert |
| 8 | Verifies recipient and confirms handover | Child handed over | Receives drop-off confirmation |
| 9 | Completes ride | Ride completed | Sees summary and ride history |

Both apps must use the same authoritative server-side ride and child-journey state. A local screen update is not proof that a pickup or handover was completed.

## 8. Driver App secondary screens

| Screen | Purpose |
|---|---|
| Home | Availability, requests and active ride |
| Ride Requests | New ride requests and request details |
| Upcoming Rides | Accepted and scheduled rides |
| Active Ride | Current ride status and next action |
| Navigation | Route to pickup and drop-off |
| Child Details | Only the information needed for the assigned ride |
| Pickup Verification | Confirm the correct child |
| Handover Verification | Confirm authorized recipient |
| Ride History | Completed and cancelled rides |
| Earnings | Ride earnings and payout information, if supported |
| Auto Details | Registered auto-rickshaw and document status |
| Notifications | Ride requests, changes and alerts |
| Report Issue | Delay, breakdown, absent child, failed handover or emergency |
| Profile | Driver information and verification status |
| Help & Support | Contact support |

Suggested driver bottom navigation: **Home · Rides · Earnings · Notifications · Profile**. During an active ride, prioritize navigation and the next required safety action.

## 9. Exceptions and safety flows

| Event | Driver App behavior | Parent App behavior |
|---|---|---|
| Driver declines request | Record decline; return request to matching/available state | Show request update and next available action |
| No driver accepts | Request expires or matching continues according to policy | Show no driver available; allow retry or reschedule |
| Driver delayed | Report delay and reason | Show delay alert and revised ETA only if reliable |
| Child not present | Do not mark pickup; report absence and follow policy | Notify parent and request instructions as configured |
| Parent unavailable | Follow configured contact and escalation process | Show contact attempt / issue alert |
| Auto breakdown | Stop safely, report issue and trigger support workflow | Send breakdown alert and support instructions |
| GPS unavailable | Show location error and last successful update | Show location unavailable/stale; never imply live tracking |
| Network lost | Show offline state; retry safely; queue only permitted events | Show last update time and stale state |
| Wrong child | Block pickup confirmation and correct the selection | Do not send a false pickup notification |
| Unauthorized recipient | Do not complete handover; trigger escalation | Send safety alert through configured workflow |
| Ride cancelled | Permit only authorized cancellation and record reason | Receive cancellation and next-step information |
| Emergency | Trigger emergency process and contact support | Receive emergency notification and instructions |

### 9.1 Non-negotiable safety requirements

- Only the parent/guardian associated with the child and ride can access that child's journey.
- Drivers can access only children and trip details assigned to their accepted ride.
- Child pickup and drop-off require configured verification, not an unverified button press.
- Record the actor, child, ride, event type, timestamp and verification result.
- Protect against duplicate, replayed and out-of-order event submissions.
- Location sharing is restricted to the authorized ride window and authorized viewers.
- Show live, delayed, stale and unavailable location states distinctly.
- Do not expose a child's personal details beyond what the assigned driver needs.
- Provide a defined escalation path for failed pickup, failed handover, breakdown and emergency.
- Driver interaction must not distract from driving. The driver should use the app only when safely stopped or through an approved hands-free flow.

## 10. Proposed ride state model

Normal ride progression:

1. Request Created
2. Matching / Waiting for Driver
3. Driver Assigned
4. Driver En Route to Pickup
5. Arrived at Pickup
6. Child Pickup Confirmed
7. In Transit
8. Arrived at Drop-off
9. Child Handover Confirmed
10. Ride Completed

Exception events/states may include Request Expired, Driver Declined, No Driver Available, Delayed, Child Absent, Cancelled, GPS Unavailable, Breakdown, Handover Issue and Emergency. Preserve the event history instead of silently overwriting earlier states.

## 11. Recommended implementation milestones

| Milestone | Scope | Acceptance outcome |
|---|---|---|
| M1 | Parent authentication, profile, child profiles and saved addresses | Parent can register and add one or more children |
| M2 | Driver registration, identity/license/auto details and verification | Approved auto driver can access the Driver App |
| M3 | Parent ride request and driver matching/acceptance | Parent can request a ride and an eligible driver can accept |
| M4 | Driver navigation and child pickup verification | Driver can confirm the correct child and parent receives confirmation |
| M5 | Parent live tracking | Authorized parent can track the active ride and see location freshness |
| M6 | Drop-off and authorized handover | Driver can confirm handover and complete the ride |
| M7 | Notifications, exceptions, history and support | Key safety events are visible and auditable |

**First end-to-end milestone:** Parent registers, adds a child and addresses, requests a ride, an approved auto driver accepts, the child is verified at pickup, the parent tracks the journey, and the driver confirms authorized drop-off.

## 12. Product decisions to finalize

- Is the ride on-demand, scheduled, recurring, or a combination?
- Does the parent choose a specific driver, or does Kid T automatically match an available driver?
- Is pricing fixed, distance-based, negotiated, or shown as an estimate before confirmation?
- What is the exact child pickup verification method (parent OTP, child QR, PIN, or another method)?
- What is the exact authorized recipient/handover verification method at drop-off?
- Can more than one child travel in the same auto ride, and under what rules?
- Can a parent add multiple authorized guardians? How is their access approved and revoked?
- Are driver calls direct, masked, or routed through support?
- What are the location-sharing start/end rules?
- What are the cancellation, waiting-time, absent-child and emergency policies?

---

**Document note:** This is a proposed product flow for a direct parent–child–auto-driver service. It does not define a school, school bus, or school van workflow, and it does not claim that the proposed screens or backend behavior are already implemented.
