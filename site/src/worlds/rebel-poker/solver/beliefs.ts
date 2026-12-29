import type { Card, Seat, Street } from '../game/types';
import {
  CLASS_LABELS,
  COMBO_C1,
  COMBO_C2,
  COMBO_CLASS,
  NUM_CLASSES,
  NUM_COMBOS,
} from './combinations';
import {
  estimateComboStrength,
  heuristicActionLikelihood,
} from './likelihood';
import type {
  BeliefShiftSnapshot,
  BeliefState,
  ClassShiftEntry,
  PublicAction,
  RangeMatrixCell,
} from './types';

function makeBlockedMask(blockedCards: readonly Card[]): Uint8Array {
  const mask = new Uint8Array(52);
  for (let i = 0; i < blockedCards.length; i++) {
    mask[blockedCards[i]] = 1;
  }
  return mask;
}

export function createUniformRange(blockedCards: readonly Card[]): Float64Array {
  const range = new Float64Array(NUM_COMBOS);
  const mask = makeBlockedMask(blockedCards);
  let valid = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    if (!mask[COMBO_C1[i]] && !mask[COMBO_C2[i]]) {
      range[i] = 1;
      valid++;
    }
  }
  if (valid > 0) {
    const inv = 1 / valid;
    for (let i = 0; i < NUM_COMBOS; i++) {
      range[i] *= inv;
    }
  }
  return range;
}

export function normalizeRange(range: Float64Array): Float64Array {
  let sum = 0;
  for (let i = 0; i < NUM_COMBOS; i++) sum += range[i];
  if (sum > 1e-12) {
    const inv = 1 / sum;
    for (let i = 0; i < NUM_COMBOS; i++) range[i] *= inv;
  }
  return range;
}

export function eliminateBlocked(
  range: Float64Array,
  blockedCards: readonly Card[]
): Float64Array {
  const out = new Float64Array(range);
  const mask = makeBlockedMask(blockedCards);
  let sum = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    if (mask[COMBO_C1[i]] || mask[COMBO_C2[i]]) {
      out[i] = 0;
    } else {
      sum += out[i];
    }
  }
  if (sum > 1e-12) {
    const inv = 1 / sum;
    for (let i = 0; i < NUM_COMBOS; i++) out[i] *= inv;
  } else {
    return createUniformRange(blockedCards);
  }
  return out;
}

export function computeNormalizedEntropy(range: Float64Array): number {
  let h = 0;
  let active = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    const p = range[i];
    if (p > 1e-12) {
      h -= p * Math.log(p);
      active++;
    }
  }
  if (active <= 1) return 0;
  return Math.max(0, Math.min(1, h / Math.log(active)));
}

export function totalVariationDistance(
  p: Float64Array,
  q: Float64Array
): number {
  let sum = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    sum += Math.abs(p[i] - q[i]);
  }
  return 0.5 * sum;
}

export function applyBayesianActionUpdate(
  range: Float64Array,
  board: readonly Card[],
  action: PublicAction,
  button: Seat
): Float64Array {
  const out = new Float64Array(NUM_COMBOS);
  const potBefore = Math.max(100, action.potAfter - action.amount);
  const betRatio = action.amount / potBefore;
  const isInPosition =
    action.street === 'preflop'
      ? action.seat === button
      : action.seat === button;

  let sum = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    const prior = range[i];
    if (prior <= 0) continue;
    const strength = estimateComboStrength(i, board);
    const lik = heuristicActionLikelihood(
      strength,
      action.action,
      action.street,
      betRatio,
      isInPosition
    );
    const post = prior * lik;
    out[i] = post;
    sum += post;
  }

  if (sum > 1e-12) {
    const inv = 1 / sum;
    for (let i = 0; i < NUM_COMBOS; i++) out[i] *= inv;
    return out;
  }
  return new Float64Array(range);
}

/**
 * Aggregate a 1,326-combo distribution into the 169 starting-hand classes.
 * Uses posterior-to-prior density for heatmap intensity so offsuit hands
 * (12 combos) do not dominate suited (4) or pairs (6).
 */
