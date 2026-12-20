import {
  CANONICAL_BOARD_COLUMNS,
  CANONICAL_PRIORITIES,
  CANONICAL_RISK_CLASSIFICATIONS,
  CANONICAL_SECURITY_CATEGORIES,
  getWorkItemWorkstreamsCatalog,
  resolveConfig
} from './config-loader.mjs';
import {
  isConfirmedMember,
  isPlaceholderString,
  memberHasRoleSlot
} from './team-validator.mjs';
import { computeIssueLabels } from './github-parser.mjs';

function getBoardColumns(cfg) {
  return Array.isArray(cfg.boardColumns) && cfg.boardColumns.length > 0
    ? cfg.boardColumns
    : CANONICAL_BOARD_COLUMNS;
}

function getWorkItemWorkstreams(cfg) {
  return getWorkItemWorkstreamsCatalog(cfg);
}

function normalizeBoardColumn(col, cfg) {
  if (typeof col !== 'string') return null;
  const trimmed = col.trim().toLowerCase();
  return getBoardColumns(cfg).find((c) => c.toLowerCase() === trimmed) || null;
}

function normalizeWorkstream(ws, cfg) {
  if (typeof ws !== 'string') return null;
  const trimmed = ws.trim().toLowerCase();
  const match = getWorkItemWorkstreams(cfg).find((w) => w.name.toLowerCase() === trimmed);
  return match ? match.name : null;
}

function normalizePriority(priority, cfg) {
  if (typeof priority !== 'string') return null;
  const upper = priority.trim().toUpperCase();
  const allowed = cfg.workItemSchema?.priorities || CANONICAL_PRIORITIES;
  return allowed.includes(upper) ? upper : null;
}

function hasConfirmedQaEngineer(state, cfg) {
  return Array.isArray(state?.members) && state.members.some((m) => isConfirmedMember(m) && memberHasRoleSlot(m, 'qa_engineer', cfg));
}

function getConfirmedMember(state, memberId, label) {
  if (Array.isArray(memberId)) {
    throw new Error(`${label} must be a single member ID, not an array.`);
  }
  if (typeof memberId !== 'string' || isPlaceholderString(memberId)) {
    throw new Error(`${label} must be a non-empty, non-placeholder member ID.`);
  }
  const member = Array.isArray(state.members) ? state.members.find((m) => m.id === memberId.trim()) : null;
  if (!member) {
    throw new Error(`${label} '${memberId}' does not exist in state.members.`);
  }
  if (!isConfirmedMember(member)) {
    throw new Error(`${label} '${memberId}' must be a confirmed member.`);
  }
  return member;
}

function getConfirmedSecurityReviewer(state, memberId, ownerId, cfg) {
  const member = getConfirmedMember(state, memberId, 'Security reviewer');
  if (!memberHasRoleSlot(member, 'security_reviewer', cfg)) {
    throw new Error(`Security reviewer '${member.id}' must hold the security_reviewer role.`);
  }
  if (ownerId && member.id === ownerId) {
    throw new Error(`Security reviewer '${member.id}' must be independent of work item owner '${ownerId}'.`);
  }
  return member;
}

function computeRequiresSecurityReview(riskClassification, securityCategories, explicitFlag, cfg) {
  if (explicitFlag === true) return true;
  const validRisks = new Set((cfg.workItemSchema?.riskClassifications || CANONICAL_RISK_CLASSIFICATIONS).map((r) => r.toLowerCase()));
  const validCats = new Set((cfg.workItemSchema?.securityCategories || CANONICAL_SECURITY_CATEGORIES).map((c) => c.toLowerCase()));
  if (riskClassification.some((r) => validRisks.has(r))) return true;
  if (securityCategories.some((c) => validCats.has(c))) return true;
  return false;
}

function getDependencyItemId(dep) {
  return typeof dep === 'string' ? dep : dep?.itemId;
}

