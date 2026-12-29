import * as THREE from 'three';

export interface FoldSceneOptions {
  canvas: HTMLCanvasElement;
  initialScrollProgress?: number;
}

const SEGMENT_COUNT = 16;
const FLAT_SEGMENTS = 3;
const FOLD_SEGMENTS = SEGMENT_COUNT - FLAT_SEGMENTS;
const SEGMENT_LENGTH = 11.5;
const ROAD_WIDTH = 13.5;

const MAX_FOLD_RAD = THREE.MathUtils.degToRad(76);
const MIN_FOLD_RAD = THREE.MathUtils.degToRad(4);
const MAX_YAW_RAD = THREE.MathUtils.degToRad(1.5);
const MAX_PITCH_RAD = THREE.MathUtils.degToRad(0.75);

function createFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Base cold slate concrete
  ctx.fillStyle = '#294853';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle vertical concrete ribs
  for (let x = 0; x < canvas.width; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(8, 18, 22, 0.32)' : 'rgba(138, 174, 185, 0.14)';
    ctx.fillRect(x, 0, 3, canvas.height);
  }

  // Floor slabs + recessed window bays
  const rows = 16;
  const cols = 6;
  const rowH = canvas.height / rows;
  const colW = canvas.width / cols;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Horizontal concrete spandrel
    ctx.fillStyle = '#365b67';
    ctx.fillRect(0, y, canvas.width, 6);

    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      // Recessed window shadow
      ctx.fillStyle = '#091419';
      ctx.fillRect(x + 5, y + 9, colW - 10, rowH - 13);

      // Subtle cool sky reflection in upper glass
      const seed = (r * 31 + c * 17) % 11;
      if (seed < 5) {
        ctx.fillStyle = 'rgba(138, 174, 185, 0.24)';
        ctx.fillRect(x + 6, y + 10, colW - 12, (rowH - 15) * 0.48);
      } else if (seed === 10) {
        // Rare faint interior tone (no neon)
        ctx.fillStyle = 'rgba(235, 241, 243, 0.13)';
        ctx.fillRect(x + 6, y + 10, colW - 12, rowH - 15);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function deterministicHash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export class FoldScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly fog: THREE.FogExp2;
  private readonly hingePivots: THREE.Group[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private scrollProgress: number;
  private targetYaw = 0;
  private targetPitch = 0;
  private currentYaw = 0;
  private currentPitch = 0;

  private isVisible = true;
  private isDisposed = false;
  private rafId: number | null = null;
  private needsRender = true;

  private readonly baseFogColor = new THREE.Color('#1d3841');
  private readonly voidColor = new THREE.Color('#081216');

  constructor(options: FoldSceneOptions) {
    this.canvas = options.canvas;
    this.scrollProgress = THREE.MathUtils.clamp(
      options.initialScrollProgress ?? 0,
      0,
      1
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = this.baseFogColor.clone();
    this.fog = new THREE.FogExp2('#1d3841', 0.0108);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 320);
    this.camera.position.set(0, 4.4, 8.5);
    this.camera.lookAt(0, 8.5, -60);

    this.setupLighting();
    this.buildCityCanyon();
    this.resize();
    this.applySceneState();
    this.renderOnce();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight('#d6e5ea', '#0c1c22', 1.75);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#e4eff2', 1.9);
    key.position.set(18, 52, -38);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#7ea1ac', 1.05);
    rim.position.set(-22, 20, 32);
    this.scene.add(rim);
  }

  private buildCityCanyon(): void {
    const facadeTex = createFacadeTexture();
    this.disposables.push(facadeTex);

    const roadMat = new THREE.MeshStandardMaterial({
      color: '#0c1a20',
      roughness: 0.92,
      metalness: 0.08,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: '#183038',
      roughness: 0.88,
      metalness: 0.05,
    });
    const roadLineMat = new THREE.MeshBasicMaterial({
      color: '#b8a76a',
    });
    const buildingMat = new THREE.MeshStandardMaterial({
      color: '#6b8e99',
      map: facadeTex,
      roughness: 0.85,
      metalness: 0.1,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: '#11232b',
      roughness: 0.92,
      metalness: 0.06,
    });

    this.disposables.push(
      roadMat,
      sidewalkMat,
      roadLineMat,
      buildingMat,
      roofMat
    );

    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH);
    roadGeo.rotateX(-Math.PI / 2);

    const sidewalkGeo = new THREE.BoxGeometry(3.2, 0.45, SEGMENT_LENGTH);
    const lineGeo = new THREE.PlaneGeometry(0.16, SEGMENT_LENGTH * 0.92);
    lineGeo.rotateX(-Math.PI / 2);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const rooftopGeo = new THREE.BoxGeometry(1, 1, 1);

    this.disposables.push(roadGeo, sidewalkGeo, lineGeo, boxGeo, rooftopGeo);

    // Distant pale daylight plane behind the canyon
    const glowGeo = new THREE.PlaneGeometry(240, 180);
    const glowMat = new THREE.MeshBasicMaterial({
      color: '#88aab4',
      transparent: true,
      opacity: 0.22,
      fog: false,
      depthWrite: false,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.position.set(0, 46, -155);
    this.scene.add(glowMesh);
    this.disposables.push(glowGeo, glowMat);

    // Chain segments so each distant segment hinges around the far edge of the previous one
    let parent: THREE.Object3D = this.scene;

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const pivot = new THREE.Group();
      if (i === 0) {
        pivot.position.set(0, 0, 10);
      } else {
        pivot.position.set(0, 0, -SEGMENT_LENGTH);
      }
      parent.add(pivot);
      this.hingePivots.push(pivot);

      const segCenterZ = -SEGMENT_LENGTH * 0.5;

      // Road surface
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.position.set(0, 0, segCenterZ);
      pivot.add(road);

      // Single muted yellow centre road line
      const centerLine = new THREE.Mesh(lineGeo, roadLineMat);
      centerLine.position.set(0, 0.03, segCenterZ);
      pivot.add(centerLine);

      // Sidewalks
      const leftWalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      leftWalk.position.set(-(ROAD_WIDTH * 0.5 + 1.6), 0.22, segCenterZ);
      pivot.add(leftWalk);

      const rightWalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      rightWalk.position.set(ROAD_WIDTH * 0.5 + 1.6, 0.22, segCenterZ);
      pivot.add(rightWalk);

      // Left & right architectural façades (2 tiers deep per side via instancing per segment)
      const buildingCount = 8;
      const bInst = new THREE.InstancedMesh(boxGeo, buildingMat, buildingCount);
      const rInst = new THREE.InstancedMesh(rooftopGeo, roofMat, buildingCount);
      const dummy = new THREE.Object3D();

      let idx = 0;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
          for (let sub = 0; sub < 2; sub++) {
            const h1 = deterministicHash(i * 19 + idx * 7 + 1);
            const h2 = deterministicHash(i * 23 + idx * 11 + 3);
            const h3 = deterministicHash(i * 29 + idx * 13 + 5);

            const width = 6.2 + h1 * 4.4;
            const depth = SEGMENT_LENGTH * 0.46 + h2 * 0.9;
            const baseHeight = row === 0 ? 15 + h3 * 22 : 26 + h3 * 30;
            const xOffset =
              side *
              (ROAD_WIDTH * 0.5 + 3.2 + width * 0.5 + row * 9.5 + h1 * 1.1);
            const zOffset =
              -SEGMENT_LENGTH * (0.25 + sub * 0.5) + (h2 - 0.5) * 0.6;

            dummy.position.set(xOffset, baseHeight * 0.5, zOffset);
            dummy.scale.set(width, baseHeight, depth);
            dummy.updateMatrix();
            bInst.setMatrixAt(idx, dummy.matrix);

            // Irregular rooftop penthouse / mechanical block
            const roofH = 1.4 + h1 * 3.4;
            dummy.position.set(
              xOffset - side * 0.4,
              baseHeight + roofH * 0.5,
              zOffset
            );
            dummy.scale.set(width * 0.58, roofH, depth * 0.58);
            dummy.updateMatrix();
            rInst.setMatrixAt(idx, dummy.matrix);

            idx += 1;
          }
        }
      }

      bInst.instanceMatrix.needsUpdate = true;
      rInst.instanceMatrix.needsUpdate = true;
      pivot.add(bInst);
      pivot.add(rInst);

      parent = pivot;
    }
  }

  public setScrollProgress(progress: number): void {
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);
    if (Math.abs(clamped - this.scrollProgress) > 0.0005) {
      this.scrollProgress = clamped;
      this.requestRender();
    }
  }

  public setPointer(normX: number, normY: number): void {
    this.targetYaw = THREE.MathUtils.clamp(-normX, -1, 1) * MAX_YAW_RAD;
    this.targetPitch = THREE.MathUtils.clamp(-normY, -1, 1) * MAX_PITCH_RAD;
    this.requestRender();
  }

  public setVisible(visible: boolean): void {
    this.isVisible = visible;
    if (visible && this.needsRender) {
      this.startLoop();
    } else if (!visible && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(): void {
    if (this.isDisposed) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  private requestRender(): void {
    if (this.isDisposed) return;
    this.needsRender = true;
    if (this.isVisible) {
      this.startLoop();
    }
  }

  private startLoop(): void {
    if (this.rafId !== null || this.isDisposed) return;
    const tick = () => {
      this.rafId = null;
      if (this.isDisposed || !this.isVisible) return;

      const dy = this.targetYaw - this.currentYaw;
      const dp = this.targetPitch - this.currentPitch;
      this.currentYaw += dy * 0.09;
      this.currentPitch += dp * 0.09;

      const pointerSettled = Math.abs(dy) < 0.00015 && Math.abs(dp) < 0.00015;
      if (pointerSettled) {
        this.currentYaw = this.targetYaw;
        this.currentPitch = this.targetPitch;
      }

      this.applySceneState();
      this.renderOnce();

      if (!pointerSettled) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.needsRender = false;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private applySceneState(): void {
    // First 65% of scroll unfolds the horizon from ~76deg to ~4deg
    const unfoldT = THREE.MathUtils.clamp(this.scrollProgress / 0.65, 0, 1);
    const easedUnfold = 1 - Math.pow(1 - unfoldT, 2.2);
    const totalFoldRad = THREE.MathUtils.lerp(
      MAX_FOLD_RAD,
      MIN_FOLD_RAD,
      easedUnfold
    );

    // Final 35% of scroll dissolves architecture into #081216
    const dissolveT = THREE.MathUtils.clamp(
      (this.scrollProgress - 0.65) / 0.35,
      0,
      1
    );

    const perSegmentAngle = totalFoldRad / FOLD_SEGMENTS;
    for (let i = 0; i < this.hingePivots.length; i++) {
      if (i < FLAT_SEGMENTS) {
        this.hingePivots[i].rotation.x = 0;
      } else {
        // Slightly progressive hinge curve so the bend initiates smoothly
        const segWeight =
          0.75 + 0.5 * ((i - FLAT_SEGMENTS) / Math.max(FOLD_SEGMENTS - 1, 1));
        this.hingePivots[i].rotation.x = perSegmentAngle * segWeight;
      }
    }

    // Camera subtly rises and settles horizontal as the street unfolds
    this.camera.position.set(
      0,
      THREE.MathUtils.lerp(4.2, 6.2, easedUnfold),
      THREE.MathUtils.lerp(8.5, 13.5, easedUnfold)
    );

    const lookY = THREE.MathUtils.lerp(9.2, 4.4, easedUnfold);
    const lookZ = -60;
    const lookTarget = new THREE.Vector3(
      Math.sin(this.currentYaw) * 60,
      lookY + Math.sin(this.currentPitch) * 60,
      lookZ
    );
    this.camera.lookAt(lookTarget);

    // Fog recedes slightly during unfold, then deepens to void during dissolve
    const blendedBg = this.baseFogColor.clone().lerp(this.voidColor, dissolveT);
    this.scene.background = blendedBg;
    this.fog.color.copy(blendedBg);
    this.fog.density = THREE.MathUtils.lerp(
      0.0108,
      0.0086,
      easedUnfold
    ) + dissolveT * 0.018;
  }

  private renderOnce(): void {
    this.renderer.render(this.scene, this.camera);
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
    this.renderer.dispose();
  }
}
