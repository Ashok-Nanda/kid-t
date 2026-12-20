# Kid T — UI/UX Information Architecture

**Status:** Proposed information architecture. Detailed screen requirements and production UI acceptance rules are in [the production specification](../production/end-to-end-production-specification.md).

## Parent App

- Onboarding and authentication
- Parent profile and settings
- Child list and child profile management
- Saved pickup/drop-off addresses
- Ride request and scheduling (approved options only)
- Driver matching and assigned driver/auto details
- Active ride
  - Driver approaching / arrived
  - Pickup verification result
  - Live map and location freshness
  - In-transit status and reliable ETA
  - Drop-off arrival and handover result
- Ride history and details
- Notifications
- Help, support and report issue

## Child passenger workflow

- Child profile is managed by an authorized parent.
- Child is selected and attached to a ride through a backend-validated flow.
- Pickup and handover verification are represented in both parent and driver experiences.
- No separate child app/login in the initial scope.

## Auto Driver App

- Onboarding and authentication
- Driver profile and identity/licence submission
- Auto-rickshaw details and document upload
- Verification status and resubmission
- Availability (approved drivers only)
- Ride requests and request detail
- Assigned/upcoming rides
- Navigation and pickup arrival
- Child pickup verification
- Active trip and location-sharing state
- Drop-off and authorized handover verification
- Trip history
- Delay, absent child, GPS/network issue, breakdown and support flows
- Settings and document renewal

## Kid T Operations Panel

- Staff authentication and role-aware home
- Driver verification queue and review detail
- Driver and auto records
- Ride operations and assignment
- Active ride monitoring with permission checks
- Exceptions and incident handling
- Parent/driver support
- Audit history
- Staff roles and privacy-safe reports

## Shared design system

Define tokens and reusable components for typography, colors, spacing, surfaces, buttons, fields, cards, status chips, dialogs, bottom sheets, tables, navigation, maps, loading/skeletons, empty/error/offline states and accessible feedback.

## Production UX rule

A screen is complete only when its navigation, fields, validation, backend behavior, loading/empty/error/offline/permission states and tests are implemented. Mockups are design references, not production functionality. No dead buttons, placeholder data or fake live location.

## Explicit exclusions

No school, school bus, school van, school-admin or school ERP screens.
