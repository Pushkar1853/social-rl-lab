import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSeededRng } from '../../worlds/s3/simulation/seededRandom';

export const CHAMBER_RX = 55;
export const CHAMBER_RY = 38;
export const RING_Z: readonly number[] = [-72, -48, -24, 0, 24, 48, 72];

export const OCT_PERIMETER: ReadonlyArray<readonly [number, number]> = [
  [0.42 * CHAMBER_RX, CHAMBER_RY],
  [CHAMBER_RX, 0.42 * CHAMBER_RY],
  [CHAMBER_RX, -0.42 * CHAMBER_RY],
  [0.42 * CHAMBER_RX, -CHAMBER_RY],
  [-0.42 * CHAMBER_RX, -CHAMBER_RY],
  [-CHAMBER_RX, -0.42 * CHAMBER_RY],
  [-CHAMBER_RX, 0.42 * CHAMBER_RY],
  [-0.42 * CHAMBER_RX, CHAMBER_RY],
];

export interface LightShaftAnchor {
  start: THREE.Vector3;
  end: THREE.Vector3;
  sourceRadius: number;
  terminalRadius: number;
  color: number;
  opacity: number;
}

export interface ChamberGeometrySet {
  hullPanels: THREE.BufferGeometry;
  hullBacking: THREE.BufferGeometry;
  structuralSteel: THREE.BufferGeometry;
  trussBraces: THREE.BufferGeometry;
  bulkheadCollars: THREE.BufferGeometry;
  lightBayRecesses: THREE.BufferGeometry;
  lightBayDiffusers: THREE.BufferGeometry;
  shaftAnchors: LightShaftAnchor[];
  bayLightPositions: THREE.Vector3[];
}

export interface CoverStarTemplate {
  armorGeo: THREE.BufferGeometry;
  bevelGeo: THREE.BufferGeometry;
  insetGeo: THREE.BufferGeometry;
  trimGeo: THREE.BufferGeometry;
}

const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _xAxis = new THREE.Vector3();
const _yAxis = new THREE.Vector3();
const _zAxis = new THREE.Vector3();
const _mat = new THREE.Matrix4();

function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!nonIndexed.attributes.normal) {
    nonIndexed.computeVertexNormals();
  }
  if (!nonIndexed.attributes.uv) {
    const count = nonIndexed.attributes.position.count;
    nonIndexed.setAttribute(
      'uv',
      new THREE.BufferAttribute(new Float32Array(count * 2), 2)
    );
  }
  // Keep only position, normal, uv so mergeGeometries never mismatches
  for (const key of Object.keys(nonIndexed.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      nonIndexed.deleteAttribute(key);
    }
  }
  return nonIndexed;
}

function safeMerge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geos.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    empty.setAttribute('normal', new THREE.Float32BufferAttribute([], 3));
    empty.setAttribute('uv', new THREE.Float32BufferAttribute([], 2));
    return empty;
  }
  const normalized = geos.map((g) => {
    const out = normalizeForMerge(g);
    g.dispose();
    return out;
  });
  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  if (!merged) {
    throw new Error('Failed to merge chamber geometries');
  }
  return merged;
}

/**
 * Creates a world-space UV-scaled box aligned to an explicit orthonormal basis.
 * xAxis = width, yAxis = height/radial, zAxis = length.
 */
function createAlignedBox(
  center: THREE.Vector3,
  xAxis: THREE.Vector3,
  yAxis: THREE.Vector3,
  zAxis: THREE.Vector3,
  width: number,
  height: number,
  length: number,
  uvTileSize = 4.5
): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(width, height, length);

  // Rescale UVs by physical dimensions so PBR texture density stays consistent
  const pos = box.attributes.position;
  const norm = box.attributes.normal;
  const uv = box.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (nx > 0.5) {
      uv.setXY(i, pz / uvTileSize, py / uvTileSize);
    } else if (ny > 0.5) {
      uv.setXY(i, px / uvTileSize, pz / uvTileSize);
    } else {
      uv.setXY(i, px / uvTileSize, py / uvTileSize);
    }
  }
  uv.needsUpdate = true;

  _mat.makeBasis(xAxis, yAxis, zAxis);
  _mat.setPosition(center);
  box.applyMatrix4(_mat);
  return box;
}

