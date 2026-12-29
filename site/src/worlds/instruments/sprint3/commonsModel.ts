export type CommonsMode = 'harvest' | 'cleanup';
export type AgentId = 'A' | 'B' | 'C';
export type CommonsAction = 'N' | 'E' | 'S' | 'W' | 'clean' | 'wait';

export const GRID_SIZE = 10;
export const RIVER_ROW = 5;
export const AGENT_IDS: readonly AgentId[] = ['A', 'B', 'C'];
export const ACTION_ORDER: readonly CommonsAction[] = [
  'N',
  'E',
  'S',
  'W',
  'clean',
  'wait',
];

export const LAMBDA_MIN = 0;
export const LAMBDA_MAX = 2;
export const LAMBDA_STEP = 0.05;
export const LAMBDA_DEFAULT = 0.5;

export interface Pos {
  readonly x: number;
  readonly y: number;
}

export interface AgentState {
  readonly id: AgentId;
  readonly x: number;
  readonly y: number;
  readonly ret: number;
}

export interface CommonsBoard {
  readonly mode: CommonsMode;
  readonly tick: number;
  readonly agents: readonly AgentState[];
  readonly apples: readonly string[];
  readonly waste: readonly string[];
}

export interface EdgeInfluence {
  readonly from: AgentId;
  readonly to: AgentId;
  readonly miNats: number;
  readonly klByAction: Readonly<Record<CommonsAction, number>>;
}

export interface AgentDecision {
  readonly agentId: AgentId;
  readonly legalActions: readonly CommonsAction[];
  readonly baseScores: Readonly<Record<CommonsAction, number>>;
  readonly qDist: Readonly<Record<CommonsAction, number>>;
  readonly influenceBonus: Readonly<Record<CommonsAction, number>>;
  readonly totalScores: Readonly<Record<CommonsAction, number>>;
  readonly chosenAction: CommonsAction;
  readonly edges: readonly EdgeInfluence[];
}

export interface CounterfactualPreview {
  readonly agentId: AgentId;
  readonly factualFirstAction: CommonsAction;
  readonly altFirstAction: CommonsAction;
  readonly factualTrails: Readonly<Record<AgentId, readonly Pos[]>>;
  readonly ghostTrails: Readonly<Record<AgentId, readonly Pos[]>>;
  readonly changedAgents: readonly {
    readonly id: AgentId;
    readonly factualEnd: Pos;
    readonly ghostEnd: Pos;
    readonly firstFactualAction: CommonsAction;
    readonly firstGhostAction: CommonsAction;
  }[];
}

export function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseKey(k: string): Pos {
  const [xs, ys] = k.split(',');
  return { x: Number(xs), y: Number(ys) };
}

const DELTAS: Readonly<Record<'N' | 'E' | 'S' | 'W', Pos>> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 },
};

const INITIAL_AGENTS: readonly AgentState[] = [
  { id: 'A', x: 2, y: 2, ret: 0 },
  { id: 'B', x: 4, y: 2, ret: 0 },
  { id: 'C', x: 7, y: 7, ret: 0 },
];

export function createInitialBoard(mode: CommonsMode): CommonsBoard {
  const occupied = new Set(INITIAL_AGENTS.map((a) => keyOf(a.x, a.y)));
  const apples: string[] = [];
  const waste: string[] = [];

  if (mode === 'cleanup') {
    for (let x = 0; x < GRID_SIZE; x += 2) {
      waste.push(keyOf(x, RIVER_ROW));
    }
  }

  for (let y = 0; y < GRID_SIZE; y++) {
    if (mode === 'cleanup' && y === RIVER_ROW) continue;
    for (let x = 0; x < GRID_SIZE; x++) {
      const k = keyOf(x, y);
      if (occupied.has(k)) continue;
      if ((x + 2 * y) % 7 === 0) {
        apples.push(k);
      }
    }
  }

  return {
    mode,
    tick: 0,
    agents: INITIAL_AGENTS.map((a) => ({ ...a })),
    apples,
    waste,
  };
}

