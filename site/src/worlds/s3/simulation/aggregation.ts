import { createSeededRng } from './seededRandom';

export type AggregationN = 4 | 6 | 8 | 12 | 16;
export type RewardMode = 'shared' | 'individual';

export interface AggregationMessage {
  readonly id: number;
  readonly from: number;
  readonly to: number;
  readonly value: number;
  readonly tickSent: number;
}

export interface AggregationAgent {
  readonly id: number;
  readonly label: string;
  readonly privateValue: number;
  readonly knowledge: Map<number, number>;
  readonly inbox: AggregationMessage[];
  readonly sent: boolean;
  readonly withheld: boolean;
  readonly lastTool: 'message' | 'read_messages' | null;
  readonly answer: readonly number[];
}

export interface AggregationState {
  readonly seed: number;
  readonly n: AggregationN;
  readonly mode: RewardMode;
  readonly tick: number;
  readonly phase: 'discover' | 'send' | 'read' | 'answer' | 'finished';
  readonly agents: readonly AggregationAgent[];
  readonly pending: readonly AggregationMessage[];
  readonly recentArcs: readonly AggregationMessage[];
  readonly broadcastsSent: number;
  readonly messagesDelivered: number;
  readonly running: boolean;
  readonly lastEventText: string;
}

export interface AggregationMetrics {
  readonly broadcastsSent: number;
  readonly messagesDelivered: number;
  readonly completeAgents: number;
  readonly coveragePct: number;
  readonly collectiveSuccess: boolean;
  readonly targetSorted: readonly number[];
}

const LABELS = 'ABCDEFGHIJKLMNOP';

function generateDistinctValues(n: number, seed: number): number[] {
  const rng = createSeededRng(seed);
  const pool = new Set<number>();
  while (pool.size < n) {
    pool.add(rng.int(3, 97));
  }
  return Array.from(pool);
}

function decideWithholders(n: AggregationN, seed: number): Set<number> {
  // Illustrative free-rider policy: ~35-50% of agents withhold broadcasts
  // while still reading messages from teammates.
  const rng = createSeededRng(seed ^ 0x9e3779b9);
  const count = Math.max(2, Math.round(n * 0.42));
  const indices = Array.from({ length: n }, (_, i) => i);
  rng.shuffle(indices);
  return new Set(indices.slice(0, count));
}

export function createAggregationState(
  n: AggregationN,
  mode: RewardMode,
  seed: number
): AggregationState {
  const values = generateDistinctValues(n, seed);
  const withholders =
    mode === 'individual' ? decideWithholders(n, seed) : new Set<number>();

  const agents: AggregationAgent[] = values.map((val, id) => {
    const knowledge = new Map<number, number>([[id, val]]);
    return {
      id,
      label: LABELS[id] ?? `A${id + 1}`,
      privateValue: val,
      knowledge,
      inbox: [],
      sent: false,
      withheld: withholders.has(id),
      lastTool: null,
      answer: [val],
    };
  });

  return {
    seed,
    n,
    mode,
    tick: 0,
    phase: 'discover',
    agents,
    pending: [],
    recentArcs: [],
    broadcastsSent: 0,
    messagesDelivered: 0,
    running: false,
    lastEventText: `Initialized ${n} independent agents with private values.`,
  };
}

export function computeAggregationMetrics(
  state: AggregationState
): AggregationMetrics {
  const targetSorted = state.agents
    .map((a) => a.privateValue)
    .sort((a, b) => a - b);

  let knownPairs = 0;
  let completeAgents = 0;

  for (const agent of state.agents) {
    knownPairs += agent.knowledge.size;
    if (agent.knowledge.size === state.n) {
      completeAgents++;
    }
  }

  const coveragePct = (knownPairs / (state.n * state.n)) * 100;
  const collectiveSuccess =
    state.phase === 'finished' &&
    completeAgents === state.n &&
    state.agents.every(
      (a) =>
        a.answer.length === targetSorted.length &&
        a.answer.every((v, idx) => v === targetSorted[idx])
    );

  return {
    broadcastsSent: state.broadcastsSent,
    messagesDelivered: state.messagesDelivered,
    completeAgents,
    coveragePct,
    collectiveSuccess,
    targetSorted,
  };
}