function normalizeDependencies(deps) {
  if (deps === undefined || deps === null) return [];
  if (!Array.isArray(deps)) {
    throw new Error('Work item dependencies must be an array.');
  }
  return deps.map((dep) => {
    if (typeof dep === 'string') {
      if (isPlaceholderString(dep)) {
        throw new Error('Work item dependency ID must not be empty or a placeholder.');
      }
      return dep.trim();
    }
    if (dep && typeof dep === 'object') {
      if (typeof dep.itemId !== 'string' || isPlaceholderString(dep.itemId)) {
        throw new Error('Structured dependency must include a non-empty itemId.');
      }
      const kind = dep.kind || 'general';
      if (kind !== 'general' && kind !== 'api_contract') {
        throw new Error(`Invalid dependency kind '${kind}'; expected 'general' or 'api_contract'.`);
      }
      const out = { itemId: dep.itemId.trim(), kind };
      if (typeof dep.description === 'string' && dep.description.trim()) {
        out.description = dep.description.trim();
      }
      return out;
    }
    throw new Error('Each dependency must be a string itemId or { itemId, kind } object.');
  });
}

function normalizeAcceptanceCriteria(rawAc) {
  if (!Array.isArray(rawAc) || rawAc.length === 0) {
    throw new Error('Work item must include at least one acceptance criterion.');
  }
  return rawAc.map((ac) => {
    if (typeof ac === 'string') {
      if (isPlaceholderString(ac)) {
        throw new Error('Acceptance criterion description must not be empty or a placeholder.');
      }
      return { description: ac.trim(), met: false };
    }
    if (ac && typeof ac === 'object') {
      if (typeof ac.description !== 'string' || isPlaceholderString(ac.description)) {
        throw new Error('Acceptance criterion description must not be empty or a placeholder.');
      }
      return { description: ac.description.trim(), met: Boolean(ac.met) };
    }
    throw new Error('Each acceptance criterion must be a string or { description, met } object.');
  });
}

function normalizeTestingList(rawTesting) {
  const list = typeof rawTesting === 'string' ? [rawTesting] : rawTesting;
  if (!Array.isArray(list)) {
    throw new Error('Work item testing checks must be an array of strings.');
  }
  const clean = list.map((t) => (typeof t === 'string' ? t.trim() : '')).filter((t) => !isPlaceholderString(t));
  if (clean.length === 0) {
    throw new Error('Work item must specify at least one planned testing check.');
  }
  return clean;
}

function normalizeEvidenceList(rawEvidence) {
  if (rawEvidence === undefined || rawEvidence === null) return [];
  const list = typeof rawEvidence === 'string' ? [rawEvidence] : rawEvidence;
  if (!Array.isArray(list)) {
    throw new Error('testEvidence must be an array of strings or a string.');
  }
  return list.map((e) => (typeof e === 'string' ? e.trim() : '')).filter((e) => !isPlaceholderString(e));
}