function findCleanTarget(
  agent: AgentState,
  wasteSet: ReadonlySet<string>
): string | null {
  const dirs: readonly ('N' | 'E' | 'S' | 'W')[] = ['N', 'E', 'S', 'W'];
  for (const d of dirs) {
    const nx = agent.x + DELTAS[d].x;
    const ny = agent.y + DELTAS[d].y;
    if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
    const k = keyOf(nx, ny);
    if (wasteSet.has(k)) return k;
  }
  return null;
}

export function getLegalActions(
  board: CommonsBoard,
  agentId: AgentId
): CommonsAction[] {
  const agent = board.agents.find((a) => a.id === agentId);
  if (!agent) return ['wait'];

  const otherOcc = new Set(
    board.agents.filter((a) => a.id !== agentId).map((a) => keyOf(a.x, a.y))
  );
  const wasteSet = new Set(board.waste);
  const legal: CommonsAction[] = [];

  for (const d of ['N', 'E', 'S', 'W'] as const) {
    const nx = agent.x + DELTAS[d].x;
    const ny = agent.y + DELTAS[d].y;
    if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
    if (board.mode === 'cleanup' && ny === RIVER_ROW) continue;
    if (otherOcc.has(keyOf(nx, ny))) continue;
    legal.push(d);
  }

  if (board.mode === 'cleanup' && findCleanTarget(agent, wasteSet) !== null) {
    legal.push('clean');
  }

  legal.push('wait');
  return legal;
}

function nearestAppleDist(x: number, y: number, applePositions: readonly Pos[]): number {
  if (applePositions.length === 0) return 0;
  let best = Infinity;
  for (const ap of applePositions) {
    const d = Math.abs(ap.x - x) + Math.abs(ap.y - y);
    if (d < best) best = d;
  }
  return best;
}

function computeBasePolicy(
  board: CommonsBoard,
  agentId: AgentId
): {
  readonly legalActions: CommonsAction[];
  readonly baseScores: Record<CommonsAction, number>;
  readonly qDist: Record<CommonsAction, number>;
} {
  const agent = board.agents.find((a) => a.id === agentId)!;
  const legalActions = getLegalActions(board, agentId);
  const appleSet = new Set(board.apples);
  const applePositions = board.apples.map(parseKey);
  const distBefore = nearestAppleDist(agent.x, agent.y, applePositions);

  const baseScores: Record<CommonsAction, number> = {
    N: -Infinity,
    E: -Infinity,
    S: -Infinity,
    W: -Infinity,
    clean: -Infinity,
    wait: 0,
  };

  for (const act of legalActions) {
    if (act === 'wait') {
      baseScores.wait = 0;
    } else if (act === 'clean') {
      baseScores.clean = 0.5;
    } else {
      const nx = agent.x + DELTAS[act].x;
      const ny = agent.y + DELTAS[act].y;
      const immediateFruit = appleSet.has(keyOf(nx, ny)) ? 1 : 0;
      const distAfter = nearestAppleDist(nx, ny, applePositions);
      const distGain = applePositions.length > 0 ? distBefore - distAfter : 0;
      baseScores[act] = immediateFruit + 0.2 * distGain;
    }
  }

  const temp = 0.5;
  let maxScaled = -Infinity;
  for (const act of legalActions) {
    const s = baseScores[act] / temp;
    if (s > maxScaled) maxScaled = s;
  }

  const qDist: Record<CommonsAction, number> = {
    N: 0,
    E: 0,
    S: 0,
    W: 0,
    clean: 0,
    wait: 0,
  };
  let sumExp = 0;
  for (const act of legalActions) {
    const e = Math.exp(baseScores[act] / temp - maxScaled);
    qDist[act] = e;
    sumExp += e;
  }
  for (const act of legalActions) {
    qDist[act] = sumExp > 0 ? qDist[act] / sumExp : 0;
  }

  return { legalActions, baseScores, qDist };
}

