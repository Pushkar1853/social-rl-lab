import type { Card } from './types';

export const RANK_CHARS = [
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'T',
  'J',
  'Q',
  'K',
  'A',
] as const;

export const RANK_NAMES = [
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Jack',
  'Queen',
  'King',
  'Ace',
] as const;

export const SUIT_CHARS = ['c', 'd', 'h', 's'] as const;
export const SUIT_SYMBOLS = ['♣', '♦', '♥', '♠'] as const;
export const SUIT_NAMES = ['clubs', 'diamonds', 'hearts', 'spades'] as const;

export type SuitIndex = 0 | 1 | 2 | 3;

export function cardRank(card: Card): number {
  return card % 13;
}

export function cardSuit(card: Card): SuitIndex {
  return Math.floor(card / 13) as SuitIndex;
}

export function makeCard(rank: number, suit: SuitIndex): Card {
  return suit * 13 + rank;
}

export function isRedSuit(suit: SuitIndex): boolean {
  return suit === 1 || suit === 2;
}

export function formatCard(card: Card): string {
  return `${RANK_CHARS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`;
}

export function formatCardAscii(card: Card): string {
  return `${RANK_CHARS[cardRank(card)]}${SUIT_CHARS[cardSuit(card)]}`;
}

export function formatCardAria(card: Card): string {
  return `${RANK_NAMES[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}`;
}

export function parseCard(str: string): Card {
  const s = str.trim();
  if (s.length !== 2) throw new Error(`Invalid card string: ${str}`);
  const r = RANK_CHARS.indexOf(s[0].toUpperCase() as (typeof RANK_CHARS)[number]);
  const suitChar = s[1].toLowerCase();
  const suit = SUIT_CHARS.indexOf(suitChar as (typeof SUIT_CHARS)[number]);
  if (r < 0 || suit < 0) throw new Error(`Invalid card string: ${str}`);
  return makeCard(r, suit as SuitIndex);
}