export function createWorkItem(state, input, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Work item input must be a non-null object.');
  }

  const cfg = resolveConfig(config);
  const nextState = structuredClone(state);
  if (!Array.isArray(nextState.workItems)) {
    nextState.workItems = [];
  }

  let id;
  if (input.id !== undefined && input.id !== null) {
    if (typeof input.id !== 'string' || isPlaceholderString(input.id)) {
      throw new Error('Work item id must be a non-empty, non-placeholder string.');
    }
    id = input.id.trim();
    if (nextState.workItems.some((w) => w.id === id)) {
      throw new Error(`Work item id '${id}' already exists.`);
    }
  } else {
    let counter = nextState.workItems.length + 1;
    while (nextState.workItems.some((w) => w.id === `WI-${counter}`)) {
      counter += 1;
    }
    id = `WI-${counter}`;
  }

  if (typeof input.title !== 'string' || isPlaceholderString(input.title)) {
    throw new Error('Work item title must be a non-empty, non-placeholder string.');
  }
  const title = input.title.trim();

  const workstream = normalizeWorkstream(input.workstream, cfg);
  if (!workstream) {
    throw new Error(`Invalid workstream '${input.workstream}'.`);
  }

  const priority = normalizePriority(input.priority, cfg);
  if (!priority) {
    throw new Error(`Invalid priority '${input.priority}'. Must be one of P0, P1, P2, P3.`);
  }

  const status = input.status !== undefined ? normalizeBoardColumn(input.status, cfg) : 'Backlog';
  if (!status) {
    throw new Error(`Invalid board column status '${input.status}'.`);
  }

  // Owner & Reviewer
  if (Array.isArray(input.owner)) {
    throw new Error('Work item must have a single accountable owner, not multiple owners.');
  }
  if (Array.isArray(input.reviewer)) {
    throw new Error('Work item must have a single reviewer, not multiple reviewers.');
  }

  const owner = input.owner !== undefined && input.owner !== null
    ? getConfirmedMember(nextState, input.owner, 'Owner').id
    : null;
  const reviewer = input.reviewer !== undefined && input.reviewer !== null
    ? getConfirmedMember(nextState, input.reviewer, 'Reviewer').id
    : null;

  if (owner && reviewer && owner === reviewer) {
    throw new Error('Work item reviewer must differ from owner.');
  }

  if (['Ready', 'In Progress', 'In Review', 'QA / Verification', 'Done'].includes(status)) {
    if (!owner || !reviewer) {
      throw new Error(`Work item in status '${status}' requires both a confirmed owner and a confirmed reviewer.`);
    }
  }

  if (['In Progress', 'In Review', 'QA / Verification', 'Done'].includes(status)) {
    if (!hasConfirmedQaEngineer(nextState, cfg)) {
      throw new Error(`Cannot create work item in '${status}' without at least one confirmed QA Engineer (qa_engineer).`);
    }
  }

  const acceptanceCriteria = normalizeAcceptanceCriteria(input.acceptanceCriteria);
  const testing = normalizeTestingList(input.testing);
  const testEvidence = normalizeEvidenceList(input.testEvidence);
  const dependencies = normalizeDependencies(input.dependencies);

  const validRisks = new Set((cfg.workItemSchema?.riskClassifications || CANONICAL_RISK_CLASSIFICATIONS).map((r) => r.toLowerCase()));
  const riskClassification = Array.isArray(input.riskClassification)
    ? [...new Set(input.riskClassification.map((r) => String(r).trim().toLowerCase()).filter(Boolean))]
    : [];
  for (const r of riskClassification) {
    if (!validRisks.has(r)) {
      throw new Error(`Invalid riskClassification '${r}'.`);
    }
  }

  const validSecCats = new Set((cfg.workItemSchema?.securityCategories || CANONICAL_SECURITY_CATEGORIES).map((c) => c.toLowerCase()));
  const securityCategories = Array.isArray(input.securityCategories)
    ? [...new Set(input.securityCategories.map((c) => String(c).trim().toLowerCase()).filter(Boolean))]
    : [];
  for (const c of securityCategories) {
    if (!validSecCats.has(c)) {
      throw new Error(`Invalid securityCategory '${c}'.`);
    }
  }

  const requiresSecurityReview = computeRequiresSecurityReview(
    riskClassification,
    securityCategories,
    input.requiresSecurityReview,
    cfg
  );

  let secReviewerId = null;
  if (input.securityReview?.reviewer !== undefined && input.securityReview?.reviewer !== null) {
    secReviewerId = getConfirmedSecurityReviewer(nextState, input.securityReview.reviewer, owner, cfg).id;
  }

  const securityReview = {
    required: requiresSecurityReview,
    approved: Boolean(input.securityReview?.approved),
    reviewer: secReviewerId,
    approvedAt: input.securityReview?.approved ? (input.securityReview?.approvedAt || new Date().toISOString()) : null,
    notes: input.securityReview?.notes ?? null
  };

  if (status === 'Done') {
    if (acceptanceCriteria.some((ac) => ac.met !== true)) {
      throw new Error("Work item cannot be created in 'Done' with unmet acceptance criteria.");
    }
    if (testEvidence.length === 0) {
      throw new Error("Work item cannot be created in 'Done' without testEvidence.");
    }
    if (requiresSecurityReview && (!securityReview.approved || !securityReview.reviewer)) {
      throw new Error("Security-sensitive work item cannot be created in 'Done' without approved independent security review.");
    }
  }

  const blockerReason = typeof input.blockerReason === 'string' && !isPlaceholderString(input.blockerReason)
    ? input.blockerReason.trim()
    : null;
  if (status === 'Blocked' && !blockerReason) {
    const hasUnresolvedDep = dependencies.some((d) => {
      const dep = nextState.workItems.find((w) => w.id === getDependencyItemId(d));
      return !dep || dep.status !== 'Done';
    });
    if (!hasUnresolvedDep) {
      throw new Error("Work item in 'Blocked' status requires a non-empty blockerReason or unresolved dependency.");
    }
  }

  // Estimate: null or 'TBD' allowed; positive number or non-empty non-placeholder string allowed
  let estimate = null;
  if (input.estimate !== undefined && input.estimate !== null) {
    if (typeof input.estimate === 'number') {
      if (!Number.isFinite(input.estimate) || input.estimate <= 0) {
        throw new Error('Work item estimate must be a positive number, "TBD", or null.');
      }
      estimate = input.estimate;
    } else if (typeof input.estimate === 'string') {
      const trimmedEst = input.estimate.trim();
      if (/^tbd$/i.test(trimmedEst)) {
        estimate = 'TBD';
      } else if (/^-?\d+(?:\.\d+)?$/.test(trimmedEst)) {
        const numEst = Number(trimmedEst);
        if (!Number.isFinite(numEst) || numEst <= 0) {
          throw new Error('Work item estimate must be a positive number, "TBD", or null.');
        }
        estimate = numEst;
      } else if (isPlaceholderString(trimmedEst)) {
        throw new Error(`Work item estimate '${input.estimate}' must not be a placeholder other than "TBD".`);
      } else {
        estimate = trimmedEst;
      }
    } else {
      throw new Error('Work item estimate must be null, "TBD", a positive number, or an agreed string.');
    }
  }

  const clientStreams = new Set(cfg.sprintRules?.clientIntegrationWorkstreams || ['Parent App', 'Driver App', 'Admin']);
  const isApiContract = Boolean(input.isApiContract);
  const apiContractPublished = Boolean(input.apiContractPublished) || (isApiContract && status === 'Done');
  const isClientIntegration = input.isClientIntegration !== undefined
    ? Boolean(input.isClientIntegration)
    : clientStreams.has(workstream);

  if (['In Progress', 'In Review', 'QA / Verification', 'Done'].includes(status) && clientStreams.has(workstream) && isClientIntegration !== false) {
    for (const dep of dependencies) {
      const depId = getDependencyItemId(dep);
      const depItem = nextState.workItems.find((w) => w.id === depId);
      const isApiContractDep = (typeof dep === 'object' && dep.kind === 'api_contract') || depItem?.isApiContract === true;
      if (isApiContractDep) {
        if (!depItem || (depItem.apiContractPublished !== true && depItem.status !== 'Done')) {
          throw new Error(`Client integration work item '${id}' cannot enter '${status}' before API contract dependency '${depId}' is published.`);
        }
      }
    }
  }

  const areas = Array.isArray(input.areas)
    ? [...new Set(input.areas.map((a) => String(a).trim().toLowerCase()).filter(Boolean))]
    : [];

  const item = {
    id,
    title,
    workstream,
    ownershipWorkstream: input.ownershipWorkstream ?? null,
    slotId: input.slotId ?? null,
    status,
    owner,
    reviewer,
    priority,
    dependencies,
    acceptanceCriteria,
    testing,
    testEvidence,
    riskClassification,
    securityCategories,
    requiresSecurityReview,
    securityReview,
    isApiContract,
    apiContractPublished,
    isClientIntegration,
    estimate,
    blockerReason,
    qaReviewed: Boolean(input.qaReviewed),
    areas,
    labels: []
  };

  item.labels = computeIssueLabels(item, cfg);

  nextState.workItems.push(item);
  return nextState;
}

