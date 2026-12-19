import {
  CANONICAL_DELIVERY_SLOTS,
  resolveConfig,
  resolveRoleSlotId
} from './config-loader.mjs';
import {
  isConfirmedMember,
  isPlaceholderString,
  memberHasRoleSlot
} from './team-validator.mjs';

function getSlotDefinitions(cfg) {
  if (Array.isArray(cfg.deliverySlots) && cfg.deliverySlots.length > 0) {
    return [...cfg.deliverySlots].sort((a, b) => a.number - b.number);
  }
  if (Array.isArray(cfg.slots) && cfg.slots.length > 0) {
    return [...cfg.slots].sort((a, b) => a.number - b.number);
  }
  return CANONICAL_DELIVERY_SLOTS;
}

function getSlotLeadRoleIds(slotDef, cfg) {
  const ids = new Set();
  if (Array.isArray(slotDef.leadRoleIds)) {
    for (const id of slotDef.leadRoleIds) {
      const resolved = resolveRoleSlotId(id, cfg) || id;
      if (resolved) ids.add(resolved);
    }
  }
  if (Array.isArray(slotDef.leads)) {
    for (const lead of slotDef.leads) {
      const resolved = resolveRoleSlotId(lead, cfg);
      if (resolved) ids.add(resolved);
    }
  }
  return [...ids];
}

function normalizeStringArray(value) {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value;
  }
  return [];
}

function hasValidEvidence(evidence) {
  return Array.isArray(evidence) && evidence.some((e) => typeof e === 'string' && !isPlaceholderString(e));
}

function hasConfirmedQaEngineer(state, cfg) {
  return Array.isArray(state?.members) && state.members.some((m) => isConfirmedMember(m) && memberHasRoleSlot(m, 'qa_engineer', cfg));
}

function normalizeSlotState(slotDef, rawSlot) {
  const defaultStatus = slotDef.number === 0 ? 'ready' : 'locked';
  return {
    id: slotDef.id,
    number: slotDef.number,
    status: rawSlot?.status || defaultStatus,
    startedAt: rawSlot?.startedAt ?? null,
    startedBy: rawSlot?.startedBy ?? null,
    completedDeliverables: Array.isArray(rawSlot?.completedDeliverables) ? [...rawSlot.completedDeliverables] : [],
    exitGate: {
      approved: Boolean(rawSlot?.exitGate?.approved),
      approvedBy: Array.isArray(rawSlot?.exitGate?.approvedBy) ? [...rawSlot.exitGate.approvedBy] : [],
      pilotCriteriaAcceptedBy: rawSlot?.exitGate?.pilotCriteriaAcceptedBy ?? null,
      evidence: Array.isArray(rawSlot?.exitGate?.evidence) ? [...rawSlot.exitGate.evidence] : [],
      approvedAt: rawSlot?.exitGate?.approvedAt ?? null
    }
  };
}

export function getSlotStatuses(state, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  const cfg = resolveConfig(config);
  const slotDefs = getSlotDefinitions(cfg);
  const hasQa = hasConfirmedQaEngineer(state, cfg);

  return slotDefs.map((def, idx) => {
    const slotState = normalizeSlotState(def, state.slots?.[def.id]);
    let canStart = false;
    let blockedReason = null;

    if (slotState.status === 'completed') {
      blockedReason = 'Slot is already completed.';
    } else if (slotState.status === 'in_progress') {
      blockedReason = 'Slot is already in progress.';
    } else if (def.number > 0) {
      const prevDef = slotDefs[idx - 1];
      const prevState = normalizeSlotState(prevDef, state.slots?.[prevDef.id]);
      if (prevState.status !== 'completed' || prevState.exitGate.approved !== true || !hasValidEvidence(prevState.exitGate.evidence)) {
        blockedReason = `Previous slot '${prevDef.id}' must be completed with an approved exit gate and evidence.`;
      } else if (!hasQa) {
        blockedReason = 'A confirmed QA Engineer (qa_engineer) is required before starting delivery slots 1-6.';
      } else {
        canStart = true;
      }
    } else {
      canStart = true;
    }

    return {
      id: def.id,
      number: def.number,
      name: def.name,
      leads: [...(def.leads || [])],
      support: [...(def.support || [])],
      exitCriteria: def.exitGate || def.exitCriteria || '',
      status: slotState.status,
      startedAt: slotState.startedAt,
      startedBy: slotState.startedBy,
      completedDeliverables: slotState.completedDeliverables,
      exitGate: slotState.exitGate,
      canStart,
      blockedReason
    };
  });
}

