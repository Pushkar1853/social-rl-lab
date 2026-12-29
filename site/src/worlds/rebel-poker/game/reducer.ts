import { createShuffledDeck, type RandomSource } from './deck';
import { getPot, validateAction } from './legalActions';
import { settleByFold, settleByShowdown } from './settlement';
import {
  BIG_BLIND,
  SMALL_BLIND,
  STARTING_STACK,
  TOTAL_CHIPS,
  type Card,
  type GameState,
  type HandEvent,
  type Player,
  type PlayerAction,
  type Seat,
  type Street,
} from './types';

function nextStreetName(street: Street): 'flop' | 'turn' | 'river' | null {
  if (street === 'preflop') return 'flop';
  if (street === 'flop') return 'turn';
  if (street === 'turn') return 'river';
  return null;
}

function dealNextStreet(state: GameState): GameState {
  const next = nextStreetName(state.street);
  if (!next) {
    return settleByShowdown(state);
  }

  // Burn 1 card before every community-card street
  let cursor = state.cursor + 1;
  const count = next === 'flop' ? 3 : 1;
  const revealed: Card[] = [];
  for (let i = 0; i < count; i++) {
    revealed.push(state.deck[cursor++]);
  }

  const nextBoard = [...state.board, ...revealed];
  const bbSeat: Seat = state.button === 0 ? 1 : 0;

  const p0: Player = { ...state.players[0], streetCommitted: 0 };
  const p1: Player = { ...state.players[1], streetCommitted: 0 };

  const events: HandEvent[] = [
    ...state.history,
    { kind: 'street_reveal', street: next, cards: revealed },
  ];

  // If either player is all-in, no more betting is possible — continue runout
  const eitherAllIn = p0.allIn || p1.allIn || p0.stack === 0 || p1.stack === 0;
  if (eitherAllIn) {
    const intermediate: GameState = {
      ...state,
      revision: state.revision + 1,
      street: next,
      board: nextBoard,
      cursor,
      players: [p0, p1],
      currentBet: 0,
      lastFullRaise: BIG_BLIND,
      actor: null,
      pendingActors: [],
      raiseRights: [false, false],
      history: events,
    };
    return dealNextStreet(intermediate);
  }

  return {
    ...state,
    revision: state.revision + 1,
    street: next,
    board: nextBoard,
    cursor,
    players: [p0, p1],
    currentBet: 0,
    lastFullRaise: BIG_BLIND,
    actor: bbSeat,
    pendingActors: [bbSeat, state.button],
    raiseRights: [true, true],
    history: events,
  };
}

export function createNewHand(options?: {
  handId?: number;
  button?: Seat;
  stacks?: readonly [number, number];
  rng?: RandomSource;
}): GameState {
  const handId = options?.handId ?? 1;
  const button: Seat = options?.button ?? 0;
  const stacks = options?.stacks ?? [STARTING_STACK, STARTING_STACK];
  if (stacks[0] + stacks[1] !== TOTAL_CHIPS) {
    throw new Error(
      `Invalid starting stacks: ${stacks[0]} + ${stacks[1]} !== ${TOTAL_CHIPS}`
    );
  }
  if (stacks[0] <= 0 || stacks[1] <= 0) {
    throw new Error('Cannot deal a new hand when a player has 0 chips');
  }

  const deck = createShuffledDeck(options?.rng);
  const sbSeat: Seat = button;
  const bbSeat: Seat = button === 0 ? 1 : 0;

  const sbPost = Math.min(SMALL_BLIND, stacks[sbSeat]);
  const bbPost = Math.min(BIG_BLIND, stacks[bbSeat]);

  // Deal one card at a time starting with the big blind in heads-up play
  const bbHole: Card[] = [deck[0], deck[2]];
  const sbHole: Card[] = [deck[1], deck[3]];
  const cursor = 4;

  const makePlayer = (seat: Seat): Player => {
    const post = seat === sbSeat ? sbPost : bbPost;
    const rem = stacks[seat] - post;
    return {
      stack: rem,
      streetCommitted: post,
      handCommitted: post,
      hole: seat === bbSeat ? bbHole : sbHole,
      folded: false,
      allIn: rem === 0,
    };
  };

  const p0 = makePlayer(0);
  const p1 = makePlayer(1);
  const players: [Player, Player] = [p0, p1];
  const currentBet = Math.max(sbPost, bbPost);
  const blinds: [number, number] = [
    sbSeat === 0 ? sbPost : bbPost,
    sbSeat === 1 ? sbPost : bbPost,
  ];

  const history: HandEvent[] = [
    { kind: 'hand_start', handId, button, blinds },
    { kind: 'deal_hole', seat: bbSeat, count: 2 },
    { kind: 'deal_hole', seat: sbSeat, count: 2 },
  ];

  // Check if blind posting alone creates an all-in with no further betting possible
  const sbPlayer = players[sbSeat];
  const bbPlayer = players[bbSeat];

  // Case 1: SB is all-in and BB already committed >= SB -> no action possible, run out
  // Case 2: BB is all-in and SB committed >= BB -> no action possible, run out
  // Case 3: Both are all-in -> run out
  const noFurtherAction =
    (sbPlayer.allIn && bbPlayer.streetCommitted >= sbPlayer.streetCommitted) ||
    (bbPlayer.allIn && sbPlayer.streetCommitted >= bbPlayer.streetCommitted) ||
    (sbPlayer.allIn && bbPlayer.allIn);

  if (noFurtherAction) {
    const baseState: GameState = {
      handId,
      revision: 1,
      button,
      actor: null,
      street: 'preflop',
      players,
      board: [],
      deck,
      cursor,
      currentBet,
      lastFullRaise: BIG_BLIND,
      pendingActors: [],
      raiseRights: [false, false],
      history,
      result: null,
    };
    return dealNextStreet(baseState);
  }

  // If SB is all-in for more than BB (impossible with 50/100 blinds unless BB < 50), BB can fold or call
  if (sbPlayer.allIn) {
    return {
      handId,
      revision: 1,
      button,
      actor: bbSeat,
      street: 'preflop',
      players,
      board: [],
      deck,
      cursor,
      currentBet,
      lastFullRaise: BIG_BLIND,
      pendingActors: [bbSeat],
      raiseRights: [false, false],
      history,
      result: null,
    };
  }

  // If BB is all-in for <= 100 and SB has chips left, SB can fold or call (no raise since BB is all-in)
  if (bbPlayer.allIn) {
    return {
      handId,
      revision: 1,
      button,
      actor: sbSeat,
      street: 'preflop',
      players,
      board: [],
      deck,
      cursor,
      currentBet,
      lastFullRaise: BIG_BLIND,
      pendingActors: [sbSeat],
      raiseRights: [false, false],
      history,
      result: null,
    };
  }

  // Normal preflop: SB (button) acts first; BB retains option even if SB limps
  return {
    handId,
    revision: 1,
    button,
    actor: sbSeat,
    street: 'preflop',
    players,
    board: [],
    deck,
    cursor,
    currentBet,
    lastFullRaise: BIG_BLIND,
    pendingActors: [sbSeat, bbSeat],
    raiseRights: [true, true],
    history,
    result: null,
  };
}