export function aggregateRangeTo169(
  range: Float64Array,
  blockedCards: readonly Card[]
): readonly RangeMatrixCell[] {
  const mask = makeBlockedMask(blockedCards);
  const postSum = new Float64Array(NUM_CLASSES);
  const comboCounts = new Uint8Array(NUM_CLASSES);
  let totalValid = 0;

  for (let i = 0; i < NUM_COMBOS; i++) {
    if (!mask[COMBO_C1[i]] && !mask[COMBO_C2[i]]) {
      const cls = COMBO_CLASS[i];
      comboCounts[cls]++;
      postSum[cls] += range[i];
      totalValid++;
    }
  }

  const densities = new Float64Array(NUM_CLASSES);
  let maxDensity = 0.001;
  for (let cls = 0; cls < NUM_CLASSES; cls++) {
    const prior = totalValid > 0 ? comboCounts[cls] / totalValid : 0;
    const density = prior > 0 ? postSum[cls] / prior : 0;
    densities[cls] = density;
    if (density > maxDensity) maxDensity = density;
  }

  const cells: RangeMatrixCell[] = new Array(NUM_CLASSES);
  for (let cls = 0; cls < NUM_CLASSES; cls++) {
    const row = Math.floor(cls / 13);
    const col = cls % 13;
    const prior = totalValid > 0 ? comboCounts[cls] / totalValid : 0;
    const density = densities[cls];
    // Smooth intensity curve centered around density=1.0
    const intensity =
      comboCounts[cls] === 0
        ? 0
        : Math.max(0, Math.min(1, density / Math.max(1.6, maxDensity)));
    cells[cls] = {
      row,
      col,
      label: CLASS_LABELS[cls],
      posterior: postSum[cls],
      prior,
      density,
      intensity,
      combosRemaining: comboCounts[cls],
    };
  }
  return cells;
}

export function extract169PosteriorVector(
  cells: readonly RangeMatrixCell[]
): readonly number[] {
  return cells.map((c) => c.posterior);
}

function boardForStreet(board: readonly Card[], street: Street): readonly Card[] {
  if (street === 'preflop') return [];
  if (street === 'flop') return board.slice(0, Math.min(3, board.length));
  if (street === 'turn') return board.slice(0, Math.min(4, board.length));
  return board;
}

function meanRangeStrength(range: Float64Array, board: readonly Card[]): number {
  let acc = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    const p = range[i];
    if (p > 1e-12) acc += p * estimateComboStrength(i, board);
  }
  return acc;
}

function aggregateBetTendency(
  range: Float64Array,
  board: readonly Card[],
  street: Street,
  isInPosition: boolean
): number {
  let acc = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    const p = range[i];
    if (p > 1e-12) {
      const s = estimateComboStrength(i, board);
      acc += p * heuristicActionLikelihood(s, 'bet', street, 0.5, isInPosition);
    }
  }
  return acc;
}

/**
 * Deterministic replay of public history to produce both public ranges,
 * the AI-conditioned visitor range, normalized entropy, and Belief Shift
 * across the latest public card reveal.
 */