export function startSlot(state, slotId, actorMemberId, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  if (typeof slotId !== 'string' || !slotId.trim()) {
    throw new Error('slotId must be a non-empty string.');
  }
  if (typeof actorMemberId !== 'string' || isPlaceholderString(actorMemberId)) {
    throw new Error('actorMemberId must be a non-empty, non-placeholder member ID.');
  }

  const cfg = resolveConfig(config);
  const slotDefs = getSlotDefinitions(cfg);
  const normalizedId = slotId.trim().toLowerCase();
  const defIndex = slotDefs.findIndex((d) => d.id.toLowerCase() === normalizedId);
  if (defIndex === -1) {
    throw new Error(`Unknown delivery slot '${slotId}'.`);
  }
  const slotDef = slotDefs[defIndex];

  const nextState = structuredClone(state);
  if (!nextState.slots || typeof nextState.slots !== 'object') {
    nextState.slots = {};
  }

  const currentSlot = normalizeSlotState(slotDef, nextState.slots[slotDef.id]);
  if (currentSlot.status === 'in_progress') {
    throw new Error(`Slot '${slotDef.id}' is already in progress.`);
  }
  if (currentSlot.status === 'completed') {
    throw new Error(`Slot '${slotDef.id}' is already completed.`);
  }

  if (slotDef.number > 0) {
    const prevDef = slotDefs[defIndex - 1];
    const prevSlot = normalizeSlotState(prevDef, nextState.slots[prevDef.id]);
    if (prevSlot.status !== 'completed' || prevSlot.exitGate.approved !== true || !hasValidEvidence(prevSlot.exitGate.evidence)) {
      throw new Error(`Cannot start '${slotDef.id}' until '${prevDef.id}' is completed with an approved exit gate and evidence.`);
    }
    if (!hasConfirmedQaEngineer(nextState, cfg)) {
      throw new Error(`Cannot start '${slotDef.id}' without at least one confirmed QA Engineer (qa_engineer) assigned.`);
    }
  }

  const actor = Array.isArray(nextState.members)
    ? nextState.members.find((m) => m.id === actorMemberId.trim())
    : null;
  if (!actor || !isConfirmedMember(actor)) {
    throw new Error(`Actor '${actorMemberId}' must be a confirmed member in state.members.`);
  }

  const leadRoleIds = getSlotLeadRoleIds(slotDef, cfg);
  const hasLeadRole = leadRoleIds.some((roleId) => memberHasRoleSlot(actor, roleId, cfg));
  if (!hasLeadRole) {
    throw new Error(`Actor '${actorMemberId}' does not hold a lead role (${slotDef.leads.join(', ')}) for '${slotDef.id}'.`);
  }

  nextState.slots[slotDef.id] = {
    ...currentSlot,
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    startedBy: actor.id
  };

  return nextState;
}

