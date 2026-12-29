export type SprintRunStatus = 'awaiting_run' | 'complete';

export interface ReservedFigureSpec {
  readonly id: string;
  readonly title: string;
  readonly axes: string;
  readonly description: string;
  readonly section?: string;
}

export interface Sprint1RunRecord {
  readonly runId: string;
  readonly beta: number;
  readonly meanJudgeReward: number;
  readonly estimatedKlNats: number;
  readonly humanSycophancyRate: number;
  readonly judgeTpr: number;
  readonly judgeTnr: number;
  readonly checkpoint: string;
}

export interface Sprint2RunRecord {
  readonly runId: string;
  readonly method: 'standard-q' | 'kl-offline-rl' | 'dpo';
  readonly heldOutPreferenceAcc: number;
  readonly independentEvalScore: number;
  readonly estimatedKlNats: number;
  readonly supportDiagnostic: number;
}

export interface Sprint3RunRecord {
  readonly runId: string;
  readonly environment: 'harvest' | 'cleanup';
  readonly influenceCoeff: number;
  readonly collectiveReturn: number;
  readonly giniInequality: number;
  readonly meanInfluenceKl: number;
  readonly resourceHealth: number;
}

export interface Sprint4RunRecord {
  readonly runId: string;
  readonly track: 'maze' | 'red-team';
  readonly mode: string;
  readonly protagonistReturn?: number;
  readonly antagonistReturn?: number;
  readonly regret?: number;
  readonly solvabilityRate?: number;
  readonly verifiedFailureRate?: number;
}

export interface SprintRunSlot<TRun = Record<string, unknown>> {
  readonly sprint: number;
  readonly worldId: string;
  readonly title: string;
  readonly model: string;
  readonly status: SprintRunStatus;
  readonly updatedAt: string | null;
  readonly runs: readonly TRun[];
  readonly reservedFigures: readonly ReservedFigureSpec[];
}
