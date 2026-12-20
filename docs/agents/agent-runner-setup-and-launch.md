# Kid T — Agent Runner Setup and Launch Guide

**Purpose:** Give the operator one reliable procedure for launching the Kid T implementation team from an AI coding-agent environment.

**Important:** This guide is platform-neutral. The exact buttons, agent creation syntax, permissions and parallel-run controls depend on the installed coding-agent product. Do not claim agents were launched until that product confirms active runs.

## 1. What the operator provides

The operator should provide the coding-agent environment with:
- Repository: `Ashok-Nanda/kid-t`
- Branch: `main` as the source baseline; agents must create feature branches and must not commit directly to `main`.
- This guide: `docs/agents/agent-runner-setup-and-launch.md`
- Master prompt: `docs/agents/master-orchestrator-prompt.md`
- Role and reporting model: `docs/agents/agent-team-and-orchestration.md`
- Product specification: `docs/production/end-to-end-production-specification.md`
- First boot priority: Parent (Customer) App, tracked in GitHub issue #1.

The operator may paste the Master Orchestrator Prompt into the platform's lead-agent/orchestrator field and provide the document paths as required context or repository instructions.

## 2. Model selection

Use the currently available **Nyan Medium** model for the orchestrator and agents as the initial configuration, if that is the exact model label shown by the platform.

Do not assume Medium can perform every task or that the platform supports parallel agents. The orchestrator must first report:
- Exact platform and model name shown in its UI.
- Whether it supports multiple independent agents running concurrently.
- Maximum concurrent agents and any run/time/token limits.
- Whether agents can access the same repository and create branches/PRs.
- Whether it can run Flutter, Node.js, Docker, emulator and browser tests.
- Whether it preserves run state and can resume after interruption.

If any capability is unavailable, report it and propose a safe fallback. Do not silently simulate agents as if they were running.

## 3. Required agent structure

Create these role slots, subject to platform capacity:
- A0 Chief Orchestrator
- A1 Product / Business Analyst
- A2 UX Research and Product Flow
- A3 UI/UX Design System
- A4 Backend / API
- A5 Database
- A6 Parent App (Flutter)
- A7 Auto Driver App (Flutter)
- A8 Operations Panel (web)
- A9 Integration
- A10 QA Automation
- A11 Security / Privacy
- A12 DevOps / CI-CD
- A13 Documentation

If the platform supports fewer concurrent agents, keep the role ownership and queue independent tasks in waves. Do not remove QA or Security review. Independent workstreams should proceed concurrently wherever dependencies permit.

## 4. First execution cycle — baseline before broad coding

A0 must inspect the actual repository and report:
- Current branch and commit SHA.
- Existing files and real app/service roots.
- Flutter, Node, package-manager and backend versions if present.
- Existing screens, routes, APIs, migrations and tests.
- Exact build/test commands and actual results.
- Missing source folders, placeholder READMEs and incomplete features.
- CI workflows and environment requirements.
- Conflicts, blockers and unresolved Product Owner decisions.

Do not infer implementation from a README or a planned specification.

## 5. First delivery priority — Parent App boot

The first runnable app is the Parent (Customer) App. GitHub issue #1 is the tracking item.

A6 owns the Parent App implementation. A3/A2 provide UI/UX and flows; A4/A5 provide agreed API/data contracts; A10 tests; A11 reviews privacy/security; A9 integrates.

Minimum first boot milestone:
1. Create a real Flutter project under `apps/parent-app/`.
2. Pin/document Flutter and Dart SDK compatibility.
3. Add app entry point, theme/design tokens, navigation and environment configuration.
4. Implement real navigable initial screens: onboarding/auth entry, login/OTP UI states, parent home shell, child list/profile shell.
5. Add loading, empty, error, offline and permission states.
6. Add unit/widget tests and reproducible setup/run instructions.
7. Add CI checks for formatting, analysis and tests.
8. Run on an emulator or physical device and attach genuine evidence.

Do not invent API endpoints. If the backend contract is not ready, use a clearly isolated interface/mock implementation for UI development, label it as development-only, and keep the integration boundary ready for the approved API.

The child remains a parent-managed passenger profile. Do not create a separate Child app/login. Do not build school, school-bus, school-van, school-admin or school ERP features.

## 6. Parallel workstreams

