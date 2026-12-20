import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadConfig,
  loadStateTemplate,
  getSlotStatuses,
  startSlot,
  approveSlotExitGate,
} from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const config = loadConfig(REPO_ROOT);

function makeConfirmedTeamState() {
  const state = loadStateTemplate(REPO_ROOT);
  state.members = [
    { id: 'm-po', name: 'Asha Nair', githubUsername: null, roles: ['product_owner'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-pm', name: 'Rohan Mehta', githubUsername: null, roles: ['pm_ba'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-ux', name: 'Kavya Rao', githubUsername: null, roles: ['ui_ux_designer'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-be', name: 'Vikram Sen', githubUsername: null, roles: ['backend_engineer', 'Backend Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-fl', name: 'Neha Kapoor', githubUsername: null, roles: ['flutter_engineer', 'Flutter Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-ad', name: 'Arjun Das', githubUsername: null, roles: ['admin_web_engineer'], weeklyCapacityHours: 30, confirmed: true },
    { id: 'm-qa', name: 'Priya Iyer', githubUsername: null, roles: ['qa_engineer', 'QA Lead'], weeklyCapacityHours: 30, confirmed: true },
    { id: 'm-do', name: 'Kiran Verma', githubUsername: null, roles: ['devops_engineer', 'DevOps Lead'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-sec', name: 'Devika Menon', githubUsername: null, roles: ['security_reviewer'], weeklyCapacityHours: 10, confirmed: true },
    { id: 'm-ops', name: 'Suresh Pillai', githubUsername: null, roles: ['operations_rep'], weeklyCapacityHours: 10, confirmed: true },
    { id: 'm-unconf', name: 'Unconfirmed Lead', githubUsername: null, roles: ['product_owner'], weeklyCapacityHours: 10, confirmed: false },
  ];
  return state;
}

describe('Delivery Slot Sequential Gating & Lead Authorization (Slot 0–6)', () => {
  it('reports initial statuses with slot-0 ready and slot-1..slot-6 locked', () => {
    const state = makeConfirmedTeamState();
    const statuses = getSlotStatuses(state, config);
    const list = Array.isArray(statuses) ? statuses : Object.values(statuses);
    assert.equal(list.length, 7);
    assert.equal(list[0].id, 'slot-0');
    assert.equal(list[0].status, 'ready');
    for (let i = 1; i <= 6; i++) {
      assert.equal(list[i].id, `slot-${i}`);
      assert.equal(list[i].status, 'locked');
    }
  });

  it('prevents starting locked slots or approving exit gates without evidence or authorized lead', () => {
    const state = makeConfirmedTeamState();

    // Cannot start slot-1 before slot-0 is completed
    assert.throws(() => startSlot(state, 'slot-1', 'm-be', config));

    // Cannot start slot-0 as non-lead (e.g., qa_engineer or backend_engineer) or unconfirmed member
    assert.throws(() => startSlot(state, 'slot-0', 'm-qa', config));
    assert.throws(() => startSlot(state, 'slot-0', 'm-be', config));
    assert.throws(() => startSlot(state, 'slot-0', 'm-unconf', config));
    assert.throws(() => startSlot(state, 'slot-0', 'unknown-member', config));

    // Lead (PO or PM/BA) can start slot-0 without mutating input state
    const started = startSlot(state, 'slot-0', 'm-pm', config);
    assert.equal(state.slots['slot-0'].status, 'ready');
    assert.equal(started.slots['slot-0'].status, 'in_progress');
    assert.equal(started.slots['slot-0'].startedBy, 'm-pm');

    // Cannot start slot-1 while slot-0 is still in_progress
    assert.throws(() => startSlot(started, 'slot-1', 'm-ux', config));

    // Cannot approve exit gate without non-empty evidence
    assert.throws(() =>
      approveSlotExitGate(started, 'slot-0', { approvedBy: ['m-po'], evidence: [] }, config)
    );
    assert.throws(() =>
      approveSlotExitGate(started, 'slot-0', { approvedBy: ['m-po'], evidence: ['   '] }, config)
    );

    // Cannot approve exit gate by non-lead
    assert.throws(() =>
      approveSlotExitGate(started, 'slot-0', { approvedBy: ['m-qa'], evidence: ['MVP signed'] }, config)
    );

    // Valid lead + evidence completes slot-0 and unlocks slot-1 as ready
    const completed0 = approveSlotExitGate(
      started,
      'slot-0',
      { approvedBy: ['m-po'], evidence: ['Owner-approved MVP & open-decision log'] },
      config
    );
    assert.equal(completed0.slots['slot-0'].status, 'completed');
    assert.equal(completed0.slots['slot-0'].exitGate.approved, true);
    assert.equal(completed0.slots['slot-1'].status, 'ready');
  });

  it('progresses sequentially from Slot 0 through Slot 6 enforcing exact leads and Slot 5 PO pilot acceptance', () => {
    let state = makeConfirmedTeamState();

    // Slot 0: PO + PM/BA
    state = startSlot(state, 'slot-0', 'm-po', config);
    state = approveSlotExitGate(
      state,
      'slot-0',
      { approvedBy: 'm-pm', evidence: ['MVP acceptance criteria approved'] },
      config
    );

    // Slot 1: Designer + Backend Lead (reject Flutter Lead)
    assert.throws(() => startSlot(state, 'slot-1', 'm-fl', config));
    state = startSlot(state, 'slot-1', 'm-ux', config);
    state = approveSlotExitGate(
      state,
      'slot-1',
      { approvedBy: ['m-be'], evidence: ['Wireframes, API contract baseline & threat model'] },
      config
    );
    assert.equal(state.slots['slot-2'].status, 'ready');

    // Slot 2: Backend Lead + DevOps Lead (reject Admin Web Engineer)
    assert.throws(() => startSlot(state, 'slot-2', 'm-ad', config));
    state = startSlot(state, 'slot-2', 'm-do', config);
    state = approveSlotExitGate(
      state,
      'slot-2',
      { approvedBy: ['m-be', 'm-do'], evidence: ['Reproducible CI & auth foundation reviewed'] },
      config
    );
    assert.equal(state.slots['slot-3'].status, 'ready');

    // Slot 3: Backend Lead + Admin Web Engineer (reject Operations)
    assert.throws(() => startSlot(state, 'slot-3', 'm-ops', config));
    state = startSlot(state, 'slot-3', 'm-ad', config);
    state = approveSlotExitGate(
      state,
      'slot-3',
      { approvedBy: ['m-ad'], evidence: ['Synthetic test journey configured with authz tests passing'] },
      config
    );
    assert.equal(state.slots['slot-4'].status, 'ready');

    // Slot 4: Flutter Lead only (reject Backend Lead)
    assert.throws(() => startSlot(state, 'slot-4', 'm-be', config));
    state = startSlot(state, 'slot-4', 'm-fl', config);
    assert.throws(() =>
      approveSlotExitGate(
        state,
        'slot-4',
        { approvedBy: ['m-be'], evidence: ['Device tests'] },
        config
      )
    );
    state = approveSlotExitGate(
      state,
      'slot-4',
      { approvedBy: ['m-fl'], evidence: ['E2E test journey verified on test devices'] },
      config
    );
    assert.equal(state.slots['slot-5'].status, 'ready');

    // Slot 5: QA Lead + Security Reviewer, AND Product Owner pilot criteria acceptance
    assert.throws(() => startSlot(state, 'slot-5', 'm-po', config));
    state = startSlot(state, 'slot-5', 'm-qa', config);

    // Reject QA-only without PO pilot criteria acceptance
    assert.throws(() =>
      approveSlotExitGate(
        state,
        'slot-5',
        { approvedBy: ['m-qa', 'm-sec'], evidence: ['Security & regression passed'] },
        config
      )
    );

    // Reject PO-only without QA/Security lead approval
    assert.throws(() =>
      approveSlotExitGate(
        state,
        'slot-5',
        { approvedBy: ['m-po'], pilotCriteriaAcceptedBy: 'm-po', evidence: ['Pilot accepted'] },
        config
      )
    );

    // Succeeds when QA/Security approve AND PO accepts pilot criteria
    state = approveSlotExitGate(
      state,
      'slot-5',
      {
        approvedBy: ['m-qa', 'm-sec'],
        pilotCriteriaAcceptedBy: 'm-po',
        evidence: ['Critical safety/security defects closed; pilot runbooks ready'],
      },
      config
    );
    assert.equal(state.slots['slot-5'].status, 'completed');
    assert.equal(state.slots['slot-6'].status, 'ready');

    // Slot 6: Product Owner + DevOps Lead
    assert.throws(() => startSlot(state, 'slot-6', 'm-fl', config));
    state = startSlot(state, 'slot-6', 'm-po', config);
    state = approveSlotExitGate(
      state,
      'slot-6',
      { approvedBy: ['m-do'], evidence: ['Prod readiness checklist approved & rollback tested'] },
      config
    );
    assert.equal(state.slots['slot-6'].status, 'completed');

    // Cannot re-start an already completed slot
    assert.throws(() => startSlot(state, 'slot-6', 'm-po', config));
  });

  it('also accepts Slot 5 approval when product_owner is included in approvedBy alongside QA/Security lead', () => {
    let state = makeConfirmedTeamState();
    for (const [slotId, actor, approver] of [
      ['slot-0', 'm-po', ['m-po']],
      ['slot-1', 'm-ux', ['m-ux']],
      ['slot-2', 'm-be', ['m-be']],
      ['slot-3', 'm-ad', ['m-ad']],
      ['slot-4', 'm-fl', ['m-fl']],
    ]) {
      state = startSlot(state, slotId, actor, config);
      state = approveSlotExitGate(state, slotId, { approvedBy: approver, evidence: ['Verified'] }, config);
    }

    state = startSlot(state, 'slot-5', 'm-sec', config);
    state = approveSlotExitGate(
      state,
      'slot-5',
      { approvedBy: ['m-sec', 'm-po'], evidence: ['Pilot criteria & security sign-off'] },
      config
    );
    assert.equal(state.slots['slot-5'].status, 'completed');
    assert.equal(state.slots['slot-6'].status, 'ready');
  });
});
