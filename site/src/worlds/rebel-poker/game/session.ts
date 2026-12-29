import {
  BIG_BLIND,
  STARTING_STACK,
  VISITOR_SEAT,
  type Card,
  type GameState,
  type HandResult,
  type Seat,
  type Street,
} from './types';
import type { ActionDiagnostic, BeliefShiftSnapshot } from '../solver/types';

export interface RecordedDecision {
  readonly id: string;
  readonly handId: number;
  readonly street: Street;
  readonly board: readonly Card[];
  readonly pot: number;
  readonly actor: Seat;
  readonly actionLabel: string;
  readonly chosenAction: string;
  readonly diagnostics: readonly ActionDiagnostic[];
  readonly visitorRangeBefore: readonly number[]; // 169-entry class probs
  readonly visitorRangeAfter: readonly number[]; // 169-entry class probs
  readonly aiRangePublic: readonly number[]; // 169-entry class probs
  readonly beliefShift: BeliefShiftSnapshot | null;
  readonly traversals: number;
  readonly searchDepth: number;
  readonly computeMs: number;
}

export interface CompletedHandRecord {
  readonly handId: number;
  readonly button: Seat;
  readonly board: readonly Card[];
  readonly visitorHole: readonly Card[];
  readonly aiHoleRevealed: readonly Card[] | null;
  readonly result: HandResult;
  readonly decisions: readonly RecordedDecision[];
  readonly streetRanges: ReadonlyArray<{
    readonly street: Street;
    readonly board: readonly Card[];
    readonly visitorPublic169: readonly number[];
    readonly aiPublic169: readonly number[];
  }>;
}

export interface SessionStats {
  readonly handsCompleted: number;
  readonly handsWonByVisitor: number;
  readonly settledVisitorStack: number;
  readonly settledAiStack: number;
  readonly netChips: number;
  readonly netBb: number;
  readonly lastCompletedHand: CompletedHandRecord | null;
}

export function createInitialSession(): SessionStats {
  return {
    handsCompleted: 0,
    handsWonByVisitor: 0,
    settledVisitorStack: STARTING_STACK,
    settledAiStack: STARTING_STACK,
    netChips: 0,
    netBb: 0,
    lastCompletedHand: null,
  };
}

export function recordCompletedHand(
  session: SessionStats,
  state: GameState,
  decisions: readonly RecordedDecision[],
  streetRanges: CompletedHandRecord['streetRanges']
): SessionStats {
  if (!state.result) return session;
  const visitorStack = state.players[VISITOR_SEAT].stack;
  const aiStack = state.players[1].stack;
  const netChips = visitorStack - STARTING_STACK;
  const wonByVisitor =
    state.result.winners.length === 1 && state.result.winners[0] === VISITOR_SEAT;

  const record: CompletedHandRecord = {
    handId: state.handId,
    button: state.button,
    board: [...state.board],
    visitorHole: [...state.players[VISITOR_SEAT].hole],
    aiHoleRevealed:
      state.result.reason === 'showdown' ? [...state.players[1].hole] : null,
    result: state.result,
    decisions,
    streetRanges,
  };

  return {
    handsCompleted: session.handsCompleted + 1,
    handsWonByVisitor: session.handsWonByVisitor + (wonByVisitor ? 1 : 0),
    settledVisitorStack: visitorStack,
    settledAiStack: aiStack,
    netChips,
    netBb: netChips / BIG_BLIND,
    lastCompletedHand: record,
  };
}