export function assignWorkItem(state, itemId, assignment, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  if (!assignment || typeof assignment !== 'object' || Array.isArray(assignment)) {
    throw new Error('Assignment must be a non-null object.');
  }

  const cfg = resolveConfig(config);
  const nextState = structuredClone(state);
  const item = Array.isArray(nextState.workItems)
    ? nextState.workItems.find((w) => w.id === itemId)
    : null;
  if (!item) {
    throw new Error(`Work item '${itemId}' not found.`);
  }

  const ownerMember = getConfirmedMember(nextState, assignment.owner, 'Owner');
  const reviewerMember = getConfirmedMember(nextState, assignment.reviewer, 'Reviewer');

  if (ownerMember.id === reviewerMember.id) {
    throw new Error(`Work item '${itemId}' reviewer must differ from owner '${ownerMember.id}'.`);
  }

  let secReviewerId = item.securityReview?.reviewer ?? null;
  if (assignment.securityReviewer !== undefined && assignment.securityReviewer !== null) {
    secReviewerId = getConfirmedSecurityReviewer(nextState, assignment.securityReviewer, ownerMember.id, cfg).id;
  } else if (secReviewerId && secReviewerId === ownerMember.id) {
    throw new Error(`Work item '${itemId}' security reviewer '${secReviewerId}' cannot be the same person as owner '${ownerMember.id}'.`);
  }

  item.owner = ownerMember.id;
  item.reviewer = reviewerMember.id;
  if (!item.securityReview || typeof item.securityReview !== 'object') {
    item.securityReview = {
      required: Boolean(item.requiresSecurityReview),
      approved: false,
      reviewer: secReviewerId,
      approvedAt: null,
      notes: null
    };
  } else {
    item.securityReview.reviewer = secReviewerId;
  }

  return nextState;
}

