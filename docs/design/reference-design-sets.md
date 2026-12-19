# UI Reference Design Sets

These are the approved visual reference concepts for the three Kid T platforms. They are design references only; they do not represent implemented screens.

## Parent App

Reference set: Parent App UI board generated on 19 December 2026.

Screens shown:
- **Home / Dashboard** — child summary, today's journey status, and a prominent **Track My Kid** action.
- **Live Tracking** — map-first journey view, current vehicle position, route progress, last location update, and pickup/drop-off status.
- **Child Details** — child profile and linked transport information.
- **Notifications** — pickup, boarding, route, arrival, and safety updates.
- **Profile** — parent account and app preferences.

### Track My Kid — primary screen requirements

The Track My Kid entry point should be prominent on the parent home screen whenever the child has an active or upcoming journey.

The live-tracking screen should present:
- Child name and journey status.
- Vehicle/driver identity and verification status.
- Map with the vehicle's latest reported location and planned route.
- Last location update time; clearly indicate stale or unavailable location data.
- Pickup and drop-off milestones with timestamps when available.
- Estimated arrival only when a reliable backend estimate exists.
- A clear help / contact-school action.

Safety and privacy requirements:
- Only an authenticated, authorized guardian may view the linked child's journey.
- Do not expose a child's location outside an active, permitted journey window.
- Show a visible stale-location state rather than implying that an old position is live.
- Avoid exposing exact home or school coordinates in notifications or public screens.
- Log access to child location data and enforce server-side authorization on every request.

## Driver App

Reference set: Driver App UI board generated on 19 December 2026.

Screens shown:
- Driver Dashboard.
- Assigned Trips.
- Pickup Confirmation.
- Drop-off Confirmation.
- Navigation.

The driver experience should prioritize the next assigned action, child check-in/check-out confirmation, route progress, and clear exception reporting.

## Admin / School Panel

Reference set: Admin / School Panel board generated on 19 December 2026.

Pages shown:
- Dashboard.
- Students.
- Parents.
- Drivers.
- Vehicles.
- Routes.
- Live Tracking.
- Reports.
- Settings.

The panel should use role-based access and audit sensitive student and location operations.

## Design status and implementation note

- These boards are visual references, not production-ready UI assets or working application screens.
- Treat layout, colors, and screen composition as a starting point for detailed UX specifications.
- Validate all flows against the product requirements, child-safety review, accessibility, and actual API capabilities before implementation.
- The generated image files are available in the originating ChatGPT conversation. They have **not** been committed as binary image assets in this repository yet; this document does not embed or pretend to link to those files.