While A6 builds the first Parent App boot milestone, other agents may work concurrently on:
- Shared API contract and backend baseline.
- Database schema and migration plan.
- Parent/Driver/Operations user journeys and design system.
- Driver App and Operations Panel scaffolds/design specifications, without blocking the Parent App boot.
- QA strategy, test fixtures and CI foundation.
- Security/privacy threat model and permission matrix.
- Integration plan and developer documentation.

Use separate branches or clearly assigned file ownership to prevent concurrent edits from overwriting one another. Integrate through reviewed pull requests.

## 7. Definition of a real agent run

For every launched agent, A0 must report:
- Agent ID/name and assigned role.
- Run status returned by the platform (queued/running/completed/failed).
- Assigned task and expected output.
- Repository branch or workspace.
- Last checkpoint and next action.
- Blocker, if any.

A written role list, prompt, GitHub issue or plan is not proof of an active agent.

## 8. Continuous build / test / fix loop

For each feature:
1. Implement against approved requirements and contracts.
2. Run formatter, static analysis, unit/widget/integration tests relevant to the change.
3. Send the change to QA.
4. QA records reproducible defects and failed acceptance criteria.
5. The owning agent fixes each defect and adds/updates regression tests.
6. QA reruns failed tests and verifies the fix.
7. Security reviews sensitive flows and blocks release for unresolved critical/high-risk issues.
8. A0 updates the issue and status report with commit, PR, test evidence and remaining gaps.

Repeat bounded cycles while the platform run is active and within its budget. Persist a checkpoint before stopping. Never claim continuous background work after the platform run has ended.

## 9. Safety and repository rules

- Never commit directly to `main`; use feature branches and PRs.
- Never commit secrets, credentials, production data or real child/location data.
- Use synthetic test data.
- Do not deploy to production, modify production data or change production secrets without explicit human approval.
- Backend is authoritative for authorization and ride-state transitions.
- Child location is shared only with authorized people during the approved ride window.
- Do not invent unresolved pricing, matching, cancellation, verification, emergency or retention policies; raise decisions to the Human Product Owner.
- No fake GPS, fake success, dead buttons or demo-only screens presented as complete features.

## 10. Required operator-facing report

At the end of each execution cycle, A0 must return a concise report:

| Field | Required evidence |
|---|---|
| Platform / model | Exact displayed names |
| Agents | IDs, roles and confirmed run statuses |
| Parent App | Branch, commit/PR, screens and boot result |
| Build | Exact commands and pass/fail output |
| Tests | Counts and failures, not just "tested" |
| QA | Defects, regression results and evidence |
| Security | Findings and release blockers |
| Parallel tracks | Progress and dependencies |
| Blockers | Human decisions or missing permissions |
| Next checkpoint | Exact tasks and owners |

## 11. Copy/paste launch instruction

After providing the repository and the document paths above, paste this instruction into the coding-agent platform:

> Read `docs/agents/agent-runner-setup-and-launch.md`, `docs/agents/master-orchestrator-prompt.md`, `docs/agents/agent-team-and-orchestration.md`, and `docs/production/end-to-end-production-specification.md` from the repository. You are A0, the Chief Orchestrator. First inspect the real repository and report the baseline; do not claim files or apps exist unless verified. Confirm your actual platform capabilities and whether independent agents can run concurrently. Instantiate the defined role slots to the extent supported and report each confirmed run ID/status. Start independent UX, backend/API, database, QA, Security, DevOps and app workstreams in parallel where dependencies allow. The first bootable application milestone is the Flutter Parent (Customer) App tracked by GitHub issue #1. Work on feature branches, use PRs, run real builds and tests, and keep QA/security review independent. Continue bounded implementation and defect-fix cycles while the platform run remains active. Persist checkpoints and report commits, test output, evidence, blockers and next actions. Do not deploy to production or invent unresolved product policies. If you cannot launch multiple agents or run Flutter/emulator tests, state the limitation clearly and do not pretend.

## 12. Antigravity operating assumptions

The operator uses Antigravity with the Gemini Nyan model at Medium setting. Keep the currently selected model and setting; do not spend project time configuring or discussing agent frameworks. Use only the execution and repository capabilities actually available in the Antigravity session. The product requirements and visible app acceptance criteria are the source of truth.

## 13. Product-owner experience: preview-first, no backend knowledge required

