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
  validateTeamState,
  startSlot,
  approveSlotExitGate,
  createWorkItem,
  assignWorkItem,
  transitionWorkItem,
  createSprint,
  parseIssueMarkdown,
  validateIssueSubmission,
  validatePullRequestMarkdown,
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

function makeConfirmedState() {
  const state = loadStateTemplate(REPO_ROOT);
  state.members = [
    { id: 'm-po', name: 'Asha Nair', githubUsername: 'asha-nair', roles: ['product_owner'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-be', name: 'Vikram Sen', githubUsername: 'vikram-sen', roles: ['backend_engineer', 'Backend Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-fl', name: 'Neha Kapoor', githubUsername: 'neha-kapoor', roles: ['flutter_engineer', 'Flutter Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-qa', name: 'Priya Iyer', githubUsername: 'priya-iyer', roles: ['qa_engineer', 'QA Lead'], weeklyCapacityHours: 30, confirmed: true },
    { id: 'm-sec', name: 'Devika Menon', githubUsername: 'devika-menon', roles: ['security_reviewer'], weeklyCapacityHours: 10, confirmed: true },
  ];
  return state;
}

describe('Challenger Boundary & Immutability Checks', () => {
  it('supports small 2-person team in Slot 0 while enforcing QA before Slot 1 / sprints / active work', () => {
    const state = loadStateTemplate(REPO_ROOT);
    state.members = [
      { id: 'm1', name: 'Person One', githubUsername: null, roles: ['Product Owner', 'PM/BA', 'UI/UX Designer'], weeklyCapacityHours: 40, confirmed: true },
      { id: 'm2', name: 'Person Two', githubUsername: null, roles: ['Backend Lead', 'DevOps Lead', 'Flutter Lead', 'Admin Engineer', 'Operations'], weeklyCapacityHours: 40, confirmed: true },
    ];
    const s1 = startSlot(state, 'slot-0', 'm1', config);
    const s2 = approveSlotExitGate(s1, 'slot-0', { approvedBy: 'm1', evidence: ['MVP signed'] }, config);
    assert.equal(validateTeamState(s2, config).valid, true);
    assert.throws(() => startSlot(s2, 'slot-1', 'm1', config), /qa_engineer/i);
  });

  it('does not mutate input state across slot, work item, and sprint mutators', () => {
    const state = makeConfirmedState();
    const snapshot = JSON.stringify(state);
    const s1 = startSlot(state, 'slot-0', 'm-po', config);
    const s2 = approveSlotExitGate(s1, 'slot-0', { approvedBy: 'm-po', evidence: ['Approved'] }, config);
    const s3 = createWorkItem(s2, { title: 'API Contract', workstream: 'Backend', priority: 'P0', isApiContract: true, acceptanceCriteria: ['Spec ready'], testing: ['Lint'] }, config);
    const s4 = assignWorkItem(s3, 'WI-1', { owner: 'm-be', reviewer: 'm-qa' }, config);
    const s5 = transitionWorkItem(s4, 'WI-1', 'Ready', {}, config);
    createSprint(s5, { name: 'Sprint 1', startDate: '2026-06-01', lengthDays: 10, capacity: 40, participantIds: ['m-be', 'm-qa'], workItemIds: ['WI-1'] }, config);
    assert.equal(JSON.stringify(state), snapshot);
  });
});

describe('Challenger Regression Tests (Reproducible Bugs)', () => {
  it('BUG-1: validateIssueSubmission rejects owner and reviewer resolving to the same member via different identifiers (name vs @githubUsername)', () => {
    const state = makeConfirmedState();
    const md = `### Title
Add driver route endpoint

### Workstream
Backend

### Owner
Vikram Sen

### Reviewer
@vikram-sen

### Priority
P1

### Dependencies
- None

### Acceptance criteria
- [ ] Endpoint returns assigned routes

### Testing
- Unit tests for authorization boundary

### Estimate
TBD
`;
    const res = validateIssueSubmission(md, state, config);
    assert.equal(res.valid, false, 'Expected issue where Owner and Reviewer resolve to the same member m-be to be rejected');
  });

  it('BUG-2: parseIssueMarkdown and validateIssueSubmission reject empty checkboxes (- [ ]) in Acceptance criteria and Testing', () => {
    const state = loadStateTemplate(REPO_ROOT);
    const md = `### Title
Validate empty checklist items

### Workstream
Backend

### Priority
P1

### Dependencies
- None

### Acceptance criteria
- [ ]

### Testing
- [ ]
`;
    const parsed = parseIssueMarkdown(md, config);
    const res = validateIssueSubmission(parsed, state, config);
    assert.equal(res.valid, false, 'Expected empty checkbox "- [ ]" in Acceptance criteria / Testing to be rejected');
  });

  it('BUG-3: validatePullRequestMarkdown handles indented checkboxes and rejects unchecked security review without explicit None impact', () => {
    const indentedValidPr = `## Purpose
Enforce child access boundary.

## Scope
Backend API.

## Linked Issue
Closes #12

## Workstream
Backend

## Test Evidence
npm test passed

## Screenshots
N/A

## Database Migration Impact
None

## Security/Privacy Impact
Touches child and guardian access control.
  - [x] Explicit security/privacy review completed
  - [x] No secrets, \`.env\` files, personal data, child names, phone numbers, identity documents, or precise coordinates included in code, commits, or logs

## Rollback / Forward-fix Considerations
Revert commit.
`;
    const indentedRes = validatePullRequestMarkdown(indentedValidPr, config);
    assert.equal(indentedRes.valid, true, `Expected indented checked security/privacy review checkbox to be accepted: ${indentedRes.errors.join('; ')}`);

    const uncheckedNoImpactTextPr = `## Purpose
Update tracking logic.

## Scope
Backend API.

## Linked Issue
Closes #13

## Workstream
Backend

## Test Evidence
npm test passed

## Screenshots
N/A

## Database Migration Impact
None

## Security/Privacy Impact
- [ ] Explicit security/privacy review completed
- [x] No secrets

## Rollback / Forward-fix Considerations
Revert commit.
`;
    const uncheckedRes = validatePullRequestMarkdown(uncheckedNoImpactTextPr, config);
    assert.equal(uncheckedRes.valid, false, 'Expected PR with unchecked security/privacy review and no explicit "None" impact statement to be rejected');
  });

  it('BUG-4: Done dependency resolution is enforced in validateTeamState/createWorkItem and unpublished api_contract dependencies block skipping In Progress to In Review', () => {
    const state = makeConfirmedState();
    let next = createWorkItem(
      state,
      {
        id: 'wi-api',
        title: 'Publish API contract',
        workstream: 'Backend',
        priority: 'P0',
        isApiContract: true,
        acceptanceCriteria: ['Contract published'],
        testing: ['Schema check'],
      },
      config
    );

    // 4a. validateTeamState must flag Done item with unfinished dependency
    const badDoneState = createWorkItem(
      next,
      {
        id: 'wi-done-early',
        title: 'Prematurely Done item',
        workstream: 'Backend',
        priority: 'P0',
        status: 'Done',
        owner: 'm-be',
        reviewer: 'm-qa',
        dependencies: ['wi-api'],
        acceptanceCriteria: [{ description: 'Done', met: true }],
        testing: ['Unit'],
        testEvidence: ['Passed'],
      },
      config
    );
    const valRes = validateTeamState(badDoneState, config);
    assert.equal(valRes.valid, false, 'Expected validateTeamState to reject Done work item whose dependency wi-api is still Backlog');

    // 4b. Client integration item cannot bypass API-contract gate by jumping Ready -> In Review
    next = createWorkItem(
      next,
      {
        id: 'wi-client',
        title: 'Parent App tracking screen',
        workstream: 'Parent App',
        priority: 'P0',
        owner: 'm-fl',
        reviewer: 'm-qa',
        status: 'Ready',
        dependencies: [{ itemId: 'wi-api', kind: 'api_contract' }],
        acceptanceCriteria: ['Renders live status'],
        testing: ['Widget test'],
      },
      config
    );
    assert.throws(
      () => transitionWorkItem(next, 'wi-client', 'In Review', {}, config),
      /API contract/i,
      'Expected client integration item to be blocked from In Review before API contract dependency is published'
    );
  });

  it('BUG-5: CLI slot-start and slot-approve-gate normalize --slot casing/whitespace in JSON output instead of returning slot: null', () => {
    const tmp = makeTempDir('kid-t-slot-case-');
    const stateFile = path.join(tmp, 'state.json');
    fs.writeFileSync(stateFile, JSON.stringify(makeConfirmedState(), null, 2));

    const startRes = spawnSync(
      process.execPath,
      [CLI_PATH, 'slot-start', '--state', stateFile, '--slot', 'SLOT-0', '--actor', 'm-po', '--write', '--json'],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    assert.equal(startRes.status, 0, startRes.stderr);
    const startJson = JSON.parse(startRes.stdout);
    assert.ok(startJson.slot && startJson.slot.status === 'in_progress', 'Expected slot-start JSON payload to include non-null slot for --slot SLOT-0');

    const approveRes = spawnSync(
      process.execPath,
      [CLI_PATH, 'slot-approve-gate', '--state', stateFile, '--slot', 'SLOT-0', '--approved-by', 'm-po', '--evidence', 'Approved MVP', '--write', '--json'],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    assert.equal(approveRes.status, 0, approveRes.stderr);
    const approveJson = JSON.parse(approveRes.stdout);
    assert.ok(approveJson.slot && approveJson.slot.status === 'completed', 'Expected slot-approve-gate JSON payload to include non-null slot for --slot SLOT-0');
  });

  it('BUG-6: createWorkItem rejects non-positive numeric string estimates ("-1", "0") consistently with numeric estimates', () => {
    const state = makeConfirmedState();
    assert.throws(
      () =>
        createWorkItem(
          state,
          {
            title: 'Negative string estimate',
            workstream: 'Backend',
            priority: 'P1',
            acceptanceCriteria: ['AC1'],
            testing: ['Unit'],
            estimate: '-1',
          },
          config
        ),
      /estimate/i
    );
    assert.throws(
      () =>
        createWorkItem(
          state,
          {
            title: 'Zero string estimate',
            workstream: 'Backend',
            priority: 'P1',
            acceptanceCriteria: ['AC1'],
            testing: ['Unit'],
            estimate: '0',
          },
          config
        ),
      /estimate/i
    );
  });
});
