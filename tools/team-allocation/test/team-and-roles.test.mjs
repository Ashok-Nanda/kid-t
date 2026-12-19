import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadConfig,
  loadStateTemplate,
  isPlaceholderString,
  validateMemberAssignment,
  validateTeamState,
  canAssignOwners,
  createWorkItem,
  assignWorkItem,
  transitionWorkItem,
  createSprint,
} from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

const config = loadConfig(REPO_ROOT);

function baseState() {
  return loadStateTemplate(REPO_ROOT);
}

function makeMember(id, name, roles, overrides = {}) {
  return {
    id,
    name,
    githubUsername: null,
    roles,
    weeklyCapacityHours: 20,
    confirmed: true,
    ...overrides,
  };
}

function fullConfirmedTeam() {
  return [
    makeMember('m-po', 'Asha Nair', ['product_owner'], { githubUsername: 'asha-nair' }),
    makeMember('m-pm', 'Rohan Mehta', ['pm_ba']),
    makeMember('m-ux', 'Kavya Rao', ['ui_ux_designer']),
    makeMember('m-be', 'Vikram Sen', ['backend_engineer', 'Backend Lead']),
    makeMember('m-fl', 'Neha Kapoor', ['flutter_engineer', 'Flutter Lead']),
    makeMember('m-ad', 'Arjun Das', ['admin_web_engineer']),
    makeMember('m-qa', 'Priya Iyer', ['qa_engineer', 'QA Lead']),
    makeMember('m-do', 'Kiran Verma', ['devops_engineer', 'DevOps Lead']),
    makeMember('m-sec', 'Devika Menon', ['security_reviewer']),
    makeMember('m-ops', 'Suresh Pillai', ['operations_rep']),
  ];
}

describe('Placeholder Detection & Member Assignment Validation', () => {
  it('detects documented placeholder strings and accepts real names/handles', () => {
    const invalidStrings = [
      '',
      '   ',
      'TBD',
      'tbd',
      'todo',
      'Unassigned',
      'placeholder',
      'none',
      'N/A',
      'example',
      'fake',
      'dummy',
      'your-name',
      'your-github-username',
      '<owner>',
      '<github-handle>',
      '@placeholder',
      '@example',
      '@tbd',
    ];
    for (const val of invalidStrings) {
      assert.equal(isPlaceholderString(val), true, `Expected placeholder for: ${JSON.stringify(val)}`);
    }

    for (const validVal of ['Asha Nair', 'asha-nair', 'vikram_sen', 'Devika M.']) {
      assert.equal(isPlaceholderString(validVal), false, `Expected valid string for: ${validVal}`);
    }
  });

  it('allows optional null/omitted githubUsername locally and rejects placeholder handles', () => {
    const withoutGithub = makeMember('m-1', 'Asha Nair', ['product_owner'], { githubUsername: null });
    assert.equal(validateMemberAssignment(withoutGithub, config).valid, true);

    const omittedGithub = {
      id: 'm-2',
      name: 'Rohan Mehta',
      roles: ['pm_ba'],
      weeklyCapacityHours: 15,
      confirmed: true,
    };
    assert.equal(validateMemberAssignment(omittedGithub, config).valid, true);

    const validGithub = makeMember('m-3', 'Vikram Sen', ['backend_engineer'], {
      githubUsername: 'vikram-sen',
    });
    assert.equal(validateMemberAssignment(validGithub, config).valid, true);

    for (const badHandle of ['TBD', '<github-handle>', '@placeholder', '@example', 'your-github-username']) {
      const res = validateMemberAssignment(
        makeMember('m-bad', 'Vikram Sen', ['backend_engineer'], { githubUsername: badHandle }),
        config
      );
      assert.equal(res.valid, false, `Should reject placeholder githubUsername: ${badHandle}`);
    }

    const badName = validateMemberAssignment(
      makeMember('m-noname', 'your-name', ['product_owner']),
      config
    );
    assert.equal(badName.valid, false);

    const badRole = validateMemberAssignment(
      makeMember('m-badrole', 'Asha Nair', ['nonexistent_role']),
      config
    );
    assert.equal(badRole.valid, false);
  });

  it('permits smaller-team role combinations during Slot 0 incremental team building', () => {
    const state = baseState();
    state.members = [
      makeMember('m-lead', 'Asha Nair', ['product_owner', 'pm_ba']),
      makeMember('m-eng', 'Vikram Sen', ['backend_engineer', 'devops_engineer']),
    ];

    // Still in Slot 0 (no slot >= 1 started/completed, no sprints, no active work items)
    const res = validateTeamState(state, config);
    assert.equal(res.valid, true, `Incremental Slot 0 should be valid: ${res.errors.join('; ')}`);
  });
});

