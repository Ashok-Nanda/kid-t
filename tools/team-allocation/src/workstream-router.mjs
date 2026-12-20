import {
  CANONICAL_OWNERSHIP_WORKSTREAMS,
  getWorkItemWorkstreamsCatalog,
  resolveConfig
} from './config-loader.mjs';

function toKebabSlug(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getWorkstreamCatalog(config) {
  const cfg = resolveConfig(config);
  const ownershipWorkstreams = Array.isArray(cfg.ownershipWorkstreams) && cfg.ownershipWorkstreams.length > 0
    ? cfg.ownershipWorkstreams
    : CANONICAL_OWNERSHIP_WORKSTREAMS;
  const workItemWorkstreams = getWorkItemWorkstreamsCatalog(cfg);
  return { ownershipWorkstreams, workItemWorkstreams };
}

export function listWorkstreams(config) {
  const { ownershipWorkstreams, workItemWorkstreams } = getWorkstreamCatalog(config);
  return {
    ownershipWorkstreams: structuredClone(ownershipWorkstreams),
    workItemWorkstreams: structuredClone(workItemWorkstreams)
  };
}

export function resolveWorkstream(name, config) {
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('Workstream name must be a non-empty string.');
  }

  const normalized = name.trim().toLowerCase();
  const slug = toKebabSlug(name);
  const { ownershipWorkstreams, workItemWorkstreams } = getWorkstreamCatalog(config);

  const ownershipMatch = ownershipWorkstreams.find((ws) => {
    const wsName = String(ws.name || '').trim().toLowerCase();
    const wsId = String(ws.id || '').trim().toLowerCase();
    return wsName === normalized || wsId === normalized || wsId === slug || toKebabSlug(wsName) === slug;
  });

  const itemMatch = workItemWorkstreams.find((ws) => {
    const wsName = String(ws.name || '').trim().toLowerCase();
    const wsLabel = String(ws.label || '').trim().toLowerCase();
    return wsName === normalized || wsLabel === normalized || toKebabSlug(wsName) === slug;
  });

  if (ownershipMatch) {
    const base = {
      kind: 'ownership_workstream',
      id: ownershipMatch.id,
      name: ownershipMatch.name,
      workItemWorkstream: ownershipMatch.workItemWorkstream,
      accountableRole: ownershipMatch.accountableRole,
      supportingRoles: [...(ownershipMatch.supportingRoles || [])]
    };
    if (itemMatch) {
      base.accountableRoles = [...(itemMatch.accountableRoles || [])];
      base.mappedWorkstreams = [...(itemMatch.mappedWorkstreams || [])];
      base.defaultReviewerRole = itemMatch.defaultReviewerRole;
    }
    return base;
  }

  if (itemMatch) {
    return {
      kind: 'work_item_workstream',
      name: itemMatch.name,
      label: itemMatch.label,
      accountableRoles: [...(itemMatch.accountableRoles || [])],
      mappedWorkstreams: [...(itemMatch.mappedWorkstreams || [])],
      defaultReviewerRole: itemMatch.defaultReviewerRole
    };
  }

  throw new Error(`Unknown workstream: '${name}'.`);
}

export function getDefaultReviewerRole(workItemWorkstream, config) {
  if (typeof workItemWorkstream !== 'string' || !workItemWorkstream.trim()) {
    throw new Error('Work item workstream must be a non-empty string.');
  }

  const normalized = workItemWorkstream.trim().toLowerCase();
  const slug = toKebabSlug(workItemWorkstream);
  const { workItemWorkstreams } = getWorkstreamCatalog(config);

  const match = workItemWorkstreams.find((ws) => {
    const wsName = String(ws.name || '').trim().toLowerCase();
    const wsLabel = String(ws.label || '').trim().toLowerCase();
    return wsName === normalized || wsLabel === normalized || toKebabSlug(wsName) === slug;
  });

  if (!match) {
    throw new Error(`Unknown work item workstream: '${workItemWorkstream}'.`);
  }

  return match.defaultReviewerRole;
}