/**
 * Creates a beam between start and end with its local Y axis aligned toward radialRef.
 */
function createBeamBetween(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radialRef: THREE.Vector3,
  width: number,
  height: number,
  uvTileSize = 4.5
): THREE.BufferGeometry {
  _dir.subVectors(end, start);
  const length = _dir.length();
  if (length < 0.001) {
    return new THREE.BoxGeometry(0.01, 0.01, 0.01);
  }
  _zAxis.copy(_dir).divideScalar(length);
  _xAxis.crossVectors(radialRef, _zAxis);
  if (_xAxis.lengthSq() < 1e-5) {
    _xAxis.set(1, 0, 0).cross(_zAxis);
  }
  _xAxis.normalize();
  _yAxis.crossVectors(_zAxis, _xAxis).normalize();
  _mid.addVectors(start, end).multiplyScalar(0.5);

  return createAlignedBox(
    _mid,
    _xAxis,
    _yAxis,
    _zAxis,
    width,
    height,
    length,
    uvTileSize
  );
}

/**
 * Creates a single inward-facing rectangular quad with physical world-scale UVs.
 */
function createInwardPanel(
  center: THREE.Vector3,
  tangent: THREE.Vector3,
  zDir: THREE.Vector3,
  inwardNormal: THREE.Vector3,
  width: number,
  length: number,
  uvTileSize = 7.0
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 1, 1);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      (uv.getX(i) * width) / uvTileSize,
      (uv.getY(i) * length) / uvTileSize
    );
  }
  uv.needsUpdate = true;

  // PlaneGeometry faces +Z; map +Z to inwardNormal, +X to tangent, +Y to zDir
  const orthoX = new THREE.Vector3().crossVectors(zDir, inwardNormal).normalize();
  // Ensure handedness matches tangent
  if (orthoX.dot(tangent) < 0) {
    orthoX.negate();
  }
  const orthoY = new THREE.Vector3().crossVectors(inwardNormal, orthoX).normalize();

  _mat.makeBasis(orthoX, orthoY, inwardNormal);
  _mat.setPosition(center);
  geo.applyMatrix4(_mat);
  return geo;
}

