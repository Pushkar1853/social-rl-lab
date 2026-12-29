import { createSeededRng } from './seededRandom';
import { generateSpatialTree, TOTAL_TREE_ROOMS, type Room } from './tree';

export type ExplorationN = 2 | 4 | 6 | 8;

export interface ClaimMessage {
  readonly from: number;
  readonly roomId: number;
  readonly tick: number;
}

export interface Explorer {
  readonly id: number;
  readonly roomId: number;
  readonly visited: Set<number>;
  readonly path: number[];
  readonly backtrackSteps: number;
  readonly claimedRoomId: number | null;
}

export interface ExplorationState {
  readonly seed: number;
  readonly n: ExplorationN;
  readonly rooms: readonly Room[];
  readonly agents: readonly Explorer[];
  readonly communication: boolean;
  readonly claims: Map<number, number>; // roomId -> agentId
  readonly sharedExplored: Set<number>;
  readonly visitCounts: Uint16Array;
  readonly teamDuplicateArrivals: number;
  readonly totalArrivals: number;
  readonly backtrackArrivals: number;
  readonly tick: number;
  readonly exitTick: number | null;
  readonly exitFinder: number | null;
  readonly running: boolean;
  readonly exhausted: boolean;
}

export interface ExplorationMetrics {
  readonly uniqueVisited: number;
  readonly totalRooms: number;
  readonly coveragePct: number;
  readonly duplicateRatioPct: number;
  readonly totalArrivals: number;
  readonly teamDuplicateArrivals: number;
  readonly backtrackArrivals: number;
  readonly tick: number;
  readonly exitTick: number | null;
}

export function createExplorationState(
  n: ExplorationN,
  communication: boolean,
  seed: number
): ExplorationState {
  const rooms = generateSpatialTree(seed);
  const visitCounts = new Uint16Array(rooms.length);
  visitCounts[0] = 1; // Root room spawned in (excluded from arrival ratio)

  const agents: Explorer[] = Array.from({ length: n }, (_, id) => ({
    id,
    roomId: 0,
    visited: new Set<number>([0]),
    path: [0],
    backtrackSteps: 0,
    claimedRoomId: null,
  }));

  return {
    seed,
    n,
    rooms,
    agents,
    communication,
    claims: new Map<number, number>(),
    sharedExplored: new Set<number>([0]),
    visitCounts,
    teamDuplicateArrivals: 0,
    totalArrivals: 0,
    backtrackArrivals: 0,
    tick: 0,
    exitTick: null,
    exitFinder: null,
    running: false,
    exhausted: false,
  };
}

export function computeExplorationMetrics(
  state: ExplorationState
): ExplorationMetrics {
  let uniqueVisited = 0;
  for (let i = 0; i < state.visitCounts.length; i++) {
    if (state.visitCounts[i] > 0) uniqueVisited++;
  }
  const coveragePct = (uniqueVisited / TOTAL_TREE_ROOMS) * 100;
  const duplicateRatioPct =
    state.totalArrivals > 0
      ? (state.teamDuplicateArrivals / state.totalArrivals) * 100
      : 0;

  return {
    uniqueVisited,
    totalRooms: TOTAL_TREE_ROOMS,
    coveragePct,
    duplicateRatioPct,
    totalArrivals: state.totalArrivals,
    teamDuplicateArrivals: state.teamDuplicateArrivals,
    backtrackArrivals: state.backtrackArrivals,
    tick: state.tick,
    exitTick: state.exitTick,
  };
}

export function stepExplorationState(
  state: ExplorationState
): ExplorationState {
  if (state.exitTick !== null || state.exhausted) {
    return { ...state, running: false };
  }

  const nextTick = state.tick + 1;
  const rng = createSeededRng(state.seed + nextTick * 7919);
  const visitCounts = new Uint16Array(state.visitCounts);
  const claims = new Map(state.claims);
  const sharedExplored = new Set(state.sharedExplored);

  let teamDuplicateArrivals = state.teamDuplicateArrivals;
  let totalArrivals = state.totalArrivals;
  let backtrackArrivals = state.backtrackArrivals;
  let exitTick: number | null = null;
  let exitFinder: number | null = null;
  let anyMoved = false;

  const nextAgents: Explorer[] = state.agents.map((agent) => {
    const visited = new Set(agent.visited);
    const path = [...agent.path];
    let roomId = agent.roomId;
    let backtrackSteps = agent.backtrackSteps;
    let claimedRoomId = agent.claimedRoomId;

    const currentRoom = state.rooms[roomId];
    const children = currentRoom.children;

    let chosenNext: number | null = null;

    if (state.communication) {
      // Comms ON: prefer children not explored by team and not claimed by another agent
      const unclaimedFresh = children.filter(
        (c) =>
          !sharedExplored.has(c) &&
          (!claims.has(c) || claims.get(c) === agent.id)
      );
      if (unclaimedFresh.length > 0) {
        chosenNext = unclaimedFresh[agent.id % unclaimedFresh.length];
        claims.set(chosenNext, agent.id);
        claimedRoomId = chosenNext;
      } else {
        // Fallback: any child not explored by this agent & not globally explored
        const unvisitedByTeam = children.filter((c) => !sharedExplored.has(c));
        if (unvisitedByTeam.length > 0) {
          chosenNext = rng.pick(unvisitedByTeam);
          claims.set(chosenNext, agent.id);
          claimedRoomId = chosenNext;
        }
      }
    } else {
      // Comms OFF: purely local visited set, no shared knowledge or claims
      const unvisitedLocally = children.filter((c) => !visited.has(c));
      if (unvisitedLocally.length > 0) {
        // Independent stochastic branch selection
        chosenNext = rng.pick(unvisitedLocally);
      }
    }

    if (chosenNext !== null) {
      anyMoved = true;
      totalArrivals++;
      if (visitCounts[chosenNext] > 0) {
        teamDuplicateArrivals++;
      }
      visitCounts[chosenNext]++;
      visited.add(chosenNext);
      if (state.communication) {
        sharedExplored.add(chosenNext);
      }
      roomId = chosenNext;
      path.push(roomId);
      if (state.rooms[roomId].isExit && exitTick === null) {
        exitTick = nextTick;
        exitFinder = agent.id;
      }
    } else if (currentRoom.parent !== null) {
      // Valid edge backtrack when branch is exhausted
      anyMoved = true;
      roomId = currentRoom.parent;
      backtrackSteps++;
      backtrackArrivals++;
      path.push(roomId);
    }

    return {
      id: agent.id,
      roomId,
      visited,
      path,
      backtrackSteps,
      claimedRoomId,
    };
  });

  const exhausted = !anyMoved;

  return {
    ...state,
    agents: nextAgents,
    claims,
    sharedExplored,
    visitCounts,
    teamDuplicateArrivals,
    totalArrivals,
    backtrackArrivals,
    tick: nextTick,
    exitTick,
    exitFinder,
    exhausted,
    running: exitTick === null && !exhausted ? state.running : false,
  };
}
