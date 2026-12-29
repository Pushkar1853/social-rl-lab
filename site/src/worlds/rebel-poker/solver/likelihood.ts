import { cardRank, cardSuit } from '../game/cards';
import { evaluateHand } from '../game/evaluator';
import type { ActionType, Card, Street } from '../game/types';
import { COMBO_C1, COMBO_C2, PREFLOP_STRENGTH } from './combinations';

const EXPLORATION_FLOOR = 0.04;

/**
 * Heuristic hand strength in [0, 1] for a combo given current board.
 * Combines made-hand category with flush/straight draw potential on flop/turn.
 */
export function estimateComboStrength(
  comboIdx: number,
  board: readonly Card[]
): number {
  if (board.length === 0) {
    return PREFLOP_STRENGTH[comboIdx];
  }

  const c1 = COMBO_C1[comboIdx];
  const c2 = COMBO_C2[comboIdx];
  const cards = [c1, c2, ...board];
  const evald = evaluateHand(cards);

  // Base strength by hand category
  const catBase = [0.16, 0.42, 0.68, 0.78, 0.84, 0.88, 0.94, 0.98, 0.995];
  const topRank = (evald.score >> 16) & 0xf;
  let strength = catBase[evald.category] + (topRank / 12) * 0.14;

  // Adjust pair strength relative to board top card
  if (evald.category === 1) {
    let boardMax = 0;
    for (let i = 0; i < board.length; i++) {
      const br = cardRank(board[i]);
      if (br > boardMax) boardMax = br;
    }
    if (topRank >= boardMax) strength += 0.08;
    else strength -= 0.06;
  }

  // Draw potential on flop or turn (3 or 4 board cards)
  if (board.length < 5 && evald.category < 4) {
    const suitCounts = [0, 0, 0, 0];
    let rankMask = 0;
    for (let i = 0; i < cards.length; i++) {
      suitCounts[cardSuit(cards[i])]++;
      rankMask |= 1 << cardRank(cards[i]);
    }
    // Flush draw (4 to a flush)
    if (
      suitCounts[0] === 4 ||
      suitCounts[1] === 4 ||
      suitCounts[2] === 4 ||
      suitCounts[3] === 4
    ) {
      strength += board.length === 3 ? 0.16 : 0.1;
    }
    // Open-ended or gutshot straight draw
    let maxWindow = 0;
    for (let low = 0; low <= 8; low++) {
      const windowMask = 0x1f << low;
      let bits = rankMask & windowMask;
      let count = 0;
      while (bits) {
        count += bits & 1;
        bits >>= 1;
      }
      if (count > maxWindow) maxWindow = count;
    }
    if (maxWindow === 4) {
      strength += board.length === 3 ? 0.11 : 0.06;
    }
  }

  return Math.max(0.05, Math.min(0.99, strength));
}

/**
 * Heuristic action likelihood P(a | h, s) using normalized softmax over
 * passive/aggressive/fold logits with an exploration floor.
 * Explicitly labeled as heuristic in the UI and methodology.
 */
export function heuristicActionLikelihood(
  strength: number,
  action: ActionType,
  street: Street,
  betToPotRatio: number,
  isInPosition: boolean
): number {
  const posBonus = isInPosition ? 0.04 : -0.02;
  const s = Math.max(0.02, Math.min(0.98, strength + posBonus));
  const pressure = Math.min(2.5, Math.max(0, betToPotRatio));
  const streetFactor = street === 'river' ? 1.25 : street === 'turn' ? 1.1 : 1.0;

  if (action === 'check' || action === 'bet') {
    // Facing no bet: check vs bet (polarized slightly for bluffs + value)
    const valueDesire = (s - 0.48) * 3.8 * streetFactor;
    const bluffDesire = s < 0.28 ? (0.28 - s) * 1.4 : 0;
    const sizePenalty = pressure * 0.45;
    const betLogit = valueDesire + bluffDesire - sizePenalty;
    const checkLogit = 0.25 - Math.abs(s - 0.42) * 0.6;
    const expBet = Math.exp(Math.max(-6, Math.min(6, betLogit)));
    const expChk = Math.exp(Math.max(-6, Math.min(6, checkLogit)));
    const pBet = expBet / (expBet + expChk);
    const p = action === 'bet' ? pBet : 1 - pBet;
    return EXPLORATION_FLOOR + (1 - 2 * EXPLORATION_FLOOR) * p;
  }

  // Facing a bet: fold vs call vs raise
  const potOddsThreshold = pressure / (1 + 2 * pressure); // e.g., pot bet -> 0.33
  const foldLogit = (potOddsThreshold + 0.14 - s) * 5.0 * streetFactor;
  const callLogit =
    (1 - Math.abs(s - (potOddsThreshold + 0.28)) * 2.6) * 1.6;
  const raiseValue = (s - 0.62 - pressure * 0.08) * 4.5 * streetFactor;
  const raiseBluff = s < 0.24 ? (0.24 - s) * 1.2 : 0;
  const raiseLogit = raiseValue + raiseBluff - 0.35;

  const maxL = Math.max(foldLogit, callLogit, raiseLogit);
  const eF = Math.exp(Math.max(-8, foldLogit - maxL));
  const eC = Math.exp(Math.max(-8, callLogit - maxL));
  const eR = Math.exp(Math.max(-8, raiseLogit - maxL));
  const sum = eF + eC + eR;

  let p = 1 / 3;
  if (action === 'fold') p = eF / sum;
  else if (action === 'call') p = eC / sum;
  else if (action === 'raise') p = eR / sum;

  return EXPLORATION_FLOOR + (1 - 3 * EXPLORATION_FLOOR) * p;
}