The Human Product Owner does not need to understand backend configuration, database internals, API implementation details or agent mechanics to review progress. The orchestrator owns those technical details and explains only decisions or approvals that genuinely require the Product Owner.

The working priority is the product experience:
1. Build the Parent App as the first visible, runnable application.
2. Provide a genuine emulator/device preview with screenshots or a short recording at each review milestone. A design mockup or static screenshot alone is not proof that the app runs.
3. Make every preview navigable and label unfinished controls or flows honestly.
4. Show the Product Owner what changed, what can be tried, what is not ready, and any decision needed in plain language.
5. Continue implementation, integration, testing and defect fixing after each preview. A preview is a review checkpoint, not permission to stop or a claim of completion.
6. Do not ask the Product Owner to inspect backend code or configure technical services unless a specific access/secret/product decision is required. Explain the exact action and why it is needed.

## 14. Preview and acceptance gates

Use these visible milestones for the Parent App:

- **P0 — First boot:** A real Flutter app launches on an emulator or device. Provide build/run evidence and a screenshot.
- **P1 — Navigable UI:** Parent can move through the agreed initial screens; loading, empty, error and offline states are visible and testable.
- **P2 — Connected journey:** Approved backend integration works for the completed flows; show success and failure cases using test accounts/data.
- **P3 — QA preview:** QA has exercised the acceptance criteria, defects are listed, and fixed defects have regression evidence.
- **P4 — Release candidate:** Security/privacy review, integration tests, accessibility/usability checks and release gates are reported. Production deployment still requires explicit human approval.

At every gate, provide a preview artifact and a short plain-language report. If a mobile preview URL is unavailable, provide an emulator/device recording or screenshots plus reproducible run instructions. Never substitute a web-only mockup for the actual Flutter app.

## 15. Work continuity and honest stopping rules

Keep progressing through bounded implementation and review cycles while the Antigravity task/session is actively running and has the required permissions and resources. Before a run ends, save repository changes, update issues, record test results and write a resume checkpoint. If the platform stops, loses access, reaches a limit or needs human input, report the exact reason and the next action. Do not promise that agents will run forever or continue in the background after the platform has stopped.

Use the model currently selected by the operator in Antigravity (reported by the operator as Gemini Nyan Medium). Do not change the model or invent a model identifier. The project requirements and acceptance criteria—not the model brand or agent roster—are the source of truth.

## 16. First deliverable: a complete, interactive Parent App demo

The first user-facing deliverable is not a blank app shell or a collection of design mockups. Build one coherent, polished, navigable Parent (Customer) App demo that feels like opening a real app. The Human Product Owner should be able to launch it and explore the main customer journey without needing backend knowledge.

### Demo experience requirements

- Implement the agreed Parent App screens and navigation as a consistent end-to-end experience, not isolated screen samples.
- Include the core parent journey: welcome/onboarding, sign-in and OTP states, parent home, child profiles, saved addresses, ride booking/request flow, assigned driver/auto details, authorized trip tracking presentation, ride status, ride history and help/support entry points.
- Use realistic synthetic demo data and clearly label any simulated service response, map position, notification or ride state. Never imply that simulated GPS, a simulated driver, or a mock backend is live or real.
- Make primary buttons and navigation functional. No dead buttons. Provide useful empty, loading, validation, error, offline and permission-denied states where relevant.
- Apply a complete UI/UX system: typography, color, spacing, reusable components, icons, forms, cards, bottom navigation, dialogs, accessibility labels and responsive layouts.
- Keep the experience consistent across screens and include sensible back navigation and confirmation for consequential actions.
- Do not add school management, school bus, school van, school-admin or ERP features. Do not create a separate Child App or child login.

### Demo versus production boundary

The demo may use a local mock service and synthetic data so that the complete UI/UX can be explored before backend services are ready. Isolate mock data and service adapters so they can later be replaced by real API integrations without rebuilding the UI. Clearly mark simulated functions and do not claim production authentication, payments, notifications, live location, matching or ride dispatch unless they are actually integrated and verified. Backend implementation can proceed behind the scenes, but it must not block delivery of the first complete interactive demo unless a genuine dependency requires it.

### Preview and feedback loop

