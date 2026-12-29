import { createSeededRng } from './seededRandom';

export const TOTAL_TREE_ROOMS = 391 as const;

export interface Room {
  readonly id: number;
  readonly parent: number | null;
  readonly children: number[];
  readonly depth: number;
  readonly isExit: boolean;
  readonly x: number;
  readonly y: number;
}

/**
 * Generates an illustrative seeded branching tree with exactly 391 rooms
 * and 1 exit placed on a deep leaf, laid out radially in a 900x560 SVG viewBox.
 */
export function generateSpatialTree(seed: number): Room[] {
  const rng = createSeededRng(seed);

  interface TempNode {
    id: number;
    parent: number | null;
    children: number[];
    depth: number;
    subtreeSize: number;
    x: number;
    y: number;
  }

  const nodes: TempNode[] = [
    {
      id: 0,
      parent: null,
      children: [],
      depth: 0,
      subtreeSize: 1,
      x: 450,
      y: 280,
    },
  ];

  // Start with 6 primary corridors radiating from the central hub
  const frontier: number[] = [];
  const rootBranches = 6;
  for (let b = 0; b < rootBranches && nodes.length < TOTAL_TREE_ROOMS; b++) {
    const id = nodes.length;
    nodes.push({
      id,
      parent: 0,
      children: [],
      depth: 1,
      subtreeSize: 1,
      x: 450,
      y: 280,
    });
    nodes[0].children.push(id);
    frontier.push(id);
  }

  // Expand frontier until exactly 391 rooms exist
  while (nodes.length < TOTAL_TREE_ROOMS) {
    const idx = rng.int(0, frontier.length - 1);
    const parentId = frontier[idx];
    const parent = nodes[parentId];

    const maxChildren = parent.depth < 3 ? 3 : parent.depth < 6 ? 2 : 2;
    const remaining = TOTAL_TREE_ROOMS - nodes.length;
    const addCount = Math.min(remaining, rng.int(1, maxChildren));

    for (let c = 0; c < addCount; c++) {
      const id = nodes.length;
      nodes.push({
        id,
        parent: parentId,
        children: [],
        depth: parent.depth + 1,
        subtreeSize: 1,
        x: 450,
        y: 280,
      });
      parent.children.push(id);
      frontier.push(id);
    }

    if (parent.children.length >= maxChildren) {
      frontier.splice(idx, 1);
    }
    if (frontier.length === 0 && nodes.length < TOTAL_TREE_ROOMS) {
      // Fallback: pick any leaf
      for (let i = nodes.length - 1; i >= 0; i--) {
        if (nodes[i].children.length < 2) {
          frontier.push(i);
          break;
        }
      }
    }
  }

  // Compute subtree sizes bottom-up for balanced angular wedge allocation
  const order: number[] = [];
  const stack = [0];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    order.push(curr);
    for (const child of nodes[curr].children) {
      stack.push(child);
    }
  }
  for (let i = order.length - 1; i >= 0; i--) {
    const node = nodes[order[i]];
    let sum = 1;
    for (const child of node.children) {
      sum += nodes[child].subtreeSize;
    }
    node.subtreeSize = sum;
  }

  // Determine max depth for radial scaling
  let maxDepth = 1;
  for (const n of nodes) {
    if (n.depth > maxDepth) maxDepth = n.depth;
  }

  // Assign radial organic coordinates inside 900x560 viewBox
  const cx = 450;
  const cy = 280;
  const maxRx = 415;
  const maxRy = 248;

  function layoutWedge(
    nodeId: number,
    angleStart: number,
    angleEnd: number
  ): void {
    const node = nodes[nodeId];
    if (nodeId !== 0) {
      const mid = (angleStart + angleEnd) * 0.5;
      const frac = Math.pow(node.depth / maxDepth, 0.88);
      const jitter = (rng.next() - 0.5) * 0.03;
      const rScale = Math.min(0.98, Math.max(0.11, frac + jitter));
      node.x = Math.round((cx + Math.cos(mid) * maxRx * rScale) * 10) / 10;
      node.y = Math.round((cy + Math.sin(mid) * maxRy * rScale) * 10) / 10;
    }

    if (node.children.length === 0) return;

    let totalWeight = 0;
    for (const childId of node.children) {
      totalWeight += nodes[childId].subtreeSize;
    }

    let cursor = angleStart;
    for (const childId of node.children) {
      const span =
        ((angleEnd - angleStart) * nodes[childId].subtreeSize) / totalWeight;
      layoutWedge(childId, cursor, cursor + span);
      cursor += span;
    }
  }

  layoutWedge(0, -Math.PI, Math.PI);

  // Choose exit among the deepest leaves
  const leaves = nodes.filter((n) => n.children.length === 0);
  leaves.sort((a, b) => b.depth - a.depth);
  const topPool = leaves.slice(0, Math.min(12, leaves.length));
  const exitId = rng.pick(topPool).id;

  return nodes.map((n) => ({
    id: n.id,
    parent: n.parent,
    children: n.children,
    depth: n.depth,
    isExit: n.id === exitId,
    x: n.x,
    y: n.y,
  }));
}
