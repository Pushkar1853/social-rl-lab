import * as THREE from 'three';
import type { SimulationState } from '../simulation/types';
import {
  createChamberArchitecture,
  type ChamberArchitecture,
} from './architecture';
import { createChamberBenches, type ChamberBenches } from './benches';
import {
  createCameraController,
  type CameraPreset,
  type ChamberCameraController,
} from './cameraController';
import {
  createCeremonialFurniture,
  type CeremonialFurniture,
} from './ceremonialFurniture';
import { buildSeatLayout, type SeatSlot } from './chamberLayout';
import {
  createChamberDisplaySurface,
  type ChamberDisplaySurface,
} from './displayCanvas';
import {
  createEnforcementEffects,
  type EnforcementEffects,
} from './enforcementEffects';
import {
  createChamberInteraction,
  type ChamberInteraction,
  type HoverAnchor,
} from './interaction';
import { createChamberLighting, type ChamberLighting } from './lighting';
import { createMaterialRegistry, type MaterialRegistry } from './materials';
import {
  createChamberPostProcessing,
  type ChamberPostProcessing,
} from './postProcessing';
import { createRobotPopulation, type RobotPopulation } from './robotPopulation';

export type { CameraPreset, HoverAnchor };

export interface ParliamentSceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  onSelectAgent: (agentId: string) => void;
  onHoverAgent?: (agentId: string | null, anchor?: HoverAnchor | null) => void;
}

/**
 * Public facade for the photorealistic UK House of Commons 3D chamber
 * populated by sculpted Tesla Optimus Gen 2 humanoid robots.
 */
export class ParliamentScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private readonly materials: MaterialRegistry;
  private readonly displaySurface: ChamberDisplaySurface;
  private readonly lighting: ChamberLighting;
  private readonly architecture: ChamberArchitecture;
  private readonly benches: ChamberBenches;
  private readonly furniture: CeremonialFurniture;
  private readonly robots: RobotPopulation;
  private readonly cameraController: ChamberCameraController;
  private readonly interaction: ChamberInteraction;
  private readonly enforcement: EnforcementEffects;
  private readonly postProcessing: ChamberPostProcessing;
  private readonly seatSlots: readonly SeatSlot[];

  private readonly clock = new THREE.Clock();
  private reducedMotion: boolean;
  private visible = true;
  private disposed = false;
  private rafId = 0;
  private selectedAgentId: string | null = null;
  private lastEnforcementId = 0;

  constructor(options: ParliamentSceneOptions) {
    this.canvas = options.canvas;
    this.reducedMotion = options.reducedMotion;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x17100c);
    this.scene.fog = new THREE.FogExp2(0x17100c, 0.0085);
    this.scene.environmentIntensity = 0.65;

    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width || window.innerWidth);
    const height = Math.max(1, rect.height || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 70);
    this.renderer.setSize(width, height, false);

    // Core registries & subsystems
    this.materials = createMaterialRegistry(this.renderer);
    this.displaySurface = createChamberDisplaySurface();
    this.lighting = createChamberLighting(
      this.scene,
      this.renderer,
      this.materials
    );

    // Chamber architecture, emerald tufted benches & ceremonial furniture
    this.architecture = createChamberArchitecture(this.materials);
    this.scene.add(this.architecture.group);

    this.benches = createChamberBenches(this.materials);
    this.scene.add(this.benches.group);

    this.furniture = createCeremonialFurniture(
      this.materials,
      this.displaySurface
    );
    this.scene.add(this.furniture.group);

    // Sculpted Tesla Optimus Gen 2 humanoid robot population
    this.seatSlots = buildSeatLayout();
    this.robots = createRobotPopulation(this.seatSlots, this.materials);
    this.scene.add(this.robots.group);

    // Camera, interaction, enforcement & selective bloom post-processing
    this.cameraController = createCameraController(this.camera, this.canvas);
    this.enforcement = createEnforcementEffects(this.scene);
    this.interaction = createChamberInteraction({
      canvas: this.canvas,
      camera: this.camera,
      pickableMeshes: this.robots.pickableMeshes,
      getAgentHeadWorldPosition: (id) =>
        this.robots.getAgentHeadWorldPosition(id),
      onSelectAgent: (agentId) => {
        this.selectedAgentId = agentId;
        options.onSelectAgent(agentId);
      },
      onHoverAgent: options.onHoverAgent,
    });

    this.postProcessing = createChamberPostProcessing(
      this.renderer,
      this.scene,
      this.camera,
      width,
      height
    );

    this.animate();
  }

  public syncState(state: SimulationState): void {
    if (this.disposed) return;

    this.displaySurface.update(state);
    this.robots.syncState(state, this.selectedAgentId);

    const pulse = state.lastEnforcement;
    if (pulse && pulse.id !== this.lastEnforcementId) {
      this.lastEnforcementId = pulse.id;
      const targetPos =
        pulse.targetSeatIndex != null
          ? this.robots.getSeatWorldPosition(pulse.targetSeatIndex)
          : null;
      this.enforcement.trigger(pulse, targetPos);
      if (
        pulse.passed &&
        pulse.type === 'sanction_agent' &&
        pulse.targetSeatIndex != null
      ) {
        this.robots.triggerExpelFlash(pulse.targetSeatIndex);
      }
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    if (this.disposed) return;
    this.cameraController.setPreset(preset, this.reducedMotion);
  }

  public focusAgent(seatIndex: number): void {
    if (this.disposed) return;
    const slot = this.seatSlots[seatIndex];
    if (!slot) return;

    const sideSign = slot.side === 'left' ? -1 : 1;
    const target = new THREE.Vector3(
      slot.position.x,
      slot.position.y + 1.05,
      slot.position.z
    );
    const camPos = new THREE.Vector3(
      slot.position.x - sideSign * 2.15,
      slot.position.y + 1.55,
      slot.position.z + 1.25
    );
    this.cameraController.focusPoint(target, camPos, this.reducedMotion);
  }

  public focusJury(): void {
    if (this.disposed) return;
    this.cameraController.focusJury(this.reducedMotion);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    if (visible && !this.disposed && this.rafId === 0) {
      this.clock.getDelta();
      this.animate();
    }
  }

  public setReducedMotion(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
  }

  public resize(): void {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width || window.innerWidth);
    const height = Math.max(1, rect.height || window.innerHeight);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.postProcessing.resize(width, height);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== 0) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }

    this.interaction.dispose();
    this.cameraController.dispose();
    this.enforcement.dispose();
    this.postProcessing.dispose();
    this.robots.dispose();
    this.furniture.dispose();
    this.benches.dispose();
    this.architecture.dispose();
    this.lighting.dispose();
    this.displaySurface.dispose();
    this.materials.dispose();
    this.renderer.dispose();
  }

  private readonly animate = (): void => {
    if (this.disposed) return;
    if (!this.visible) {
      this.rafId = 0;
      return;
    }

    this.rafId = window.requestAnimationFrame(this.animate);

    const delta = this.clock.getDelta();
    const elapsed = this.clock.elapsedTime;

    this.cameraController.update();
    this.architecture.updateClock();
    this.robots.update(elapsed, delta, this.reducedMotion);
    this.enforcement.update(delta);
    this.interaction.refreshAnchor();

    this.postProcessing.render();
  };
}
