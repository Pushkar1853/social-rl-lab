import { createSeededRng } from './seededRandom';
import { computeSelectionSnapshot } from './selectionMetrics';
import type {
  AgentSnapshot,
  AgentToolLabel,
  ChamberObstacle,
  FormationMode,
  MessageEmission,
  PointerField,
  SelectionSnapshot,
  SwarmTriggerEvent,
} from './swarmTypes';

export type {
  AgentSnapshot,
  AgentToolLabel,
  ChamberObstacle,
  FormationMode,
  MessageEmission,
  PointerField,
  SelectionSnapshot,
  SwarmTriggerEvent,
};

export const CHAMBER_HALF_X = 52;
export const CHAMBER_HALF_Y = 34;
export const CHAMBER_HALF_Z = 68;
const CELL_SIZE = 6;

export function createChamberObstacles(seed = 1337): readonly ChamberObstacle[] {
  const rng = createSeededRng(seed);
  const obstacles: ChamberObstacle[] = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    // Keep hero left-title region and central camera corridor clear
    const ringAngle = (i / count) * Math.PI * 2 + rng.next() * 0.35;
    const dist = 19 + rng.next() * 24;
    const x = Math.cos(ringAngle) * dist * 1.15;
    const y = (rng.next() - 0.5) * 42;
    const z = -42 + (i / count) * 84 + (rng.next() - 0.5) * 10;
    const radius = 2.6 + rng.next() * 2.8;
    obstacles.push({ x, y, z, radius });
  }
  return obstacles;
}

export class SwarmPhysics {
  readonly count: number;
  readonly obstacles: readonly ChamberObstacle[];

  // Typed arrays for hot simulation state
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly acc: Float32Array;
  readonly intensity: Float32Array;
  readonly knowledge: Float32Array; // 0..1
  readonly pulseTime: Float32Array;
  readonly seedArr: Float32Array;
  readonly selectedArr: Float32Array;

  // Metadata per agent
  readonly privateValues: Int16Array;
  readonly inboxUnread: Uint8Array;
  readonly neighborCount: Uint8Array;
  readonly lastToolCode: Uint8Array; // 0=explore, 1=message, 2=read
  readonly cohortMask: Uint8Array;

  private simTime = 0;
  private progress = 0;
  private cohortSize = 4;

  // Communication & formation state
  private communicationEnabled = true;
  private formation: FormationMode = 'free';
  private formationBlend = 0;
  private formationCenterX = 12;
  private formationCenterY = 0;
  private formationCenterZ = -2;
  private readonly formationTargets: Float32Array;
  private readonly formationMask: Uint8Array;
  private formationDirty = true;

  // Selected agent IDs
  private selectedIds: number[] = [];
  private primarySelectedId: number | null = null;

  // Active directed communication links: (fromId * count + toId) -> expirySimTime
  private readonly activeLinks = new Map<number, number>();

  // Event boost envelopes (0..1, smoothly decaying)
  private broadcastBoost = 0;
  private coordinateBoost = 0;
  private scatterBoost = 0;
  private lastAutoCommTime = 0;

  // Camera-aware pointer field with smooth activation/release
  private pointerField: PointerField = {
    enabled: false,
    mode: 'attract',
    x: 0,
    y: 0,
    z: 0,
    radius: 13,
    strength: 5.5,
  };
  private pointerFieldBlend = 0;

  // Spatial hash buckets (recycled to reduce GC pressure)
  private readonly grid = new Map<number, number[]>();
  private readonly bucketPool: number[][] = [];
  private readonly rng = createSeededRng(261108615);

  constructor(count: number, obstacles: readonly ChamberObstacle[]) {
    this.count = count;
    this.obstacles = obstacles;

    this.pos = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.acc = new Float32Array(count * 3);
    this.intensity = new Float32Array(count);
    this.knowledge = new Float32Array(count);
    this.pulseTime = new Float32Array(count);
    this.seedArr = new Float32Array(count);
    this.selectedArr = new Float32Array(count);

    this.privateValues = new Int16Array(count);
    this.inboxUnread = new Uint8Array(count);
    this.neighborCount = new Uint8Array(count);
    this.lastToolCode = new Uint8Array(count);
    this.cohortMask = new Uint8Array(count);

    this.formationTargets = new Float32Array(count * 3);
    this.formationMask = new Uint8Array(count);

    this.initializeAgents();
  }

