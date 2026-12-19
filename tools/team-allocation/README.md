# Kid T — Team Allocation & Workflow Tooling

Zero-dependency Node.js (`>= 22`, ESM) CLI and validation engine implementing the documented workflow in [`docs/planning/team-structure-and-work-allocation.md`](../../docs/planning/team-structure-and-work-allocation.md) and [`docs/engineering/version-control.md`](../../docs/engineering/version-control.md).

## What This Tooling Enforces

- **Role slots & combination rules (Section 1):** 10 core role slots plus shared Security / Privacy Reviewer; allows smaller teams to combine roles while forbidding removal of QA once active delivery begins or independent security review for child/location/security-sensitive work.
- **16 workstream ownership mappings (Section 2):** Routes Section 2 workstreams and Section 5 work-item workstreams to accountable and supporting roles.
- **Sequential delivery slots & exit gates (Section 3):** Enforces Slot 0 through Slot 6 ordering, lead-role authorization, exit-gate evidence, and Slot 5 Product Owner pilot acceptance.
- **Sprint planning, work items & 7-column board (Sections 4–6):** Enforces single accountable owner, team confirmation before assignment, independent reviewer, API contract publication before client integration, planned `testing` vs completion `testEvidence`, explicit `Blocked` reasons, variable sprint lengths once capacity is confirmed, and unguessed estimates when scope is not yet understood.
- **Team assignment checklist & open decisions (Sections 7–8):** Tracks all 14 assignment checklist items and 5 pending decisions without fabricated member names, GitHub handles, or dates.
- **GitHub & version control checks:** Validates `.github/` templates, labels, workflows, Conventional Commits, branch names, and secret/PII hygiene.

## Quick Start

Run repository artifact validation and the full test suite from the repository root:

```sh
npm run check
```

Individual npm scripts:

```sh
npm run validate   # Runs: node tools/team-allocation/bin/kid-t-team.mjs validate-repo
npm test           # Runs: node --test tools/team-allocation/test/*.test.mjs
```

You can also invoke the CLI directly (after `npm link` or via `node`):

```sh
node tools/team-allocation/bin/kid-t-team.mjs --help
```

## Initial Team State Setup

Start from the unassigned template at `config/team-state.template.json` (copy it to a local working state file outside committed placeholders while assigning real team members):

1. Populate `members[]` with confirmed team members (`id`, `name`, optional `githubUsername`, `roles`, `weeklyCapacityHours`, `confirmed: true`).
2. Record resolved Section 8 decisions in `decisions` (`team_composition`, `flutter_app_ownership`, `admin_api_boundary`, `sprint_schedule`, `mvp_and_pilot_date`) and update `teamAssignmentChecklist` booleans as steps complete.
3. Validate the state file before starting delivery slots or assigning work items:

```sh
node tools/team-allocation/bin/kid-t-team.mjs validate-state --state path/to/team-state.json --json
```

> **Hygiene note:** Do not commit personal details, secrets, credentials, child records, or unconfirmed placeholder names.

## CLI Reference

Global optional flag: `--json` (machine-readable JSON output).

Exit codes:
- `0` — valid / success
- `1` — validation or gate failure
- `2` — usage error, missing argument, I/O error, or invalid JSON

### Subcommands

#### `validate-repo`
Validate canonical config, state template, `.github/ISSUE_TEMPLATE/*`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/labels.yml`, `.github/CODEOWNERS.example`, CI workflow, and preserved `.github/skills/*`.
```sh
kid-t-team validate-repo [--root <dir>] [--json]
```

#### `validate-state`
Validate a team state JSON file (roles, confirmation gates, checklist, decisions, slots, sprints, work items).
```sh
kid-t-team validate-state --state <path> [--json]
```

#### `route-workstream`
Look up a Section 2 ownership workstream (name or slug) or Section 5 work-item workstream.
```sh
kid-t-team route-workstream --workstream <name> [--json]
```

#### `slot-status`
List Slot 0 through Slot 6 statuses, entry readiness, and exit-gate state.
```sh
kid-t-team slot-status --state <path> [--json]
```

#### `slot-start`
Transition a delivery slot to `in_progress` as a confirmed lead member. Dry-run by default; pass `--write` to save the updated state file.
```sh
kid-t-team slot-start --state <path> --slot <slot-id> --actor <member-id> [--write] [--json]
```

#### `slot-approve-gate`
Approve a slot exit gate with lead sign-off and evidence (and `--pilot-accepted-by` or Product Owner in `--approved-by` for `slot-5`). Dry-run by default; pass `--write` to save.
```sh
kid-t-team slot-approve-gate --state <path> --slot <slot-id> --approved-by <id[,id]> --evidence <text> [--pilot-accepted-by <id>] [--write] [--json]
```

#### `validate-issue`
Parse and validate a GitHub work-item issue Markdown file (optionally cross-checking owner/reviewer/dependencies against `--state`).
```sh
kid-t-team validate-issue --file <path> [--state <path>] [--json]
```

#### `validate-pr`
Validate a PR description Markdown file against required sections and security/privacy checklist rules, and optionally validate `--branch`.
```sh
kid-t-team validate-pr --file <path> [--branch <name>] [--json]
```

#### `validate-commit`
Validate a commit message (inline `--message` or `--file`) against Conventional Commits and secret/PII hygiene rules.
```sh
kid-t-team validate-commit (--message <msg> | --file <path>) [--json]
```

#### `board-summary`
Summarize work items across the 7 project board columns (`Backlog`, `Ready`, `In Progress`, `In Review`, `QA / Verification`, `Blocked`, `Done`).
```sh
kid-t-team board-summary --state <path> [--json]
```
