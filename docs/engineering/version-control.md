# Version Control and Release Workflow

**Platform:** Git + GitHub  
**Repository:** `Ashok-Nanda/kid-t`  
**Recommended model:** GitHub Flow with protected `main` and semantic release tags.

This policy is a recommended baseline. Configure repository protections in GitHub settings before production development; documentation alone does not enforce them.

## 1. Branch strategy

- `main`: always keep in a reviewable, stable state. Production releases are tagged from this branch.
- `feature/<short-description>`: new product or engineering work.
- `fix/<short-description>`: normal bug fixes.
- `hotfix/<short-description>`: urgent production fixes.
- `docs/<short-description>`: documentation-only changes.
- `chore/<short-description>`: tooling, dependency and maintenance changes.

Examples:
- `feature/parent-live-tracking`
- `feature/driver-pickup-flow`
- `fix/stale-location-indicator`
- `docs/api-auth-flow`

Create branches from the latest `main`. Keep branches focused and short-lived. Do not commit directly to `main` during normal development.

## 2. Commit message convention

Use Conventional Commits:

`<type>(optional-scope): <short imperative summary>`

Common types:
- `feat`: new functionality
- `fix`: bug fix
- `docs`: documentation
- `refactor`: code restructuring without behavior change
- `test`: tests
- `chore`: maintenance/tooling
- `perf`: performance improvement
- `ci`: CI pipeline changes
- `build`: build/dependency changes
- `revert`: revert a previous commit

Examples:
- `feat(parent): add active journey map`
- `fix(api): reject location updates for ended journeys`
- `docs(security): clarify personal-data encryption`

Write clear messages describing the change. Do not include secrets, personal data, child names, phone numbers or precise location in commit messages.

## 3. Pull request workflow

1. Update local `main` and create a focused branch.
2. Make small, logically grouped commits.
3. Run formatter, lint, type checks and relevant tests locally.
4. Push the branch to GitHub.
5. Open a pull request targeting `main`.
6. Explain purpose, scope, test evidence, screenshots where useful, database migration impact, security/privacy impact and rollback considerations.
7. Obtain at least one reviewer approval for application/backend changes; require the relevant code owner for sensitive areas when CODEOWNERS is configured.
8. Ensure required CI checks pass and resolve review comments.
9. Merge using squash merge by default to keep history readable.
10. Delete the merged branch.

For authentication, child/guardian access, driver verification, location tracking, pickup/drop, encryption and permissions, require explicit security/privacy review before merge.

## 4. GitHub repository protections to configure

- [ ] Protect `main` from force pushes and deletion.
- [ ] Require pull requests before merging.
- [ ] Require at least one approval (increase for sensitive/production changes).
- [ ] Dismiss stale approvals when new commits are pushed.
- [ ] Require CI status checks before merge.
- [ ] Require conversation resolution.
- [ ] Restrict who can bypass protections.
- [ ] Enable secret scanning and push protection where available.
- [ ] Add `CODEOWNERS` for security-sensitive paths when maintainers are assigned.

Exact settings depend on the GitHub plan and repository configuration. Verify the settings in GitHub; do not assume this document has enabled them.

## 5. Version numbering and releases

Use Semantic Versioning: `MAJOR.MINOR.PATCH`.

- MAJOR: incompatible API or product contract changes.
- MINOR: backward-compatible functionality.
- PATCH: backward-compatible bug and security fixes.

While the product is pre-release, use `0.x.y` versions. Start `1.0.0` only when the owner declares the first stable production release. Use pre-release labels such as `0.3.0-beta.1` for pilot builds.

Tag releases from reviewed commits on `main`:
- `v0.1.0`
- `v0.2.0`
- `v0.2.1`

Maintain release notes with features, fixes, migrations, known issues and upgrade/rollback instructions. Version independently for separately shipped apps/services if their release cycles differ; do not force every component to share a version.

## 6. Rollback and hotfix

- Prefer a new corrective commit or a GitHub revert of the faulty merge; do not rewrite shared history.
- For urgent production fixes, branch from the affected release/main, test the fix, and merge through a reviewed PR.
- Database migrations must include a documented compatibility and rollback/forward-fix plan. Do not assume every migration can safely be reversed.
- Record affected release tags, operational steps and verification results.

## 7. Repository hygiene

- Never commit `.env`, private keys, credentials, access tokens, production data, child records, identity documents or database dumps.
- Commit safe example configuration such as `.env.example` with placeholder values only.
- Keep generated build output, caches and local IDE files out of Git using appropriate `.gitignore` rules.
- Review dependency changes and lockfiles.
- Use Git LFS only for approved large binary assets; never use it as a reason to store sensitive personal data.
- Keep the approved logo and brand assets under version control, with source/usage notes where available.

## 8. Definition of a release-ready change

- [ ] PR reviewed and approved.
- [ ] CI checks pass.
- [ ] Tests cover expected behavior and failure cases.
- [ ] Authorization and privacy implications reviewed.
- [ ] Database/API compatibility documented.
- [ ] Release notes and version impact recorded.
- [ ] Deployment and rollback/forward-fix steps documented.
