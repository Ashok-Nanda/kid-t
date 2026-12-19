# Kid T — Agent Instructions

## Project context
Kid T is a child-transport visibility and safety product. Working tagline: **Trust. Tracking. Transport.** Product surfaces: Parent App, Driver App, and Admin / School Panel.

## Source of truth
- Read `README.md` and relevant files under `docs/` before proposing or changing product behavior.
- Read `docs/product/end-to-end-flow.md` for journey and event flows.
- Read `docs/engineering/technology-stack.md` before selecting libraries or creating application code.
- Follow `docs/engineering/version-control.md` for branches, commits, pull requests and releases.
- Read `docs/planning/project-checklist.md` and update it when work is completed.
- Treat requirements and architecture as drafts until the project owner approves them.
- Record confirmed decisions in `docs/planning/open-questions.md` with rationale and date.
- Preserve the existing folder structure and all skills under `.github/skills/`; extend rather than replace them.

## Safety and privacy
- Child safety and privacy are critical requirements.
- Never expose child or guardian data to unauthorized users.
- Enforce resource- and organization-level authorization on the server for every child, journey, and location resource.
- Share precise location only for an authorized active journey; stop when the journey ends.
- Make stale GPS, offline, and delayed updates explicit.
- Do not log secrets, identity documents, child personal data, or precise location unnecessarily.
- Do not claim legal or regulatory compliance without a qualified review.
- Never describe SHA-256 as encryption.
- Use a modern password hashing algorithm such as Argon2id for passwords; use authenticated encryption (for example AES-256-GCM with managed keys) for sensitive personal data at rest.

## Engineering rules
- The stack document is a recommended baseline, not approval to silently implement every choice. Mark unresolved choices and obtain owner approval before production architecture decisions.
- Do not invent API contracts, physical database schemas, or business rules. Propose them separately and mark them as proposals.
- Keep secrets out of Git. Use environment examples with placeholders only.
- Add tests for behavior and security-sensitive changes.
- Keep changes focused; explain files changed, checks run, and unresolved risks.

## Brand
Use the approved artwork in `assets/brand/kid-t-logo.svg`. Do not redraw, recolor, stretch, or add effects without approval.
