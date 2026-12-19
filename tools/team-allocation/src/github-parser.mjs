import {
  CANONICAL_LABELS,
  CANONICAL_PRIORITIES,
  CANONICAL_RISK_CLASSIFICATIONS,
  CANONICAL_SECURITY_CATEGORIES,
  CANONICAL_SECURITY_LABEL_MAPPING,
  getWorkItemWorkstreamsCatalog,
  resolveConfig,
  resolveRoleSlotId
} from './config-loader.mjs';
import { canAssignOwners, isConfirmedMember, isPlaceholderString } from './team-validator.mjs';

const SECRET_AND_PII_PATTERNS = [
  { label: 'private key block', regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { label: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/ },
  { label: 'Slack token', regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { label: 'Stripe live key', regex: /\bsk_live_[A-Za-z0-9]{16,}\b/ },
  { label: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { label: 'inline secret/password assignment', regex: /\b(?:api_?secret|private_?key|access_?token|auth_?token|db_?password|password)\s*[:=]\s*["']?[A-Za-z0-9_/+=-]{8,}/i },
  { label: 'phone number PII', regex: /(?:\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{4}|\(\d{3}\)\s*\d{3}-\d{4})/ },
  { label: 'precise GPS coordinates', regex: /(?:lat(?:itude)?\s*[:=]\s*-?\d{1,2}\.\d{4,}|-?\d{1,2}\.\d{5,}\s*,\s*-?\d{1,3}\.\d{5,})/i }
];

function scanForSecretsAndPii(text) {
  if (typeof text !== 'string' || !text) return [];
  const findings = [];
  // Exclude standard Git commit trailers like Co-authored-by / Signed-off-by from false positives
  const cleaned = text
    .split(/\r?\n/)
    .filter((line) => !/^(?:Co-authored-by|Signed-off-by|Acked-by|Reviewed-by):/i.test(line.trim()))
    .join('\n');

  for (const { label, regex } of SECRET_AND_PII_PATTERNS) {
    if (regex.test(cleaned)) {
      findings.push(`Potential ${label} detected; secrets and sensitive PII must not be committed.`);
    }
  }
  return findings;
}

function getWorkItemWorkstreams(cfg) {
  return getWorkItemWorkstreamsCatalog(cfg);
}

function normalizeWorkstreamName(value, cfg) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  const match = getWorkItemWorkstreams(cfg).find((w) => w.name.toLowerCase() === trimmed);
  return match ? match.name : null;
}

function normalizePriority(value, cfg) {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  const allowed = cfg.workItemSchema?.priorities || CANONICAL_PRIORITIES;
  return allowed.includes(upper) ? upper : null;
}

export function computeIssueLabels(item, config) {
  const cfg = resolveConfig(config);
  const labels = new Set();

  if (!item || typeof item !== 'object') return [];

  const canonicalWs = normalizeWorkstreamName(item.workstream, cfg);
  if (canonicalWs) {
    const wsObj = getWorkItemWorkstreams(cfg).find((w) => w.name === canonicalWs);
    if (wsObj?.label) {
      labels.add(wsObj.label);
    } else {
      labels.add(`workstream:${canonicalWs.toLowerCase().replace(/\s+/g, '-')}`);
    }
  }

  const priority = normalizePriority(item.priority, cfg);
  if (priority) {
    labels.add(`priority:${priority}`);
  }

  const mapping = cfg.workItemSchema?.securityLabelMapping || CANONICAL_SECURITY_LABEL_MAPPING;
  const validRisks = new Set((cfg.workItemSchema?.riskClassifications || CANONICAL_RISK_CLASSIFICATIONS).map((r) => r.toLowerCase()));
  const validSecCats = new Set((cfg.workItemSchema?.securityCategories || CANONICAL_SECURITY_CATEGORIES).map((s) => s.toLowerCase()));

  let requiresSecurity = item.requiresSecurityReview === true;

  if (Array.isArray(item.riskClassification)) {
    for (const r of item.riskClassification) {
      const key = String(r).trim().toLowerCase();
      if (validRisks.has(key)) {
        requiresSecurity = true;
        if (mapping[key]) labels.add(mapping[key]);
      }
    }
  }

  if (Array.isArray(item.securityCategories)) {
    for (const c of item.securityCategories) {
      const key = String(c).trim().toLowerCase();
      if (validSecCats.has(key)) {
        requiresSecurity = true;
        if (mapping[key]) labels.add(mapping[key]);
      }
    }
  }

  if (requiresSecurity) {
    labels.add('security:review-required');
  }

  const allowedAreas = new Set(cfg.labels?.area || CANONICAL_LABELS.area);
  if (Array.isArray(item.areas)) {
    for (const rawArea of item.areas) {
      const trimmed = String(rawArea).trim().toLowerCase();
      if (!trimmed) continue;
      const areaLabel = trimmed.startsWith('area:') ? trimmed : `area:${trimmed}`;
      if (allowedAreas.has(areaLabel)) {
        labels.add(areaLabel);
      }
    }
  }

  return [...labels];
}

function splitMarkdownSections(markdown) {
  const sections = new Map();
  let topTitle = null;
  const lines = String(markdown || '').split(/\r?\n/);
  let currentHeading = null;
  let currentLines = [];

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && !currentHeading && topTitle === null) {
      topTitle = h1Match[1].trim();
      continue;
    }
    const headingMatch = line.match(/^#{2,3}\s+(.+?)\s*$/);
    if (headingMatch) {
      if (currentHeading !== null) {
        sections.set(currentHeading, currentLines.join('\n').trim());
      }
      currentHeading = headingMatch[1].trim().toLowerCase();
      currentLines = [];
      continue;
    }
    if (currentHeading !== null) {
      currentLines.push(line);
    }
  }

  if (currentHeading !== null) {
    sections.set(currentHeading, currentLines.join('\n').trim());
  }

  return { topTitle, sections };
}

function stripComments(text) {
  return String(text || '').replace(/<!--[\s\S]*?-->/g, '').trim();
}

function cleanFieldValue(raw) {
  if (!raw) return null;
  const stripped = stripComments(raw).trim();
  if (!stripped || /^_No response_$/i.test(stripped)) return null;
  return stripped;
}

function parseListItems(raw, { checkedOnlyIfCheckboxes = false } = {}) {
  const cleaned = cleanFieldValue(raw);
  if (!cleaned) return [];
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hasCheckboxes = lines.some((l) => /^[-*]\s*\[[xX ]\]/.test(l));

  const items = [];
  for (const line of lines) {
    const cbMatch = line.match(/^[-*]\s*\[([xX ])\](?:\s+(.*))?$/);
    if (cbMatch) {
      const text = (cbMatch[2] || '').trim();
      if (!text) continue;
      const checked = cbMatch[1].toLowerCase() === 'x';
      if (!checkedOnlyIfCheckboxes || checked) {
        items.push({ text, checked });
      }
      continue;
    }
    if (hasCheckboxes && checkedOnlyIfCheckboxes) {
      continue;
    }
    const bulletMatch = line.match(/^(?:[-*]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      items.push({ text: bulletMatch[1].trim(), checked: false });
    } else {
      items.push({ text: line, checked: false });
    }
  }
  return items;
}

function getSectionByAliases(sections, aliases) {
  for (const alias of aliases) {
    if (sections.has(alias.toLowerCase())) {
      return sections.get(alias.toLowerCase());
    }
  }
  return null;
}

export function parseIssueMarkdown(markdown, config) {
  if (typeof markdown !== 'string') {
    throw new Error('Issue markdown must be a string.');
  }
  const cfg = resolveConfig(config);
  const { topTitle, sections } = splitMarkdownSections(markdown);

  const titleSection = cleanFieldValue(getSectionByAliases(sections, ['title', 'issue title']));
  const title = titleSection || (topTitle ? cleanFieldValue(topTitle) : null);

  const rawWorkstream = cleanFieldValue(getSectionByAliases(sections, ['workstream']));
  const workstream = normalizeWorkstreamName(rawWorkstream, cfg) || rawWorkstream;

  const rawOwner = cleanFieldValue(getSectionByAliases(sections, ['owner']));
  const owner = rawOwner && !/^(?:unassigned(?:\s+until\s+team\s+confirmation)?)$/i.test(rawOwner) ? rawOwner : null;

  const rawReviewer = cleanFieldValue(getSectionByAliases(sections, ['reviewer']));
  const reviewer = rawReviewer && !/^(?:unassigned(?:\s+until\s+team\s+confirmation)?)$/i.test(rawReviewer) ? rawReviewer : null;

  const rawPriority = cleanFieldValue(getSectionByAliases(sections, ['priority']));
  const priority = normalizePriority(rawPriority, cfg) || rawPriority;

  const depItems = parseListItems(getSectionByAliases(sections, ['dependencies']));
  const dependencies = depItems
    .map((d) => d.text)
    .filter((t) => !/^(none|n\/a|no dependencies)$/i.test(t));

  const acItems = parseListItems(getSectionByAliases(sections, ['acceptance criteria', 'acceptance_criteria']));
  const acceptanceCriteria = acItems.map((a) => ({ description: a.text, met: a.checked }));

  const testingItems = parseListItems(getSectionByAliases(sections, ['testing', 'tests']));
  const testing = testingItems.map((t) => t.text);

  const riskItems = parseListItems(
    getSectionByAliases(sections, ['risk/data classification', 'risk classification', 'risk_classification']),
    { checkedOnlyIfCheckboxes: true }
  );
  const riskClassification = riskItems
    .flatMap((r) => r.text.split(','))
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && s !== 'none' && s !== 'n/a');

  const secCatItems = parseListItems(
    getSectionByAliases(sections, ['security-sensitive categories', 'security categories', 'security_categories']),
    { checkedOnlyIfCheckboxes: true }
  );
  const securityCategories = secCatItems
    .flatMap((c) => c.text.split(','))
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && s !== 'none' && s !== 'n/a');

  const integrationItems = parseListItems(
    getSectionByAliases(sections, ['api contract and client integration', 'integration_flags']),
    { checkedOnlyIfCheckboxes: true }
  );
  const isApiContract = integrationItems.some((i) => /isApiContract|API contract/i.test(i.text) && !/Integrates a client surface/i.test(i.text));
  const isClientIntegration = integrationItems.some((i) => /isClientIntegration|Integrates a client surface/i.test(i.text));

  const areaItems = parseListItems(
    getSectionByAliases(sections, ['repository areas', 'areas']),
    { checkedOnlyIfCheckboxes: true }
  );
  const areas = areaItems
    .flatMap((a) => a.text.split(','))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const rawEstimate = cleanFieldValue(getSectionByAliases(sections, ['estimate']));
  let estimate = null;
  if (rawEstimate !== null) {
    if (/^tbd$/i.test(rawEstimate)) {
      estimate = 'TBD';
    } else if (/^-?\d+(?:\.\d+)?$/.test(rawEstimate)) {
      estimate = Number(rawEstimate);
    } else {
      estimate = rawEstimate;
    }
  }

  return {
    title,
    workstream,
    owner,
    reviewer,
    priority,
    dependencies,
    acceptanceCriteria,
    testing,
    riskClassification,
    securityCategories,
    isApiContract,
    isClientIntegration,
    areas,
    estimate,
    rawMarkdown: markdown
  };
}

function findMemberByIdentifier(state, identifier) {
  if (!state || !Array.isArray(state.members) || !identifier) return null;
  const needle = String(identifier).trim().replace(/^@/, '').toLowerCase();
  return state.members.find((m) => {
    if (!m) return false;
    if (String(m.id || '').trim().toLowerCase() === needle) return true;
    if (String(m.name || '').trim().toLowerCase() === needle) return true;
    if (m.githubUsername && String(m.githubUsername).trim().replace(/^@/, '').toLowerCase() === needle) return true;
    return false;
  }) || null;
}

export function validateIssueSubmission(parsed, state, config) {
  const cfg = resolveConfig(config);
  const errors = [];

  const data = typeof parsed === 'string' ? parseIssueMarkdown(parsed, cfg) : parsed;
  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      errors: ['Parsed issue submission must be an object or markdown string.'],
      parsed: null,
      labels: [],
      requiresSecurityReview: false
    };
  }

  if (typeof data.title !== 'string' || isPlaceholderString(data.title)) {
    errors.push('Issue title must be a non-empty, non-placeholder string.');
  }

  const normalizedWs = normalizeWorkstreamName(data.workstream, cfg);
  if (!normalizedWs) {
    errors.push(`Invalid workstream '${data.workstream || ''}'. Must be one of: ${getWorkItemWorkstreams(cfg).map((w) => w.name).join(', ')}.`);
  }

  const normalizedPriority = normalizePriority(data.priority, cfg);
  if (!normalizedPriority) {
    errors.push(`Invalid priority '${data.priority || ''}'. Must be one of: ${(cfg.workItemSchema?.priorities || CANONICAL_PRIORITIES).join(', ')}.`);
  }

  if (!Array.isArray(data.acceptanceCriteria) || data.acceptanceCriteria.length === 0) {
    errors.push('Issue must define at least one acceptance criterion.');
  } else {
    for (const ac of data.acceptanceCriteria) {
      const desc = typeof ac === 'string' ? ac : ac?.description;
      if (isPlaceholderString(desc)) {
        errors.push('Acceptance criteria entries must be non-empty and non-placeholder.');
      }
    }
  }

  if (!Array.isArray(data.testing) || data.testing.length === 0) {
    errors.push('Issue must define at least one planned testing check.');
  } else {
    for (const t of data.testing) {
      if (isPlaceholderString(t)) {
        errors.push('Testing entries must be non-empty and non-placeholder.');
      }
    }
  }

  let ownerMember = null;
  if (data.owner !== null && data.owner !== undefined) {
    if (Array.isArray(data.owner)) {
      errors.push('Issue owner must be a single accountable person, not multiple owners.');
    } else if (typeof data.owner !== 'string' || isPlaceholderString(data.owner)) {
      errors.push('Issue owner must not be a placeholder string (leave blank/unassigned until team confirmation).');
    } else if (/[,;&]/.test(data.owner)) {
      errors.push(`Issue owner '${data.owner}' must be a single accountable person, not multiple owners.`);
    } else if (state && Array.isArray(state.members)) {
      ownerMember = findMemberByIdentifier(state, data.owner);
      if (!ownerMember || !isConfirmedMember(ownerMember)) {
        errors.push(`Issue owner '${data.owner}' must be a confirmed member in team state.`);
      }
    }
  }

  let revMember = null;
  if (data.reviewer !== null && data.reviewer !== undefined) {
    if (Array.isArray(data.reviewer)) {
      errors.push('Issue reviewer must be a single person.');
    } else if (typeof data.reviewer !== 'string' || isPlaceholderString(data.reviewer)) {
      errors.push('Issue reviewer must not be a placeholder string (leave blank/unassigned until team confirmation).');
    } else if (/[,;&]/.test(data.reviewer)) {
      errors.push(`Issue reviewer '${data.reviewer}' must be a single person.`);
    } else {
      if (data.owner && typeof data.owner === 'string' && data.owner.trim().toLowerCase() === data.reviewer.trim().toLowerCase()) {
        errors.push('Issue reviewer must differ from owner.');
      }
      if (state && Array.isArray(state.members)) {
        revMember = findMemberByIdentifier(state, data.reviewer);
        if (revMember) {
          if (!isConfirmedMember(revMember)) {
            errors.push(`Issue reviewer '${data.reviewer}' must be a confirmed member in team state.`);
          } else if (ownerMember && ownerMember.id === revMember.id) {
            errors.push('Issue reviewer must differ from owner.');
          }
        } else {
          const isValidReviewerRole = Boolean(resolveRoleSlotId(data.reviewer, cfg));
          const preConfirmation = !canAssignOwners(state) && !data.owner;
          if (!(preConfirmation && isValidReviewerRole)) {
            errors.push(`Issue reviewer '${data.reviewer}' must be a confirmed member in team state.`);
          }
        }
      }
    }
  }

  if (data.estimate !== null && data.estimate !== undefined) {
    if (typeof data.estimate === 'number') {
      if (!Number.isFinite(data.estimate) || data.estimate <= 0) {
        errors.push('Issue estimate must be a positive number or "TBD".');
      }
    } else if (typeof data.estimate === 'string') {
      const trimmedEst = data.estimate.trim();
      if (/^-?\d+(?:\.\d+)?$/.test(trimmedEst)) {
        const num = Number(trimmedEst);
        if (!Number.isFinite(num) || num <= 0) {
          errors.push('Issue estimate must be a positive number or "TBD".');
        }
      } else if (!/^tbd$/i.test(trimmedEst) && isPlaceholderString(trimmedEst)) {
        errors.push('Issue estimate must not be a placeholder other than "TBD".');
      }
    } else {
      errors.push('Issue estimate must be null, "TBD", a positive number, or a non-empty agreed string.');
    }
  }

  const allowedRisks = new Set((cfg.workItemSchema?.riskClassifications || CANONICAL_RISK_CLASSIFICATIONS).map((r) => r.toLowerCase()));
  if (Array.isArray(data.riskClassification)) {
    for (const r of data.riskClassification) {
      if (!allowedRisks.has(String(r).trim().toLowerCase())) {
        errors.push(`Unknown riskClassification '${r}'.`);
      }
    }
  }

  const allowedSecCats = new Set((cfg.workItemSchema?.securityCategories || CANONICAL_SECURITY_CATEGORIES).map((c) => c.toLowerCase()));
  if (Array.isArray(data.securityCategories)) {
    for (const c of data.securityCategories) {
      if (!allowedSecCats.has(String(c).trim().toLowerCase())) {
        errors.push(`Unknown securityCategory '${c}'.`);
      }
    }
  }

  const textToScan = data.rawMarkdown || [data.title, ...(data.dependencies || []), ...(data.testing || [])].join('\n');
  errors.push(...scanForSecretsAndPii(textToScan));

  const normalizedParsed = {
    ...data,
    workstream: normalizedWs || data.workstream,
    priority: normalizedPriority || data.priority
  };
  const labels = computeIssueLabels(normalizedParsed, cfg);
  const requiresSecurityReview = labels.includes('security:review-required');

  return {
    valid: errors.length === 0,
    errors,
    parsed: normalizedParsed,
    labels,
    requiresSecurityReview
  };
}

