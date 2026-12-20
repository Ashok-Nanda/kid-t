import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  loadConfig,
  loadStateTemplate,
  validateRepoArtifacts,
  validateTeamState,
} from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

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

describe('Config & State Template Integrity', () => {
  it('loads canonical config with all documented role slots, workstreams, slots, columns, checklist, and decisions', () => {
    const config = loadConfig(REPO_ROOT);
    assert.ok(config && typeof config === 'object');

    // Role slots: 10 slots (9 core + 1 shared security specialist)
    const roles = config.roles ?? config.roleSlots;
    assert.ok(roles, 'config must define roles/roleSlots');
    const roleIds = Array.isArray(roles) ? roles.map((r) => r.id) : Object.keys(roles);
    const expectedRoles = [
      'product_owner',
      'pm_ba',
      'ui_ux_designer',
      'backend_engineer',
      'flutter_engineer',
      'admin_web_engineer',
      'qa_engineer',
      'devops_engineer',
      'security_reviewer',
      'operations_rep',
    ];
    for (const roleId of expectedRoles) {
      assert.ok(roleIds.includes(roleId), `Missing documented role slot: ${roleId}`);
    }
    assert.equal(roleIds.length, 10);

    // 7 Board columns in exact Section 6 order
    const columns = config.boardColumns ?? config.columns;
    assert.deepEqual(columns, [
      'Backlog',
      'Ready',
      'In Progress',
      'In Review',
      'QA / Verification',
      'Blocked',
      'Done',
    ]);

    // 4 Priorities (Section 5)
    assert.deepEqual(config.priorities, ['P0', 'P1', 'P2', 'P3']);

    // 10 Section 5 work item workstreams
    const workItemWorkstreams = config.workItemWorkstreams ?? config.workstreams?.workItem;
    assert.deepEqual(workItemWorkstreams, [
      'Product',
      'Design',
      'Backend',
      'Parent App',
      'Driver App',
      'Admin',
      'QA',
      'DevOps',
      'Security',
      'Operations',
    ]);

    // 16 Section 2 ownership workstreams
    const ownershipList = config.ownershipWorkstreams ?? config.workstreams?.ownership;
    const ownershipNames = Array.isArray(ownershipList)
      ? ownershipList.map((w) => w.name)
      : Object.values(ownershipList).map((w) => w.name ?? w);
    assert.equal(ownershipNames.length, 16);

    // 7 Delivery slots (slot-0 through slot-6)
    const slots = config.slots ?? config.deliverySlots;
    const slotIds = Array.isArray(slots) ? slots.map((s) => s.id) : Object.keys(slots);
    assert.deepEqual(slotIds, [
      'slot-0',
      'slot-1',
      'slot-2',
      'slot-3',
      'slot-4',
      'slot-5',
      'slot-6',
    ]);

    // 8 Section 4 security categories + 4 Section 5 risk classifications
    const secCats = config.securityCategories;
    assert.equal(secCats.length, 8);
    for (const cat of [
      'identity',
      'child_data',
      'guardian_access',
      'driver_verification',
      'gps_location',
      'pickup_drop',
      'encryption',
      'admin_permissions',
    ]) {
      assert.ok(secCats.includes(cat), `Missing security category: ${cat}`);
    }

    const riskTags = config.riskClassifications ?? config.riskClassificationValues;
    assert.equal(riskTags.length, 4);
    for (const tag of ['child', 'guardian', 'identity', 'location']) {
      assert.ok(riskTags.includes(tag), `Missing risk classification: ${tag}`);
    }
  });

  it('loads unassigned initial state template with zero fake names, 14 false checklist items, and 5 pending decisions', () => {
    const config = loadConfig(REPO_ROOT);
    const template = loadStateTemplate(REPO_ROOT);

    assert.deepEqual(template.members, []);
    assert.deepEqual(template.sprints, []);
    assert.deepEqual(template.workItems, []);

    assert.equal(template.slots['slot-0'].status, 'ready');
    for (let i = 1; i <= 6; i++) {
      assert.equal(template.slots[`slot-${i}`].status, 'locked');
    }

    const checklistEntries = Object.entries(template.teamAssignmentChecklist);
    assert.equal(checklistEntries.length, 14);
    for (const [key, val] of checklistEntries) {
      assert.equal(val, false, `Checklist item ${key} must default to false`);
    }

    const expectedDecisions = [
      'team_composition',
      'flutter_app_ownership',
      'admin_api_boundary',
      'sprint_schedule',
      'mvp_and_pilot_date',
    ];
    for (const dKey of expectedDecisions) {
      assert.ok(template.decisions[dKey], `Missing decision ${dKey}`);
      assert.equal(template.decisions[dKey].status, 'pending');
      assert.equal(template.decisions[dKey].value, null);
      assert.equal(template.decisions[dKey].decidedBy, null);
      assert.equal(template.decisions[dKey].decidedAt, null);
    }

    const stateCheck = validateTeamState(template, config);
    assert.equal(stateCheck.valid, true, `Template state must validate: ${stateCheck.errors.join('; ')}`);
  });

  it('contains zero fabricated personal names, GitHub handles, or hardcoded delivery dates in config and GitHub operational files', () => {
    const filesToInspect = [
      'config/team-allocation.config.json',
      'config/team-state.template.json',
      '.github/CODEOWNERS.example',
      '.github/ISSUE_TEMPLATE/work-item.yml',
      '.github/ISSUE_TEMPLATE/config.yml',
      '.github/PULL_REQUEST_TEMPLATE.md',
      '.github/labels.yml',
      '.github/workflows/team-allocation-ci.yml',
    ];

    const forbiddenPatterns = [
      /\bjohn\s*doe\b/i,
      /\bjane\s*doe\b/i,
      /@(?:alice|bob|charlie|johndoe|janedoe|ashok-nanda-fake)\b/i,
      /202[4-9]-\d{2}-\d{2}/,
    ];

    for (const relPath of filesToInspect) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `Expected operational file to exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const pattern of forbiddenPatterns) {
        assert.equal(
          pattern.test(content),
          false,
          `Found forbidden fabricated pattern ${pattern} in ${relPath}`
        );
      }
    }
  });
});

describe('GitHub Artifacts Sync & Skills Preservation', () => {
  it('validates repository artifacts cleanly against the workspace root', () => {
    const result = validateRepoArtifacts(REPO_ROOT);
    assert.equal(result.valid, true, `validateRepoArtifacts errors: ${result.errors.join('; ')}`);
    assert.deepEqual(result.errors, []);
  });

  it('keeps .github/labels.yml synchronized with all 31 Section 6 labels', () => {
    const labelsText = fs.readFileSync(path.join(REPO_ROOT, '.github/labels.yml'), 'utf8');
    const expectedLabels = [
      // 10 workstream labels
      'workstream:product',
      'workstream:design',
      'workstream:backend',
      'workstream:parent-app',
      'workstream:driver-app',
      'workstream:admin',
      'workstream:qa',
      'workstream:devops',
      'workstream:security',
      'workstream:operations',
      // 4 priority labels
      'priority:P0',
      'priority:P1',
      'priority:P2',
      'priority:P3',
      // 9 security/privacy labels
      'security:review-required',
      'privacy:child-data',
      'privacy:guardian-access',
      'privacy:identity',
      'privacy:driver-verification',
      'privacy:location-gps',
      'privacy:pickup-drop',
      'privacy:encryption',
      'privacy:admin-permissions',
      // 8 area labels
      'area:parent-app',
      'area:driver-app',
      'area:admin-panel',
      'area:api',
      'area:admin-api',
      'area:shared',
      'area:infrastructure',
      'area:docs',
    ];

    for (const label of expectedLabels) {
      assert.ok(labelsText.includes(label), `.github/labels.yml missing label: ${label}`);
    }
  });

  it('keeps .github/ISSUE_TEMPLATE/work-item.yml, config.yml, PULL_REQUEST_TEMPLATE.md, CODEOWNERS.example, and CI workflow synchronized', () => {
    const issueForm = fs.readFileSync(
      path.join(REPO_ROOT, '.github/ISSUE_TEMPLATE/work-item.yml'),
      'utf8'
    );
    for (const token of [
      'Workstream',
      'Product',
      'Design',
      'Backend',
      'Parent App',
      'Driver App',
      'Admin',
      'QA',
      'DevOps',
      'Security',
      'Operations',
      'Priority',
      'P0',
      'P1',
      'P2',
      'P3',
      'Acceptance criteria',
      'Testing',
      'Estimate',
    ]) {
      assert.ok(issueForm.includes(token), `work-item.yml missing expected token: ${token}`);
    }

    const issueConfig = fs.readFileSync(
      path.join(REPO_ROOT, '.github/ISSUE_TEMPLATE/config.yml'),
      'utf8'
    );
    assert.match(issueConfig, /blank_issues_enabled:\s*true/);

    const prTemplate = fs.readFileSync(
      path.join(REPO_ROOT, '.github/PULL_REQUEST_TEMPLATE.md'),
      'utf8'
    );
    for (const section of [
      'Purpose',
      'Scope',
      'Linked Issue',
      'Workstream',
      'Test Evidence',
      'Database Migration Impact',
      'Security/Privacy Impact',
      'Rollback',
    ]) {
      assert.ok(
        prTemplate.toLowerCase().includes(section.toLowerCase()),
        `PULL_REQUEST_TEMPLATE.md missing section: ${section}`
      );
    }

    const ciWorkflow = fs.readFileSync(
      path.join(REPO_ROOT, '.github/workflows/team-allocation-ci.yml'),
      'utf8'
    );
    assert.ok(ciWorkflow.includes('npm run check'));
    // Ensure github.event.* is passed via env rather than raw inline shell interpolation
    assert.equal(
      /\$\{\{\s*github\.event\./.test(
        ciWorkflow
          .split('\n')
          .filter((line) => !line.includes('PR_BODY:') && !line.includes('PR_HEAD_REF:') && !/^\s*[A-Z0-9_]+:\s*\$\{\{/.test(line))
          .join('\n')
      ),
      false,
      'CI workflow must not inline ${{ github.event.* }} outside env mappings'
    );
  });

  it('preserves .github/skills/* files and detects missing operational or skill files', () => {
    const requiredSkills = [
      '.github/skills/child-safety-review/SKILL.md',
      '.github/skills/product-context/SKILL.md',
      '.github/skills/repository-maintenance/SKILL.md',
    ];
    for (const rel of requiredSkills) {
      const p = path.join(REPO_ROOT, rel);
      assert.ok(fs.existsSync(p), `Skill file must remain intact: ${rel}`);
      assert.ok(fs.readFileSync(p, 'utf8').trim().length > 0, `Skill file empty: ${rel}`);
    }

    // Create minimal temp repo copy of config + .github and delete one skill file to verify detection
    const tmp = makeTempDir('kid-t-repo-sync-');
    fs.cpSync(path.join(REPO_ROOT, 'config'), path.join(tmp, 'config'), { recursive: true });
    fs.cpSync(path.join(REPO_ROOT, '.github'), path.join(tmp, '.github'), { recursive: true });
    fs.rmSync(path.join(tmp, '.github/skills/child-safety-review/SKILL.md'));

    const res = validateRepoArtifacts(tmp);
    assert.equal(res.valid, false);
    assert.ok(res.errors.length > 0);
  });
});
