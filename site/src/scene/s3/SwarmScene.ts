import * as THREE from 'three';
import {
  createChamberObstacles,
  SwarmPhysics,
} from '../../worlds/s3/simulation/swarmPhysics';
import type {
  AgentSnapshot,
  FormationMode,
  MarqueeRect,
  PointerMode,
  SelectionSnapshot,
  SwarmTriggerEvent,
} from '../../worlds/s3/simulation/swarmTypes';
import { AgentInstances } from './AgentInstances';
import { BattleRoom } from './BattleRoom';
import { MessageTrails } from './MessageTrails';
import { S3_RENDER } from './renderConfig';
import { SwarmAssetLoader } from './SwarmAssets';
import { SwarmPostProcessing } from './SwarmPostProcessing';

export interface SwarmSceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  onSelectionChange: (
    ids: readonly number[],
    primaryId: number | null
  ) => void;
  onMarqueeChange: (rect: MarqueeRect | null) => void;
  onFormationReset?: () => void;
  onContextStateChange?: (available: boolean) => void;
}

export interface SwarmSceneController {
  readonly agentCount: number;
  resize(): void;
  setVisible(visible: boolean): void;
  setProgress(progress: number): void;
  setPointerMode(mode: PointerMode): void;
  setFormation(mode: FormationMode): void;
  setCommunicationEnabled(enabled: boolean): void;
  selectAgent(id: number | null): void;
  selectAgents(ids: readonly number[], primaryId?: number | null): void;
  selectActiveCohort(): void;
  getAgentSnapshot(id: number): AgentSnapshot;
  getSelectionSnapshot(): SelectionSnapshot;
  trigger(event: SwarmTriggerEvent): void;
  cancelInteraction(): boolean;
  dispose(): void;
}

