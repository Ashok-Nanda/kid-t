# Kid T — User Journeys

**Scope:** Parent, Child passenger workflow, Auto Driver and internal Operations staff. No school or school-transport workflow.

## Parent / guardian
1. Register or sign in and verify contact details.
2. Complete parent profile.
3. Add one or more child profiles.
4. Add and validate pickup/drop-off addresses.
5. Select a child and request/schedule a ride using approved options.
6. See driver matching and assignment status.
7. Review assigned driver and auto details.
8. Receive driver-arrival and verified pickup updates.
9. Track the active ride with clear location freshness.
10. Receive verified handover/completion update.
11. Review ride history or report an issue.

## Child passenger workflow
1. Parent creates and manages the child profile.
2. Parent selects the child for an authorized ride.
3. Backend attaches the child to the ride after guardian and policy validation.
4. Assigned driver sees only the minimum trip information needed.
5. Driver performs the approved pickup verification.
6. Parent receives the server-confirmed pickup event.
7. Driver performs the approved handover verification at destination.
8. Parent receives the server-confirmed handover event.

The child does not have a separate app/login in the initial release.

## Auto driver
1. Register and verify contact details.
2. Submit identity, driving licence and auto-rickshaw information/documents.
3. Wait for operations review; resolve any resubmission request.
4. Access ride requests only after approval and eligibility checks.
5. Review and accept/decline a ride.
6. Navigate to pickup and record arrival.
7. Verify the correct child and confirm pickup.
8. Share location during the authorized trip window.
9. Reach destination and verify authorized handover.
10. Complete ride and view trip history.
11. Report delays, absent child, breakdown, GPS/network problems or safety issues.

## Kid T operations staff
1. Sign in with assigned role and permissions.
2. Review driver/vehicle verification submissions.
3. Approve, reject or request resubmission with reason and audit trail.
4. Monitor authorized active rides and operational exceptions.
5. Support parent/driver requests and record resolution.
6. Review audit history and privacy-safe operational reports.

## Journey rules
- Every state change is validated by the backend.
- Parents see only authorized children/rides; drivers see only assigned ride data.
- Live location is restricted to the approved ride window.
- Stale/offline location must be labelled accurately.
- Pickup and handover are not complete until approved verification succeeds.
- Matching, pricing, cancellation, emergency and retention policies remain pending until approved.
