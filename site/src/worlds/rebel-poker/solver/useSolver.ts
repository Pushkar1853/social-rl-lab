import { useEffect, useMemo, useRef, useState } from 'react';
import { isAiTurn, selectPot } from '../game/selectors';
import type { CompletedHandRecord, RecordedDecision } from '../game/session';
import type { GameState, PlayerAction } from '../game/types';
import {
  aggregateRangeTo169,
  computeBeliefStateFromHistory,
  extract169PosteriorVector,
} from './beliefs';
import { buildSolverRequest, extractPublicHistory } from './publicState';
import { solveDecision } from './search';
import type {
  BeliefShiftSnapshot,
  RangeMatrixCell,
  SolverResponse,
} from './types';

interface UseSolverArgs {
  readonly state: GameState;
  readonly applyAiDecision: (
    handId: number,
    expectedRevision: number,
    action: PlayerAction,
    decisionRecord?: RecordedDecision
  ) => boolean;
  readonly recordStreetRanges: (
    entry: CompletedHandRecord['streetRanges'][number]
  ) => void;
}

export interface UseSolverResult {
  readonly isThinking: boolean;
  readonly lastDecision: SolverResponse | null;
  readonly visitorMatrix169: readonly RangeMatrixCell[];
  readonly aiPublicMatrix169: readonly RangeMatrixCell[];
  readonly rangeEntropy: number;
  readonly beliefShift: BeliefShiftSnapshot | null;
}

interface WorkerMessage {
  readonly ok: boolean;
  readonly response?: SolverResponse;
  readonly handId?: number;
  readonly revision?: number;
  readonly error?: string;
}

export function useSolver({
  state,
  applyAiDecision,
  recordStreetRanges,
}: UseSolverArgs): UseSolverResult {
  const [isThinking, setIsThinking] = useState(false);
  const [lastDecision, setLastDecision] = useState<SolverResponse | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const activeKeyRef = useRef<string>('');
  const pendingTimerRef = useRef<number | null>(null);
  const prevVisitor169Ref = useRef<readonly number[]>([]);

  // Live public belief state (never leaks AI private hole cards before showdown)
  const publicBeliefView = useMemo(() => {
    const publicHistory = extractPublicHistory(state);
    const { beliefs, beliefShift } = computeBeliefStateFromHistory(
      publicHistory,
      state.board,
      null,
      state.button,
      state.street
    );
    const visitorMatrix169 = aggregateRangeTo169(
      beliefs.publicRanges[0],
      state.board
    );
    const aiPublicMatrix169 = aggregateRangeTo169(
      beliefs.publicRanges[1],
      state.board
    );
    return {
      visitorMatrix169,
      aiPublicMatrix169,
      visitorProbs: extract169PosteriorVector(visitorMatrix169),
      aiProbs: extract169PosteriorVector(aiPublicMatrix169),
      rangeEntropy: beliefs.rangeEntropy,
      beliefShift,
    };
  }, [state]);

  // Record per-street public ranges for Beat 02 replay
  useEffect(() => {
    if (
      state.street === 'preflop' ||
      state.street === 'flop' ||
      state.street === 'turn' ||
      state.street === 'river'
    ) {
      recordStreetRanges({
        street: state.street,
        board: [...state.board],
        visitorPublic169: publicBeliefView.visitorProbs,
        aiPublic169: publicBeliefView.aiProbs,
      });
    }
  }, [
    state.handId,
    state.street,
    state.board,
    publicBeliefView.visitorProbs,
    publicBeliefView.aiProbs,
    recordStreetRanges,
  ]);

  // Clear last decision when a brand-new hand starts
  useEffect(() => {
    setLastDecision(null);
    prevVisitor169Ref.current = publicBeliefView.visitorProbs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.handId]);

  // Instantiate Web Worker once
  useEffect(() => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./solver.worker.ts', import.meta.url), {
        type: 'module',
      });
      workerRef.current = worker;
    } catch {
      workerRef.current = null;
    }

    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
      worker?.terminate();
      workerRef.current = null;
    };
  }, []);

  // Trigger solver whenever it is AI's turn
  useEffect(() => {
    if (!isAiTurn(state)) {
      setIsThinking(false);
      return;
    }

    const requestKey = `${state.handId}:${state.revision}`;
    if (activeKeyRef.current === requestKey) return;
    activeKeyRef.current = requestKey;
    setIsThinking(true);

    const req = buildSolverRequest(state);
    const visitorBefore =
      prevVisitor169Ref.current.length === 169
        ? prevVisitor169Ref.current
        : publicBeliefView.visitorProbs;
    const potSnapshot = selectPot(state);

    const commitResponse = (res: SolverResponse) => {
      if (activeKeyRef.current !== `${res.handId}:${res.revision}`) {
        return; // Stale response rejected
      }
      // Small natural cadence delay (240ms) so animations & turn feel legible
      pendingTimerRef.current = window.setTimeout(() => {
        pendingTimerRef.current = null;
        if (activeKeyRef.current !== `${res.handId}:${res.revision}`) return;

        const record: RecordedDecision = {
          id: `${res.handId}-${res.revision}`,
          handId: res.handId,
          street: res.street,
          board: res.board,
          pot: potSnapshot,
          actor: 1,
          actionLabel: res.chosenLabel,
          chosenAction: res.chosenLabel,
          diagnostics: res.diagnostics,
          visitorRangeBefore: visitorBefore,
          visitorRangeAfter: res.visitorPublic169Probs,
          aiRangePublic: res.aiPublic169Probs,
          beliefShift: res.beliefShift,
          traversals: res.traversals,
          searchDepth: res.searchDepth,
          computeMs: res.computeMs,
        };

        prevVisitor169Ref.current = res.visitorPublic169Probs;
        setLastDecision(res);
        setIsThinking(false);
        applyAiDecision(res.handId, res.revision, res.chosenAction, record);
      }, 240);
    };

    const worker = workerRef.current;
    if (worker) {
      const onMsg = (ev: MessageEvent<WorkerMessage>) => {
        const msg = ev.data;
        if (msg.ok && msg.response) {
          commitResponse(msg.response);
        } else {
          // Fallback to synchronous solve if worker reported error
          const fallback = solveDecision(req);
          commitResponse(fallback);
        }
      };
      worker.onmessage = onMsg;
      worker.postMessage(req);
    } else {
      const res = solveDecision(req);
      commitResponse(res);
    }

    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
    };
  }, [state, applyAiDecision, publicBeliefView.visitorProbs]);

  return {
    isThinking,
    lastDecision,
    visitorMatrix169: publicBeliefView.visitorMatrix169,
    aiPublicMatrix169: publicBeliefView.aiPublicMatrix169,
    rangeEntropy: publicBeliefView.rangeEntropy,
    beliefShift: lastDecision?.beliefShift ?? publicBeliefView.beliefShift,
  };
}
