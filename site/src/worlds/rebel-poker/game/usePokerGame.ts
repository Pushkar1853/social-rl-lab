import { useCallback, useRef, useState } from 'react';
import { applyAction, createNewHand } from './reducer';
import { isHandOver } from './selectors';
import {
  createInitialSession,
  recordCompletedHand,
  type CompletedHandRecord,
  type RecordedDecision,
  type SessionStats,
} from './session';
import {
  STARTING_STACK,
  type GameState,
  type PlayerAction,
  type Seat,
} from './types';

export interface UsePokerGameResult {
  readonly state: GameState;
  readonly session: SessionStats;
  readonly currentHandDecisions: readonly RecordedDecision[];
  readonly submitVisitorAction: (action: PlayerAction) => boolean;
  readonly applyAiDecision: (
    handId: number,
    expectedRevision: number,
    action: PlayerAction,
    decisionRecord?: RecordedDecision
  ) => boolean;
  readonly recordStreetRanges: (
    entry: CompletedHandRecord['streetRanges'][number]
  ) => void;
  readonly dealNextHand: () => void;
  readonly resetStacks: () => void;
  readonly canDealNextHand: boolean;
  readonly needsStackReset: boolean;
}

export function usePokerGame(): UsePokerGameResult {
  const [state, setState] = useState<GameState>(() =>
    createNewHand({ handId: 1, button: 0, stacks: [STARTING_STACK, STARTING_STACK] })
  );
  const [session, setSession] = useState<SessionStats>(createInitialSession);
  const [currentHandDecisions, setCurrentHandDecisions] = useState<
    RecordedDecision[]
  >([]);

  const decisionsRef = useRef<RecordedDecision[]>([]);
  const streetRangesRef = useRef<
    Array<CompletedHandRecord['streetRanges'][number]>
  >([]);
  const settledHandIdRef = useRef<number>(0);

  const finalizeIfComplete = useCallback((next: GameState) => {
    if (isHandOver(next) && next.result && settledHandIdRef.current !== next.handId) {
      settledHandIdRef.current = next.handId;
      const recorded = [...decisionsRef.current];
      const ranges = [...streetRangesRef.current];
      setSession((prev) => recordCompletedHand(prev, next, recorded, ranges));
    }
  }, []);

  const recordStreetRanges = useCallback(
    (entry: CompletedHandRecord['streetRanges'][number]) => {
      const idx = streetRangesRef.current.findIndex(
        (r) => r.street === entry.street
      );
      if (idx >= 0) {
        streetRangesRef.current[idx] = entry;
      } else {
        streetRangesRef.current.push(entry);
      }
    },
    []
  );

  const submitVisitorAction = useCallback(
    (action: PlayerAction): boolean => {
      let applied = false;
      setState((prev) => {
        if (prev.actor !== 0 || isHandOver(prev)) return prev;
        try {
          const next = applyAction(prev, action);
          applied = true;
          finalizeIfComplete(next);
          return next;
        } catch {
          return prev;
        }
      });
      return applied;
    },
    [finalizeIfComplete]
  );

  const applyAiDecision = useCallback(
    (
      handId: number,
      expectedRevision: number,
      action: PlayerAction,
      decisionRecord?: RecordedDecision
    ): boolean => {
      let applied = false;
      setState((prev) => {
        if (
          prev.handId !== handId ||
          prev.revision !== expectedRevision ||
          prev.actor !== 1 ||
          isHandOver(prev)
        ) {
          return prev;
        }
        try {
          const next = applyAction(prev, action);
          applied = true;
          if (decisionRecord) {
            decisionsRef.current = [...decisionsRef.current, decisionRecord];
            setCurrentHandDecisions(decisionsRef.current);
          }
          finalizeIfComplete(next);
          return next;
        } catch {
          return prev;
        }
      });
      return applied;
    },
    [finalizeIfComplete]
  );

  const dealNextHand = useCallback(() => {
    decisionsRef.current = [];
    streetRangesRef.current = [];
    setCurrentHandDecisions([]);
    setState((prev) => {
      const s0 = prev.players[0].stack;
      const s1 = prev.players[1].stack;
      if (s0 <= 0 || s1 <= 0) return prev;
      const nextButton: Seat = prev.button === 0 ? 1 : 0;
      return createNewHand({
        handId: prev.handId + 1,
        button: nextButton,
        stacks: [s0, s1],
      });
    });
  }, []);

  const resetStacks = useCallback(() => {
    decisionsRef.current = [];
    streetRangesRef.current = [];
    settledHandIdRef.current = 0;
    setCurrentHandDecisions([]);
    setSession(createInitialSession());
    setState(
      createNewHand({
        handId: 1,
        button: 0,
        stacks: [STARTING_STACK, STARTING_STACK],
      })
    );
  }, []);

  const over = isHandOver(state);
  const needsStackReset =
    over && (state.players[0].stack <= 0 || state.players[1].stack <= 0);
  const canDealNextHand = over && !needsStackReset;

  return {
    state,
    session,
    currentHandDecisions,
    submitVisitorAction,
    applyAiDecision,
    recordStreetRanges,
    dealNextHand,
    resetStacks,
    canDealNextHand,
    needsStackReset,
  };
}
