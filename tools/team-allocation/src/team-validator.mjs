import {
  CANONICAL_BOARD_COLUMNS,
  CANONICAL_CHECKLIST_KEYS,
  CANONICAL_DECISION_KEYS,
  CANONICAL_DELIVERY_SLOTS,
  CANONICAL_PRIORITIES,
  CANONICAL_RISK_CLASSIFICATIONS,
  CANONICAL_SECURITY_CATEGORIES,
  getWorkItemWorkstreamsCatalog,
  resolveConfig,
  resolveRoleSlotId
} from './config-loader.mjs';

const PLACEHOLDER_EXACT_TOKENS = new Set([
  'tbd',
  'todo',
  'unassigned',
  'placeholder',
  'none',
  'n/a',
  'example',
  'fake',
  'dummy',
  'your-name',
  'your-github-username',
  '@placeholder',
  '@example',
  '@tbd'
]);

const GITHUB_USERNAME_REGEX = /^@?[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function isPlaceholderString(value) {
  if (typeof value !== 'string') return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_EXACT_TOKENS.has(lower)) return true;
  if (/<[^<>\n]+>/.test(trimmed)) return true;
  return false;
}

export function memberHasRoleSlot(member, targetRoleSlotId, config) {
  if (!member || !Array.isArray(member.roles)) return false;
  return member.roles.some((r) => resolveRoleSlotId(r, config) === targetRoleSlotId);
}

export function isConfirmedMember(member) {
  if (!member || typeof member !== 'object') return false;
  if (member.confirmed !== true) return false;
  if (isPlaceholderString(member.name)) return false;
  if (member.githubUsername !== undefined && member.githubUsername !== null) {
    if (isPlaceholderString(member.githubUsername)) return false;
  }
  return true;
}

export function validateMemberAssignment(member, config) {
  const errors = [];
  const cfg = resolveConfig(config);

  if (!member || typeof member !== 'object' || Array.isArray(member)) {
    return { valid: false, errors: ['Member must be a non-null object.'] };
  }

  if (typeof member.id !== 'string' || isPlaceholderString(member.id)) {
    errors.push('Member id must be a non-empty, non-placeholder string.');
  }

  if (typeof member.name !== 'string' || isPlaceholderString(member.name)) {
    errors.push(`Member '${member.id || 'unknown'}' name must be a non-empty, non-placeholder string.`);
  }

  if (member.githubUsername !== undefined && member.githubUsername !== null) {
    if (typeof member.githubUsername !== 'string' || isPlaceholderString(member.githubUsername)) {
      errors.push(`Member '${member.id || member.name || 'unknown'}' githubUsername must not be a placeholder string.`);
    } else if (!GITHUB_USERNAME_REGEX.test(member.githubUsername.trim())) {
      errors.push(`Member '${member.id || member.name || 'unknown'}' githubUsername '${member.githubUsername}' is not a valid GitHub handle.`);
    }
  }

  if (!Array.isArray(member.roles) || member.roles.length === 0) {
    errors.push(`Member '${member.id || member.name || 'unknown'}' must have at least one assigned role.`);
  } else {
    for (const role of member.roles) {
      if (typeof role !== 'string' || !resolveRoleSlotId(role, cfg)) {
        errors.push(`Member '${member.id || member.name || 'unknown'}' has unknown role '${role}'.`);
      }
    }
  }

  if (typeof member.confirmed !== 'boolean') {
    errors.push(`Member '${member.id || member.name || 'unknown'}' confirmed must be a boolean.`);
  }

  if (typeof member.weeklyCapacityHours !== 'number' || !Number.isFinite(member.weeklyCapacityHours) || member.weeklyCapacityHours < 0) {
    errors.push(`Member '${member.id || member.name || 'unknown'}' weeklyCapacityHours must be a finite non-negative number.`);
  } else if (member.confirmed === true && member.weeklyCapacityHours <= 0) {
    errors.push(`Confirmed member '${member.id || member.name || 'unknown'}' must have weeklyCapacityHours > 0.`);
  }

  return { valid: errors.length === 0, errors };
}

