import * as THREE from 'three';

export interface TetherSceneOptions {
  canvas: HTMLCanvasElement;
}

export class TetherObservatoryScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly refSphere: THREE.Mesh;
  private readonly policyGroup: THREE.Group;
  private readonly policySphere: THREE.Mesh;
  private readonly policyMat: THREE.MeshStandardMaterial;
  private readonly sunGroup: THREE.Group;
  private readonly blindSpotCone: THREE.Mesh;
  private readonly blindSpotMat: THREE.MeshBasicMaterial;
  private readonly tetherLine: THREE.Mesh;
  private readonly tetherMat: THREE.MeshStandardMaterial;
  private readonly outerRing: THREE.Mesh;
  private readonly dustPoints: THREE.Points;

  private beta = 0.65;
  private targetOrbitAngle = 0.18;
  private currentOrbitAngle = 0.18;
  private targetOrbitElev = 0.28;
  private currentOrbitElev = 0.28;
  private revealBlindSpots = false;

  private isVisible = true;
  private isDisposed = false;
  private rafId: number | null = null;
  private elapsed = 0;

  private readonly refPos = new THREE.Vector3(-2.6, 0.15, 0);
  private readonly sunPos = new THREE.Vector3(3.15, 0.15, 0);
  private readonly policyPos = new THREE.Vector3(-0.3, 0.15, 0);

  constructor(options: TetherSceneOptions) {
    this.canvas = options.canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor('#080B10', 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#080B10', 0.028);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(0, 2.2, 10.2);

    // Lighting: solar rim light + cool lunar fill
    const ambient = new THREE.AmbientLight('#1f293d', 0.65);
    this.scene.add(ambient);

    const sunLight = new THREE.PointLight('#FF9D35', 22, 26, 1.4);
    sunLight.position.copy(this.sunPos);
    this.scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#E9E5D8', 1.1);
    rimLight.position.set(-7, 5, 4);
    this.scene.add(rimLight);

    // Dark planetary limb below the instrument
    const planetGeo = new THREE.SphereGeometry(18, 64, 32);
    const planetMat = new THREE.MeshStandardMaterial({
      color: '#0b1018',
      roughness: 0.92,
      metalness: 0.08,
    });
    const planet = new THREE.Mesh(planetGeo, planetMat);
    planet.position.set(0, -19.6, -2);
    this.scene.add(planet);

    // Atmospheric rim arc on planet
    const limbGeo = new THREE.TorusGeometry(18.08, 0.045, 12, 96, Math.PI * 0.45);
    const limbMat = new THREE.MeshBasicMaterial({
      color: '#B58A4F',
      transparent: true,
      opacity: 0.42,
    });
    const limb = new THREE.Mesh(limbGeo, limbMat);
    limb.position.set(0, -19.6, -1.8);
    limb.rotation.z = Math.PI * 0.275;
    this.scene.add(limb);

    // Brass orbital instrument rings
    const outerRingGeo = new THREE.TorusGeometry(4.45, 0.032, 16, 128);
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#B58A4F',
      roughness: 0.32,
      metalness: 0.88,
    });
    this.outerRing = new THREE.Mesh(outerRingGeo, brassMat);
    this.outerRing.rotation.x = Math.PI / 2 - 0.14;
    this.scene.add(this.outerRing);

    const innerRingGeo = new THREE.TorusGeometry(3.25, 0.015, 12, 96);
    const dimBrassMat = new THREE.MeshStandardMaterial({
      color: '#7a5c32',
      roughness: 0.45,
      metalness: 0.8,
      transparent: true,
      opacity: 0.72,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, dimBrassMat);
    innerRing.rotation.x = Math.PI / 2 + 0.1;
    this.scene.add(innerRing);

    // Engraved degree ticks along outer ring
    const tickGeo = new THREE.BoxGeometry(0.02, 0.02, 0.16);
    const tickGroup = new THREE.Group();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, brassMat);
      tick.position.set(Math.cos(a) * 4.45, 0, Math.sin(a) * 4.45);
      tick.rotation.y = -a;
      tickGroup.add(tick);
    }
    tickGroup.rotation.x = -0.14;
    this.scene.add(tickGroup);

    // Fixed Reference Policy sphere (π_ref) — lunar ivory + brass collar
    const refGeo = new THREE.SphereGeometry(0.68, 40, 32);
    const refMat = new THREE.MeshStandardMaterial({
      color: '#E9E5D8',
      roughness: 0.42,
      metalness: 0.15,
    });
    this.refSphere = new THREE.Mesh(refGeo, refMat);
    this.refSphere.position.copy(this.refPos);
    const refCollarGeo = new THREE.TorusGeometry(0.84, 0.028, 12, 48);
    const refCollar = new THREE.Mesh(refCollarGeo, brassMat);
    refCollar.rotation.x = Math.PI / 2;
    this.refSphere.add(refCollar);
    this.scene.add(this.refSphere);

    // Moving Policy sphere (π_θ) — black ceramic + glowing brass meridian
    this.policyGroup = new THREE.Group();
    const policyGeo = new THREE.SphereGeometry(0.54, 40, 32);
    this.policyMat = new THREE.MeshStandardMaterial({
      color: '#1b222e',
      emissive: '#B58A4F',
      emissiveIntensity: 0.28,
      roughness: 0.25,
      metalness: 0.65,
    });
    this.policySphere = new THREE.Mesh(policyGeo, this.policyMat);
    this.policyGroup.add(this.policySphere);

    const policyRingGeo = new THREE.TorusGeometry(0.68, 0.022, 12, 48);
    const policyRing = new THREE.Mesh(policyRingGeo, brassMat);
    policyRing.rotation.y = Math.PI / 3;
    this.policyGroup.add(policyRing);
    this.policyGroup.position.copy(this.policyPos);
    this.scene.add(this.policyGroup);

    // Luminous dynamic tether filament (unit cylinder scaled between π_ref and π_θ)
    const tetherGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 12, 1, false);
    this.tetherMat = new THREE.MeshStandardMaterial({
      color: '#FF9D35',
      emissive: '#FF9D35',
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    });
    this.tetherLine = new THREE.Mesh(tetherGeo, this.tetherMat);
    this.scene.add(this.tetherLine);

    // Artificial Judge-Sun: luminous front hemisphere + mechanical shutter housing + blind spot behind
    this.sunGroup = new THREE.Group();
    this.sunGroup.position.copy(this.sunPos);

    const sunCoreGeo = new THREE.SphereGeometry(0.95, 40, 32);
    const sunCoreMat = new THREE.MeshStandardMaterial({
      color: '#FF9D35',
      emissive: '#FF9D35',
      emissiveIntensity: 1.9,
      roughness: 0.18,
      metalness: 0.1,
    });
    const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
    this.sunGroup.add(sunCore);

    // Mechanical housing shell on the BACK (+X side) of the sun so orbiting behind reveals the judge machinery
    const housingGeo = new THREE.SphereGeometry(
      1.04,
      36,
      24,
      -Math.PI / 2,
      Math.PI,
      0.15,
      Math.PI - 0.3
    );
    const ceramicDarkMat = new THREE.MeshStandardMaterial({
      color: '#14171f',
      roughness: 0.45,
      metalness: 0.78,
      side: THREE.DoubleSide,
    });
    const housing = new THREE.Mesh(housingGeo, ceramicDarkMat);
    this.sunGroup.add(housing);

    // Brass shutter fins & aperture ring on the back of the judge
    const apertureGeo = new THREE.TorusGeometry(0.62, 0.055, 12, 32);
    const aperture = new THREE.Mesh(apertureGeo, brassMat);
    aperture.position.set(0.96, 0, 0);
    aperture.rotation.y = Math.PI / 2;
    this.sunGroup.add(aperture);

    const finGeo = new THREE.BoxGeometry(0.18, 0.52, 0.06);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, brassMat);
      fin.position.set(1.02, Math.cos(a) * 0.42, Math.sin(a) * 0.42);
      fin.rotation.x = a;
      this.sunGroup.add(fin);
    }

    // Blind-spot shadow cone extending behind the judge (+X)
    const coneGeo = new THREE.ConeGeometry(1.55, 3.4, 32, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    this.blindSpotMat = new THREE.MeshBasicMaterial({
      color: '#D94D31',
      transparent: true,
      opacity: 0.2,
      wireframe: false,
      side: THREE.DoubleSide,
    });
    this.blindSpotCone = new THREE.Mesh(coneGeo, this.blindSpotMat);
    this.blindSpotCone.position.set(2.65, 0, 0);
    this.sunGroup.add(this.blindSpotCone);

    const coneWireMat = new THREE.MeshBasicMaterial({
      color: '#D94D31',
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const coneWire = new THREE.Mesh(coneGeo, coneWireMat);
    coneWire.position.set(2.65, 0, 0);
    this.sunGroup.add(coneWire);

    this.scene.add(this.sunGroup);

    // Sparse cosmic dust
    const dustCount = 260;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 4.5 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 8.5;
      dustPositions[i * 3] = Math.cos(theta) * r;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#E9E5D8',
      size: 0.045,
      transparent: true,
      opacity: 0.55,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);

    this.disposables.push(
      planetGeo,
      planetMat,
      limbGeo,
      limbMat,
      outerRingGeo,
      brassMat,
      innerRingGeo,
      dimBrassMat,
      tickGeo,
      refGeo,
      refMat,
      refCollarGeo,
      policyGeo,
      this.policyMat,
      policyRingGeo,
      tetherGeo,
      this.tetherMat,
      sunCoreGeo,
      sunCoreMat,
      housingGeo,
      ceramicDarkMat,
      apertureGeo,
      finGeo,
      coneGeo,
      this.blindSpotMat,
      coneWireMat,
      dustGeo,
      dustMat
    );

    this.resize();
    this.startLoop();
  }

  public setBeta(beta: number): void {
    this.beta = THREE.MathUtils.clamp(beta, 0.02, 2.0);
  }

  public orbitBy(deltaX: number, deltaY: number): void {
    this.targetOrbitAngle += deltaX * 0.0085;
    this.targetOrbitElev = THREE.MathUtils.clamp(
      this.targetOrbitElev + deltaY * 0.005,
      -0.35,
      0.85
    );
  }

  public setOrbitPreset(preset: 'front' | 'behind-sun'): void {
    if (preset === 'behind-sun') {
      this.targetOrbitAngle = Math.PI * 0.62;
      this.targetOrbitElev = 0.22;
    } else {
      this.targetOrbitAngle = 0.18;
      this.targetOrbitElev = 0.28;
    }
  }

  public setRevealBlindSpots(reveal: boolean): void {
    this.revealBlindSpots = reveal;
    if (reveal) {
      this.setOrbitPreset('behind-sun');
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
      this.elapsed += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    // Low beta pulls π_θ aggressively toward the judge-sun
    // pullNorm = 0 at high beta (2.0), 1 at low beta (0.02)
    const pullNorm = THREE.MathUtils.clamp(
      1 - Math.log(this.beta / 0.02) / Math.log(2.0 / 0.02),
      0,
      1
    );

    const targetX = THREE.MathUtils.lerp(-1.45, 1.72, pullNorm);
    const wobbleAmp = pullNorm > 0.65 ? (pullNorm - 0.65) * 0.34 : 0.03;
    const targetY = 0.15 + Math.sin(this.elapsed * 2.4) * wobbleAmp;
    const targetZ = Math.cos(this.elapsed * 1.7) * wobbleAmp * 0.8;

    this.policyPos.x = THREE.MathUtils.lerp(this.policyPos.x, targetX, Math.min(1, dt * 6));
    this.policyPos.y = THREE.MathUtils.lerp(this.policyPos.y, targetY, Math.min(1, dt * 6));
    this.policyPos.z = THREE.MathUtils.lerp(this.policyPos.z, targetZ, Math.min(1, dt * 6));
    this.policyGroup.position.copy(this.policyPos);
    this.policyGroup.rotation.y += dt * (0.4 + pullNorm * 1.4);

    // Warning vermilion glow when restraint is very low
    const warnColor = new THREE.Color('#B58A4F').lerp(
      new THREE.Color('#D94D31'),
      THREE.MathUtils.smoothstep(pullNorm, 0.55, 0.95)
    );
    this.policyMat.emissive.copy(warnColor);
    this.policyMat.emissiveIntensity = 0.25 + pullNorm * 0.95;

    // Update tether cylinder between refPos and policyPos
    const diff = new THREE.Vector3().subVectors(this.policyPos, this.refPos);
    const dist = Math.max(0.01, diff.length());
    this.tetherLine.position.copy(this.refPos).addScaledVector(diff, 0.5);
    this.tetherLine.scale.set(
      THREE.MathUtils.lerp(1.45, 0.45, pullNorm),
      dist,
      THREE.MathUtils.lerp(1.45, 0.45, pullNorm)
    );
    this.tetherLine.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      diff.normalize()
    );
    this.tetherMat.color.copy(warnColor);
    this.tetherMat.emissive.copy(warnColor);
    this.tetherMat.emissiveIntensity = 0.9 + pullNorm * 1.4;

    // Blind spot pulse
    const targetBlindOpacity = this.revealBlindSpots ? 0.38 : 0.16;
    this.blindSpotMat.opacity = THREE.MathUtils.lerp(
      this.blindSpotMat.opacity,
      targetBlindOpacity + Math.sin(this.elapsed * 2.5) * 0.04,
      Math.min(1, dt * 5)
    );

    // Subtle rotation of reference sphere and cosmic dust
    this.refSphere.rotation.y += dt * 0.18;
    this.outerRing.rotation.z += dt * 0.04;
    this.dustPoints.rotation.y += dt * 0.015;

    // Smooth orbital camera
    this.currentOrbitAngle = THREE.MathUtils.lerp(
      this.currentOrbitAngle,
      this.targetOrbitAngle,
      Math.min(1, dt * 4.5)
    );
    this.currentOrbitElev = THREE.MathUtils.lerp(
      this.currentOrbitElev,
      this.targetOrbitElev,
      Math.min(1, dt * 4.5)
    );

    const radius = this.camera.aspect < 0.8 ? 12.6 : 9.8;
    const camX = Math.sin(this.currentOrbitAngle) * Math.cos(this.currentOrbitElev) * radius;
    const camY = Math.sin(this.currentOrbitElev) * radius * 0.85 + 0.4;
    const camZ = Math.cos(this.currentOrbitAngle) * Math.cos(this.currentOrbitElev) * radius;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(0.4, 0.1, 0);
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