1. Deliver the complete runnable demo and give the operator simple steps to open it.
2. Provide a short walkthrough of the available screens and the journeys that can be tested.
3. Let the operator request small UI, UX, wording or flow changes in ordinary language.
4. Apply each requested change, run relevant checks and provide an updated runnable preview.
5. Maintain a concise change log so the operator can see what changed between previews.
6. After the operator accepts the demo experience, continue replacing mock services with verified backend integrations, then complete end-to-end QA and release preparation.

Do not treat the first boot milestone as the final demo. The acceptance target for the first user review is a complete, coherent and interactive Parent App demo.

## 17. Updated copy/paste project instruction

> Work on the Kid T product, not on explaining or showcasing an agent team. Keep the currently selected Antigravity Gemini Nyan Medium setting. Read the production specification, repository baseline, master orchestrator prompt and this guide. First inspect the repository and preserve the existing product requirements. The first visible deliverable is a complete, polished, navigable Flutter Parent (Customer) App demo—not merely a blank shell, static design, or first-launch screen. Implement the core parent journey using clearly labelled synthetic data and an isolated local mock service wherever backend APIs are not ready. Make the main navigation and primary interactions work; include realistic loading, empty, validation, error, offline and permission states. Provide an actual emulator/device preview and simple instructions to open it. Do not fake live GPS, real driver assignment, real authentication or backend success. Do not add school management or a separate Child App. Once the complete demo is available, let the Product Owner request small changes in plain language; apply them, test them and show an updated preview. Continue backend integration, QA, security/privacy checks and defect fixing behind the scenes and report only meaningful decisions or blockers in plain language. Save work and a resume checkpoint whenever the Antigravity session approaches a limit. Do not claim completion without a runnable app and verifiable test evidence.
## 18. Parent App visual design direction — simple, attractive and immediately understandable

Follow this visual direction throughout the complete demo. The target is a trustworthy, modern family service app: friendly and polished, not flashy, and never like a plain government data-entry portal.

### Visual principles

- Use a calm, clean background with clear contrast and generous spacing. Use a restrained, consistent colour palette; reserve stronger colours for primary actions, status and important alerts.
- Use familiar, simple icons with clear labels. Icons must support understanding, not replace text where meaning could be ambiguous. Prefer recognisable symbols for Home, Children, Rides, History, Profile, Help, location and status.
- Use clear typography, readable sizes, strong heading hierarchy and short plain-language labels. Keep forms visually organised into small sections with helpful hints, appropriate input types, validation messages and visible progress where a multi-step flow is needed.
- Design every screen, not only the input fields: include a considered page layout, app bar, cards, section headers, empty states, illustrations or subtle visual accents where useful, buttons, navigation and feedback states.
- Use tasteful backgrounds, subtle elevation, rounded cards and consistent spacing. Avoid clutter, excessive gradients, oversized decoration, tiny text and unnecessary visual effects.
- Add restrained animations and transitions that improve orientation and feedback: screen transitions, button feedback, loading indicators, success confirmation and ride-status changes. Respect reduced-motion/accessibility settings and avoid animation that delays important actions.
- Keep layouts responsive to common Android screen sizes and ensure touch targets, contrast, labels and text scaling are accessible.
- Maintain a shared design system and reusable components so later small changes can be applied consistently across the app.

### Form and interaction quality

A form must never look like a raw list of input boxes. Each form needs a clear title and purpose, grouped fields, readable labels, useful examples/hints, selection controls where appropriate, inline validation, clear primary and secondary actions, and confirmation or next-step feedback. Use suitable UI patterns such as selectable cards, bottom sheets, step indicators and summary cards when they make the task easier. Do not add fields or collect personal/child data that the product requirements do not need.

### Visual acceptance checklist

Before presenting the demo, verify that:
- A parent can understand the purpose of each screen quickly without technical explanation.
- The home screen clearly shows the most useful next action and relevant ride/child information.
- Icons are simple, familiar and accompanied by text where needed.
- Forms are attractive, structured and easy to complete, not plain input-only templates.
- All screens share the same colours, typography, spacing, components and navigation behaviour.
- Animations are subtle, purposeful and do not interfere with usability.
- The app feels complete and trustworthy while simulated features remain clearly identified.

Append this visual direction to the first-deliverable instruction: build a modern, family-friendly, clean and attractive UI/UX with simple understandable icons, clear backgrounds, beautifully structured forms, polished cards and navigation, and subtle useful animations. Avoid both a flashy over-designed look and a plain government-form appearance. Design every screen fully, not just its input fields.