export function canAssignOwners(state) {
  if (!state || typeof state !== 'object' || !Array.isArray(state.members)) {
    return false;
  }
  return state.members.some((m) => isConfirmedMember(m));
}

function getChecklistKeys(cfg) {
  if (Array.isArray(cfg.teamAssignmentChecklist) && cfg.teamAssignmentChecklist.length > 0) {
    return cfg.teamAssignmentChecklist.map((item) => (typeof item === 'string' ? item : item.key)).filter(Boolean);
  }
  return CANONICAL_CHECKLIST_KEYS;
}

function getDecisionKeys(cfg) {
  if (Array.isArray(cfg.decisionsRequired) && cfg.decisionsRequired.length > 0) {
    return cfg.decisionsRequired.map((item) => (typeof item === 'string' ? item : item.key)).filter(Boolean);
  }
  return CANONICAL_DECISION_KEYS;
}

function isNonEmptyEvidence(evidence) {
  if (!Array.isArray(evidence)) return false;
  return evidence.some((e) => typeof e === 'string' && !isPlaceholderString(e));
}

function computeRequiresSecurityReview(item, cfg) {
  if (!item || typeof item !== 'object') return false;
  if (item.requiresSecurityReview === true) return true;
  const risks = cfg.workItemSchema?.riskClassifications || CANONICAL_RISK_CLASSIFICATIONS;
  const secCats = cfg.workItemSchema?.securityCategories || CANONICAL_SECURITY_CATEGORIES;
  const riskSet = new Set(risks.map((r) => r.toLowerCase()));
  const secSet = new Set(secCats.map((s) => s.toLowerCase()));

  if (Array.isArray(item.riskClassification) && item.riskClassification.some((r) => riskSet.has(String(r).trim().toLowerCase()))) {
    return true;
  }
  if (Array.isArray(item.securityCategories) && item.securityCategories.some((c) => secSet.has(String(c).trim().toLowerCase()))) {
    return true;
  }
  return false;
}

