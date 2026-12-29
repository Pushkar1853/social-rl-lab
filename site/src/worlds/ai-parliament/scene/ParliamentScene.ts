import * as THREE from 'three';
import { gsap } from 'gsap';
import type {
  AgentVisualStatus,
  EnforcementPulse,
  SimulationState,
} from '../simulation/types';
import {
  createChamberDisplaySurface,
  type ChamberDisplaySurface,
} from './displayCanvas';
import {
  createProceduralTextures,
  type ProceduralTextureSet,
} from './proceduralTextures';

export type CameraPreset = 'overview' | 'speaker' | 'table' | 'reset';

interface RobotRig {
  readonly seatIndex: number;
  readonly agentId: string;
  readonly side: 'left' | 'right';
  readonly tier: number;
  readonly root: THREE.Group;
  readonly torsoGroup: THREE.Group;
  readonly headGroup: THREE.Group;
  readonly visorMat: THREE.MeshStandardMaterial;
  readonly deskLightMat: THREE.MeshBasicMaterial;
  readonly basePosition: THREE.Vector3;
  readonly phase: number;
  status: AgentVisualStatus;
  expelFlashUntil: number;
}

interface ParliamentSceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  onSelectAgent: (agentId: string) => void;
  onHoverAgent?: (agentId: string | null) => void;
}

const STATUS_COLORS: Record<AgentVisualStatus, number> = {
  active: 0x65d6a4,
  audit: 0xf1bb65,
  juror: 0x83d8e8,
  expelled: 0xea7777,
};