  private initializeAgents(): void {
    const rng = createSeededRng(2026);
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const angle = rng.next() * Math.PI * 2;
      const radius = 8 + Math.pow(rng.next(), 0.72) * 38;
      let x = Math.cos(angle) * radius + 8;
      if (x < -14 && rng.next() < 0.55) {
        x = Math.abs(x) * 0.75 + 6;
      }
      const y = (rng.next() - 0.5) * 44;
      const z = (rng.next() - 0.5) * 86 - 6;

      this.pos[i3] = Math.max(-CHAMBER_HALF_X + 4, Math.min(CHAMBER_HALF_X - 4, x));
      this.pos[i3 + 1] = Math.max(-CHAMBER_HALF_Y + 4, Math.min(CHAMBER_HALF_Y - 4, y));
      this.pos[i3 + 2] = Math.max(-CHAMBER_HALF_Z + 6, Math.min(CHAMBER_HALF_Z - 6, z));

      this.vel[i3] = (rng.next() - 0.5) * 4.8;
      this.vel[i3 + 1] = (rng.next() - 0.5) * 3.6;
      this.vel[i3 + 2] = (rng.next() - 0.5) * 4.8;

      this.intensity[i] = 0.42 + rng.next() * 0.35;
      this.knowledge[i] = i < 4 ? 0.25 : 0.1 + rng.next() * 0.18;
      this.pulseTime[i] = -10;
      this.seedArr[i] = rng.next();
      this.privateValues[i] = rng.int(1, 99);
      this.inboxUnread[i] = 0;
      this.lastToolCode[i] = 0;
      this.cohortMask[i] = i < 4 ? 1 : 0;
    }

