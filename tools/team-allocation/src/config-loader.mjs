import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_ROOT_DIR = path.resolve(__dirname, '../../..');

export const CANONICAL_ROLE_SLOTS = [
  {
    id: 'product_owner',
    name: 'Product Owner',
    kind: 'core',
    suggestedCapacity: 1,
    mandatoryIndependent: false,
    aliases: ['Product Owner'],
    subRoles: []
  },
  {
    id: 'pm_ba',
    name: 'Project Manager / Business Analyst',
    kind: 'core',
    suggestedCapacity: 1,
    mandatoryIndependent: false,
    aliases: ['PM/BA', 'Project Manager / Business Analyst'],
    subRoles: []
  },
  {
    id: 'ui_ux_designer',
    name: 'UI/UX Designer',
    kind: 'core',
    suggestedCapacity: 1,
    mandatoryIndependent: false,
    aliases: ['Designer', 'UI/UX Designer'],
    subRoles: []
  },
  {
    id: 'backend_engineer',
    name: 'Backend/API Engineers',
    kind: 'core',
    suggestedCapacity: 2,
    mandatoryIndependent: false,
    aliases: ['Backend', 'Backend/API Engineers', 'Backend Lead', 'Backend Engineer'],
    subRoles: ['Backend Lead', 'Backend Engineer']
  },
  {
    id: 'flutter_engineer',
    name: 'Flutter Engineers',
    kind: 'core',
    suggestedCapacity: 2,
    mandatoryIndependent: false,
    aliases: ['Flutter', 'Flutter Engineers', 'Flutter Lead', 'Driver Flutter Engineer', 'Parent Flutter Engineer'],
    subRoles: ['Flutter Lead', 'Driver Flutter Engineer', 'Parent Flutter Engineer']
  },
  {
    id: 'admin_web_engineer',
    name: 'Admin Web Engineer',
    kind: 'core',
    suggestedCapacity: 1,
    mandatoryIndependent: false,
    aliases: ['Admin Engineer', 'Admin Web Engineer'],
    subRoles: []
  },
  {
    id: 'qa_engineer',
    name: 'QA Engineer',
    kind: 'core',
    suggestedCapacity: 1,
    mandatoryIndependent: true,
    aliases: ['QA', 'QA Lead', 'QA Engineer'],
    subRoles: ['QA Lead', 'QA']
  },
  {
    id: 'devops_engineer',
    name: 'DevOps / Platform Engineer',
    kind: 'core',
    suggestedCapacity: 1,
    sharedInitially: true,
    mandatoryIndependent: false,
    aliases: ['DevOps', 'DevOps Lead', 'DevOps / Platform Engineer'],
    subRoles: ['DevOps Lead', 'DevOps']
  },
  {
    id: 'security_reviewer',
    name: 'Security / Privacy Reviewer',
    kind: 'shared_specialist',
    suggestedCapacity: 1,
    sharedInitially: true,
    mandatoryIndependent: true,
    aliases: ['Security', 'Security Reviewer', 'Security/Privacy Reviewer', 'Security / Privacy Reviewer'],
    subRoles: []
  },
  {
    id: 'operations_rep',
    name: 'School / Transport Operations Representative',
    kind: 'core',
    suggestedCapacity: 1,
    partTime: true,
    mandatoryIndependent: false,
    aliases: ['Operations', 'Operations Representative', 'School / Transport Operations Representative'],
    subRoles: []
  }
];

