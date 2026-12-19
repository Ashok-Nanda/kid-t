# Kid T — Agent Instructions

## Project context
Kid T is a child-transport visibility and safety product. Working tagline: **Trust. Tracking. Transport.** Product surfaces: Parent App, Driver App, and Admin / School Platform.

## Source of truth
- Read `README.md` and relevant files under `docs/` before proposing or changing product behavior.
- Treat `docs/product/requirements.md` as a draft baseline, not a complete approved specification.
- Treat all documents marked proposed, conceptual, draft, or open as unapproved until the project owner confirms them.
- Record confirmed decisions in `docs/planning/open-questions.md` with rationale and date.

## Safety and privacy
- Child safety and privacy are critical requirements.
- Never expose child or guardian data to unauthorized users.
- Enforce authorization on the server for every child, journey, and location resource.
- Share precise location only for an authorized active journey; stop when the journey ends.
- Make stale GPS, offline, and delayed updates explicit.
- Do not log secrets, identity documents, child personal data, or precise location unnecessarily.
- Do not claim legal or regulatory compliance without a qualified review.

## Engineering rules
- Do not select a framework, database, cloud, map provider, or notification provider without approval.
- Do not invent API contracts, database schemas, or business rules. Propose them separately and mark them as proposals.
- Keep secrets out of Git. Use environment examples with placeholders only.
- Add tests for behavior and security-sensitive changes.
- Keep changes focused; explain files changed, checks run, and unresolved risks.

## Brand
Use the approved artwork in `assets/brand/kid-t-logo.svg`. Do not redraw, recolor, stretch, or add effects without approval.
