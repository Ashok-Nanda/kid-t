# API Outline — Conceptual Only

No endpoint names, payloads, authentication scheme, or API versioning rules have been approved.

| Capability | Candidate operations |
|---|---|
| Authentication | Sign in/out, refresh session, recover account |
| Guardian / child access | List linked children, view profile, manage authorized relationship |
| Journey visibility | Get active journey and status |
| Location | Submit driver location, retrieve authorized live location |
| Pickup / drop | Record events, retrieve event history |
| Driver verification | Submit evidence, review verification status |
| Admin operations | Manage organization users, drivers, vehicles, routes, assignments |
| Notifications | Register device, manage preferences, retrieve history |

Before implementation define authentication/session lifecycle, role and resource authorization, request/response schemas, error format, idempotency for events, rate limits, location timestamps/accuracy/staleness, and API versioning.