export function buildChamberGeometries(isMobile: boolean): ChamberGeometrySet {
  const rng = createSeededRng(7331);
  const hullPanels: THREE.BufferGeometry[] = [];
  const hullBacking: THREE.BufferGeometry[] = [];
  const structuralSteel: THREE.BufferGeometry[] = [];
  const trussBraces: THREE.BufferGeometry[] = [];
  const bulkheadCollars: THREE.BufferGeometry[] = [];
  const lightBayRecesses: THREE.BufferGeometry[] = [];
  const lightBayDiffusers: THREE.BufferGeometry[] = [];

  const zAxis = new THREE.Vector3(0, 0, 1);

  // Precompute edge midpoints, tangents, inward normals, and lengths
  const edges = OCT_PERIMETER.map((p0, i) => {
    const p1 = OCT_PERIMETER[(i + 1) % OCT_PERIMETER.length];
    const a = new THREE.Vector3(p0[0], p0[1], 0);
    const b = new THREE.Vector3(p1[0], p1[1], 0);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const tangent = new THREE.Vector3().subVectors(b, a);
    const length = tangent.length();
    tangent.divideScalar(length);
    const inward = mid.clone().negate().normalize();
    return { a, b, mid, tangent, inward, length };
  });

  // 1. Hull panels (continuous industrial interior offset outward by 1.45 units)
  const hullOffset = 1.45;
  const backingOffset = 1.85;
  for (let r = 0; r < RING_Z.length - 1; r++) {
    const z0 = RING_Z[r];
    const z1 = RING_Z[r + 1];
    const bayLen = z1 - z0;
    const zMid = (z0 + z1) * 0.5;

    for (let e = 0; e < edges.length; e++) {
      const edge = edges[e];

      // Dark backing sheet behind plate seams
      const backCenter = edge.mid
        .clone()
        .addScaledVector(edge.inward, -backingOffset)
        .setZ(zMid);
      hullBacking.push(
        createInwardPanel(
          backCenter,
          edge.tangent,
          zAxis,
          edge.inward,
          edge.length + 1.2,
          bayLen + 0.4,
          10.0
        )
      );

      // Subdivide each bay into 3 plates along edge and 2 along Z with recessed seams
      const cols = 3;
      const rows = 2;
      const seam = 0.16;
      const plateW = (edge.length - seam * (cols + 1)) / cols;
      const plateL = (bayLen - seam * (rows + 1)) / rows;

      for (let c = 0; c < cols; c++) {
        const uOffset =
          -edge.length * 0.5 + seam * (c + 1) + plateW * (c + 0.5);
        for (let row = 0; row < rows; row++) {
          const vOffset =
            -bayLen * 0.5 + seam * (row + 1) + plateL * (row + 0.5);
          // Slight seeded depth variation for service vs reinforced plates
          const depthJitter = rng.next() < 0.25 ? -0.18 : 0.0;
          const pCenter = edge.mid
            .clone()
            .addScaledVector(edge.tangent, uOffset)
            .addScaledVector(edge.inward, -(hullOffset + depthJitter))
            .setZ(zMid + vOffset);
          hullPanels.push(
            createInwardPanel(
              pCenter,
              edge.tangent,
              zAxis,
              edge.inward,
              plateW,
              plateL,
              7.0
            )
          );
        }
      }
    }
  }

  // 2. Structural octagonal I-beam rings at every RING_Z
  for (let r = 0; r < RING_Z.length; r++) {
    const z = RING_Z[r];
    for (let e = 0; e < edges.length; e++) {
      const edge = edges[e];
      const start = new THREE.Vector3(edge.a.x, edge.a.y, z);
      const end = new THREE.Vector3(edge.b.x, edge.b.y, z);

      // Primary web
      structuralSteel.push(
        createBeamBetween(start, end, edge.inward, 0.65, 1.65, 4.5)
      );
      // Inner flange (closer to chamber interior)
      const innerStart = start.clone().addScaledVector(edge.inward, 0.78);
      const innerEnd = end.clone().addScaledVector(edge.inward, 0.78);
      structuralSteel.push(
        createBeamBetween(innerStart, innerEnd, edge.inward, 1.28, 0.24, 4.5)
      );
      // Outer flange (closer to hull)
      const outerStart = start.clone().addScaledVector(edge.inward, -0.78);
      const outerEnd = end.clone().addScaledVector(edge.inward, -0.78);
      structuralSteel.push(
        createBeamBetween(outerStart, outerEnd, edge.inward, 1.28, 0.24, 4.5)
      );

      // Corner mechanical joint plate
      const cornerPos = new THREE.Vector3(edge.a.x, edge.a.y, z);
      const cornerInward = new THREE.Vector3(-edge.a.x, -edge.a.y, 0).normalize();
      const cornerTan = new THREE.Vector3(-cornerInward.y, cornerInward.x, 0).normalize();
      structuralSteel.push(
        createAlignedBox(
          cornerPos,
          cornerTan,
          cornerInward,
          zAxis,
          1.9,
          2.2,
          1.5,
          3.5
        )
      );
    }
  }

  // 3. Cross-braced longitudinal corner trusses joining consecutive rings
  for (let c = 0; c < OCT_PERIMETER.length; c++) {
    const [cx, cy] = OCT_PERIMETER[c];
    const inward = new THREE.Vector3(-cx, -cy, 0).normalize();
    const tan = new THREE.Vector3(-inward.y, inward.x, 0).normalize();

    for (let r = 0; r < RING_Z.length - 1; r++) {
      const z0 = RING_Z[r];
      const z1 = RING_Z[r + 1];

      const pA0 = new THREE.Vector3(cx, cy, z0).addScaledVector(tan, -0.62);
      const pA1 = new THREE.Vector3(cx, cy, z1).addScaledVector(tan, -0.62);
      const pB0 = new THREE.Vector3(cx, cy, z0).addScaledVector(tan, 0.62);
      const pB1 = new THREE.Vector3(cx, cy, z1).addScaledVector(tan, 0.62);

      // Dual main longitudinal rails
      trussBraces.push(createBeamBetween(pA0, pA1, inward, 0.52, 0.52, 4.0));
      trussBraces.push(createBeamBetween(pB0, pB1, inward, 0.52, 0.52, 4.0));

      // Diagonal cross-bracing inside each 24-unit bay (3 segments per bay)
      const segs = 3;
      for (let s = 0; s < segs; s++) {
        const zs0 = z0 + ((z1 - z0) * s) / segs;
        const zs1 = z0 + ((z1 - z0) * (s + 1)) / segs;
        const dA0 = new THREE.Vector3(cx, cy, zs0).addScaledVector(tan, -0.58);
        const dB1 = new THREE.Vector3(cx, cy, zs1).addScaledVector(tan, 0.58);
        const dB0 = new THREE.Vector3(cx, cy, zs0).addScaledVector(tan, 0.58);
        const dA1 = new THREE.Vector3(cx, cy, zs1).addScaledVector(tan, -0.58);

        if ((r + c + s) % 2 === 0) {
          trussBraces.push(createBeamBetween(dA0, dB1, inward, 0.22, 0.24, 3.2));
        } else {
          trussBraces.push(createBeamBetween(dB0, dA1, inward, 0.22, 0.24, 3.2));
        }
        // X-brace on selected service bays
        if ((r + c) % 3 === 0 && s === 1) {
          trussBraces.push(createBeamBetween(dB0, dA1, inward, 0.2, 0.22, 3.2));
        }
      }
    }
  }

  // 4. Layered octagonal terminal dome at far end (-74 to -87) + simple rear enclosure (+76)
  const domeRings: ReadonlyArray<{ z: number; scale: number; thickness: number }> = [
    { z: -74, scale: 1.0, thickness: 1.7 },
    { z: -78, scale: 0.83, thickness: 1.55 },
    { z: -82, scale: 0.65, thickness: 1.4 },
    { z: -85, scale: 0.46, thickness: 1.25 },
    { z: -87, scale: 0.32, thickness: 1.1 },
  ];

  for (let d = 0; d < domeRings.length; d++) {
    const ring = domeRings[d];
    for (let e = 0; e < OCT_PERIMETER.length; e++) {
      const p0 = OCT_PERIMETER[e];
      const p1 = OCT_PERIMETER[(e + 1) % OCT_PERIMETER.length];
      const s0 = new THREE.Vector3(p0[0] * ring.scale, p0[1] * ring.scale, ring.z);
      const s1 = new THREE.Vector3(p1[0] * ring.scale, p1[1] * ring.scale, ring.z);
      const mid = new THREE.Vector3().addVectors(s0, s1).multiplyScalar(0.5);
      const inward = new THREE.Vector3(-mid.x, -mid.y, 0).normalize();
      bulkheadCollars.push(
        createBeamBetween(s0, s1, inward, ring.thickness, 1.55, 4.0)
      );

      // Connect consecutive collar rings with radial ribs and armored bridge panels
      if (d < domeRings.length - 1) {
        const next = domeRings[d + 1];
        const n0 = new THREE.Vector3(p0[0] * next.scale, p0[1] * next.scale, next.z);
        const n1 = new THREE.Vector3(p1[0] * next.scale, p1[1] * next.scale, next.z);
        const cornerInward = new THREE.Vector3(-p0[0], -p0[1], 0).normalize();
        // Radial reinforcing rib
        bulkheadCollars.push(
          createBeamBetween(s0, n0, cornerInward, 1.15, 1.15, 3.8)
        );
        // Connecting trapezoidal-approx steel panel between collar steps
        const bridgeCenter = new THREE.Vector3()
          .add(s0)
          .add(s1)
          .add(n0)
          .add(n1)
          .multiplyScalar(0.25);
        const spanW = (s0.distanceTo(s1) + n0.distanceTo(n1)) * 0.5 - 0.35;
        const spanH = s0.distanceTo(n0);
        const edgeTan = new THREE.Vector3().subVectors(s1, s0).normalize();
        const slopeDir = new THREE.Vector3()
          .subVectors(
            new THREE.Vector3().addVectors(n0, n1).multiplyScalar(0.5),
            mid
          )
          .normalize();
        const panelNormal = new THREE.Vector3()
          .crossVectors(slopeDir, edgeTan)
          .normalize();
        if (panelNormal.z < 0) panelNormal.negate();
        bulkheadCollars.push(
          createInwardPanel(
            bridgeCenter,
            edgeTan,
            slopeDir,
            panelNormal,
            spanW,
            spanH,
            5.5
          )
        );
      }
    }
  }

  // Central pressure door & mechanical locks at z = -87.5
  const doorGeo = new THREE.CylinderGeometry(14.5, 15.5, 1.2, 8);
  doorGeo.rotateX(Math.PI * 0.5);
  doorGeo.rotateZ(Math.PI / 8);
  doorGeo.translate(0, 0, -87.8);
  lightBayRecesses.push(doorGeo);

  // Inner pressure door seam plate
  const innerDoor = new THREE.CylinderGeometry(9.6, 9.6, 0.7, 8);
  innerDoor.rotateX(Math.PI * 0.5);
  innerDoor.rotateZ(Math.PI / 8);
  innerDoor.translate(0, 0, -86.9);
  bulkheadCollars.push(innerDoor);

  // 8 recessed mechanical locks + 4 short cyan status strips on terminal dome
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const lx = Math.cos(angle) * 14.2;
    const ly = Math.sin(angle) * 11.4;
    const radial = new THREE.Vector3(-lx, -ly, 0).normalize();
    const tan = new THREE.Vector3(-radial.y, radial.x, 0).normalize();
    bulkheadCollars.push(
      createAlignedBox(
        new THREE.Vector3(lx, ly, -86.2),
        tan,
        radial,
        zAxis,
        2.1,
        1.1,
        1.2,
        2.5
      )
    );
    if (i % 2 === 0) {
      lightBayDiffusers.push(
        createAlignedBox(
          new THREE.Vector3(lx * 1.15, ly * 1.15, -85.4),
          tan,
          radial,
          zAxis,
          2.6,
          0.22,
          0.16,
          2.0
        )
      );
    }
  }

  // Rear enclosure bulkhead behind positive-Z camera (+76)
  const rearWall = new THREE.PlaneGeometry(CHAMBER_RX * 2.1, CHAMBER_RY * 2.1);
  rearWall.rotateY(Math.PI);
  rearWall.translate(0, 0, 76);
  hullBacking.push(rearWall);

  // 5. Recessed lighting bays in alternating structural bays
  const shaftAnchors: LightShaftAnchor[] = [];
  const bayLightPositions: THREE.Vector3[] = [];

  const bayConfigs: ReadonlyArray<{
    ringIdx: number;
    edgeIdx: number;
    hasShaft?: boolean;
    shaftTarget?: [number, number, number];
    shaftColor?: number;
    shaftOpacity?: number;
    isBayLight?: boolean;
  }> = [
    // Upper-right ceiling bay (edge 0 = top-right diagonal, edge 7 = top horizontal)
    {
      ringIdx: 1,
      edgeIdx: 7,
      hasShaft: true,
      shaftTarget: [14, -18, -32],
      shaftColor: 0x54cfff,
      shaftOpacity: 0.052,
    },
    {
      ringIdx: 2,
      edgeIdx: 6,
      hasShaft: true,
      shaftTarget: [6, -14, -14],
      shaftColor: 0x506fde,
      shaftOpacity: 0.046,
      isBayLight: true,
    },
    {
      ringIdx: 3,
      edgeIdx: 0,
      hasShaft: true,
      shaftTarget: [12, -16, 8],
      shaftColor: 0x54cfff,
      shaftOpacity: 0.048,
    },
    {
      ringIdx: 0,
      edgeIdx: 0,
      hasShaft: true,
      shaftTarget: [-10, -14, -56],
      shaftColor: 0x506fde,
      shaftOpacity: 0.044,
      isBayLight: true,
    },
    // Additional non-shaft recessed light fixtures for architectural rhythm
    { ringIdx: 1, edgeIdx: 1 },
    { ringIdx: 2, edgeIdx: 7 },
    { ringIdx: 3, edgeIdx: 5 },
    { ringIdx: 4, edgeIdx: 7 },
    { ringIdx: 4, edgeIdx: 1 },
    { ringIdx: 0, edgeIdx: 6 },
  ];

  for (const cfg of bayConfigs) {
    const zMid = (RING_Z[cfg.ringIdx] + RING_Z[cfg.ringIdx + 1]) * 0.5;
    const edge = edges[cfg.edgeIdx];
    const bayCenter = edge.mid
      .clone()
      .addScaledVector(edge.inward, -0.55)
      .setZ(zMid);

    // Outer steel housing
    structuralSteel.push(
      createAlignedBox(
        bayCenter,
        edge.tangent,
        edge.inward,
        zAxis,
        7.0,
        0.52,
        1.25,
        3.5
      )
    );
    // Dark mechanical recess
    const recessCenter = bayCenter.clone().addScaledVector(edge.inward, 0.16);
    lightBayRecesses.push(
      createAlignedBox(
        recessCenter,
        edge.tangent,
        edge.inward,
        zAxis,
        6.2,
        0.24,
        0.82,
        3.0
      )
    );
    // Cyan diffuser strip (bloom-eligible)
    const diffCenter = bayCenter.clone().addScaledVector(edge.inward, 0.28);
    lightBayDiffusers.push(
      createAlignedBox(
        diffCenter,
        edge.tangent,
        edge.inward,
        zAxis,
        5.6,
        0.08,
        0.18,
        2.0
      )
    );

    if (cfg.isBayLight) {
      bayLightPositions.push(
        bayCenter.clone().addScaledVector(edge.inward, 3.2)
      );
    }

    if (cfg.hasShaft && cfg.shaftTarget) {
      if (!isMobile || shaftAnchors.length < 2) {
        shaftAnchors.push({
          start: bayCenter.clone().addScaledVector(edge.inward, 0.6),
          end: new THREE.Vector3(
            cfg.shaftTarget[0],
            cfg.shaftTarget[1],
            cfg.shaftTarget[2]
          ),
          sourceRadius: 1.5,
          terminalRadius: 9.2,
          color: cfg.shaftColor ?? 0x54cfff,
          opacity: cfg.shaftOpacity ?? 0.048,
        });
      }
    }
  }

  return {
    hullPanels: safeMerge(hullPanels),
    hullBacking: safeMerge(hullBacking),
    structuralSteel: safeMerge(structuralSteel),
    trussBraces: safeMerge(trussBraces),
    bulkheadCollars: safeMerge(bulkheadCollars),
    lightBayRecesses: safeMerge(lightBayRecesses),
    lightBayDiffusers: safeMerge(lightBayDiffusers),
    shaftAnchors,
    bayLightPositions,
  };
}

