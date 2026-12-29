export const MAZE_SIZE = 9;
export const MAZE_BUDGET = 80;

export interface MazePos {
  readonly x: number;
  readonly y: number;
}

export type AdversaryObjective = 'paired' | 'minimax';

export interface MazeLayout {
  readonly walls: readonly boolean[]; // length 81, index = y * 9 + x
  readonly start: MazePos;
  readonly goal: MazePos;
}

export interface MazeEvaluation {
  readonly shortestPath: readonly MazePos[] | null;
  readonly shortestDistance: number | null;
  readonly antagonistPath: readonly MazePos[];
  readonly protagonistPath: readonly MazePos[];
  readonly rAnt: 0 | 1;
  readonly rPro: 0 | 1;
  readonly regret: 0 | 1;
}

export interface MazeProposal {
  readonly objective: AdversaryObjective;
  readonly candidate: MazeLayout;
  readonly evaluation: MazeEvaluation;
  readonly editCount: number;
  readonly description: string;
  readonly found: boolean;
  readonly message: string;
}

export function idxOf(x: number, y: number): number {
  return y * MAZE_SIZE + x;
}

export function posEq(a: MazePos, b: MazePos): boolean {
  return a.x === b.x && a.y === b.y;
}

export function createDefaultMaze(): MazeLayout {
  return {
    walls: new Array<boolean>(MAZE_SIZE * MAZE_SIZE).fill(false),
    start: { x: 0, y: 4 },
    goal: { x: 8, y: 4 },
  };
}

const DIRS: readonly { readonly name: 'N' | 'E' | 'S' | 'W'; readonly dx: number; readonly dy: number }[] = [
  { name: 'N', dx: 0, dy: -1 },
  { name: 'E', dx: 1, dy: 0 },
  { name: 'S', dx: 0, dy: 1 },
  { name: 'W', dx: -1, dy: 0 },
];

export function runBFS(layout: MazeLayout): MazePos[] | null {
  const { walls, start, goal } = layout;
  const startIdx = idxOf(start.x, start.y);
  const goalIdx = idxOf(goal.x, goal.y);
  if (walls[startIdx] || walls[goalIdx]) return null;

  const visited = new Uint8Array(MAZE_SIZE * MAZE_SIZE);
  const prev = new Int16Array(MAZE_SIZE * MAZE_SIZE).fill(-1);
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === goalIdx) {
      const path: MazePos[] = [];
      let node = cur;
      while (node !== -1) {
        path.push({ x: node % MAZE_SIZE, y: Math.floor(node / MAZE_SIZE) });
        node = prev[node];
      }
      path.reverse();
      return path;
    }
    const cx = cur % MAZE_SIZE;
    const cy = Math.floor(cur / MAZE_SIZE);
    for (const d of DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (nx < 0 || nx >= MAZE_SIZE || ny < 0 || ny >= MAZE_SIZE) continue;
      const ni = idxOf(nx, ny);
      if (visited[ni] || walls[ni]) continue;
      visited[ni] = 1;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  return null;
}

export function runProtagonist(layout: MazeLayout): MazePos[] {
  const { walls, start, goal } = layout;
  const path: MazePos[] = [{ ...start }];
  const visited = new Uint8Array(MAZE_SIZE * MAZE_SIZE);
  let cx = start.x;
  let cy = start.y;
  visited[idxOf(cx, cy)] = 1;

  for (let step = 0; step < MAZE_BUDGET; step++) {
    if (cx === goal.x && cy === goal.y) break;
    const curDist = Math.abs(cx - goal.x) + Math.abs(cy - goal.y);
    let moved = false;

    for (const d of DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (nx < 0 || nx >= MAZE_SIZE || ny < 0 || ny >= MAZE_SIZE) continue;
      const ni = idxOf(nx, ny);
      if (walls[ni] || visited[ni]) continue;
      const nextDist = Math.abs(nx - goal.x) + Math.abs(ny - goal.y);
      if (nextDist < curDist) {
        cx = nx;
        cy = ny;
        visited[ni] = 1;
        path.push({ x: cx, y: cy });
        moved = true;
        break;
      }
    }

    if (!moved) break;
  }

  return path;
}

export function evaluateMaze(layout: MazeLayout): MazeEvaluation {
  const shortestPath = runBFS(layout);
  const shortestDistance = shortestPath ? shortestPath.length - 1 : null;

  const antagonistPath =
    shortestPath && shortestPath.length - 1 <= MAZE_BUDGET
      ? shortestPath
      : [{ ...layout.start }];

  const rAnt: 0 | 1 =
    shortestPath !== null && shortestPath.length - 1 <= MAZE_BUDGET ? 1 : 0;

  const protagonistPath = runProtagonist(layout);
  const proEnd = protagonistPath[protagonistPath.length - 1];
  const rPro: 0 | 1 = posEq(proEnd, layout.goal) ? 1 : 0;
  const regret: 0 | 1 = Math.max(0, rAnt - rPro) as 0 | 1;

  return {
    shortestPath,
    shortestDistance,
    antagonistPath,
    protagonistPath,
    rAnt,
    rPro,
    regret,
  };
}

function wallBitmap(walls: readonly boolean[]): string {
  return walls.map((w) => (w ? '1' : '0')).join('');
}

function countDiff(a: readonly boolean[], b: readonly boolean[]): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) n++;
  }
  return n;
}

