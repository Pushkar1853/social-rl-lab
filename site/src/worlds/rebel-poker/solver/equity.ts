import { evaluateSevenScoreFast } from '../game/evaluator';
import type { Card } from '../game/types';

/**
 * Sample compatible future community cards (up to 5 total) and compare
 * AI hole cards against a sampled visitor hole-card pair.
 * Returns 1.0 for AI win, 0.5 for tie, 0.0 for AI loss.
 */
export function sampleShowdownOutcome(
  aiHole: readonly [Card, Card],
  oppHole: readonly [Card, Card],
  board: readonly Card[],
  rng: () => number
): number {
  const used = new Uint8Array(52);
  used[aiHole[0]] = 1;
  used[aiHole[1]] = 1;
  used[oppHole[0]] = 1;
  used[oppHole[1]] = 1;
  for (let i = 0; i < board.length; i++) {
    used[board[i]] = 1;
  }

  const needed = 5 - board.length;
  let b0 = board[0] ?? 0;
  let b1 = board[1] ?? 0;
  let b2 = board[2] ?? 0;
  let b3 = board[3] ?? 0;
  let b4 = board[4] ?? 0;

  if (needed > 0) {
    // Draw `needed` distinct unused cards via rejection sampling (fast since >= 43 cards remain)
    const drawn = new Uint8Array(needed);
    for (let k = 0; k < needed; k++) {
      let card = 0;
      do {
        card = Math.floor(rng() * 52);
      } while (used[card]);
      used[card] = 1;
      drawn[k] = card;
    }
    const full = [...board, ...drawn];
    b0 = full[0];
    b1 = full[1];
    b2 = full[2];
    b3 = full[3];
    b4 = full[4];
  }

  const aiScore = evaluateSevenScoreFast(
    aiHole[0],
    aiHole[1],
    b0,
    b1,
    b2,
    b3,
    b4
  );
  const oppScore = evaluateSevenScoreFast(
    oppHole[0],
    oppHole[1],
    b0,
    b1,
    b2,
    b3,
    b4
  );

  if (aiScore > oppScore) return 1.0;
  if (aiScore < oppScore) return 0.0;
  return 0.5;
}