/**
 * Builds 2 modular chamfered blue-steel cover-star templates normalized to unit bounding sphere.
 */
export function buildCoverStarTemplates(): CoverStarTemplate[] {
  const templates: CoverStarTemplate[] = [];

  for (let variant = 0; variant < 2; variant++) {
    const armorParts: THREE.BufferGeometry[] = [];
    const bevelParts: THREE.BufferGeometry[] = [];
    const insetParts: THREE.BufferGeometry[] = [];
    const trimParts: THREE.BufferGeometry[] = [];

    // Clipped-square octagon cross-section
    const shape = new THREE.Shape();
    const c = variant === 0 ? 0.72 : 0.62;
    shape.moveTo(-c, -1.0);
    shape.lineTo(c, -1.0);
    shape.lineTo(1.0, -c);
    shape.lineTo(1.0, c);
    shape.lineTo(c, 1.0);
    shape.lineTo(-c, 1.0);
    shape.lineTo(-1.0, c);
    shape.lineTo(-1.0, -c);
    shape.closePath();

    const coreDepth = variant === 0 ? 1.55 : 1.15;
    const core = new THREE.ExtrudeGeometry(shape, {
      depth: coreDepth,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.11,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 1,
    });
    core.center();

    // Rescale ExtrudeGeometry UVs so ~1.5 tiles span each major face
    const coreUv = core.attributes.uv;
    for (let i = 0; i < coreUv.count; i++) {
      coreUv.setXY(i, coreUv.getX(i) * 0.65, coreUv.getY(i) * 0.65);
    }
    coreUv.needsUpdate = true;
    armorParts.push(core);

    // Raised inset face armor plates on front/back (+Z / -Z)
    const plateShape = new THREE.Shape();
    const pc = 0.52;
    const ps = 0.76;
    plateShape.moveTo(-pc, -ps);
    plateShape.lineTo(pc, -ps);
    plateShape.lineTo(ps, -pc);
    plateShape.lineTo(ps, pc);
    plateShape.lineTo(pc, ps);
    plateShape.lineTo(-pc, ps);
    plateShape.lineTo(-ps, pc);
    plateShape.lineTo(-ps, -pc);
    plateShape.closePath();

    const halfD = coreDepth * 0.5 + 0.11;
    for (const sign of [-1, 1]) {
      // Dark recessed seam collar
      const seamBox = new THREE.BoxGeometry(1.52, 1.52, 0.08);
      seamBox.translate(0, 0, sign * (halfD + 0.01));
      insetParts.push(seamBox);

      // Raised armor face plate
      const plate = new THREE.ExtrudeGeometry(plateShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 1,
      });
      plate.center();
      const pUv = plate.attributes.uv;
      for (let i = 0; i < pUv.count; i++) {
        pUv.setXY(i, pUv.getX(i) * 0.65, pUv.getY(i) * 0.65);
      }
      plate.translate(0, 0, sign * (halfD + 0.09));
      armorParts.push(plate);
    }

    // Lower-roughness edge bevel rails along X & Y flanks
    for (const signX of [-1, 1]) {
      const rail = new THREE.BoxGeometry(0.14, 1.18, coreDepth * 0.85);
      rail.translate(signX * 1.08, 0, 0);
      bevelParts.push(rail);
    }
    if (variant === 1) {
      for (const signY of [-1, 1]) {
        const crossRail = new THREE.BoxGeometry(1.22, 0.14, coreDepth * 0.85);
        crossRail.translate(0, signY * 1.08, 0);
        bevelParts.push(crossRail);
      }
    }

    // Restrained cyan tactical corner trim (<5% visible surface)
    const trimOffsets: ReadonlyArray<[number, number, number]> = [
      [0.86, 0.86, halfD - 0.02],
      [-0.86, -0.86, halfD - 0.02],
      [0.86, -0.86, -(halfD - 0.02)],
      [-0.86, 0.86, -(halfD - 0.02)],
    ];
    for (const [tx, ty, tz] of trimOffsets) {
      const strip = new THREE.BoxGeometry(0.28, 0.055, 0.055);
      strip.rotateZ(tx * ty > 0 ? -Math.PI / 4 : Math.PI / 4);
      strip.translate(tx, ty, tz);
      trimParts.push(strip);
    }

    const armorGeo = safeMerge(armorParts);
    const bevelGeo = safeMerge(bevelParts);
    const insetGeo = safeMerge(insetParts);
    const trimGeo = safeMerge(trimParts);

    // Normalize entire template to unit bounding sphere so scale === ob.radius
    armorGeo.computeBoundingSphere();
    bevelGeo.computeBoundingSphere();
    const maxR = Math.max(
      armorGeo.boundingSphere?.radius ?? 1,
      bevelGeo.boundingSphere?.radius ?? 1
    );
    const invScale = 1 / Math.max(maxR, 0.001);
    armorGeo.scale(invScale, invScale, invScale);
    bevelGeo.scale(invScale, invScale, invScale);
    insetGeo.scale(invScale, invScale, invScale);
    trimGeo.scale(invScale, invScale, invScale);

    templates.push({ armorGeo, bevelGeo, insetGeo, trimGeo });
  }

  return templates;
}
