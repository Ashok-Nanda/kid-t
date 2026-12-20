# Kid T — Repository Implementation Baseline

**Checked:** 20 December 2026  
**Branch inspected:** main  
**Purpose:** Record what exists in the repository before assigning implementation agents. This is a point-in-time inventory, not a claim that code has been built.

## 1. Observed repository structure

The following application/service paths existed at the time of inspection:
- apps/parent-app/
- apps/driver-app/
- apps/admin-panel/frontend/
- services/api/
- services/admin-api/
- packages/shared/

At inspection time, each of these paths contained only a README.md placeholder. No Flutter pubspec, Dart source, Next.js package manifest, TypeScript source, NestJS module, database migration or automated test file was found under these application/service roots.

## 2. Consequence

The repository contains planning and product documentation plus reserved implementation folders. It does not yet demonstrate a working Parent App, Auto Driver App, Operations Panel or backend. A rendered mockup, static HTML page or README is not an application build.

Do not describe any application as complete until the source, build manifests, integrations, tests and staging evidence exist.

## 3. Required first implementation actions

1. Confirm and freeze the product scope: Parent App, Child passenger workflow, Auto Driver App and internal Kid T Operations Panel.
2. Review and approve unresolved business and child-safety policies.
3. Confirm the target stack and repository layout.
4. Produce approved high-fidelity designs and complete screen/state inventory.
5. Establish backend contracts, data model, authorization and ride state machine.
6. Scaffold each app/service with reproducible build commands and CI.
7. Implement the shared vertical journey and continue the app workstreams in parallel.
8. Require QA evidence and security/privacy review before release.

## 4. Baseline build status

No build result is recorded because the inspected application/service roots did not contain build manifests or application source. The first engineering agent must run the documented clean-checkout reconnaissance and report actual commands/results after scaffolding.

## 5. Scope correction

Older draft placeholders referred to schools, school buses, school vans or school administrators. Those are not part of the current product scope and must not be implemented. The Operations Panel is for Kid T internal operations only. The child is a passenger profile in the initial release, not a separate app/login.

## 6. Revalidation

The orchestrator must re-check the current main branch before implementation. Update this document when code is added, build commands become available, or the architecture changes.
