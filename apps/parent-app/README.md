# Kid T Parent App — UI Preview

This branch adds the first runnable Flutter UI preview for the Parent App.

## Brand direction
- Primary: Fresh Teal `#0D9488`
- Secondary: Orange `#F59E0B`
- Background: `#F8FAFC`
- Text: `#1E293B`
- Tagline: **Trust. Track. Transparency.**

## Included in this preview
- Home dashboard and upcoming ride card
- Child profile list
- Rides and recent activity
- Parent profile, saved-address entry point, notifications, help and privacy entry points
- Bottom navigation and responsive Material 3 styling
- Explicit demo-only notices for simulated interactions and data

## Run locally
From `apps/parent-app`:

```bash
flutter pub get
flutter run
```

## Preview boundary
This is a UI-only demo with synthetic sample information. Authentication, backend APIs, live GPS, driver assignment, notifications and real ride actions are not connected. Tapping unfinished actions displays a preview notice rather than pretending a real operation succeeded.

Use the feature branch `feature/parent-app-demo-preview`. Merge only after local Flutter analysis and emulator/device review.
