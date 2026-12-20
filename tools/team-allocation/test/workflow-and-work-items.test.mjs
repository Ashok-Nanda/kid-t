import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadConfig,
  loadStateTemplate,
  resolveWorkstream,
  listWorkstreams,
  getDefaultReviewerRole,
  createWorkItem,
  assignWorkItem,
  transitionWorkItem,
  summarizeBoard,
} from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const config = loadConfig(REPO_ROOT);

function makeConfirmedState() {
  const state = loadStateTemplate(REPO_ROOT);
  state.members = [
    { id: 'm-po', name: 'Asha Nair', githubUsername: null, roles: ['product_owner'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-pm', name: 'Rohan Mehta', githubUsername: null, roles: ['pm_ba'], weeklyCapacityHours: 20, confirmed: true },
    { id: 'm-be', name: 'Vikram Sen', githubUsername: null, roles: ['backend_engineer', 'Backend Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-fl', name: 'Neha Kapoor', githubUsername: null, roles: ['flutter_engineer', 'Flutter Lead'], weeklyCapacityHours: 35, confirmed: true },
    { id: 'm-ad', name: 'Arjun Das', githubUsername: null, roles: ['admin_web_engineer'], weeklyCapacityHours: 30, confirmed: true },
    { id: 'm-qa', name: 'Priya Iyer', githubUsername: null, roles: ['qa_engineer', 'QA Lead'], weeklyCapacityHours: 30, confirmed: true },
    { id: 'm-sec', name: 'Devika Menon', githubUsername: null, roles: ['security_reviewer'], weeklyCapacityHours: 10, confirmed: true },
  ];
  return state;
}

describe('Workstream Router (16 Section 2 & 10 Section 5 Workstreams)', () => {
  const ownershipExpectations = [
    { name: 'Product scope and MVP', slug: 'product-scope-and-mvp', workItemWorkstream: 'Product', accountableRole: 'Product Owner' },
    { name: 'Requirements and user journeys', slug: 'requirements-and-user-journeys', workItemWorkstream: 'Product', accountableRole: 'PM/BA' },
    { name: 'Brand and UI/UX', slug: 'brand-and-ui-ux', workItemWorkstream: 'Design', accountableRole: 'UI/UX Designer' },
    { name: 'Backend architecture and APIs', slug: 'backend-architecture-and-apis', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Identity, roles and guardian-child access', slug: 'identity-roles-and-guardian-child-access', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Driver verification', slug: 'driver-verification', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Journey, route and assignment', slug: 'journey-route-and-assignment', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Live GPS and real-time delivery', slug: 'live-gps-and-real-time-delivery', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Parent App', slug: 'parent-app', workItemWorkstream: 'Parent App', accountableRole: 'Flutter Lead' },
    { name: 'Driver App', slug: 'driver-app', workItemWorkstream: 'Driver App', accountableRole: 'Flutter Lead' },
    { name: 'Admin / School Panel frontend', slug: 'admin-school-panel-frontend', workItemWorkstream: 'Admin', accountableRole: 'Admin Web Engineer' },
    { name: 'Admin API/admin workflows', slug: 'admin-api-admin-workflows', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Database and data protection', slug: 'database-and-data-protection', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead' },
    { name: 'Test automation and release quality', slug: 'test-automation-and-release-quality', workItemWorkstream: 'QA', accountableRole: 'QA Lead' },
    { name: 'CI/CD, environments and monitoring', slug: 'ci-cd-environments-and-monitoring', workItemWorkstream: 'DevOps', accountableRole: 'DevOps Lead' },
    { name: 'Pilot operations and support', slug: 'pilot-operations-and-support', workItemWorkstream: 'Operations', accountableRole: 'Operations Representative' },
  ];

  for (const expected of ownershipExpectations) {
    it(`resolves Section 2 workstream "${expected.name}" (and slug/work-item mapping)`, () => {
      // Note: "Parent App" and "Driver App" match both Section 2 and Section 5; check by slug for unambiguous Section 2 lookup, plus name lookup
      const bySlug = resolveWorkstream(expected.slug, config);
      assert.equal(bySlug.accountableRole, expected.accountableRole);
      assert.equal(bySlug.workItemWorkstream, expected.workItemWorkstream);
      assert.ok(Array.isArray(bySlug.supportingRoles) && bySlug.supportingRoles.length > 0);

      const byNameCase = resolveWorkstream(`  ${expected.name.toUpperCase()}  `, config);
      assert.ok(byNameCase);
    });
  }

  const workItemExpectations = [
    { name: 'Product', defaultReviewerRole: 'Product Owner', minMapped: 2 },
    { name: 'Design', defaultReviewerRole: 'UI/UX Designer', minMapped: 1 },
    { name: 'Backend', defaultReviewerRole: 'Backend Lead', minMapped: 7 },
    { name: 'Parent App', defaultReviewerRole: 'Flutter Lead', minMapped: 1 },
    { name: 'Driver App', defaultReviewerRole: 'Flutter Lead', minMapped: 1 },
    { name: 'Admin', defaultReviewerRole: 'Admin Web Engineer', minMapped: 2 },
    { name: 'QA', defaultReviewerRole: 'QA Lead', minMapped: 1 },
    { name: 'DevOps', defaultReviewerRole: 'DevOps Lead', minMapped: 1 },
    { name: 'Security', defaultReviewerRole: 'Security Reviewer', minMapped: 0 },
    { name: 'Operations', defaultReviewerRole: 'Operations Representative', minMapped: 1 },
  ];

  for (const wi of workItemExpectations) {
    it(`resolves Section 5 work item workstream "${wi.name}" with default reviewer "${wi.defaultReviewerRole}"`, () => {
      assert.equal(getDefaultReviewerRole(wi.name, config), wi.defaultReviewerRole);
      const resolved = resolveWorkstream(wi.name, config);
      assert.ok(resolved);
      if (resolved.kind === 'work_item_workstream') {
        assert.equal(resolved.defaultReviewerRole, wi.defaultReviewerRole);
        assert.equal(resolved.mappedWorkstreams.length, wi.minMapped);
      }
    });
  }

  it('lists workstreams and throws on unknown workstream', () => {
    const listed = listWorkstreams(config);
    assert.ok(listed);
    assert.throws(() => resolveWorkstream('Unknown Magical Workstream', config));
  });
});

describe('Work Item Creation, Single Owner, Estimates & Security Triggers', () => {
  it('allows unassigned Backlog items and unguessed estimates (null / "TBD") while rejecting multi-owner arrays', () => {
    let state = makeConfirmedState();

    state = createWorkItem(
      state,
      {
        title: 'Define guardian consent rules',
        workstream: 'Product',
        priority: 'P0',
        acceptanceCriteria: [{ description: 'Owner signs off consent rules', met: false }],
        testing: ['Requirements review'],
        estimate: null,
      },
      config
    );
    assert.equal(state.workItems[0].owner, null);
    assert.equal(state.workItems[0].reviewer, null);
    assert.equal(state.workItems[0].estimate, null);
    assert.equal(state.workItems[0].status, 'Backlog');

    state = createWorkItem(
      state,
      {
        title: 'Design trip status banner',
        workstream: 'Design',
        priority: 'P1',
        acceptanceCriteria: [{ description: 'Wireframe approved', met: false }],
        testing: ['Design review'],
        estimate: 'TBD',
      },
      config
    );
    assert.equal(state.workItems[1].estimate, 'TBD');

    // Reject multiple owners (array)
    assert.throws(() =>
      createWorkItem(
        state,
        {
          title: 'Multi-owner bad item',
          workstream: 'Backend',
          priority: 'P1',
          owner: ['m-be', 'm-fl'],
          acceptanceCriteria: [{ description: 'Done', met: false }],
          testing: ['Unit'],
        },
        config
      )
    );

    // Reject negative estimate
    assert.throws(() =>
      createWorkItem(
        state,
        {
          title: 'Bad estimate item',
          workstream: 'Backend',
          priority: 'P1',
          acceptanceCriteria: [{ description: 'Done', met: false }],
          testing: ['Unit'],
          estimate: -3,
        },
        config
      )
    );
  });

  it('triggers independent security review for all 8 Section 4 categories and all 4 Section 5 risk tags', () => {
    const state = makeConfirmedState();

    const securityCategories = [
      'identity',
      'child_data',
      'guardian_access',
      'driver_verification',
      'gps_location',
      'pickup_drop',
      'encryption',
      'admin_permissions',
    ];

    for (const cat of securityCategories) {
      const next = createWorkItem(
        state,
        {
          title: `Security item for ${cat}`,
          workstream: 'Backend',
          priority: 'P0',
          securityCategories: [cat],
          acceptanceCriteria: [{ description: 'Verified', met: false }],
          testing: ['Security test'],
        },
        config
      );
      assert.equal(
        next.workItems[0].requiresSecurityReview,
        true,
        `Security category ${cat} must trigger requiresSecurityReview`
      );
      assert.ok(next.workItems[0].labels.includes('security:review-required'));
    }

    const riskTags = ['child', 'guardian', 'identity', 'location'];
    for (const tag of riskTags) {
      const next = createWorkItem(
        state,
        {
          title: `Risk tag item for ${tag}`,
          workstream: 'Backend',
          priority: 'P0',
          riskClassification: [tag],
          acceptanceCriteria: [{ description: 'Verified', met: false }],
          testing: ['Security test'],
        },
        config
      );
      assert.equal(
        next.workItems[0].requiresSecurityReview,
        true,
        `Risk classification ${tag} must trigger requiresSecurityReview`
      );
    }

    // Non-sensitive item does not require security review
    const nonSensitive = createWorkItem(
      state,
      {
        title: 'Update brand footer copy',
        workstream: 'Design',
        priority: 'P3',
        acceptanceCriteria: [{ description: 'Copy matches brand', met: false }],
        testing: ['Visual review'],
      },
      config
    );
    assert.equal(nonSensitive.workItems[0].requiresSecurityReview, false);
  });
});

describe('Workflow Gates: API Contract First, Blocked Reason, Done Gate, & 7-Column Board', () => {
  it('enforces owner/reviewer assignment before leaving Backlog', () => {
    let state = makeConfirmedState();
    state = createWorkItem(
      state,
      {
        title: 'Setup CI',
        workstream: 'DevOps',
        priority: 'P1',
        acceptanceCriteria: [{ description: 'CI runs checks', met: false }],
        testing: ['Pipeline run'],
      },
      config
    );
    const id = state.workItems[0].id;

    for (const col of ['Ready', 'In Progress', 'In Review', 'QA / Verification', 'Done']) {
      assert.throws(
        () => transitionWorkItem(state, id, col, {}, config),
        `Unassigned item must not move from Backlog to ${col}`
      );
    }

    // Reviewer cannot be same as owner
    assert.throws(() => assignWorkItem(state, id, { owner: 'm-be', reviewer: 'm-be' }, config));
  });

  it('blocks client integration items (Parent App, Driver App, Admin) from In Progress until API contract is published/Done', () => {
    for (const clientWorkstream of ['Parent App', 'Driver App', 'Admin']) {
      let state = makeConfirmedState();

      // Create API contract item
      state = createWorkItem(
        state,
        {
          id: 'wi-api',
          title: 'Publish journey status OpenAPI contract',
          workstream: 'Backend',
          priority: 'P0',
          isApiContract: true,
          acceptanceCriteria: [{ description: 'Contract approved', met: false }],
          testing: ['Schema lint'],
        },
        config
      );
      state = assignWorkItem(state, 'wi-api', { owner: 'm-be', reviewer: 'm-qa' }, config);

      // Create general non-API item
      state = createWorkItem(
        state,
        {
          id: 'wi-general',
          title: 'Design system typography tokens',
          workstream: 'Design',
          priority: 'P2',
          acceptanceCriteria: [{ description: 'Tokens exported', met: false }],
          testing: ['Visual check'],
        },
        config
      );
      state = assignWorkItem(state, 'wi-general', { owner: 'm-po', reviewer: 'm-pm' }, config);

      // Create client integration item depending on both API contract & general item
      state = createWorkItem(
        state,
        {
          id: 'wi-client',
          title: `Integrate ${clientWorkstream} journey screen`,
          workstream: clientWorkstream,
          priority: 'P0',
          dependencies: [
            { itemId: 'wi-api', kind: 'api_contract' },
            { itemId: 'wi-general', kind: 'general' },
          ],
          acceptanceCriteria: [{ description: 'Renders live status', met: false }],
          testing: ['Widget/integration tests'],
        },
        config
      );
      state = assignWorkItem(state, 'wi-client', { owner: 'm-fl', reviewer: 'm-qa' }, config);
      state = transitionWorkItem(state, 'wi-client', 'Ready', {}, config);

      // Must fail entering In Progress because API contract is not published/Done
      assert.throws(
        () => transitionWorkItem(state, 'wi-client', 'In Progress', {}, config),
        `${clientWorkstream} must be blocked from In Progress before API contract is published`
      );

      // Complete API contract item (publishes contract) while leaving wi-general in Backlog
      state = transitionWorkItem(state, 'wi-api', 'Ready', {}, config);
      state = transitionWorkItem(state, 'wi-api', 'In Progress', {}, config);
      state = transitionWorkItem(
        state,
        'wi-api',
        'Done',
        { acceptanceCriteriaMet: [true], testEvidence: ['OpenAPI validated'] },
        config
      );
      assert.equal(state.workItems.find((w) => w.id === 'wi-api').apiContractPublished, true);

      // Now client integration CAN enter In Progress (general dependency does not block In Progress)
      const inProg = transitionWorkItem(state, 'wi-client', 'In Progress', {}, config);
      assert.equal(inProg.workItems.find((w) => w.id === 'wi-client').status, 'In Progress');

      // But wi-client CANNOT enter Done while wi-general is still not Done
      assert.throws(() =>
        transitionWorkItem(
          inProg,
          'wi-client',
          'Done',
          { acceptanceCriteriaMet: [true], testEvidence: ['Widget tests passed'] },
          config
        )
      );
    }
  });

  it('requires blockerReason for Blocked and enforces full Done gate (criteria, testEvidence, deps, security approval)', () => {
    let state = makeConfirmedState();
    state = createWorkItem(
      state,
      {
        id: 'wi-sec',
        title: 'Encrypt guardian phone numbers at rest',
        workstream: 'Backend',
        priority: 'P0',
        securityCategories: ['encryption'],
        riskClassification: ['guardian'],
        acceptanceCriteria: [
          { description: 'Uses AES-256-GCM', met: false },
          { description: 'Key rotation documented', met: false },
        ],
        testing: ['Crypto unit tests', 'Security review'],
      },
      config
    );
    state = assignWorkItem(
      state,
      'wi-sec',
      { owner: 'm-be', reviewer: 'm-qa', securityReviewer: 'm-sec' },
      config
    );
    state = transitionWorkItem(state, 'wi-sec', 'Ready', {}, config);
    state = transitionWorkItem(state, 'wi-sec', 'In Progress', {}, config);

    // Blocked without reason throws
    assert.throws(() => transitionWorkItem(state, 'wi-sec', 'Blocked', {}, config));
    assert.throws(() => transitionWorkItem(state, 'wi-sec', 'Blocked', { blockerReason: '   ' }, config));

    // Blocked with reason succeeds
    const blocked = transitionWorkItem(
      state,
      'wi-sec',
      'Blocked',
      { blockerReason: 'Waiting for KMS key policy decision' },
      config
    );
    assert.equal(blocked.workItems[0].status, 'Blocked');
    assert.equal(blocked.workItems[0].blockerReason, 'Waiting for KMS key policy decision');

    // Resume In Progress -> In Review -> QA / Verification
    let active = transitionWorkItem(blocked, 'wi-sec', 'In Progress', {}, config);
    active = transitionWorkItem(active, 'wi-sec', 'In Review', {}, config);
    active = transitionWorkItem(active, 'wi-sec', 'QA / Verification', {}, config);

    // Done fails when acceptanceCriteria not all met
    assert.throws(() =>
      transitionWorkItem(
        active,
        'wi-sec',
        'Done',
        {
          acceptanceCriteriaMet: [true, false],
          testEvidence: ['Crypto tests passed'],
          securityReviewApproved: true,
        },
        config
      )
    );

    // Done fails when testEvidence is empty (even if planned `testing` is populated)
    assert.throws(() =>
      transitionWorkItem(
        active,
        'wi-sec',
        'Done',
        {
          acceptanceCriteriaMet: [true, true],
          testEvidence: [],
          securityReviewApproved: true,
        },
        config
      )
    );

    // Done fails when securityReviewApproved is false
    assert.throws(() =>
      transitionWorkItem(
        active,
        'wi-sec',
        'Done',
        {
          acceptanceCriteriaMet: [true, true],
          testEvidence: ['Crypto tests passed'],
          securityReviewApproved: false,
        },
        config
      )
    );

    // Done succeeds when all gate conditions are satisfied
    const doneState = transitionWorkItem(
      active,
      'wi-sec',
      'Done',
      {
        acceptanceCriteriaMet: [true, true],
        testEvidence: ['Crypto tests passed: 14/14'],
        securityReviewApproved: true,
      },
      config
    );
    assert.equal(doneState.workItems[0].status, 'Done');
    assert.equal(doneState.workItems[0].securityReview.approved, true);
    // Input state remained unchanged
    assert.equal(state.workItems[0].status, 'In Progress');
  });

  it('summarizes board across all 7 documented Section 6 columns', () => {
    let state = makeConfirmedState();
    state = createWorkItem(
      state,
      {
        id: 'wi-1',
        title: 'Task 1',
        workstream: 'Product',
        priority: 'P0',
        acceptanceCriteria: [{ description: 'Done', met: false }],
        testing: ['Review'],
      },
      config
    );
    state = createWorkItem(
      state,
      {
        id: 'wi-2',
        title: 'Task 2',
        workstream: 'Backend',
        priority: 'P1',
        acceptanceCriteria: [{ description: 'Done', met: false }],
        testing: ['Unit'],
      },
      config
    );
    state = assignWorkItem(state, 'wi-2', { owner: 'm-be', reviewer: 'm-qa' }, config);
    state = transitionWorkItem(state, 'wi-2', 'Ready', {}, config);

    const summary = summarizeBoard(state, config);
    const expectedColumns = [
      'Backlog',
      'Ready',
      'In Progress',
      'In Review',
      'QA / Verification',
      'Blocked',
      'Done',
    ];

    const columnsObj = summary.columns ?? summary;
    for (const col of expectedColumns) {
      assert.ok(col in columnsObj, `Board summary missing column: ${col}`);
    }
    const backlogEntry = columnsObj['Backlog'];
    const readyEntry = columnsObj['Ready'];
    const backlogCount = typeof backlogEntry === 'number' ? backlogEntry : (backlogEntry.count ?? backlogEntry.items?.length);
    const readyCount = typeof readyEntry === 'number' ? readyEntry : (readyEntry.count ?? readyEntry.items?.length);
    assert.equal(backlogCount, 1);
    assert.equal(readyCount, 1);
  });
});
