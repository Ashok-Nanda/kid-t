import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  loadConfig,
  loadStateTemplate,
  parseIssueMarkdown,
  validateIssueSubmission,
  validatePullRequestMarkdown,
  validateBranchName,
  validateCommitMessage,
  computeIssueLabels,
} from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const CLI_PATH = path.join(REPO_ROOT, 'tools/team-allocation/bin/kid-t-team.mjs');
const config = loadConfig(REPO_ROOT);

const tempDirs = [];
function makeTempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function runCli(args, cwd = REPO_ROOT) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

function makeConfirmedStateFile(dir, filename = 'state.json') {
  const state = loadStateTemplate(REPO_ROOT);
  state.members = [
    { id: 'm-po', name: 'Asha Nair', githubUsername: 'asha-nair', roles: ['product_owner'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-pm', name: 'Rohan Mehta', githubUsername: null, roles: ['pm_ba'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-be', name: 'Vikram Sen', githubUsername: 'vikram-sen', roles: ['backend_engineer', 'Backend Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-qa', name: 'Priya Iyer', githubUsername: null, roles: ['qa_engineer', 'QA Lead'], weeklyCapacityHours: 30, confirmed: true },
    { id: 'm-sec', name: 'Devika Menon', githubUsername: null, roles: ['security_reviewer'], weeklyCapacityHours: 10, confirmed: true },
  ];
  const filePath = path.join(dir, filename);
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
  return filePath;
}

const VALID_ISSUE_MD = `### Title
Add guardian child-link verification endpoint

### Workstream
Backend

### Owner
Unassigned

### Reviewer
Backend Lead

### Priority
P0

### Dependencies
- None

### Acceptance criteria
- [ ] Rejects unverified guardian link attempts with HTTP 403
- [ ] Writes audit event on successful child link

### Testing
- Unit tests for authorization boundary
- Integration tests with synthetic guardian and child records

### Risk/data classification
child, guardian, identity

### Estimate
TBD
`;

const VALID_PR_MD = `## Purpose
Enforce guardian-child authorization boundary on journey read endpoint.

## Scope
Backend API authorization guard and integration tests.

## Linked Issue
Closes #12

## Workstream
Backend

## Test Evidence
- \`npm test\` passed (24/24 authorization boundary tests)

## Screenshots
Not applicable (backend API change).

## Database Migration Impact
None.

## Security/Privacy Impact
Touches child and guardian access control; verified server-side organization and guardian scoping.
- [x] Security/privacy review completed for authentication, child/guardian access, driver verification, GPS/location, pickup/drop, encryption, or admin permissions

## Rollback / Forward-fix Considerations
Revert PR commit; no schema change involved.
`;

describe('GitHub Issue & PR Parsers, Labels, Branch & Commit Validators', () => {
  it('computes exact Section 6 labels for workstream, priority, area, and security/privacy categories', () => {
    const labels = computeIssueLabels(
      {
        workstream: 'Parent App',
        priority: 'P0',
        areas: ['parent-app', 'api'],
        riskClassification: ['child', 'location'],
        securityCategories: ['child_data', 'gps_location', 'guardian_access'],
        requiresSecurityReview: true,
      },
      config
    );

    for (const expected of [
      'workstream:parent-app',
      'priority:P0',
      'area:parent-app',
      'area:api',
      'security:review-required',
      'privacy:child-data',
      'privacy:location-gps',
      'privacy:guardian-access',
    ]) {
      assert.ok(labels.includes(expected), `Expected computed label: ${expected}; got ${labels.join(', ')}`);
    }

    const nonSensitiveLabels = computeIssueLabels(
      {
        workstream: 'Design',
        priority: 'P2',
        areas: ['docs'],
        riskClassification: [],
        securityCategories: [],
        requiresSecurityReview: false,
      },
      config
    );
    assert.ok(nonSensitiveLabels.includes('workstream:design'));
    assert.ok(nonSensitiveLabels.includes('priority:P2'));
    assert.ok(nonSensitiveLabels.includes('area:docs'));
    assert.equal(nonSensitiveLabels.includes('security:review-required'), false);
  });

  it('parses and validates Section 5 issue Markdown including unassigned backlog & TBD estimate', () => {
    const parsed = parseIssueMarkdown(VALID_ISSUE_MD, config);
    assert.equal(parsed.workstream, 'Backend');
    assert.equal(parsed.priority, 'P0');

    const state = loadStateTemplate(REPO_ROOT);
    const res = validateIssueSubmission(parsed, state, config);
    assert.equal(res.valid, true, `Valid issue failed: ${res.errors.join('; ')}`);

    // Invalid workstream and missing acceptance criteria/testing must fail
    const badIssue = parseIssueMarkdown(
      `### Title
Bad issue

### Workstream
Marketing

### Priority
P9

### Acceptance criteria

### Testing
`,
      config
    );
    const badRes = validateIssueSubmission(badIssue, state, config);
    assert.equal(badRes.valid, false);
    assert.ok(badRes.errors.length > 0);
  });

  it('validates PR Markdown sections and rejects missing sections or unchecked security review', () => {
    const validRes = validatePullRequestMarkdown(VALID_PR_MD, config);
    assert.equal(validRes.valid, true, `Valid PR failed: ${validRes.errors.join('; ')}`);

    const missingSectionsRes = validatePullRequestMarkdown(
      `## Purpose\nQuick fix\n## Scope\nSmall`,
      config
    );
    assert.equal(missingSectionsRes.valid, false);

    const uncheckedSecurityPr = VALID_PR_MD.replace(
      '- [x] Security/privacy review completed',
      '- [ ] Security/privacy review completed'
    );
    const uncheckedRes = validatePullRequestMarkdown(uncheckedSecurityPr, config);
    assert.equal(uncheckedRes.valid, false);
  });

  it('validates branch names per version-control.md §1', () => {
    const validBranches = [
      'main',
      'feature/parent-live-tracking',
      'feature/driver-pickup-flow',
      'fix/stale-location-indicator',
      'hotfix/pickup-auth-guard',
      'docs/api-auth-flow',
      'chore/team-allocation-cli',
    ];
    for (const branch of validBranches) {
      const r = validateBranchName(branch, config);
      assert.equal(r.valid, true, `Branch should be valid: ${branch} (${r.errors.join('; ')})`);
    }

    const invalidBranches = [
      '',
      'feat/parent-tracking',
      'bugfix/auth',
      'feature/',
      'feature/Invalid Uppercase',
      'random-branch',
    ];
    for (const branch of invalidBranches) {
      const r = validateBranchName(branch, config);
      assert.equal(r.valid, false, `Branch should be invalid: ${branch}`);
    }
  });

  it('validates Conventional Commits and rejects secrets and PII per version-control.md §2 & §7', () => {
    const validCommits = [
      'feat(parent): add active journey map',
      'fix(api): reject location updates for ended journeys',
      'docs(security): clarify personal-data encryption',
      'chore: configure team allocation ci',
    ];
    for (const msg of validCommits) {
      const r = validateCommitMessage(msg, config);
      assert.equal(r.valid, true, `Commit should be valid: ${msg} (${r.errors.join('; ')})`);
    }

    const invalidCommits = [
      '',
      'updated some files',
      'FEAT(api): uppercase type',
      'feat(api) missing colon',
      'feat(api): ',
      // Secret / PII leaks in commit messages
      'feat(auth): test with AKIAIOSFODNN7EXAMPLE key',
      'fix(gps): debug coordinate 12.971598, 77.594566',
      'chore(seed): add phone +919876543210 for testing',
      'feat(auth): -----BEGIN PRIVATE KEY-----',
    ];
    for (const msg of invalidCommits) {
      const r = validateCommitMessage(msg, config);
      assert.equal(r.valid, false, `Commit should be rejected: ${msg}`);
    }
  });
});

describe('End-to-End CLI Subprocess (kid-t-team.mjs)', () => {
  it('executes validate-repo, validate-state, route-workstream, and board-summary with exit codes 0 and 1', () => {
    const tmp = makeTempDir('kid-t-cli-');
    const stateFile = makeConfirmedStateFile(tmp);

    // 1. validate-repo
    const repoOk = runCli(['validate-repo', '--root', REPO_ROOT, '--json']);
    assert.equal(repoOk.status, 0, repoOk.stderr);
    assert.equal(JSON.parse(repoOk.stdout).valid, true);

    const emptyDir = makeTempDir('kid-t-empty-');
    const repoBad = runCli(['validate-repo', '--root', emptyDir, '--json']);
    assert.equal(repoBad.status, 1);
    assert.equal(JSON.parse(repoBad.stdout).valid, false);

    // 2. validate-state
    const stateOk = runCli(['validate-state', '--state', stateFile, '--json']);
    assert.equal(stateOk.status, 0, stateOk.stderr);
    assert.equal(JSON.parse(stateOk.stdout).valid, true);

    const badStatePath = path.join(tmp, 'bad-state.json');
    const badState = loadStateTemplate(REPO_ROOT);
    delete badState.decisions.sprint_schedule;
    fs.writeFileSync(badStatePath, JSON.stringify(badState));
    const stateBad = runCli(['validate-state', '--state', badStatePath, '--json']);
    assert.equal(stateBad.status, 1);
    assert.equal(JSON.parse(stateBad.stdout).valid, false);

    // 3. route-workstream
    const routeOk = runCli(['route-workstream', '--workstream', 'Live GPS and real-time delivery', '--json']);
    assert.equal(routeOk.status, 0, routeOk.stderr);
    const routeJson = JSON.parse(routeOk.stdout);
    assert.equal(routeJson.accountableRole, 'Backend Lead');

    const routeBad = runCli(['route-workstream', '--workstream', 'Nonexistent Stream', '--json']);
    assert.equal(routeBad.status, 1);

    // 4. board-summary
    const boardRes = runCli(['board-summary', '--state', stateFile, '--json']);
    assert.equal(boardRes.status, 0, boardRes.stderr);
    const boardJson = JSON.parse(boardRes.stdout);
    const cols = boardJson.columns ?? boardJson;
    for (const col of ['Backlog', 'Ready', 'In Progress', 'In Review', 'QA / Verification', 'Blocked', 'Done']) {
      assert.ok(col in cols, `CLI board-summary missing column: ${col}`);
    }
  });

  it('executes slot-status, slot-start, and slot-approve-gate end-to-end with --write persistence', () => {
    const tmp = makeTempDir('kid-t-cli-slots-');
    const stateFile = makeConfirmedStateFile(tmp);

    // 5. slot-status
    const statusRes = runCli(['slot-status', '--state', stateFile, '--json']);
    assert.equal(statusRes.status, 0, statusRes.stderr);
    const statusParsed = JSON.parse(statusRes.stdout);
    const slots = statusParsed.slots ?? statusParsed;
    assert.ok(slots);

    // 6. slot-start (failure on unauthorized actor -> exit 1)
    const unauthStart = runCli([
      'slot-start',
      '--state', stateFile,
      '--slot', 'slot-0',
      '--actor', 'm-qa',
      '--json',
    ]);
    assert.equal(unauthStart.status, 1);

    // slot-start success with --write
    const authStart = runCli([
      'slot-start',
      '--state', stateFile,
      '--slot', 'slot-0',
      '--actor', 'm-po',
      '--write',
      '--json',
    ]);
    assert.equal(authStart.status, 0, authStart.stderr);
    const afterStart = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    assert.equal(afterStart.slots['slot-0'].status, 'in_progress');

    // 7. slot-approve-gate (failure without non-empty evidence -> exit 1)
    const noEv = runCli([
      'slot-approve-gate',
      '--state', stateFile,
      '--slot', 'slot-0',
      '--approved-by', 'm-po',
      '--evidence', '   ',
      '--json',
    ]);
    assert.equal(noEv.status, 1);

    // slot-approve-gate success with --write
    const approveOk = runCli([
      'slot-approve-gate',
      '--state', stateFile,
      '--slot', 'slot-0',
      '--approved-by', 'm-po,m-pm',
      '--evidence', 'Owner-approved MVP and decision log',
      '--write',
      '--json',
    ]);
    assert.equal(approveOk.status, 0, approveOk.stderr);
    const afterApprove = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    assert.equal(afterApprove.slots['slot-0'].status, 'completed');
    assert.equal(afterApprove.slots['slot-1'].status, 'ready');
  });

  it('executes validate-issue, validate-pr, validate-commit, and returns exit code 2 on usage/IO errors', () => {
    const tmp = makeTempDir('kid-t-cli-gh-');
    const issueFile = path.join(tmp, 'issue.md');
    const badIssueFile = path.join(tmp, 'bad-issue.md');
    const prFile = path.join(tmp, 'pr.md');
    const commitFile = path.join(tmp, 'COMMIT_EDITMSG');

    fs.writeFileSync(issueFile, VALID_ISSUE_MD);
    fs.writeFileSync(badIssueFile, '### Title\nMissing everything');
    fs.writeFileSync(prFile, VALID_PR_MD);
    fs.writeFileSync(commitFile, 'feat(driver): support trip start and stop\n');

    // 8. validate-issue
    const issueOk = runCli(['validate-issue', '--file', issueFile, '--json']);
    assert.equal(issueOk.status, 0, issueOk.stderr);
    assert.equal(JSON.parse(issueOk.stdout).valid, true);

    const issueBad = runCli(['validate-issue', '--file', badIssueFile, '--json']);
    assert.equal(issueBad.status, 1);
    assert.equal(JSON.parse(issueBad.stdout).valid, false);

    // 9. validate-pr
    const prOk = runCli([
      'validate-pr',
      '--file', prFile,
      '--branch', 'feature/guardian-child-auth',
      '--json',
    ]);
    assert.equal(prOk.status, 0, prOk.stderr);
    assert.equal(JSON.parse(prOk.stdout).valid, true);

    const prBadBranch = runCli([
      'validate-pr',
      '--file', prFile,
      '--branch', 'badprefix/something',
      '--json',
    ]);
    assert.equal(prBadBranch.status, 1);
    assert.equal(JSON.parse(prBadBranch.stdout).valid, false);

    // 10. validate-commit (--message and --file)
    const commitMsgOk = runCli([
      'validate-commit',
      '--message', 'fix(api): reject location updates for ended journeys',
      '--json',
    ]);
    assert.equal(commitMsgOk.status, 0, commitMsgOk.stderr);
    assert.equal(JSON.parse(commitMsgOk.stdout).valid, true);

    const commitFileOk = runCli(['validate-commit', '--file', commitFile, '--json']);
    assert.equal(commitFileOk.status, 0, commitFileOk.stderr);
    assert.equal(JSON.parse(commitFileOk.stdout).valid, true);

    const commitBad = runCli([
      'validate-commit',
      '--message', 'wip fixed bug',
      '--json',
    ]);
    assert.equal(commitBad.status, 1);
    assert.equal(JSON.parse(commitBad.stdout).valid, false);

    // Usage / IO errors must exit with code 2
    assert.equal(runCli(['unknown-subcommand']).status, 2);
    assert.equal(runCli(['validate-state']).status, 2);
    assert.equal(runCli(['route-workstream']).status, 2);
    assert.equal(runCli(['validate-state', '--state', path.join(tmp, 'does-not-exist.json')]).status, 2);
  });
});
