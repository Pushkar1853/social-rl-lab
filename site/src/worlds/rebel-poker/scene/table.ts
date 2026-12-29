import * as THREE from 'three';
import type { TextureLibrary } from './textures';

export const TABLE_WIDTH = 3.4;
export const TABLE_DEPTH = 2.15;
export const TABLE_SURFACE_Y = 0.76;

export type TableMode = 'saloon' | 'camp';

export interface PokerTableController {
  readonly group: THREE.Group;
  readonly setMode: (mode: TableMode) => void;
}

function createRacetrackShape(width: number, depth: number): THREE.Shape {
  const r = depth / 2;
  const straightHalf = Math.max(0.05, width / 2 - r);
  const shape = new THREE.Shape();
  shape.absarc(straightHalf, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.absarc(-straightHalf, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  shape.closePath();
  return shape;
}

/**
 * Sweeps a 2D cross-section profile [(radialOffset, yOffset), ...] around a racetrack
 * perimeter curve in the XZ plane with continuous perimeter-distance UVs.
 */
function createSweptRacetrackGeometry(
  centerWidth: number,
  centerDepth: number,
  profile: ReadonlyArray<readonly [number, number]>,
  perimeterSegments: number,
  uRepeat: number,
  vRepeat = 1
): THREE.BufferGeometry {
  const shape = createRacetrackShape(centerWidth, centerDepth);
  const pts2d = shape.getSpacedPoints(perimeterSegments);
  // pts2d has perimeterSegments + 1 points (closed loop)
  const ringCount = pts2d.length;
  const profCount = profile.length;

  // Compute cumulative profile arc length for V
  const profLen: number[] = [0];
  for (let j = 1; j < profCount; j++) {
    const dr = profile[j][0] - profile[j - 1][0];
    const dy = profile[j][1] - profile[j - 1][1];
    profLen.push(profLen[j - 1] + Math.hypot(dr, dy));
  }
  const totalProfLen = Math.max(1e-5, profLen[profCount - 1]);

  // Compute cumulative perimeter length for U
  const perimLen: number[] = [0];
  for (let i = 1; i < ringCount; i++) {
    perimLen.push(perimLen[i - 1] + pts2d[i].distanceTo(pts2d[i - 1]));
  }
  const totalPerimLen = Math.max(1e-5, perimLen[ringCount - 1]);

  const positions = new Float32Array(ringCount * profCount * 3);
  const uvs = new Float32Array(ringCount * profCount * 2);
  const indices: number[] = [];

  for (let i = 0; i < ringCount; i++) {
    const p = pts2d[i];
    const prev = pts2d[(i - 1 + perimeterSegments) % perimeterSegments];
    const next = pts2d[(i + 1) % perimeterSegments];
    // Tangent in 2D shape space (x, y) -> 3D (x, 0, -y)
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty) || 1;
    // Outward normal for CCW 2D shape is (ty, -tx)
    const nx = ty / tLen;
    const ny = -tx / tLen;

    const u = (perimLen[i] / totalPerimLen) * uRepeat;

    for (let j = 0; j < profCount; j++) {
      const [rOff, yOff] = profile[j];
      const wx = p.x + nx * rOff;
      const wz = -(p.y + ny * rOff);
      const wy = yOff;

      const idx = i * profCount + j;
      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = wy;
      positions[idx * 3 + 2] = wz;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = (profLen[j] / totalProfLen) * vRepeat;
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < profCount - 1; j++) {
      const a = i * profCount + j;
      const b = (i + 1) * profCount + j;
      const c = (i + 1) * profCount + (j + 1);
      const d = i * profCount + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deterministic 1024x1024 grayscale wear & radial ambient occlusion map for the baize felt.
 */
function createFeltAoTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efefef';
  ctx.fillRect(0, 0, size, size);

  // Radial darkening under the leather bumper perimeter
  const radial = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.18,
    size * 0.5,
    size * 0.5,
    size * 0.54
  );
  radial.addColorStop(0, 'rgba(255, 255, 255, 0)');
  radial.addColorStop(0.68, 'rgba(215, 215, 215, 0.18)');
  radial.addColorStop(0.9, 'rgba(130, 130, 130, 0.55)');
  radial.addColorStop(1, 'rgba(72, 72, 72, 0.85)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  // Subtle rubbed wear zones around pot center and visitor/opponent deal spots
  const wearSpots: ReadonlyArray<readonly [number, number, number, number]> = [
    [0.5, 0.48, 0.22, 0.07],
    [0.5, 0.72, 0.16, 0.06],
    [0.5, 0.28, 0.16, 0.05],
    [0.24, 0.48, 0.12, 0.06],
  ];
  for (const [cx, cy, r, alpha] of wearSpots) {
    const g = ctx.createRadialGradient(
      cx * size,
      cy * size,
      0,
      cx * size,
      cy * size,
      r * size
    );
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Deterministic faint chalk/fiber rub marks
  let seed = 8821;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.strokeStyle = 'rgba(180, 180, 180, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 55;
    const a0 = rand() * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a0 + 0.5 + rand() * 0.9);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.channel = 1;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Generates lathed turned timber pedestal leg geometry.
 */
function createTurnedLegGeometry(height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.17, height * 0.45),
    new THREE.Vector2(0.12, height * 0.65),
    new THREE.Vector2(0.15, height * 0.78),
    new THREE.Vector2(0.11, height * 0.88),
    new THREE.Vector2(0.19, height * 0.96),
    new THREE.Vector2(0.19, height),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

/**
 * Computes half-width of the racetrack table at a given Z coordinate.
 */
function racetrackHalfWidthAtZ(z: number, width: number, depth: number): number {
  const r = depth / 2;
  const az = Math.abs(z);
  if (az >= r) return 0;
  const straightHalf = Math.max(0.05, width / 2 - r);
  return straightHalf + Math.sqrt(Math.max(0, r * r - az * az));
}

export function createPokerTable(textures: TextureLibrary): PokerTableController {
  const group = new THREE.Group();

  // =========================================================================
  // 1. SALOON TABLE (Heavy mahogany rail + stitched leather + woven emerald baize)
  // =========================================================================
  const saloonGroup = new THREE.Group();

  // Varnished dark mahogany rail
  const railMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcc5b2,
    map: textures.get('dark_wood', 'diff', 8, 1),
    normalMap: textures.get('dark_wood', 'nor_gl', 8, 1),
    roughnessMap: textures.get('dark_wood', 'rough', 8, 1),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.66,
    metalness: 0.04,
    clearcoat: 0.24,
    clearcoatRoughness: 0.36,
  });

  // Vintage stitched brown leather inner bumper
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c5338,
    map: textures.get('leather', 'diff', 10, 1),
    normalMap: textures.get('leather', 'nor_gl', 10, 1),
    roughnessMap: textures.get('leather', 'rough', 10, 1),
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.8,
    metalness: 0.02,
    sheen: 0.35,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0x9b7254),
  });

  // Deep emerald woven baize felt with radial AO/wear map
  const feltAoTex = createFeltAoTexture();
  const baizeMat = new THREE.MeshStandardMaterial({
    color: 0x256a4b,
    map: textures.get('baize_felt', 'diff', 5, 3.2),
    normalMap: textures.get('baize_felt', 'nor_gl', 5, 3.2),
    roughnessMap: textures.get('baize_felt', 'rough', 5, 3.2),
    normalScale: new THREE.Vector2(0.32, 0.32),
    aoMap: feltAoTex,
    aoMapIntensity: 0.5,
    roughness: 0.98,
    metalness: 0,
  });

  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x9e806b,
    map: textures.get('dark_wood', 'diff', 7, 1),
    normalMap: textures.get('dark_wood', 'nor_gl', 7, 1),
    roughnessMap: textures.get('dark_wood', 'rough', 7, 1),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.85,
    metalness: 0.03,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb68d4c,
    roughness: 0.38,
    metalness: 0.84,
  });

  // Swept mahogany outer rail (rounded ergonomic armrest profile)
  const railProfile: ReadonlyArray<readonly [number, number]> = [
    [-0.08, TABLE_SURFACE_Y - 0.07],
    [-0.08, TABLE_SURFACE_Y + 0.015],
    [-0.065, TABLE_SURFACE_Y + 0.038],
    [-0.03, TABLE_SURFACE_Y + 0.048],
    [0.025, TABLE_SURFACE_Y + 0.048],
    [0.068, TABLE_SURFACE_Y + 0.035],
    [0.085, TABLE_SURFACE_Y + 0.008],
    [0.085, TABLE_SURFACE_Y - 0.055],
    [0.06, TABLE_SURFACE_Y - 0.085],
    [-0.08, TABLE_SURFACE_Y - 0.085],
  ];
  const railGeo = createSweptRacetrackGeometry(
    TABLE_WIDTH - 0.16,
    TABLE_DEPTH - 0.16,
    railProfile,
    176,
    1,
    1
  );
  const railMesh = new THREE.Mesh(railGeo, railMat);
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  saloonGroup.add(railMesh);

  // Swept padded leather inner bumper
  const bumperProfile: ReadonlyArray<readonly [number, number]> = [
    [-0.036, TABLE_SURFACE_Y - 0.002],
    [-0.034, TABLE_SURFACE_Y + 0.016],
    [-0.022, TABLE_SURFACE_Y + 0.032],
    [0.0, TABLE_SURFACE_Y + 0.037],
    [0.022, TABLE_SURFACE_Y + 0.032],
    [0.034, TABLE_SURFACE_Y + 0.014],
    [0.036, TABLE_SURFACE_Y - 0.002],
  ];
  const bumperGeo = createSweptRacetrackGeometry(
    TABLE_WIDTH - 0.35,
    TABLE_DEPTH - 0.35,
    bumperProfile,
    160,
    1,
    1
  );
  const bumperMesh = new THREE.Mesh(bumperGeo, leatherMat);
  bumperMesh.castShadow = true;
  bumperMesh.receiveShadow = true;
  saloonGroup.add(bumperMesh);

  // Double gold/tan leather stitch lines along the bumper crest
  const stitchMat = new THREE.LineDashedMaterial({
    color: 0xc29e6c,
    dashSize: 0.018,
    gapSize: 0.012,
    transparent: true,
    opacity: 0.62,
  });
  for (const inset of [0.33, 0.37]) {
    const sShape = createRacetrackShape(TABLE_WIDTH - inset, TABLE_DEPTH - inset);
    const pts = sShape.getSpacedPoints(180);
    const pos = new Float32Array(pts.length * 3);
    for (let i = 0; i < pts.length; i++) {
      pos[i * 3] = pts[i].x;
      pos[i * 3 + 1] = TABLE_SURFACE_Y + 0.0365;
      pos[i * 3 + 2] = -pts[i].y;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const line = new THREE.LineLoop(sGeo, stitchMat);
    line.computeLineDistances();
    saloonGroup.add(line);
  }

  // Elliptical/racetrack woven baize playing surface with normalized UVs + uv1 for AO
  const feltW = TABLE_WIDTH - 0.38;
  const feltD = TABLE_DEPTH - 0.38;
  const feltShape = createRacetrackShape(feltW, feltD);
  const feltGeo = new THREE.ShapeGeometry(feltShape, 48);
  feltGeo.rotateX(-Math.PI / 2);
  const posAttr = feltGeo.getAttribute('position');
  const normUvs = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    normUvs[i * 2] = (x + feltW / 2) / feltW;
    normUvs[i * 2 + 1] = (z + feltD / 2) / feltD;
  }
  feltGeo.setAttribute('uv', new THREE.BufferAttribute(normUvs, 2));
  feltGeo.setAttribute('uv1', new THREE.BufferAttribute(normUvs.slice(), 2));

  const feltMesh = new THREE.Mesh(feltGeo, baizeMat);
  feltMesh.position.y = TABLE_SURFACE_Y;
  feltMesh.receiveShadow = true;
  saloonGroup.add(feltMesh);

  // Subtle brass inlay ring framing the baize inside the leather bumper
  const brassOuter = createRacetrackShape(TABLE_WIDTH - 0.4, TABLE_DEPTH - 0.4);
  const brassHole = createRacetrackShape(TABLE_WIDTH - 0.422, TABLE_DEPTH - 0.422);
  brassOuter.holes.push(brassHole);
  const brassGeo = new THREE.ShapeGeometry(brassOuter, 48);
  brassGeo.rotateX(-Math.PI / 2);
  const brassMesh = new THREE.Mesh(brassGeo, brassMat);
  brassMesh.position.y = TABLE_SURFACE_Y + 0.0012;
  brassMesh.receiveShadow = true;
  saloonGroup.add(brassMesh);

  // Subtle embossed betting line on the baize
  const betLineShape = createRacetrackShape(TABLE_WIDTH - 0.86, TABLE_DEPTH - 0.86);
  const betPts = betLineShape.getSpacedPoints(128);
  const betPos = new Float32Array(betPts.length * 3);
  for (let i = 0; i < betPts.length; i++) {
    betPos[i * 3] = betPts[i].x;
    betPos[i * 3 + 1] = TABLE_SURFACE_Y + 0.0016;
    betPos[i * 3 + 2] = -betPts[i].y;
  }
  const betGeo = new THREE.BufferGeometry();
  betGeo.setAttribute('position', new THREE.BufferAttribute(betPos, 3));
  const betLine = new THREE.LineLoop(
    betGeo,
    new THREE.LineDashedMaterial({
      color: 0xc29e6c,
      dashSize: 0.036,
      gapSize: 0.028,
      transparent: true,
      opacity: 0.34,
    })
  );
  betLine.computeLineDistances();
  saloonGroup.add(betLine);

  // Deep mahogany apron skirt
  const apronShape = createRacetrackShape(TABLE_WIDTH - 0.14, TABLE_DEPTH - 0.14);
  const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.15,
    bevelEnabled: false,
    curveSegments: 36,
  });
  apronGeo.rotateX(-Math.PI / 2);
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.position.y = TABLE_SURFACE_Y - 0.21;
  apronMesh.castShadow = true;
  apronMesh.receiveShadow = true;
  saloonGroup.add(apronMesh);

  // Lathed turned timber pedestal legs
  const legGeo = createTurnedLegGeometry(TABLE_SURFACE_Y - 0.18);
  for (const lx of [-0.94, 0.94]) {
    const leg = new THREE.Mesh(legGeo, apronMat);
    leg.position.set(lx, 0, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    saloonGroup.add(leg);
  }

  group.add(saloonGroup);

  // =========================================================================
  // 2. CAMP TABLE (Weathered wooden planks, recessed seams, forged iron hub)
  // =========================================================================
  const campGroup = new THREE.Group();
  campGroup.visible = false;

  const plankCount = 9;
  const seamGap = 0.006;
  const plankThickness = 0.052;
  const totalDepth = TABLE_DEPTH - 0.06;
  const plankDepth = totalDepth / plankCount - seamGap;

  // Dark shadow backing under plank gaps so seams read as deep physical grooves
  const backingShape = createRacetrackShape(TABLE_WIDTH - 0.08, TABLE_DEPTH - 0.08);
  const backingGeo = new THREE.ExtrudeGeometry(backingShape, {
    depth: 0.06,
    bevelEnabled: false,
    curveSegments: 36,
  });
  backingGeo.rotateX(-Math.PI / 2);
  const backingMesh = new THREE.Mesh(
    backingGeo,
    new THREE.MeshStandardMaterial({
      color: 0x160e08,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  backingMesh.position.y = TABLE_SURFACE_Y - plankThickness - 0.05;
  backingMesh.castShadow = true;
  backingMesh.receiveShadow = true;
  campGroup.add(backingMesh);

  // Build 9 individual beveled weathered planks clipped to the table outline
  const plankTints = [
    0xe6d6c3, 0xdccab5, 0xeadbc9, 0xd4c1ab, 0xe4d3be, 0xd9c7b2, 0xe8d9c7,
    0xd6c3ae, 0xe2d0bc,
  ];

  for (let i = 0; i < plankCount; i++) {
    const zCenter =
      -totalDepth / 2 + (i + 0.5) * (totalDepth / plankCount);
    const zMin = zCenter - plankDepth / 2;
    const zMax = zCenter + plankDepth / 2;
    const hwMin = racetrackHalfWidthAtZ(zMin, TABLE_WIDTH, TABLE_DEPTH);
    const hwMax = racetrackHalfWidthAtZ(zMax, TABLE_WIDTH, TABLE_DEPTH);
    const hwMid = racetrackHalfWidthAtZ(zCenter, TABLE_WIDTH, TABLE_DEPTH);
    const hw = Math.max(0.25, Math.min(hwMid, Math.max(hwMin, hwMax) * 0.99));

    // Rounded-end plank shape in XZ
    const pShape = new THREE.Shape();
    const bevelR = Math.min(0.04, plankDepth * 0.35);
    pShape.moveTo(-hw + bevelR, -plankDepth / 2);
    pShape.lineTo(hw - bevelR, -plankDepth / 2);
    pShape.quadraticCurveTo(hw, -plankDepth / 2, hw, -plankDepth / 2 + bevelR);
    pShape.lineTo(hw, plankDepth / 2 - bevelR);
    pShape.quadraticCurveTo(hw, plankDepth / 2, hw - bevelR, plankDepth / 2);
    pShape.lineTo(-hw + bevelR, plankDepth / 2);
    pShape.quadraticCurveTo(-hw, plankDepth / 2, -hw, plankDepth / 2 - bevelR);
    pShape.lineTo(-hw, -plankDepth / 2 + bevelR);
    pShape.quadraticCurveTo(-hw, -plankDepth / 2, -hw + bevelR, -plankDepth / 2);
    pShape.closePath();

    const pGeo = new THREE.ExtrudeGeometry(pShape, {
      depth: plankThickness - 0.008,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.0035,
      bevelSegments: 2,
      curveSegments: 8,
    });
    pGeo.rotateX(-Math.PI / 2);

    // Continuous world-space UVs with deterministic per-plank grain offset
    const pAttr = pGeo.getAttribute('position');
    const pUv = pGeo.getAttribute('uv');
    const uOffset = ((i * 0.31) % 1) * 0.65;
    const vOffset = ((i * 0.19) % 1) * 0.4;
    for (let k = 0; k < pAttr.count; k++) {
      const x = pAttr.getX(k);
      const z = pAttr.getZ(k);
      pUv.setXY(k, (x + TABLE_WIDTH / 2) * 0.72 + uOffset, (z + zCenter + TABLE_DEPTH / 2) * 0.76 + vOffset);
    }
    pUv.needsUpdate = true;

    const plankMat = new THREE.MeshStandardMaterial({
      color: plankTints[i % plankTints.length],
      map: textures.get('wood_table_worn', 'diff', 1, 1),
      normalMap: textures.get('wood_table_worn', 'nor_gl', 1, 1),
      roughnessMap: textures.get('wood_table_worn', 'rough', 1, 1),
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughness: 0.94,
      metalness: 0.02,
    });

    const plankMesh = new THREE.Mesh(pGeo, plankMat);
    // Align top beveled surface exactly at TABLE_SURFACE_Y
    plankMesh.position.set(0, TABLE_SURFACE_Y - plankThickness + 0.004, zCenter);
    plankMesh.castShadow = true;
    plankMesh.receiveShadow = true;
    campGroup.add(plankMesh);
  }

  // Forged iron outer band + flush center iron hub ring & recessed bolts (below card plane)
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a2725,
    roughness: 0.56,
    metalness: 0.82,
  });

  const hubOuter = new THREE.RingGeometry(0.16, 0.22, 36);
  hubOuter.rotateX(-Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubOuter, ironMat);
  hubMesh.position.set(0, TABLE_SURFACE_Y + 0.0006, -0.04);
  hubMesh.receiveShadow = true;
  campGroup.add(hubMesh);

  const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.003, 8);
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, ironMat);
    bolt.position.set(
      Math.cos(a) * 0.19,
      TABLE_SURFACE_Y + 0.001,
      -0.04 + Math.sin(a) * 0.19
    );
    campGroup.add(bolt);
  }

  // Rustic timber cross-frame legs for Camp Table
  const campLegMat = new THREE.MeshStandardMaterial({
    color: 0x9b826c,
    map: textures.get('wood_table_worn', 'diff', 2, 2),
    normalMap: textures.get('wood_table_worn', 'nor_gl', 2, 2),
    roughnessMap: textures.get('wood_table_worn', 'rough', 2, 2),
    roughness: 0.94,
    metalness: 0.02,
  });
  const campPostGeo = new THREE.BoxGeometry(0.13, TABLE_SURFACE_Y - 0.08, 0.13);
  for (const lx of [-1.05, 1.05]) {
    for (const lz of [-0.55, 0.55]) {
      const post = new THREE.Mesh(campPostGeo, campLegMat);
      post.position.set(lx, (TABLE_SURFACE_Y - 0.08) / 2, lz);
      post.castShadow = true;
      post.receiveShadow = true;
      campGroup.add(post);
    }
  }

  group.add(campGroup);

  const setMode = (mode: TableMode) => {
    saloonGroup.visible = mode === 'saloon';
    campGroup.visible = mode === 'camp';
  };

  return { group, setMode };
}
