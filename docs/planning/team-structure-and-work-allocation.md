# Kid T — Team Structure and Work Allocation

**Status:** Proposed team plan. No individual names, GitHub accounts, hiring commitments or delivery dates have been assigned. The project owner must map people to these role slots.

## 1. Team structure

| Team / role slot | Primary ownership | Main outputs |
|---|---|---|
| Product Owner (1) | Product decisions, priorities, acceptance and scope | Approved MVP, decisions, acceptance criteria |
| Project Manager / Business Analyst (1) | Delivery coordination, requirements, dependencies and risks | Backlog, sprint plan, status and decision log |
| UI/UX Designer (1) | Parent, Driver and Admin user experience | Flows, wireframes, design system and approved screens |
| Backend/API Engineers (2) | NestJS modules, API contracts, authorization, database and real-time services | APIs, migrations, tests, OpenAPI docs |
| Flutter Engineers (2) | Parent App and Driver App | Mobile features, GPS, notifications, app tests |
| Admin Web Engineer (1) | Next.js Admin / School Panel frontend | Admin screens, forms, dashboards and API integration |
| QA Engineer (1) | Test strategy, automation, regression and release verification | Test cases, automated suites, defect reports and sign-off |
| DevOps / Platform Engineer (1, shared initially) | Environments, CI/CD, monitoring, backups and deployment | Infrastructure, pipelines, alerts and runbooks |
| Security / Privacy Reviewer (shared specialist) | Threat model, access control, encryption and privacy review | Security findings, risk sign-off and remediation tracking |
| School / Transport Operations Representative (1, part-time) | Validate real operating procedures and exception handling | Operational rules, pilot feedback and workflow approval |

**Suggested full delivery capacity:** 10 core role slots plus shared specialist review. This is a role plan, not a claim that these people are already hired or available. For a smaller team, combine roles only where workload permits; do not remove QA or independent security review for child/location-sensitive features.

## 2. Workstream ownership

| Workstream | Accountable role | Supporting roles |
|---|---|---|
| Product scope and MVP | Product Owner | PM/BA, Operations |
| Requirements and user journeys | PM/BA | Product Owner, Designer, Operations |
| Brand and UI/UX | UI/UX Designer | Product Owner, all app leads |
| Backend architecture and APIs | Backend Lead | Backend Engineer, DevOps, Security |
| Identity, roles and guardian-child access | Backend Lead | Security Reviewer, QA |
| Driver verification | Backend Lead | Admin Engineer, Operations, QA |
| Journey, route and assignment | Backend Lead | Admin Engineer, Flutter Engineers, Operations |
| Live GPS and real-time delivery | Backend Lead | Driver Flutter Engineer, Parent Flutter Engineer, DevOps, QA |
| Parent App | Flutter Lead | Designer, Backend, QA |
| Driver App | Flutter Lead | Backend, Operations, QA |
| Admin / School Panel frontend | Admin Web Engineer | Designer, Backend, QA |
| Admin API/admin workflows | Backend Lead | Admin Web Engineer, QA |
| Database and data protection | Backend Lead | Security Reviewer, DevOps |
| Test automation and release quality | QA Lead | All engineering leads |
| CI/CD, environments and monitoring | DevOps Lead | Backend Lead, QA |
| Pilot operations and support | Operations Representative | Product Owner, PM/BA, QA |

## 3. Delivery slots and sequence

Dates and sprint lengths are deliberately not fixed until team capacity and MVP scope are confirmed. Use these as ordered work slots; a later slot starts when its entry criteria are met.

### Slot 0 — Discovery and decisions
**Lead:** Product Owner + PM/BA  
**Support:** Designer, Operations, Security

- Confirm target operating model and MVP.
- Confirm guardian consent and child-linking rules.
- Define driver verification and handover policy.
- Define journey states and exception handling.
- Confirm stack, privacy classification and launch geography.

**Exit gate:** Owner-approved requirements, user journeys, open-decision log and MVP acceptance criteria.

### Slot 1 — UX and architecture
**Lead:** Designer + Backend Lead  
**Support:** Product Owner, Flutter Lead, Admin Engineer, QA, DevOps, Security

- Design Parent, Driver and Admin user flows.
- Define API contracts and conceptual-to-physical data model.
- Define tenant isolation, authorization and encryption design.
- Define environment and deployment plan.
- Create test strategy and architecture decision records.

**Exit gate:** Approved wireframes, API contract baseline, data model proposal and threat model.

### Slot 2 — Engineering foundation
**Lead:** Backend Lead + DevOps Lead  
**Support:** All engineering leads, QA

- Establish app/service project scaffolds.
- Configure CI, lint, type checks and test runners.
- Configure development/staging environments and secrets handling.
- Implement authentication, sessions, organization roles and audit foundation.
- Add database migration workflow and synthetic seed data.