export function validateTeamState(state, config) {
  const errors = [];
  const cfg = resolveConfig(config);

  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return { valid: false, errors: ['Team state must be a non-null object.'] };
  }

  // 1. Members validation
  const membersById = new Map();
  const seenGithubHandles = new Set();

  if (!Array.isArray(state.members)) {
    errors.push('state.members must be an array.');
  } else {
    for (const member of state.members) {
      const mRes = validateMemberAssignment(member, cfg);
      errors.push(...mRes.errors);
      if (member && typeof member.id === 'string' && !isPlaceholderString(member.id)) {
        if (membersById.has(member.id)) {
          errors.push(`Duplicate member id '${member.id}'.`);
        } else {
          membersById.set(member.id, member);
        }
      }
      if (member && typeof member.githubUsername === 'string' && !isPlaceholderString(member.githubUsername)) {
        const handle = member.githubUsername.trim().replace(/^@/, '').toLowerCase();
        if (seenGithubHandles.has(handle)) {
          errors.push(`Duplicate githubUsername '${member.githubUsername}'.`);
        } else {
          seenGithubHandles.add(handle);
        }
      }
    }
  }

  // 2. Checklist validation (14 items)
  const expectedChecklistKeys = getChecklistKeys(cfg);
  if (!state.teamAssignmentChecklist || typeof state.teamAssignmentChecklist !== 'object' || Array.isArray(state.teamAssignmentChecklist)) {
    errors.push('state.teamAssignmentChecklist must be an object.');
  } else {
    for (const key of expectedChecklistKeys) {
      if (typeof state.teamAssignmentChecklist[key] !== 'boolean') {
        errors.push(`state.teamAssignmentChecklist['${key}'] must be a boolean.`);
      }
    }
  }

  // 3. Decisions validation (5 required decisions)
  const expectedDecisionKeys = getDecisionKeys(cfg);
  if (!state.decisions || typeof state.decisions !== 'object' || Array.isArray(state.decisions)) {
    errors.push('state.decisions must be an object.');
  } else {
    for (const key of expectedDecisionKeys) {
      const decision = state.decisions[key];
      if (!decision || typeof decision !== 'object') {
        errors.push(`state.decisions['${key}'] is missing.`);
      } else if (decision.status !== 'pending' && decision.status !== 'decided') {
        errors.push(`state.decisions['${key}'].status must be 'pending' or 'decided'.`);
      } else if (decision.status === 'decided' && (decision.value === undefined || decision.value === null)) {
        errors.push(`state.decisions['${key}'] has status 'decided' but missing value.`);
      }
    }
  }

  // 4. Slots validation
  const slotDefs = Array.isArray(cfg.deliverySlots) && cfg.deliverySlots.length > 0 ? cfg.deliverySlots : CANONICAL_DELIVERY_SLOTS;
  const validSlotStatuses = new Set(['ready', 'locked', 'in_progress', 'completed']);
  if (!state.slots || typeof state.slots !== 'object') {
    errors.push('state.slots must be an object.');
  } else {
    for (let i = 0; i < slotDefs.length; i++) {
      const def = slotDefs[i];
      const slotState = state.slots[def.id];
      if (!slotState || typeof slotState !== 'object') {
        errors.push(`state.slots['${def.id}'] is missing.`);
        continue;
      }
      if (!validSlotStatuses.has(slotState.status)) {
        errors.push(`state.slots['${def.id}'].status '${slotState.status}' is invalid.`);
      }
      if (i > 0 && (slotState.status === 'in_progress' || slotState.status === 'completed')) {
        const prevDef = slotDefs[i - 1];
        const prevSlot = state.slots[prevDef.id];
        if (!prevSlot || prevSlot.status !== 'completed' || prevSlot.exitGate?.approved !== true || !isNonEmptyEvidence(prevSlot.exitGate?.evidence)) {
          errors.push(`Slot '${def.id}' cannot be '${slotState.status}' before '${prevDef.id}' is completed with an approved exit gate and evidence.`);
        }
      }
      if (slotState.status === 'completed') {
        if (slotState.exitGate?.approved !== true || !isNonEmptyEvidence(slotState.exitGate?.evidence)) {
          errors.push(`Completed slot '${def.id}' must have exitGate.approved === true and non-empty evidence.`);
        }
      }
    }
  }

  // 5. Work items validation
  const validColumns = new Set(Array.isArray(cfg.boardColumns) ? cfg.boardColumns : CANONICAL_BOARD_COLUMNS);
  const validPriorities = new Set(cfg.workItemSchema?.priorities || CANONICAL_PRIORITIES);
  const validWorkstreams = new Set(getWorkItemWorkstreamsCatalog(cfg).map((w) => w.name));

  const workItemsById = new Map();
  if (!Array.isArray(state.workItems)) {
    errors.push('state.workItems must be an array.');
  } else {
    for (const item of state.workItems) {
      if (!item || typeof item !== 'object') {
        errors.push('Work item must be an object.');
        continue;
      }
      if (typeof item.id !== 'string' || isPlaceholderString(item.id)) {
        errors.push('Work item id must be a non-empty, non-placeholder string.');
      } else if (workItemsById.has(item.id)) {
        errors.push(`Duplicate work item id '${item.id}'.`);
      } else {
        workItemsById.set(item.id, item);
      }

      if (typeof item.title !== 'string' || isPlaceholderString(item.title)) {
        errors.push(`Work item '${item.id || 'unknown'}' must have a non-empty title.`);
      }
      if (!validWorkstreams.has(item.workstream)) {
        errors.push(`Work item '${item.id || 'unknown'}' has invalid workstream '${item.workstream}'.`);
      }
      if (!validColumns.has(item.status)) {
        errors.push(`Work item '${item.id || 'unknown'}' has invalid board column status '${item.status}'.`);
      }
      if (!validPriorities.has(item.priority)) {
        errors.push(`Work item '${item.id || 'unknown'}' has invalid priority '${item.priority}'.`);
      }

      // Single accountable owner & confirmation gate
      if (Array.isArray(item.owner)) {
        errors.push(`Work item '${item.id}' must have a single accountable owner, not an array.`);
      } else if (item.owner !== null && item.owner !== undefined) {
        if (typeof item.owner !== 'string' || !membersById.has(item.owner)) {
          errors.push(`Work item '${item.id}' owner '${item.owner}' does not exist in state.members.`);
        } else if (!isConfirmedMember(membersById.get(item.owner))) {
          errors.push(`Work item '${item.id}' owner '${item.owner}' must be a confirmed member.`);
        }
      }

      if (Array.isArray(item.reviewer)) {
        errors.push(`Work item '${item.id}' must have a single reviewer, not an array.`);
      } else if (item.reviewer !== null && item.reviewer !== undefined) {
        if (typeof item.reviewer !== 'string' || !membersById.has(item.reviewer)) {
          errors.push(`Work item '${item.id}' reviewer '${item.reviewer}' does not exist in state.members.`);
        } else if (!isConfirmedMember(membersById.get(item.reviewer))) {
          errors.push(`Work item '${item.id}' reviewer '${item.reviewer}' must be a confirmed member.`);
        }
      }

      if (item.owner && item.reviewer && item.owner === item.reviewer) {
        errors.push(`Work item '${item.id}' reviewer must differ from owner.`);
      }

      if (['Ready', 'In Progress', 'In Review', 'QA / Verification', 'Done'].includes(item.status)) {
        if (!item.owner || !item.reviewer) {
          errors.push(`Work item '${item.id}' in status '${item.status}' must have both owner and reviewer assigned.`);
        }
      }

      // Security review validation
      const requiresSec = computeRequiresSecurityReview(item, cfg);
      if (item.securityReview?.reviewer !== null && item.securityReview?.reviewer !== undefined) {
        const secRevId = item.securityReview.reviewer;
        const secMember = membersById.get(secRevId);
        if (!secMember || !isConfirmedMember(secMember)) {
          errors.push(`Work item '${item.id}' securityReview.reviewer '${secRevId}' must be a confirmed member.`);
        } else if (!memberHasRoleSlot(secMember, 'security_reviewer', cfg)) {
          errors.push(`Work item '${item.id}' securityReview.reviewer '${secRevId}' must hold the security_reviewer role.`);
        }
        if (item.owner && secRevId === item.owner) {
          errors.push(`Work item '${item.id}' securityReview.reviewer must be independent of owner '${item.owner}'.`);
        }
      }

      if (item.status === 'Blocked') {
        const hasBlockerText = typeof item.blockerReason === 'string' && !isPlaceholderString(item.blockerReason);
        const hasUnresolvedDep = Array.isArray(item.dependencies) && item.dependencies.some((d) => {
          const depId = typeof d === 'string' ? d : d?.itemId;
          const dep = state.workItems.find((w) => w.id === depId);
          return !dep || dep.status !== 'Done';
        });
        if (!hasBlockerText && !hasUnresolvedDep) {
          errors.push(`Blocked work item '${item.id}' must specify a non-empty blockerReason or unresolved dependency.`);
        }
      }

      if (item.status === 'Done') {
        if (!Array.isArray(item.acceptanceCriteria) || item.acceptanceCriteria.length === 0 || item.acceptanceCriteria.some((ac) => ac?.met !== true)) {
          errors.push(`Work item '${item.id}' in 'Done' must have all acceptanceCriteria met.`);
        }
        if (!isNonEmptyEvidence(item.testEvidence)) {
          errors.push(`Work item '${item.id}' in 'Done' must include non-empty testEvidence.`);
        }
        for (const dep of item.dependencies || []) {
          const depId = typeof dep === 'string' ? dep : dep?.itemId;
          const depItem = state.workItems.find((w) => w.id === depId);
          if (!depItem || depItem.status !== 'Done') {
            errors.push(`Work item '${item.id}' in 'Done' has unresolved dependency '${depId}'.`);
          }
        }
        if (requiresSec) {
          if (item.securityReview?.approved !== true) {
            errors.push(`Security-sensitive work item '${item.id}' in 'Done' must have securityReview.approved === true.`);
          }
          if (!item.securityReview?.reviewer) {
            errors.push(`Security-sensitive work item '${item.id}' in 'Done' must have an assigned securityReview.reviewer.`);
          }
        }
      }
    }

    // Check checklist consistency if assign_owners_after_confirmation is checked
    if (state.teamAssignmentChecklist?.assign_owners_after_confirmation === true) {
      for (const item of state.workItems) {
        if (item.owner && (!membersById.has(item.owner) || !isConfirmedMember(membersById.get(item.owner)))) {
          errors.push(`Checklist inconsistency: assign_owners_after_confirmation is true, but work item '${item.id}' has unconfirmed owner '${item.owner}'.`);
        }
        if (item.reviewer && (!membersById.has(item.reviewer) || !isConfirmedMember(membersById.get(item.reviewer)))) {
          errors.push(`Checklist inconsistency: assign_owners_after_confirmation is true, but work item '${item.id}' has unconfirmed reviewer '${item.reviewer}'.`);
        }
      }
    }
  }

  // 6. Sprints validation
  if (!Array.isArray(state.sprints)) {
    errors.push('state.sprints must be an array.');
  } else {
    for (const sprint of state.sprints) {
      if (!sprint || typeof sprint !== 'object') {
        errors.push('Sprint entry must be an object.');
        continue;
      }
      if (typeof sprint.startDate !== 'string' || isPlaceholderString(sprint.startDate)) {
        errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' must have a valid startDate.`);
      }
      if (typeof sprint.lengthDays !== 'number' || !Number.isFinite(sprint.lengthDays) || sprint.lengthDays <= 0) {
        errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' lengthDays must be a positive number.`);
      }
      if (typeof sprint.capacity !== 'number' || !Number.isFinite(sprint.capacity) || sprint.capacity <= 0) {
        errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' capacity must be a positive number.`);
      }
      if (!Array.isArray(sprint.participantIds) || sprint.participantIds.length === 0) {
        errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' must have at least one confirmed participant.`);
      } else {
        for (const pid of sprint.participantIds) {
          const m = membersById.get(pid);
          if (!m || !isConfirmedMember(m) || !(m.weeklyCapacityHours > 0)) {
            errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' participant '${pid}' must be a confirmed member with weeklyCapacityHours > 0.`);
          }
        }
      }
      if (Array.isArray(sprint.workItemIds)) {
        for (const wid of sprint.workItemIds) {
          const wi = workItemsById.get(wid);
          if (!wi) {
            errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' references unknown work item '${wid}'.`);
          } else if (!Array.isArray(wi.acceptanceCriteria) || wi.acceptanceCriteria.length === 0) {
            errors.push(`Sprint '${sprint.id || sprint.name || 'unknown'}' work item '${wid}' must have acceptanceCriteria.`);
          }
        }
      }
    }
  }

  // 7. Mandatory QA trigger check
  const activeDeliverySlot = slotDefs.some((def) => {
    if (def.number < 1) return false;
    const s = state.slots?.[def.id]?.status;
    return s === 'in_progress' || s === 'completed';
  });
  const hasSprints = Array.isArray(state.sprints) && state.sprints.length > 0;
  const activeStatuses = new Set(cfg.roleCombinationRules?.mandatoryQaTriggers?.activeWorkItemStatuses || ['In Progress', 'In Review', 'QA / Verification', 'Done']);
  const hasActiveWorkItem = Array.isArray(state.workItems) && state.workItems.some((w) => activeStatuses.has(w?.status));

  if (activeDeliverySlot || hasSprints || hasActiveWorkItem) {
    const hasConfirmedQa = Array.isArray(state.members) && state.members.some((m) => isConfirmedMember(m) && memberHasRoleSlot(m, 'qa_engineer', cfg));
    if (!hasConfirmedQa) {
      errors.push('Active delivery requires at least one confirmed QA Engineer (qa_engineer) assigned in state.members.');
    }
  }

  return { valid: errors.length === 0, errors };
}
