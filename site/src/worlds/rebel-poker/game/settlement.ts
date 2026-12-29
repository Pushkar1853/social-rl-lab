import { evaluateHand } from './evaluator';
import {
  AI_SEAT,
  TOTAL_CHIPS,
  VISITOR_SEAT,
  type Card,
  type EvaluatedHand,
  type GameState,
  type HandEvent,
  type HandResult,
  type Player,
  type Seat,
} from './types';

function seatName(seat: Seat): string {
  return seat === VISITOR_SEAT ? 'You' : 'AI';
}

export function settleByFold(state: GameState, foldingSeat: Seat): GameState {
  const winner: Seat = foldingSeat === 0 ? 1 : 0;
  const p0 = state.players[0];
  const p1 = state.players[1];
  const c0 = p0.handCommitted;
  const c1 = p1.handCommitted;
  const matched = Math.min(c0, c1);
  const refund0 = c0 - matched;
  const refund1 = c1 - matched;
  const contestedPot = matched * 2;

  const payout0 = refund0 + (winner === 0 ? contestedPot : 0);
  const payout1 = refund1 + (winner === 1 ? contestedPot : 0);

  const nextP0: Player = {
    ...p0,
    stack: p0.stack + payout0,
    streetCommitted: 0,
    handCommitted: 0,
  };
  const nextP1: Player = {
    ...p1,
    stack: p1.stack + payout1,
    streetCommitted: 0,
    handCommitted: 0,
  };

  if (nextP0.stack + nextP1.stack !== TOTAL_CHIPS) {
    throw new Error(
      `Chip conservation violated on fold: ${nextP0.stack} + ${nextP1.stack} !== ${TOTAL_CHIPS}`
    );
  }

  const result: HandResult = {
    reason: 'fold',
    winners: [winner],
    potAwarded: contestedPot,
    refunded: [refund0, refund1],
    payouts: [payout0, payout1],
    netDelta: [payout0 - c0, payout1 - c1],
    summary: `${seatName(winner)} won ${contestedPot.toLocaleString()} chips (${seatName(foldingSeat)} folded)`,
  };

  const events: HandEvent[] = [
    ...state.history,
    { kind: 'settlement', result },
  ];

  return {
    ...state,
    revision: state.revision + 1,
    actor: null,
    street: 'complete',
    players: [nextP0, nextP1],
    currentBet: 0,
    pendingActors: [],
    history: events,
    result,
  };
}

export function settleByShowdown(state: GameState): GameState {
  const p0 = state.players[0];
  const p1 = state.players[1];

  const eval0: EvaluatedHand = evaluateHand([...p0.hole, ...state.board]);
  const eval1: EvaluatedHand = evaluateHand([...p1.hole, ...state.board]);

  const c0 = p0.handCommitted;
  const c1 = p1.handCommitted;
  const matched = Math.min(c0, c1);
  const refund0 = c0 - matched;
  const refund1 = c1 - matched;
  const contestedPot = matched * 2;

  let winners: Seat[];
  let won0 = 0;
  let won1 = 0;
  let winningCards: readonly Card[];
  let summary: string;

  if (eval0.score > eval1.score) {
    winners = [VISITOR_SEAT];
    won0 = contestedPot;
    winningCards = eval0.bestFive;
    summary = `You won ${contestedPot.toLocaleString()} chips with ${eval0.label}`;
  } else if (eval1.score > eval0.score) {
    winners = [AI_SEAT];
    won1 = contestedPot;
    winningCards = eval1.bestFive;
    summary = `AI won ${contestedPot.toLocaleString()} chips with ${eval1.label}`;
  } else {
    winners = [VISITOR_SEAT, AI_SEAT];
    const half = Math.floor(contestedPot / 2);
    const odd = contestedPot - half * 2;
    // Odd chip goes to first eligible player clockwise from button (big blind in heads-up)
    const oddRecipient: Seat = state.button === 0 ? 1 : 0;
    won0 = half + (oddRecipient === 0 ? odd : 0);
    won1 = half + (oddRecipient === 1 ? odd : 0);
    winningCards = eval0.bestFive;
    summary = `Split pot (${contestedPot.toLocaleString()} chips) — ${eval0.label}`;
  }

  const payout0 = refund0 + won0;
  const payout1 = refund1 + won1;

  const nextP0: Player = {
    ...p0,
    stack: p0.stack + payout0,
    streetCommitted: 0,
    handCommitted: 0,
  };
  const nextP1: Player = {
    ...p1,
    stack: p1.stack + payout1,
    streetCommitted: 0,
    handCommitted: 0,
  };

  if (nextP0.stack + nextP1.stack !== TOTAL_CHIPS) {
    throw new Error(
      `Chip conservation violated at showdown: ${nextP0.stack} + ${nextP1.stack} !== ${TOTAL_CHIPS}`
    );
  }

  const result: HandResult = {
    reason: 'showdown',
    winners,
    potAwarded: contestedPot,
    refunded: [refund0, refund1],
    payouts: [payout0, payout1],
    netDelta: [payout0 - c0, payout1 - c1],
    showdownHands: [eval0, eval1],
    winningCards,
    summary,
  };

  const events: HandEvent[] = [
    ...state.history,
    { kind: 'showdown', hands: [eval0, eval1] },
    { kind: 'settlement', result },
  ];

  return {
    ...state,
    revision: state.revision + 1,
    actor: null,
    street: 'showdown',
    players: [nextP0, nextP1],
    currentBet: 0,
    pendingActors: [],
    history: events,
    result,
  };
}
