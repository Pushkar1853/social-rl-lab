import * as THREE from 'three';
import type { TableMode } from './table';
import type { TextureLibrary } from './textures';

export interface SaloonRoomController {
  readonly group: THREE.Group;
  readonly setMode: (mode: TableMode) => void;
}

function createWindowGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fff2d1');
  grad.addColorStop(0.38, '#ffd48c');
  grad.addColorStop(0.75, '#e8a256');
  grad.addColorStop(1, '#9c6234');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle dusty exterior street horizon silhouette
  ctx.fillStyle = 'rgba(85, 50, 26, 0.28)';
  ctx.fillRect(0, 390, 256, 122);
  ctx.fillStyle = 'rgba(65, 38, 18, 0.34)';
  ctx.fillRect(14, 330, 58, 80);
  ctx.fillRect(172, 345, 72, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSepiaPaintingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, '#6c4d32');
  sky.addColorStop(0.55, '#9d764d');
  sky.addColorStop(1, '#2d1c11');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 340);

  // Distant mesa & western ridge silhouette
  ctx.fillStyle = '#3b2517';
  ctx.beginPath();
  ctx.moveTo(0, 240);
  ctx.lineTo(70, 195);
  ctx.lineTo(145, 195);
  ctx.lineTo(175, 228);
  ctx.lineTo(270, 220);
  ctx.lineTo(310, 175);
  ctx.lineTo(395, 175);
  ctx.lineTo(435, 225);
  ctx.lineTo(512, 215);
  ctx.lineTo(512, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  // Foreground plains
  ctx.fillStyle = '#22140b';
  ctx.beginPath();
  ctx.moveTo(0, 265);
  ctx.quadraticCurveTo(256, 245, 512, 275);
  ctx.lineTo(512, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  // Warm sun disc
  const sunG = ctx.createRadialGradient(210, 155, 4, 210, 155, 68);
  sunG.addColorStop(0, 'rgba(255, 232, 185, 0.72)');
  sunG.addColorStop(1, 'rgba(255, 210, 145, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(140, 85, 140, 140);

  // Aged vignette
  const vig = ctx.createRadialGradient(256, 170, 80, 256, 170, 290);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18, 10, 5, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 340);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 234, 185, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 184, 96, 0.35)');
  g.addColorStop(1, 'rgba(255, 160, 64, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunsetBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1f2336');
  g.addColorStop(0.32, '#5a3833');
  g.addColorStop(0.56, '#c46c3b');
  g.addColorStop(0.72, '#eba256');
  g.addColorStop(0.84, '#4d2b1a');
  g.addColorStop(1, '#1c120c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Distant frontier ridge & pine silhouettes
  ctx.fillStyle = '#24160e';
  ctx.beginPath();
  ctx.moveTo(0, 395);
  for (let x = 0; x <= 512; x += 16) {
    const ridge = 365 + Math.sin(x * 0.024) * 18 + Math.cos(x * 0.065) * 10;
    ctx.lineTo(x, ridge);
  }
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLathedBottleGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.046, 0.02),
    new THREE.Vector2(0.045, 0.16),
    new THREE.Vector2(0.036, 0.2),
    new THREE.Vector2(0.017, 0.23),
    new THREE.Vector2(0.016, 0.29),
    new THREE.Vector2(0.021, 0.305),
    new THREE.Vector2(0.014, 0.31),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

export function createSaloonRoom(textures: TextureLibrary): SaloonRoomController {
  const group = new THREE.Group();

  // =========================================================================
  // 1. SALOON INTERIOR
  // =========================================================================
  const saloonGroup = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x6f5544,
    map: textures.get('dark_wood', 'diff', 3, 2),
    normalMap: textures.get('dark_wood', 'nor_gl', 3, 2),
    roughnessMap: textures.get('dark_wood', 'rough', 3, 2),
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughness: 0.92,
    metalness: 0.03,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x876852,
    map: textures.get('dark_wood', 'diff', 4, 1),
    normalMap: textures.get('dark_wood', 'nor_gl', 4, 1),
    roughnessMap: textures.get('dark_wood', 'rough', 4, 1),
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.78,
    metalness: 0.04,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x7b634e,
    map: textures.get('wood_table_worn', 'diff', 5, 5),
    normalMap: textures.get('wood_table_worn', 'nor_gl', 5, 5),
    roughnessMap: textures.get('wood_table_worn', 'rough', 5, 5),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.94,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xa98245,
    roughness: 0.36,
    metalness: 0.82,
  });

  // Back wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), wallMat);
  backWall.position.set(0, 2.75, -3.9);
  backWall.receiveShadow = true;
  saloonGroup.add(backWall);

  // Right enclosing wall
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6.5), wallMat);
  rightWall.position.set(4.8, 2.75, -0.4);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  saloonGroup.add(rightWall);

  // Hardwood floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  saloonGroup.add(floor);

  // Wainscoting chair rail, base molding & raised vertical stiles on back wall
  const chairRail = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.09, 0.08), trimMat);
  chairRail.position.set(0, 1.32, -3.84);
  saloonGroup.add(chairRail);

  const baseMolding = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.16, 0.07), trimMat);
  baseMolding.position.set(0, 0.08, -3.85);
  saloonGroup.add(baseMolding);

  const stileGeo = new THREE.BoxGeometry(0.11, 1.24, 0.045);
  const stileInst = new THREE.InstancedMesh(stileGeo, trimMat, 11);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    dummy.position.set(-4.5 + i * 0.9, 0.7, -3.86);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stileInst.setMatrixAt(i, dummy.matrix);
  }
  stileInst.instanceMatrix.needsUpdate = true;
  saloonGroup.add(stileInst);

  // -------------------------------------------------------------------------
  // ANGLED LEFT SALOON WALL WITH RECESSED SUNLIT WINDOW (visible in frame!)
  // -------------------------------------------------------------------------
  const windowBay = new THREE.Group();
  windowBay.position.set(-2.35, 0, -1.55);
  windowBay.rotation.y = Math.PI * 0.34;
  saloonGroup.add(windowBay);

  const winW = 1.35;
  const winH = 1.65;
  const winCenterY = 1.85;

  // Surrounding left wall segments leaving a true open cutout for the window
  const leftSeg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.14), wallMat);
  leftSeg.position.set(-winW / 2 - 1.6, 2.8, 0);
  windowBay.add(leftSeg);

  const rightSeg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.14), wallMat);
  rightSeg.position.set(winW / 2 + 1.6, 2.8, 0);
  windowBay.add(rightSeg);

  const belowWin = new THREE.Mesh(
    new THREE.BoxGeometry(winW + 0.1, winCenterY - winH / 2, 0.14),
    wallMat
  );
  belowWin.position.set(0, (winCenterY - winH / 2) / 2, 0);
  windowBay.add(belowWin);

  const aboveWin = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, 2.5, 0.14), wallMat);
  aboveWin.position.set(0, winCenterY + winH / 2 + 1.25, 0);
  windowBay.add(aboveWin);

  // Sunlit exterior sky/street backdrop plane behind the glass
  const windowGlowTex = createWindowGlowTexture();
  const exteriorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(winW + 0.18, winH + 0.18),
    new THREE.MeshBasicMaterial({ map: windowGlowTex })
  );
  exteriorPlane.position.set(0, winCenterY, -0.18);
  windowBay.add(exteriorPlane);

  // Thick timber window casing & sill
  const frameDepth = 0.2;
  const topFrame = new THREE.Mesh(
    new THREE.BoxGeometry(winW + 0.18, 0.1, frameDepth),
    trimMat
  );
  topFrame.position.set(0, winCenterY + winH / 2, 0.02);
  windowBay.add(topFrame);

  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(winW + 0.24, 0.09, frameDepth + 0.06),
    trimMat
  );
  sill.position.set(0, winCenterY - winH / 2, 0.05);
  windowBay.add(sill);

  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, winH + 0.06, frameDepth),
      trimMat
    );
    jamb.position.set(sx * (winW / 2 + 0.045), winCenterY, 0.02);
    windowBay.add(jamb);
  }

  // 3x4 pane mullions
  for (const mx of [-winW / 6, winW / 6]) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, winH, 0.04), trimMat);
    vBar.position.set(mx, winCenterY, -0.02);
    windowBay.add(vBar);
  }
  for (let r = 1; r <= 3; r++) {
    const my = winCenterY - winH / 2 + (r / 4) * winH;
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.032, 0.04), trimMat);
    hBar.position.set(0, my, -0.02);
    windowBay.add(hBar);
  }

  // Uneven wooden venetian slats near the top of the window (classic RDR2 saloon detail)
  for (let s = 0; s < 7; s++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(winW - 0.06, 0.042, 0.014),
      trimMat
    );
    slat.position.set(0, winCenterY + winH / 2 - 0.1 - s * 0.072, 0.04);
    slat.rotation.x = 0.42 + (s % 2) * 0.05;
    slat.rotation.z = s === 5 ? 0.03 : 0;
    windowBay.add(slat);
  }

  // -------------------------------------------------------------------------
  // BACK BAR COUNTER, SHELVES & LATHED BOTTLES (left-back)
  // -------------------------------------------------------------------------
  const barCounter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.08, 0.56), trimMat);
  barCounter.position.set(-2.3, 0.54, -3.52);
  saloonGroup.add(barCounter);

  const barTop = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.07, 0.66), trimMat);
  barTop.position.set(-2.3, 1.11, -3.48);
  saloonGroup.add(barTop);

  const bottleGeo = createLathedBottleGeometry();
  const amberGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f4c1c,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.7,
    transparent: true,
    opacity: 0.88,
  });
  const greenGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x26482b,
    roughness: 0.2,
    metalness: 0.05,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.88,
  });

  const shelfYs = [1.85, 2.42];
  for (const sy of shelfYs) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.055, 0.24), trimMat);
    shelf.position.set(0, sy, -3.76);
    saloonGroup.add(shelf);
  }

  const amberCoords: Array<[number, number, number]> = [
    [-2.45, 1.88, 1.0],
    [-2.12, 1.88, 0.88],
    [-1.78, 2.45, 1.08],
    [1.75, 1.88, 0.94],
    [2.32, 2.45, 1.02],
    [-1.95, 1.15, 0.96],
  ];
  const greenCoords: Array<[number, number, number]> = [
    [-2.28, 2.45, 0.92],
    [-1.65, 1.88, 1.06],
    [2.05, 1.88, 0.86],
    [1.82, 2.45, 1.0],
    [2.52, 1.88, 0.95],
    [-2.55, 1.15, 1.04],
  ];

  const buildBottleInst = (
    coords: Array<[number, number, number]>,
    mat: THREE.Material
  ) => {
    const inst = new THREE.InstancedMesh(bottleGeo, mat, coords.length);
    coords.forEach(([bx, by, sc], idx) => {
      dummy.position.set(bx, by, -3.75 + (by < 1.3 ? 0.24 : 0));
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.set(sc, sc * (0.92 + (idx % 3) * 0.08), sc);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    saloonGroup.add(inst);
  };
  buildBottleInst(amberCoords, amberGlassMat);
  buildBottleInst(greenCoords, greenGlassMat);

  // -------------------------------------------------------------------------
  // DISTANT UPRIGHT PIANO SILHOUETTE (right-back)
  // -------------------------------------------------------------------------
  const pianoGroup = new THREE.Group();
  pianoGroup.position.set(2.55, 0, -3.42);
  pianoGroup.rotation.y = -0.14;

  const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.34, 0.52), trimMat);
  pianoBody.position.y = 0.67;
  pianoGroup.add(pianoBody);

  const pianoTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.58), trimMat);
  pianoTop.position.y = 1.36;
  pianoGroup.add(pianoTop);

  const keybed = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.28), trimMat);
  keybed.position.set(0, 0.78, 0.32);
  pianoGroup.add(keybed);

  const ivoryKeys = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.025, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xddd2bc, roughness: 0.55 })
  );
  ivoryKeys.position.set(0, 0.835, 0.34);
  pianoGroup.add(ivoryKeys);

  // Brass pedals
  for (const px of [-0.1, 0.1]) {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.12), brassMat);
    pedal.position.set(px, 0.05, 0.28);
    pianoGroup.add(pedal);
  }
  saloonGroup.add(pianoGroup);

  // -------------------------------------------------------------------------
  // FRAMED VINTAGE SEPIA WESTERN PAINTING (behind opponent)
  // -------------------------------------------------------------------------
  const paintingTex = createSepiaPaintingTexture();
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.74, 1.18, 0.07), trimMat);
  frameOuter.position.set(0, 2.24, -3.85);
  saloonGroup.add(frameOuter);

  const frameInner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.54, 0.98),
    new THREE.MeshStandardMaterial({
      map: paintingTex,
      roughness: 0.68,
      metalness: 0.05,
    })
  );
  frameInner.position.set(0, 2.24, -3.81);
  saloonGroup.add(frameInner);

  // -------------------------------------------------------------------------
  // WALL OIL SCONCES (brass mount + glowing chimney)
  // -------------------------------------------------------------------------
  const glowSpriteTex = createGlowSpriteTexture();
  const chimneyMat = new THREE.MeshStandardMaterial({
    color: 0xffd79e,
    emissive: 0xff9e44,
    emissiveIntensity: 1.5,
    roughness: 0.3,
    transparent: true,
    opacity: 0.9,
  });

  for (const sx of [-2.4, 2.4]) {
    const sconceGroup = new THREE.Group();
    sconceGroup.position.set(sx, 2.25, -3.82);

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16), brassMat);
    plate.rotation.x = Math.PI / 2;
    sconceGroup.add(plate);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), brassMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, -0.02, 0.08);
    sconceGroup.add(arm);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.15, 14), chimneyMat);
    chimney.position.set(0, 0.06, 0.15);
    sconceGroup.add(chimney);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(0, 0.07, 0.16);
    halo.scale.set(0.55, 0.55, 1);
    sconceGroup.add(halo);

    saloonGroup.add(sconceGroup);
  }

  // -------------------------------------------------------------------------
  // ORNATE HANGING PENDANT LAMP FIXTURE (above sightline, does not occlude spotlight)
  // -------------------------------------------------------------------------
  const pendant = new THREE.Group();
  pendant.position.set(0, 2.78, -0.05);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 12), brassMat);
  rod.position.y = 0.7;
  pendant.add(rod);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.14, 0.11, 20), brassMat);
  crown.position.y = 0.06;
  pendant.add(crown);

  const shadeOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.24, 32, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0x163326,
      metalness: 0.22,
      roughness: 0.35,
      clearcoat: 0.5,
      side: THREE.FrontSide,
    })
  );
  shadeOuter.position.y = -0.08;
  pendant.add(shadeOuter);

  const shadeInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.412, 0.232, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xffd59e,
      emissive: 0xffb866,
      emissiveIntensity: 1.5,
      roughness: 0.4,
      side: THREE.BackSide,
    })
  );
  shadeInner.position.y = -0.084;
  pendant.add(shadeInner);

  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.013, 10, 36), brassMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = -0.2;
  pendant.add(rimRing);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe8c2 })
  );
  bulb.position.y = -0.11;
  pendant.add(bulb);

  const lampHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lampHalo.position.y = -0.16;
  lampHalo.scale.set(0.95, 0.95, 1);
  pendant.add(lampHalo);

  saloonGroup.add(pendant);
  group.add(saloonGroup);

  // =========================================================================
  // 2. CAMP OUTDOOR BACKDROP (sunset haze, timber silhouettes, ground)
  // =========================================================================
  const campGroup = new THREE.Group();
  campGroup.visible = false;

  const sunsetTex = createSunsetBackdropTexture();
  const skyBackdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 9, 32, 1, true, Math.PI * 0.55, Math.PI * 0.9),
    new THREE.MeshBasicMaterial({
      map: sunsetTex,
      side: THREE.BackSide,
      fog: false,
    })
  );
  skyBackdrop.position.set(0, 2.4, 0);
  campGroup.add(skyBackdrop);

  const campGround = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({
      color: 0x3b2a1c,
      map: textures.get('wood_table_worn', 'diff', 8, 8),
      roughnessMap: textures.get('wood_table_worn', 'rough', 8, 8),
      roughness: 0.98,
      metalness: 0,
    })
  );
  campGround.rotation.x = -Math.PI / 2;
  campGround.receiveShadow = true;
  campGroup.add(campGround);

  // Rustic Western split-rail fence (posts + horizontal cross rails)
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x4b3424,
    map: textures.get('wood_table_worn', 'diff', 1, 2),
    roughness: 0.95,
  });
  const fencePairs: Array<[[number, number], [number, number]]> = [
    [
      [-3.8, -3.4],
      [-1.9, -4.1],
    ],
    [
      [2.1, -4.0],
      [3.9, -3.2],
    ],
  ];
  for (const [[x1, z1], [x2, z2]] of fencePairs) {
    for (const [px, pz] of [
      [x1, z1],
      [x2, z2],
    ]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 1.35, 10),
        postMat
      );
      post.position.set(px, 0.675, pz);
      post.rotation.z = (px > 0 ? 1 : -1) * 0.03;
      campGroup.add(post);
    }
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) + 0.18;
    const yaw = Math.atan2(dx, dz);
    for (const ry of [0.58, 1.02]) {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.04, len, 8),
        postMat
      );
      rail.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      rail.rotation.x = Math.PI / 2;
      rail.rotation.z = -yaw;
      campGroup.add(rail);
    }
  }

  // Warm brass-capped camp lantern sitting on a wooden stump off to the right-back
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.62, 12), postMat);
  stump.position.set(2.35, 0.31, -2.55);
  campGroup.add(stump);

  const lanternBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.105, 0.075, 14),
    brassMat
  );
  lanternBase.position.set(2.35, 0.655, -2.55);
  campGroup.add(lanternBase);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.16, 12),
    chimneyMat
  );
  lanternGlass.position.set(2.35, 0.77, -2.55);
  campGroup.add(lanternGlass);

  const lanternCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.07, 14),
    brassMat
  );
  lanternCap.position.set(2.35, 0.88, -2.55);
  campGroup.add(lanternCap);

  const lanternHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lanternHalo.position.set(2.35, 0.77, -2.55);
  lanternHalo.scale.set(0.95, 0.95, 1);
  campGroup.add(lanternHalo);

  group.add(campGroup);

  const setMode = (mode: TableMode) => {
    saloonGroup.visible = mode === 'saloon';
    campGroup.visible = mode === 'camp';
  };

  return { group, setMode };
}