export function transitionWorkItem(state, itemId, targetColumn, context = {}, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  const cfg = resolveConfig(config);
  const canonicalTarget = normalizeBoardColumn(targetColumn, cfg);
  if (!canonicalTarget) {
    throw new Error(`Invalid target board column '${targetColumn}'.`);
  }

  const nextState = structuredClone(state);
  const item = Array.isArray(nextState.workItems)
    ? nextState.workItems.find((w) => w.id === itemId)
    : null;
  if (!item) {
    throw new Error(`Work item '${itemId}' not found.`);
  }

  const ctx = context && typeof context === 'object' ? context : {};

  // Apply context updates
  if (ctx.testEvidence !== undefined) {
    const newEvidence = normalizeEvidenceList(ctx.testEvidence);
    const merged = new Set([...(Array.isArray(item.testEvidence) ? item.testEvidence : []), ...newEvidence]);
    item.testEvidence = [...merged];
  }

  if (Array.isArray(ctx.acceptanceCriteriaMet) && Array.isArray(item.acceptanceCriteria)) {
    for (let i = 0; i < Math.min(ctx.acceptanceCriteriaMet.length, item.acceptanceCriteria.length); i++) {
      item.acceptanceCriteria[i].met = Boolean(ctx.acceptanceCriteriaMet[i]);
    }
  }

  if (!item.securityReview || typeof item.securityReview !== 'object') {
    item.securityReview = {
      required: Boolean(item.requiresSecurityReview),
      approved: false,
      reviewer: null,
      approvedAt: null,
      notes: null
    };
  }

  if (ctx.securityReviewer !== undefined && ctx.securityReviewer !== null) {
    const secMember = getConfirmedSecurityReviewer(nextState, ctx.securityReviewer, item.owner, cfg);
    item.securityReview.reviewer = secMember.id;
  }

  if (typeof ctx.securityReviewApproved === 'boolean') {
    if (ctx.securityReviewApproved === true) {
      if (!item.securityReview.reviewer) {
        throw new Error(`Work item '${itemId}' security review cannot be approved without an assigned security reviewer.`);
      }
      getConfirmedSecurityReviewer(nextState, item.securityReview.reviewer, item.owner, cfg);
      item.securityReview.approved = true;
      item.securityReview.approvedAt = new Date().toISOString();
    } else {
      item.securityReview.approved = false;
      item.securityReview.approvedAt = null;
    }
  }

  if (typeof ctx.apiContractPublished === 'boolean') {
    item.apiContractPublished = ctx.apiContractPublished;
  }

  if (typeof ctx.qaReviewed === 'boolean') {
    item.qaReviewed = ctx.qaReviewed;
  }

  if (ctx.blockerReason !== undefined) {
    item.blockerReason = typeof ctx.blockerReason === 'string' && !isPlaceholderString(ctx.blockerReason)
      ? ctx.blockerReason.trim()
      : null;
  }

  // Enforce invariants for target column
  if (['Ready', 'In Progress', 'In Review', 'QA / Verification', 'Done'].includes(canonicalTarget)) {
    if (!item.owner || !item.reviewer) {
      throw new Error(`Work item '${itemId}' cannot move to '${canonicalTarget}' without confirmed owner and reviewer.`);
    }
    const ownerMember = getConfirmedMember(nextState, item.owner, 'Owner');
    const reviewerMember = getConfirmedMember(nextState, item.reviewer, 'Reviewer');
    if (ownerMember.id === reviewerMember.id) {
      throw new Error(`Work item '${itemId}' reviewer must differ from owner.`);
    }
  }

  if (['In Progress', 'In Review', 'QA / Verification', 'Done'].includes(canonicalTarget)) {
    if (!hasConfirmedQaEngineer(nextState, cfg)) {
      throw new Error(`Cannot transition work item '${itemId}' to '${canonicalTarget}' without at least one confirmed QA Engineer (qa_engineer).`);
    }
  }

  const clientStreams = new Set(cfg.sprintRules?.clientIntegrationWorkstreams || ['Parent App', 'Driver App', 'Admin']);
  if (['In Progress', 'In Review', 'QA / Verification', 'Done'].includes(canonicalTarget) && clientStreams.has(item.workstream) && item.isClientIntegration !== false) {
    for (const dep of item.dependencies || []) {
      const depId = getDependencyItemId(dep);
      const depItem = nextState.workItems.find((w) => w.id === depId);
      const isApiContractDep = (typeof dep === 'object' && dep.kind === 'api_contract') || depItem?.isApiContract === true;
      if (isApiContractDep) {
        if (!depItem || (depItem.apiContractPublished !== true && depItem.status !== 'Done')) {
          throw new Error(`Client integration work item '${itemId}' cannot enter '${canonicalTarget}' before API contract dependency '${depId}' is published.`);
        }
      }
    }
  }

  if (canonicalTarget === 'Blocked') {
    const hasReason = typeof item.blockerReason === 'string' && !isPlaceholderString(item.blockerReason);
    const hasUnresolvedDep = (item.dependencies || []).some((dep) => {
      const depItem = nextState.workItems.find((w) => w.id === getDependencyItemId(dep));
      return !depItem || depItem.status !== 'Done';
    });
    if (!hasReason && !hasUnresolvedDep) {
      throw new Error(`Work item '${itemId}' cannot move to 'Blocked' without a non-empty blockerReason or unresolved dependency.`);
    }
  }

  if (canonicalTarget === 'Done') {
    if (!Array.isArray(item.acceptanceCriteria) || item.acceptanceCriteria.length === 0 || item.acceptanceCriteria.some((ac) => ac.met !== true)) {
      throw new Error(`Work item '${itemId}' cannot move to 'Done' while acceptanceCriteria remain unmet.`);
    }
    const validEvidence = normalizeEvidenceList(item.testEvidence);
    if (validEvidence.length === 0) {
      throw new Error(`Work item '${itemId}' cannot move to 'Done' without testEvidence.`);
    }
    for (const dep of item.dependencies || []) {
      const depId = getDependencyItemId(dep);
      const depItem = nextState.workItems.find((w) => w.id === depId);
      if (!depItem || depItem.status !== 'Done') {
        throw new Error(`Work item '${itemId}' cannot move to 'Done' while dependency '${depId}' is not Done.`);
      }
    }
    const requiresSec = computeRequiresSecurityReview(
      item.riskClassification || [],
      item.securityCategories || [],
      item.requiresSecurityReview,
      cfg
    );
    if (requiresSec) {
      if (item.securityReview.approved !== true) {
        throw new Error(`Security-sensitive work item '${itemId}' cannot move to 'Done' without securityReview.approved === true.`);
      }
      if (!item.securityReview.reviewer) {
        throw new Error(`Security-sensitive work item '${itemId}' cannot move to 'Done' without a securityReview.reviewer.`);
      }
      getConfirmedSecurityReviewer(nextState, item.securityReview.reviewer, item.owner, cfg);
    }
    if (item.isApiContract === true) {
      item.apiContractPublished = true;
    }
  }

  if (canonicalTarget !== 'Blocked' && ctx.blockerReason === undefined) {
    item.blockerReason = null;
  }

  item.status = canonicalTarget;
  return nextState;
}

