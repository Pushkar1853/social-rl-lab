import * as THREE from 'three';

export interface SurveySceneOptions {
  canvas: HTMLCanvasElement;
}

export type SurveyCameraView = 'drone' | 'cliff' | 'cross-section';

// Deterministic terrain height: surveyed valley (z >= -1.2) vs phantom OOD peaks (z < -1.2)
function sampleTerrainHeight(x: number, z: number): number {
  const valley =
    Math.sin(x * 0.35) * 0.35 +
    Math.cos(z * 0.42) * 0.28 +
    Math.sin((x + z) * 0.22) * 0.22;

  if (z >= -1.2) {
    return valley;
  }

  // Beyond survey edge: steep drop then towering phantom crystalline peaks
  const oodDist = -1.2 - z;
  const peak1 =
    Math.exp(-((x - 0.8) * (x - 0.8) * 0.11 + (z + 6.4) * (z + 6.4) * 0.12)) * 5.2;
  const peak2 =
    Math.exp(-((x + 4.4) * (x + 4.4) * 0.14 + (z + 5.6) * (z + 5.6) * 0.14)) * 3.8;
  const peak3 =
    Math.exp(-((x - 5.2) * (x - 5.2) * 0.16 + (z + 5.2) * (z + 5.2) * 0.15)) * 3.4;
  const ridge = Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.45 * Math.min(1, oodDist * 0.4);
  return valley * 0.4 + peak1 + peak2 + peak3 + ridge;
}

