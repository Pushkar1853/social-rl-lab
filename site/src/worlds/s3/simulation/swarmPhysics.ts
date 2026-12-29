import { createSeededRng } from './seededRandom';

export type SwarmTriggerEvent = 'broadcast' | 'coordinate' | 'scatter';
export type AgentToolLabel = 'message(to, text)' | 'read_messages()' | 'explore()';

export interface ChamberObstacle {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
}

export interface AgentSnapshot {
  readonly id: number;
  readonly privateValue: number;
  readonly knowledgeCount: number;
  readonly cohortSize: number;
  readonly inboxUnread: number;
  readonly lastTool: AgentToolLabel;
  readonly speed: number;
  readonly localNeighbors: number;
  readonly isCohort: boolean;
}

export interface MessageEmission {
  readonly fromX: number;
  readonly fromY: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toY: number;
  readonly toZ: number;
  readonly colorType: 0 | 1 | 2; // 0 = cyan, 1 = mint, 2 = amber
  readonly duration: number;
}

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

  // Event boost envelopes (0..1, smoothly decaying)
  private broadcastBoost = 0;
  private coordinateBoost = 0;
  private scatterBoost = 0;
  private lastAutoCommTime = 0;

  // Pointer field in world space
  private pointerActive = false;
  private pointerDown = false;
  private pointerX = 0;
  private pointerY = 0;
  private pointerZ = 0;
  private pointerSpeed = 0;

  // Spatial hash buckets
  private readonly grid = new Map<number, number[]>();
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

    this.initializeAgents();
  }

  private initializeAgents(): void {
    const rng = createSeededRng(2026);
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      // Bias slightly rightward in the opening view to preserve negative space around left hero typography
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

      const vx = (rng.next() - 0.5) * 4.8;
      const vy = (rng.next() - 0.5) * 3.6;
      const vz = (rng.next() - 0.5) * 4.8;
      this.vel[i3] = vx;
      this.vel[i3 + 1] = vy;
      this.vel[i3 + 2] = vz;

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

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(1, progress));
    // Highlighted cohort grows in Beat 05 (progress 0.8 -> 1.0): 4 -> 6 -> 8 -> 12 -> 16
    let nextCohort = 4;
    if (this.progress >= 0.8) {
      const t = (this.progress - 0.8) / 0.2;
      if (t < 0.25) nextCohort = 4;
      else if (t < 0.5) nextCohort = 6;
      else if (t < 0.72) nextCohort = 8;
      else if (t < 0.88) nextCohort = 12;
      else nextCohort = 16;
    }
    this.cohortSize = Math.min(nextCohort, this.count);
    for (let i = 0; i < this.count; i++) {
      this.cohortMask[i] = i < this.cohortSize ? 1 : 0;
    }
  }

  setSelectedAgent(id: number | null): void {
    this.selectedArr.fill(0);
    if (id !== null && id >= 0 && id < this.count) {
      this.selectedArr[id] = 1;
    }
  }

  setPointerField(
    active: boolean,
    down: boolean,
    x: number,
    y: number,
    z: number,
    speed: number
  ): void {
    this.pointerActive = active;
    this.pointerDown = down;
    this.pointerX = x;
    this.pointerY = y;
    this.pointerZ = z;
    this.pointerSpeed = speed;
  }

  trigger(
    event: SwarmTriggerEvent,
    emitMessage: (msg: MessageEmission) => void
  ): void {
    if (event === 'broadcast') {
      this.broadcastBoost = 1.0;
      const emitters = Math.min(16, this.count);
      for (let s = 0; s < emitters; s++) {
        const sender = s < this.cohortSize ? s : this.rng.int(0, this.count - 1);
        this.pulseTime[sender] = this.simTime;
        this.lastToolCode[sender] = 1;
        this.intensity[sender] = 1.0;
        const s3 = sender * 3;
        // Sample recipient arcs while delivering to simulation state
        const recipients = 3;
        for (let r = 0; r < recipients; r++) {
          const target = (sender + 1 + this.rng.int(0, Math.min(24, this.count - 2))) % this.count;
          const t3 = target * 3;
          this.inboxUnread[target] = Math.min(9, this.inboxUnread[target] + 1);
          this.knowledge[target] = Math.min(1, this.knowledge[target] + 0.2);
          emitMessage({
            fromX: this.pos[s3],
            fromY: this.pos[s3 + 1],
            fromZ: this.pos[s3 + 2],
            toX: this.pos[t3],
            toY: this.pos[t3 + 1],
            toZ: this.pos[t3 + 2],
            colorType: 0,
            duration: 0.55 + this.rng.next() * 0.45,
          });
        }
      }
    } else if (event === 'coordinate') {
      this.coordinateBoost = 1.0;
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
        const a3 = i * 3;
        const b3 = next * 3;
        this.pulseTime[i] = this.simTime;
        emitMessage({
          fromX: this.pos[a3],
          fromY: this.pos[a3 + 1],
          fromZ: this.pos[a3 + 2],
          toX: this.pos[b3],
          toY: this.pos[b3 + 1],
          toZ: this.pos[b3 + 2],
          colorType: 1,
          duration: 0.65,
        });
      }
    } else if (event === 'scatter') {
      this.scatterBoost = 1.0;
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

    // Chapter-driven local rule weights (no global leader / no formation controller)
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
    const exploreWeight = 0.72 + this.scatterBoost * 0.85 - this.coordinateBoost * 0.2;

    // Rebuild spatial hash
    this.grid.clear();
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const cx = Math.floor(this.pos[i3] / CELL_SIZE);
      const cy = Math.floor(this.pos[i3 + 1] / CELL_SIZE);
      const cz = Math.floor(this.pos[i3 + 2] / CELL_SIZE);
      const key = this.hashCell(cx, cy, cz);
      let bucket = this.grid.get(key);
      if (!bucket) {
        bucket = [];
        this.grid.set(key, bucket);
      }
      bucket.push(i);
    }

    const maxSpeed = 6.6 + this.scatterBoost * 4.5;
    const minSpeed = 1.45;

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

      let sepX = 0, sepY = 0, sepZ = 0;
      let aliX = 0, aliY = 0, aliZ = 0;
      let cohX = 0, cohY = 0, cohZ = 0;
      let found = 0;

      // Inspect 27 neighboring cells, capped at nearest ~8 neighbors
      for (let ox = -1; ox <= 1 && found < 9; ox++) {
        for (let oy = -1; oy <= 1 && found < 9; oy++) {
          for (let oz = -1; oz <= 1 && found < 9; oz++) {
            const bucket = this.grid.get(this.hashCell(cx + ox, cy + oy, cz + oz));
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

      let ax = sepX * separationWeight;
      let ay = sepY * separationWeight;
      let az = sepZ * separationWeight;

      if (found > 0) {
        const inv = 1 / found;
        ax += (aliX * inv - vx) * alignWeight;
        ay += (aliY * inv - vy) * alignWeight;
        az += (aliZ * inv - vz) * alignWeight;
        ax += (cohX * inv - px) * cohesionWeight * 0.28;
        ay += (cohY * inv - py) * cohesionWeight * 0.28;
        az += (cohZ * inv - pz) * cohesionWeight * 0.28;
      }

      // Independent exploration curl (deterministic per-agent seed)
      const s = this.seedArr[i] * 6.28318;
      const t = this.simTime * 0.45 + s;
      ax += Math.sin(t + py * 0.07) * exploreWeight;
      ay += Math.cos(t * 0.85 + pz * 0.06) * exploreWeight * 0.8;
      az += Math.sin(t * 0.72 + px * 0.05) * exploreWeight;

      // Obstacle avoidance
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
      else if (px < -CHAMBER_HALF_X + 8) ax -= (px - (-CHAMBER_HALF_X + 8)) * 0.55;

      if (py > CHAMBER_HALF_Y - 6) ay -= (py - (CHAMBER_HALF_Y - 6)) * 0.6;
      else if (py < -CHAMBER_HALF_Y + 6) ay -= (py - (-CHAMBER_HALF_Y + 6)) * 0.6;

      if (pz > CHAMBER_HALF_Z - 12) az -= (pz - (CHAMBER_HALF_Z - 12)) * 0.55;
      else if (pz < -CHAMBER_HALF_Z + 12) az -= (pz - (-CHAMBER_HALF_Z + 12)) * 0.55;

      // Pointer influence: gentle attraction, fast-move wake, held repulsion
      if (this.pointerActive) {
        const dx = this.pointerX - px;
        const dy = this.pointerY - py;
        const dz = this.pointerZ - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 625 && d2 > 0.1) {
          const d = Math.sqrt(d2);
          const falloff = 1 - d / 25;
          if (this.pointerDown) {
            // Repulsive field while pointer held
            const rep = falloff * 16.0;
            ax -= (dx / d) * rep;
            ay -= (dy / d) * rep;
            az -= (dz / d) * rep;
          } else if (this.pointerSpeed > 0.08) {
            // Displacement wake on fast cursor motion
            const wake = falloff * Math.min(14, this.pointerSpeed * 55);
            ax -= (dx / d) * wake;
            ay -= (dy / d) * wake;
            az -= (dz / d) * wake;
          } else {
            // Gentle local attraction
            const attr = falloff * 4.2;
            ax += (dx / d) * attr;
            ay += (dy / d) * attr;
            az += (dz / d) * attr;
          }
        }
      }

      this.acc[i3] = ax;
      this.acc[i3 + 1] = ay;
      this.acc[i3 + 2] = az;

      // Update knowledge & visual intensity smoothly by chapter beat
      const isCohort = this.cohortMask[i] === 1;
      let targetKnowledge = 0.16;
      if (isCohort) {
        if (p < 0.2) targetKnowledge = 0.25;
        else if (p < 0.4) targetKnowledge = 0.45;
        else if (p < 0.6) targetKnowledge = 0.72;
        else if (p < 0.8) targetKnowledge = 1.0;
        else {
          // Beat 05: at larger N, incomplete knowledge becomes visible
          targetKnowledge = i < 4 ? 0.82 : i % 3 === 0 ? 0.35 : 0.62;
        }
      } else {
        targetKnowledge = 0.14 + this.coordinateBoost * 0.45 + p * 0.18;
      }

      this.knowledge[i] += (targetKnowledge - this.knowledge[i]) * Math.min(1, dt * 1.4);

      const targetIntensity = isCohort
        ? 0.92 + (p >= 0.6 && p < 0.8 ? 0.08 : 0)
        : 0.36 + this.broadcastBoost * 0.35 + this.coordinateBoost * 0.25;
      this.intensity[i] += (targetIntensity - this.intensity[i]) * Math.min(1, dt * 2.2);
    }

    // Integrate positions & clamp speeds
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      let vx = this.vel[i3] + this.acc[i3] * dt;
      let vy = this.vel[i3 + 1] + this.acc[i3 + 1] * dt;
      let vz = this.vel[i3 + 2] + this.acc[i3 + 2] * dt;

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

    // Chapter-driven autonomous communication packets
    // Beat 01 (0-20%): no automatic communication unless broadcastBoost active
    // Beat 02 (20-40%): sparse direct messages
    // Beat 03 (40-60%): broadcast-first waves
    // Beat 04 (60-80%): synchronized mint-white completion exchanges
    // Beat 05 (80-100%): denser traffic across N=4..16 cohort with occasional amber contention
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

      const fanout = p < 0.4 ? 1 : p < 0.6 ? Math.min(3, this.cohortSize - 1) : 2;
      for (let f = 0; f < fanout; f++) {
        let target = (sender + 1 + f) % this.cohortSize;
        if (target === sender) target = (sender + 1) % this.count;
        const t3 = target * 3;
        this.inboxUnread[target] = Math.min(9, this.inboxUnread[target] + 1);
        const colorType: 0 | 1 | 2 =
          p >= 0.6 && p < 0.8
            ? 1
            : p >= 0.85 && this.rng.next() < 0.32
            ? 2
            : 0;
        emitMessage({
          fromX: this.pos[s3],
          fromY: this.pos[s3 + 1],
          fromZ: this.pos[s3 + 2],
          toX: this.pos[t3],
          toY: this.pos[t3 + 1],
          toZ: this.pos[t3 + 2],
          colorType,
          duration: 0.55 + this.rng.next() * 0.45,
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
      Math.min(this.cohortSize, Math.round(this.knowledge[safeId] * this.cohortSize))
    );
    const toolCode = this.lastToolCode[safeId];
    const lastTool: AgentToolLabel =
      toolCode === 1
        ? 'message(to, text)'
        : toolCode === 2
        ? 'read_messages()'
        : 'explore()';

    return {
      id: safeId,
      privateValue: this.privateValues[safeId],
      knowledgeCount: kCount,
      cohortSize: this.cohortSize,
      inboxUnread: this.inboxUnread[safeId],
      lastTool,
      speed,
      localNeighbors: this.neighborCount[safeId],
      isCohort: this.cohortMask[safeId] === 1,
    };
  }
}
