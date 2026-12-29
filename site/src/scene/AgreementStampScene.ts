import * as THREE from 'three';

export type StampChapterMode =
  | 'opening'
  | 'reflex'
  | 'baseline'
  | 'archive'
  | 'roadmap'
  | 'finale';

export interface StampSceneOptions {
  canvas: HTMLCanvasElement;
}

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  private readonly radius: number;
  private readonly height: number;
  private readonly turns: number;

  constructor(radius: number, height: number, turns: number) {
    super();
    this.radius = radius;
    this.height = height;
    this.turns = turns;
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = t * Math.PI * 2 * this.turns;
    const x = Math.cos(angle) * this.radius;
    const z = Math.sin(angle) * this.radius;
    const y = (t - 0.5) * this.height;
    return optionalTarget.set(x, y, z);
  }
}

function createMicroScratchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mould seam
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(126, 0, 3, 256);

  // Procedural micro-scratches & roughness variation
  for (let i = 0; i < 180; i++) {
    const x = (Math.sin(i * 41.3) * 0.5 + 0.5) * 256;
    const y = (Math.cos(i * 27.7) * 0.5 + 0.5) * 256;
    const len = 8 + (i % 24);
    const angle = ((i * 73) % 360) * (Math.PI / 180);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createReversedYesPlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#d94d99';
  ctx.fillRect(0, 0, 512, 256);

  // Outer rubber registration border
  ctx.strokeStyle = '#ff92cd';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 216);

  // Reversed extruded YES lettering (mirrored horizontally as on a real rubber stamp)
  ctx.save();
  ctx.translate(256, 134);
  ctx.scale(-1, 1);
  ctx.fillStyle = '#ff92cd';
  ctx.font = '900 156px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('YES', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStudioEnvTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#dfe6ec');

  // Broad rectangular overhead studio softbox
  const softboxGeo = new THREE.PlaneGeometry(18, 10);
  const softboxMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
  });
  const topBox = new THREE.Mesh(softboxGeo, softboxMat);
  topBox.position.set(0, 9, 2);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Left cool-white reflector panel
  const sideGeo = new THREE.PlaneGeometry(12, 10);
  const sideMat = new THREE.MeshBasicMaterial({
    color: '#eef4ff',
    side: THREE.DoubleSide,
  });
  const leftBox = new THREE.Mesh(sideGeo, sideMat);
  leftBox.position.set(-10, 2, 3);
  leftBox.rotation.y = Math.PI / 2;
  envScene.add(leftBox);

  // Right subtle yellow bounce card echoing the opening stage
  const rightMat = new THREE.MeshBasicMaterial({
    color: '#f8ffb8',
    side: THREE.DoubleSide,
  });
  const rightBox = new THREE.Mesh(sideGeo, rightMat);
  rightBox.position.set(10, 1, 2);
  rightBox.rotation.y = -Math.PI / 2;
  envScene.add(rightBox);

  const rt = pmrem.fromScene(envScene, 0.04);
  softboxGeo.dispose();
  softboxMat.dispose();
  sideGeo.dispose();
  sideMat.dispose();
  rightMat.dispose();
  pmrem.dispose();
  return rt.texture;
}

function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number
): THREE.ExtrudeGeometry {
  const w = width - radius * 2;
  const h = height - radius * 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2 - radius);
  shape.lineTo(w / 2, -h / 2 - radius);
  shape.quadraticCurveTo(w / 2 + radius, -h / 2 - radius, w / 2 + radius, -h / 2);
  shape.lineTo(w / 2 + radius, h / 2);
  shape.quadraticCurveTo(w / 2 + radius, h / 2 + radius, w / 2, h / 2 + radius);
  shape.lineTo(-w / 2, h / 2 + radius);
  shape.quadraticCurveTo(-w / 2 - radius, h / 2 + radius, -w / 2 - radius, h / 2);
  shape.lineTo(-w / 2 - radius, -h / 2);
  shape.quadraticCurveTo(-w / 2 - radius, -h / 2 - radius, -w / 2, -h / 2 - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 1.4,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: radius * 0.7,
    bevelThickness: radius * 0.7,
  });
  geo.center();
  return geo;
}