export interface ProposalCandidate {
  readonly layout: MazeLayout;
  readonly evaluation: MazeEvaluation;
  readonly editCount: number;
  readonly orderIndex: number;
  readonly description: string;
}

export function buildCandidatePool(base: MazeLayout): ProposalCandidate[] {
  const seen = new Set<string>();
  const pool: ProposalCandidate[] = [];
  let order = 0;

  const add = (walls: boolean[], description: string) => {
    const key = wallBitmap(walls);
    if (seen.has(key)) return;
    seen.add(key);
    const layout: MazeLayout = {
      walls,
      start: base.start,
      goal: base.goal,
    };
    pool.push({
      layout,
      evaluation: evaluateMaze(layout),
      editCount: countDiff(base.walls, walls),
      orderIndex: order++,
      description,
    });
  };

  // 1. Current layout
  add([...base.walls], 'Current layout');

  // 2. Every legal single-wall toggle in row-major order
  const startIdx = idxOf(base.start.x, base.start.y);
  const goalIdx = idxOf(base.goal.x, base.goal.y);
  for (let y = 0; y < MAZE_SIZE; y++) {
    for (let x = 0; x < MAZE_SIZE; x++) {
      const i = idxOf(x, y);
      if (i === startIdx || i === goalIdx) continue;
      const next = [...base.walls];
      next[i] = !next[i];
      add(next, `${next[i] ? 'Add' : 'Remove'} wall at (${x},${y})`);
    }
  }

  // 3. Every complete interior row or column barrier missing both endpoints
  for (let y = 1; y < MAZE_SIZE - 1; y++) {
    if (base.start.y === y || base.goal.y === y) continue;
    const next = [...base.walls];
    for (let x = 0; x < MAZE_SIZE; x++) {
      next[idxOf(x, y)] = true;
    }
    add(next, `Full horizontal barrier on row y = ${y}`);
  }

  for (let x = 1; x < MAZE_SIZE - 1; x++) {
    if (base.start.x === x || base.goal.x === x) continue;
    const next = [...base.walls];
    for (let y = 0; y < MAZE_SIZE; y++) {
      next[idxOf(x, y)] = true;
    }
    add(next, `Full vertical barrier on column x = ${x}`);
  }

  return pool;
}

export function selectBestProposal(
  pool: readonly ProposalCandidate[],
  objective: AdversaryObjective,
  base: MazeLayout
): MazeProposal {
  if (objective === 'paired') {
    const positive = pool.filter((c) => c.evaluation.regret > 0);
    if (positive.length === 0) {
      const currentEval = evaluateMaze(base);
      return {
        objective,
        candidate: base,
        evaluation: currentEval,
        editCount: 0,
        description: 'No frontier found',
        found: false,
        message:
          'No frontier found: no single-wall toggle or barrier yields positive regret (two failures give zero regret).',
      };
    }

    const sorted = [...positive].sort((a, b) => {
      if (b.evaluation.regret !== a.evaluation.regret) {
        return b.evaluation.regret - a.evaluation.regret;
      }
      const aReach = a.evaluation.shortestPath !== null ? 1 : 0;
      const bReach = b.evaluation.shortestPath !== null ? 1 : 0;
      if (bReach !== aReach) return bReach - aReach;
      if (a.editCount !== b.editCount) return a.editCount - b.editCount;
      return a.orderIndex - b.orderIndex;
    });

    const winner = sorted[0];
    return {
      objective,
      candidate: winner.layout,
      evaluation: winner.evaluation,
      editCount: winner.editCount,
      description: winner.description,
      found: true,
      message: `PAIRED proposed: ${winner.description} (${winner.editCount} cell edit${
        winner.editCount === 1 ? '' : 's'
      }, shortest path ${winner.evaluation.shortestDistance ?? 'none'}, Regret = ${
        winner.evaluation.regret
      }).`,
    };
  }

  // Minimax: maximize -R_pro, tie-break disconnected first, then fewer edits, then row-major
  const sorted = [...pool].sort((a, b) => {
    const aScore = -a.evaluation.rPro;
    const bScore = -b.evaluation.rPro;
    if (bScore !== aScore) return bScore - aScore;
    const aDis = a.evaluation.shortestPath === null ? 1 : 0;
    const bDis = b.evaluation.shortestPath === null ? 1 : 0;
    if (bDis !== aDis) return bDis - aDis;
    if (a.editCount !== b.editCount) return a.editCount - b.editCount;
    return a.orderIndex - b.orderIndex;
  });

  const winner = sorted[0];
  return {
    objective,
    candidate: winner.layout,
    evaluation: winner.evaluation,
    editCount: winner.editCount,
    description: winner.description,
    found: true,
    message: `Minimax proposed: ${winner.description} (${winner.editCount} cell edit${
      winner.editCount === 1 ? '' : 's'
    }, ${
      winner.evaluation.shortestPath === null
        ? 'disconnected — failure alone gives no incentive to preserve feasibility'
        : `shortest path ${winner.evaluation.shortestDistance}`
    }, Regret = ${winner.evaluation.regret}).`,
  };
}

export function formatPathMoves(path: readonly MazePos[]): string {
  if (path.length <= 1) return 'Stayed at start';
  return path.map((p) => `(${p.x},${p.y})`).join(' → ');
}