export function createSprint(state, sprintInput, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  if (!sprintInput || typeof sprintInput !== 'object' || Array.isArray(sprintInput)) {
    throw new Error('sprintInput must be a non-null object.');
  }

  const cfg = resolveConfig(config);
  const nextState = structuredClone(state);
  if (!Array.isArray(nextState.sprints)) {
    nextState.sprints = [];
  }

  if (typeof sprintInput.name !== 'string' || isPlaceholderString(sprintInput.name)) {
    throw new Error('Sprint name must be a non-empty, non-placeholder string.');
  }

  if (typeof sprintInput.startDate !== 'string' || isPlaceholderString(sprintInput.startDate)) {
    throw new Error('Sprint startDate must be a valid non-empty date string.');
  }

  if (typeof sprintInput.lengthDays !== 'number' || !Number.isFinite(sprintInput.lengthDays) || sprintInput.lengthDays <= 0) {
    throw new Error('Sprint lengthDays must be a positive number.');
  }

  if (typeof sprintInput.capacity !== 'number' || !Number.isFinite(sprintInput.capacity) || sprintInput.capacity <= 0) {
    throw new Error('Sprint capacity must be a positive number.');
  }

  if (!Array.isArray(sprintInput.participantIds) || sprintInput.participantIds.length === 0) {
    throw new Error('Sprint participantIds must be a non-empty array of confirmed member IDs.');
  }

  const participantIds = [...new Set(sprintInput.participantIds)];
  for (const pid of participantIds) {
    const member = getConfirmedMember(nextState, pid, 'Sprint participant');
    if (typeof member.weeklyCapacityHours !== 'number' || !Number.isFinite(member.weeklyCapacityHours) || member.weeklyCapacityHours <= 0) {
      throw new Error(`Sprint participant '${member.id}' must have weeklyCapacityHours > 0.`);
    }
  }

  if (!hasConfirmedQaEngineer(nextState, cfg)) {
    throw new Error('Cannot plan a sprint without at least one confirmed QA Engineer (qa_engineer) in state.members.');
  }

  const workItemIds = Array.isArray(sprintInput.workItemIds) ? [...new Set(sprintInput.workItemIds)] : [];
  for (const wid of workItemIds) {
    const wi = Array.isArray(nextState.workItems) ? nextState.workItems.find((w) => w.id === wid) : null;
    if (!wi) {
      throw new Error(`Sprint references unknown work item '${wid}'.`);
    }
    if (!Array.isArray(wi.acceptanceCriteria) || wi.acceptanceCriteria.length === 0) {
      throw new Error(`Work item '${wid}' cannot be added to a sprint without acceptanceCriteria.`);
    }
  }

  let sprintId;
  if (sprintInput.id !== undefined && sprintInput.id !== null) {
    if (typeof sprintInput.id !== 'string' || isPlaceholderString(sprintInput.id)) {
      throw new Error('Sprint id must be a non-empty, non-placeholder string.');
    }
    sprintId = sprintInput.id.trim();
    if (nextState.sprints.some((s) => s.id === sprintId)) {
      throw new Error(`Sprint id '${sprintId}' already exists.`);
    }
  } else {
    sprintId = `SPRINT-${nextState.sprints.length + 1}`;
  }

  nextState.sprints.push({
    id: sprintId,
    name: sprintInput.name.trim(),
    startDate: sprintInput.startDate.trim(),
    lengthDays: sprintInput.lengthDays,
    capacity: sprintInput.capacity,
    participantIds,
    workItemIds
  });

  return nextState;
}

export function summarizeBoard(state, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  const cfg = resolveConfig(config);
  const boardColumns = getBoardColumns(cfg);
  const workItems = Array.isArray(state.workItems) ? state.workItems : [];

  const counts = {};
  const columns = {};
  for (const col of boardColumns) {
    counts[col] = 0;
    columns[col] = { count: 0, items: [] };
  }

  let securityReviewPendingCount = 0;

  for (const item of workItems) {
    const col = normalizeBoardColumn(item?.status, cfg) || 'Backlog';
    columns[col].items.push(item);
    columns[col].count += 1;
    counts[col] += 1;

    const requiresSec = computeRequiresSecurityReview(
      item?.riskClassification || [],
      item?.securityCategories || [],
      item?.requiresSecurityReview,
      cfg
    );
    if (requiresSec && item?.securityReview?.approved !== true) {
      securityReviewPendingCount += 1;
    }
  }

  return {
    total: workItems.length,
    counts,
    columns,
    blockedCount: counts.Blocked || 0,
    securityReviewPendingCount
  };
}
