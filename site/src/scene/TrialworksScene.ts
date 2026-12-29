import * as THREE from 'three';

export const GRID_SIZE = 9;
export const START_CELL: readonly [number, number] = [0, 0];
export const GOAL_CELL: readonly [number, number] = [GRID_SIZE - 1, GRID_SIZE - 1];

export interface GridPoint {
  readonly r: number;
  readonly c: number;
}

export interface TrialworksSceneOptions {
  canvas: HTMLCanvasElement;
  onToggleCell?: (r: number, c: number) => void;
}

export type TrialworksCameraMode = 'overhead' | 'chase';

function cellToWorld(r: number, c: number): THREE.Vector3 {
  const half = (GRID_SIZE - 1) / 2;
  return new THREE.Vector3(c - half, 0, r - half);
}

export class TrialworksScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly tileMeshes: THREE.Mesh[] = [];
  private readonly wallMeshes: THREE.Mesh[][] = [];
  private readonly wallTargets: number[][] = [];
  private readonly antagonistMesh: THREE.Mesh;
  private readonly protagonistMesh: THREE.Mesh;
  private readonly playerMesh: THREE.Mesh;
  private readonly exitBeacon: THREE.Mesh;

  private antagonistPath: GridPoint[] = [];
  private protagonistPath: GridPoint[] = [];
  private runProgress = 0;
  private isRunning = false;
  private cameraMode: TrialworksCameraMode = 'overhead';
  private playerCell: GridPoint = { r: START_CELL[0], c: START_CELL[1] };

  private isVisible = true;
  private isDisposed = false;
  private rafId: number | null = null;
  private elapsed = 0;
  private onToggleCell?: (r: number, c: number) => void;

  constructor(options: TrialworksSceneOptions) {
    this.canvas = options.canvas;
    this.onToggleCell = options.onToggleCell;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor('#121312', 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#121312', 0.03);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(0, 11.2, 8.2);
    this.camera.lookAt(0, 0, 0);

    // Hard industrial fluorescent strips + furnace red exit glow
    const ambient = new THREE.AmbientLight('#444743', 0.8);
    this.scene.add(ambient);

    const overhead = new THREE.DirectionalLight('#DED9CD', 1.65);
    overhead.position.set(4, 14, 6);
    this.scene.add(overhead);

    const redExitLight = new THREE.PointLight('#E33225', 14, 11, 1.5);
    const goalWorld = cellToWorld(GOAL_CELL[0], GOAL_CELL[1]);
    redExitLight.position.set(goalWorld.x, 1.5, goalWorld.z);
    this.scene.add(redExitLight);

    // Subterranean grated steel deck
    const deckGeo = new THREE.BoxGeometry(GRID_SIZE + 1.2, 0.4, GRID_SIZE + 1.2);
    const deckMat = new THREE.MeshStandardMaterial({
      color: '#1b1d1b',
      roughness: 0.78,
      metalness: 0.45,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = -0.22;
    this.scene.add(deck);

    // Grid floor tiles + hydraulic concrete walls
    const tileGeo = new THREE.BoxGeometry(0.92, 0.06, 0.92);
    const tileMat = new THREE.MeshStandardMaterial({
      color: '#282a27',
      roughness: 0.7,
      metalness: 0.35,
    });
    const startMat = new THREE.MeshStandardMaterial({
      color: '#344524',
      emissive: '#BBD438',
      emissiveIntensity: 0.28,
      roughness: 0.5,
    });
    const goalMat = new THREE.MeshStandardMaterial({
      color: '#5c1814',
      emissive: '#E33225',
      emissiveIntensity: 0.65,
      roughness: 0.4,
    });
    const wallGeo = new THREE.BoxGeometry(0.9, 1.05, 0.9);
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#777972',
      roughness: 0.86,
      metalness: 0.14,
    });

    for (let r = 0; r < GRID_SIZE; r++) {
      this.wallMeshes[r] = [];
      this.wallTargets[r] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const pos = cellToWorld(r, c);
        const isStart = r === START_CELL[0] && c === START_CELL[1];
        const isGoal = r === GOAL_CELL[0] && c === GOAL_CELL[1];
        const tile = new THREE.Mesh(
          tileGeo,
          isStart ? startMat : isGoal ? goalMat : tileMat
        );
        tile.position.set(pos.x, 0, pos.z);
        tile.userData = { r, c };
        this.tileMeshes.push(tile);
        this.scene.add(tile);

        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.set(pos.x, -0.58, pos.z);
        wall.userData = { r, c };
        wall.visible = false;
        this.wallMeshes[r][c] = wall;
        this.wallTargets[r][c] = 0;
        this.scene.add(wall);
      }
    }

    // Furnace-red exit beacon pillar
    const beaconGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.35, 8);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#E33225',
      emissive: '#E33225',
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    this.exitBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    this.exitBeacon.position.set(goalWorld.x, 0.72, goalWorld.z);
    this.scene.add(this.exitBeacon);

    // Antagonist machine (hazard lime #BBD438)
    const botGeo = new THREE.BoxGeometry(0.42, 0.34, 0.42);
    const antMat = new THREE.MeshStandardMaterial({
      color: '#BBD438',
      emissive: '#BBD438',
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.4,
    });
    this.antagonistMesh = new THREE.Mesh(botGeo, antMat);
    const startWorld = cellToWorld(START_CELL[0], START_CELL[1]);
    this.antagonistMesh.position.set(startWorld.x - 0.16, 0.24, startWorld.z - 0.12);
    this.scene.add(this.antagonistMesh);

    // Protagonist machine (bone #DED9CD)
    const proMat = new THREE.MeshStandardMaterial({
      color: '#DED9CD',
      roughness: 0.35,
      metalness: 0.5,
    });
    this.protagonistMesh = new THREE.Mesh(botGeo, proMat);
    this.protagonistMesh.position.set(startWorld.x + 0.16, 0.24, startWorld.z + 0.12);
    this.scene.add(this.protagonistMesh);

    // Player-driven test machine (compact glowing ring-drone)
    const playerGeo = new THREE.OctahedronGeometry(0.24, 0);
    const playerMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#E33225',
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    this.playerMesh = new THREE.Mesh(playerGeo, playerMat);
    this.playerMesh.position.set(startWorld.x, 0.55, startWorld.z);
    this.scene.add(this.playerMesh);

    this.disposables.push(
      deckGeo,
      deckMat,
      tileGeo,
      tileMat,
      startMat,
      goalMat,
      wallGeo,
      wallMat,
      beaconGeo,
      beaconMat,
      botGeo,
      antMat,
      proMat,
      playerGeo,
      playerMat
    );

    this.resize();
    this.startLoop();
  }

  public setGrid(walls: boolean[][]): void {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        this.wallTargets[r][c] = walls[r]?.[c] ? 1 : 0;
      }
    }
  }

  public setPaths(antagonist: GridPoint[], protagonist: GridPoint[], autoPlay: boolean): void {
    this.antagonistPath = antagonist;
    this.protagonistPath = protagonist;
    if (autoPlay) {
      this.runProgress = 0;
      this.isRunning = true;
    }
  }

  public setPlayerCell(cell: GridPoint): void {
    this.playerCell = cell;
  }

  public setCameraMode(mode: TrialworksCameraMode): void {
    this.cameraMode = mode;
  }

  public handleCanvasClick(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);

    const targets: THREE.Object3D[] = [...this.tileMeshes];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.wallMeshes[r][c].visible) {
          targets.push(this.wallMeshes[r][c]);
        }
      }
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const { r, c } = hits[0].object.userData as { r: number; c: number };
      this.onToggleCell?.(r, c);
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

  private samplePath(path: GridPoint[], progress: number, offsetX: number, offsetZ: number): THREE.Vector3 {
    if (path.length === 0) {
      const start = cellToWorld(START_CELL[0], START_CELL[1]);
      return new THREE.Vector3(start.x + offsetX, 0.24, start.z + offsetZ);
    }
    if (path.length === 1) {
      const p = cellToWorld(path[0].r, path[0].c);
      return new THREE.Vector3(p.x + offsetX, 0.24, p.z + offsetZ);
    }
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);
    const scaled = clamped * (path.length - 1);
    const idx = Math.max(0, Math.min(path.length - 2, Math.floor(scaled)));
    const frac = scaled - idx;
    const pA = path[idx];
    const pB = path[idx + 1];
    if (!pA || !pB) {
      const start = cellToWorld(START_CELL[0], START_CELL[1]);
      return new THREE.Vector3(start.x + offsetX, 0.24, start.z + offsetZ);
    }
    const a = cellToWorld(pA.r, pA.c);
    const b = cellToWorld(pB.r, pB.c);
    return new THREE.Vector3(
      THREE.MathUtils.lerp(a.x, b.x, frac) + offsetX,
      0.24,
      THREE.MathUtils.lerp(a.z, b.z, frac) + offsetZ
    );
  }

  private startLoop(): void {
    if (this.rafId !== null || this.isDisposed) return;
    let last = performance.now();

    const tick = (now: number) => {
      this.rafId = null;
      if (this.isDisposed || !this.isVisible) return;
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;
      this.elapsed += dt;

      // Smooth hydraulic concrete wall animation
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const wall = this.wallMeshes[r][c];
          const targetY = this.wallTargets[r][c] ? 0.54 : -0.62;
          wall.position.y = THREE.MathUtils.lerp(wall.position.y, targetY, Math.min(1, dt * 11));
          wall.visible = wall.position.y > -0.52;
        }
      }

      // Animate antagonist & protagonist runs
      if (this.isRunning) {
        this.runProgress = Math.min(1, this.runProgress + dt * 0.28);
        if (this.runProgress >= 1) {
          this.isRunning = false;
        }
      }

      this.antagonistMesh.position.copy(
        this.samplePath(this.antagonistPath, this.runProgress, -0.15, -0.1)
      );
      this.protagonistMesh.position.copy(
        this.samplePath(this.protagonistPath, this.runProgress, 0.15, 0.1)
      );

      const playerWorld = cellToWorld(this.playerCell.r, this.playerCell.c);
      this.playerMesh.position.lerp(
        new THREE.Vector3(playerWorld.x, 0.58 + Math.sin(this.elapsed * 4) * 0.06, playerWorld.z),
        Math.min(1, dt * 10)
      );
      this.playerMesh.rotation.y += dt * 1.6;

      this.exitBeacon.rotation.y += dt * 0.9;

      // Camera transition: Architectural Overhead vs Grounded Chase
      const desiredPos = new THREE.Vector3();
      const desiredLook = new THREE.Vector3();
      if (this.cameraMode === 'chase') {
        desiredPos.set(playerWorld.x - 2.6, 3.6, playerWorld.z + 3.8);
        desiredLook.set(playerWorld.x + 1.2, 0.3, playerWorld.z - 0.6);
      } else {
        const dist = this.camera.aspect < 0.8 ? 14.5 : 11.0;
        desiredPos.set(0, dist, dist * 0.72);
        desiredLook.set(0, 0, 0.2);
      }
      this.camera.position.lerp(desiredPos, Math.min(1, dt * 4.5));
      this.camera.lookAt(desiredLook);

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
    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables.length = 0;
    this.renderer.dispose();
  }
}
