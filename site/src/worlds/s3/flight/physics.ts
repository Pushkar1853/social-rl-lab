import { createSeededRng } from '../simulation/seededRandom';
import type {
  Bird,
  Call,
  Depth,
  FlightRect,
  Size,
  SteeringInput,
  Vec,
} from './types';

export interface BirdMeta {
  id: number;
  seedPhase: number;
  glidePeriod: number;
  glideDuration: number;
  glideOffset: number;
}

export interface PhysicsState {
  birds: Bird[];
  prevPos: Vec[];
  meta: Map<number, BirdMeta>;
  focalId: number;
  rect: FlightRect;
  stageWidth: number;
  stageHeight: number;
  R: number;
  V: number;
  D: number;
  commsBlend: number;
  tick: number;
  timeSec: number;
  seed: number;
  // Reused scratch accumulators (zero inner-loop allocations)
  sepX: Float64Array;
  sepY: Float64Array;
  aliVx: Float64Array;
  aliVy: Float64Array;
  aliW: Float64Array;
  cohX: Float64Array;
  cohY: Float64Array;
  cohW: Float64Array;
  neighborCount: Int32Array;
}

export function clamp(min: number, val: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

export function computeR(stageWidth: number, stageHeight: number): number {
  return clamp(64, 0.145 * Math.min(stageWidth, stageHeight), 150);
}

export function computeCruiseSpeed(stageWidth: number): number {
  return clamp(34, 0.065 * stageWidth, 78);
}

export function computeCollisionRadius(
  R: number,
  flightArea: number,
  N: number
): number {
  return Math.min(
    0.32 * R,
    0.65 * Math.sqrt(Math.max(1, flightArea) / Math.max(1, N)),
    28
  );
}

export function computeGlideAmplitude(
  meta: BirdMeta | undefined,
  timeSec: number
): number {
  if (!meta) return 1;
  const cycle = (timeSec + meta.glideOffset) % meta.glidePeriod;
  if (cycle >= meta.glideDuration) return 1;
  // Smooth ease down to 0.12 and back to 1
  const u = cycle / meta.glideDuration;
  const bell = Math.sin(Math.PI * u);
  return 1 - 0.88 * bell * bell;
}

function makeDepth(rng: ReturnType<typeof createSeededRng>): Depth {
  const r = rng.next();
  if (r < 0.3) return 0; // Far 30%
  if (r < 0.85) return 1; // Middle 55%
  return 2; // Near 15%
}

function makeMeta(
  id: number,
  rng: ReturnType<typeof createSeededRng>
): BirdMeta {
  return {
    id,
    seedPhase: rng.next() * Math.PI * 2,
    glidePeriod: 5 + rng.next() * 4, // 5-9s
    glideDuration: 1 + rng.next() * 1, // 1-2s
    glideOffset: rng.next() * 9,
  };
}

function allocateScratch(state: PhysicsState, n: number): void {
  if (state.sepX.length >= n) return;
  const cap = Math.max(n, 128);
  state.sepX = new Float64Array(cap);
  state.sepY = new Float64Array(cap);
  state.aliVx = new Float64Array(cap);
  state.aliVy = new Float64Array(cap);
  state.aliW = new Float64Array(cap);
  state.cohX = new Float64Array(cap);
  state.cohY = new Float64Array(cap);
  state.cohW = new Float64Array(cap);
  state.neighborCount = new Int32Array(cap);
}

export function createPhysicsState(
  size: Size,
  rect: FlightRect,
  stageWidth: number,
  stageHeight: number,
  seed: number,
  comms: boolean
): PhysicsState {
  const rng = createSeededRng(seed);
  const R = computeR(stageWidth, stageHeight);
  const V = computeCruiseSpeed(stageWidth);
  const D = computeCollisionRadius(R, rect.width * rect.height, size);
  const narrow = stageWidth < 640;

  const birds: Bird[] = [];
  const meta = new Map<number, BirdMeta>();

  const xMin = rect.x + rect.width * (narrow ? 0.07 : 0.13);
  const xMax = rect.x + rect.width * (narrow ? 0.93 : 0.88);
  const yCenter = rect.y + rect.height * 0.49;
  const ySpan = rect.height * (narrow ? 0.28 : 0.26);

  const positions: Vec[] = [];

  if (size === 4) {
    // Bent chain spaced 0.7R apart so adjacent <= 0.78R and non-adjacent > R
    const step = 0.7 * R;
    const angles = [-0.24, 0.28, -0.22];
    const raw: Vec[] = [{ x: 0, y: 0 }];
    for (let i = 0; i < 3; i++) {
      const prev = raw[i];
      raw.push({
        x: prev.x + Math.cos(angles[i]) * step,
        y: prev.y + Math.sin(angles[i]) * step,
      });
    }
    const cx = (raw[0].x + raw[3].x) * 0.5;
    const cy = (raw[0].y + raw[3].y) * 0.5;
    const targetCx = rect.x + rect.width * 0.52;
    for (let i = 0; i < 4; i++) {
      positions.push({
        x: clamp(rect.x + 18, targetCx + raw[i].x - cx, rect.x + rect.width - 18),
        y: clamp(rect.y + 18, yCenter + raw[i].y - cy, rect.y + rect.height - 18),
      });
    }
  } else {
    const isSparse = size <= 16;
    const bandWidth = isSparse
      ? Math.min(xMax - xMin, (size - 1) * 0.68 * R)
      : xMax - xMin;
    const startX = rect.x + rect.width * 0.52 - bandWidth * 0.5;

    for (let i = 0; i < size; i++) {
      const t = i / (size - 1);
      const baseX = startX + t * bandWidth;
      // Shallow rising ribbon from left to right with two soft folds
      const ribbonRise = (0.5 - t) * ySpan * 0.34;
      const fold =
        Math.sin(t * Math.PI * (narrow ? 2.4 : 2.1) - 0.35) * ySpan * 0.38;
      // Thicker central folds, leaving a small pocket of sky around the focal bird
      const centerWeight = Math.sin(t * Math.PI);
      const jitterAmp = isSparse
        ? R * 0.22
        : ySpan * (0.14 + 0.24 * centerWeight);
      const jitter = (rng.next() - 0.5) * 2 * jitterAmp;
      let px = clamp(rect.x + 16, baseX + (rng.next() - 0.5) * 14, rect.x + rect.width - 16);
      let py = clamp(rect.y + 16, yCenter + ribbonRise + fold + jitter, rect.y + rect.height - 16);

      // Guarantee connectedness on spawn: successive distance <= 0.78R
      if (i > 0) {
        const prev = positions[i - 1];
        const dx = px - prev.x;
        const dy = py - prev.y;
        const dist = Math.hypot(dx, dy);
        const maxDist = 0.76 * R;
        if (dist > maxDist && dist > 1e-6) {
          const scale = maxDist / dist;
          px = clamp(rect.x + 16, prev.x + dx * scale, rect.x + rect.width - 16);
          py = clamp(rect.y + 16, prev.y + dy * scale, rect.y + rect.height - 16);
        }
      }

      positions.push({ x: px, y: py });
    }
  }

  // Choose the central sample as focal ID 1 (001)
  const centralIdx = Math.floor(size * 0.52);
  let nextOtherId = 2;

  for (let i = 0; i < size; i++) {
    const isFocal = i === centralIdx;
    const id = isFocal ? 1 : nextOtherId++;
    const angle = ((rng.next() - 0.5) * 44 * Math.PI) / 180; // ±22 deg of rightward
    const f = 1.7 + rng.next() * 0.65; // 1.7–2.35 Hz
    const bird: Bird = {
      id,
      p: { x: positions[i].x, y: positions[i].y },
      v: { x: Math.cos(angle) * V, y: Math.sin(angle) * V },
      depth: isFocal ? 2 : makeDepth(rng),
      phase: rng.next() * Math.PI * 2,
      omega: Math.PI * 2 * f,
      roll: 0,
      seen: 0,
      receivedAt: -1,
      hop: -1,
      parent: null,
    };
    birds.push(bird);
    meta.set(id, makeMeta(id, rng));
  }

  const state: PhysicsState = {
    birds,
    prevPos: birds.map((b) => ({ x: b.p.x, y: b.p.y })),
    meta,
    focalId: 1,
    rect: { ...rect },
    stageWidth,
    stageHeight,
    R,
    V,
    D,
    commsBlend: comms ? 1 : 0,
    tick: 0,
    timeSec: 0,
    seed,
    sepX: new Float64Array(128),
    sepY: new Float64Array(128),
    aliVx: new Float64Array(128),
    aliVy: new Float64Array(128),
    aliW: new Float64Array(128),
    cohX: new Float64Array(128),
    cohY: new Float64Array(128),
    cohW: new Float64Array(128),
    neighborCount: new Int32Array(128),
  };

  allocateScratch(state, size);
  // Populate initial neighbor count
  recomputeNeighborCounts(state);
  return state;
}

export function resizePhysicsRect(
  state: PhysicsState,
  nextRect: FlightRect,
  nextStageWidth: number,
  nextStageHeight: number
): void {
  const oldRect = state.rect;
  const oldW = Math.max(1, oldRect.width);
  const oldH = Math.max(1, oldRect.height);
  const newW = Math.max(1, nextRect.width);
  const newH = Math.max(1, nextRect.height);

  state.R = computeR(nextStageWidth, nextStageHeight);
  state.V = computeCruiseSpeed(nextStageWidth);
  state.D = computeCollisionRadius(state.R, newW * newH, state.birds.length);
  state.stageWidth = nextStageWidth;
  state.stageHeight = nextStageHeight;

  for (let i = 0; i < state.birds.length; i++) {
    const b = state.birds[i];
    const nx = clamp(0, (b.p.x - oldRect.x) / oldW, 1);
    const ny = clamp(0, (b.p.y - oldRect.y) / oldH, 1);
    b.p.x = nextRect.x + nx * newW;
    b.p.y = nextRect.y + ny * newH;

    const speed = Math.hypot(b.v.x, b.v.y);
    if (speed > 1e-6) {
      b.v.x = (b.v.x / speed) * state.V;
      b.v.y = (b.v.y / speed) * state.V;
    } else {
      b.v.x = state.V;
      b.v.y = 0;
    }

    if (state.prevPos[i]) {
      state.prevPos[i].x = b.p.x;
      state.prevPos[i].y = b.p.y;
    }
  }

  state.rect = { ...nextRect };
  recomputeNeighborCounts(state);
}

export function resizeFlockSize(state: PhysicsState, nextSize: Size): void {
  const currentSize = state.birds.length;
  if (currentSize === nextSize) return;

  const rng = createSeededRng(state.seed ^ (nextSize * 2654435761) ^ state.tick);

  if (nextSize < currentSize) {
    // Keep focal bird + nearest/lowest-ID survivors by stable ID
    const focal = state.birds.find((b) => b.id === state.focalId) ?? state.birds[0];
    const others = state.birds
      .filter((b) => b.id !== focal.id)
      .sort((a, b) => {
        const da = Math.hypot(a.p.x - focal.p.x, a.p.y - focal.p.y);
        const db = Math.hypot(b.p.x - focal.p.x, b.p.y - focal.p.y);
        return da - db || a.id - b.id;
      });
    const kept = [focal, ...others.slice(0, nextSize - 1)].sort(
      (a, b) => a.id - b.id
    );
    const keptIds = new Set(kept.map((b) => b.id));
    for (const id of Array.from(state.meta.keys())) {
      if (!keptIds.has(id)) state.meta.delete(id);
    }
    state.birds = kept;
    state.focalId = focal.id;
  } else {
    // Grow: keep all survivors, seed additions near existing birds within R
    const usedIds = new Set(state.birds.map((b) => b.id));
    let candidateId = 1;
    const allocId = (): number => {
      while (usedIds.has(candidateId)) candidateId++;
      usedIds.add(candidateId);
      return candidateId++;
    };

    const needed = nextSize - currentSize;
    for (let k = 0; k < needed; k++) {
      const anchor = state.birds[k % state.birds.length];
      const ang = rng.next() * Math.PI * 2;
      const dist = (0.35 + rng.next() * 0.4) * state.R;
      const px = clamp(
        state.rect.x + 16,
        anchor.p.x + Math.cos(ang) * dist,
        state.rect.x + state.rect.width - 16
      );
      const py = clamp(
        state.rect.y + 16,
        anchor.p.y + Math.sin(ang) * dist,
        state.rect.y + state.rect.height - 16
      );
      const baseAngle = Math.atan2(anchor.v.y, anchor.v.x);
      const jitterAngle = baseAngle + (rng.next() - 0.5) * 0.5;
      const f = 1.7 + rng.next() * 0.65;
      const id = allocId();
      state.birds.push({
        id,
        p: { x: px, y: py },
        v: {
          x: Math.cos(jitterAngle) * state.V,
          y: Math.sin(jitterAngle) * state.V,
        },
        depth: makeDepth(rng),
        phase: rng.next() * Math.PI * 2,
        omega: Math.PI * 2 * f,
        roll: 0,
        seen: 0,
        receivedAt: -1,
        hop: -1,
        parent: null,
      });
      state.meta.set(id, makeMeta(id, rng));
    }
  }

  state.D = computeCollisionRadius(
    state.R,
    state.rect.width * state.rect.height,
    state.birds.length
  );
  state.prevPos = state.birds.map((b) => ({ x: b.p.x, y: b.p.y }));
  allocateScratch(state, state.birds.length);
  recomputeNeighborCounts(state);
}

export function recomputeNeighborCounts(state: PhysicsState): void {
  const birds = state.birds;
  const n = birds.length;
  const r2 = state.R * state.R + 1e-6;
  allocateScratch(state, n);
  for (let i = 0; i < n; i++) state.neighborCount[i] = 0;
  for (let i = 0; i < n; i++) {
    const bi = birds[i];
    for (let j = i + 1; j < n; j++) {
      const bj = birds[j];
      const dx = bi.p.x - bj.p.x;
      const dy = bi.p.y - bj.p.y;
      if (dx * dx + dy * dy <= r2) {
        state.neighborCount[i]++;
        state.neighborCount[j]++;
      }
    }
  }
}

export function computeAlignment(birds: readonly Bird[]): number {
  const n = birds.length;
  if (n === 0) return 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    const v = birds[i].v;
    const len = Math.hypot(v.x, v.y);
    if (len > 1e-8) {
      sx += v.x / len;
      sy += v.y / len;
    }
  }
  const mag = Math.hypot(sx / n, sy / n);
  return Math.round(100 * clamp(0, mag, 1));
}