**Exit gate:** Reproducible builds, passing baseline CI and reviewed authentication/authorization foundation.

### Slot 3 — Core transport operations
**Lead:** Backend Lead + Admin Web Engineer  
**Support:** Flutter Engineers, QA, Operations

- Organization, guardian-child and driver records.
- Driver verification review.
- Vehicle, route, stop and schedule management.
- Journey creation, passenger membership and assignment.
- Admin workflows and audit trail.

**Exit gate:** Admin can configure and assign a test journey using synthetic data with authorization tests passing.

### Slot 4 — Mobile journey experience
**Lead:** Flutter Lead  
**Support:** Backend, Designer, QA, Operations

- Parent journey status and authorized child view.
- Driver assigned-journey view and start/end actions.
- GPS permissions, background behavior and freshness indicators.
- Pickup/drop event workflows and parent notifications.
- Offline retry and duplicate-event protection.

**Exit gate:** End-to-end test journey works on supported test devices; stale/offline states and access boundaries are verified.

### Slot 5 — Quality, safety and pilot
**Lead:** QA Lead + Security Reviewer  
**Support:** Product Owner, Operations, all engineering leads

- Functional, integration, device and regression tests.
- Cross-tenant and cross-child authorization tests.
- GPS, battery, network loss and notification testing.
- Security/privacy review and remediation.
- Pilot runbooks, incident escalation and support training.

**Exit gate:** Product Owner accepts pilot criteria; critical security/safety defects are closed; operational owners are ready.

### Slot 6 — Production readiness and launch
**Lead:** Product Owner + DevOps Lead  
**Support:** QA, Backend Lead, Operations, Security

- Production deployment and backup-restore verification.
- Monitoring, alerts, support and incident response.
- Release notes, rollback/forward-fix plan and app-store release process.
- Controlled rollout and post-launch review.

**Exit gate:** Production readiness checklist approved and rollback path tested.

## 4. Suggested sprint planning rules

- Plan work in short iterations (for example, two-week sprints) only after actual team availability is known.
- Every backlog item has one accountable owner, a reviewer, acceptance criteria, dependencies and test evidence.
- Break work into independently reviewable tasks; avoid assigning one feature to multiple accountable owners.
- Backend publishes/updates API contracts before client integration begins.
- QA participates during design and implementation, not only at the end.
- Security review is mandatory for identity, child data, guardian access, driver verification, GPS, pickup/drop, encryption and admin permissions.
- Track blocked work explicitly; do not mark a task complete while its acceptance criteria are unmet.

## 5. Work item template

For each GitHub issue, include:
- **Title:** action and feature area.
- **Workstream:** Product / Design / Backend / Parent App / Driver App / Admin / QA / DevOps / Security / Operations.
- **Owner:** one named person after team assignment.
- **Reviewer:** relevant lead or reviewer.
- **Priority:** P0 / P1 / P2 / P3.
- **Dependencies:** linked issues or API/design decisions.
- **Acceptance criteria:** observable outcomes.
- **Testing:** required unit/integration/device/security checks.
- **Risk/data classification:** note child, guardian, identity or location data impact.
- **Estimate:** team-agreed estimate; do not guess before scope is understood.

## 6. Project board columns

Recommended GitHub Projects workflow:
1. Backlog
2. Ready
3. In Progress
4. In Review
5. QA / Verification
6. Blocked
7. Done

Use labels for workstream, priority, security/privacy impact and app/service area. Keep one source of truth for issue status.

## 7. Team assignment checklist

- [ ] Name the Product Owner.
- [ ] Name the Project Manager / Business Analyst.
- [ ] Assign UI/UX Designer.
- [ ] Assign Backend Lead and Backend Engineer.
- [ ] Assign Flutter Lead and Parent/Driver app ownership.
- [ ] Assign Admin Web Engineer.
- [ ] Assign QA Lead.
- [ ] Assign DevOps owner.
- [ ] Identify independent Security/Privacy Reviewer.
- [ ] Identify School/Transport Operations Representative.
- [ ] Confirm actual availability and weekly capacity for each person.
- [ ] Create GitHub team(s), grant least-privilege repository access and map members to roles.
- [ ] Create GitHub Project board and initial issues from the approved MVP.
- [ ] Assign issue owners and reviewers only after members are confirmed.

## 8. Decisions still required

- Actual team size, member names and GitHub usernames.
- Whether Parent and Driver Flutter apps are owned by separate developers or one shared mobile team.
- Whether Admin API is a module in the core NestJS API or a separately deployed service.
- Sprint length, start date and capacity.
- MVP scope and pilot date.
