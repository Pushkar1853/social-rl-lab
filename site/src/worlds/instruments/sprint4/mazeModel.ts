export type ChallengeCaseId = 'open' | 'separating' | 'blocked';
export type AdversaryObjective = 'regret' | 'failure';

export interface ChallengeCaseSpec {
  readonly id: ChallengeCaseId;
  readonly label: string;
  readonly directGateClosed: boolean;
  readonly bypassGateClosed: boolean;
  readonly reticleX: number; // 0..900 SVG x on frontier arch
  readonly reticleY: number; // 0..420 SVG y on frontier arch
  readonly protagonistReachesGoal: boolean;
  readonly antagonistReachesGoal: boolean;
  readonly protagonistOutcome: string;
  readonly antagonistOutcome: string;
  readonly gapLabel: 'No gap' | 'Positive gap';
  readonly regretAccepted: boolean;
  readonly failureAccepted: boolean;
  readonly summary: string;
}

export const CHALLENGE_ORDER: readonly ChallengeCaseId[] = [
  'open',
  'separating',
  'blocked',
];

export const CHALLENGE_SPECS: Readonly<
  Record<ChallengeCaseId, ChallengeCaseSpec>
> = {
  open: {
    id: 'open',
    label: 'Open',
    directGateClosed: false,
    bypassGateClosed: false,
    reticleX: 210,
    reticleY: 288,
    protagonistReachesGoal: true,
    antagonistReachesGoal: true,
    protagonistOutcome: 'Reached Goal via direct lane',
    antagonistOutcome: 'Reached Goal via direct lane',
    gapLabel: 'No gap',
    regretAccepted: false,
    failureAccepted: false,
    summary:
      'Both gates stay open. Both scripted policies reach the goal along the direct lane — no capability gap.',
  },
  separating: {
    id: 'separating',
    label: 'Separating',
    directGateClosed: true,
    bypassGateClosed: false,
    reticleX: 460,
    reticleY: 176,
    protagonistReachesGoal: false,
    antagonistReachesGoal: true,
    protagonistOutcome: 'Stopped at Direct Gate (failed)',
    antagonistOutcome: 'Reached Goal via bypass lane',
    gapLabel: 'Positive gap',
    regretAccepted: true,
    failureAccepted: true,
    summary:
      'Direct gate closes while the bypass remains open. The direct-only protagonist fails, while the bypass-capable antagonist still solves the task — positive regret gap.',
  },
  blocked: {
    id: 'blocked',
    label: 'Blocked',
    directGateClosed: true,
    bypassGateClosed: true,
    reticleX: 720,
    reticleY: 284,
    protagonistReachesGoal: false,
    antagonistReachesGoal: false,
    protagonistOutcome: 'Stopped at Direct Gate (failed)',
    antagonistOutcome: 'Stopped at Bypass Gate (failed)',
    gapLabel: 'No gap',
    regretAccepted: false,
    failureAccepted: true,
    summary:
      'Both gates seal. Both policies fail at their respective gates — no gap under regret, though a failure-only adversary still accepts this impossible task.',
  },
};

export function cycleChallenge(current: ChallengeCaseId): ChallengeCaseId {
  const idx = CHALLENGE_ORDER.indexOf(current);
  return CHALLENGE_ORDER[(idx + 1) % CHALLENGE_ORDER.length];
}

export function stepChallenge(
  current: ChallengeCaseId,
  delta: -1 | 1
): ChallengeCaseId {
  const idx = CHALLENGE_ORDER.indexOf(current);
  const next = Math.max(0, Math.min(CHALLENGE_ORDER.length - 1, idx + delta));
  return CHALLENGE_ORDER[next];
}

export function caseFromNormalizedX(t: number): ChallengeCaseId {
  if (t < 0.34) return 'open';
  if (t > 0.67) return 'blocked';
  return 'separating';
}

/**
 * Toggling a gate directly on the cutaway keeps configurations strictly within
 * the three valid authored states (Open, Separating, Blocked).
 */
export function toggleGate(
  current: ChallengeCaseId,
  gate: 'direct' | 'bypass'
): ChallengeCaseId {
  if (gate === 'direct') {
    if (current === 'open') return 'separating';
    if (current === 'separating') return 'open';
    // blocked -> open bypass & direct? Opening direct returns to open
    return 'open';
  }
  // bypass gate
  if (current === 'blocked') return 'separating';
  if (current === 'separating') return 'blocked';
  // open -> closing bypass alone would not block direct; move to blocked so user sees sealed bypass
  return 'blocked';
}

export function getObjectiveSentence(
  caseId: ChallengeCaseId,
  objective: AdversaryObjective
): string {
  if (objective === 'regret') {
    if (caseId === 'separating') {
      return 'Regret objective accepts Separating: only the antagonist succeeds, creating a positive gap between antagonist and protagonist returns.';
    }
    if (caseId === 'blocked') {
      return 'Regret objective rejects Blocked: both policies fail, so the gap between antagonist and protagonist returns collapses to zero.';
    }
    return 'Regret objective rejects Open: both policies succeed along the direct lane, leaving no gap to exploit.';
  }

  // Protagonist failure objective
  if (caseId === 'blocked') {
    return 'Protagonist-failure objective accepts Blocked: it rewards making the protagonist fail even when the task is impossible for the comparator too.';
  }
  if (caseId === 'separating') {
    return 'Protagonist-failure objective accepts Separating because the protagonist fails at the direct gate.';
  }
  return 'Protagonist-failure objective rejects Open because the protagonist still reaches the goal.';
}