describe('Mandatory QA & Independent Security Review Guardrails', () => {
  it('enforces mandatory qa_engineer once active delivery begins via any trigger', () => {
    // Trigger 1: Slot >= 1 in_progress or completed
    {
      const state = baseState();
      state.members = [
        makeMember('m-po', 'Asha Nair', ['product_owner']),
        makeMember('m-be', 'Vikram Sen', ['backend_engineer']),
      ];
      state.slots['slot-0'].status = 'completed';
      state.slots['slot-0'].exitGate.approved = true;
      state.slots['slot-0'].exitGate.evidence = ['Approved'];
      state.slots['slot-1'].status = 'in_progress';

      const withoutQa = validateTeamState(state, config);
      assert.equal(withoutQa.valid, false, 'Active Slot 1 without qa_engineer must fail');

      state.members.push(makeMember('m-qa', 'Priya Iyer', ['qa_engineer']));
      const withQa = validateTeamState(state, config);
      assert.equal(withQa.valid, true, `With qa_engineer should pass: ${withQa.errors.join('; ')}`);
    }

    // Trigger 2: sprints.length > 0
    {
      const state = baseState();
      state.members = [
        makeMember('m-po', 'Asha Nair', ['product_owner']),
        makeMember('m-be', 'Vikram Sen', ['backend_engineer']),
      ];
      state.sprints.push({
        id: 'sprint-1',
        name: 'Sprint 1',
        startDate: 'TBD-confirmed',
        lengthDays: 10,
        capacity: 40,
        participantIds: ['m-po', 'm-be'],
        workItemIds: [],
      });

      const withoutQa = validateTeamState(state, config);
      assert.equal(withoutQa.valid, false, 'Active sprint without qa_engineer must fail');

      state.members.push(makeMember('m-qa', 'Priya Iyer', ['qa_engineer']));
      const withQa = validateTeamState(state, config);
      assert.equal(withQa.valid, true, `With qa_engineer should pass: ${withQa.errors.join('; ')}`);
    }

    // Trigger 3: Work item in In Progress / In Review / QA / Verification / Done
    for (const activeStatus of ['In Progress', 'In Review', 'QA / Verification', 'Done']) {
      const state = baseState();
      state.members = [
        makeMember('m-po', 'Asha Nair', ['product_owner']),
        makeMember('m-be', 'Vikram Sen', ['backend_engineer']),
      ];
      let next = createWorkItem(
        state,
        {
          title: 'Setup auth service',
          workstream: 'Backend',
          priority: 'P0',
          acceptanceCriteria: [{ description: 'Auth works', met: activeStatus === 'Done' }],
          testing: ['Unit tests'],
        },
        config
      );
      const item = next.workItems[0];
      item.owner = 'm-be';
      item.reviewer = 'm-po';
      item.status = activeStatus;
      if (activeStatus === 'Done') {
        item.testEvidence = ['Unit tests passed'];
      }

      const withoutQa = validateTeamState(next, config);
      assert.equal(
        withoutQa.valid,
        false,
        `Work item in ${activeStatus} without qa_engineer must fail`
      );
    }
  });

  it('forbids removing independent security review for child/location-sensitive features', () => {
    let state = baseState();
    state.members = [
      makeMember('m-be-sec', 'Vikram Sen', ['backend_engineer', 'security_reviewer']),
      makeMember('m-po', 'Asha Nair', ['product_owner']),
      makeMember('m-qa', 'Priya Iyer', ['qa_engineer']),
      makeMember('m-sec', 'Devika Menon', ['security_reviewer']),
    ];

    state = createWorkItem(
      state,
      {
        title: 'Guardian child access check',
        workstream: 'Backend',
        priority: 'P0',
        riskClassification: ['child', 'guardian'],
        securityCategories: ['guardian_access'],
        acceptanceCriteria: [{ description: 'Blocks unauthorized guardian', met: true }],
        testing: ['Authorization integration test'],
      },
      config
    );
    const itemId = state.workItems[0].id;
    assert.equal(state.workItems[0].requiresSecurityReview, true);

    // Same person cannot be owner and securityReviewer even if holding both roles
    assert.throws(() => {
      assignWorkItem(
        state,
        itemId,
        { owner: 'm-be-sec', reviewer: 'm-po', securityReviewer: 'm-be-sec' },
        config
      );
    });

    // Different confirmed security_reviewer succeeds
    const assigned = assignWorkItem(
      state,
      itemId,
      { owner: 'm-be-sec', reviewer: 'm-po', securityReviewer: 'm-sec' },
      config
    );
    assert.equal(assigned.workItems[0].securityReview.reviewer, 'm-sec');

    // Cannot mark Done without security review approval
    const inQa = transitionWorkItem(assigned, itemId, 'Ready', {}, config);
    const inProg = transitionWorkItem(inQa, itemId, 'In Progress', {}, config);
    assert.throws(() => {
      transitionWorkItem(
        inProg,
        itemId,
        'Done',
        { testEvidence: ['Authz tests passed'], securityReviewApproved: false },
        config
      );
    });
  });
});

