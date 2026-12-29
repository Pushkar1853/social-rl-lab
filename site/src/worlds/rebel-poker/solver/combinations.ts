import { cardRank, cardSuit, RANK_CHARS } from '../game/cards';
import type { Card } from '../game/types';

export const NUM_COMBOS = 1326;
export const NUM_CLASSES = 169;

export interface ComboInfo {
  readonly index: number;
  readonly c1: Card;
  readonly c2: Card;
  readonly highRank: number; // 0..12
  readonly lowRank: number; // 0..12
  readonly suited: boolean;
  readonly pair: boolean;
  readonly classIndex: number; // 0..168 (row * 13 + col)
  readonly row: number; // 0=A .. 12=2
  readonly col: number; // 0=A .. 12=2
}

/**
 * Row/col order descends from Ace (0) to Two (12).
 * Diagonal = pairs, upper triangle (row < col) = suited, lower triangle (row > col) = offsuit.
 */
export function classLabel(row: number, col: number): string {
  const rChar = RANK_CHARS[12 - row];
  const cChar = RANK_CHARS[12 - col];
  if (row === col) return `${rChar}${cChar}`;
  if (row < col) return `${rChar}${cChar}s`;
  return `${cChar}${rChar}o`;
}

export const CLASS_LABELS: readonly string[] = (() => {
  const labels: string[] = new Array(NUM_CLASSES);
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      labels[r * 13 + c] = classLabel(r, c);
    }
  }
  return labels;
})();

export const COMBOS: readonly ComboInfo[] = (() => {
  const list: ComboInfo[] = [];
  let idx = 0;
  for (let c1 = 0; c1 < 52; c1++) {
    for (let c2 = c1 + 1; c2 < 52; c2++) {
      const r1 = cardRank(c1);
      const r2 = cardRank(c2);
      const highRank = r1 >= r2 ? r1 : r2;
      const lowRank = r1 >= r2 ? r2 : r1;
      const suited = cardSuit(c1) === cardSuit(c2);
      const pair = highRank === lowRank;
      const hiIdx = 12 - highRank;
      const loIdx = 12 - lowRank;
      const row = pair ? hiIdx : suited ? hiIdx : loIdx;
      const col = pair ? loIdx : suited ? loIdx : hiIdx;
      list.push({
        index: idx++,
        c1,
        c2,
        highRank,
        lowRank,
        suited,
        pair,
        classIndex: row * 13 + col,
        row,
        col,
      });
    }
  }
  return list;
})();

export const COMBO_C1 = new Uint8Array(NUM_COMBOS);
export const COMBO_C2 = new Uint8Array(NUM_COMBOS);
export const COMBO_CLASS = new Uint8Array(NUM_COMBOS);

for (let i = 0; i < NUM_COMBOS; i++) {
  COMBO_C1[i] = COMBOS[i].c1;
  COMBO_C2[i] = COMBOS[i].c2;
  COMBO_CLASS[i] = COMBOS[i].classIndex;
}

/**
 * Preflop Chen-inspired normalized strength in [0, 1] for all 1,326 combos,
 * precomputed once for fast Bayesian updates and search heuristics.
 */
export const PREFLOP_STRENGTH = new Float32Array(NUM_COMBOS);

for (let i = 0; i < NUM_COMBOS; i++) {
  const info = COMBOS[i];
  const hi = info.highRank; // 0=2..12=A
  const lo = info.lowRank;
  const gap = hi - lo;
  let score = (hi + 1) * 1.45;
  if (info.pair) {
    score = Math.max(score * 1.9, 12 + hi * 1.65);
  } else {
    score += (lo + 1) * 0.55;
    if (info.suited) score += 2.6;
    if (gap === 1) score += 1.6;
    else if (gap === 2) score += 0.8;
    else if (gap >= 4) score -= Math.min(3.5, (gap - 3) * 0.85);
    // Ace-wheel suited bonus
    if (hi === 12 && lo <= 3 && info.suited) score += 1.2;
  }
  // Normalize roughly into [0.06, 0.98]
  PREFLOP_STRENGTH[i] = Math.max(0.06, Math.min(0.98, (score - 3) / 31));
}
