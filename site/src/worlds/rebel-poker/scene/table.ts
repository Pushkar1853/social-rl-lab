import * as THREE from 'three';

export const TABLE_WIDTH = 3.4;
export const TABLE_DEPTH = 2.15;
export const TABLE_SURFACE_Y = 0.76;

function createRacetrackShape(width: number, depth: number): THREE.Shape {
  const r = depth / 2;
  const straightHalf = Math.max(0.05, width / 2 - r);
  const shape = new THREE.Shape();
  shape.absarc(straightHalf, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.absarc(-straightHalf, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  shape.closePath();
  return shape;
}

function createWalnutTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#482919';
  ctx.fillRect(0, 0, 512, 512);

  // Organic walnut wood grain waves
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.017) * 8;
    const tone = Math.floor(62 + Math.sin(y * 0.09 + wave * 0.1) * 14);
    ctx.fillStyle = `rgb(${tone + 14}, ${Math.floor(tone * 0.56)}, ${Math.floor(tone * 0.34)})`;
    ctx.fillRect(0, y, 512, 2);
  }

  // Subtle hand-rest wear imperfections
  ctx.fillStyle = 'rgba(255, 220, 185, 0.04)';
  for (let i = 0; i < 45; i++) {
    const x = (i * 97) % 512;
    const y = (i * 131) % 512;
    ctx.fillRect(x, y, 28 + (i % 24), 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createBaizeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Seamless emerald baize base (overhead spotlight provides natural table falloff)
  ctx.fillStyle = '#184d39';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven twill cross-hatch
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Fine fabric weave noise
  const imgData = ctx.getImageData(0, 0, 512, 512);
  const d = imgData.data;
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = ((seed >>> 24) / 255 - 0.5) * 14;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}

export function createPokerTable(): THREE.Group {
  const group = new THREE.Group();
  const walnutTex = createWalnutTexture();
  const baizeTex = createBaizeTexture();

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.58,
    metalness: 0.06,
  });

  const baizeMat = new THREE.MeshStandardMaterial({
    map: baizeTex,
    roughness: 0.92,
    metalness: 0.0,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc29b54,
    roughness: 0.36,
    metalness: 0.82,
  });

  // Outer beveled walnut racetrack perimeter
  const outerShape = createRacetrackShape(TABLE_WIDTH, TABLE_DEPTH);
  const innerHole = createRacetrackShape(TABLE_WIDTH - 0.36, TABLE_DEPTH - 0.36);
  outerShape.holes.push(innerHole);

  const railGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 4,
    curveSegments: 40,
  });
  railGeo.rotateX(-Math.PI / 2);
  const railMesh = new THREE.Mesh(railGeo, walnutMat);
  railMesh.position.y = TABLE_SURFACE_Y - 0.06;
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  group.add(railMesh);

  // Under-table apron
  const apronShape = createRacetrackShape(TABLE_WIDTH - 0.18, TABLE_DEPTH - 0.18);
  const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 32,
  });
  apronGeo.rotateX(-Math.PI / 2);
  const apronMesh = new THREE.Mesh(
    apronGeo,
    new THREE.MeshStandardMaterial({
      color: 0x2d180e,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  apronMesh.position.y = TABLE_SURFACE_Y - 0.19;
  apronMesh.castShadow = true;
  group.add(apronMesh);

  // Recessed emerald baize playing surface at y = TABLE_SURFACE_Y
  const feltShape = createRacetrackShape(TABLE_WIDTH - 0.32, TABLE_DEPTH - 0.32);
  const feltGeo = new THREE.ShapeGeometry(feltShape, 40);
  feltGeo.rotateX(-Math.PI / 2);
  const feltMesh = new THREE.Mesh(feltGeo, baizeMat);
  feltMesh.position.y = TABLE_SURFACE_Y;
  feltMesh.receiveShadow = true;
  group.add(feltMesh);

  // Narrow brass inlay following the inner rail
  const brassOuter = createRacetrackShape(TABLE_WIDTH - 0.34, TABLE_DEPTH - 0.34);
  const brassHole = createRacetrackShape(TABLE_WIDTH - 0.38, TABLE_DEPTH - 0.38);
  brassOuter.holes.push(brassHole);
  const brassGeo = new THREE.ShapeGeometry(brassOuter, 40);
  brassGeo.rotateX(-Math.PI / 2);
  const brassMesh = new THREE.Mesh(brassGeo, brassMat);
  brassMesh.position.y = TABLE_SURFACE_Y + 0.002;
  group.add(brassMesh);

  // Subtle stitched betting line inset on the baize
  const stitchOuter = createRacetrackShape(TABLE_WIDTH - 0.76, TABLE_DEPTH - 0.76);
  const stitchPoints = stitchOuter.getSpacedPoints(120);
  const stitchPositions = new Float32Array(stitchPoints.length * 3);
  stitchPoints.forEach((p, idx) => {
    stitchPositions[idx * 3] = p.x;
    stitchPositions[idx * 3 + 1] = TABLE_SURFACE_Y + 0.0025;
    stitchPositions[idx * 3 + 2] = -p.y;
  });
  const stitchGeo = new THREE.BufferGeometry();
  stitchGeo.setAttribute('position', new THREE.BufferAttribute(stitchPositions, 3));
  const stitchLine = new THREE.LineLoop(
    stitchGeo,
    new THREE.LineDashedMaterial({
      color: 0x3b7b61,
      dashSize: 0.045,
      gapSize: 0.035,
      transparent: true,
      opacity: 0.55,
    })
  );
  stitchLine.computeLineDistances();
  group.add(stitchLine);

  // Two solid pedestal legs
  const legGeo = new THREE.CylinderGeometry(0.14, 0.22, TABLE_SURFACE_Y - 0.16, 16);
  for (const lx of [-0.92, 0.92]) {
    const leg = new THREE.Mesh(legGeo, walnutMat);
    leg.position.set(lx, (TABLE_SURFACE_Y - 0.16) / 2, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    group.add(leg);
  }

  return group;
}
