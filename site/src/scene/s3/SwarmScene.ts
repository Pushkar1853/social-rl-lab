import * as THREE from 'three';
import {
  createChamberObstacles,
  SwarmPhysics,
  type AgentSnapshot,
  type SwarmTriggerEvent,
} from '../../worlds/s3/simulation/swarmPhysics';
import { AgentInstances } from './AgentInstances';
import { BattleRoom } from './BattleRoom';
import { MessageTrails } from './MessageTrails';

export interface SwarmSceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  onSelect: (id: number | null) => void;
}

export interface SwarmSceneController {
  readonly agentCount: number;
  resize(): void;
  setVisible(visible: boolean): void;
  setProgress(progress: number): void;
  setPointer(x: number, y: number): void;
  selectAgent(id: number | null): void;
  trigger(event: SwarmTriggerEvent): void;
  getAgentSnapshot(id: number): AgentSnapshot;
  dispose(): void;
}

const CAMERA_BEATS: ReadonlyArray<{
  pos: [number, number, number];
  look: [number, number, number];
}> = [
  { pos: [0, 4, 58], look: [4, 0, -12] },
  { pos: [10, 3, 39], look: [8, 0, -6] },
  { pos: [-9, 7, 30], look: [8, 1, -4] },
  { pos: [0, 24, 26], look: [8, 0, -2] },
  { pos: [0, 8, 62], look: [4, 0, -8] },
];

export class SwarmScene implements SwarmSceneController {
  readonly agentCount: number;

  private readonly canvas: HTMLCanvasElement;
  private readonly reducedMotion: boolean;
  private readonly onSelect: (id: number | null) => void;
  private readonly isMobile: boolean;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly battleRoom: BattleRoom;
  private readonly physics: SwarmPhysics;
  private readonly agents: AgentInstances;
  private readonly trails: MessageTrails;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(0, 0);
  private readonly prevPointerNdc = new THREE.Vector2(0, 0);
  private readonly pointerPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly pointerWorld = new THREE.Vector3();
  private readonly camTargetPos = new THREE.Vector3(0, 4, 58);
  private readonly camTargetLook = new THREE.Vector3(4, 0, -12);
  private readonly camCurrentLook = new THREE.Vector3(4, 0, -12);

  private targetProgress = 0;
  private smoothProgress = 0;
  private visible = true;
  private disposed = false;
  private rafId = 0;
  private lastFrameMs = 0;
  private accumulator = 0;
  private pointerActive = false;
  private pointerDown = false;
  private pointerDownPos = { x: 0, y: 0 };
  private slowFrameStreak = 0;
  private qualityTier = 0; // 0 = full, 1 = reduced dust/ribbons, 2 = lower DPR

  private readonly handlePointerDownBound: (e: PointerEvent) => void;
  private readonly handlePointerUpBound: (e: PointerEvent) => void;
  private readonly handlePointerMoveBound: (e: PointerEvent) => void;
  private readonly handlePointerLeaveBound: () => void;
  private readonly handleContextLostBound: (e: Event) => void;

  constructor(options: SwarmSceneOptions) {
    this.canvas = options.canvas;
    this.reducedMotion = options.reducedMotion;
    this.onSelect = options.onSelect;
    this.isMobile =
      typeof window !== 'undefined' && window.innerWidth < 768;

    this.agentCount = this.isMobile ? 120 : 288;
    const maxRibbons = this.isMobile ? 40 : 128;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setClearColor(0x02060b, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#02060B');
    this.scene.fog = new THREE.FogExp2('#06111C', 0.015);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 280);
    this.camera.position.set(0, 4, 58);
    this.camera.lookAt(4, 0, -12);

    // Subtle zero-gravity chamber lighting
    const ambient = new THREE.AmbientLight(0x1b3a54, 1.35);
    const keyLight = new THREE.DirectionalLight(0x6ad8ff, 1.45);
    keyLight.position.set(28, 42, 34);
    const rimLight = new THREE.DirectionalLight(0x218bff, 0.85);
    rimLight.position.set(-34, -22, -40);
    this.scene.add(ambient, keyLight, rimLight);

    const obstacles = createChamberObstacles(1337);
    this.battleRoom = new BattleRoom(obstacles, this.isMobile);
    this.physics = new SwarmPhysics(this.agentCount, obstacles);
    this.agents = new AgentInstances(this.agentCount);
    this.trails = new MessageTrails(maxRibbons);

    this.scene.add(this.battleRoom.group, this.agents.group, this.trails.mesh);

    // Initial sync & size
    this.resize();
    this.agents.sync(this.physics);

    // Pointer listeners on canvas
    this.handlePointerMoveBound = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerActive = true;
      this.setPointer(nx, ny);
    };

