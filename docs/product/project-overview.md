# Kid T — Project Overview

**Product concept:** Direct child transport coordination between parents/guardians and verified auto-rickshaw drivers.  
**Tagline:** Trust. Tracking. Transport.  
**Status:** Product baseline; detailed implementation requirements are in [the production specification](../production/end-to-end-production-specification.md).

## Product scope

Kid T has three user-facing product surfaces and one shared passenger workflow:

1. **Parent App:** Flutter mobile app for parent registration, child profiles, addresses, ride requests, trip tracking, notifications and history.
2. **Auto Driver App:** Flutter mobile app for driver registration/verification, auto details, ride requests, pickup, trip progress and authorized handover.
3. **Kid T Operations Panel:** Responsive web panel for internal driver verification, ride operations, support, exception handling and audit.
4. **Child workflow:** A child is a passenger profile attached to a ride. In the initial release, the child does not have a separate app or login.

## Explicit exclusions

- School management or school-admin workflows.
- School buses, school vans, bus/van fleet management or school ERP.
- Standalone child login/app in the initial release.

## Core end-to-end outcome

A parent registers, adds a child and addresses, requests a ride, an approved auto driver accepts, the driver verifies the child at pickup, the parent receives updates and authorized live location, and the driver completes an approved handover at drop-off. Both sides can view the trip result. Exceptions must be visible and handled safely.

## Product principles

- Child safety and privacy take priority over convenience.
- Only verified/authorized guardians can access a child's profile and trip.
- Drivers see only the minimum passenger information required for their assigned ride.
- Location is shared only during an authorized ride window.
- Stale or unavailable GPS is clearly labelled; never pretend it is live.
- Pickup and handover require an approved verification process.
- Sensitive access and operational decisions are auditable.
- Every screen must connect to real application behavior; a static demo is not a release.

## Proposed technical baseline

Flutter/Dart for both mobile apps; Next.js/React/TypeScript for the Operations Panel; NestJS/TypeScript backend; PostgreSQL/PostGIS; Redis for ephemeral state; WebSockets for active-trip updates; FCM for push notifications; REST/OpenAPI contracts. These remain recommendations until explicitly approved.

## Success measures to define

Ride request completion, verified-driver coverage, pickup/handover event integrity, location freshness, notification delivery, exception resolution time, app crash-free sessions and support/incident rates. Numerical targets require Product Owner approval.

## Source of truth

The production implementation specification defines required screens, backend capabilities, UX standards, test gates and release evidence. Where older draft documents conflict with this scope, this current overview and the production specification take precedence.