function projectSingleAgent(
  board: CommonsBoard,
  agentId: AgentId,
  action: CommonsAction
): CommonsBoard {
  const wasteSet = new Set(board.waste);
  const appleSet = new Set(board.apples);

  const nextAgents = board.agents.map((a) => {
    if (a.id !== agentId) return a;
    if (action === 'wait') return a;
    if (action === 'clean') {
      const target = findCleanTarget(a, wasteSet);
      if (target) wasteSet.delete(target);
      return a;
    }
    const nx = a.x + DELTAS[action].x;
    const ny = a.y + DELTAS[action].y;
    const k = keyOf(nx, ny);
    let ret = a.ret;
    if (appleSet.has(k)) {
      appleSet.delete(k);
      ret += 1;
    }
    return { ...a, x: nx, y: ny, ret };
  });

  return {
    ...board,
    agents: nextAgents,
    apples: Array.from(appleSet),
    waste: Array.from(wasteSet),
  };
}

export function computeAgentDecision(
  board: CommonsBoard,
  agentId: AgentId,
  lambda: number
): AgentDecision {
  const { legalActions, baseScores, qDist } = computeBasePolicy(board, agentId);
  const others = AGENT_IDS.filter((id) => id !== agentId);

  const projectedBoards: Partial<Record<CommonsAction, CommonsBoard>> = {};
  for (const act of legalActions) {
    projectedBoards[act] = projectSingleAgent(board, agentId, act);
  }

  const edges: EdgeInfluence[] = [];
  const influenceBonus: Record<CommonsAction, number> = {
    N: 0,
    E: 0,
    S: 0,
    W: 0,
    clean: 0,
    wait: 0,
  };

  for (const kId of others) {
    const condByA: Partial<Record<CommonsAction, Record<CommonsAction, number>>> = {};
    const marginalM: Record<CommonsAction, number> = {
      N: 0,
      E: 0,
      S: 0,
      W: 0,
      clean: 0,
      wait: 0,
    };

    for (const act of legalActions) {
      const pk = computeBasePolicy(projectedBoards[act]!, kId).qDist;
      condByA[act] = pk;
      const qa = qDist[act];
      for (const b of ACTION_ORDER) {
        marginalM[b] += qa * pk[b];
      }
    }

    const klByAction: Record<CommonsAction, number> = {
      N: 0,
      E: 0,
      S: 0,
      W: 0,
      clean: 0,
      wait: 0,
    };
    let miNats = 0;

    for (const act of legalActions) {
      const pk = condByA[act]!;
      let kl = 0;
      for (const b of ACTION_ORDER) {
        const p = pk[b];
        const m = marginalM[b];
        if (p > 1e-12 && m > 1e-12) {
          kl += p * Math.log(p / m);
        }
      }
      // Guard tiny floating-point negatives around 0
      kl = Math.max(0, kl);
      klByAction[act] = kl;
      miNats += qDist[act] * kl;
      influenceBonus[act] += kl;
    }

    edges.push({
      from: agentId,
      to: kId,
      miNats: Math.max(0, miNats),
      klByAction,
    });
  }

  const totalScores: Record<CommonsAction, number> = {
    N: -Infinity,
    E: -Infinity,
    S: -Infinity,
    W: -Infinity,
    clean: -Infinity,
    wait: 0,
  };

  let chosenAction: CommonsAction = 'wait';
  let bestScore = -Infinity;

  for (const act of ACTION_ORDER) {
    if (!legalActions.includes(act)) continue;
    const total = baseScores[act] + lambda * influenceBonus[act];
    totalScores[act] = total;
    if (total > bestScore + 1e-12) {
      bestScore = total;
      chosenAction = act;
    }
  }

  return {
    agentId,
    legalActions,
    baseScores,
    qDist,
    influenceBonus,
    totalScores,
    chosenAction,
    edges,
  };
}

export function computeAllDecisions(
  board: CommonsBoard,
  lambda: number
): Record<AgentId, AgentDecision> {
  return {
    A: computeAgentDecision(board, 'A', lambda),
    B: computeAgentDecision(board, 'B', lambda),
    C: computeAgentDecision(board, 'C', lambda),
  };
}