export const CANONICAL_OWNERSHIP_WORKSTREAMS = [
  { id: 'product-scope-and-mvp', name: 'Product scope and MVP', workItemWorkstream: 'Product', accountableRole: 'Product Owner', supportingRoles: ['PM/BA', 'Operations'] },
  { id: 'requirements-and-user-journeys', name: 'Requirements and user journeys', workItemWorkstream: 'Product', accountableRole: 'PM/BA', supportingRoles: ['Product Owner', 'Designer', 'Operations'] },
  { id: 'brand-and-ui-ux', name: 'Brand and UI/UX', workItemWorkstream: 'Design', accountableRole: 'UI/UX Designer', supportingRoles: ['Product Owner', 'all app leads'] },
  { id: 'backend-architecture-and-apis', name: 'Backend architecture and APIs', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Backend Engineer', 'DevOps', 'Security'] },
  { id: 'identity-roles-and-guardian-child-access', name: 'Identity, roles and guardian-child access', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Security Reviewer', 'QA'] },
  { id: 'driver-verification', name: 'Driver verification', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Admin Engineer', 'Operations', 'QA'] },
  { id: 'journey-route-and-assignment', name: 'Journey, route and assignment', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Admin Engineer', 'Flutter Engineers', 'Operations'] },
  { id: 'live-gps-and-real-time-delivery', name: 'Live GPS and real-time delivery', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Driver Flutter Engineer', 'Parent Flutter Engineer', 'DevOps', 'QA'] },
  { id: 'parent-app', name: 'Parent App', workItemWorkstream: 'Parent App', accountableRole: 'Flutter Lead', supportingRoles: ['Designer', 'Backend', 'QA'] },
  { id: 'driver-app', name: 'Driver App', workItemWorkstream: 'Driver App', accountableRole: 'Flutter Lead', supportingRoles: ['Backend', 'Operations', 'QA'] },
  { id: 'admin-school-panel-frontend', name: 'Admin / School Panel frontend', workItemWorkstream: 'Admin', accountableRole: 'Admin Web Engineer', supportingRoles: ['Designer', 'Backend', 'QA'] },
  { id: 'admin-api-admin-workflows', name: 'Admin API/admin workflows', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Admin Web Engineer', 'QA'] },
  { id: 'database-and-data-protection', name: 'Database and data protection', workItemWorkstream: 'Backend', accountableRole: 'Backend Lead', supportingRoles: ['Security Reviewer', 'DevOps'] },
  { id: 'test-automation-and-release-quality', name: 'Test automation and release quality', workItemWorkstream: 'QA', accountableRole: 'QA Lead', supportingRoles: ['All engineering leads'] },
  { id: 'cicd-environments-and-monitoring', name: 'CI/CD, environments and monitoring', workItemWorkstream: 'DevOps', accountableRole: 'DevOps Lead', supportingRoles: ['Backend Lead', 'QA'] },
  { id: 'pilot-operations-and-support', name: 'Pilot operations and support', workItemWorkstream: 'Operations', accountableRole: 'Operations Representative', supportingRoles: ['Product Owner', 'PM/BA', 'QA'] }
];

export const CANONICAL_WORK_ITEM_WORKSTREAMS = [
  { name: 'Product', label: 'workstream:product', accountableRoles: ['Product Owner', 'PM/BA'], defaultReviewerRole: 'Product Owner', mappedWorkstreams: ['Product scope and MVP', 'Requirements and user journeys'] },
  { name: 'Design', label: 'workstream:design', accountableRoles: ['UI/UX Designer'], defaultReviewerRole: 'UI/UX Designer', mappedWorkstreams: ['Brand and UI/UX'] },
  { name: 'Backend', label: 'workstream:backend', accountableRoles: ['Backend Lead'], defaultReviewerRole: 'Backend Lead', mappedWorkstreams: ['Backend architecture and APIs', 'Identity, roles and guardian-child access', 'Driver verification', 'Journey, route and assignment', 'Live GPS and real-time delivery', 'Admin API/admin workflows', 'Database and data protection'] },
  { name: 'Parent App', label: 'workstream:parent-app', accountableRoles: ['Flutter Lead'], defaultReviewerRole: 'Flutter Lead', mappedWorkstreams: ['Parent App'] },
  { name: 'Driver App', label: 'workstream:driver-app', accountableRoles: ['Flutter Lead'], defaultReviewerRole: 'Flutter Lead', mappedWorkstreams: ['Driver App'] },
  { name: 'Admin', label: 'workstream:admin', accountableRoles: ['Admin Web Engineer', 'Backend Lead'], defaultReviewerRole: 'Admin Web Engineer', mappedWorkstreams: ['Admin / School Panel frontend', 'Admin API/admin workflows'] },
  { name: 'QA', label: 'workstream:qa', accountableRoles: ['QA Lead'], defaultReviewerRole: 'QA Lead', mappedWorkstreams: ['Test automation and release quality'] },
  { name: 'DevOps', label: 'workstream:devops', accountableRoles: ['DevOps Lead'], defaultReviewerRole: 'DevOps Lead', mappedWorkstreams: ['CI/CD, environments and monitoring'] },
  { name: 'Security', label: 'workstream:security', accountableRoles: ['Security Reviewer'], defaultReviewerRole: 'Security Reviewer', mappedWorkstreams: [] },
  { name: 'Operations', label: 'workstream:operations', accountableRoles: ['Operations Representative'], defaultReviewerRole: 'Operations Representative', mappedWorkstreams: ['Pilot operations and support'] }
];

export const CANONICAL_DELIVERY_SLOTS = [
  { id: 'slot-0', number: 0, name: 'Discovery and decisions', leads: ['Product Owner', 'PM/BA'], leadRoleIds: ['product_owner', 'pm_ba'], support: ['Designer', 'Operations', 'Security'], exitGate: 'Owner-approved requirements, user journeys, open-decision log and MVP acceptance criteria.' },
  { id: 'slot-1', number: 1, name: 'UX and architecture', leads: ['Designer', 'Backend Lead'], leadRoleIds: ['ui_ux_designer', 'backend_engineer'], support: ['Product Owner', 'Flutter Lead', 'Admin Engineer', 'QA', 'DevOps', 'Security'], exitGate: 'Approved wireframes, API contract baseline, data model proposal and threat model.' },
  { id: 'slot-2', number: 2, name: 'Engineering foundation', leads: ['Backend Lead', 'DevOps Lead'], leadRoleIds: ['backend_engineer', 'devops_engineer'], support: ['All engineering leads', 'QA'], exitGate: 'Reproducible builds, passing baseline CI and reviewed authentication/authorization foundation.' },
  { id: 'slot-3', number: 3, name: 'Core transport operations', leads: ['Backend Lead', 'Admin Web Engineer'], leadRoleIds: ['backend_engineer', 'admin_web_engineer'], support: ['Flutter Engineers', 'QA', 'Operations'], exitGate: 'Admin can configure and assign a test journey using synthetic data with authorization tests passing.' },
  { id: 'slot-4', number: 4, name: 'Mobile journey experience', leads: ['Flutter Lead'], leadRoleIds: ['flutter_engineer'], support: ['Backend', 'Designer', 'QA', 'Operations'], exitGate: 'End-to-end test journey works on supported test devices; stale/offline states and access boundaries are verified.' },
  { id: 'slot-5', number: 5, name: 'Quality, safety and pilot', leads: ['QA Lead', 'Security Reviewer'], leadRoleIds: ['qa_engineer', 'security_reviewer'], support: ['Product Owner', 'Operations', 'all engineering leads'], exitGate: 'Product Owner accepts pilot criteria; critical security/safety defects are closed; operational owners are ready.', requiresPilotCriteriaAcceptanceByRole: 'product_owner' },
  { id: 'slot-6', number: 6, name: 'Production readiness and launch', leads: ['Product Owner', 'DevOps Lead'], leadRoleIds: ['product_owner', 'devops_engineer'], support: ['QA', 'Backend Lead', 'Operations', 'Security'], exitGate: 'Production readiness checklist approved and rollback path tested.' }
];

export const CANONICAL_BOARD_COLUMNS = [
  'Backlog',
  'Ready',
  'In Progress',
  'In Review',
  'QA / Verification',
  'Blocked',
  'Done'
];

export const CANONICAL_PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
export const CANONICAL_RISK_CLASSIFICATIONS = ['child', 'guardian', 'identity', 'location'];
export const CANONICAL_SECURITY_CATEGORIES = [
  'identity',
  'child_data',
  'guardian_access',
  'driver_verification',
  'gps_location',
  'pickup_drop',
  'encryption',
  'admin_permissions'
];

export const CANONICAL_SECURITY_LABEL_MAPPING = {
  child: 'privacy:child-data',
  guardian: 'privacy:guardian-access',
  identity: 'privacy:identity',
  location: 'privacy:location-gps',
  child_data: 'privacy:child-data',
  guardian_access: 'privacy:guardian-access',
  driver_verification: 'privacy:driver-verification',
  gps_location: 'privacy:location-gps',
  pickup_drop: 'privacy:pickup-drop',
  encryption: 'privacy:encryption',
  admin_permissions: 'privacy:admin-permissions'
};

export const CANONICAL_LABELS = {
  workstream: [
    'workstream:product',
    'workstream:design',
    'workstream:backend',
    'workstream:parent-app',
    'workstream:driver-app',
    'workstream:admin',
    'workstream:qa',
    'workstream:devops',
    'workstream:security',
    'workstream:operations'
  ],
  priority: ['priority:P0', 'priority:P1', 'priority:P2', 'priority:P3'],
  securityAndPrivacy: [
    'security:review-required',
    'privacy:child-data',
    'privacy:guardian-access',
    'privacy:identity',
    'privacy:driver-verification',
    'privacy:location-gps',
    'privacy:pickup-drop',
    'privacy:encryption',
    'privacy:admin-permissions'
  ],
  area: [
    'area:parent-app',
    'area:driver-app',
    'area:admin-panel',
    'area:api',
    'area:admin-api',
    'area:shared',
    'area:infrastructure',
    'area:docs'
  ]
};

export const CANONICAL_CHECKLIST_KEYS = [
  'name_product_owner',
  'name_pm_ba',
  'assign_ui_ux_designer',
  'assign_backend_lead_and_engineer',
  'assign_flutter_lead_and_app_ownership',
  'assign_admin_web_engineer',
  'assign_qa_lead',
  'assign_devops_owner',
  'identify_security_privacy_reviewer',
  'identify_operations_rep',
  'confirm_availability_and_weekly_capacity',
  'create_github_teams_and_map_roles',
  'create_project_board_and_initial_issues',
  'assign_owners_after_confirmation'
];

export const CANONICAL_DECISION_KEYS = [
  'team_composition',
  'flutter_app_ownership',
  'admin_api_boundary',
  'sprint_schedule',
  'mvp_and_pilot_date'
];

export function resolveConfig(config) {
  if (config && typeof config === 'object') {
    return config;
  }
  try {
    return loadConfig(DEFAULT_ROOT_DIR);
  } catch {
    return {
      roleSlots: CANONICAL_ROLE_SLOTS,
      ownershipWorkstreams: CANONICAL_OWNERSHIP_WORKSTREAMS,
      workItemWorkstreams: CANONICAL_WORK_ITEM_WORKSTREAMS,
      deliverySlots: CANONICAL_DELIVERY_SLOTS,
      boardColumns: CANONICAL_BOARD_COLUMNS,
      workItemSchema: {
        priorities: CANONICAL_PRIORITIES,
        riskClassifications: CANONICAL_RISK_CLASSIFICATIONS,
        securityCategories: CANONICAL_SECURITY_CATEGORIES,
        securityLabelMapping: CANONICAL_SECURITY_LABEL_MAPPING
      },
      labels: CANONICAL_LABELS,
      teamAssignmentChecklist: CANONICAL_CHECKLIST_KEYS.map((key) => ({ key, label: key })),
      decisionsRequired: CANONICAL_DECISION_KEYS.map((key) => ({ key, label: key }))
    };
  }
}

export function getRoleSlotsList(config) {
  const cfg = resolveConfig(config);
  if (Array.isArray(cfg.roleSlots) && cfg.roleSlots.length > 0) {
    return cfg.roleSlots;
  }
  if (cfg.roleSlots && typeof cfg.roleSlots === 'object') {
    return Object.entries(cfg.roleSlots).map(([id, val]) => ({ id, ...val }));
  }
  return CANONICAL_ROLE_SLOTS;
}

export function resolveRoleSlotId(roleInput, config) {
  if (typeof roleInput !== 'string') return null;
  const trimmed = roleInput.trim().toLowerCase();
  if (!trimmed) return null;

  const slots = getRoleSlotsList(config);
  for (const slot of slots) {
    if (slot.id && slot.id.toLowerCase() === trimmed) return slot.id;
    if (slot.name && slot.name.toLowerCase() === trimmed) return slot.id;
    if (Array.isArray(slot.aliases)) {
      for (const alias of slot.aliases) {
        if (String(alias).trim().toLowerCase() === trimmed) return slot.id;
      }
    }
    if (Array.isArray(slot.subRoles)) {
      for (const sub of slot.subRoles) {
        if (String(sub).trim().toLowerCase() === trimmed) return slot.id;
      }
    }
  }
  return null;
}

export function getWorkItemWorkstreamsCatalog(config) {
  const cfg = resolveConfig(config);
  if (Array.isArray(cfg.workItemWorkstreamSpecs) && cfg.workItemWorkstreamSpecs.length > 0) {
    return cfg.workItemWorkstreamSpecs;
  }
  if (Array.isArray(cfg.workItemWorkstreams) && cfg.workItemWorkstreams.length > 0) {
    return cfg.workItemWorkstreams.map((entry) => {
      if (typeof entry === 'string') {
        return (
          CANONICAL_WORK_ITEM_WORKSTREAMS.find((c) => c.name.toLowerCase() === entry.trim().toLowerCase()) || {
            name: entry,
            label: `workstream:${entry.trim().toLowerCase().replace(/\s+/g, '-')}`,
            accountableRoles: [],
            defaultReviewerRole: null,
            mappedWorkstreams: []
          }
        );
      }
      return entry;
    });
  }
  return CANONICAL_WORK_ITEM_WORKSTREAMS;
}

export function loadConfig(rootDir = DEFAULT_ROOT_DIR) {
  const resolvedRoot = path.resolve(rootDir || DEFAULT_ROOT_DIR);
  const configPath = path.join(resolvedRoot, 'config', 'team-allocation.config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Configuration file not found: ${configPath}`);
  }
  const raw = fs.readFileSync(configPath, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in ${configPath}: ${err.message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Configuration in ${configPath} must be a JSON object.`);
  }

  if (Array.isArray(parsed.workItemWorkstreams)) {
    const specs = parsed.workItemWorkstreams.map((w) => {
      if (typeof w === 'string') {
        return CANONICAL_WORK_ITEM_WORKSTREAMS.find((c) => c.name.toLowerCase() === w.trim().toLowerCase()) || { name: w };
      }
      return w;
    });
    parsed.workItemWorkstreamSpecs = specs;
    parsed.workItemWorkstreams = specs.map((w) => w.name);
  }
  if (!Array.isArray(parsed.priorities)) {
    parsed.priorities = parsed.workItemSchema?.priorities || [...CANONICAL_PRIORITIES];
  }
  if (!Array.isArray(parsed.securityCategories)) {
    parsed.securityCategories = parsed.workItemSchema?.securityCategories || [...CANONICAL_SECURITY_CATEGORIES];
  }
  if (!Array.isArray(parsed.riskClassifications)) {
    parsed.riskClassifications = parsed.workItemSchema?.riskClassifications || [...CANONICAL_RISK_CLASSIFICATIONS];
  }

  return parsed;
}

export function loadStateTemplate(rootDir = DEFAULT_ROOT_DIR) {
  const resolvedRoot = path.resolve(rootDir || DEFAULT_ROOT_DIR);
  const templatePath = path.join(resolvedRoot, 'config', 'team-state.template.json');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`State template file not found: ${templatePath}`);
  }
  const raw = fs.readFileSync(templatePath, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in ${templatePath}: ${err.message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`State template in ${templatePath} must be a JSON object.`);
  }
  return structuredClone(parsed);
}

function checkWorkflowRunBlocksForDirectEventInterpolation(yamlText) {
  const errors = [];
  const lines = yamlText.split(/\r?\n/);
  let inRunBlock = false;
  let runIndent = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const indent = line.search(/\S/);
    if (inRunBlock) {
      if (indent > runIndent) {
        if (/\$\{\{\s*github\.event\./.test(line)) {
          errors.push(`Workflow line ${i + 1}: direct \${{ github.event.* }} interpolation inside run block is disallowed; pass via env: instead.`);
        }
        continue;
      }
      inRunBlock = false;
    }

    const runMatch = line.match(/^(\s*)(?:-\s+)?run:\s*(.*)$/);
    if (runMatch) {
      const rest = runMatch[2].trim();
      if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-') {
        inRunBlock = true;
        runIndent = runMatch[1].length;
      } else if (/\$\{\{\s*github\.event\./.test(rest)) {
        errors.push(`Workflow line ${i + 1}: direct \${{ github.event.* }} interpolation inside run command is disallowed; pass via env: instead.`);
      }
    }
  }
  return errors;
}

export function validateRepoArtifacts(rootDir = DEFAULT_ROOT_DIR) {
  const errors = [];
  const resolvedRoot = path.resolve(rootDir || DEFAULT_ROOT_DIR);

  // 1. Validate config/team-allocation.config.json
  let config = null;
  try {
    config = loadConfig(resolvedRoot);
  } catch (err) {
    errors.push(err.message);
  }

  if (config) {
    const roleSlots = getRoleSlotsList(config);
    const expectedRoleIds = CANONICAL_ROLE_SLOTS.map((r) => r.id);
    const actualRoleIds = roleSlots.map((r) => r.id);
    for (const id of expectedRoleIds) {
      if (!actualRoleIds.includes(id)) {
        errors.push(`Config missing required role slot: ${id}`);
      }
    }

    const ownershipWs = Array.isArray(config.ownershipWorkstreams) ? config.ownershipWorkstreams : [];
    if (ownershipWs.length !== 16) {
      errors.push(`Config ownershipWorkstreams must contain 16 workstreams (found ${ownershipWs.length}).`);
    }

    const itemWs = Array.isArray(config.workItemWorkstreams) ? config.workItemWorkstreams : [];
    if (itemWs.length !== 10) {
      errors.push(`Config workItemWorkstreams must contain 10 workstreams (found ${itemWs.length}).`);
    }

    const slots = Array.isArray(config.deliverySlots) ? config.deliverySlots : [];
    if (slots.length !== 7) {
      errors.push(`Config deliverySlots must contain 7 slots (found ${slots.length}).`);
    } else {
      for (let i = 0; i < 7; i++) {
        if (!slots.some((s) => s.id === `slot-${i}` && s.number === i)) {
          errors.push(`Config deliverySlots missing slot-${i} with number ${i}.`);
        }
      }
    }

    const cols = Array.isArray(config.boardColumns) ? config.boardColumns : [];
    if (JSON.stringify(cols) !== JSON.stringify(CANONICAL_BOARD_COLUMNS)) {
      errors.push(`Config boardColumns must exactly match ${JSON.stringify(CANONICAL_BOARD_COLUMNS)}.`);
    }

    const priorities = config.workItemSchema?.priorities;
    if (JSON.stringify(priorities) !== JSON.stringify(CANONICAL_PRIORITIES)) {
      errors.push(`Config workItemSchema.priorities must match ${JSON.stringify(CANONICAL_PRIORITIES)}.`);
    }

    const risks = config.workItemSchema?.riskClassifications;
    for (const r of CANONICAL_RISK_CLASSIFICATIONS) {
      if (!Array.isArray(risks) || !risks.includes(r)) {
        errors.push(`Config workItemSchema.riskClassifications missing '${r}'.`);
      }
    }

    const secCats = config.workItemSchema?.securityCategories;
    for (const c of CANONICAL_SECURITY_CATEGORIES) {
      if (!Array.isArray(secCats) || !secCats.includes(c)) {
        errors.push(`Config workItemSchema.securityCategories missing '${c}'.`);
      }
    }

    if (config.sprintRules && config.sprintRules.fixedDurationDays !== null && config.sprintRules.fixedDurationDays !== undefined) {
      errors.push('Config sprintRules.fixedDurationDays must be null (sprint duration must not be hardcoded).');
    }

    const checklist = Array.isArray(config.teamAssignmentChecklist) ? config.teamAssignmentChecklist : [];
    if (checklist.length !== 14) {
      errors.push(`Config teamAssignmentChecklist must contain 14 items (found ${checklist.length}).`);
    }
    const checklistKeys = checklist.map((c) => (typeof c === 'string' ? c : c?.key));
    for (const key of CANONICAL_CHECKLIST_KEYS) {
      if (!checklistKeys.includes(key)) {
        errors.push(`Config teamAssignmentChecklist missing key '${key}'.`);
      }
    }

    const decisions = Array.isArray(config.decisionsRequired) ? config.decisionsRequired : [];
    const decisionKeys = decisions.map((d) => (typeof d === 'string' ? d : d?.key));
    for (const key of CANONICAL_DECISION_KEYS) {
      if (!decisionKeys.includes(key)) {
        errors.push(`Config decisionsRequired missing key '${key}'.`);
      }
    }
  }

  // 2. Validate config/team-state.template.json
  let template = null;
  try {
    template = loadStateTemplate(resolvedRoot);
  } catch (err) {
    errors.push(err.message);
  }

  if (template) {
    if (!Array.isArray(template.members) || template.members.length !== 0) {
      errors.push('team-state.template.json must initialize members as an empty array [].');
    }
    if (!Array.isArray(template.sprints) || template.sprints.length !== 0) {
      errors.push('team-state.template.json must initialize sprints as an empty array [].');
    }
    if (!Array.isArray(template.workItems) || template.workItems.length !== 0) {
      errors.push('team-state.template.json must initialize workItems as an empty array [].');
    }

    if (!template.teamAssignmentChecklist || typeof template.teamAssignmentChecklist !== 'object') {
      errors.push('team-state.template.json missing teamAssignmentChecklist object.');
    } else {
      for (const key of CANONICAL_CHECKLIST_KEYS) {
        if (template.teamAssignmentChecklist[key] !== false) {
          errors.push(`team-state.template.json checklist item '${key}' must be initialized to false.`);
        }
      }
    }

    if (!template.decisions || typeof template.decisions !== 'object') {
      errors.push('team-state.template.json missing decisions object.');
    } else {
      for (const key of CANONICAL_DECISION_KEYS) {
        if (!template.decisions[key] || template.decisions[key].status !== 'pending') {
          errors.push(`team-state.template.json decision '${key}' must be initialized with status 'pending'.`);
        }
      }
    }

    if (!template.slots || typeof template.slots !== 'object') {
      errors.push('team-state.template.json missing slots object.');
    } else {
      if (template.slots['slot-0']?.status !== 'ready') {
        errors.push("team-state.template.json slot-0 must be initialized with status 'ready'.");
      }
      for (let i = 1; i <= 6; i++) {
        if (template.slots[`slot-${i}`]?.status !== 'locked') {
          errors.push(`team-state.template.json slot-${i} must be initialized with status 'locked'.`);
        }
      }
    }
  }

  // 3. Validate .github/ISSUE_TEMPLATE/work-item.yml
  const issueTemplatePath = path.join(resolvedRoot, '.github', 'ISSUE_TEMPLATE', 'work-item.yml');
  if (!fs.existsSync(issueTemplatePath)) {
    errors.push(`Missing required file: ${issueTemplatePath}`);
  } else {
    const issueYaml = fs.readFileSync(issueTemplatePath, 'utf8');
    if (!issueYaml.trim()) {
      errors.push('.github/ISSUE_TEMPLATE/work-item.yml must not be empty.');
    } else {
      for (const ws of CANONICAL_WORK_ITEM_WORKSTREAMS) {
        if (!issueYaml.includes(ws.name)) {
          errors.push(`.github/ISSUE_TEMPLATE/work-item.yml missing workstream option '${ws.name}'.`);
        }
      }
      for (const p of CANONICAL_PRIORITIES) {
        if (!issueYaml.includes(p)) {
          errors.push(`.github/ISSUE_TEMPLATE/work-item.yml missing priority '${p}'.`);
        }
      }
      for (const field of ['Owner', 'Reviewer', 'Dependencies', 'Acceptance criteria', 'Testing', 'Risk/data classification', 'Estimate']) {
        if (!new RegExp(field, 'i').test(issueYaml)) {
          errors.push(`.github/ISSUE_TEMPLATE/work-item.yml missing field '${field}'.`);
        }
      }
      for (const cat of CANONICAL_SECURITY_CATEGORIES) {
        if (!issueYaml.includes(cat)) {
          errors.push(`.github/ISSUE_TEMPLATE/work-item.yml missing security category '${cat}'.`);
        }
      }
    }
  }

  // 4. Validate .github/ISSUE_TEMPLATE/config.yml
  const issueConfigPath = path.join(resolvedRoot, '.github', 'ISSUE_TEMPLATE', 'config.yml');
  if (!fs.existsSync(issueConfigPath)) {
    errors.push(`Missing required file: ${issueConfigPath}`);
  } else {
    const issueConfigYaml = fs.readFileSync(issueConfigPath, 'utf8');
    if (!/blank_issues_enabled:\s*true/.test(issueConfigYaml)) {
      errors.push('.github/ISSUE_TEMPLATE/config.yml must set blank_issues_enabled: true.');
    }
  }

  // 5. Validate .github/labels.yml
  const labelsPath = path.join(resolvedRoot, '.github', 'labels.yml');
  if (!fs.existsSync(labelsPath)) {
    errors.push(`Missing required file: ${labelsPath}`);
  } else {
    const labelsText = fs.readFileSync(labelsPath, 'utf8');
    const expectedLabels = [
      ...(config?.labels?.workstream || CANONICAL_LABELS.workstream),
      ...(config?.labels?.priority || CANONICAL_LABELS.priority),
      ...(config?.labels?.securityAndPrivacy || CANONICAL_LABELS.securityAndPrivacy),
      ...(config?.labels?.area || CANONICAL_LABELS.area)
    ];
    for (const label of expectedLabels) {
      if (!labelsText.includes(label)) {
        errors.push(`.github/labels.yml missing required label '${label}'.`);
      }
    }
  }

  // 6. Validate .github/PULL_REQUEST_TEMPLATE.md
  const prTemplatePath = path.join(resolvedRoot, '.github', 'PULL_REQUEST_TEMPLATE.md');
  if (!fs.existsSync(prTemplatePath)) {
    errors.push(`Missing required file: ${prTemplatePath}`);
  } else {
    const prText = fs.readFileSync(prTemplatePath, 'utf8');
    const requiredSections = config?.versionControl?.requiredPrSections || [
      'Purpose',
      'Scope',
      'Linked Issue',
      'Workstream',
      'Test Evidence',
      'Screenshots',
      'Database Migration Impact',
      'Security/Privacy Impact',
      'Rollback / Forward-fix Considerations'
    ];
    for (const section of requiredSections) {
      if (!new RegExp(`##\\s*${section.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(prText)) {
        errors.push(`.github/PULL_REQUEST_TEMPLATE.md missing required section '## ${section}'.`);
      }
    }
    if (!/security\/privacy review/i.test(prText)) {
      errors.push('.github/PULL_REQUEST_TEMPLATE.md missing mandatory security/privacy review checkbox.');
    }
  }

  // 7. Validate .github/CODEOWNERS.example
  const codeownersPath = path.join(resolvedRoot, '.github', 'CODEOWNERS.example');
  if (!fs.existsSync(codeownersPath)) {
    errors.push(`Missing required file: ${codeownersPath}`);
  } else {
    const coText = fs.readFileSync(codeownersPath, 'utf8');
    if (!coText.trim()) {
      errors.push('.github/CODEOWNERS.example must not be empty.');
    } else {
      const lines = coText.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.startsWith('#')) continue;
        if (/@[a-zA-Z0-9_-]+/.test(line)) {
          errors.push(`.github/CODEOWNERS.example line ${i + 1} must use role-slot placeholders, not hardcoded GitHub handles.`);
        }
      }
    }
  }

  // 8. Validate .github/workflows/team-allocation-ci.yml
  const workflowPath = path.join(resolvedRoot, '.github', 'workflows', 'team-allocation-ci.yml');
  if (!fs.existsSync(workflowPath)) {
    errors.push(`Missing required file: ${workflowPath}`);
  } else {
    const wfText = fs.readFileSync(workflowPath, 'utf8');
    if (!/npm run check/.test(wfText)) {
      errors.push('.github/workflows/team-allocation-ci.yml must run npm run check.');
    }
    if (!/pull_request\s*:/.test(wfText) || !/push\s*:/.test(wfText)) {
      errors.push('.github/workflows/team-allocation-ci.yml must trigger on push and pull_request.');
    }
    errors.push(...checkWorkflowRunBlocksForDirectEventInterpolation(wfText));
  }

  // 9. Preserve .github/skills/*
  const requiredSkills = [
    path.join('.github', 'skills', 'child-safety-review', 'SKILL.md'),
    path.join('.github', 'skills', 'product-context', 'SKILL.md'),
    path.join('.github', 'skills', 'repository-maintenance', 'SKILL.md')
  ];
  for (const relSkill of requiredSkills) {
    const fullPath = path.join(resolvedRoot, relSkill);
    if (!fs.existsSync(fullPath)) {
      errors.push(`Required governance skill file missing: ${relSkill}`);
    } else {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (!content.trim()) {
        errors.push(`Required governance skill file is empty: ${relSkill}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
