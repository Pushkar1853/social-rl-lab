import type { Card } from './types';

export type RandomSource = () => number;

/**
 * Deterministic mulberry32 PRNG for reproducible unit tests and simulations.
 */
export function createSeededRng(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Unbiased random integer in [0, maxExclusive).
 */
function randomInt(maxExclusive: number, rng?: RandomSource): number {
  if (rng) {
    return Math.floor(rng() * maxExclusive);
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);
    let val = 0;
    do {
      crypto.getRandomValues(buf);
      val = buf[0];
    } while (val >= limit);
    return val % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Fisher-Yates shuffle returning a fresh 52-card deck.
 */
export function createShuffledDeck(rng?: RandomSource): readonly Card[] {
  const deck = new Array<Card>(52);
  for (let i = 0; i < 52; i++) deck[i] = i;
  for (let i = 51; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}