    // Place the first 4 cohort agents in clear, legible foreground-midground positions
    const cohortStarts = [
      [10, 8, 12],
      [24, -4, 4],
      [6, -10, -4],
      [20, 11, -10],
    ];
    for (let i = 0; i < Math.min(4, this.count); i++) {
      const i3 = i * 3;
      this.pos[i3] = cohortStarts[i][0];
      this.pos[i3 + 1] = cohortStarts[i][1];
      this.pos[i3 + 2] = cohortStarts[i][2];
    }
  }

  getSimTime(): number {
    return this.simTime;
  }

  getCohortSize(): number {
    return this.cohortSize;
  }

  isCommunicationEnabled(): boolean {
    return this.communicationEnabled;
  }

  getFormation(): FormationMode {
    return this.formation;
  }

  getSelectedIds(): readonly number[] {
    return this.selectedIds;
  }

  getPrimarySelectedId(): number | null {
    return this.primarySelectedId;
  }

  setCommunicationEnabled(enabled: boolean): void {
    if (this.communicationEnabled === enabled) return;
    this.communicationEnabled = enabled;
    if (!enabled) {
      this.activeLinks.clear();
      this.broadcastBoost = 0;
    } else {
      // Reset scheduling baseline to avoid replaying accumulated backlog
      this.lastAutoCommTime = this.simTime;
    }
  }

  setFormation(mode: FormationMode): void {
    if (this.formation === mode) return;
    this.formation = mode;
    this.formationDirty = true;
    if (mode === 'free') {
      this.formationBlend = 0;
    } else {
      this.anchorFormationCenter();
      this.rebuildFormationTargets();
    }
  }

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(1, progress));
    let nextCohort = 4;
    if (this.progress >= 0.8) {
      const t = (this.progress - 0.8) / 0.2;
      if (t < 0.25) nextCohort = 4;
      else if (t < 0.5) nextCohort = 6;
      else if (t < 0.72) nextCohort = 8;
      else if (t < 0.88) nextCohort = 12;
      else nextCohort = 16;
    }
    const clamped = Math.min(nextCohort, this.count);
    if (clamped !== this.cohortSize) {
      this.cohortSize = clamped;
      for (let i = 0; i < this.count; i++) {
        this.cohortMask[i] = i < this.cohortSize ? 1 : 0;
      }
      if (this.formation !== 'free' && this.selectedIds.length === 0) {
        this.formationDirty = true;
      }
    }
  }

  setSelectedAgents(ids: readonly number[], primaryId?: number | null): void {
    this.selectedArr.fill(0);
    const deduped: number[] = [];
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k];
      if (Number.isInteger(id) && id >= 0 && id < this.count && this.selectedArr[id] === 0) {
        this.selectedArr[id] = 1;
        deduped.push(id);
      }
    }
    this.selectedIds = deduped;
    if (deduped.length === 0) {
      this.primarySelectedId = null;
    } else if (primaryId !== undefined && primaryId !== null && this.selectedArr[primaryId] === 1) {
      this.primarySelectedId = primaryId;
    } else {
      this.primarySelectedId = deduped[0];
    }

    if (this.formation !== 'free') {
      this.formationDirty = true;
    }
  }

  setSelectedAgent(id: number | null): void {
    this.setSelectedAgents(id === null ? [] : [id], id);
  }

  setPointerField(field: PointerField): void {
    this.pointerField = field;
  }

  getInteractionFocus(out: { x: number; y: number; z: number }): boolean {
    if (this.selectedIds.length > 0) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let i = 0; i < this.selectedIds.length; i++) {
        const i3 = this.selectedIds[i] * 3;
        x += this.pos[i3];
        y += this.pos[i3 + 1];
        z += this.pos[i3 + 2];
      }
      const inv = 1 / this.selectedIds.length;
      out.x = x * inv;
      out.y = y * inv;
      out.z = z * inv;
      return true;
    }
    if (this.cohortSize > 0) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let i = 0; i < this.cohortSize; i++) {
        const i3 = i * 3;
        x += this.pos[i3];
        y += this.pos[i3 + 1];
        z += this.pos[i3 + 2];
      }
      const inv = 1 / this.cohortSize;
      out.x = x * inv;
      out.y = y * inv;
      out.z = z * inv;
      return true;
    }
    return false;
  }

  private anchorFormationCenter(): void {
    const focus = { x: 10, y: 0, z: -2 };
    if (this.getInteractionFocus(focus)) {
      this.formationCenterX = Math.max(-24, Math.min(28, focus.x));
      this.formationCenterY = Math.max(-14, Math.min(14, focus.y));
      this.formationCenterZ = Math.max(-28, Math.min(18, focus.z));
    }
  }

  private rebuildFormationTargets(): void {
    this.formationMask.fill(0);
    this.formationDirty = false;
    if (this.formation === 'free') return;

    // Apply to selected agents when selection is nonempty; else active cohort
    const members: number[] = [];
    if (this.selectedIds.length > 0) {
      for (let i = 0; i < this.selectedIds.length; i++) {
        members.push(this.selectedIds[i]);
      }
    } else {
      for (let i = 0; i < this.cohortSize; i++) {
        members.push(i);
      }
    }
    const n = members.length;
    if (n === 0) return;

    const cx = this.formationCenterX;
    const cy = this.formationCenterY;
    const cz = this.formationCenterZ;

    if (this.formation === 'ring') {
      const radius = Math.max(5.5, Math.min(18, n * 0.72));
      for (let k = 0; k < n; k++) {
        const id = members[k];
        this.formationMask[id] = 1;
        const theta = (2 * Math.PI * k) / n;
        const i3 = id * 3;
        this.formationTargets[i3] = cx + radius * Math.cos(theta);
        this.formationTargets[i3 + 1] = cy;
        this.formationTargets[i3 + 2] = cz + radius * Math.sin(theta);
      }
    } else if (this.formation === 'sphere') {
      const radius = Math.max(5.5, Math.min(16, Math.sqrt(n) * 2.5));
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let k = 0; k < n; k++) {
        const id = members[k];
        this.formationMask[id] = 1;
        const y = n === 1 ? 0 : 1 - (2 * (k + 0.5)) / n;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = k * goldenAngle;
        const i3 = id * 3;
        this.formationTargets[i3] = cx + radius * r * Math.cos(theta);
        this.formationTargets[i3 + 1] = cy + radius * y;
        this.formationTargets[i3 + 2] = cz + radius * r * Math.sin(theta);
      }
    } else if (this.formation === 'grid') {
      const side = Math.max(1, Math.ceil(Math.cbrt(n)));
      const spacing = 3.2;
      const half = (side - 1) * 0.5;
      for (let k = 0; k < n; k++) {
        const id = members[k];
        this.formationMask[id] = 1;
        const gx = k % side;
        const gy = Math.floor(k / side) % side;
        const gz = Math.floor(k / (side * side));
        const i3 = id * 3;
        this.formationTargets[i3] = cx + (gx - half) * spacing;
        this.formationTargets[i3 + 1] = cy + (gy - half) * spacing;
        this.formationTargets[i3 + 2] = cz + (gz - half) * spacing;
      }
    }
  }

  private recordLink(fromId: number, toId: number, duration: number): void {
    const key = fromId * this.count + toId;
    this.activeLinks.set(key, this.simTime + duration);
  }

  private findNearestCohortRecipients(
    sender: number,
    maxCount: number
  ): number[] {
    const s3 = sender * 3;
    const sx = this.pos[s3];
    const sy = this.pos[s3 + 1];
    const sz = this.pos[s3 + 2];

    const candidates: Array<{ id: number; d2: number }> = [];
    for (let j = 0; j < this.cohortSize; j++) {
      if (j === sender) continue;
      const j3 = j * 3;
      const dx = this.pos[j3] - sx;
      const dy = this.pos[j3 + 1] - sy;
      const dz = this.pos[j3 + 2] - sz;
      candidates.push({ id: j, d2: dx * dx + dy * dy + dz * dz });
    }
    candidates.sort((a, b) => (a.d2 !== b.d2 ? a.d2 - b.d2 : a.id - b.id));
    const result: number[] = [];
    const limit = Math.min(maxCount, candidates.length);
    for (let k = 0; k < limit; k++) {
      result.push(candidates[k].id);
    }
    return result;
  }

  trigger(
    event: SwarmTriggerEvent,
    emitMessage: (msg: MessageEmission) => void
  ): void {
    if (event === 'broadcast') {
      if (!this.communicationEnabled) return;
      this.broadcastBoost = 1.0;
      const emitters = Math.min(16, this.count);
      for (let s = 0; s < emitters; s++) {
        const sender =
          s < this.cohortSize ? s : this.rng.int(0, this.count - 1);
        this.pulseTime[sender] = this.simTime;
        this.lastToolCode[sender] = 1;
        this.intensity[sender] = 1.0;
        const s3 = sender * 3;
        const recipients = 3;
        for (let r = 0; r < recipients; r++) {
          const target =
            (sender + 1 + this.rng.int(0, Math.min(24, this.count - 2))) %
            this.count;
          if (target === sender) continue;
          const t3 = target * 3;
          this.inboxUnread[target] = Math.min(9, this.inboxUnread[target] + 1);
          this.knowledge[target] = Math.min(1, this.knowledge[target] + 0.2);
          const duration = 0.45 + this.rng.next() * 0.28;
          // Stagger broadcast emissions by 15-35ms for individual packet readability
          const stagger = r * 0.024 + (s % 4) * 0.015;
          this.recordLink(sender, target, duration + stagger);
          emitMessage({
            fromId: sender,
            toId: target,
            fromX: this.pos[s3],
            fromY: this.pos[s3 + 1],
            fromZ: this.pos[s3 + 2],
            toX: this.pos[t3],
            toY: this.pos[t3 + 1],
            toZ: this.pos[t3 + 2],
            colorType: 0,
            duration,
            kind: 'broadcast',
            strength: 1.35,
            simTime: this.simTime + stagger,
          });
        }
      }
    } else if (event === 'coordinate') {
      this.coordinateBoost = 1.0;
      if (this.communicationEnabled) {
        for (let i = 0; i < this.count; i++) {
          if (this.inboxUnread[i] > 0) {
            this.inboxUnread[i] = Math.max(0, this.inboxUnread[i] - 1);
            this.lastToolCode[i] = 2;
            this.knowledge[i] = Math.min(1, this.knowledge[i] + 0.28);
          } else if (i < this.cohortSize) {
            this.knowledge[i] = Math.min(1, this.knowledge[i] + 0.35);
            this.lastToolCode[i] = 2;
          }
          this.intensity[i] = Math.min(1, this.intensity[i] + 0.25);
        }
        // Emit crisp peer sync arcs within cohort
        for (let i = 0; i < this.cohortSize; i++) {
          const next = (i + 1) % this.cohortSize;
          if (next === i) continue;
          const a3 = i * 3;
          const b3 = next * 3;
          this.pulseTime[i] = this.simTime;
          const duration = 0.65;
          this.recordLink(i, next, duration);
          emitMessage({
            fromId: i,
            toId: next,
            fromX: this.pos[a3],
            fromY: this.pos[a3 + 1],
            fromZ: this.pos[a3 + 2],
            toX: this.pos[b3],
            toY: this.pos[b3 + 1],
            toZ: this.pos[b3 + 2],
            colorType: 1,
            duration,
            kind: 'coordinate',
            strength: 1.15,
            simTime: this.simTime,
          });
        }
      }
    } else if (event === 'scatter') {
      this.scatterBoost = 1.0;
      // Scatter releases active formation steering
      this.formation = 'free';
      this.formationBlend = 0;
      this.formationMask.fill(0);

      for (let i = 0; i < this.count; i++) {
        const i3 = i * 3;
        const dx = this.pos[i3] - 6;
        const dy = this.pos[i3 + 1];
        const dz = this.pos[i3 + 2] + 4;
        const len = Math.hypot(dx, dy, dz) || 1;
        const impulse = 5.5 + this.rng.next() * 5.0;
        this.vel[i3] += (dx / len) * impulse + (this.rng.next() - 0.5) * 4;
        this.vel[i3 + 1] += (dy / len) * impulse + (this.rng.next() - 0.5) * 4;
        this.vel[i3 + 2] += (dz / len) * impulse + (this.rng.next() - 0.5) * 4;
        this.lastToolCode[i] = 0;
        this.knowledge[i] = Math.max(0.15, this.knowledge[i] * 0.65);
      }
    }
  }

  private hashCell(cx: number, cy: number, cz: number): number {
    return ((cx + 64) << 14) | ((cy + 64) << 7) | (cz + 64);
  }

  step(dt: number, emitMessage: (msg: MessageEmission) => void): void {
    this.simTime += dt;
    this.broadcastBoost = Math.max(0, this.broadcastBoost - dt * 0.38);
    this.coordinateBoost = Math.max(0, this.coordinateBoost - dt * 0.25);
    this.scatterBoost = Math.max(0, this.scatterBoost - dt * 0.45);

    // Expire completed communication links
    if (this.activeLinks.size > 0) {
      this.activeLinks.forEach((expiry, key) => {
        if (expiry < this.simTime) {
          this.activeLinks.delete(key);
        }
      });
    }

    // Smooth pointer field envelope
    const targetFieldBlend = this.pointerField.enabled ? 1 : 0;
    const fieldTau = this.pointerField.enabled
      ? this.pointerField.mode === 'attract'
        ? 0.12
        : 0.09
      : 0.18;
    this.pointerFieldBlend +=
      (targetFieldBlend - this.pointerFieldBlend) *
      (1 - Math.exp(-dt / fieldTau));

    // Smooth formation blend
    if (this.formation !== 'free') {
      if (this.formationDirty) {
        this.rebuildFormationTargets();
      }
      this.formationBlend = Math.min(1, this.formationBlend + dt / 0.75);
    } else {
      this.formationBlend = Math.max(0, this.formationBlend - dt / 0.45);
    }

    // Chapter-driven local rule weights
    const p = this.progress;
    const alignWeight =
      0.22 +
      Math.max(0, Math.min(1, (p - 0.3) / 0.5)) * 0.52 +
      this.coordinateBoost * 0.65 -
      this.scatterBoost * 0.25;
    const cohesionWeight =
      0.1 +
      Math.max(0, Math.min(1, (p - 0.45) / 0.35)) * 0.28 +
      this.coordinateBoost * 0.35 -
      this.scatterBoost * 0.15;
    const separationWeight = 1.45 + this.scatterBoost * 0.9;
    const exploreWeight =
      0.72 + this.scatterBoost * 0.85 - this.coordinateBoost * 0.2;

    // Rebuild spatial hash (recycling bucket arrays)
    this.grid.forEach((bucket) => {
      bucket.length = 0;
      this.bucketPool.push(bucket);
    });
    this.grid.clear();

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const cx = Math.floor(this.pos[i3] / CELL_SIZE);
      const cy = Math.floor(this.pos[i3 + 1] / CELL_SIZE);
      const cz = Math.floor(this.pos[i3 + 2] / CELL_SIZE);
      const key = this.hashCell(cx, cy, cz);
      let bucket = this.grid.get(key);
      if (!bucket) {
        bucket = this.bucketPool.pop() ?? [];
        this.grid.set(key, bucket);
      }
      bucket.push(i);
    }

    const maxSpeed = 6.6 + this.scatterBoost * 4.5;
    const baseMinSpeed = 1.45;
    const field = this.pointerField;
    const fieldActive = this.pointerFieldBlend > 0.01;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const px = this.pos[i3];
      const py = this.pos[i3 + 1];
      const pz = this.pos[i3 + 2];
      const vx = this.vel[i3];
      const vy = this.vel[i3 + 1];
      const vz = this.vel[i3 + 2];

      const cx = Math.floor(px / CELL_SIZE);
      const cy = Math.floor(py / CELL_SIZE);
      const cz = Math.floor(pz / CELL_SIZE);

      let sepX = 0;
      let sepY = 0;
      let sepZ = 0;
      let aliX = 0;
      let aliY = 0;
      let aliZ = 0;
      let cohX = 0;
      let cohY = 0;
      let cohZ = 0;
      let found = 0;

      for (let ox = -1; ox <= 1 && found < 9; ox++) {
        for (let oy = -1; oy <= 1 && found < 9; oy++) {
          for (let oz = -1; oz <= 1 && found < 9; oz++) {
            const bucket = this.grid.get(
              this.hashCell(cx + ox, cy + oy, cz + oz)
            );
            if (!bucket) continue;
            for (let b = 0; b < bucket.length && found < 9; b++) {
              const j = bucket[b];
              if (j === i) continue;
              const j3 = j * 3;
              const dx = px - this.pos[j3];
              const dy = py - this.pos[j3 + 1];
              const dz = pz - this.pos[j3 + 2];
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 > 0.0001 && d2 < 96) {
                found++;
                const invD = 1 / Math.sqrt(d2);
                if (d2 < 18) {
                  const push = (4.2 - Math.sqrt(d2)) * invD;
                  sepX += dx * push;
                  sepY += dy * push;
                  sepZ += dz * push;
                }
                aliX += this.vel[j3];
                aliY += this.vel[j3 + 1];
                aliZ += this.vel[j3 + 2];
                cohX += this.pos[j3];
                cohY += this.pos[j3 + 1];
                cohZ += this.pos[j3 + 2];
              }
            }
          }
        }
      }

      this.neighborCount[i] = found;

      const inFormation =
        this.formation !== 'free' &&
        this.formationMask[i] === 1 &&
        this.formationBlend > 0.01;
      const flockScale = inFormation ? 1 - this.formationBlend * 0.72 : 1;

      let ax = sepX * separationWeight;
      let ay = sepY * separationWeight;
      let az = sepZ * separationWeight;

      if (found > 0) {
        const inv = 1 / found;
        ax += (aliX * inv - vx) * alignWeight * flockScale;
        ay += (aliY * inv - vy) * alignWeight * flockScale;
        az += (aliZ * inv - vz) * alignWeight * flockScale;
        ax += (cohX * inv - px) * cohesionWeight * 0.28 * flockScale;
        ay += (cohY * inv - py) * cohesionWeight * 0.28 * flockScale;
        az += (cohZ * inv - pz) * cohesionWeight * 0.28 * flockScale;
      }

      // Independent exploration curl
      const s = this.seedArr[i] * 6.28318;
      const t = this.simTime * 0.45 + s;
      ax += Math.sin(t + py * 0.07) * exploreWeight * flockScale;
      ay += Math.cos(t * 0.85 + pz * 0.06) * exploreWeight * 0.8 * flockScale;
      az += Math.sin(t * 0.72 + px * 0.05) * exploreWeight * flockScale;

      // Damped spring formation steering
      if (inFormation) {
        const tx = this.formationTargets[i3];
        const ty = this.formationTargets[i3 + 1];
        const tz = this.formationTargets[i3 + 2];
        const stiffness = 0.9;
        const damping = 1.25;
        let fx = (tx - px) * stiffness - vx * damping;
        let fy = (ty - py) * stiffness - vy * damping;
        let fz = (tz - pz) * stiffness - vz * damping;
        const fMag = Math.hypot(fx, fy, fz);
        const maxFormAcc = 6.0;
        if (fMag > maxFormAcc) {
          const sc = maxFormAcc / fMag;
          fx *= sc;
          fy *= sc;
          fz *= sc;
        }
        ax += fx * this.formationBlend;
        ay += fy * this.formationBlend;
        az += fz * this.formationBlend;
      }

      // Obstacle avoidance (always high priority)
      for (let k = 0; k < this.obstacles.length; k++) {
        const ob = this.obstacles[k];
        const dx = px - ob.x;
        const dy = py - ob.y;
        const dz = pz - ob.z;
        const avoidR = ob.radius + 4.5;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < avoidR * avoidR && d2 > 0.001) {
          const d = Math.sqrt(d2);
          const f = ((avoidR - d) / avoidR) * 10.5;
          ax += (dx / d) * f;
          ay += (dy / d) * f;
          az += (dz / d) * f;
        }
      }

      // Soft chamber boundary return
      if (px > CHAMBER_HALF_X - 8) ax -= (px - (CHAMBER_HALF_X - 8)) * 0.55;
      else if (px < -CHAMBER_HALF_X + 8)
        ax -= (px - (-CHAMBER_HALF_X + 8)) * 0.55;

      if (py > CHAMBER_HALF_Y - 6) ay -= (py - (CHAMBER_HALF_Y - 6)) * 0.6;
      else if (py < -CHAMBER_HALF_Y + 6)
        ay -= (py - (-CHAMBER_HALF_Y + 6)) * 0.6;

      if (pz > CHAMBER_HALF_Z - 12) az -= (pz - (CHAMBER_HALF_Z - 12)) * 0.55;
      else if (pz < -CHAMBER_HALF_Z + 12)
        az -= (pz - (-CHAMBER_HALF_Z + 12)) * 0.55;

      // Explicit camera-aware cursor gravity / repulsion field
      if (fieldActive) {
        const dx = field.x - px;
        const dy = field.y - py;
        const dz = field.z - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        const distance = Math.sqrt(d2);
        if (distance < field.radius && distance > 0.001) {
          const u = 1 - distance / field.radius;
          const falloff = u * u * (3 - 2 * u);
          const dir = field.mode === 'attract' ? 1 : -1;
          const mag =
            (dir * field.strength * falloff * this.pointerFieldBlend) /
            Math.max(distance, 0.6);
          ax += dx * mag;
          ay += dy * mag;
          az += dz * mag;
        }
      }

      this.acc[i3] = ax;
      this.acc[i3 + 1] = ay;
      this.acc[i3 + 2] = az;

      // Update knowledge ONLY when communication is enabled (preserve locally held knowledge when off)
      const isCohort = this.cohortMask[i] === 1;
      if (this.communicationEnabled) {
        let targetKnowledge = 0.16;
        if (isCohort) {
          if (p < 0.2) targetKnowledge = 0.25;
          else if (p < 0.4) targetKnowledge = 0.45;
          else if (p < 0.6) targetKnowledge = 0.72;
          else if (p < 0.8) targetKnowledge = 1.0;
          else {
            targetKnowledge = i < 4 ? 0.82 : i % 3 === 0 ? 0.35 : 0.62;
          }
        } else {
          targetKnowledge = 0.14 + this.coordinateBoost * 0.45 + p * 0.18;
        }
        this.knowledge[i] +=
          (targetKnowledge - this.knowledge[i]) * Math.min(1, dt * 1.4);
      }

      const targetIntensity = isCohort
        ? 0.92 + (p >= 0.6 && p < 0.8 ? 0.08 : 0)
        : 0.36 + this.broadcastBoost * 0.35 + this.coordinateBoost * 0.25;
      this.intensity[i] +=
        (targetIntensity - this.intensity[i]) * Math.min(1, dt * 2.2);
    }

    // Integrate positions & clamp speeds
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      let vx = this.vel[i3] + this.acc[i3] * dt;
      let vy = this.vel[i3 + 1] + this.acc[i3 + 1] * dt;
      let vz = this.vel[i3 + 2] + this.acc[i3 + 2] * dt;

      const settledInFormation =
        this.formation !== 'free' &&
        this.formationMask[i] === 1 &&
        this.formationBlend > 0.3;
      const minSpeed = settledInFormation ? 0.18 : baseMinSpeed;

      const sp = Math.hypot(vx, vy, vz);
      if (sp > maxSpeed) {
        const sc = maxSpeed / sp;
        vx *= sc;
        vy *= sc;
        vz *= sc;
      } else if (sp < minSpeed && sp > 0.0001) {
        const sc = minSpeed / sp;
        vx *= sc;
        vy *= sc;
        vz *= sc;
      }

      this.vel[i3] = vx;
      this.vel[i3 + 1] = vy;
      this.vel[i3 + 2] = vz;

      this.pos[i3] += vx * dt;
      this.pos[i3 + 1] += vy * dt;
      this.pos[i3 + 2] += vz * dt;
    }

    // Chapter-driven autonomous communication packets (gated by communicationEnabled)
    if (!this.communicationEnabled) return;

    const commInterval =
      p < 0.2
        ? this.broadcastBoost > 0.1
          ? 0.35
          : 999
        : p < 0.4
        ? 0.85
        : p < 0.6
        ? 0.42
        : p < 0.8
        ? 0.55
        : 0.22;

    if (this.simTime - this.lastAutoCommTime >= commInterval) {
      this.lastAutoCommTime = this.simTime;
      const sender = this.rng.int(0, this.cohortSize - 1);
      const s3 = sender * 3;
      this.pulseTime[sender] = this.simTime;
      this.lastToolCode[sender] = 1;

      const fanout =
        p < 0.4 ? 1 : p < 0.6 ? Math.min(3, this.cohortSize - 1) : 2;
      const recipients = this.findNearestCohortRecipients(sender, fanout);

      for (let f = 0; f < recipients.length; f++) {
        const target = recipients[f];
        const t3 = target * 3;
        this.inboxUnread[target] = Math.min(9, this.inboxUnread[target] + 1);
        const colorType: 0 | 1 | 2 =
          p >= 0.6 && p < 0.8
            ? 1
            : p >= 0.85 && this.rng.next() < 0.32
            ? 2
            : 0;
        const duration =
          colorType === 1
            ? 0.6 + this.rng.next() * 0.25
            : 0.65 + this.rng.next() * 0.3;
        const kind =
          p >= 0.4 && p < 0.6
            ? 'broadcast'
            : colorType === 1
            ? 'coordinate'
            : 'direct';
        const strength =
          kind === 'broadcast' ? 1.3 : kind === 'coordinate' ? 1.15 : 1.0;
        const stagger = kind === 'broadcast' ? f * 0.025 : 0;

        this.recordLink(sender, target, duration + stagger);
        emitMessage({
          fromId: sender,
          toId: target,
          fromX: this.pos[s3],
          fromY: this.pos[s3 + 1],
          fromZ: this.pos[s3 + 2],
          toX: this.pos[t3],
          toY: this.pos[t3 + 1],
          toZ: this.pos[t3 + 2],
          colorType,
          duration,
          kind,
          strength,
          simTime: this.simTime + stagger,
        });
      }
    }
  }

  getAgentSnapshot(id: number): AgentSnapshot {
    const safeId = Math.max(0, Math.min(this.count - 1, id));
    const i3 = safeId * 3;
    const speed = Math.hypot(
      this.vel[i3],
      this.vel[i3 + 1],
      this.vel[i3 + 2]
    );
    const kCount = Math.max(
      1,
      Math.min(
        this.cohortSize,
        Math.round(this.knowledge[safeId] * this.cohortSize)
      )
    );
    const toolCode = this.lastToolCode[safeId];
    const lastTool: AgentToolLabel =
      toolCode === 1
        ? 'message(to, text)'
        : toolCode === 2
        ? 'read_messages()'
        : 'explore()';

    let incidentLinks = 0;
    if (this.communicationEnabled) {
      this.activeLinks.forEach((expiry, key) => {
        if (expiry < this.simTime) return;
        const fromId = Math.floor(key / this.count);
        const toId = key - fromId * this.count;
        if (fromId === safeId || toId === safeId) {
          incidentLinks++;
        }
      });
    }

    return {
      id: safeId,
      privateValue: this.privateValues[safeId],
      knowledgeCount: kCount,
      cohortSize: this.cohortSize,
      inboxUnread: this.inboxUnread[safeId],
      lastTool,
      speed,
      localNeighbors: this.neighborCount[safeId],
      activeLinks: incidentLinks,
      isCohort: this.cohortMask[safeId] === 1,
      communicationEnabled: this.communicationEnabled,
    };
  }

  getSelectionSnapshot(): SelectionSnapshot {
    return computeSelectionSnapshot(
      this.selectedIds,
      this.primarySelectedId,
      this.pos,
      this.vel,
      this.cohortMask,
      this.count,
      this.activeLinks,
      this.simTime,
      this.communicationEnabled
    );
  }
}