export function getFocalNeighborCount(state: PhysicsState): number {
  for (let i = 0; i < state.birds.length; i++) {
    if (state.birds[i].id === state.focalId) {
      return state.neighborCount[i];
    }
  }
  return 0;
}

function overlapUnit(idA: number, idB: number): Vec {
  // Deterministic opposite unit vector based on pair IDs
  const lo = Math.min(idA, idB);
  const hi = Math.max(idA, idB);
  const h = Math.imul(lo * 374761393 + hi * 668265263, 1274126177) >>> 0;
  const angle = (h / 4294967296) * Math.PI * 2;
  const sign = idA < idB ? 1 : -1;
  return { x: Math.cos(angle) * sign, y: Math.sin(angle) * sign };
}

export function stepPhysics(
  state: PhysicsState,
  input: SteeringInput,
  activeCall: Call | null,
  comms: boolean,
  dt: number
): void {
  const birds = state.birds;
  const n = birds.length;
  if (n === 0) return;

  allocateScratch(state, n);

  // Snapshot previous positions for render interpolation
  if (state.prevPos.length !== n) {
    state.prevPos = birds.map((b) => ({ x: b.p.x, y: b.p.y }));
  } else {
    for (let i = 0; i < n; i++) {
      state.prevPos[i].x = birds[i].p.x;
      state.prevPos[i].y = birds[i].p.y;
    }
  }

  // Ease comms blend over 1.2s
  const targetBlend = comms ? 1 : 0;
  const blendStep = dt / 1.2;
  if (state.commsBlend < targetBlend) {
    state.commsBlend = Math.min(targetBlend, state.commsBlend + blendStep);
  } else if (state.commsBlend > targetBlend) {
    state.commsBlend = Math.max(targetBlend, state.commsBlend - blendStep);
  }

  const bBlend = state.commsBlend;
  const aliGain = 0.35 + (1.65 - 0.35) * bBlend;
  const cohGain = 0.55 + (1.2 - 0.55) * bBlend;
  const effR = state.R * (0.6 + 0.4 * bBlend);
  const effR2 = effR * effR;
  const driftAmp = 0.48 + (0.1 - 0.48) * bBlend;

  const R = state.R;
  const R2 = R * R + 1e-6;
  const D = state.D;
  const D2 = D * D;
  const V = state.V;

  const { sepX, sepY, aliVx, aliVy, aliW, cohX, cohY, cohW, neighborCount } =
    state;

  for (let i = 0; i < n; i++) {
    sepX[i] = 0;
    sepY[i] = 0;
    aliVx[i] = 0;
    aliVy[i] = 0;
    aliW[i] = 0;
    cohX[i] = 0;
    cohY[i] = 0;
    cohW[i] = 0;
    neighborCount[i] = 0;
  }

  // Single unordered pair scan over frozen state (iteration-order independent)
  for (let i = 0; i < n; i++) {
    const bi = birds[i];
    const pix = bi.p.x;
    const piy = bi.p.y;
    const vix = bi.v.x;
    const viy = bi.v.y;

    for (let j = i + 1; j < n; j++) {
      const bj = birds[j];
      const dx = pix - bj.p.x;
      const dy = piy - bj.p.y;
      const d2 = dx * dx + dy * dy;

      if (d2 > R2 && d2 > effR2 && d2 > D2) continue;

      const d = Math.sqrt(d2);

      if (d2 <= R2) {
        neighborCount[i]++;
        neighborCount[j]++;
      }

      if (d2 <= D2) {
        let ux: number;
        let uy: number;
        if (d < 1e-6) {
          const u = overlapUnit(bi.id, bj.id);
          ux = u.x;
          uy = u.y;
        } else {
          ux = dx / d;
          uy = dy / d;
        }
        const tSep = 1 - d / D;
        const wS = tSep * tSep;
        sepX[i] += ux * wS;
        sepY[i] += uy * wS;
        sepX[j] -= ux * wS;
        sepY[j] -= uy * wS;
      }

      if (d2 <= effR2 && effR > 1e-6) {
        const tN = 1 - d / effR;
        const w = tN * tN;
        aliVx[i] += bj.v.x * w;
        aliVy[i] += bj.v.y * w;
        aliW[i] += w;

        aliVx[j] += vix * w;
        aliVy[j] += viy * w;
        aliW[j] += w;

        // Offset from i to j is (-dx, -dy)
        cohX[i] += -dx * w;
        cohY[i] += -dy * w;
        cohW[i] += w;

        cohX[j] += dx * w;
        cohY[j] += dy * w;
        cohW[j] += w;
      }
    }
  }

  const rect = state.rect;
  const margin = Math.min(80, 0.25 * Math.min(rect.width, rect.height));
  const tSec = state.timeSec;
  const tick = state.tick;

  const rollEase = 1 - Math.exp(-dt / 0.16);
  const speedEase = 1 - Math.exp(-dt / 0.8);

  // Compute next state from frozen buffers (writes in-place only after pair scan)
  for (let i = 0; i < n; i++) {
    const b = birds[i];
    const oldVx = b.v.x;
    const oldVy = b.v.y;
    const oldSpeed = Math.hypot(oldVx, oldVy);
    const curUx = oldSpeed > 1e-6 ? oldVx / oldSpeed : 1;
    const curUy = oldSpeed > 1e-6 ? oldVy / oldSpeed : 0;

    // 1. Separation S (clamped magnitude to 1)
    let sx = sepX[i];
    let sy = sepY[i];
    const sMag = Math.hypot(sx, sy);
    if (sMag > 1) {
      sx /= sMag;
      sy /= sMag;
    }

    // 2. Alignment A
    let ax = 0;
    let ay = 0;
    if (aliW[i] > 1e-8) {
      ax = (aliVx[i] / aliW[i] - oldVx) / V;
      ay = (aliVy[i] / aliW[i] - oldVy) / V;
    }

    // 3. Cohesion C
    let cx = 0;
    let cy = 0;
    if (cohW[i] > 1e-8 && R > 1e-6) {
      cx = cohX[i] / cohW[i] / R;
      cy = cohY[i] / cohW[i] / R;
    }

    // 4. Wind + seeded slow heading perturbation
    const m = state.meta.get(b.id);
    const seedPhase = m ? m.seedPhase : (b.id * 1.6180339) % (Math.PI * 2);
    const driftAngle =
      seedPhase + 0.45 * tSec + 0.7 * Math.sin(0.23 * tSec + seedPhase);
    const windX =
      0.16 * Math.sin(b.p.y / 95 + tSec / 4) + driftAmp * Math.cos(driftAngle);
    const windY =
      0.21 * Math.cos(b.p.x / 130 - tSec / 5) + driftAmp * Math.sin(driftAngle);

    // 5. Boundary return
    let retX = 0;
    let retY = 0;
    const distLeft = b.p.x - rect.x;
    const distRight = rect.x + rect.width - b.p.x;
    const distTop = b.p.y - rect.y;
    const distBottom = rect.y + rect.height - b.p.y;

    if (distLeft < margin) {
      const pen = clamp(0, (margin - distLeft) / margin, 1);
      retX += 5 * pen * pen;
    }
    if (distRight < margin) {
      const pen = clamp(0, (margin - distRight) / margin, 1);
      retX -= 5 * pen * pen;
    }
    if (distTop < margin) {
      const pen = clamp(0, (margin - distTop) / margin, 1);
      retY += 5 * pen * pen;
    }
    if (distBottom < margin) {
      const pen = clamp(0, (margin - distBottom) / margin, 1);
      retY -= 5 * pen * pen;
    }

    // 6. Focal steering input (ONLY on focal bird)
    let inX = 0;
    let inY = 0;
    let isGuided = false;
    let targetSpeed = V;

    if (b.id === state.focalId) {
      if (input.keyHeading) {
        inX = 4.0 * (input.keyHeading.x - curUx);
        inY = 4.0 * (input.keyHeading.y - curUy);
        isGuided = true;
        if (input.keyBoost) targetSpeed = 1.35 * V;
      } else if (
        input.pointerWorld &&
        input.pointerMode !== 'none' &&
        input.pointerWeight > 1e-4
      ) {
        const dx = input.pointerWorld.x - b.p.x;
        const dy = input.pointerWorld.y - b.p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) {
          const ramp = clamp(0, (dist - 12) / (80 - 12), 1);
          const smoothRamp = ramp * ramp * (3 - 2 * ramp);
          const gain =
            (input.pointerMode === 'drag' ? 3.4 : 1.7) *
            smoothRamp *
            input.pointerWeight;
          const desUx = dx / dist;
          const desUy = dy / dist;
          inX = gain * (desUx - curUx);
          inY = gain * (desUy - curUy);
          isGuided = gain > 0.1;
        }
      } else if (input.tapTarget && input.tapRemainingSec > 0) {
        const dx = input.tapTarget.x - b.p.x;
        const dy = input.tapTarget.y - b.p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) {
          const ramp = clamp(0, (dist - 12) / 68, 1);
          const gain = 2.4 * ramp * clamp(0, input.tapRemainingSec, 1);
          inX = gain * (dx / dist - curUx);
          inY = gain * (dy / dist - curUy);
          isGuided = true;
        }
      }
    }

    // 7. Message steering (ONLY on unseen-to-seen recipients of activeCall when comms ON)
    let msgX = 0;
    let msgY = 0;
    if (
      comms &&
      activeCall &&
      b.seen === activeCall.id &&
      b.receivedAt >= 0 &&
      b.id !== activeCall.source
    ) {
      const ageSec = (tick - b.receivedAt) / 60;
      if (ageSec >= 0 && ageSec <= 5.0) {
        const decay =
          ageSec <= 1.6 ? 1 : Math.exp(-(ageSec - 1.6) / 0.9);
        const wMsg = 3.2 * decay;
        msgX = wMsg * (activeCall.heading.x - curUx);
        msgY = wMsg * (activeCall.heading.y - curUy);
      }
    }

    // Prioritize collision and edge return over guidance/message in boundary margins
    let extX = inX + msgX;
    let extY = inY + msgY;
    if (distLeft < margin && extX < 0) extX *= clamp(0, distLeft / margin, 1);
    if (distRight < margin && extX > 0) extX *= clamp(0, distRight / margin, 1);
    if (distTop < margin && extY < 0) extY *= clamp(0, distTop / margin, 1);
    if (distBottom < margin && extY > 0) extY *= clamp(0, distBottom / margin, 1);

    let accX = V * (4.8 * sx + aliGain * ax + cohGain * cx + windX + retX + extX);
    let accY = V * (4.8 * sy + aliGain * ay + cohGain * cy + windY + retY + extY);

    // Cap acceleration at 5V
    const accMag = Math.hypot(accX, accY);
    const maxAcc = 5 * V;
    if (accMag > maxAcc && accMag > 1e-8) {
      const s = maxAcc / accMag;
      accX *= s;
      accY *= s;
    }

    // Integrate velocity
    const rawVx = oldVx + accX * dt;
    const rawVy = oldVy + accY * dt;
    const rawSpeed = Math.hypot(rawVx, rawVy);

    // Limit turn rate (2.4 rad/s normal, 3.6 rad/s while guided)
    let newUx = curUx;
    let newUy = curUy;
    if (rawSpeed > 1e-6) {
      const rawUx = rawVx / rawSpeed;
      const rawUy = rawVy / rawSpeed;
      const cross = curUx * rawUy - curUy * rawUx;
      const dot = curUx * rawUx + curUy * rawUy;
      const dTheta = Math.atan2(cross, dot);
      const maxTurn = (isGuided ? 3.6 : 2.4) * dt;
      const clampedTurn = clamp(-maxTurn, dTheta, maxTurn);
      const cosT = Math.cos(clampedTurn);
      const sinT = Math.sin(clampedTurn);
      newUx = curUx * cosT - curUy * sinT;
      newUy = curUx * sinT + curUy * cosT;
    }

    // Relax speed toward cruise speed with 0.8s time constant, clamp [0.65V, 1.45V]
    const relaxedSpeed =
      (rawSpeed > 1e-6 ? rawSpeed : V) +
      (targetSpeed - (rawSpeed > 1e-6 ? rawSpeed : V)) * speedEase;
    const finalSpeed = clamp(0.65 * V, relaxedSpeed, 1.45 * V);

    let newVx = newUx * finalSpeed;
    let newVy = newUy * finalSpeed;

    // Integrate position with numerical boundary guard
    let newPx = b.p.x + newVx * dt;
    let newPy = b.p.y + newVy * dt;

    const minX = rect.x + 2;
    const maxX = rect.x + rect.width - 2;
    const minY = rect.y + 2;
    const maxY = rect.y + rect.height - 2;

    if (newPx < minX) {
      newPx = minX;
      if (newVx < 0) newVx = 0;
    } else if (newPx > maxX) {
      newPx = maxX;
      if (newVx > 0) newVx = 0;
    }
    if (newPy < minY) {
      newPy = minY;
      if (newVy < 0) newVy = 0;
    } else if (newPy > maxY) {
      newPy = maxY;
      if (newVy > 0) newVy = 0;
    }

    // Guard against zero velocity after clamp
    const guardedSpeed = Math.hypot(newVx, newVy);
    if (guardedSpeed < 1e-4) {
      newVx = curUx * V;
      newVy = curUy * V;
    }

    // Signed turn rate & roll easing
    const turnCross = oldVx * newVy - oldVy * newVx;
    const turnDot = oldVx * newVx + oldVy * newVy;
    const signedRate = Math.atan2(turnCross, turnDot) / Math.max(1e-5, dt);
    const targetRoll = clamp(-0.65, 0.28 * signedRate, 0.65);

    b.p.x = newPx;
    b.p.y = newPy;
    b.v.x = newVx;
    b.v.y = newVy;
    b.roll += (targetRoll - b.roll) * rollEase;
    b.phase = (b.phase + b.omega * dt) % (Math.PI * 2);
  }

  state.tick++;
  state.timeSec += dt;
}