export function stepBoard(
  board: CommonsBoard,
  lambda: number,
  forcedAction?: { readonly agentId: AgentId; readonly action: CommonsAction }
): {
  readonly nextBoard: CommonsBoard;
  readonly actionsTaken: Record<AgentId, CommonsAction>;
} {
  const decisions = computeAllDecisions(board, lambda);
  const actionsTaken: Record<AgentId, CommonsAction> = {
    A: decisions.A.chosenAction,
    B: decisions.B.chosenAction,
    C: decisions.C.chosenAction,
  };
  if (forcedAction) {
    const legal = decisions[forcedAction.agentId].legalActions;
    if (legal.includes(forcedAction.action)) {
      actionsTaken[forcedAction.agentId] = forcedAction.action;
    }
  }

  const proposedTargets = new Map<AgentId, Pos>();
  const targetCounts = new Map<string, number>();

  for (const agent of board.agents) {
    const act = actionsTaken[agent.id];
    let tx = agent.x;
    let ty = agent.y;
    if (act === 'N' || act === 'E' || act === 'S' || act === 'W') {
      tx = agent.x + DELTAS[act].x;
      ty = agent.y + DELTAS[act].y;
    }
    proposedTargets.set(agent.id, { x: tx, y: ty });
    const tk = keyOf(tx, ty);
    targetCounts.set(tk, (targetCounts.get(tk) ?? 0) + 1);
  }

  const appleSet = new Set(board.apples);
  const wasteSet = new Set(board.waste);
  const cleanedCells = new Set<string>();

  const nextAgents: AgentState[] = board.agents.map((agent) => {
    const act = actionsTaken[agent.id];
    if (act === 'clean') {
      const target = findCleanTarget(agent, wasteSet);
      if (target) cleanedCells.add(target);
      return { ...agent };
    }
    const target = proposedTargets.get(agent.id)!;
    const tk = keyOf(target.x, target.y);
    const contested = (targetCounts.get(tk) ?? 0) > 1;
    const nx = contested ? agent.x : target.x;
    const ny = contested ? agent.y : target.y;
    const nk = keyOf(nx, ny);
    let ret = agent.ret;
    if (appleSet.has(nk)) {
      appleSet.delete(nk);
      ret += 1;
    }
    return { ...agent, x: nx, y: ny, ret };
  });

  for (const c of cleanedCells) {
    wasteSet.delete(c);
  }

  const nextTick = board.tick + 1;
  const occAfter = new Set(nextAgents.map((a) => keyOf(a.x, a.y)));

  // Regrowth every 4th tick
  if (nextTick % 4 === 0) {
    const canRegrow = board.mode === 'harvest' || wasteSet.size < 5;
    if (canRegrow) {
      let regrownKey: string | null = null;
      // First row-major eligible empty land cell adjacent to fruit
      for (let y = 0; y < GRID_SIZE && !regrownKey; y++) {
        if (board.mode === 'cleanup' && y === RIVER_ROW) continue;
        for (let x = 0; x < GRID_SIZE && !regrownKey; x++) {
          const k = keyOf(x, y);
          if (occAfter.has(k) || appleSet.has(k)) continue;
          const adjToFruit =
            appleSet.has(keyOf(x, y - 1)) ||
            appleSet.has(keyOf(x + 1, y)) ||
            appleSet.has(keyOf(x, y + 1)) ||
            appleSet.has(keyOf(x - 1, y));
          if (adjToFruit) {
            regrownKey = k;
          }
        }
      }
      // Fallback in Cleanup if no fruit remains on land
      if (!regrownKey && board.mode === 'cleanup' && appleSet.size === 0) {
        for (let y = 0; y < GRID_SIZE && !regrownKey; y++) {
          if (y === RIVER_ROW) continue;
          for (let x = 0; x < GRID_SIZE && !regrownKey; x++) {
            const k = keyOf(x, y);
            if (!occAfter.has(k) && !appleSet.has(k)) {
              regrownKey = k;
            }
          }
        }
      }
      if (regrownKey) {
        appleSet.add(regrownKey);
      }
    }
  }

  // Cleanup waste addition every 6th tick after regrowth
  if (board.mode === 'cleanup' && nextTick % 6 === 0) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const rk = keyOf(x, RIVER_ROW);
      if (!wasteSet.has(rk)) {
        wasteSet.add(rk);
        break;
      }
    }
  }

  return {
    nextBoard: {
      mode: board.mode,
      tick: nextTick,
      agents: nextAgents,
      apples: Array.from(appleSet),
      waste: Array.from(wasteSet),
    },
    actionsTaken,
  };
}