export function applyAction(state: GameState, action: PlayerAction): GameState {
  const err = validateAction(state, action);
  if (err) {
    throw new Error(`Illegal poker action (${action.type}): ${err}`);
  }

  const actor = state.actor as Seat;
  const opp: Seat = actor === 0 ? 1 : 0;
  const player = state.players[actor];
  const opponent = state.players[opp];

  let nextPlayer: Player = player;
  let nextCurrentBet = state.currentBet;
  let nextLastFullRaise = state.lastFullRaise;
  let nextRaiseRights: [boolean, boolean] = [
    state.raiseRights[0],
    state.raiseRights[1],
  ];
  let nextPending: Seat[] = state.pendingActors.filter((s) => s !== actor);
  let incrementalAmount = 0;
  let eventRaiseTo: number | undefined;

  if (action.type === 'fold') {
    nextPlayer = { ...player, folded: true };
    const nextPlayers: [Player, Player] =
      actor === 0 ? [nextPlayer, opponent] : [opponent, nextPlayer];
    const potAfter = getPot({ ...state, players: nextPlayers });
    const foldedState: GameState = {
      ...state,
      players: nextPlayers,
      history: [
        ...state.history,
        {
          kind: 'action',
          seat: actor,
          street: state.street,
          action: 'fold',
          amount: 0,
          isAllIn: false,
          potAfter,
        },
      ],
    };
    return settleByFold(foldedState, actor);
  }

  if (action.type === 'check') {
    nextRaiseRights[actor] = false;
  } else if (action.type === 'call') {
    const toCall = Math.max(0, state.currentBet - player.streetCommitted);
    incrementalAmount = Math.min(toCall, player.stack);
    const remStack = player.stack - incrementalAmount;
    nextPlayer = {
      ...player,
      stack: remStack,
      streetCommitted: player.streetCommitted + incrementalAmount,
      handCommitted: player.handCommitted + incrementalAmount,
      allIn: remStack === 0,
    };
    nextRaiseRights[actor] = false;
  } else if (action.type === 'bet' || action.type === 'raise') {
    const target = action.raiseTo!;
    incrementalAmount = target - player.streetCommitted;
    const remStack = player.stack - incrementalAmount;
    nextPlayer = {
      ...player,
      stack: remStack,
      streetCommitted: target,
      handCommitted: player.handCommitted + incrementalAmount,
      allIn: remStack === 0,
    };
    eventRaiseTo = target;

    const prevBet = state.currentBet;
    const raiseIncrement = target - prevBet;
    const isFullRaise =
      prevBet === 0
        ? target >= BIG_BLIND
        : raiseIncrement >= state.lastFullRaise;

    nextCurrentBet = target;
    nextRaiseRights[actor] = false;

    if (isFullRaise) {
      nextLastFullRaise =
        prevBet === 0 ? Math.max(BIG_BLIND, target) : raiseIncrement;
      // Full bet/raise reopens opponent's raise rights
      nextRaiseRights[opp] = true;
    }
    // Short all-in does NOT reopen already-closed raise rights for opponent

    nextPending = opponent.allIn || opponent.stack === 0 ? [] : [opp];
  }

  const nextPlayers: [Player, Player] =
    actor === 0 ? [nextPlayer, opponent] : [opponent, nextPlayer];
  const potAfter = nextPlayers[0].handCommitted + nextPlayers[1].handCommitted;

  const actionEvent: HandEvent = {
    kind: 'action',
    seat: actor,
    street: state.street,
    action: action.type,
    amount: incrementalAmount,
    raiseTo: eventRaiseTo,
    isAllIn: nextPlayer.allIn,
    potAfter,
  };

  const updatedState: GameState = {
    ...state,
    revision: state.revision + 1,
    players: nextPlayers,
    currentBet: nextCurrentBet,
    lastFullRaise: nextLastFullRaise,
    raiseRights: nextRaiseRights,
    pendingActors: nextPending,
    actor: nextPending.length > 0 ? nextPending[0] : null,
    history: [...state.history, actionEvent],
  };

  // If no pending actors remain on this street, advance street or settle
  if (nextPending.length === 0) {
    if (state.street === 'river') {
      return settleByShowdown(updatedState);
    }
    return dealNextStreet(updatedState);
  }

  return updatedState;
}
