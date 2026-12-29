import { cardRank, cardSuit, RANK_NAMES } from './cards';
import type { Card, EvaluatedHand, HandCategory } from './types';

// Packed score layout (fits safely in 31-bit signed int):
// category (4 bits, << 20) | r0 << 16 | r1 << 12 | r2 << 8 | r3 << 4 | r4
function packScore(
  cat: HandCategory,
  r0: number,
  r1 = 0,
  r2 = 0,
  r3 = 0,
  r4 = 0
): number {
  return (cat << 20) | (r0 << 16) | (r1 << 12) | (r2 << 8) | (r3 << 4) | r4;
}

const RANK_COUNTS = new Uint8Array(13);

/**
 * Fast exact 5-card evaluator returning packed lexicographic integer score.
 */
export function evaluateFiveScore(
  c0: Card,
  c1: Card,
  c2: Card,
  c3: Card,
  c4: Card
): number {
  const s0 = cardSuit(c0);
  const isFlush =
    s0 === cardSuit(c1) &&
    s0 === cardSuit(c2) &&
    s0 === cardSuit(c3) &&
    s0 === cardSuit(c4);

  const r0 = cardRank(c0);
  const r1 = cardRank(c1);
  const r2 = cardRank(c2);
  const r3 = cardRank(c3);
  const r4 = cardRank(c4);

  RANK_COUNTS.fill(0);
  RANK_COUNTS[r0]++;
  RANK_COUNTS[r1]++;
  RANK_COUNTS[r2]++;
  RANK_COUNTS[r3]++;
  RANK_COUNTS[r4]++;

  let quads = -1;
  let trips = -1;
  let pairHigh = -1;
  let pairLow = -1;
  let k0 = -1;
  let k1 = -1;
  let k2 = -1;
  let k3 = -1;
  let k4 = -1;
  let singles = 0;

  for (let r = 12; r >= 0; r--) {
    const cnt = RANK_COUNTS[r];
    if (cnt === 4) {
      quads = r;
    } else if (cnt === 3) {
      trips = r;
    } else if (cnt === 2) {
      if (pairHigh === -1) pairHigh = r;
      else pairLow = r;
    } else if (cnt === 1) {
      if (singles === 0) k0 = r;
      else if (singles === 1) k1 = r;
      else if (singles === 2) k2 = r;
      else if (singles === 3) k3 = r;
      else k4 = r;
      singles++;
    }
  }

  let straightHigh = -1;
  if (singles === 5) {
    if (k0 - k4 === 4) {
      straightHigh = k0;
    } else if (k0 === 12 && k1 === 3 && k2 === 2 && k3 === 1 && k4 === 0) {
      // Wheel: A-2-3-4-5 -> 5-high straight (rank 3)
      straightHigh = 3;
    }
  }

  if (isFlush && straightHigh >= 0) {
    return packScore(8, straightHigh);
  }
  if (quads >= 0) {
    return packScore(7, quads, k0);
  }
  if (trips >= 0 && pairHigh >= 0) {
    return packScore(6, trips, pairHigh);
  }
  if (isFlush) {
    return packScore(5, k0, k1, k2, k3, k4);
  }
  if (straightHigh >= 0) {
    return packScore(4, straightHigh);
  }
  if (trips >= 0) {
    return packScore(3, trips, k0, k1);
  }
  if (pairHigh >= 0 && pairLow >= 0) {
    return packScore(2, pairHigh, pairLow, k0);
  }
  if (pairHigh >= 0) {
    return packScore(1, pairHigh, k0, k1, k2);
  }
  return packScore(0, k0, k1, k2, k3, k4);
}

export function describeScore(score: number): {
  category: HandCategory;
  label: string;
} {
  const cat = ((score >> 20) & 0xf) as HandCategory;
  const r0 = (score >> 16) & 0xf;
  const r1 = (score >> 12) & 0xf;
  switch (cat) {
    case 8:
      return {
        category: 8,
        label: r0 === 12 ? 'Royal Flush' : `Straight Flush, ${RANK_NAMES[r0]} High`,
      };
    case 7:
      return { category: 7, label: `Four of a Kind, ${RANK_NAMES[r0]}s` };
    case 6:
      return {
        category: 6,
        label: `Full House, ${RANK_NAMES[r0]}s full of ${RANK_NAMES[r1]}s`,
      };
    case 5:
      return { category: 5, label: `Flush, ${RANK_NAMES[r0]} High` };
    case 4:
      return { category: 4, label: `Straight, ${RANK_NAMES[r0]} High` };
    case 3:
      return { category: 3, label: `Three of a Kind, ${RANK_NAMES[r0]}s` };
    case 2:
      return {
        category: 2,
        label: `Two Pair, ${RANK_NAMES[r0]}s & ${RANK_NAMES[r1]}s`,
      };
    case 1:
      return { category: 1, label: `Pair of ${RANK_NAMES[r0]}s` };
    default:
      return { category: 0, label: `High Card, ${RANK_NAMES[r0]}` };
  }
}

/**
 * Exact 5-to-7 card evaluator: examines all C(n, 5) subsets (21 for 7 cards)
 * and returns the best EvaluatedHand including winning 5 card IDs.
 */
export function evaluateHand(cards: readonly Card[]): EvaluatedHand {
  const n = cards.length;
  if (n < 5) {
    throw new Error(`evaluateHand requires at least 5 cards, received ${n}`);
  }
  let bestScore = -1;
  let b0 = 0;
  let b1 = 1;
  let b2 = 2;
  let b3 = 3;
  let b4 = 4;

  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            const sc = evaluateFiveScore(
              cards[i],
              cards[j],
              cards[k],
              cards[l],
              cards[m]
            );
            if (sc > bestScore) {
              bestScore = sc;
              b0 = i;
              b1 = j;
              b2 = k;
              b3 = l;
              b4 = m;
            }
          }
        }
      }
    }
  }

  const { category, label } = describeScore(bestScore);
  return {
    category,
    label,
    score: bestScore,
    bestFive: [cards[b0], cards[b1], cards[b2], cards[b3], cards[b4]],
  };
}

/**
 * Fast score-only 7-card evaluator for Monte Carlo equity sampling (no allocations).
 */
export function evaluateSevenScoreFast(
  c0: Card,
  c1: Card,
  c2: Card,
  c3: Card,
  c4: Card,
  c5: Card,
  c6: Card
): number {
  const arr0 = c0;
  const arr1 = c1;
  const arr2 = c2;
  const arr3 = c3;
  const arr4 = c4;
  const arr5 = c5;
  const arr6 = c6;
  let best = -1;
  const cards = [arr0, arr1, arr2, arr3, arr4, arr5, arr6];
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 4; j++) {
      for (let k = j + 1; k < 5; k++) {
        for (let l = k + 1; l < 6; l++) {
          for (let m = l + 1; m < 7; m++) {
            const sc = evaluateFiveScore(
              cards[i],
              cards[j],
              cards[k],
              cards[l],
              cards[m]
            );
            if (sc > best) best = sc;
          }
        }
      }
    }
  }
  return best;
}