export function getDefaultAlternativeAction(
  decision: AgentDecision
): CommonsAction {
  if (decision.chosenAction !== 'wait') return 'wait';
  const other = decision.legalActions.find((a) => a !== 'wait');
  return other ?? 'wait';
}

export function computeCounterfactualPreview(
  board: CommonsBoard,
  lambda: number,
  agentId: AgentId,
  altAction: CommonsAction
): CounterfactualPreview {
  const factualTrails: Record<AgentId, Pos[]> = {
    A: [],
    B: [],
    C: [],
  };
  const ghostTrails: Record<AgentId, Pos[]> = {
    A: [],
    B: [],
    C: [],
  };

  for (const a of board.agents) {
    factualTrails[a.id].push({ x: a.x, y: a.y });
    ghostTrails[a.id].push({ x: a.x, y: a.y });
  }

  let fBoard = board;
  let gBoard = board;
  let firstFactual: Record<AgentId, CommonsAction> | null = null;
  let firstGhost: Record<AgentId, CommonsAction> | null = null;

  for (let step = 0; step < 3; step++) {
    const fRes = stepBoard(fBoard, lambda);
    const gRes = stepBoard(
      gBoard,
      lambda,
      step === 0 ? { agentId, action: altAction } : undefined
    );
    if (step === 0) {
      firstFactual = fRes.actionsTaken;
      firstGhost = gRes.actionsTaken;
    }
    fBoard = fRes.nextBoard;
    gBoard = gRes.nextBoard;
    for (const a of fBoard.agents) {
      factualTrails[a.id].push({ x: a.x, y: a.y });
    }
    for (const a of gBoard.agents) {
      ghostTrails[a.id].push({ x: a.x, y: a.y });
    }
  }

  const changedAgents = AGENT_IDS.map((id) => ({
    id,
    factualEnd: factualTrails[id][factualTrails[id].length - 1],
    ghostEnd: ghostTrails[id][ghostTrails[id].length - 1],
    firstFactualAction: firstFactual ? firstFactual[id] : 'wait',
    firstGhostAction: firstGhost ? firstGhost[id] : 'wait',
  }));

  return {
    agentId,
    factualFirstAction: firstFactual ? firstFactual[agentId] : 'wait',
    altFirstAction: firstGhost ? firstGhost[agentId] : altAction,
    factualTrails,
    ghostTrails,
    changedAgents,
  };
}

export function renderTextBoard(board: CommonsBoard): string {
  const appleSet = new Set(board.apples);
  const wasteSet = new Set(board.waste);
  const agentMap = new Map(board.agents.map((a) => [keyOf(a.x, a.y), a.id]));

  const lines: string[] = ['   0 1 2 3 4 5 6 7 8 9'];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: string[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const k = keyOf(x, y);
      if (agentMap.has(k)) {
        row.push(agentMap.get(k)!);
      } else if (wasteSet.has(k)) {
        row.push('X');
      } else if (board.mode === 'cleanup' && y === RIVER_ROW) {
        row.push('~');
      } else if (appleSet.has(k)) {
        row.push('o');
      } else {
        row.push('.');
      }
    }
    lines.push(`${y}  ${row.join(' ')}`);
  }
  return lines.join('\n');
}
