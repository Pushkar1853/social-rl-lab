export type Seat = 0 | 1; // 0 = Visitor (Human), 1 = AI Opponent
export type Card = number; // 0..51; rank = card % 13 (0=2..12=A), suit = Math.floor(card / 13) (0=c,1=d,2=h,3=s)

export type Street =
  | 'preflop'
  | 'flop'
  | 'turn'
  | 'river'
  | 'showdown'
  | 'complete';

export type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise';

export interface PlayerAction {
  readonly type: ActionType;
  /** Total amount committed on the current street (used for 'bet' and 'raise'). */
  readonly raiseTo?: number;
}

export interface LegalActions {
  readonly canFold: boolean;
  readonly canCheck: boolean;
  readonly canCall: boolean;
  readonly callAmount: number;
  readonly canBet: boolean;
  readonly canRaise: boolean;
  readonly minRaiseTo: number;
  readonly maxRaiseTo: number;
  readonly presets: readonly SizingPreset[];
}

export interface SizingPreset {
  readonly label: string;
  readonly key: 'third' | 'half' | 'pot' | 'allin';
  readonly raiseTo: number;
  readonly isAllIn: boolean;
}

export interface Player {
  readonly stack: number;
  readonly streetCommitted: number;
  readonly handCommitted: number;
  readonly hole: readonly Card[];
  readonly folded: boolean;
  readonly allIn: boolean;
}

export type HandCategory =
  | 0 // High Card
  | 1 // One Pair
  | 2 // Two Pair
  | 3 // Three of a Kind
  | 4 // Straight
  | 5 // Flush
  | 6 // Full House
  | 7 // Four of a Kind
  | 8; // Straight Flush (Royal Flush when high card = Ace)

export interface EvaluatedHand {
  readonly category: HandCategory;
  readonly label: string;
  readonly score: number;
  readonly bestFive: readonly Card[];
}

export type HandEvent =
  | {
      readonly kind: 'hand_start';
      readonly handId: number;
      readonly button: Seat;
      readonly blinds: readonly [number, number];
    }
  | {
      readonly kind: 'deal_hole';
      readonly seat: Seat;
      readonly count: number;
    }
  | {
      readonly kind: 'action';
      readonly seat: Seat;
      readonly street: Street;
      readonly action: ActionType;
      readonly amount: number; // incremental chips added on this action
      readonly raiseTo?: number; // total street commitment if bet/raise
      readonly isAllIn: boolean;
      readonly potAfter: number;
    }
  | {
      readonly kind: 'street_reveal';
      readonly street: 'flop' | 'turn' | 'river';
      readonly cards: readonly Card[];
    }
  | {
      readonly kind: 'showdown';
      readonly hands: readonly [EvaluatedHand, EvaluatedHand];
    }
  | {
      readonly kind: 'settlement';
      readonly result: HandResult;
    };

export interface HandResult {
  readonly reason: 'fold' | 'showdown';
  readonly winners: readonly Seat[];
  readonly potAwarded: number;
  readonly refunded: readonly [number, number];
  readonly payouts: readonly [number, number];
  readonly netDelta: readonly [number, number];
  readonly showdownHands?: readonly [EvaluatedHand, EvaluatedHand];
  readonly winningCards?: readonly Card[];
  readonly summary: string;
}

export interface GameState {
  readonly handId: number;
  readonly revision: number;
  readonly button: Seat;
  readonly actor: Seat | null;
  readonly street: Street;
  readonly players: readonly [Player, Player];
  readonly board: readonly Card[];
  readonly deck: readonly Card[];
  readonly cursor: number;
  readonly currentBet: number;
  readonly lastFullRaise: number;
  readonly pendingActors: readonly Seat[];
  readonly raiseRights: readonly [boolean, boolean];
  readonly history: readonly HandEvent[];
  readonly result: HandResult | null;
}

export const STARTING_STACK = 10_000;
export const SMALL_BLIND = 50;
export const BIG_BLIND = 100;
export const TOTAL_CHIPS = STARTING_STACK * 2;
export const VISITOR_SEAT: Seat = 0;
export const AI_SEAT: Seat = 1;
