import * as THREE from 'three';

export type CommonsDilemma = 'harvest' | 'cleanup';

export interface CommonsAgentInfo {
  readonly id: number;
  readonly name: string;
  readonly role: string;
  readonly actionA: string;
  readonly actionB: string;
  readonly neighborName: string;
  readonly shiftSummary: string;
  readonly color: string;
}

export const COMMONS_AGENTS: readonly CommonsAgentInfo[] = [
  {
    id: 0,
    name: 'Forager 01',
    role: 'Orchard West',
    actionA: 'Wait for regrowth',
    actionB: 'Harvest last apple',
    neighborName: 'Forager 02',
    shiftSummary: 'Waiting keeps Forager 02 in sustainable rotation instead of racing to deplete.',
    color: '#D98E54',
  },
  {
    id: 1,
    name: 'Forager 02',
    role: 'Bridge Crossing',
    actionA: 'Yield bridge',
    actionB: 'Cross immediately',
    neighborName: 'Forager 03',
    shiftSummary: 'Yielding shifts Forager 03 toward the eastern grove rather than crowding the bank.',
    color: '#C96A4B',
  },
  {
    id: 2,
    name: 'Forager 03',
    role: 'Riverbank East',
    actionA: 'Clear river silt',
    actionB: 'Collect fruit',
    neighborName: 'Forager 04',
    shiftSummary: 'Clearing silt increases downstream yield and shifts Forager 04 to reciprocate.',
    color: '#E3B963',
  },
  {
    id: 3,
    name: 'Forager 04',
    role: 'South Orchard',
    actionA: 'Share grove',
    actionB: 'Claim cluster',
    neighborName: 'Forager 05',
    shiftSummary: 'Sharing preserves canopy density and reduces extractive dashing by Forager 05.',
    color: '#A95C3A',
  },
  {
    id: 4,
    name: 'Forager 05',
    role: 'Reed Channel',
    actionA: 'Signal clean-up',
    actionB: 'Forage solo',
    neighborName: 'Forager 06',
    shiftSummary: 'Signaling raises Forager 06 probability of joining river maintenance.',
    color: '#D87D56',
  },
  {
    id: 5,
    name: 'Forager 06',
    role: 'North Terrace',
    actionA: 'Patrol commons',
    actionB: 'Take surplus',
    neighborName: 'Forager 01',
    shiftSummary: 'Patrolling coordinates with Forager 01 to avoid simultaneous over-harvesting.',
    color: '#C28A5B',
  },
];

export interface LivingCommonsSceneOptions {
  canvas: HTMLCanvasElement;
  onSelectAgent?: (agentId: number | null) => void;
}

