import type {
  ActionType,
  Card,
  PlayerAction,
  Seat,
  Street,
} from '../game/types';

export interface PublicAction {
  readonly seat: Seat;
  readonly street: Street;
  readonly action: ActionType;
  readonly amount: number;
  readonly raiseTo?: number;
  readonly potAfter: number;
  readonly isAllIn: boolean;
}

export interface AbstractAction {
  readonly id: string;
  readonly label: string;
  readonly action: PlayerAction;
}

/**
 * Strictly allowlisted SolverRequest.
 * Never includes visitor hole cards, deck, burn cards, future board, or seed.
 */
export interface SolverRequest {
  readonly handId: number;
  readonly revision: number;
  readonly aiHole: readonly [Card, Card];
  readonly board: readonly Card[];
  readonly street: Street;
  readonly button: Seat;
  readonly stacks: readonly [number, number];
  readonly committed: readonly [number, number];
  readonly streetCommitted: readonly [number, number];
  readonly currentBet: number;
  readonly lastFullRaise: number;
  readonly publicHistory: readonly PublicAction[];
  readonly legalActions: readonly AbstractAction[];
}

export interface ActionDiagnostic {
  readonly id: string;
  readonly label: string;
  readonly action: PlayerAction;
  readonly probability: number; // 0..1
  readonly evBb: number; // incremental EV in big blinds (fold = 0)
}

export interface RangeMatrixCell {
  readonly row: number; // 0=A .. 12=2
  readonly col: number; // 0=A .. 12=2
  readonly label: string; // e.g. 'AA', 'AKs', 'AKo'
  readonly posterior: number; // sum of posterior probs for this class
  readonly prior: number; // uniform prior prob given active blockers
  readonly density: number; // posterior / prior ratio (1.0 = neutral)
  readonly intensity: number; // 0..1 normalized heatmap fill
  readonly combosRemaining: number;
}

export interface ClassShiftEntry {
  readonly label: string;
  readonly deltaPct: number; // percentage-point change
}

export interface BeliefShiftSnapshot {
  readonly fromStreet: Street;
  readonly toStreet: Street;
  readonly tvDistancePct: number; // 0..100
  readonly equityDeltaPct: number; // percentage points
  readonly betFreqDeltaPct: number; // percentage points
  readonly topGainers: readonly ClassShiftEntry[];
  readonly topLosers: readonly ClassShiftEntry[];
  readonly contextNote: string | null;
}

export interface SolverResponse {
  readonly handId: number;
  readonly revision: number;
  readonly street: Street;
  readonly board: readonly Card[];
  readonly pot: number;
  readonly chosenAction: PlayerAction;
  readonly chosenLabel: string;
  readonly diagnostics: readonly ActionDiagnostic[];
  readonly visitorMatrix169: readonly RangeMatrixCell[];
  readonly aiPublicMatrix169: readonly RangeMatrixCell[];
  readonly visitorPublic169Probs: readonly number[];
  readonly aiPublic169Probs: readonly number[];
  readonly rangeEntropy: number; // 0..1 normalized
  readonly beliefShift: BeliefShiftSnapshot | null;
  readonly searchDepth: number;
  readonly traversals: number;
  readonly computeMs: number;
}

export interface BeliefState {
  readonly publicRanges: readonly [Float64Array, Float64Array];
  readonly aiConditionedVisitorRange: Float64Array;
  readonly rangeEntropy: number;
}
