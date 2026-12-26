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

## Typography system

Use this shared typography scale across the Parent App, Auto Driver App and Operations Panel. Developers should use named design tokens rather than choosing font sizes independently on each screen.

### Font family

- Primary Latin font: **Inter**.
- Telugu and other Indic-script fallback: **Noto Sans Telugu** (and the platform's appropriate Noto Sans script fallback where needed).
- Keep text readable and natural. Do not use decorative display fonts for product UI.

### Type scale

| Token | Size | Line height | Weight | Use |
|---|---:|---:|---|---|
| display | 30 sp | 38 sp | Bold (700) | Rarely used welcome or major feature headline |
| screenTitle | 24 sp | 32 sp | Bold (700) | Main screen title in the app header |
| sectionTitle | 20 sp | 28 sp | Semibold (600) | Major card or page section heading |
| subheading | 16 sp | 24 sp | Semibold (600) | Card title, grouped form heading |
| body | 14 sp | 22 sp | Regular (400) | Main explanatory and descriptive text |
| bodyEmphasis | 14 sp | 22 sp | Semibold (600) | Important values or emphasized body text |
| label | 13 sp | 18 sp | Medium (500) | Field labels, navigation labels, status text |
| caption | 12 sp | 16 sp | Regular (400) | Helper text, timestamps and secondary metadata |
| button | 15 sp | 20 sp | Semibold (600) | Primary and secondary button text |
| input | 16 sp | 24 sp | Regular (400) | Text entered in form fields |

### Hierarchy and emphasis

1. Use one screen title at the top of each screen. Do not make every card title look like a screen title.
2. Use section titles to divide content into meaningful groups.
3. Use subheadings for individual cards and form groups.
4. Keep paragraph/body text at the body token. Use caption only for genuinely secondary information; never use caption for essential instructions.
5. Highlight only the most important action, current ride state, safety warning or key value. Use weight and the approved semantic color; do not bold entire paragraphs.
6. Keep labels visible above or beside fields. Do not rely on placeholder text as the only label.
7. Allow text to wrap naturally. Avoid clipping, forced single-line text or tiny text to fit a layout.

### Implementation rules

- Treat the sizes above as the shared baseline in logical mobile units (Flutter: sp-equivalent text scaling; web: CSS rem tokens). Respect the user's system text scaling and accessibility settings.
- Define named tokens once in the shared theme and reuse them. Do not scatter raw font sizes throughout screen widgets.
- Preserve the same hierarchy across Parent and Driver apps. The Operations Panel may use the same tokens with responsive layout adjustments.
- Use the correct font weight and line height together; do not change size alone to create hierarchy.
- Test on a small Android phone and at increased system font scaling. No text may overlap, truncate essential information or make primary actions inaccessible.
- These values are the default design system, not a restriction on accessibility scaling.
