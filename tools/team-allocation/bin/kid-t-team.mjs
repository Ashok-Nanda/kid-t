#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadConfig,
  validateRepoArtifacts,
  validateTeamState,
  resolveWorkstream,
  getSlotStatuses,
  startSlot,
  approveSlotExitGate,
  parseIssueMarkdown,
  validateIssueSubmission,
  validatePullRequestMarkdown,
  validateBranchName,
  validateCommitMessage,
  summarizeBoard,
} from '../src/index.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

const EXIT_OK = 0;
const EXIT_VALIDATION_FAILURE = 1;
const EXIT_USAGE_OR_IO_ERROR = 2;

class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

class IoOrParseError extends Error {
  constructor(message) {
    super(message);
    this.name = 'IoOrParseError';
  }
}

const COMMAND_SPECS = {
  'validate-repo': {
    summary: 'Validate repository config, GitHub templates, labels, workflow, and preserved skills.',
    usage: 'kid-t-team validate-repo [--root <dir>] [--json]',
    options: {
      root: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: [],
  },
  'validate-state': {
    summary: 'Validate a team state JSON file against team-allocation rules and checklists.',
    usage: 'kid-t-team validate-state --state <path> [--json]',
    options: {
      state: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['state'],
  },
  'route-workstream': {
    summary: 'Resolve a workstream name or slug to accountable and supporting roles.',
    usage: 'kid-t-team route-workstream --workstream <name> [--json]',
    options: {
      workstream: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['workstream'],
  },
  'slot-status': {
    summary: 'Show delivery slot statuses (Slot 0 to Slot 6) and entry readiness.',
    usage: 'kid-t-team slot-status --state <path> [--json]',
    options: {
      state: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['state'],
  },
  'slot-start': {
    summary: 'Start a delivery slot as a confirmed lead member (dry-run unless --write is set).',
    usage: 'kid-t-team slot-start --state <path> --slot <slot-id> --actor <member-id> [--write] [--json]',
    options: {
      state: { type: 'string' },
      slot: { type: 'string' },
      actor: { type: 'string' },
      write: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['state', 'slot', 'actor'],
  },
  'slot-approve-gate': {
    summary: 'Approve a delivery slot exit gate with lead sign-off and evidence (dry-run unless --write is set).',
    usage:
      'kid-t-team slot-approve-gate --state <path> --slot <slot-id> --approved-by <id[,id]> --evidence <text> [--pilot-accepted-by <id>] [--write] [--json]',
    options: {
      state: { type: 'string' },
      slot: { type: 'string' },
      'approved-by': { type: 'string', multiple: true },
      evidence: { type: 'string', multiple: true },
      'pilot-accepted-by': { type: 'string' },
      write: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['state', 'slot', 'approved-by', 'evidence'],
  },
  'validate-issue': {
    summary: 'Validate a GitHub work-item issue markdown file (and optional state checks).',
    usage: 'kid-t-team validate-issue --file <path> [--state <path>] [--json]',
    options: {
      file: { type: 'string' },
      state: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['file'],
  },
  'validate-pr': {
    summary: 'Validate a pull request markdown description and optional branch name.',
    usage: 'kid-t-team validate-pr --file <path> [--branch <name>] [--json]',
    options: {
      file: { type: 'string' },
      branch: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['file'],
  },
  'validate-commit': {
    summary: 'Validate a commit message against Conventional Commits and hygiene rules.',
    usage: 'kid-t-team validate-commit (--message <msg> | --file <path>) [--json]',
    options: {
      message: { type: 'string' },
      file: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: [],
  },
  'board-summary': {
    summary: 'Summarize work items across the 7 project board columns.',
    usage: 'kid-t-team board-summary --state <path> [--json]',
    options: {
      state: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', alias: 'h' },
    },
    required: ['state'],
  },
};

function formatGlobalHelp() {
  const lines = [
    'Kid T Team Allocation CLI',
    '',
    'Usage:',
    '  kid-t-team <command> [options]',
    '',
    'Commands:',
  ];
  for (const [name, spec] of Object.entries(COMMAND_SPECS)) {
    lines.push(`  ${name.padEnd(20)} ${spec.summary}`);
  }
  lines.push('');
  lines.push('Global options:');
  lines.push('  --json               Emit machine-readable JSON output');
  lines.push('  -h, --help           Show help');
  lines.push('');
  lines.push('Exit codes:');
  lines.push('  0  Valid / success');
  lines.push('  1  Validation or gate failure');
  lines.push('  2  Usage error, missing argument, IO error, or invalid JSON');
  return `${lines.join('\n')}\n`;
}

function formatCommandHelp(command) {
  const spec = COMMAND_SPECS[command];
  return [
    `Usage: ${spec.usage}`,
    '',
    spec.summary,
    '',
    'Run `kid-t-team --help` to see all commands and exit codes.',
    '',
  ].join('\n');
}

function parseCommandArgs(command, rawArgs) {
  const spec = COMMAND_SPECS[command];
  const parsed = {};
  const knownFlagTokens = new Set(['-h', '--help']);
  for (const optName of Object.keys(spec.options)) {
    knownFlagTokens.add(`--${optName}`);
  }

  for (let i = 0; i < rawArgs.length; i += 1) {
    const token = rawArgs[i];
    if (token === '-h' || token === '--help') {
      parsed.help = true;
      continue;
    }

    if (!token.startsWith('--')) {
      throw new UsageError(`Unexpected positional argument: ${token}`);
    }

    const eqIndex = token.indexOf('=');
    let optName;
    let inlineValue;
    if (eqIndex !== -1) {
      optName = token.slice(2, eqIndex);
      inlineValue = token.slice(eqIndex + 1);
    } else {
      optName = token.slice(2);
    }

    const optSpec = spec.options[optName];
    if (!optSpec) {
      throw new UsageError(`Unknown option for ${command}: --${optName}`);
    }

    if (optSpec.type === 'boolean') {
      if (inlineValue !== undefined) {
        if (inlineValue === 'true') {
          parsed[optName] = true;
        } else if (inlineValue === 'false') {
          parsed[optName] = false;
        } else {
          throw new UsageError(`Invalid boolean value for --${optName}: ${inlineValue}`);
        }
      } else {
        parsed[optName] = true;
      }
      continue;
    }

    let value;
    if (inlineValue !== undefined) {
      value = inlineValue;
    } else {
      if (i + 1 >= rawArgs.length) {
        throw new UsageError(`Option --${optName} requires a value`);
      }
      const nextToken = rawArgs[i + 1];
      if (knownFlagTokens.has(nextToken)) {
        throw new UsageError(`Option --${optName} requires a value`);
      }
      value = nextToken;
      i += 1;
    }

    if (optSpec.multiple) {
      if (!Array.isArray(parsed[optName])) {
        parsed[optName] = [];
      }
      parsed[optName].push(value);
    } else {
      if (Object.hasOwn(parsed, optName)) {
        throw new UsageError(`Duplicate option --${optName} for ${command}`);
      }
      parsed[optName] = value;
    }
  }

  if (parsed.help) {
    return parsed;
  }

  for (const req of spec.required) {
    if (!Object.hasOwn(parsed, req)) {
      throw new UsageError(`Missing required option --${req} for ${command}`);
    }
  }

  if (command === 'validate-commit') {
    const hasMessage = Object.hasOwn(parsed, 'message');
    const hasFile = Object.hasOwn(parsed, 'file');
    if (hasMessage && hasFile) {
      throw new UsageError('Options --message and --file are mutually exclusive for validate-commit');
    }
    if (!hasMessage && !hasFile) {
      throw new UsageError('Either --message or --file is required for validate-commit');
    }
  }

  return parsed;
}

async function readTextFile(filePath, label) {
  if (typeof filePath !== 'string' || filePath.trim() === '') {
    throw new UsageError(`Invalid ${label} path`);
  }
  const resolved = path.resolve(filePath);
  try {
    return await fs.readFile(resolved, 'utf8');
  } catch (error) {
    throw new IoOrParseError(`Unable to read ${label} (${resolved}): ${error.message}`);
  }
}

async function readJsonFile(filePath, label) {
  const raw = await readTextFile(filePath, label);
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new IoOrParseError(`Invalid JSON in ${label} (${path.resolve(filePath)}): ${error.message}`);
  }
}

async function writeJsonFile(filePath, data, label) {
  const resolved = path.resolve(filePath);
  try {
    await fs.writeFile(resolved, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  } catch (error) {
    throw new IoOrParseError(`Unable to write ${label} (${resolved}): ${error.message}`);
  }
}

async function loadConfigSafe(rootDir = DEFAULT_REPO_ROOT) {
  try {
    return await loadConfig(rootDir);
  } catch (error) {
    throw new IoOrParseError(`Unable to load team-allocation config: ${error.message}`);
  }
}

function printJson(payload) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function printValidationText(label, result) {
  if (result.valid) {
    process.stdout.write(`VALID: ${label}\n`);
    return;
  }
  process.stderr.write(`INVALID: ${label}\n`);
  for (const err of result.errors) {
    process.stderr.write(`  - ${err}\n`);
  }
}

async function handleValidateRepo(opts) {
  const rootDir = opts.root !== undefined ? path.resolve(opts.root) : DEFAULT_REPO_ROOT;
  if (opts.root !== undefined && opts.root.trim() === '') {
    throw new UsageError('Option --root must be a non-empty directory path');
  }

  let stat;
  try {
    stat = await fs.stat(rootDir);
  } catch (error) {
    throw new IoOrParseError(`Unable to access root directory (${rootDir}): ${error.message}`);
  }
  if (!stat.isDirectory()) {
    throw new IoOrParseError(`Root path is not a directory: ${rootDir}`);
  }

  const result = await validateRepoArtifacts(rootDir);
  if (opts.json) {
    printJson({ valid: result.valid, errors: result.errors, rootDir });
  } else {
    printValidationText(`repository artifacts (${rootDir})`, result);
  }
  return result.valid ? EXIT_OK : EXIT_VALIDATION_FAILURE;
}

async function handleValidateState(opts) {
  const statePath = path.resolve(opts.state);
  const state = await readJsonFile(opts.state, 'state file');
  const config = await loadConfigSafe();
  const result = validateTeamState(state, config);

  if (opts.json) {
    printJson({ valid: result.valid, errors: result.errors, statePath });
  } else {
    printValidationText(`team state (${statePath})`, result);
  }
  return result.valid ? EXIT_OK : EXIT_VALIDATION_FAILURE;
}

async function handleRouteWorkstream(opts) {
  const config = await loadConfigSafe();
  try {
    const resolved = resolveWorkstream(opts.workstream, config);
    if (opts.json) {
      printJson({ valid: true, ...resolved });
    } else if (resolved.kind === 'ownership_workstream') {
      process.stdout.write(`Workstream: ${resolved.name}\n`);
      process.stdout.write(`Work item workstream: ${resolved.workItemWorkstream}\n`);
      process.stdout.write(`Accountable role: ${resolved.accountableRole}\n`);
      process.stdout.write(`Supporting roles: ${resolved.supportingRoles.join(', ') || 'None'}\n`);
    } else {
      process.stdout.write(`Work item workstream: ${resolved.name}\n`);
      process.stdout.write(`Default reviewer role: ${resolved.defaultReviewerRole}\n`);
      process.stdout.write(`Accountable roles: ${(resolved.accountableRoles || []).join(', ') || 'None'}\n`);
      process.stdout.write(`Mapped workstreams: ${(resolved.mappedWorkstreams || []).join(', ') || 'None'}\n`);
    }
    return EXIT_OK;
  } catch (error) {
    if (opts.json) {
      printJson({ valid: false, errors: [error.message] });
    } else {
      process.stderr.write(`Error: ${error.message}\n`);
    }
    return EXIT_VALIDATION_FAILURE;
  }
}

async function handleSlotStatus(opts) {
  const state = await readJsonFile(opts.state, 'state file');
  const config = await loadConfigSafe();
  const statuses = getSlotStatuses(state, config);

  if (opts.json) {
    printJson({ slots: statuses });
  } else {
    for (const slot of statuses) {
      const gateText = slot.exitGate?.approved ? 'approved' : 'pending';
      const readyText = slot.canStart ? 'can-start' : slot.blockedReason || 'blocked';
      process.stdout.write(
        `${slot.id} (${slot.name}): status=${slot.status}, gate=${gateText}, readiness=${readyText}\n`
      );
    }
  }
  return EXIT_OK;
}

function resolveUpdatedSlot(updatedState, rawSlotId) {
  const slots = updatedState?.slots;
  const trimmed = String(rawSlotId).trim();
  const normalized = trimmed.toLowerCase();
  if (!slots || typeof slots !== 'object') {
    return { slotId: normalized, slot: null };
  }
  if (Object.hasOwn(slots, trimmed)) {
    return { slotId: trimmed, slot: slots[trimmed] };
  }
  if (Object.hasOwn(slots, normalized)) {
    return { slotId: normalized, slot: slots[normalized] };
  }
  const matchedKey = Object.keys(slots).find((key) => key.toLowerCase() === normalized);
  if (matchedKey) {
    return { slotId: matchedKey, slot: slots[matchedKey] };
  }
  return { slotId: normalized, slot: null };
}

async function handleSlotStart(opts) {
  const state = await readJsonFile(opts.state, 'state file');
  const config = await loadConfigSafe();

  let updatedState;
  try {
    updatedState = startSlot(state, opts.slot, opts.actor, config);
  } catch (error) {
    if (opts.json) {
      printJson({ ok: false, valid: false, errors: [error.message] });
    } else {
      process.stderr.write(`Slot start rejected: ${error.message}\n`);
    }
    return EXIT_VALIDATION_FAILURE;
  }

  const written = Boolean(opts.write);
  if (written) {
    await writeJsonFile(opts.state, updatedState, 'state file');
  }

  const { slotId, slot } = resolveUpdatedSlot(updatedState, opts.slot);
  const actor = opts.actor.trim();
  if (opts.json) {
    printJson({
      ok: true,
      valid: true,
      written,
      slotId,
      actor,
      slot,
      state: updatedState,
    });
  } else {
    const modeNote = written ? `written to ${path.resolve(opts.state)}` : 'dry-run (use --write to save)';
    process.stdout.write(`Started ${slotId} as ${actor} [${modeNote}]\n`);
  }
  return EXIT_OK;
}

async function handleSlotApproveGate(opts) {
  const state = await readJsonFile(opts.state, 'state file');
  const config = await loadConfigSafe();

  const approvedBy = opts['approved-by']
    .flatMap((entry) => entry.split(','))
    .map((id) => id.trim())
    .filter(Boolean);

  const approval = {
    approvedBy,
    evidence: opts.evidence,
  };
  if (opts['pilot-accepted-by'] !== undefined) {
    approval.pilotCriteriaAcceptedBy = opts['pilot-accepted-by'].trim();
  }

  let updatedState;
  try {
    updatedState = approveSlotExitGate(state, opts.slot, approval, config);
  } catch (error) {
    if (opts.json) {
      printJson({ ok: false, valid: false, errors: [error.message] });
    } else {
      process.stderr.write(`Slot gate approval rejected: ${error.message}\n`);
    }
    return EXIT_VALIDATION_FAILURE;
  }

  const written = Boolean(opts.write);
  if (written) {
    await writeJsonFile(opts.state, updatedState, 'state file');
  }

  const { slotId, slot } = resolveUpdatedSlot(updatedState, opts.slot);
  if (opts.json) {
    printJson({
      ok: true,
      valid: true,
      written,
      slotId,
      slot,
      state: updatedState,
    });
  } else {
    const modeNote = written ? `written to ${path.resolve(opts.state)}` : 'dry-run (use --write to save)';
    process.stdout.write(`Approved exit gate for ${slotId} [${modeNote}]\n`);
  }
  return EXIT_OK;
}

async function handleValidateIssue(opts) {
  const markdown = await readTextFile(opts.file, 'issue file');
  const state = opts.state !== undefined ? await readJsonFile(opts.state, 'state file') : null;
  const config = await loadConfigSafe();

  const parsed = parseIssueMarkdown(markdown, config);
  const result = validateIssueSubmission(parsed, state, config);

  if (opts.json) {
    printJson({
      valid: result.valid,
      errors: result.errors,
      warnings: result.warnings ?? [],
      labels: result.labels ?? [],
      requiresSecurityReview: Boolean(result.requiresSecurityReview),
      parsed: result.parsed ?? parsed,
    });
  } else {
    printValidationText(`issue (${path.resolve(opts.file)})`, result);
  }
  return result.valid ? EXIT_OK : EXIT_VALIDATION_FAILURE;
}

async function handleValidatePr(opts) {
  const markdown = await readTextFile(opts.file, 'PR file');
  const config = await loadConfigSafe();

  const prResult = validatePullRequestMarkdown(markdown, config);
  const branchResult = opts.branch !== undefined ? validateBranchName(opts.branch, config) : null;

  const valid = prResult.valid && (branchResult ? branchResult.valid : true);
  const errors = [...prResult.errors, ...(branchResult ? branchResult.errors : [])];

  if (opts.json) {
    const payload = {
      valid,
      errors,
      pr: prResult,
    };
    if (branchResult) {
      payload.branch = branchResult;
    }
    printJson(payload);
  } else {
    printValidationText(`pull request (${path.resolve(opts.file)})`, { valid, errors });
  }
  return valid ? EXIT_OK : EXIT_VALIDATION_FAILURE;
}

async function handleValidateCommit(opts) {
  const message =
    opts.message !== undefined ? opts.message : await readTextFile(opts.file, 'commit message file');
  const config = await loadConfigSafe();

  const result = validateCommitMessage(message, config);
  if (opts.json) {
    printJson({ valid: result.valid, errors: result.errors });
  } else {
    printValidationText('commit message', result);
  }
  return result.valid ? EXIT_OK : EXIT_VALIDATION_FAILURE;
}

async function handleBoardSummary(opts) {
  const state = await readJsonFile(opts.state, 'state file');
  const config = await loadConfigSafe();
  const summary = summarizeBoard(state, config);

  if (opts.json) {
    printJson(summary);
  } else {
    process.stdout.write(`Total work items: ${summary.total}\n`);
    for (const [column, count] of Object.entries(summary.counts || {})) {
      process.stdout.write(`  ${column}: ${count}\n`);
    }
    process.stdout.write(`Blocked: ${summary.blockedCount}\n`);
    process.stdout.write(`Security review pending: ${summary.securityReviewPendingCount}\n`);
  }
  return EXIT_OK;
}

const HANDLERS = {
  'validate-repo': handleValidateRepo,
  'validate-state': handleValidateState,
  'route-workstream': handleRouteWorkstream,
  'slot-status': handleSlotStatus,
  'slot-start': handleSlotStart,
  'slot-approve-gate': handleSlotApproveGate,
  'validate-issue': handleValidateIssue,
  'validate-pr': handleValidatePr,
  'validate-commit': handleValidateCommit,
  'board-summary': handleBoardSummary,
};

async function main(argv) {
  if (argv.length === 0) {
    process.stderr.write(formatGlobalHelp());
    return EXIT_USAGE_OR_IO_ERROR;
  }

  const first = argv[0];
  if (first === '-h' || first === '--help' || first === 'help') {
    process.stdout.write(formatGlobalHelp());
    return EXIT_OK;
  }

  const command = first;
  if (!Object.hasOwn(COMMAND_SPECS, command)) {
    throw new UsageError(`Unknown command: ${command}`);
  }

  const opts = parseCommandArgs(command, argv.slice(1));
  if (opts.help) {
    process.stdout.write(formatCommandHelp(command));
    return EXIT_OK;
  }

  return await HANDLERS[command](opts);
}

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    if (error instanceof UsageError) {
      process.stderr.write(`Usage error: ${error.message}\n`);
      process.exitCode = EXIT_USAGE_OR_IO_ERROR;
      return;
    }
    if (error instanceof IoOrParseError) {
      process.stderr.write(`Error: ${error.message}\n`);
      process.exitCode = EXIT_USAGE_OR_IO_ERROR;
      return;
    }
    process.stderr.write(`Unexpected error: ${error?.message || String(error)}\n`);
    process.exitCode = EXIT_USAGE_OR_IO_ERROR;
  });