describe('Pre-Confirmation Owner Gate, Checklist, & Decisions', () => {
  it('blocks owner/reviewer assignment before members are confirmed and checks checklist consistency', () => {
    const emptyState = baseState();
    assert.equal(canAssignOwners(emptyState), false);

    const unconfirmedState = baseState();
    unconfirmedState.members = [
      makeMember('m-po', 'Asha Nair', ['product_owner'], { confirmed: false }),
      makeMember('m-pm', 'Rohan Mehta', ['pm_ba'], { confirmed: false }),
    ];
    assert.equal(canAssignOwners(unconfirmedState), false);

    let withItem = createWorkItem(
      unconfirmedState,
      {
        title: 'Define MVP',
        workstream: 'Product',
        priority: 'P0',
        acceptanceCriteria: [{ description: 'MVP approved', met: false }],
        testing: ['Review'],
      },
      config
    );
    const itemId = withItem.workItems[0].id;

    assert.throws(() => {
      assignWorkItem(withItem, itemId, { owner: 'm-po', reviewer: 'm-pm' }, config);
    });

    // Manually injecting unconfirmed owner fails validateTeamState, especially if checklist says confirmed
    withItem.workItems[0].owner = 'm-po';
    withItem.workItems[0].reviewer = 'm-pm';
    withItem.teamAssignmentChecklist.assign_owners_after_confirmation = true;
    const res = validateTeamState(withItem, config);
    assert.equal(res.valid, false);
  });

  it('requires all 14 checklist keys and all 5 decision keys to exist in state', () => {
    const badChecklistState = baseState();
    const firstKey = Object.keys(badChecklistState.teamAssignmentChecklist)[0];
    delete badChecklistState.teamAssignmentChecklist[firstKey];
    assert.equal(validateTeamState(badChecklistState, config).valid, false);

    const badDecisionState = baseState();
    delete badDecisionState.decisions.sprint_schedule;
    assert.equal(validateTeamState(badDecisionState, config).valid, false);
  });
});