    this.handlePointerDownBound = (e) => {
      this.pointerDown = true;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this.handlePointerUpBound = (e) => {
      this.pointerDown = false;
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (dist < 10) {
        this.pickAgentAt(e.clientX, e.clientY);
      }
    };

    this.handlePointerLeaveBound = () => {
      this.pointerActive = false;
      this.pointerDown = false;
      this.physics.setPointerField(false, false, 0, 0, 0, 0);
    };

    this.handleContextLostBound = (e) => {
      e.preventDefault();
      this.setVisible(false);
    };

    this.canvas.addEventListener('pointermove', this.handlePointerMoveBound, {
      passive: true,
    });
    this.canvas.addEventListener('pointerdown', this.handlePointerDownBound, {
      passive: true,
    });
    this.canvas.addEventListener('pointerup', this.handlePointerUpBound, {
      passive: true,
    });
    this.canvas.addEventListener('pointerleave', this.handlePointerLeaveBound, {
      passive: true,
    });
    this.canvas.addEventListener('webglcontextlost', this.handleContextLostBound);

    if (this.reducedMotion) {
      this.renderOnce();
    } else {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private pickAgentAt(clientX: number, clientY: number): void {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(
      new THREE.Vector2(ndcX, ndcY),
      this.camera
    );

    const hits = this.raycaster.intersectObject(this.agents.hitProxyMesh, false);
    if (hits.length > 0 && hits[0].instanceId !== undefined) {
      const id = hits[0].instanceId;
      this.selectAgent(id);
      this.onSelect(id);
    } else {
      this.selectAgent(null);
      this.onSelect(null);
    }
  }

  resize(): void {
    if (this.disposed) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    const maxDpr = this.isMobile
      ? 1.25
      : this.qualityTier >= 2
      ? 1.0
      : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();

    if (this.reducedMotion) {
      this.renderOnce();
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    if (visible && !this.disposed && !this.reducedMotion && this.rafId === 0) {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  setProgress(progress: number): void {
    this.targetProgress = Math.max(0, Math.min(1, progress));
    if (this.reducedMotion) {
      this.smoothProgress = this.targetProgress;
      this.physics.setProgress(this.smoothProgress);
      this.updateCamera(1);
      this.agents.sync(this.physics);
      this.renderOnce();
    }
  }

  setPointer(x: number, y: number): void {
    this.prevPointerNdc.copy(this.pointerNdc);
    this.pointerNdc.set(x, y);
    const speed = this.pointerNdc.distanceTo(this.prevPointerNdc);

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.pointerPlane, this.pointerWorld)) {
      this.physics.setPointerField(
        this.pointerActive,
        this.pointerDown,
        this.pointerWorld.x,
        this.pointerWorld.y,
        this.pointerWorld.z,
        speed
      );
    }
  }

  selectAgent(id: number | null): void {
    this.physics.setSelectedAgent(id);
    if (this.reducedMotion) {
      this.agents.sync(this.physics);
      this.renderOnce();
    }
  }

  trigger(event: SwarmTriggerEvent): void {
    const simTime = this.physics.getSimTime();
    this.physics.trigger(event, (msg) => this.trails.emit(msg, simTime));
    if (this.reducedMotion) {
      this.physics.step(1 / 60, (msg) => this.trails.emit(msg, simTime));
      this.agents.sync(this.physics);
      this.trails.update(this.physics.getSimTime());
      this.renderOnce();
    }
  }

  getAgentSnapshot(id: number): AgentSnapshot {
    return this.physics.getAgentSnapshot(id);
  }

  private updateCamera(alpha: number): void {
    const p = this.smoothProgress * (CAMERA_BEATS.length - 1);
    const idx = Math.min(CAMERA_BEATS.length - 2, Math.floor(p));
    const localT = p - idx;
    const smoothT = localT * localT * (3 - 2 * localT);

    const a = CAMERA_BEATS[idx];
    const b = CAMERA_BEATS[idx + 1];

    this.camTargetPos.set(
      a.pos[0] + (b.pos[0] - a.pos[0]) * smoothT,
      a.pos[1] + (b.pos[1] - a.pos[1]) * smoothT,
      a.pos[2] + (b.pos[2] - a.pos[2]) * smoothT
    );
    this.camTargetLook.set(
      a.look[0] + (b.look[0] - a.look[0]) * smoothT,
      a.look[1] + (b.look[1] - a.look[1]) * smoothT,
      a.look[2] + (b.look[2] - a.look[2]) * smoothT
    );

    if (!this.reducedMotion && this.pointerActive) {
      this.camTargetPos.x += this.pointerNdc.x * 1.4;
      this.camTargetPos.y += this.pointerNdc.y * 0.9;
    }

    this.camera.position.lerp(this.camTargetPos, alpha);
    this.camCurrentLook.lerp(this.camTargetLook, alpha);
    this.camera.lookAt(this.camCurrentLook);
  }

  private renderOnce(): void {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  private readonly loop = (nowMs: number): void => {
    if (this.disposed) return;
    if (!this.visible) {
      this.rafId = 0;
      return;
    }

    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;

    // Adaptive quality scaling on sustained slow frames (> 36ms)
    if (rawDt > 0.036) {
      this.slowFrameStreak++;
      if (this.slowFrameStreak > 25 && this.qualityTier < 2) {
        this.qualityTier++;
        this.slowFrameStreak = 0;
        if (this.qualityTier === 1) {
          this.battleRoom.setDustScale(0.45);
          this.trails.setVisibleLimit(0.55);
        } else {
          this.resize();
        }
      }
    } else {
      this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
    }

    const clampedDt = Math.min(0.05, Math.max(0, rawDt));

    // Smooth ~180ms damping around target scroll progress
    const progressAlpha = 1 - Math.exp(-clampedDt / 0.18);
    this.smoothProgress +=
      (this.targetProgress - this.smoothProgress) * progressAlpha;
    this.physics.setProgress(this.smoothProgress);

    // Fixed 1/60s simulation timestep, capped at 3 catch-up steps
    const FIXED_STEP = 1 / 60;
    this.accumulator += clampedDt;
    let steps = 0;
    while (this.accumulator >= FIXED_STEP && steps < 3) {
      const simTime = this.physics.getSimTime();
      this.physics.step(FIXED_STEP, (msg) => this.trails.emit(msg, simTime));
      this.accumulator -= FIXED_STEP;
      steps++;
    }
    if (steps === 3) {
      this.accumulator = 0;
    }

    const camAlpha = 1 - Math.exp(-clampedDt / 0.2);
    this.updateCamera(camAlpha);

    const simTime = this.physics.getSimTime();
    this.battleRoom.update(simTime);
    this.agents.sync(this.physics);
    this.trails.update(simTime);

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.visible = false;

    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }

    this.canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.canvas.removeEventListener('pointerup', this.handlePointerUpBound);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeaveBound);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLostBound);

    this.battleRoom.dispose();
    this.agents.dispose();
    this.trails.dispose();
    this.scene.clear();
    this.renderer.dispose();
  }
}