export class LivingCommonsScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly basinGroup = new THREE.Group();
  private readonly agentGroups: THREE.Group[] = [];
  private readonly agentHitMeshes: THREE.Mesh[] = [];
  private readonly threadLines: THREE.Line[] = [];
  private readonly ghostGroup = new THREE.Group();
  private readonly harvestApples: THREE.Mesh[] = [];
  private readonly cleanupWaste: THREE.Mesh[] = [];
  private readonly waterMat: THREE.MeshStandardMaterial;

  private influenceOn = false;
  private dilemma: CommonsDilemma = 'harvest';
  private selectedAgentId: number | null = null;

  private isVisible = true;
  private isDisposed = false;
  private rafId: number | null = null;
  private simTime = 0;
  private onSelectAgent?: (agentId: number | null) => void;

  constructor(options: LivingCommonsSceneOptions) {
    this.canvas = options.canvas;
    this.onSelectAgent = options.onSelectAgent;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor('#172b20', 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#172b20', 0.032);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(0, 7.6, 8.8);
    this.camera.lookAt(0, 0.2, 0);

    // Warm afternoon museum sunlight
    const hemi = new THREE.HemisphereLight('#EFE2C5', '#203C2B', 1.1);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff2d6', 1.85);
    sun.position.set(6, 11, 5);
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight('#789347', 0.55);
    fill.position.set(-6, 4, -5);
    this.scene.add(fill);

    // Ceramic terracotta basin
    const rimGeo = new THREE.TorusGeometry(4.45, 0.34, 18, 72);
    rimGeo.rotateX(Math.PI / 2);
    const clayMat = new THREE.MeshStandardMaterial({
      color: '#B96744',
      roughness: 0.72,
      metalness: 0.04,
    });
    const rim = new THREE.Mesh(rimGeo, clayMat);
    rim.position.y = 0.22;
    this.basinGroup.add(rim);

    const baseGeo = new THREE.CylinderGeometry(4.45, 3.85, 0.9, 64);
    const baseMesh = new THREE.Mesh(baseGeo, clayMat);
    baseMesh.position.y = -0.35;
    this.basinGroup.add(baseMesh);

    // Mossy habitat floor
    const floorGeo = new THREE.CircleGeometry(4.25, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#4e6b38',
      roughness: 0.9,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = 0.11;
    this.basinGroup.add(floor);

    // Winding water channel across basin
    const waterGeo = new THREE.PlaneGeometry(1.4, 8.2, 8, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const z = wPos.getZ(i);
      wPos.setX(i, wPos.getX(i) + Math.sin(z * 0.55) * 0.55);
    }
    waterGeo.computeVertexNormals();
    this.waterMat = new THREE.MeshStandardMaterial({
      color: '#4c8e8a',
      roughness: 0.22,
      metalness: 0.15,
    });
    const water = new THREE.Mesh(waterGeo, this.waterMat);
    water.position.y = 0.135;
    this.basinGroup.add(water);

    // Handcrafted wooden bridge across the river
    const bridgeGeo = new THREE.BoxGeometry(2.1, 0.12, 0.72);
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#8c5a37',
      roughness: 0.85,
    });
    const bridge = new THREE.Mesh(bridgeGeo, woodMat);
    bridge.position.set(0, 0.24, 0);
    this.basinGroup.add(bridge);

    // Low-poly orchard trees
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.75, 7);
    const foliageGeo = new THREE.DodecahedronGeometry(0.54, 0);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: '#203C2B',
      roughness: 0.88,
      flatShading: true,
    });
    const treeCoords: Array<[number, number]> = [
      [-2.6, -1.7],
      [-2.2, 1.8],
      [-1.5, -2.5],
      [2.5, -1.6],
      [2.4, 1.7],
      [1.7, 2.5],
      [-3.1, 0.1],
      [3.1, 0.2],
    ];
    for (const [tx, tz] of treeCoords) {
      const trunk = new THREE.Mesh(trunkGeo, woodMat);
      trunk.position.set(tx, 0.48, tz);
      const crown = new THREE.Mesh(foliageGeo, foliageMat);
      crown.position.set(tx, 1.02, tz);
      this.basinGroup.add(trunk, crown);
    }

    // Harvest apples (glowing warm red/gold orbs around orchard)
    const appleGeo = new THREE.SphereGeometry(0.11, 12, 10);
    const appleMat = new THREE.MeshStandardMaterial({
      color: '#e05a3a',
      emissive: '#8f2912',
      emissiveIntensity: 0.3,
      roughness: 0.4,
    });
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ax = side * (1.5 + ((i * 37) % 100) / 58);
      const az = ((i * 53) % 100) / 17 - 2.9;
      const apple = new THREE.Mesh(appleGeo, appleMat);
      apple.position.set(ax, 0.22, az);
      this.harvestApples.push(apple);
      this.basinGroup.add(apple);
    }

    // Cleanup river waste patches (visible in Cleanup mode)
    const wasteGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const wasteMat = new THREE.MeshStandardMaterial({
      color: '#5a503a',
      roughness: 0.95,
      flatShading: true,
    });
    for (let i = 0; i < 10; i++) {
      const wz = (i / 9) * 6.2 - 3.1;
      const wx = Math.sin(wz * 0.55) * 0.55 + ((i % 3) - 1) * 0.26;
      const waste = new THREE.Mesh(wasteGeo, wasteMat);
      waste.position.set(wx, 0.17, wz);
      waste.visible = false;
      this.cleanupWaste.push(waste);
      this.basinGroup.add(waste);
    }

    // 6 Autonomous Miniature Inhabitants
    const bodyGeo = new THREE.CapsuleGeometry(0.16, 0.24, 6, 12);
    const headGeo = new THREE.SphereGeometry(0.15, 14, 12);
    const ringGeo = new THREE.RingGeometry(0.24, 0.32, 24);
    ringGeo.rotateX(-Math.PI / 2);

    for (const info of COMMONS_AGENTS) {
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: info.color,
        roughness: 0.55,
      });
      const body = new THREE.Mesh(bodyGeo, mat);
      body.position.y = 0.32;
      body.userData = { agentId: info.id };

      const head = new THREE.Mesh(headGeo, mat);
      head.position.y = 0.62;
      head.userData = { agentId: info.id };

      const selRingMat = new THREE.MeshBasicMaterial({
        color: '#D6F47A',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
      });
      const selRing = new THREE.Mesh(ringGeo, selRingMat);
      selRing.position.y = 0.15;
      selRing.name = 'selectionRing';

      group.add(body, head, selRing);
      this.agentGroups.push(group);
      this.agentHitMeshes.push(body, head);
      this.basinGroup.add(group);
      this.disposables.push(mat, selRingMat);
    }

    // Causal Influence Threads (6 directed arcs between neighbor pairs)
    for (let i = 0; i < COMMONS_AGENTS.length; i++) {
      const lineGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(24 * 3);
      lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: '#D6F47A',
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      this.threadLines.push(line);
      this.basinGroup.add(line);
      this.disposables.push(lineGeo, lineMat);
    }

    this.basinGroup.add(this.ghostGroup);
    this.scene.add(this.basinGroup);

    this.disposables.push(
      rimGeo,
      clayMat,
      baseGeo,
      floorGeo,
      floorMat,
      waterGeo,
      this.waterMat,
      bridgeGeo,
      woodMat,
      trunkGeo,
      foliageGeo,
      foliageMat,
      appleGeo,
      appleMat,
      wasteGeo,
      wasteMat,
      bodyGeo,
      headGeo,
      ringGeo
    );

    this.updateAgentPositions();
    this.resize();
    this.startLoop();
  }

  public setInfluenceOn(on: boolean): void {
    this.influenceOn = on;
    this.updateEnvironmentVisuals();
  }

  public setDilemma(dilemma: CommonsDilemma): void {
    this.dilemma = dilemma;
    this.updateEnvironmentVisuals();
  }

  public selectAgent(agentId: number | null): void {
    this.selectedAgentId = agentId;
    this.rebuildCounterfactualGhosts();
    for (let i = 0; i < this.agentGroups.length; i++) {
      const ring = this.agentGroups[i].getObjectByName('selectionRing') as THREE.Mesh | undefined;
      if (ring && ring.material instanceof THREE.MeshBasicMaterial) {
        ring.material.opacity = agentId === i ? 0.95 : 0;
      }
    }
  }

  public pickAgentAt(clientX: number, clientY: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const hits = this.raycaster.intersectObjects(this.agentHitMeshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.agentId as number;
      const next = this.selectedAgentId === id ? null : id;
      this.selectAgent(next);
      this.onSelectAgent?.(next);
      return next;
    }
    return null;
  }

  private updateEnvironmentVisuals(): void {
    const isHarvest = this.dilemma === 'harvest';
    this.harvestApples.forEach((apple, idx) => {
      // With influence ON, more apples regenerate sustainably in the illustrative sandbox
      apple.visible = isHarvest && (this.influenceOn ? true : idx % 3 === 0);
    });
    this.cleanupWaste.forEach((waste, idx) => {
      // With influence ON, river is cleaner in Cleanup mode
      waste.visible = !isHarvest && (this.influenceOn ? idx % 4 === 0 : true);
    });
    this.waterMat.color.set(
      !isHarvest && !this.influenceOn ? '#5d6b56' : '#4c8e8a'
    );
  }

  private rebuildCounterfactualGhosts(): void {
    while (this.ghostGroup.children.length > 0) {
      const child = this.ghostGroup.children[0];
      this.ghostGroup.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    if (this.selectedAgentId === null) return;

    const origin = this.agentGroups[this.selectedAgentId].position.clone();
    const neighborIdx = (this.selectedAgentId + 1) % COMMONS_AGENTS.length;
    const neighborPos = this.agentGroups[neighborIdx].position.clone();

    // Two ghost counterfactual destinations (Action A: cooperative firefly green, Action B: extractive clay-orange)
    const destA = origin.clone().add(new THREE.Vector3(-0.95, 0, -0.75));
    const destB = origin.clone().add(new THREE.Vector3(0.95, 0, -0.65));

    const addGhostPath = (from: THREE.Vector3, to: THREE.Vector3, hex: string) => {
      const mid = from.clone().lerp(to, 0.5);
      mid.y += 0.65;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(from.x, 0.45, from.z),
        mid,
        new THREE.Vector3(to.x, 0.45, to.z)
      );
      const pts = curve.getPoints(20);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: hex });
      this.ghostGroup.add(new THREE.Line(lineGeo, lineMat));

      const ghostGeo = new THREE.SphereGeometry(0.18, 16, 12);
      const ghostMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.48,
        wireframe: true,
      });
      const ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
      ghostMesh.position.set(to.x, 0.45, to.z);
      this.ghostGroup.add(ghostMesh);
    };

    addGhostPath(origin, destA, '#D6F47A');
    addGhostPath(origin, destB, '#F07D4F');

    // Downstream predicted shift on neighbor
    const neighborShift = neighborPos.clone().add(new THREE.Vector3(0.6, 0, 0.6));
    addGhostPath(neighborPos, neighborShift, '#EFE2C5');
  }

  private updateAgentPositions(): void {
    const count = this.agentGroups.length;
    for (let i = 0; i < count; i++) {
      const phase = (i / count) * Math.PI * 2 + this.simTime * (this.influenceOn ? 0.34 : 0.52);
      const radius = this.dilemma === 'cleanup'
        ? 1.05 + (i % 2) * 1.35 + Math.sin(phase * 2) * 0.25
        : 1.85 + Math.sin(phase * 1.6 + i) * 0.85;
      const x = Math.cos(phase) * radius;
      const z = Math.sin(phase) * radius;
      this.agentGroups[i].position.set(x, 0.02, z);
      this.agentGroups[i].rotation.y = -phase;
    }

    // Update causal influence Bezier arcs
    for (let i = 0; i < count; i++) {
      const line = this.threadLines[i];
      const mat = line.material as THREE.LineBasicMaterial;
      const showAll = this.influenceOn;
      const isSelectedThread = this.selectedAgentId === i;
      mat.opacity = isSelectedThread ? 0.95 : showAll ? (this.selectedAgentId !== null ? 0.18 : 0.58) : 0;

      const a = this.agentGroups[i].position;
      const b = this.agentGroups[(i + 1) % count].position;
      const mid = new THREE.Vector3(
        (a.x + b.x) * 0.5,
        1.15 + (isSelectedThread ? 0.35 : 0),
        (a.z + b.z) * 0.5
      );
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x, 0.58, a.z),
        mid,
        new THREE.Vector3(b.x, 0.58, b.z)
      );
      const pts = curve.getPoints(23);
      const attr = line.geometry.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pts.length; k++) {
        attr.setXYZ(k, pts[k].x, pts[k].y, pts[k].z);
      }
      attr.needsUpdate = true;
    }
  }

  public setVisible(visible: boolean): void {
    this.isVisible = visible;
    if (visible) {
      this.startLoop();
    } else if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(): void {
    if (this.isDisposed) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    const dprCap = width < 768 ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
  }

  private startLoop(): void {
    if (this.rafId !== null || this.isDisposed) return;
    let last = performance.now();

    const tick = (now: number) => {
      this.rafId = null;
      if (this.isDisposed || !this.isVisible) return;
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;

      // Freeze society when an agent is selected so visitor can inspect counterfactuals
      if (this.selectedAgentId === null) {
        this.simTime += dt;
        this.basinGroup.rotation.y += dt * 0.06;
      }

      this.updateAgentPositions();
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.selectAgent(null);
    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables.length = 0;
    this.renderer.dispose();
  }
}