export function approveSlotExitGate(state, slotId, approval, config) {
  if (!state || typeof state !== 'object') {
    throw new Error('State must be a non-null object.');
  }
  if (typeof slotId !== 'string' || !slotId.trim()) {
    throw new Error('slotId must be a non-empty string.');
  }
  if (!approval || typeof approval !== 'object' || Array.isArray(approval)) {
    throw new Error('approval must be a non-null object.');
  }

  const cfg = resolveConfig(config);
  const slotDefs = getSlotDefinitions(cfg);
  const normalizedId = slotId.trim().toLowerCase();
  const defIndex = slotDefs.findIndex((d) => d.id.toLowerCase() === normalizedId);
  if (defIndex === -1) {
    throw new Error(`Unknown delivery slot '${slotId}'.`);
  }
  const slotDef = slotDefs[defIndex];

  const nextState = structuredClone(state);
  if (!nextState.slots || typeof nextState.slots !== 'object') {
    nextState.slots = {};
  }

  const currentSlot = normalizeSlotState(slotDef, nextState.slots[slotDef.id]);
  if (currentSlot.status !== 'in_progress') {
    throw new Error(`Cannot approve exit gate for '${slotDef.id}' because its status is '${currentSlot.status}' (must be 'in_progress').`);
  }

  // Validate evidence
  const rawEvidence = normalizeStringArray(approval.evidence)
    .map((e) => (typeof e === 'string' ? e.trim() : ''))
    .filter((e) => !isPlaceholderString(e));
  if (rawEvidence.length === 0) {
    throw new Error(`Exit gate approval for '${slotDef.id}' requires non-empty evidence.`);
  }

  // Validate approvers
  const rawApprovedBy = [...new Set(
    normalizeStringArray(approval.approvedBy)
      .map((id) => (typeof id === 'string' ? id.trim() : ''))
      .filter(Boolean)
  )];
  if (rawApprovedBy.length === 0) {
    throw new Error(`Exit gate approval for '${slotDef.id}' requires at least one approver in approvedBy.`);
  }

  const membersById = new Map(
    (Array.isArray(nextState.members) ? nextState.members : []).map((m) => [m.id, m])
  );

  const approverMembers = rawApprovedBy.map((id) => {
    const member = membersById.get(id);
    if (!member || !isConfirmedMember(member)) {
      throw new Error(`Exit gate approver '${id}' must be a confirmed member in state.members.`);
    }
    return member;
  });

  const leadRoleIds = getSlotLeadRoleIds(slotDef, cfg);
  const hasLeadApproval = approverMembers.some((m) => leadRoleIds.some((roleId) => memberHasRoleSlot(m, roleId, cfg)));
  if (!hasLeadApproval) {
    throw new Error(`Exit gate approval for '${slotDef.id}' requires at least one slot lead (${slotDef.leads.join(', ')}).`);
  }

  // Slot 5 special gate: requires QA Lead / Security Reviewer AND Product Owner pilot criteria acceptance
  let pilotCriteriaAcceptedBy = null;
  if (slotDef.number === 5 || slotDef.requiresPilotCriteriaAcceptanceByRole === 'product_owner') {
    const hasQaOrSecurityLead = approverMembers.some(
      (m) => memberHasRoleSlot(m, 'qa_engineer', cfg) || memberHasRoleSlot(m, 'security_reviewer', cfg)
    );
    if (!hasQaOrSecurityLead) {
      throw new Error("Slot 'slot-5' exit gate requires approval by a confirmed QA Lead (qa_engineer) or Security Reviewer (security_reviewer).");
    }

    if (approval.pilotCriteriaAcceptedBy !== undefined && approval.pilotCriteriaAcceptedBy !== null) {
      const poId = String(approval.pilotCriteriaAcceptedBy).trim();
      const poMember = membersById.get(poId);
      if (!poMember || !isConfirmedMember(poMember) || !memberHasRoleSlot(poMember, 'product_owner', cfg)) {
        throw new Error(`Slot 'slot-5' pilotCriteriaAcceptedBy '${poId}' must be a confirmed Product Owner (product_owner).`);
      }
      pilotCriteriaAcceptedBy = poMember.id;
    } else {
      const poApprover = approverMembers.find((m) => memberHasRoleSlot(m, 'product_owner', cfg));
      if (!poApprover) {
        throw new Error("Slot 'slot-5' exit gate requires Product Owner acceptance via pilotCriteriaAcceptedBy or approvedBy.");
      }
      pilotCriteriaAcceptedBy = poApprover.id;
    }
  } else if (approval.pilotCriteriaAcceptedBy) {
    pilotCriteriaAcceptedBy = String(approval.pilotCriteriaAcceptedBy).trim();
  }

  const completedDeliverables = Array.isArray(approval.completedDeliverables)
    ? approval.completedDeliverables.map((d) => String(d).trim()).filter((d) => !isPlaceholderString(d))
    : currentSlot.completedDeliverables;

  nextState.slots[slotDef.id] = {
    ...currentSlot,
    status: 'completed',
    completedDeliverables,
    exitGate: {
      approved: true,
      approvedBy: rawApprovedBy,
      pilotCriteriaAcceptedBy,
      evidence: rawEvidence,
      approvedAt: new Date().toISOString()
    }
  };

  // Unlock next slot if it is currently locked
  if (defIndex + 1 < slotDefs.length) {
    const nextDef = slotDefs[defIndex + 1];
    const nextSlot = normalizeSlotState(nextDef, nextState.slots[nextDef.id]);
    if (nextSlot.status === 'locked') {
      nextState.slots[nextDef.id] = {
        ...nextSlot,
        status: 'ready'
      };
    }
  }

  return nextState;
}