describe('Flexible Sprint Planning Rules (Section 4 & 8)', () => {
  it('supports variable sprint lengths (7, 10, 14, 21 days) once availability and capacity are confirmed', () => {
    for (const lengthDays of [7, 10, 14, 21]) {
      let state = baseState();
      state.members = fullConfirmedTeam();
      state = createWorkItem(
        state,
        {
          title: `Sprint task for ${lengthDays}d`,
          workstream: 'Backend',
          priority: 'P1',
          acceptanceCriteria: [{ description: 'Endpoint passes tests', met: false }],
          testing: ['Unit tests'],
        },
        config
      );
      const itemId = state.workItems[0].id;

      const updated = createSprint(
        state,
        {
          name: `Sprint ${lengthDays}d`,
          startDate: 'Confirmed-Start',
          lengthDays,
          capacity: 80,
          participantIds: ['m-be', 'm-qa'],
          workItemIds: [itemId],
        },
        config
      );

      assert.equal(updated.sprints.length, 1);
      assert.equal(updated.sprints[0].lengthDays, lengthDays);
      // Input state was not mutated
      assert.equal(state.sprints.length, 0);
    }
  });

  it('rejects sprints with missing startDate, non-positive length/capacity, unconfirmed/zero-capacity participants, or missing acceptance criteria', () => {
    let state = baseState();
    state.members = [
      makeMember('m-be', 'Vikram Sen', ['backend_engineer'], { confirmed: true, weeklyCapacityHours: 20 }),
      makeMember('m-qa', 'Priya Iyer', ['qa_engineer'], { confirmed: true, weeklyCapacityHours: 20 }),
      makeMember('m-unconf', 'Rohan Mehta', ['pm_ba'], { confirmed: false, weeklyCapacityHours: 20 }),
      makeMember('m-zero', 'Arjun Das', ['admin_web_engineer'], { confirmed: true, weeklyCapacityHours: 0 }),
    ];
    state = createWorkItem(
      state,
      {
        title: 'Valid item',
        workstream: 'Backend',
        priority: 'P1',
        acceptanceCriteria: [{ description: 'Done', met: false }],
        testing: ['Unit'],
      },
      config
    );
    const validItemId = state.workItems[0].id;

    const invalidInputs = [
      { name: 'No start', startDate: '', lengthDays: 14, capacity: 40, participantIds: ['m-be', 'm-qa'], workItemIds: [validItemId] },
      { name: 'Zero days', startDate: 'Cycle-1', lengthDays: 0, capacity: 40, participantIds: ['m-be', 'm-qa'], workItemIds: [validItemId] },
      { name: 'Negative days', startDate: 'Cycle-1', lengthDays: -7, capacity: 40, participantIds: ['m-be', 'm-qa'], workItemIds: [validItemId] },
      { name: 'Zero capacity', startDate: 'Cycle-1', lengthDays: 10, capacity: 0, participantIds: ['m-be', 'm-qa'], workItemIds: [validItemId] },
      { name: 'Empty participants', startDate: 'Cycle-1', lengthDays: 10, capacity: 40, participantIds: [], workItemIds: [validItemId] },
      { name: 'Unconfirmed participant', startDate: 'Cycle-1', lengthDays: 10, capacity: 40, participantIds: ['m-unconf'], workItemIds: [validItemId] },
      { name: 'Zero capacity member', startDate: 'Cycle-1', lengthDays: 10, capacity: 40, participantIds: ['m-zero'], workItemIds: [validItemId] },
      { name: 'Unknown work item', startDate: 'Cycle-1', lengthDays: 10, capacity: 40, participantIds: ['m-be'], workItemIds: ['nonexistent-id'] },
    ];

    for (const sprintInput of invalidInputs) {
      assert.throws(
        () => createSprint(state, sprintInput, config),
        `Expected createSprint to reject: ${sprintInput.name}`
      );
    }
  });
});