export function validatePullRequestMarkdown(markdown, config) {
  const cfg = resolveConfig(config);
  const errors = [];

  if (typeof markdown !== 'string' || !markdown.trim()) {
    return { valid: false, errors: ['Pull request body must be a non-empty markdown string.'] };
  }

  const { sections } = splitMarkdownSections(markdown);
  const requiredSections = cfg.versionControl?.requiredPrSections || [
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

  for (const sectionName of requiredSections) {
    const raw = sections.get(sectionName.toLowerCase());
    if (raw === undefined) {
      errors.push(`Pull request is missing required section '## ${sectionName}'.`);
      continue;
    }
    const content = stripComments(raw);
    if (!content) {
      errors.push(`Pull request section '## ${sectionName}' must not be empty.`);
      continue;
    }

    if (['Purpose', 'Scope', 'Linked Issue', 'Test Evidence', 'Rollback / Forward-fix Considerations'].includes(sectionName)) {
      if (isPlaceholderString(content)) {
        errors.push(`Pull request section '## ${sectionName}' must not contain placeholder text ('${content}').`);
      }
    }
  }

  // Validate Workstream section
  const wsRaw = stripComments(sections.get('workstream') || '');
  if (wsRaw) {
    const validWsNames = getWorkItemWorkstreams(cfg).map((w) => w.name);
    const matchesWs = validWsNames.some((name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(wsRaw));
    if (!matchesWs) {
      errors.push(`Pull request section '## Workstream' must specify a valid workstream (${validWsNames.join(', ')}).`);
    }
  }

  // Validate Security/Privacy Impact & mandatory security review checkbox
  const secRaw = stripComments(sections.get('security/privacy impact') || '');
  if (secRaw) {
    const nonCheckboxLines = secRaw
      .split(/\r?\n/)
      .filter((l) => !/^\s*[-*]\s*\[[xX ]\]/.test(l))
      .join(' ')
      .trim();

    const explicitlyNone = /^(none|n\/a|not applicable|no impact|no security\/privacy impact|no security impact)[.\s]*$/i.test(nonCheckboxLines);
    const mentionsSensitiveDomain = /(identity|auth(?:entication|orization)?|child|guardian|driver[\s_-]?verification|gps|location|pickup|drop|encrypt|admin[\s_-]?permission|tenant)/i.test(nonCheckboxLines);

    const hasCheckedSecurityReview = /^\s*[-*]\s*\[[xX]\]\s*.*security\/privacy review/im.test(secRaw);
    const hasUncheckedSecurityReview = /^\s*[-*]\s*\[\s\]\s*.*security\/privacy review/im.test(secRaw);
    const hasUncheckedNoSecrets = /^\s*[-*]\s*\[\s\]\s*.*no secrets/im.test(secRaw);

    if (hasUncheckedNoSecrets) {
      errors.push('Pull request must confirm the no-secrets / no-PII checklist item.');
    }

    if (!explicitlyNone && !hasCheckedSecurityReview) {
      if (mentionsSensitiveDomain || hasUncheckedSecurityReview || nonCheckboxLines.length > 0) {
        errors.push('Pull request touches security/privacy-sensitive functionality or leaves security/privacy review unchecked without an explicit "None" impact statement.');
      }
    }
  }

  errors.push(...scanForSecretsAndPii(markdown));

  return { valid: errors.length === 0, errors };
}

export function validateBranchName(branch, config) {
  const cfg = resolveConfig(config);
  const errors = [];

  if (typeof branch !== 'string' || !branch.trim()) {
    return { valid: false, errors: ['Branch name must be a non-empty string.'] };
  }

  const trimmed = branch.trim();
  const patternStr = cfg.versionControl?.branchPattern || '^(main|(feature|fix|hotfix|docs|chore)/[a-z0-9][a-z0-9._/-]*)$';
  const pattern = new RegExp(patternStr);

  if (trimmed.includes('..') || trimmed.endsWith('/') || trimmed.endsWith('.lock') || /\s/.test(trimmed)) {
    errors.push(`Branch name '${trimmed}' contains invalid characters or structure.`);
  } else if (!pattern.test(trimmed)) {
    errors.push(`Branch name '${trimmed}' must be 'main' or start with feature/, fix/, hotfix/, docs/, or chore/ followed by lowercase alphanumeric description.`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateCommitMessage(message, config) {
  const cfg = resolveConfig(config);
  const errors = [];

  if (typeof message !== 'string' || !message.trim()) {
    return { valid: false, errors: ['Commit message must be a non-empty string.'] };
  }

  const lines = message.trim().split(/\r?\n/);
  const header = lines[0].trim();

  const patternStr = cfg.versionControl?.conventionalCommitPattern || '^(feat|fix|docs|refactor|test|chore|perf|ci|build|revert)(\\([a-z0-9._-]+\\))?: .+';
  const pattern = new RegExp(patternStr);

  if (!pattern.test(header)) {
    errors.push(`Commit header '${header}' must follow Conventional Commits format: <type>(optional-scope): <short imperative summary>.`);
  } else {
    const summaryPart = header.replace(/^[^:]+:\s*/, '');
    if (isPlaceholderString(summaryPart)) {
      errors.push('Commit summary must not be empty or a placeholder.');
    }
  }

  errors.push(...scanForSecretsAndPii(message));

  return { valid: errors.length === 0, errors };
}