type PointerGesture =
  | { type: 'idle' }
  | {
      type: 'pending';
      pointerId: number;
      startX: number;
      startY: number;
      clientStartX: number;
      clientStartY: number;
      additive: boolean;
      forceMarquee: boolean;
    }
  | {
      type: 'marquee';
      pointerId: number;
      startX: number;
      startY: number;
      currentX: number;
      currentY: number;
      additive: boolean;
    }
  | {
      type: 'field';
      pointerId: number;
    };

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
  private readonly isMobile: boolean;
  private readonly onSelectionChange: SwarmSceneOptions['onSelectionChange'];
  private readonly onMarqueeChange: SwarmSceneOptions['onMarqueeChange'];
  private readonly onFormationReset?: () => void;
  private readonly onContextStateChange?: (available: boolean) => void;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly battleRoom: BattleRoom;
  private readonly physics: SwarmPhysics;
  private readonly agents: AgentInstances;
  private readonly trails: MessageTrails;
  private readonly assetLoader: SwarmAssetLoader;
  private post: SwarmPostProcessing | null = null;
  private resizeObserver: ResizeObserver | null = null;

  // Reusable math & picking objects
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(0, 0);
  private readonly cameraForward = new THREE.Vector3(0, 0, -1);
  private readonly interactionFocus = new THREE.Vector3(4, 0, -12);
  private readonly pointerPlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    0
  );
  private readonly pointerWorld = new THREE.Vector3();
  private readonly camTargetPos = new THREE.Vector3(0, 4, 58);
  private readonly camTargetLook = new THREE.Vector3(4, 0, -12);
  private readonly camCurrentLook = new THREE.Vector3(4, 0, -12);
  private readonly _projPoint = new THREE.Vector3();
  private readonly _viewPoint = new THREE.Vector3();
  private readonly _rayDir = new THREE.Vector3();
  private readonly _pickNdc = new THREE.Vector2();
  private readonly _focusScratch = { x: 0, y: 0, z: 0 };

  // Interaction & control state
  private pointerMode: PointerMode = 'inspect';
  private pointerActive = false;
  private gesture: PointerGesture = { type: 'idle' };
  private contextLost = false;

  // Simulation & adaptive quality state
  private targetProgress = 0;
  private smoothProgress = 0;
  private visible = true;
  private disposed = false;
  private rafId = 0;
  private lastFrameMs = 0;
  private accumulator = 0;
  private rollingFrameMs = 16.67;
  private qualityHoldSec = 0;
  private qualityTier = 0; // 0 = full, 1 = reduced effects, 2 = reduced res, 3 = minimum

  private readonly handlePointerDownBound: (e: PointerEvent) => void;
  private readonly handlePointerMoveBound: (e: PointerEvent) => void;
  private readonly handlePointerUpBound: (e: PointerEvent) => void;
  private readonly handlePointerCancelBound: (e: PointerEvent) => void;
  private readonly handlePointerLeaveBound: () => void;
  private readonly handleWindowBlurBound: () => void;
  private readonly handleContextLostBound: (e: Event) => void;
  private readonly handleContextRestoredBound: () => void;

  constructor(options: SwarmSceneOptions) {
    this.canvas = options.canvas;
    this.reducedMotion = options.reducedMotion;
    this.onSelectionChange = options.onSelectionChange;
    this.onMarqueeChange = options.onMarqueeChange;
    this.onFormationReset = options.onFormationReset;
    this.onContextStateChange = options.onContextStateChange;
    this.isMobile =
      typeof window !== 'undefined' && window.innerWidth < 768;

    this.agentCount = this.isMobile
      ? S3_RENDER.mobileAgents
      : S3_RENDER.desktopAgents;
    const maxRibbons = this.isMobile
      ? S3_RENDER.ribbons.mobileFull
      : S3_RENDER.ribbons.desktopFull;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.setClearColor(S3_RENDER.background, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = S3_RENDER.exposure;
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(S3_RENDER.background);
    this.scene.fog = new THREE.FogExp2(
      S3_RENDER.fogColor,
      S3_RENDER.fogDensity
    );
    this.scene.environmentRotation.set(0, S3_RENDER.environmentRotationY, 0);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 280);
    this.camera.position.set(0, 4, 58);
    this.camera.lookAt(4, 0, -12);

    const obstacles = createChamberObstacles(1337);
    this.battleRoom = new BattleRoom(
      obstacles,
      this.isMobile,
      this.reducedMotion
    );
    this.physics = new SwarmPhysics(this.agentCount, obstacles);
    this.agents = new AgentInstances(this.agentCount, this.reducedMotion);
    this.trails = new MessageTrails(maxRibbons, this.isMobile);

    this.setupLighting();

    this.scene.add(this.battleRoom.group, this.agents.group, this.trails.mesh);

    this.initPostProcessing();

    // Load PBR textures and HDRI asynchronously
    this.assetLoader = new SwarmAssetLoader();
    this.loadPbrAssets();

    // Initial sync & size
    this.resize();
    this.agents.sync(this.physics, 1 / 60);

    // ResizeObserver for container dimension & DPR changes
    if (typeof ResizeObserver !== 'undefined') {
      const target = this.canvas.parentElement ?? this.canvas;
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(target);
    }

    // Bind pointer & lifecycle listeners
    this.handlePointerDownBound = (e) => this.onPointerDown(e);
    this.handlePointerMoveBound = (e) => this.onPointerMove(e);
    this.handlePointerUpBound = (e) => this.onPointerUp(e);
    this.handlePointerCancelBound = (e) => this.onPointerCancel(e);
    this.handlePointerLeaveBound = () => this.onPointerLeave();
    this.handleWindowBlurBound = () => this.cancelInteraction();
    this.handleContextLostBound = (e) => this.onContextLost(e);
    this.handleContextRestoredBound = () => this.onContextRestored();

    this.canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    this.canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.addEventListener('pointerup', this.handlePointerUpBound);
    this.canvas.addEventListener(
      'pointercancel',
      this.handlePointerCancelBound
    );
    this.canvas.addEventListener(
      'lostpointercapture',
      this.handlePointerCancelBound
    );
    this.canvas.addEventListener('pointerleave', this.handlePointerLeaveBound, {
      passive: true,
    });
    window.addEventListener('blur', this.handleWindowBlurBound);
    this.canvas.addEventListener(
      'webglcontextlost',
      this.handleContextLostBound
    );
    this.canvas.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    if (this.reducedMotion) {
      this.renderFrame();
    } else {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private setupLighting(): void {
    // Controlled three-point industrial rig + restrained ambient fill
    const ambient = new THREE.AmbientLight(0xa6c5df, 0.1);
    const keyLight = new THREE.DirectionalLight(0xd5ecff, 2.1);
    keyLight.position.set(28, 42, 34);

    const rimLight = new THREE.DirectionalLight(0x559cff, 1.65);
    rimLight.position.set(-34, 16, -42);

    const bounceLight = new THREE.DirectionalLight(0x5b78a5, 0.38);
    bounceLight.position.set(8, -28, 12);

    this.scene.add(ambient, keyLight, rimLight, bounceLight);

    // Localized industrial bay point lights aligned with modeled light housings
    const leftBayPos =
      this.battleRoom.bayLightPositions[0] ?? new THREE.Vector3(-28, 18, -14);
    const leftBayLight = new THREE.PointLight(0x51cbff, 110, 34, 2);
    leftBayLight.position.copy(leftBayPos);
    this.scene.add(leftBayLight);

    if (!this.isMobile) {
      const rearBayPos =
        this.battleRoom.bayLightPositions[1] ?? new THREE.Vector3(22, 12, -42);
      const rearBayLight = new THREE.PointLight(0x647eff, 150, 38, 2);
      rearBayLight.position.copy(rearBayPos);
      this.scene.add(rearBayLight);
    }
  }

  private initPostProcessing(): void {
    if (this.post) {
      this.post.dispose();
      this.post = null;
    }
    try {
      const post = new SwarmPostProcessing(
        this.renderer,
        this.scene,
        this.camera,
        this.isMobile
      );
      for (const mesh of this.battleRoom.opaqueOccluders) {
        post.registerOccluder(mesh, false);
      }
      for (const mesh of this.agents.opaqueOccluders) {
        post.registerOccluder(mesh, false);
      }
      for (const obj of this.battleRoom.maskHiddenObjects) {
        post.registerMaskHidden(obj);
      }
      for (const obj of this.agents.maskHiddenObjects) {
        post.registerMaskHidden(obj);
      }
      this.post = post;
    } catch {
      this.post = null;
    }
  }

  private loadPbrAssets(): void {
    this.assetLoader.loadAll(this.renderer, this.isMobile, {
      onSteelReady: (maps) => {
        if (this.disposed) return;
        this.battleRoom.applySteelMaps(maps);
        if (this.reducedMotion) this.renderFrame();
      },
      onBlueSteelReady: (maps) => {
        if (this.disposed) return;
        this.battleRoom.applyBlueSteelMaps(maps);
        this.agents.applyBlueSteelMaps(maps);
        if (this.reducedMotion) this.renderFrame();
      },
      onEnvironmentReady: (target) => {
        if (this.disposed) return;
        this.scene.environment = target.texture;
        this.scene.environmentIntensity = S3_RENDER.environmentIntensity;
        if (this.reducedMotion) this.renderFrame();
      },
    });
  }

  private onContextLost(e: Event): void {
    e.preventDefault();
    this.contextLost = true;
    this.cancelInteraction();
    this.setVisible(false);
    this.onContextStateChange?.(false);
  }

  private onContextRestored(): void {
    if (this.disposed) return;
    this.contextLost = false;
    try {
      this.initPostProcessing();
      this.loadPbrAssets();
      this.resize();
      this.onContextStateChange?.(true);
      if (this.reducedMotion) {
        this.renderFrame();
      } else if (this.visible && this.rafId === 0) {
        this.lastFrameMs = performance.now();
        this.rafId = requestAnimationFrame(this.loop);
      }
    } catch {
      this.onContextStateChange?.(false);
    }
  }

  private updateInteractionPlane(): void {
    if (this.physics.getInteractionFocus(this._focusScratch)) {
      this.interactionFocus.set(
        this._focusScratch.x,
        this._focusScratch.y,
        this._focusScratch.z
      );
    } else {
      this.interactionFocus.copy(this.camCurrentLook);
    }
    this.camera.getWorldDirection(this.cameraForward);
    this.pointerPlane.setFromNormalAndCoplanarPoint(
      this.cameraForward,
      this.interactionFocus
    );
  }

  private syncPointerField(): void {
    const isFieldMode =
      this.pointerMode === 'attract' || this.pointerMode === 'repel';
    const fieldActive =
      isFieldMode &&
      this.pointerActive &&
      this.gesture.type !== 'marquee';

    if (!fieldActive) {
      this.physics.setPointerField({
        enabled: false,
        mode: this.pointerMode === 'repel' ? 'repel' : 'attract',
        x: this.pointerWorld.x,
        y: this.pointerWorld.y,
        z: this.pointerWorld.z,
        radius: this.pointerMode === 'repel' ? 11 : 13,
        strength: this.pointerMode === 'repel' ? 8.0 : 5.5,
      });
      return;
    }

    this.updateInteractionPlane();
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (
      this.raycaster.ray.intersectPlane(this.pointerPlane, this.pointerWorld)
    ) {
      const isRepel = this.pointerMode === 'repel';
      this.physics.setPointerField({
        enabled: true,
        mode: isRepel ? 'repel' : 'attract',
        x: this.pointerWorld.x,
        y: this.pointerWorld.y,
        z: this.pointerWorld.z,
        radius: isRepel ? 11 : 13,
        strength: isRepel ? 8.0 : 5.5,
      });
    }
  }

  private onPointerDown(e: PointerEvent): void {
    if (!e.isPrimary || e.button !== 0 || this.disposed) return;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const additive = e.ctrlKey || e.metaKey;
    const forceMarquee =
      this.pointerMode === 'select' || e.shiftKey || additive;

    if (
      (this.pointerMode === 'attract' || this.pointerMode === 'repel') &&
      !e.shiftKey &&
      !additive
    ) {
      this.pointerActive = true;
      this.pointerNdc.set(
        (localX / rect.width) * 2 - 1,
        -(localY / rect.height) * 2 + 1
      );
      this.gesture = { type: 'field', pointerId: e.pointerId };
      this.syncPointerField();
      return;
    }

    this.gesture = {
      type: 'pending',
      pointerId: e.pointerId,
      startX: localX,
      startY: localY,
      clientStartX: e.clientX,
      clientStartY: e.clientY,
      additive,
      forceMarquee,
    };
  }

  private onPointerMove(e: PointerEvent): void {
    if (!e.isPrimary || this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    this.pointerActive = true;
    this.pointerNdc.set(
      (localX / rect.width) * 2 - 1,
      -(localY / rect.height) * 2 + 1
    );

    if (this.gesture.type === 'pending' && this.gesture.pointerId === e.pointerId) {
      const moved = Math.hypot(
        localX - this.gesture.startX,
        localY - this.gesture.startY
      );
      if (moved >= 6 && this.gesture.forceMarquee) {
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
        this.gesture = {
          type: 'marquee',
          pointerId: e.pointerId,
          startX: this.gesture.startX,
          startY: this.gesture.startY,
          currentX: localX,
          currentY: localY,
          additive: this.gesture.additive,
        };
        this.emitMarqueeRect(rect);
      }
      return;
    }

    if (this.gesture.type === 'marquee' && this.gesture.pointerId === e.pointerId) {
      this.gesture.currentX = localX;
      this.gesture.currentY = localY;
      this.emitMarqueeRect(rect);
      return;
    }

    this.syncPointerField();
  }

  private onPointerUp(e: PointerEvent): void {
    if (!e.isPrimary || this.disposed) return;

    if (this.gesture.type === 'marquee' && this.gesture.pointerId === e.pointerId) {
      const rect = this.canvas.getBoundingClientRect();
      const { startX, startY, currentX, currentY, additive } = this.gesture;
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      this.gesture = { type: 'idle' };
      this.onMarqueeChange(null);
      this.commitMarqueeSelection(startX, startY, currentX, currentY, rect, additive);
      return;
    }

    if (this.gesture.type === 'pending' && this.gesture.pointerId === e.pointerId) {
      const moved = Math.hypot(
        e.clientX - this.gesture.clientStartX,
        e.clientY - this.gesture.clientStartY
      );
      const toggle = e.ctrlKey || e.metaKey;
      this.gesture = { type: 'idle' };
      if (moved < 10) {
        this.pickAgentAt(e.clientX, e.clientY, toggle);
      }
      return;
    }

    if (this.gesture.type === 'field' && this.gesture.pointerId === e.pointerId) {
      this.gesture = { type: 'idle' };
    }
  }

  private onPointerCancel(e: PointerEvent): void {
    if (
      this.gesture.type !== 'idle' &&
      'pointerId' in this.gesture &&
      this.gesture.pointerId === e.pointerId
    ) {
      this.cancelInteraction();
    }
  }

  private onPointerLeave(): void {
    this.pointerActive = false;
    if (this.gesture.type === 'field') {
      this.gesture = { type: 'idle' };
    }
    this.syncPointerField();
  }

  cancelInteraction(): boolean {
    if (this.gesture.type === 'idle') return false;
    if (
      this.gesture.type === 'marquee' &&
      this.canvas.hasPointerCapture?.(this.gesture.pointerId)
    ) {
      try {
        this.canvas.releasePointerCapture(this.gesture.pointerId);
      } catch {
        // Ignore
      }
    }
    const wasMarquee = this.gesture.type === 'marquee';
    this.gesture = { type: 'idle' };
    if (wasMarquee) {
      this.onMarqueeChange(null);
    }
    this.syncPointerField();
    return wasMarquee;
  }

  private projectAgentsInBox(
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    rect: DOMRect,
    checkOcclusion: boolean
  ): number[] {
    this.camera.updateMatrixWorld();
    const positions = this.agents.renderedPositions;
    const matched: number[] = [];

    for (let i = 0; i < this.agentCount; i++) {
      const i3 = i * 3;
      this._projPoint.set(positions[i3], positions[i3 + 1], positions[i3 + 2]);
      this._viewPoint
        .copy(this._projPoint)
        .applyMatrix4(this.camera.matrixWorldInverse);
      if (this._viewPoint.z >= -this.camera.near) continue;

      this._projPoint.project(this.camera);
      if (this._projPoint.z < -1 || this._projPoint.z > 1) continue;

      const x = (this._projPoint.x * 0.5 + 0.5) * rect.width;
      const y = (-this._projPoint.y * 0.5 + 0.5) * rect.height;

      if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
        if (checkOcclusion && this.battleRoom.coverStarMeshes.length > 0) {
          this._rayDir
            .set(positions[i3], positions[i3 + 1], positions[i3 + 2])
            .sub(this.camera.position);
          const agentDist = this._rayDir.length();
          if (agentDist > 0.1) {
            this._rayDir.divideScalar(agentDist);
            this.raycaster.set(this.camera.position, this._rayDir);
            this.raycaster.far = agentDist - 0.6;
            const occl = this.raycaster.intersectObjects(
              this.battleRoom.coverStarMeshes,
              false
            );
            this.raycaster.far = Infinity;
            if (occl.length > 0) continue;
          }
        }
        matched.push(i);
      }
    }
    return matched;
  }

  private emitMarqueeRect(rect: DOMRect): void {
    if (this.gesture.type !== 'marquee') return;
    const minX = Math.max(0, Math.min(this.gesture.startX, this.gesture.currentX));
    const minY = Math.max(0, Math.min(this.gesture.startY, this.gesture.currentY));
    const maxX = Math.min(
      rect.width,
      Math.max(this.gesture.startX, this.gesture.currentX)
    );
    const maxY = Math.min(
      rect.height,
      Math.max(this.gesture.startY, this.gesture.currentY)
    );
    const previewCount = this.projectAgentsInBox(
      minX,
      minY,
      maxX,
      maxY,
      rect,
      false
    ).length;

    this.onMarqueeChange({
      x: minX,
      y: minY,
      width: Math.max(0, maxX - minX),
      height: Math.max(0, maxY - minY),
      previewCount,
    });
  }

  private commitMarqueeSelection(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    rect: DOMRect,
    additive: boolean
  ): void {
    const minX = Math.max(0, Math.min(startX, endX));
    const minY = Math.max(0, Math.min(startY, endY));
    const maxX = Math.min(rect.width, Math.max(startX, endX));
    const maxY = Math.min(rect.height, Math.max(startY, endY));

    const found = this.projectAgentsInBox(minX, minY, maxX, maxY, rect, true);
    let nextIds: number[];
    if (additive) {
      const merged = new Set<number>(this.physics.getSelectedIds());
      for (const id of found) merged.add(id);
      nextIds = Array.from(merged);
    } else {
      nextIds = found;
    }

    const primary = nextIds.length > 0 ? nextIds[0] : null;
    this.selectAgents(nextIds, primary);
    this.onSelectionChange(nextIds, primary);
  }

  private pickAgentAt(clientX: number, clientY: number, toggle: boolean): void {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this._pickNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this._pickNdc, this.camera);
    this.raycaster.far = Infinity;

    const hits = this.raycaster.intersectObject(
      this.agents.hitProxyMesh,
      false
    );
    if (hits.length > 0 && hits[0].instanceId !== undefined) {
      const agentDist = hits[0].distance;
      // Reject agents hidden behind opaque cover stars
      if (this.battleRoom.coverStarMeshes.length > 0) {
        const starHits = this.raycaster.intersectObjects(
          this.battleRoom.coverStarMeshes,
          false
        );
        if (starHits.length > 0 && starHits[0].distance < agentDist - 0.5) {
          if (!toggle) {
            this.selectAgents([], null);
            this.onSelectionChange([], null);
          }
          return;
        }
      }

      const id = hits[0].instanceId;
      if (toggle) {
        const current = new Set(this.physics.getSelectedIds());
        if (current.has(id)) current.delete(id);
        else current.add(id);
        const nextIds = Array.from(current);
        const primary = current.has(id)
          ? id
          : nextIds.length > 0
          ? nextIds[0]
          : null;
        this.selectAgents(nextIds, primary);
        this.onSelectionChange(nextIds, primary);
      } else {
        this.selectAgents([id], id);
        this.onSelectionChange([id], id);
      }
    } else if (!toggle) {
      this.selectAgents([], null);
      this.onSelectionChange([], null);
    }
  }

  resize(): void {
    if (this.disposed || this.contextLost) return;
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight);

    const maxDpr = this.isMobile
      ? S3_RENDER.mobileDpr
      : this.qualityTier >= 3
      ? 1.0
      : this.qualityTier >= 2
      ? 1.25
      : S3_RENDER.desktopDpr;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.post?.resize(width, height, dpr);
    this.trails.setResolution(width, height, dpr);
    this.battleRoom.setPixelRatio(dpr);

    if (this.reducedMotion) {
      this.renderFrame();
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    if (
      visible &&
      !this.disposed &&
      !this.contextLost &&
      !this.reducedMotion &&
      this.rafId === 0
    ) {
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
      this.agents.sync(this.physics, 1 / 60);
      this.renderFrame();
    }
  }

  setPointerMode(mode: PointerMode): void {
    this.pointerMode = mode;
    if (mode !== 'select' && this.gesture.type === 'marquee') {
      this.cancelInteraction();
    }
    this.syncPointerField();
  }

  setFormation(mode: FormationMode): void {
    this.physics.setFormation(mode);
    if (this.reducedMotion) {
      // Advance a few steps so formation change is immediately legible in reduced motion
      for (let k = 0; k < 18; k++) {
        this.physics.step(1 / 60, (msg) => this.emitTrail(msg, false));
      }
      this.agents.sync(this.physics, 1 / 60);
      this.renderFrame();
    }
  }

  setCommunicationEnabled(enabled: boolean): void {
    this.physics.setCommunicationEnabled(enabled);
    this.trails.setCommunicationEnabled(enabled);
    if (this.reducedMotion) {
      this.trails.update(
        this.physics.getSimTime(),
        0.5,
        this.agents.renderedPositions,
        this.agentCount
      );
      this.agents.sync(this.physics, 1 / 60);
      this.renderFrame();
    }
  }

  selectAgent(id: number | null): void {
    this.selectAgents(id === null ? [] : [id], id);
  }

  selectAgents(ids: readonly number[], primaryId?: number | null): void {
    this.physics.setSelectedAgents(ids, primaryId);
    if (this.reducedMotion) {
      this.agents.sync(this.physics, 1 / 60);
      this.renderFrame();
    }
  }

  selectActiveCohort(): void {
    const n = this.physics.getCohortSize();
    const ids: number[] = [];
    for (let i = 0; i < n; i++) ids.push(i);
    this.selectAgents(ids, ids[0] ?? null);
    this.onSelectionChange(ids, ids[0] ?? null);
  }

  private emitTrail(
    msg: Parameters<MessageTrails['emit']>[0],
    isPriority: boolean
  ): void {
    const isSelectedSender =
      msg.fromId >= 0 &&
      msg.fromId < this.agentCount &&
      this.physics.selectedArr[msg.fromId] > 0.5;
    this.trails.emit(msg, isPriority || isSelectedSender, isSelectedSender);
  }

  trigger(event: SwarmTriggerEvent): void {
    this.physics.trigger(event, (msg) => this.emitTrail(msg, true));
    if (event === 'scatter') {
      this.onFormationReset?.();
    }
    if (this.reducedMotion) {
      // Advance mid-flight so packets are clearly visible in a static reduced-motion frame
      for (let k = 0; k < 12; k++) {
        this.physics.step(1 / 60, (msg) => this.emitTrail(msg, false));
      }
      this.agents.sync(this.physics, 1 / 60);
      this.trails.update(
        this.physics.getSimTime(),
        1 / 60,
        this.agents.renderedPositions,
        this.agentCount
      );
      this.renderFrame();
    }
  }

  getAgentSnapshot(id: number): AgentSnapshot {
    return this.physics.getAgentSnapshot(id);
  }

  getSelectionSnapshot(): SelectionSnapshot {
    return this.physics.getSelectionSnapshot();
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

    // Disable pointer parallax while drawing a selection marquee
    if (
      !this.reducedMotion &&
      this.pointerActive &&
      this.gesture.type !== 'marquee'
    ) {
      this.camTargetPos.x += this.pointerNdc.x * 1.15;
      this.camTargetPos.y += this.pointerNdc.y * 0.75;
    }

    this.camera.position.lerp(this.camTargetPos, alpha);
    this.camCurrentLook.lerp(this.camTargetLook, alpha);
    this.camera.lookAt(this.camCurrentLook);
  }

  private applyQualityTier(tier: number): void {
    this.qualityTier = tier;
    if (tier === 0) {
      this.battleRoom.setDustScale(1.0);
      this.battleRoom.setShaftCount(
        this.isMobile
          ? S3_RENDER.atmosphere.mobileShafts
          : S3_RENDER.atmosphere.desktopShafts
      );
      this.trails.setVisibleCapacity(
        this.isMobile
          ? S3_RENDER.ribbons.mobileFull
          : S3_RENDER.ribbons.desktopFull
      );
      this.agents.setTailAnimationEnabled(true);
      this.post?.setBloomEnabled(true);
      this.post?.setBloomResolutionScale(
        this.isMobile
          ? S3_RENDER.bloom.mobileResolutionScale
          : S3_RENDER.bloom.desktopResolutionScale
      );
      this.resize();
    } else if (tier === 1) {
      this.battleRoom.setDustScale(0.6);
      this.battleRoom.setShaftCount(this.isMobile ? 1 : 2);
      this.trails.setVisibleCapacity(
        this.isMobile
          ? S3_RENDER.ribbons.mobileReduced
          : S3_RENDER.ribbons.desktopReduced
      );
    } else if (tier === 2) {
      this.post?.setBloomResolutionScale(0.25);
      this.resize();
    } else {
      this.battleRoom.setDustScale(0.35);
      this.battleRoom.setShaftCount(1);
      this.trails.setVisibleCapacity(
        this.isMobile
          ? S3_RENDER.ribbons.mobileMin
          : S3_RENDER.ribbons.desktopMin
      );
      this.agents.setTailAnimationEnabled(false);
      this.resize();
    }
  }

  private updateAdaptiveQuality(rawDt: number): void {
    const frameMs = Math.min(100, rawDt * 1000);
    this.rollingFrameMs = this.rollingFrameMs * 0.92 + frameMs * 0.08;
    this.qualityHoldSec += Math.min(0.1, rawDt);

    if (this.qualityHoldSec < 1.5) return;

    if (this.rollingFrameMs > 33 && this.qualityTier < 3) {
      this.qualityHoldSec = 0;
      this.applyQualityTier(3);
    } else if (this.rollingFrameMs > 25 && this.qualityTier < 2) {
      this.qualityHoldSec = 0;
      this.applyQualityTier(2);
    } else if (this.rollingFrameMs > 20 && this.qualityTier < 1) {
      this.qualityHoldSec = 0;
      this.applyQualityTier(1);
    } else if (
      this.rollingFrameMs < 14 &&
      this.qualityTier > 0 &&
      this.qualityHoldSec > 4.0
    ) {
      this.qualityHoldSec = 0;
      this.applyQualityTier(this.qualityTier - 1);
    }
  }

  private renderFrame(): void {
    if (this.disposed || this.contextLost) return;
    this.camera.updateMatrixWorld();
    this.scene.updateMatrixWorld();
    if (this.post) {
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private readonly loop = (nowMs: number): void => {
    if (this.disposed) return;
    if (!this.visible || this.contextLost) {
      this.rafId = 0;
      return;
    }

    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = Math.max(0, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;

    this.updateAdaptiveQuality(rawDt);

    const clampedDt = Math.min(0.05, rawDt);

    // Smooth ~180ms damping around target scroll progress
    const progressAlpha = 1 - Math.exp(-clampedDt / 0.18);
    this.smoothProgress +=
      (this.targetProgress - this.smoothProgress) * progressAlpha;
    this.physics.setProgress(this.smoothProgress);

    // Refresh interaction plane as camera moves
    if (this.pointerActive && this.gesture.type !== 'marquee') {
      this.syncPointerField();
    }

    // Fixed 1/60s simulation timestep, capped at 3 catch-up steps
    const FIXED_STEP = 1 / 60;
    this.accumulator += clampedDt;
    let steps = 0;
    while (this.accumulator >= FIXED_STEP && steps < 3) {
      this.physics.step(FIXED_STEP, (msg) => this.emitTrail(msg, false));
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
    this.agents.sync(this.physics, clampedDt);
    this.trails.update(
      simTime,
      clampedDt,
      this.agents.renderedPositions,
      this.agentCount
    );

    this.renderFrame();
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.visible = false;

    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.removeEventListener('pointerup', this.handlePointerUpBound);
    this.canvas.removeEventListener(
      'pointercancel',
      this.handlePointerCancelBound
    );
    this.canvas.removeEventListener(
      'lostpointercapture',
      this.handlePointerCancelBound
    );
    this.canvas.removeEventListener(
      'pointerleave',
      this.handlePointerLeaveBound
    );
    window.removeEventListener('blur', this.handleWindowBlurBound);
    this.canvas.removeEventListener(
      'webglcontextlost',
      this.handleContextLostBound
    );
    this.canvas.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    this.post?.dispose();
    this.post = null;
    this.assetLoader.dispose();
    this.battleRoom.dispose();
    this.agents.dispose();
    this.trails.dispose();
    this.scene.clear();
    this.renderer.dispose();
  }
}