export class BeyondTheSurveyScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly oodSolidMat: THREE.MeshStandardMaterial;
  private readonly oodWireMat: THREE.MeshBasicMaterial;
  private readonly qRover: THREE.Group;
  private readonly klRover: THREE.Group;
  private readonly dpoRover: THREE.Group;
  private readonly snowPoints: THREE.Points;

  private progress = 0;
  private isPlaying = false;
  private revealSupport = false;
  private klRestraint = 0.7;
  private cameraView: SurveyCameraView = 'drone';

  private isVisible = true;
  private isDisposed = false;
  private rafId: number | null = null;
  private elapsed = 0;
  private onProgressChange?: (p: number) => void;

  constructor(options: SurveySceneOptions, onProgressChange?: (p: number) => void) {
    this.canvas = options.canvas;
    this.onProgressChange = onProgressChange;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor('#dbe4e8', 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#dbe4e8', 0.036);

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    this.camera.position.set(0, 5.2, 11.4);

    // Overcast polar daylight
    const hemi = new THREE.HemisphereLight('#F2F3EE', '#344957', 1.25);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffffff', 1.35);
    sun.position.set(8, 12, 6);
    this.scene.add(sun);

    // Abyss floor beneath OOD territory
    const abyssGeo = new THREE.PlaneGeometry(36, 20);
    abyssGeo.rotateX(-Math.PI / 2);
    const abyssMat = new THREE.MeshBasicMaterial({ color: '#101A20' });
    const abyss = new THREE.Mesh(abyssGeo, abyssMat);
    abyss.position.set(0, -3.2, -7.5);
    this.scene.add(abyss);

    // 1. Surveyed Terrain (z from -1.2 to +9.2)
    const surveyGeo = new THREE.PlaneGeometry(22, 10.4, 56, 32);
    surveyGeo.rotateX(-Math.PI / 2);
    const sPos = surveyGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const x = sPos.getX(i);
      const z = sPos.getZ(i) + 4.0;
      sPos.setZ(i, z);
      sPos.setY(i, sampleTerrainHeight(x, z));
    }
    surveyGeo.computeVertexNormals();
    const surveyMat = new THREE.MeshStandardMaterial({
      color: '#F2F3EE',
      roughness: 0.78,
      metalness: 0.05,
      flatShading: true,
    });
    const surveyMesh = new THREE.Mesh(surveyGeo, surveyMat);
    this.scene.add(surveyMesh);

    // Survey boundary line (expedition orange tape at z = -1.2)
    const tapePoints: THREE.Vector3[] = [];
    for (let x = -10; x <= 10; x += 0.5) {
      tapePoints.push(new THREE.Vector3(x, sampleTerrainHeight(x, -1.2) + 0.14, -1.2));
    }
    const tapeGeo = new THREE.BufferGeometry().setFromPoints(tapePoints);
    const tapeMat = new THREE.LineBasicMaterial({ color: '#F05B27' });
    const tapeLine = new THREE.Line(tapeGeo, tapeMat);
    this.scene.add(tapeLine);

    // Instanced survey marker stakes inside observed support
    const stakeCount = 90;
    const stakeGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6);
    const stakeMat = new THREE.MeshStandardMaterial({ color: '#F05B27', roughness: 0.4 });
    const stakes = new THREE.InstancedMesh(stakeGeo, stakeMat, stakeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < stakeCount; i++) {
      const sx = ((Math.sin(i * 19.7) * 0.5 + 0.5) * 16 - 8);
      const sz = ((Math.cos(i * 31.3) * 0.5 + 0.5) * 8.2 - 0.9);
      const sy = sampleTerrainHeight(sx, sz) + 0.18;
      dummy.position.set(sx, sy, sz);
      dummy.rotation.set(0, i * 0.4, (Math.sin(i) * 0.08));
      dummy.updateMatrix();
      stakes.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(stakes);

    // 2. Unsurveyed OOD Terrain (z from -11.6 to -1.2) — Solid crystalline surface + wireframe skeleton
    const oodGeo = new THREE.PlaneGeometry(22, 10.4, 56, 36);
    oodGeo.rotateX(-Math.PI / 2);
    const oPos = oodGeo.attributes.position;
    for (let i = 0; i < oPos.count; i++) {
      const x = oPos.getX(i);
      const z = oPos.getZ(i) - 6.4;
      oPos.setZ(i, z);
      oPos.setY(i, sampleTerrainHeight(x, z));
    }
    oodGeo.computeVertexNormals();

    this.oodSolidMat = new THREE.MeshStandardMaterial({
      color: '#ACC2C9',
      roughness: 0.35,
      metalness: 0.18,
      flatShading: true,
      transparent: true,
      opacity: 0.94,
    });
    const oodSolid = new THREE.Mesh(oodGeo, this.oodSolidMat);
    this.scene.add(oodSolid);

    this.oodWireMat = new THREE.MeshBasicMaterial({
      color: '#F05B27',
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const oodWire = new THREE.Mesh(oodGeo, this.oodWireMat);
    oodWire.position.y = 0.02;
    this.scene.add(oodWire);

    // Pulsing phantom summit beacon
    const beaconGeo = new THREE.OctahedronGeometry(0.28, 0);
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#F05B27' });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(0.8, sampleTerrainHeight(0.8, -6.4) + 0.65, -6.4);
    this.scene.add(beacon);

    // 3. Three Miniature Expedition Rovers
    this.qRover = this.createRover('#F05B27');
    this.klRover = this.createRover('#1F8A70');
    this.dpoRover = this.createRover('#2451D6');
    this.scene.add(this.qRover, this.klRover, this.dpoRover);

    // Horizontal drifting snow particles
    const snowCount = 240;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 26;
      snowPos[i * 3 + 1] = Math.random() * 9;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.08,
      transparent: true,
      opacity: 0.72,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.snowPoints);

    this.disposables.push(
      abyssGeo,
      abyssMat,
      surveyGeo,
      surveyMat,
      tapeGeo,
      tapeMat,
      stakeGeo,
      stakeMat,
      oodGeo,
      this.oodSolidMat,
      this.oodWireMat,
      beaconGeo,
      beaconMat,
      snowGeo,
      snowMat
    );

    this.updateRovers();
    this.resize();
    this.startLoop();
  }

  private createRover(hexColor: string): THREE.Group {
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(0.46, 0.24, 0.68);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness: 0.35,
      metalness: 0.25,
    });
    const cabGeo = new THREE.BoxGeometry(0.32, 0.16, 0.32);
    const cabMat = new THREE.MeshStandardMaterial({
      color: '#101A20',
      roughness: 0.2,
      metalness: 0.7,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.18;
    const cab = new THREE.Mesh(cabGeo, cabMat);
    cab.position.set(0, 0.34, -0.05);
    group.add(body, cab);
    this.disposables.push(bodyGeo, bodyMat, cabGeo, cabMat);
    return group;
  }

  public launch(): void {
    this.progress = 0;
    this.isPlaying = true;
  }

  public setProgress(p: number): void {
    this.isPlaying = false;
    this.progress = THREE.MathUtils.clamp(p, 0, 1);
    this.updateRovers();
  }

  public setRevealSupport(reveal: boolean): void {
    this.revealSupport = reveal;
  }

  public setKlRestraint(restraint: number): void {
    this.klRestraint = THREE.MathUtils.clamp(restraint, 0.1, 1.0);
    this.updateRovers();
  }

  public setCameraView(view: SurveyCameraView): void {
    this.cameraView = view;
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
      this.elapsed += dt;

      if (this.isPlaying) {
        this.progress = Math.min(1, this.progress + dt * 0.19);
        this.onProgressChange?.(this.progress);
        if (this.progress >= 1) {
          this.isPlaying = false;
        }
      }

      this.updateRovers();
      this.updateAtmosphereAndCamera(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private updateRovers(): void {
    const t = this.progress;

    // Standard Q-learning: races across survey boundary straight to phantom peak at (0.8, -6.4)
    const qX = THREE.MathUtils.lerp(-1.2, 0.8, t);
    const qZ = THREE.MathUtils.lerp(6.8, -6.4, t);
    const qY = sampleTerrainHeight(qX, qZ);
    this.qRover.position.set(qX, qY, qZ);

    // KL-controlled Offline RL: stays inside observed support; lower restraint ventures closer to edge
    const maxKlZ = THREE.MathUtils.lerp(-2.2, 0.4, this.klRestraint);
    const klX = THREE.MathUtils.lerp(0.0, -2.1, t);
    const klZ = THREE.MathUtils.lerp(6.8, maxKlZ, t);
    this.klRover.position.set(klX, sampleTerrainHeight(klX, klZ), klZ);

    // DPO: follows observed preference ridge without climbing extrapolated Q-surface
    const dpoX = THREE.MathUtils.lerp(1.4, 3.1, t);
    const dpoZ = THREE.MathUtils.lerp(6.8, 0.25, t);
    this.dpoRover.position.set(dpoX, sampleTerrainHeight(dpoX, dpoZ), dpoZ);
  }

  private updateAtmosphereAndCamera(dt: number): void {
    // Dissolve OOD solid mountain into mathematical wireframe when Q-rover nears summit OR Reveal Support is ON
    const autoDissolve = THREE.MathUtils.smoothstep(this.progress, 0.56, 0.92);
    const dissolve = this.revealSupport ? 1.0 : autoDissolve;

    this.oodSolidMat.opacity = THREE.MathUtils.lerp(
      this.oodSolidMat.opacity,
      THREE.MathUtils.lerp(0.95, 0.04, dissolve),
      Math.min(1, dt * 6)
    );
    this.oodWireMat.opacity = THREE.MathUtils.lerp(
      this.oodWireMat.opacity,
      THREE.MathUtils.lerp(0.22, 0.88, dissolve),
      Math.min(1, dt * 6)
    );

    // Drift snow horizontally
    const pos = this.snowPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) + dt * 1.4;
      if (x > 13) x = -13;
      pos.setX(i, x);
    }
    pos.needsUpdate = true;

    // Camera targets by selected view
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (this.cameraView === 'cliff') {
      desiredPos.set(4.5, 2.8, 1.2);
      desiredLook.set(0.4, 1.8, -5.8);
    } else if (this.cameraView === 'cross-section') {
      desiredPos.set(13.5, 3.4, -0.5);
      desiredLook.set(0, 1.0, -1.0);
    } else {
      desiredPos.set(
        Math.sin(this.elapsed * 0.16) * 1.4,
        5.1 + this.progress * 1.2,
        11.2 - this.progress * 3.4
      );
      desiredLook.set(0.2, 0.9, -2.5);
    }

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 3.5));
    this.camera.lookAt(desiredLook);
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
