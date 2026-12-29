import { BIG_BLIND } from '../game/types';
import {
  aggregateRangeTo169,
  computeBeliefStateFromHistory,
  extract169PosteriorVector,
} from './beliefs';
import { COMBO_C1, COMBO_C2, NUM_COMBOS } from './combinations';
import { sampleShowdownOutcome } from './equity';
import { estimateComboStrength } from './likelihood';
import { normalizeAverageStrategy, regretMatch } from './regretMatching';
import type {
  AbstractAction,
  ActionDiagnostic,
  SolverRequest,
  SolverResponse,
} from './types';

function buildCdf(range: Float64Array): Float64Array {
  const cdf = new Float64Array(NUM_COMBOS);
  let acc = 0;
  for (let i = 0; i < NUM_COMBOS; i++) {
    acc += range[i];
    cdf[i] = acc;
  }
  if (acc > 0) {
    const inv = 1 / acc;
    for (let i = 0; i < NUM_COMBOS; i++) cdf[i] *= inv;
  }
  return cdf;
}

function sampleFromCdf(cdf: Float64Array, u: number): number {
  let lo = 0;
  let hi = NUM_COMBOS - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (cdf[mid] < u) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

interface OppInfoSet {
  regrets: Float64Array; // [fold, call, raise] or [check, bet]
  strategySum: Float64Array;
}

/**
 * Depth-limited 2-ply counterfactual regret minimization over sampled
 * visitor holdings and future community-card runouts.
 *
 * Opponent information sets are keyed ONLY by (public action index, opponent strength bucket)
 * and never observe the AI's private hole cards.
 */
export function solveDecision(
  req: SolverRequest,
  options?: {
    maxTraversals?: number;
    timeBudgetMs?: number;
    rng?: () => number;
  }
): SolverResponse {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rng = options?.rng ?? Math.random;
  const maxTraversals = options?.maxTraversals ?? 220;
  const minTraversals = Math.min(150, maxTraversals);
  const timeBudgetMs = options?.timeBudgetMs ?? 45;

  const { beliefs, beliefShift } = computeBeliefStateFromHistory(
    req.publicHistory,
    req.board,
    req.aiHole,
    req.button,
    req.street
  );

  const actions = req.legalActions;
  const numActions = actions.length;
  const pot = req.committed[0] + req.committed[1];

  if (numActions === 0) {
    throw new Error('Solver received zero legal actions');
  }

  const aiStack = req.stacks[1];
  const oppStack = req.stacks[0];
  const aiStreetCommitted = req.streetCommitted[1];
  const oppStreetCommitted = req.streetCommitted[0];
  const toCall = Math.max(0, req.currentBet - aiStreetCommitted);

  const rootRegrets = new Float64Array(numActions);
  const rootStrategySum = new Float64Array(numActions);
  const rootEvAcc = new Float64Array(numActions);
  const rootStrategy = new Float64Array(numActions);

  // Opponent response information sets keyed by `${actionIdx}:${strengthBucket}`
  // Opponent never sees aiHole.
  const oppNodes = new Map<string, OppInfoSet>();
  const getOppNode = (key: string, branchCount: number): OppInfoSet => {
    let node = oppNodes.get(key);
    if (!node) {
      node = {
        regrets: new Float64Array(branchCount),
        strategySum: new Float64Array(branchCount),
      };
      oppNodes.set(key, node);
    }
    return node;
  };

  const cdf = buildCdf(beliefs.aiConditionedVisitorRange);
  let traversals = 0;

  for (let iter = 0; iter < maxTraversals; iter++) {
    if (iter >= minTraversals) {
      const elapsed =
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) -
        t0;
      if (elapsed >= timeBudgetMs) break;
    }

    const oppComboIdx = sampleFromCdf(cdf, rng());
    const oppHole: readonly [number, number] = [
      COMBO_C1[oppComboIdx],
      COMBO_C2[oppComboIdx],
    ];
    const oppStrength = estimateComboStrength(oppComboIdx, req.board);
    // 6-bucket opponent private strength abstraction for opponent info sets
    const oppBucket = Math.min(5, Math.floor(oppStrength * 6));

    // Sample one compatible board runout for showdown evaluation
    const aiWin = sampleShowdownOutcome(req.aiHole, oppHole, req.board, rng);

    regretMatch(rootRegrets, rootStrategy);
    const actionValues = new Float64Array(numActions);

    for (let a = 0; a < numActions; a++) {
      const act: AbstractAction = actions[a];
      const kind = act.action.type;

      if (kind === 'fold') {
        // Folding has 0 incremental EV (previously committed chips are sunk)
        actionValues[a] = 0;
      } else if (kind === 'call') {
        const cost = Math.min(toCall, aiStack);
        const totalPot = pot + cost;
        // Incremental EV relative to current decision: win share of pot minus new chips risked
        actionValues[a] = aiWin * totalPot - cost;
      } else if (kind === 'check') {
        // Opponent may respond with [check, bet 1/2 pot] if opponent has chips and street can continue
        const oppCanBet = oppStack > 0 && aiStack > 0;
        if (!oppCanBet) {
          actionValues[a] = aiWin * pot;
        } else {
          const oppBetSize = Math.min(
            oppStack,
            aiStack,
            Math.max(BIG_BLIND, Math.round(pot * 0.5))
          );
          const oppNode = getOppNode(`${a}:${oppBucket}`, 2);
          const oppStrat = regretMatch(oppNode.regrets);

          // Branch 0: opponent checks back -> showdown/continuation
          const aiValCheck = aiWin * pot;
          const oppValCheck = (1 - aiWin) * pot;

          // Branch 1: opponent bets oppBetSize -> AI calls if equity > pot odds else folds
          const potOdds = oppBetSize / (pot + 2 * oppBetSize);
          const aiCalls = aiWin >= potOdds;
          const aiValOppBet = aiCalls
            ? aiWin * (pot + 2 * oppBetSize) - oppBetSize
            : 0;
          const oppValOppBet = aiCalls
            ? (1 - aiWin) * (pot + 2 * oppBetSize) - oppBetSize
            : pot;

          const oppEv =
            oppStrat[0] * oppValCheck + oppStrat[1] * oppValOppBet;
          // Update opponent counterfactual regrets weighted by AI reach probability
          const reachAi = Math.max(0.05, rootStrategy[a]);
          oppNode.regrets[0] += reachAi * (oppValCheck - oppEv);
          oppNode.regrets[1] += reachAi * (oppValOppBet - oppEv);
          oppNode.strategySum[0] += oppStrat[0];
          oppNode.strategySum[1] += oppStrat[1];

          actionValues[a] =
            oppStrat[0] * aiValCheck + oppStrat[1] * aiValOppBet;
        }
      } else if (kind === 'bet' || kind === 'raise') {
        const target = act.action.raiseTo ?? req.currentBet + BIG_BLIND;
        const aiCost = Math.min(aiStack, Math.max(0, target - aiStreetCommitted));
        const oppToCall = Math.min(
          oppStack,
          Math.max(0, target - oppStreetCommitted)
        );
        const oppCanRaise =
          oppStack > oppToCall + BIG_BLIND && aiStack > aiCost;

        const branchCount = oppCanRaise ? 3 : 2;
        const oppNode = getOppNode(`${a}:${oppBucket}`, branchCount);
        const oppStrat = regretMatch(oppNode.regrets);

        // Branch 0: Opponent folds -> AI wins existing pot (incremental EV = pot)
        const aiValFold = pot;
        const oppValFold = 0;

        // Branch 1: Opponent calls -> contested pot
        const potIfCall = pot + aiCost + oppToCall;
        const aiValCall = aiWin * potIfCall - aiCost;
        const oppValCall = (1 - aiWin) * potIfCall - oppToCall;

        let aiValRaise = aiValCall;
        let oppValRaise = oppValCall;

        if (oppCanRaise) {
          // Branch 2: Opponent re-raises ~0.75 pot (capped by effective stack)
          const extraRaise = Math.min(
            oppStack - oppToCall,
            aiStack - aiCost,
            Math.max(BIG_BLIND, Math.round(potIfCall * 0.65))
          );
          const oppTotalCost = oppToCall + extraRaise;
          const aiCallExtra = extraRaise;
          const potIfReraiseCall = pot + aiCost + aiCallExtra + oppTotalCost;
          const aiPotOdds = aiCallExtra / potIfReraiseCall;
          const aiContinues = aiWin >= aiPotOdds;
          aiValRaise = aiContinues
            ? aiWin * potIfReraiseCall - (aiCost + aiCallExtra)
            : -aiCost;
          oppValRaise = aiContinues
            ? (1 - aiWin) * potIfReraiseCall - oppTotalCost
            : pot + aiCost;
        }

        const oppEv =
          oppStrat[0] * oppValFold +
          oppStrat[1] * oppValCall +
          (oppCanRaise ? oppStrat[2] * oppValRaise : 0);

        const reachAi = Math.max(0.05, rootStrategy[a]);
        oppNode.regrets[0] += reachAi * (oppValFold - oppEv);
        oppNode.regrets[1] += reachAi * (oppValCall - oppEv);
        if (oppCanRaise) {
          oppNode.regrets[2] += reachAi * (oppValRaise - oppEv);
        }
        for (let b = 0; b < branchCount; b++) {
          oppNode.strategySum[b] += oppStrat[b];
        }

        actionValues[a] =
          oppStrat[0] * aiValFold +
          oppStrat[1] * aiValCall +
          (oppCanRaise ? oppStrat[2] * aiValRaise : 0);
      }

      rootEvAcc[a] += actionValues[a];
    }

    let nodeValue = 0;
    for (let a = 0; a < numActions; a++) {
      nodeValue += rootStrategy[a] * actionValues[a];
    }

    // CFR+ style positive regret floor + linear strategy averaging for crisp convergence
    const weight = iter + 1;
    for (let a = 0; a < numActions; a++) {
      const nextRegret = rootRegrets[a] + (actionValues[a] - nodeValue);
      rootRegrets[a] = nextRegret > 0 ? nextRegret : 0;
      rootStrategySum[a] += weight * rootStrategy[a];
    }

    traversals++;
  }

  const avgStrategy = normalizeAverageStrategy(rootStrategySum);

  // Sample one action from the mixed strategy
  const u = rng();
  let chosenIdx = numActions - 1;
  let cum = 0;
  for (let a = 0; a < numActions; a++) {
    cum += avgStrategy[a];
    if (u <= cum) {
      chosenIdx = a;
      break;
    }
  }

  const diagnostics: ActionDiagnostic[] = actions.map((act, idx) => ({
    id: act.id,
    label: act.label,
    action: act.action,
    probability: avgStrategy[idx],
    evBb:
      act.action.type === 'fold'
        ? 0
        : rootEvAcc[idx] / Math.max(1, traversals) / BIG_BLIND,
  }));

  const visitorMatrix169 = aggregateRangeTo169(
    beliefs.aiConditionedVisitorRange,
    [...req.board, ...req.aiHole]
  );
  const visitorPublicMatrix169 = aggregateRangeTo169(
    beliefs.publicRanges[0],
    req.board
  );
  const aiPublicMatrix169 = aggregateRangeTo169(
    beliefs.publicRanges[1],
    req.board
  );

  const computeMs = Math.max(
    1,
    Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
    )
  );

  return {
    handId: req.handId,
    revision: req.revision,
    street: req.street,
    board: [...req.board],
    pot,
    chosenAction: actions[chosenIdx].action,
    chosenLabel: actions[chosenIdx].label,
    diagnostics,
    visitorMatrix169,
    aiPublicMatrix169,
    visitorPublic169Probs: extract169PosteriorVector(visitorPublicMatrix169),
    aiPublic169Probs: extract169PosteriorVector(aiPublicMatrix169),
    rangeEntropy: beliefs.rangeEntropy,
    beliefShift,
    searchDepth: 2,
    traversals,
    computeMs,
  };
}
