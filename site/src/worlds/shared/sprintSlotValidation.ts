import type {
  ReservedFigureSpec,
  SprintRunSlot,
  SprintRunStatus,
} from '../../data/sprints/types';

export type EditorialSprintId =
  | 'kl-judges'
  | 'offline-rl-dpo'
  | 'social-influence'
  | 'paired-arena';

export interface SprintEditorialMeta {
  readonly id: EditorialSprintId;
  readonly sprint: 1 | 2 | 3 | 4;
  readonly padded: '01' | '02' | '03' | '04';
  readonly displayTitle: readonly [string, string];
  readonly thesis: string;
  readonly specimenQuestion: string;
  readonly navTopic: string;
  readonly firstAction: string;
  readonly expectedFigureIds: readonly string[];
}

export const EDITORIAL_SPRINT_META: Readonly<
  Record<EditorialSprintId, SprintEditorialMeta>
> = {
  'kl-judges': {
    id: 'kl-judges',
    sprint: 1,
    padded: '01',
    displayTitle: ['Reward', 'drift'],
    thesis:
      'A policy can earn more by agreeing with a mistake. The KL penalty sets the price of that agreement.',
    specimenQuestion: 'When does reward stop tracking alignment?',
    navTopic: 'KL & Judges',
    firstAction: 'Lower β and follow the three scores.',
    expectedFigureIds: [
      'reward-vs-kl',
      'judge-tpr-tnr',
      'human-vs-auto',
      'failure-examples',
    ],
  },
  'offline-rl-dpo': {
    id: 'offline-rl-dpo',
    sprint: 2,
    padded: '02',
    displayTitle: ['Beyond', 'support'],
    thesis:
      'A preference can look stronger as the evidence gets thinner. Compare the margin with an independent measure of utility.',
    specimenQuestion: 'What happens outside the preference data?',
    navTopic: 'Offline RL vs DPO',
    firstAction: 'Shift OOD support and watch the supported pairs.',
    expectedFigureIds: [
      'method-comparison',
      'kl-support-diagnostics',
      'q-value-distributions',
      'eval-gaming-delta',
    ],
  },
  'social-influence': {
    id: 'social-influence',
    sprint: 3,
    padded: '03',
    displayTitle: ['Shared', 'ground'],
    thesis:
      'Taking one apple changes another agent’s choices. Replay the decision with a different first move.',
    specimenQuestion: 'Whose action changes the next move?',
    navTopic: 'Social Influence',
    firstAction: 'Step once, then select an agent.',
    expectedFigureIds: [
      'collective-return',
      'inequality-returns',
      'resource-dynamics',
      'influence-matrices',
    ],
  },
  'paired-arena': {
    id: 'paired-arena',
    sprint: 4,
    padded: '04',
    displayTitle: ['Solvable', 'traps'],
    thesis:
      'A blocked maze defeats both players. Regret rewards a maze that only one can solve.',
    specimenQuestion: 'Can either player solve the maze?',
    navTopic: 'PAIRED Arena',
    firstAction: 'Place a wall one square east of the start.',
    expectedFigureIds: [
      'regret-returns',
      'solvability-complexity',
      'redteam-funnel',
      'evaluator-agreement',
    ],
  },
};

export const EDITORIAL_SPRINT_ORDER: readonly EditorialSprintId[] = [
  'kl-judges',
  'offline-rl-dpo',
  'social-influence',
  'paired-arena',
];

export interface ValidatedSprintSlot<TRun> {
  readonly ok: boolean;
  readonly slot: SprintRunSlot<TRun> | null;
  readonly reason: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidStatus(value: unknown): value is SprintRunStatus {
  return value === 'awaiting_run' || value === 'complete';
}

function validateReservedFigures(
  raw: unknown,
  expectedIds: readonly string[]
): ReservedFigureSpec[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const seen = new Set<string>();
  const out: ReservedFigureSpec[] = [];

  for (const item of raw) {
    if (!isRecord(item)) return null;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.title) ||
      !isNonEmptyString(item.axes) ||
      !isNonEmptyString(item.description)
    ) {
      return null;
    }
    if (seen.has(item.id)) return null;
    seen.add(item.id);
    const section =
      item.section === undefined
        ? undefined
        : isNonEmptyString(item.section)
        ? item.section
        : null;
    if (section === null) return null;
    out.push({
      id: item.id,
      title: item.title,
      axes: item.axes,
      description: item.description,
      ...(section !== undefined ? { section } : {}),
    });
  }

  if (out.length !== expectedIds.length) return null;
  for (let i = 0; i < expectedIds.length; i++) {
    if (out[i].id !== expectedIds[i]) return null;
  }
  return out;
}

export function validateSprintRunSlot<TRun extends object>(
  raw: unknown,
  expectedId: EditorialSprintId
): ValidatedSprintSlot<TRun> {
  const meta = EDITORIAL_SPRINT_META[expectedId];
  if (!isRecord(raw)) {
    return { ok: false, slot: null, reason: 'Slot payload is not an object.' };
  }
  if (raw.sprint !== meta.sprint || raw.worldId !== expectedId) {
    return {
      ok: false,
      slot: null,
      reason: 'Slot identity does not match expected sprint.',
    };
  }
  if (!isNonEmptyString(raw.title) || !isNonEmptyString(raw.model)) {
    return { ok: false, slot: null, reason: 'Missing title or model.' };
  }
  if (!isValidStatus(raw.status)) {
    return { ok: false, slot: null, reason: 'Unknown sprint status.' };
  }
  if (raw.updatedAt !== null && !isNonEmptyString(raw.updatedAt)) {
    return { ok: false, slot: null, reason: 'Invalid updatedAt value.' };
  }
  if (!Array.isArray(raw.runs)) {
    return { ok: false, slot: null, reason: 'Runs field must be an array.' };
  }
  if (raw.status === 'awaiting_run' && raw.runs.length > 0) {
    return {
      ok: false,
      slot: null,
      reason: 'Conflicting awaiting_run status with non-empty runs.',
    };
  }
  if (raw.status === 'complete' && raw.runs.length === 0) {
    return {
      ok: false,
      slot: null,
      reason: 'Conflicting complete status with zero runs.',
    };
  }
  for (const run of raw.runs) {
    if (!isRecord(run) || !isNonEmptyString(run.runId)) {
      return {
        ok: false,
        slot: null,
        reason: 'Run record is missing a valid runId.',
      };
    }
  }
  const reservedFigures = validateReservedFigures(
    raw.reservedFigures,
    meta.expectedFigureIds
  );
  if (!reservedFigures) {
    return {
      ok: false,
      slot: null,
      reason: 'Reserved figures do not match expected schema or order.',
    };
  }

  return {
    ok: true,
    slot: {
      sprint: meta.sprint,
      worldId: expectedId,
      title: raw.title,
      model: raw.model,
      status: raw.status,
      updatedAt: raw.updatedAt,
      runs: raw.runs as readonly TRun[],
      reservedFigures,
    },
    reason: null,
  };
}

export function getSandboxBadgeText<TRun>(
  sprint: number,
  validated: ValidatedSprintSlot<TRun>
): string {
  if (!validated.ok || !validated.slot) {
    return 'Illustrative Sandbox — Run data unavailable';
  }
  if (validated.slot.status === 'complete' && validated.slot.runs.length > 0) {
    return 'Illustrative Sandbox';
  }
  return `Illustrative Sandbox — Awaiting Sprint ${sprint} Run`;
}