export function computeBeliefStateFromHistory(
  publicHistory: readonly PublicAction[],
  board: readonly Card[],
  aiHole: readonly Card[] | null,
  button: Seat,
  currentStreet: Street
): {
  beliefs: BeliefState;
  beliefShift: BeliefShiftSnapshot | null;
} {
  let pub0 = createUniformRange([]);
  let pub1 = createUniformRange([]);

  const streetOrder: Street[] = ['preflop', 'flop', 'turn', 'river'];
  let prevStreetSnapshot: {
    street: Street;
    board: readonly Card[];
    visitorRange: Float64Array;
  } | null = null;
  let lastRevealShift: BeliefShiftSnapshot | null = null;

  let activeStreet: Street = 'preflop';
  let activeBoard: readonly Card[] = [];

  const transitionToStreet = (nextStreet: Street) => {
    if (nextStreet === activeStreet) return;
    const prevBoard = activeBoard;
    const prevVisitorRange = new Float64Array(pub0);
    const prevStreet = activeStreet;

    activeStreet = nextStreet;
    activeBoard = boardForStreet(board, nextStreet);
    pub0 = eliminateBlocked(pub0, activeBoard);
    pub1 = eliminateBlocked(pub1, activeBoard);

    const tv = totalVariationDistance(prevVisitorRange, pub0);
    const prevStr = meanRangeStrength(prevVisitorRange, prevBoard);
    const nextStr = meanRangeStrength(pub0, activeBoard);
    const prevBet = aggregateBetTendency(
      prevVisitorRange,
      prevBoard,
      prevStreet,
      button === 0
    );
    const nextBet = aggregateBetTendency(
      pub0,
      activeBoard,
      nextStreet,
      button === 0
    );

    const prevCells = aggregateRangeTo169(prevVisitorRange, prevBoard);
    const nextCells = aggregateRangeTo169(pub0, activeBoard);
    const deltas: ClassShiftEntry[] = [];
    for (let cls = 0; cls < NUM_CLASSES; cls++) {
      const deltaPct = (nextCells[cls].posterior - prevCells[cls].posterior) * 100;
      if (Math.abs(deltaPct) > 0.01) {
        deltas.push({ label: CLASS_LABELS[cls], deltaPct });
      }
    }
    deltas.sort((a, b) => b.deltaPct - a.deltaPct);
    const topGainers = deltas.filter((d) => d.deltaPct > 0).slice(0, 3);
    const topLosers = deltas
      .filter((d) => d.deltaPct < 0)
      .slice(-3)
      .reverse();

    prevStreetSnapshot = {
      street: prevStreet,
      board: prevBoard,
      visitorRange: prevVisitorRange,
    };

    lastRevealShift = {
      fromStreet: prevStreet,
      toStreet: nextStreet,
      tvDistancePct: tv * 100,
      equityDeltaPct: (nextStr - prevStr) * 100,
      betFreqDeltaPct: (nextBet - prevBet) * 100,
      topGainers,
      topLosers,
      contextNote:
        prevStreet === 'preflop' && nextStreet === 'flop'
          ? 'Acting order shifts from Button-first (preflop) to Big-Blind-first (postflop).'
          : null,
    };
  };

  for (const act of publicHistory) {
    if (
      streetOrder.includes(act.street) &&
      streetOrder.indexOf(act.street) > streetOrder.indexOf(activeStreet)
    ) {
      // Step through any intermediate streets
      const fromIdx = streetOrder.indexOf(activeStreet);
      const toIdx = streetOrder.indexOf(act.street);
      for (let s = fromIdx + 1; s <= toIdx; s++) {
        transitionToStreet(streetOrder[s]);
      }
    }
    if (act.seat === 0) {
      pub0 = applyBayesianActionUpdate(pub0, activeBoard, act, button);
    } else {
      pub1 = applyBayesianActionUpdate(pub1, activeBoard, act, button);
    }
  }

  // Advance to currentStreet if a new street was revealed before any action on it
  const targetStreet: Street =
    currentStreet === 'showdown' || currentStreet === 'complete'
      ? board.length >= 5
        ? 'river'
        : board.length === 4
          ? 'turn'
          : board.length === 3
            ? 'flop'
            : 'preflop'
      : currentStreet;

  if (streetOrder.indexOf(targetStreet) > streetOrder.indexOf(activeStreet)) {
    const fromIdx = streetOrder.indexOf(activeStreet);
    const toIdx = streetOrder.indexOf(targetStreet);
    for (let s = fromIdx + 1; s <= toIdx; s++) {
      transitionToStreet(streetOrder[s]);
    }
  }

  // Ensure current board blockers are eliminated
  pub0 = eliminateBlocked(pub0, board);
  pub1 = eliminateBlocked(pub1, board);

  const aiConditioned =
    aiHole && aiHole.length === 2
      ? eliminateBlocked(pub0, [...board, ...aiHole])
      : new Float64Array(pub0);

  // Keep reference to prevStreetSnapshot so TS doesn't flag unused
  void prevStreetSnapshot;

  return {
    beliefs: {
      publicRanges: [pub0, pub1],
      aiConditionedVisitorRange: aiConditioned,
      rangeEntropy: computeNormalizedEntropy(pub0),
    },
    beliefShift: lastRevealShift,
  };
}