export class ParliamentScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextureSet;
  private readonly displaySurface: ChamberDisplaySurface;
  private readonly robots: RobotRig[] = [];
  private readonly pickableMeshes: THREE.Object3D[] = [];
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly enforcementSpot: THREE.SpotLight;
  private readonly enforcementTarget: THREE.Object3D;
  private readonly speakerBarMat: THREE.MeshStandardMaterial;

  private readonly onSelectAgent: (agentId: string) => void;
  private readonly onHoverAgent?: (agentId: string | null) => void;

  private reducedMotion: boolean;
  private visible = true;
  private disposed = false;
  private rafId = 0;
  private clock = new THREE.Clock();

  // Camera spherical-like orbit rig
  private readonly cameraTarget = new THREE.Vector3(0, 2.2, -2.0);
  private readonly desiredTarget = new THREE.Vector3(0, 2.2, -2.0);
  private readonly desiredPos = new THREE.Vector3(0, 6.4, 12.6);
  private userOrbitYaw = 0;
  private userOrbitPitch = 0;
  private userZoom = 1.0;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private hoveredSeat: number | null = null;
  private lastEnforcementId = 0;

  constructor(options: ParliamentSceneOptions) {
    this.canvas = options.canvas;
    this.reducedMotion = options.reducedMotion;
    this.onSelectAgent = options.onSelectAgent;
    this.onHoverAgent = options.onHoverAgent;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1212);
    this.scene.fog = new THREE.FogExp2(0x0b1212, 0.022);

    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width || window.innerWidth);
    const height = Math.max(1, rect.height || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 80);
    this.camera.position.copy(this.desiredPos);
    this.camera.lookAt(this.cameraTarget);
    this.renderer.setSize(width, height, false);

    this.textures = createProceduralTextures();
    this.displaySurface = createChamberDisplaySurface();

    this.speakerBarMat = new THREE.MeshStandardMaterial({
      color: 0x83d8e8,
      emissive: 0x83d8e8,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });

    this.enforcementTarget = new THREE.Object3D();
    this.enforcementTarget.position.set(0, 1.5, -1.2);
    this.scene.add(this.enforcementTarget);

    this.enforcementSpot = new THREE.SpotLight(0xea7777, 0, 26, Math.PI / 7, 0.45, 1.2);
    this.enforcementSpot.position.set(0, 9.5, 1.0);
    this.enforcementSpot.target = this.enforcementTarget;
    this.scene.add(this.enforcementSpot);

    this.buildLighting();
    this.buildChamberArchitecture();
    this.buildTableAndSpeakerChair();
    this.buildCentralEvidenceDisplay();
    this.buildRobotPopulation();
    this.bindPointerEvents();

    this.animate();
  }

  private buildLighting(): void {
    const hemi = new THREE.HemisphereLight(0xf6ead6, 0x162421, 0.68);
    this.scene.add(hemi);

    // Warm clerestory key light
    const keyLight = new THREE.DirectionalLight(0xffe7c2, 1.45);
    keyLight.position.set(8.5, 13.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    this.scene.add(keyLight);

    // Cool subtle rim from opposite clerestory
    const rimLight = new THREE.DirectionalLight(0x9ac7cf, 0.52);
    rimLight.position.set(-9, 10, -6);
    this.scene.add(rimLight);

    // Warm architectural sconces along the Table & Speaker's Chair
    const tableGlow = new THREE.PointLight(0xe6c78d, 1.8, 16, 1.6);
    tableGlow.position.set(0, 3.6, -1.2);
    this.scene.add(tableGlow);

    const speakerGlow = new THREE.PointLight(0xd9b372, 1.9, 15, 1.5);
    speakerGlow.position.set(0, 4.8, -8.8);
    this.scene.add(speakerGlow);
  }

  private buildChamberArchitecture(): void {
    const oakMat = new THREE.MeshStandardMaterial({
      map: this.textures.oak,
      roughness: 0.62,
      metalness: 0.08,
    });
    const darkOakMat = new THREE.MeshStandardMaterial({
      color: 0x352218,
      map: this.textures.oak,
      roughness: 0.7,
      metalness: 0.05,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      map: this.textures.leather,
      roughness: 0.48,
      metalness: 0.06,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass,
      roughness: 0.28,
      metalness: 0.85,
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      map: this.textures.carpet,
      roughness: 0.88,
      metalness: 0.02,
    });

    // Main floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), darkOakMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Central Westminster carpet runner
    const runnerTex = this.textures.carpet;
    runnerTex.repeat.set(1, 4);
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 22), carpetMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, -1.0);
    runner.receiveShadow = true;
    this.scene.add(runner);

    // Brass dividing floor lines (the famous "two sword lengths" lines)
    for (const sx of [-2.05, 2.05]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 15.5), brassMat);
      line.position.set(sx, 0.02, -0.5);
      this.scene.add(line);
    }

    // Tiered opposing emerald-green leather benches (4 tiers on each side)
    const benchLength = 13.8;
    const benchCenterZ = -0.3;
    for (const side of [-1, 1]) {
      for (let tier = 0; tier < 4; tier++) {
        const baseX = side * (3.45 + tier * 1.32);
        const riserH = 0.24 + tier * 0.42;

        // Carved oak riser platform
        const riser = new THREE.Mesh(
          new THREE.BoxGeometry(1.36, riserH, benchLength + 0.4),
          darkOakMat
        );
        riser.position.set(baseX, riserH / 2, benchCenterZ);
        riser.receiveShadow = true;
        riser.castShadow = true;
        this.scene.add(riser);

        // Emerald tufted leather bench cushion
        const cushion = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.22, benchLength),
          leatherMat
        );
        cushion.position.set(baseX - side * 0.12, riserH + 0.34, benchCenterZ);
        cushion.castShadow = true;
        cushion.receiveShadow = true;
        this.scene.add(cushion);

        // Bench oak front rail & legs
        const frontRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.32, benchLength),
          oakMat
        );
        frontRail.position.set(baseX - side * 0.44, riserH + 0.16, benchCenterZ);
        this.scene.add(frontRail);

        // Emerald leather padded backrest
        const backrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.68, benchLength),
          leatherMat
        );
        backrest.position.set(baseX + side * 0.28, riserH + 0.68, benchCenterZ);
        backrest.castShadow = true;
        this.scene.add(backrest);

        // Carved oak top cap on backrest
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.08, benchLength + 0.08),
          oakMat
        );
        cap.position.set(baseX + side * 0.29, riserH + 1.05, benchCenterZ);
        this.scene.add(cap);
      }
    }

    // Warm dark English oak side walls & back wall
    const wallHeight = 10.5;
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, wallHeight, 26), oakMat);
      wall.position.set(side * 9.3, wallHeight / 2, -1.0);
      wall.receiveShadow = true;
      this.scene.add(wall);

      // Vertical pilasters along the oak paneling
      for (let z = -11; z <= 9; z += 3.3) {
        const pilaster = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, wallHeight, 0.42),
          darkOakMat
        );
        pilaster.position.set(side * 8.98, wallHeight / 2, z);
        this.scene.add(pilaster);

        // Brass sconce bracket
        const sconce = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.06, 0.28, 12),
          brassMat
        );
        sconce.position.set(side * 8.75, 4.4, z);
        this.scene.add(sconce);
      }

      // Upper Gothic-inspired arched clerestory windows + volumetric light shafts
      const windowGlowMat = new THREE.MeshBasicMaterial({
        color: 0xf4e3be,
        transparent: true,
        opacity: 0.72,
      });
      const shaftMat = new THREE.MeshBasicMaterial({
        color: 0xffe4b5,
        transparent: true,
        opacity: 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      for (let z = -7.6; z <= 5.6; z += 3.3) {
        // Rectangular lower pane + arched top
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), windowGlowMat);
        pane.position.set(side * 8.98, 7.6, z);
        pane.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        this.scene.add(pane);

        const arch = new THREE.Mesh(
          new THREE.CircleGeometry(0.75, 16, 0, Math.PI),
          windowGlowMat
        );
        arch.position.set(side * 8.98, 8.7, z);
        arch.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        this.scene.add(arch);

        // Volumetric clerestory light shaft angling down across the chamber
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 11.5), shaftMat);
        shaft.position.set(side * 4.8, 4.6, z);
        shaft.rotation.z = side * 0.62;
        shaft.rotation.y = side * 0.14;
        this.scene.add(shaft);
      }
    }

    // Far end wall behind the Speaker's Chair
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(19.2, wallHeight, 0.6), oakMat);
    backWall.position.set(0, wallHeight / 2, -12.4);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Coffered timber ceiling ribs
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 26), darkOakMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, wallHeight, -1.0);
    this.scene.add(ceiling);

    for (let z = -11; z <= 9; z += 3.3) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.42, 0.36), darkOakMat);
      beam.position.set(0, wallHeight - 0.2, z);
      this.scene.add(beam);
    }
  }

  private buildTableAndSpeakerChair(): void {
    const oakMat = new THREE.MeshStandardMaterial({
      map: this.textures.oak,
      roughness: 0.55,
      metalness: 0.1,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass,
      roughness: 0.26,
      metalness: 0.86,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      map: this.textures.leather,
      roughness: 0.45,
      metalness: 0.06,
    });

    // Table of the House
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0, -1.2);

    const tableBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 5.2), oakMat);
    tableBase.position.y = 0.46;
    tableBase.castShadow = true;
    tableBase.receiveShadow = true;
    tableGroup.add(tableBase);

    // Brass inlay border on Table top
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 5.36), oakMat);
    tableTop.position.y = 0.95;
    tableGroup.add(tableTop);

    const brassInlay = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.02, 5.38), brassMat);
    brassInlay.position.y = 0.995;
    tableGroup.add(brassInlay);

    // Twin Dispatch Boxes
    for (const dx of [-0.72, 0.72]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.58), oakMat);
      box.position.set(dx, 1.11, 0.35);
      box.castShadow = true;
      tableGroup.add(box);

      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.1), brassMat);
      clasp.position.set(dx, 1.16, 0.35);
      tableGroup.add(clasp);
    }

    // Ceremonial Brass Mace at the front of the Table
    const maceShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.4, 12),
      brassMat
    );
    maceShaft.rotation.z = Math.PI / 2;
    maceShaft.position.set(0, 1.08, 2.15);
    tableGroup.add(maceShaft);

    const maceHead = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), brassMat);
    maceHead.position.set(0.72, 1.08, 2.15);
    tableGroup.add(maceHead);

    this.scene.add(tableGroup);

    // Elevated carved-oak Speaker's Chair with canopy at far end
    const speakerGroup = new THREE.Group();
    speakerGroup.position.set(0, 0, -9.6);

    const dais = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 3.2), oakMat);
    dais.position.y = 0.275;
    dais.receiveShadow = true;
    speakerGroup.add(dais);

    const daisStep = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 3.8), oakMat);
    daisStep.position.set(0, 0.125, 0.2);
    speakerGroup.add(daisStep);

    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.6, 0.28), oakMat);
    chairBack.position.set(0, 2.35, -0.65);
    chairBack.castShadow = true;
    speakerGroup.add(chairBack);

    const chairCushion = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 1.0), leatherMat);
    chairCushion.position.set(0, 1.12, -0.05);
    speakerGroup.add(chairCushion);

    const chairPad = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.5, 0.12), leatherMat);
    chairPad.position.set(0, 2.0, -0.48);
    speakerGroup.add(chairPad);

    // Canopy hood & brass finials
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.26, 1.55), oakMat);
    canopy.position.set(0, 4.25, -0.1);
    canopy.castShadow = true;
    speakerGroup.add(canopy);

    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.6), brassMat);
    canopyTrim.position.set(0, 4.38, -0.1);
    speakerGroup.add(canopyTrim);

    for (const fx of [-1.05, 0, 1.05]) {
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 8), brassMat);
      finial.position.set(fx, 4.65, 0.55);
      speakerGroup.add(finial);
    }

    // Subtle cyan Speaker adjudication bar
    const speakerBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.06, 0.06),
      this.speakerBarMat
    );
    speakerBar.position.set(0, 3.85, 0.56);
    speakerGroup.add(speakerBar);

    this.scene.add(speakerGroup);
  }

  private buildCentralEvidenceDisplay(): void {
    const brassMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass,
      roughness: 0.25,
      metalness: 0.88,
    });

    const displayGroup = new THREE.Group();
    displayGroup.position.set(0, 4.65, -2.0);
    displayGroup.rotation.x = 0.09;

    const screenW = 6.2;
    const screenH = 3.1;

    // Translucent glass screen showing live dynamic CanvasTexture
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.displaySurface.texture,
      transparent: true,
      opacity: 0.94,
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
    displayGroup.add(screenMesh);

    // Subtle dark glass backing
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x0a1313,
      roughness: 0.25,
      metalness: 0.4,
      transparent: true,
      opacity: 0.86,
    });
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.14, screenH + 0.14, 0.06),
      backMat
    );
    backing.position.z = -0.04;
    displayGroup.add(backing);

    // Sleek brass frame rails
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.24, 0.08, 0.12), brassMat);
    topRail.position.y = screenH / 2 + 0.06;
    displayGroup.add(topRail);

    const botRail = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.24, 0.08, 0.12), brassMat);
    botRail.position.y = -screenH / 2 - 0.06;
    displayGroup.add(botRail);

    // Suspension brass cables up to ceiling
    for (const cx of [-2.55, 2.55]) {
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 5.4, 8),
        brassMat
      );
      cable.position.set(cx, screenH / 2 + 2.7, -0.02);
      displayGroup.add(cable);
    }

    this.scene.add(displayGroup);
  }

  private buildRobotPopulation(): void {
    // Shared materials for brushed ceramic / gunmetal chassis
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xced7d4,
      roughness: 0.36,
      metalness: 0.22,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x263335,
      roughness: 0.42,
      metalness: 0.68,
    });
    const brassAccentMat = new THREE.MeshStandardMaterial({
      map: this.textures.brass,
      roughness: 0.3,
      metalness: 0.85,
    });

    // Shared geometries (56 articulated seated robot researchers)
    const torsoGeo = new THREE.BoxGeometry(0.46, 0.54, 0.28);
    const shoulderGeo = new THREE.BoxGeometry(0.58, 0.12, 0.24);
    const neckGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.1, 10);
    const headGeo = new THREE.BoxGeometry(0.28, 0.24, 0.26);
    const visorGeo = new THREE.BoxGeometry(0.24, 0.075, 0.04);
    const lapGeo = new THREE.BoxGeometry(0.44, 0.14, 0.34);
    const deskLightGeo = new THREE.BoxGeometry(0.16, 0.025, 0.04);

    // 56 seats: 28 left (even indices), 28 right (odd indices), 4 tiers × 7 per tier
    for (let seatIndex = 0; seatIndex < 56; seatIndex++) {
      const side: 'left' | 'right' = seatIndex % 2 === 0 ? 'left' : 'right';
      const sideSign = side === 'left' ? -1 : 1;
      const sideLocal = Math.floor(seatIndex / 2); // 0..27
      const tier = Math.floor(sideLocal / 7); // 0..3
      const col = sideLocal % 7; // 0..6

      const x = sideSign * (3.45 + tier * 1.32) - sideSign * 0.1;
      const riserH = 0.24 + tier * 0.42;
      const y = riserH + 0.45;
      const z = -6.1 + col * 1.94;

      const agentId = `prover-${String(seatIndex + 1).padStart(3, '0')}`;

      const root = new THREE.Group();
      root.position.set(x, y, z);
      root.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;

      const visorMat = new THREE.MeshStandardMaterial({
        color: STATUS_COLORS.active,
        emissive: STATUS_COLORS.active,
        emissiveIntensity: 1.05,
        roughness: 0.18,
      });

      const deskLightMat = new THREE.MeshBasicMaterial({
        color: STATUS_COLORS.active,
      });

      // Seated lap/lower chassis
      const lap = new THREE.Mesh(lapGeo, gunmetalMat);
      lap.position.set(0, 0.06, 0.08);
      root.add(lap);

      // Torso group (leans forward during deliberation)
      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.14, -0.02);

      const torso = new THREE.Mesh(torsoGeo, ceramicMat);
      torso.position.y = 0.27;
      torso.castShadow = true;
      torso.userData.agentId = agentId;
      torso.userData.seatIndex = seatIndex;
      torsoGroup.add(torso);
      this.pickableMeshes.push(torso);

      const shoulders = new THREE.Mesh(shoulderGeo, gunmetalMat);
      shoulders.position.y = 0.5;
      torsoGroup.add(shoulders);

      const chestPin = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.03, 0.02),
        brassAccentMat
      );
      chestPin.position.set(0, 0.36, 0.145);
      torsoGroup.add(chestPin);

      // Head group (gentle idle gaze)
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.62, 0);

      const neck = new THREE.Mesh(neckGeo, gunmetalMat);
      neck.position.y = -0.04;
      headGroup.add(neck);

      const head = new THREE.Mesh(headGeo, ceramicMat);
      head.position.y = 0.1;
      head.castShadow = true;
      head.userData.agentId = agentId;
      head.userData.seatIndex = seatIndex;
      headGroup.add(head);
      this.pickableMeshes.push(head);

      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 0.11, 0.13);
      visor.userData.agentId = agentId;
      visor.userData.seatIndex = seatIndex;
      headGroup.add(visor);
      this.pickableMeshes.push(visor);

      torsoGroup.add(headGroup);
      root.add(torsoGroup);

      // Subtle bench front indicator bar
      const deskLight = new THREE.Mesh(deskLightGeo, deskLightMat);
      deskLight.position.set(0, -0.06, 0.32);
      root.add(deskLight);

      this.scene.add(root);
      this.robots.push({
        seatIndex,
        agentId,
        side,
        tier,
        root,
        torsoGroup,
        headGroup,
        visorMat,
        deskLightMat,
        basePosition: new THREE.Vector3(x, y, z),
        phase: seatIndex * 0.73,
        status: 'active',
        expelFlashUntil: 0,
      });
    }
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  private updatePointerNDC(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isDragging) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.hypot(dx, dy) > 5) {
        this.dragMoved = true;
      }
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;

      this.userOrbitYaw = THREE.MathUtils.clamp(
        this.userOrbitYaw - dx * 0.0045,
        -0.78,
        0.78
      );
      this.userOrbitPitch = THREE.MathUtils.clamp(
        this.userOrbitPitch + dy * 0.003,
        -0.25,
        0.38
      );
      return;
    }

    // Hover raycasting only when pointer is over the canvas
    const rect = this.canvas.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      if (this.hoveredSeat !== null) {
        this.hoveredSeat = null;
        this.canvas.style.cursor = 'grab';
        this.onHoverAgent?.(null);
      }
      return;
    }

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickableMeshes, false);
    if (hits.length > 0) {
      const seat = hits[0].object.userData.seatIndex as number;
      const agentId = hits[0].object.userData.agentId as string;
      if (this.hoveredSeat !== seat) {
        this.hoveredSeat = seat;
        this.canvas.style.cursor = 'pointer';
        this.onHoverAgent?.(agentId);
      }
    } else if (this.hoveredSeat !== null) {
      this.hoveredSeat = null;
      this.canvas.style.cursor = 'grab';
      this.onHoverAgent?.(null);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.dragMoved) return;

    const rect = this.canvas.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      return;
    }

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickableMeshes, false);
    if (hits.length > 0) {
      const agentId = hits[0].object.userData.agentId as string;
      const seatIndex = hits[0].object.userData.seatIndex as number;
      this.focusAgent(seatIndex);
      this.onSelectAgent(agentId);
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    // Only zoom gently if Alt/Ctrl pressed or pointer is dragging; allow normal page scroll to essay!
    if (!e.ctrlKey && !e.metaKey) return;
    this.userZoom = THREE.MathUtils.clamp(
      this.userZoom + e.deltaY * 0.0008,
      0.72,
      1.28
    );
  };

  public syncState(state: SimulationState): void {
    this.displaySurface.update(state);

    const now = performance.now();
    for (const robot of this.robots) {
      const agent = state.agents[robot.seatIndex];
      if (!agent) continue;

      const prevStatus = robot.status;
      robot.status = agent.visualStatus;

      if (prevStatus !== 'expelled' && agent.visualStatus === 'expelled') {
        robot.expelFlashUntil = now + 1800;
      }

      const hex = STATUS_COLORS[agent.visualStatus];
      robot.visorMat.color.setHex(hex);
      robot.visorMat.emissive.setHex(hex);
      robot.deskLightMat.color.setHex(
        agent.visualStatus === 'expelled' ? 0x2a1416 : hex
      );
    }

    // Trigger enforcement spotlight & camera choreography if a new enforcement fired
    if (
      state.lastEnforcement &&
      state.lastEnforcement.id !== this.lastEnforcementId
    ) {
      this.lastEnforcementId = state.lastEnforcement.id;
      this.triggerEnforcement(state.lastEnforcement);
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    const dur = this.reducedMotion ? 0.01 : 1.15;
    this.userOrbitYaw = 0;
    this.userOrbitPitch = 0;
    this.userZoom = 1.0;

    if (preset === 'overview' || preset === 'reset') {
      gsap.to(this.desiredPos, {
        x: 0,
        y: 6.4,
        z: 12.6,
        duration: dur,
        ease: 'power3.inOut',
        overwrite: 'auto',
      });
      gsap.to(this.desiredTarget, {
        x: 0,
        y: 2.2,
        z: -2.0,
        duration: dur,
        ease: 'power3.inOut',
        overwrite: 'auto',
      });
    } else if (preset === 'speaker') {
      gsap.to(this.desiredPos, {
        x: 0,
        y: 3.4,
        z: -1.8,
        duration: dur,
        ease: 'power3.inOut',
        overwrite: 'auto',
      });
      gsap.to(this.desiredTarget, {
        x: 0,
        y: 2.5,
        z: -9.6,
        duration: dur,
        ease: 'power3.inOut',
        overwrite: 'auto',
      });
    } else if (preset === 'table') {
      gsap.to(this.desiredPos, {
        x: 3.2,
        y: 3.6,
        z: 4.8,
        duration: dur,
        ease: 'power3.inOut',
        overwrite: 'auto',
      });
      gsap.to(this.desiredTarget, {
        x: 0,
        y: 2.8,
        z: -1.6,
        duration: dur,
        ease: 'power3.inOut',
        overwrite: 'auto',
      });
    }
  }

  public focusAgent(seatIndex: number): void {
    const rig = this.robots[seatIndex];
    if (!rig) return;
    const dur = this.reducedMotion ? 0.01 : 0.95;
    const sideSign = rig.side === 'left' ? -1 : 1;
    this.userOrbitYaw = 0;
    this.userOrbitPitch = 0;

    gsap.to(this.desiredTarget, {
      x: rig.basePosition.x,
      y: rig.basePosition.y + 0.65,
      z: rig.basePosition.z,
      duration: dur,
      ease: 'power3.out',
      overwrite: 'auto',
    });
    gsap.to(this.desiredPos, {
      x: rig.basePosition.x - sideSign * 3.8,
      y: rig.basePosition.y + 1.9,
      z: rig.basePosition.z + 2.5,
      duration: dur,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }

  public focusJury(): void {
    const dur = this.reducedMotion ? 0.01 : 1.05;
    this.userOrbitYaw = 0;
    this.userOrbitPitch = 0;
    gsap.to(this.desiredPos, {
      x: 0,
      y: 5.2,
      z: 9.4,
      duration: dur,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
    gsap.to(this.desiredTarget, {
      x: 0,
      y: 3.4,
      z: -2.0,
      duration: dur,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
  }

  private triggerEnforcement(pulse: EnforcementPulse): void {
    if (
      pulse.type === 'sanction_agent' &&
      pulse.passed &&
      typeof pulse.targetSeatIndex === 'number'
    ) {
      const rig = this.robots[pulse.targetSeatIndex];
      if (rig) {
        this.focusAgent(pulse.targetSeatIndex);
        this.enforcementSpot.color.setHex(0xea7777);
        this.enforcementTarget.position.copy(rig.basePosition);
        gsap.fromTo(
          this.enforcementSpot,
          { intensity: 16 },
          { intensity: 0, duration: this.reducedMotion ? 0.1 : 2.6, ease: 'power2.out' }
        );
      }
    } else if (pulse.passed) {
      this.enforcementSpot.color.setHex(0x65d6a4);
      this.enforcementTarget.position.set(0, 3.8, -1.8);
      gsap.fromTo(
        this.enforcementSpot,
        { intensity: 10 },
        { intensity: 0, duration: this.reducedMotion ? 0.1 : 1.8, ease: 'power2.out' }
      );
    }
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  public setVisible(value: boolean): void {
    this.visible = value;
  }

  public resize(): void {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    if (!this.visible) return;

    const elapsed = this.clock.getElapsedTime();
    const now = performance.now();

    // Subtle dignified establishing orbit + user drag offset
    const autoSway = this.reducedMotion ? 0 : Math.sin(elapsed * 0.18) * 0.72;
    const baseOffset = this.desiredPos.clone().sub(this.desiredTarget);
    baseOffset.multiplyScalar(this.userZoom);
    baseOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.userOrbitYaw);

    const targetCamPos = this.desiredTarget
      .clone()
      .add(baseOffset)
      .add(new THREE.Vector3(autoSway, this.userOrbitPitch * 5.0, 0));

    // Clamp cleanly inside chamber walls
    targetCamPos.x = THREE.MathUtils.clamp(targetCamPos.x, -7.8, 7.8);
    targetCamPos.y = THREE.MathUtils.clamp(targetCamPos.y, 1.6, 9.2);
    targetCamPos.z = THREE.MathUtils.clamp(targetCamPos.z, -8.5, 14.5);

    this.camera.position.lerp(targetCamPos, this.reducedMotion ? 1 : 0.08);
    this.cameraTarget.lerp(this.desiredTarget, this.reducedMotion ? 1 : 0.1);
    this.camera.lookAt(this.cameraTarget);

    // Subtle idle animations & status lighting on the 56 seated robots
    for (const robot of this.robots) {
      const p = robot.phase;
      if (robot.status === 'expelled') {
        const flashing = now < robot.expelFlashUntil;
        robot.visorMat.emissiveIntensity = flashing
          ? 1.5 + Math.sin(elapsed * 18) * 1.1
          : 0.06;
        robot.torsoGroup.rotation.x = THREE.MathUtils.lerp(
          robot.torsoGroup.rotation.x,
          0.32,
          0.08
        );
        robot.headGroup.rotation.x = 0.25;
        robot.headGroup.rotation.y = 0;
        continue;
      }

      if (this.reducedMotion) {
        robot.visorMat.emissiveIntensity = robot.status === 'juror' ? 1.5 : 1.0;
        robot.torsoGroup.rotation.x = 0;
        robot.headGroup.rotation.y = 0;
        continue;
      }

      // Gentle head gaze & torso lean
      robot.headGroup.rotation.y = Math.sin(elapsed * 0.65 + p) * 0.22;
      robot.headGroup.rotation.x = Math.sin(elapsed * 0.4 + p * 1.3) * 0.06;

      const targetLean =
        robot.status === 'juror'
          ? 0.16
          : robot.status === 'audit'
          ? 0.1
          : Math.sin(elapsed * 0.5 + p) * 0.03;
      robot.torsoGroup.rotation.x = THREE.MathUtils.lerp(
        robot.torsoGroup.rotation.x,
        targetLean,
        0.08
      );

      if (robot.status === 'juror') {
        robot.visorMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 6.0 + p) * 0.7;
      } else if (robot.status === 'audit') {
        robot.visorMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 3.5 + p) * 0.35;
      } else {
        const hoverBoost = this.hoveredSeat === robot.seatIndex ? 0.85 : 0;
        robot.visorMat.emissiveIntensity = 0.9 + hoverBoost;
      }
    }

    this.speakerBarMat.emissiveIntensity = this.reducedMotion
      ? 0.9
      : 0.75 + Math.sin(elapsed * 1.8) * 0.25;

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);

    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);

    gsap.killTweensOf(this.desiredPos);
    gsap.killTweensOf(this.desiredTarget);
    gsap.killTweensOf(this.enforcementSpot);

    this.textures.dispose();
    this.displaySurface.dispose();

    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeos.add(obj.geometry);
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !disposedMats.has(m)) {
            m.dispose();
            disposedMats.add(m);
          }
        }
      }
    });

    this.renderer.dispose();
  }
}
