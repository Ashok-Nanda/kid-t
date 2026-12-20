# Kid T — Human Team and AI Workstream Allocation

**Status:** Proposed role plan. No individual names, GitHub usernames, hiring commitments or delivery dates are assigned. AI-agent operating roles are defined separately in [Agent Roles and Orchestration](../agents/agent-team-and-orchestration.md).

## 1. Product scope

Parallel delivery covers:
- Parent App (Flutter).
- Child passenger workflow across Parent App, Driver App and backend; no standalone child app initially.
- Auto Driver App (Flutter).
- Kid T internal Operations Panel (responsive web).
- Shared backend, database, real-time and notification services.
- UI/UX, QA, Security/Privacy, DevOps and documentation.

School management, school buses, school vans, school-admin workflows and school ERP are out of scope.

## 2. Human role slots

| Role | Primary ownership | Reports to |
|---|---|---|
| Product Owner | Scope, business rules, child-safety decisions, priorities and acceptance | Project sponsor |
| Project Manager / Business Analyst | Backlog, dependencies, delivery coordination and decision log | Product Owner |
| UI/UX Designer | Screen flows, design system, high-fidelity screens and prototypes | Product Owner |
| Backend Lead | NestJS architecture, APIs, authorization, state machine and database | Technical Lead / Product Owner |
| Parent App Engineer | Parent Flutter app and integration | Mobile Lead |
| Driver App Engineer | Auto Driver Flutter app and integration | Mobile Lead |
| Operations Panel Engineer | Internal responsive web panel | Technical Lead |
| QA Lead | Test strategy, automation, regression and release sign-off | Product Owner |
| DevOps / Platform Engineer | CI/CD, staging, secrets, monitoring, backups and rollback | Technical Lead |
| Security / Privacy Reviewer | Child data, guardian authorization, GPS and access-control review | Product Owner |
| Operations Representative | Driver verification and real-world ride/exception process validation | Product Owner |

Roles may be combined in a small team only when workload and independent review remain adequate. QA and security review must not be removed for convenience.

## 3. Parallel workstream ownership

| Workstream | Accountable owner | Supporting roles |
|---|---|---|
| Product scope and acceptance | Product Owner | PM/BA, Operations |
| Parent/child journeys | PM/BA | Product Owner, Designer, Backend, QA |
| Driver onboarding and verification policy | Product Owner | Operations, Backend, Security |
| UX system and screen design | UI/UX Designer | Parent/Driver/Panel engineers, QA |
| Backend APIs and ride state machine | Backend Lead | Data, DevOps, Security, QA |
| Parent App | Parent App Engineer | Designer, Backend, QA |
| Auto Driver App | Driver App Engineer | Designer, Backend, Operations, QA |
| Operations Panel | Operations Panel Engineer | Designer, Backend, Security, QA |
| Database and migrations | Backend Lead | Data Engineer, Security, DevOps |
| End-to-end and regression tests | QA Lead | All engineering owners |
| CI/CD and environments | DevOps Lead | Backend, QA, Security |
| Privacy/security review | Security Reviewer | Backend, QA, Product Owner |
| Pilot operations | Operations Representative | Product Owner, PM/BA, QA |

## 4. Delivery gates

### Gate 0 — Product decisions
Confirm MVP, guardian-child authorization, driver eligibility, pickup verification, handover verification, ride states, exceptions and location policy.

### Gate 1 — UX and architecture
Approve information architecture, complete screen inventory, high-fidelity designs, API contracts, data model, threat model and test plan.

### Gate 2 — Foundation
Clean builds, CI, staging, authentication, roles, migrations, synthetic test data and observability.

### Gate 3 — Parallel app development
Parent App, Driver App, Operations Panel and backend proceed concurrently against approved contracts. QA and security test continuously.

### Gate 4 — Integrated vertical journey
Demonstrate parent request → driver acceptance → verified pickup → live tracking → verified handover → parent completion.

### Gate 5 — Quality and release readiness
All agreed requirements pass, critical/high security and safety defects are closed, exception flows are tested, backup/restore and rollback are rehearsed, and Product Owner approves pilot.

## 5. Work item template

Every issue must include:
- Title and workstream.
- One accountable owner and one reviewer.
- Priority and dependencies.
- Requirement link and observable acceptance criteria.
- Files/modules expected to change.
- Unit/integration/device/security tests required.
- Child/guardian/identity/location data risk classification.
- Build/test evidence and commit/PR link.
- Known limitations and follow-up issues.

## 6. Project board

Recommended columns: Backlog → Ready → In Progress → In Review → QA / Verification → Blocked → Done.

Do not mark a task Done because a screen renders or a build succeeds. Require acceptance evidence and QA review.

## 7. Team assignment checklist

- [ ] Name Product Owner and confirm decision authority.
- [ ] Assign PM/BA and UI/UX Designer.
- [ ] Assign Backend Lead and data ownership.
- [ ] Assign Parent App and Driver App engineers.
- [ ] Assign Operations Panel engineer.
- [ ] Assign QA Lead and independent Security/Privacy Reviewer.
- [ ] Assign DevOps owner and Operations Representative.
- [ ] Confirm actual availability, weekly capacity and review coverage.
- [ ] Create GitHub teams with least-privilege repository access.
- [ ] Create project board and prioritized issues.
- [ ] Map named people to role slots; do not invent names or usernames.

## 8. Decisions still required

Actual team members and capacity; sprint length and start date; final MVP; approved technical stack and hosting; whether the Operations Panel uses a shared NestJS module or separate deployment; pricing/matching and verification policies; staging/pilot plan.