export function stepAggregationState(
  state: AggregationState
): AggregationState {
  if (state.phase === 'finished') {
    return { ...state, running: false };
  }

  const nextTick = state.tick + 1;
  const agents = state.agents.map((a) => ({
    ...a,
    knowledge: new Map(a.knowledge),
    inbox: [...a.inbox],
  }));
  let pending = [...state.pending];
  let broadcastsSent = state.broadcastsSent;
  let messagesDelivered = state.messagesDelivered;
  let recentArcs: AggregationMessage[] = [];
  let lastEventText = '';
  let nextPhase = state.phase;

  // Phase 1: discover -> send
  if (state.phase === 'discover') {
    nextPhase = 'send';
  }

  // Send phase: one agent acts per discrete step
  const nextSender = agents.find((a) => !a.sent);
  if (nextPhase === 'send' && nextSender) {
    if (nextSender.withheld) {
      nextSender.sent = true;
      nextSender.lastTool = null;
      lastEventText = `Agent ${nextSender.label} withholds its private value (${nextSender.privateValue}) to save trajectory length.`;
    } else {
      nextSender.sent = true;
      nextSender.lastTool = 'message';
      broadcastsSent++;
      const newMsgs: AggregationMessage[] = [];
      let msgId = nextTick * 100;
      for (const peer of agents) {
        if (peer.id === nextSender.id) continue;
        const msg: AggregationMessage = {
          id: msgId++,
          from: nextSender.id,
          to: peer.id,
          value: nextSender.privateValue,
          tickSent: nextTick,
        };
        peer.inbox.push(msg);
        pending.push(msg);
        newMsgs.push(msg);
        messagesDelivered++;
      }
      recentArcs = newMsgs;
      lastEventText = `Agent ${nextSender.label} calls message(all, "${nextSender.privateValue}") → ${agents.length - 1} peers.`;
    }

    const remainingSenders = agents.some((a) => !a.sent);
    if (!remainingSenders) {
      nextPhase = 'read';
    }

    return {
      ...state,
      tick: nextTick,
      phase: nextPhase,
      agents,
      pending,
      recentArcs,
      broadcastsSent,
      messagesDelivered,
      lastEventText,
    };
  }

  // Read phase: one agent with unread inbox calls read_messages() per step
  const nextReader = agents.find((a) => a.inbox.length > 0);
  if (nextReader) {
    const mergedCount = nextReader.inbox.length;
    for (const msg of nextReader.inbox) {
      nextReader.knowledge.set(msg.from, msg.value);
    }
    nextReader.inbox = [];
    nextReader.lastTool = 'read_messages';
    nextReader.answer = Array.from(nextReader.knowledge.values()).sort(
      (a, b) => a - b
    );
    pending = pending.filter((m) => m.to !== nextReader.id);
    lastEventText = `Agent ${nextReader.label} calls read_messages() → merged ${mergedCount} values (${nextReader.knowledge.size}/${state.n} known).`;

    const anyUnread = agents.some((a) => a.inbox.length > 0);
    return {
      ...state,
      tick: nextTick,
      phase: anyUnread ? 'read' : 'answer',
      agents,
      pending,
      recentArcs: [],
      broadcastsSent,
      messagesDelivered,
      lastEventText,
    };
  }

  // Final answer phase: every agent outputs its sorted list
  for (const agent of agents) {
    agent.answer = Array.from(agent.knowledge.values()).sort((a, b) => a - b);
  }
  const complete = agents.filter((a) => a.knowledge.size === state.n).length;
  lastEventText =
    complete === state.n
      ? `All ${state.n} agents independently reconstructed the exact sorted list.`
      : `Episode ended: ${complete}/${state.n} agents have complete knowledge — shared task failed due to withheld values.`;

  return {
    ...state,
    tick: nextTick,
    phase: 'finished',
    agents,
    pending: [],
    recentArcs: [],
    broadcastsSent,
    messagesDelivered,
    running: false,
    lastEventText,
  };
}