export class AgreementStampScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly root = new THREE.Group();
  private readonly housingGroup = new THREE.Group();
  private readonly rodsGroup = new THREE.Group();
  private readonly springGroup = new THREE.Group();
  private readonly plateGroup = new THREE.Group();

  private chapterMode: StampChapterMode = 'opening';
  private chapterProgress = 0;

  // Interactive pointer tilt (up to 9 deg) and press compression
  private targetTiltX = 0;
  private targetTiltY = 0;
  private currentTiltX = 0;
  private currentTiltY = 0;

  private isPressed = false;
  private pressStartMs = 0;
  private compression = 0;
  private compressionVel = 0;

  // Entrance 1.4s drop + double rebound
  private readonly startTimeMs = performance.now();

  private isVisible = true;
  private isDisposed = false;
  private rafId: number | null = null;
  private isMobile = false;

  constructor(options: StampSceneOptions) {
    this.canvas = options.canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    const envTex = createStudioEnvTexture(this.renderer);
    this.scene.environment = envTex;
    this.disposables.push(envTex);

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    this.camera.position.set(0, 0.4, 9.5);
    this.camera.lookAt(0, 0, 0);

    this.setupLighting();
    this.buildStampAssembly();
    this.scene.add(this.root);

    this.resize();
    this.startLoop();
  }

  private setupLighting(): void {
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(4, 7, 6);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#dce4ff', 1.1);
    fill.position.set(-6, 2, 4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#ff9ad0', 0.9);
    rim.position.set(0, -5, -4);
    this.scene.add(rim);

    const ambient = new THREE.AmbientLight('#ffffff', 0.45);
    this.scene.add(ambient);
  }

  private buildStampAssembly(): void {
    const scratchTex = createMicroScratchTexture();
    const yesPlateTex = createReversedYesPlateTexture();
    this.disposables.push(scratchTex, yesPlateTex);

    // Translucent International Blue acrylic housing
    const cobaltAcrylicMat = new THREE.MeshPhysicalMaterial({
      color: '#243bff',
      roughness: 0.16,
      metalness: 0.04,
      transmission: 0.52,
      ior: 1.48,
      thickness: 1.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      roughnessMap: scratchTex,
      bumpMap: scratchTex,
      bumpScale: 0.015,
    });

    const solidCobaltMat = new THREE.MeshPhysicalMaterial({
      color: '#1b2ee6',
      roughness: 0.22,
      metalness: 0.06,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: '#141414',
      roughness: 0.52,
      metalness: 0.25,
    });

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#eef3f7',
      roughness: 0.12,
      metalness: 0.96,
    });

    const pinkRubberMat = new THREE.MeshPhysicalMaterial({
      color: '#ff70bd',
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
      bumpMap: scratchTex,
      bumpScale: 0.01,
    });

    const yesDieMat = new THREE.MeshPhysicalMaterial({
      color: '#ff70bd',
      map: yesPlateTex,
      bumpMap: yesPlateTex,
      bumpScale: 0.08,
      roughness: 0.42,
      metalness: 0.0,
    });

    this.disposables.push(
      cobaltAcrylicMat,
      solidCobaltMat,
      carbonMat,
      steelMat,
      pinkRubberMat,
      yesDieMat
    );

    // 1. HOUSING GROUP — Rounded cobalt acrylic outer shell + ergonomic handle + 4 black fasteners
    const outerShellGeo = createRoundedBoxGeometry(2.75, 1.55, 1.55, 0.24);
    const outerShell = new THREE.Mesh(outerShellGeo, cobaltAcrylicMat);
    outerShell.position.set(0, 0.72, 0);
    this.housingGroup.add(outerShell);

    const topCapGeo = createRoundedBoxGeometry(2.25, 0.52, 1.18, 0.18);
    const topCap = new THREE.Mesh(topCapGeo, solidCobaltMat);
    topCap.position.set(0, 1.66, 0);
    this.housingGroup.add(topCap);

    // Chunky carbon grip bar on top
    const gripBarGeo = createRoundedBoxGeometry(1.55, 0.2, 0.62, 0.06);
    const gripBar = new THREE.Mesh(gripBarGeo, carbonMat);
    gripBar.position.set(0, 1.94, 0);
    this.housingGroup.add(gripBar);

    // 4 chunky black hex fasteners on front & back corners of housing
    const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.14, 6);
    boltGeo.rotateX(Math.PI / 2);
    const boltCoords: Array<[number, number, number]> = [
      [-1.08, 1.12, 0.78],
      [1.08, 1.12, 0.78],
      [-1.08, 0.32, 0.78],
      [1.08, 0.32, 0.78],
    ];
    for (const [bx, by, bz] of boltCoords) {
      const bolt = new THREE.Mesh(boltGeo, carbonMat);
      bolt.position.set(bx, by, bz);
      this.housingGroup.add(bolt);
    }

    // 2. POLISHED STEEL GUIDE RODS GROUP
    const rodGeo = new THREE.CylinderGeometry(0.095, 0.095, 2.25, 20);
    const collarGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.18, 20);
    for (const rx of [-0.95, 0.95]) {
      const rod = new THREE.Mesh(rodGeo, steelMat);
      rod.position.set(rx, -0.05, 0);
      this.rodsGroup.add(rod);

      const collarTop = new THREE.Mesh(collarGeo, carbonMat);
      collarTop.position.set(rx, 0.25, 0);
      this.rodsGroup.add(collarTop);

      const collarBot = new THREE.Mesh(collarGeo, carbonMat);
      collarBot.position.set(rx, -0.78, 0);
      this.rodsGroup.add(collarBot);
    }

    // 3. HELICALLY WOUND BUBBLEGUM PINK SPRING
    const helix = new HelixCurve(0.46, 1.45, 6.5);
    const springGeo = new THREE.TubeGeometry(helix, 128, 0.075, 12, false);
    const springMesh = new THREE.Mesh(springGeo, pinkRubberMat);
    springMesh.position.set(0, 0.08, 0);
    this.springGroup.add(springMesh);

    // 4. PRINTING PLATE GROUP (Carbon platen + glossy pink rubber die with reversed YES)
    const platenGeo = createRoundedBoxGeometry(2.65, 0.34, 1.42, 0.08);
    const platen = new THREE.Mesh(platenGeo, carbonMat);
    platen.position.set(0, -1.08, 0);
    this.plateGroup.add(platen);

    const rubberPadGeo = new THREE.BoxGeometry(2.44, 0.22, 1.24);
    const rubberMats = [
      pinkRubberMat,
      pinkRubberMat,
      pinkRubberMat,
      yesDieMat, // underside (-Y) carries the reversed YES printing die
      pinkRubberMat,
      pinkRubberMat,
    ];
    const rubberPad = new THREE.Mesh(rubberPadGeo, rubberMats);
    rubberPad.position.set(0, -1.34, 0);
    this.plateGroup.add(rubberPad);

    this.disposables.push(
      outerShellGeo,
      topCapGeo,
      gripBarGeo,
      boltGeo,
      rodGeo,
      collarGeo,
      springGeo,
      platenGeo,
      rubberPadGeo
    );

    this.root.add(
      this.housingGroup,
      this.rodsGroup,
      this.springGroup,
      this.plateGroup
    );
  }

  public setChapterState(mode: StampChapterMode, progress: number): void {
    this.chapterMode = mode;
    this.chapterProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  public setPointer(normX: number, normY: number): void {
    const maxRad = THREE.MathUtils.degToRad(9);
    this.targetTiltY = THREE.MathUtils.clamp(normX, -1, 1) * maxRad;
    this.targetTiltX = THREE.MathUtils.clamp(-normY, -1, 1) * maxRad;
  }

  public beginPress(): void {
    this.isPressed = true;
    this.pressStartMs = performance.now();
  }

  public endPress(): number {
    this.isPressed = false;
    const heldMs = performance.now() - this.pressStartMs;
    const pressure = THREE.MathUtils.clamp(heldMs / 450, 0.25, 1);
    // Mechanical overshoot impulse
    this.compressionVel = -4.2 * pressure;
    return pressure;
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
    this.isMobile = width < 768;
    const dprCap = this.isMobile ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
  }

  private startLoop(): void {
    if (this.rafId !== null || this.isDisposed) return;
    let lastMs = performance.now();

    const tick = (now: number) => {
      this.rafId = null;
      if (this.isDisposed || !this.isVisible) return;

      const dt = Math.min((now - lastMs) / 1000, 0.05);
      lastMs = now;

      this.updatePhysics(now, dt);
      this.renderer.render(this.scene, this.camera);

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private updatePhysics(now: number, dt: number): void {
    // 1.4s entrance drop + double rebound
    const elapsed = (now - this.startTimeMs) / 1000;
    let entranceY = 0;
    let entranceCompress = 0;
    if (elapsed < 1.4) {
      const t = elapsed / 1.4;
      if (t < 0.36) {
        const dropT = t / 0.36;
        entranceY = THREE.MathUtils.lerp(6.5, 0, dropT * dropT);
      } else {
        const bT = (t - 0.36) / 0.64;
        const damped = Math.exp(-5.2 * bT) * Math.sin(bT * Math.PI * 4);
        entranceY = Math.abs(damped) * 0.65;
        entranceCompress = Math.max(0, -damped) * 0.45;
      }
    }

    // Damped pointer tilt (<= 9 deg)
    this.currentTiltX += (this.targetTiltX - this.currentTiltX) * 0.1;
    this.currentTiltY += (this.targetTiltY - this.currentTiltY) * 0.1;

    // Interactive press compression + spring rebound
    if (this.isPressed) {
      const held = THREE.MathUtils.clamp((now - this.pressStartMs) / 480, 0, 1);
      this.compression += (held - this.compression) * 0.18;
      this.compressionVel = 0;
    } else {
      const springForce = -42 * this.compression - 7.5 * this.compressionVel;
      this.compressionVel += springForce * dt;
      this.compression += this.compressionVel * dt;
      if (Math.abs(this.compression) < 0.001 && Math.abs(this.compressionVel) < 0.001) {
        this.compression = 0;
        this.compressionVel = 0;
      }
    }

    const totalComp = THREE.MathUtils.clamp(
      this.compression + entranceCompress,
      -0.18,
      1.0
    );

    // Default assembled positions
    let targetX = this.isMobile ? 0.0 : 1.15;
    let targetY = this.isMobile ? 0.42 : 0.06;
    let targetZ = this.isMobile ? -1.85 : -0.35;
    let rotX = 0.24;
    let rotY = -0.32;
    let rotZ = THREE.MathUtils.degToRad(-14);
    let scale = this.isMobile ? 0.48 : 0.86;
    let explodeAmount = 0;
    let visible = true;

    const p = this.chapterProgress;

    if (this.chapterMode === 'opening') {
      // As visitor scrolls through opening (0 -> 1), stamp rotates upright and descends
      const slamT = THREE.MathUtils.smoothstep(p, 0.18, 0.92);
      rotZ = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(-14), 0, slamT);
      rotX = THREE.MathUtils.lerp(0.24, 0.08, slamT);
      rotY = THREE.MathUtils.lerp(-0.32, 0, slamT);
      targetX = THREE.MathUtils.lerp(this.isMobile ? 0 : 1.15, 0, slamT);
      targetY = THREE.MathUtils.lerp(this.isMobile ? 0.78 : 0.06, -0.55, slamT);
      targetZ = THREE.MathUtils.lerp(this.isMobile ? -1.55 : -0.35, 2.0, slamT);
    } else if (this.chapterMode === 'reflex') {
      // Dedicated right-hand stage column below header; hidden on mobile so text is 100% unobstructed
      if (this.isMobile) {
        visible = false;
      } else {
        targetX = 4.05;
        targetY = -0.35;
        targetZ = -1.6;
        rotX = 0.32;
        rotY = -0.45;
        rotZ = THREE.MathUtils.degToRad(10);
        scale = 0.50;
      }
    } else if (this.chapterMode === 'baseline' || this.chapterMode === 'archive') {
      // Keep reading & explorer paper completely unobstructed
      visible = false;
    } else if (this.chapterMode === 'roadmap') {
      // Exploded technical illustration alongside the 4 PLANNED rows (desktop right side)
      visible = !this.isMobile;
      targetX = 4.2;
      targetY = 0.05;
      targetZ = -1.45;
      rotX = 0.2;
      rotY = -0.52 + p * 0.35;
      rotZ = THREE.MathUtils.degToRad(-6);
      scale = 0.50;
      explodeAmount = 1.0;
    } else if (this.chapterMode === 'finale') {
      // Reassembled above huge AGREE?
      targetX = 0;
      targetY = this.isMobile ? 1.35 : 1.35;
      targetZ = -0.6;
      rotX = 0.26;
      rotY = Math.sin(now * 0.0012) * 0.22;
      rotZ = THREE.MathUtils.degToRad(-10);
      scale = this.isMobile ? 0.48 : 0.64;
    }

    this.root.visible = visible;
    if (!visible) return;

    // Smoothly approach target root transform
    const lerpSpeed = 0.14;
    this.root.position.x = THREE.MathUtils.lerp(this.root.position.x, targetX, lerpSpeed);
    this.root.position.y = THREE.MathUtils.lerp(
      this.root.position.y,
      targetY + entranceY,
      lerpSpeed
    );
    this.root.position.z = THREE.MathUtils.lerp(this.root.position.z, targetZ, lerpSpeed);

    this.root.rotation.x = THREE.MathUtils.lerp(
      this.root.rotation.x,
      rotX + this.currentTiltX,
      lerpSpeed
    );
    this.root.rotation.y = THREE.MathUtils.lerp(
      this.root.rotation.y,
      rotY + this.currentTiltY,
      lerpSpeed
    );
    this.root.rotation.z = THREE.MathUtils.lerp(this.root.rotation.z, rotZ, lerpSpeed);
    const nextScale = THREE.MathUtils.lerp(this.root.scale.x, scale, lerpSpeed);
    this.root.scale.setScalar(nextScale);

    // Apply internal spring compression OR exploded-view offsets
    const housingOffsetY = explodeAmount * 1.15 - totalComp * 0.62;
    const rodsOffsetY = explodeAmount * 0.25;
    const springOffsetY = -explodeAmount * 0.35 - totalComp * 0.3;
    const plateOffsetY = -explodeAmount * 1.1;

    this.housingGroup.position.y = THREE.MathUtils.lerp(
      this.housingGroup.position.y,
      housingOffsetY,
      0.22
    );
    this.rodsGroup.position.y = THREE.MathUtils.lerp(
      this.rodsGroup.position.y,
      rodsOffsetY,
      0.22
    );
    this.springGroup.position.y = THREE.MathUtils.lerp(
      this.springGroup.position.y,
      springOffsetY,
      0.22
    );
    this.springGroup.scale.y = THREE.MathUtils.lerp(
      this.springGroup.scale.y,
      explodeAmount > 0.5 ? 1.0 : Math.max(0.42, 1 - totalComp * 0.52),
      0.25
    );
    this.plateGroup.position.y = THREE.MathUtils.lerp(
      this.plateGroup.position.y,
      plateOffsetY,
      0.22
    );
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const d of this.disposables) {
      d.dispose();
    }
    this.renderer.dispose();
  }
}
