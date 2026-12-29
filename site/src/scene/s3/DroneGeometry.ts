import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface DroneGeometrySet {
  chassis: THREE.BufferGeometry;
  fins: THREE.BufferGeometry;
  tails: THREE.BufferGeometry;
  bezel: THREE.BufferGeometry;
  optics: THREE.BufferGeometry;
}

const SECTION_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [-0.65, 1.0],
  [0.65, 1.0],
  [1.0, 0.45],
  [1.0, -0.45],
  [0.65, -1.0],
  [-0.65, -1.0],
  [-1.0, -0.45],
  [-1.0, 0.45],
];

const CARAPACE_STATIONS: ReadonlyArray<{ z: number; rx: number; ry: number }> = [
  { z: -0.72, rx: 0.17, ry: 0.13 },
  { z: -0.42, rx: 0.32, ry: 0.21 },
  { z: -0.06, rx: 0.46, ry: 0.31 },
  { z: 0.32, rx: 0.39, ry: 0.26 },
  { z: 0.54, rx: 0.28, ry: 0.19 },
  { z: 0.62, rx: 0.22, ry: 0.15 },
];

function toCleanNonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.index ? geo.toNonIndexed() : geo.clone();
  out.computeVertexNormals();
  if (!out.attributes.uv) {
    const count = out.attributes.position.count;
    out.setAttribute(
      'uv',
      new THREE.BufferAttribute(new Float32Array(count * 2), 2)
    );
  }
  for (const key of Object.keys(out.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      out.deleteAttribute(key);
    }
  }
  return out;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const clean = parts.map((p) => {
    const c = toCleanNonIndexed(p);
    p.dispose();
    return c;
  });
  const merged = mergeGeometries(clean, false);
  for (const c of clean) c.dispose();
  if (!merged) {
    throw new Error('Failed to merge drone geometry parts');
  }
  return merged;
}

/**
 * Lofts the faceted octagonal central carapace with hard panel normals
 * and an open frontal aperture for the recessed optical sensor.
 */
function buildCarapaceAndShoulders(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const nProf = SECTION_PROFILE.length;

  const pushTri = (
    ax: number, ay: number, az: number, au: number, av: number,
    bx: number, by: number, bz: number, bu: number, bv: number,
    cx: number, cy: number, cz: number, cu: number, cv: number
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(au, av, bu, bv, cu, cv);
  };

  for (let s = 0; s < CARAPACE_STATIONS.length - 1; s++) {
    const st0 = CARAPACE_STATIONS[s];
    const st1 = CARAPACE_STATIONS[s + 1];
    const v0 = (st0.z + 0.72) / 1.34;
    const v1 = (st1.z + 0.72) / 1.34;

    for (let i = 0; i < nProf; i++) {
      const j = (i + 1) % nProf;
      const u0 = i / nProf;
      const u1 = (i + 1) / nProf;

      const x00 = SECTION_PROFILE[i][0] * st0.rx;
      const y00 = SECTION_PROFILE[i][1] * st0.ry;
      const x10 = SECTION_PROFILE[j][0] * st0.rx;
      const y10 = SECTION_PROFILE[j][1] * st0.ry;

      const x01 = SECTION_PROFILE[i][0] * st1.rx;
      const y01 = SECTION_PROFILE[i][1] * st1.ry;
      const x11 = SECTION_PROFILE[j][0] * st1.rx;
      const y11 = SECTION_PROFILE[j][1] * st1.ry;

      // Outward-facing winding (clockwise profile in XY viewed from +Z)
      pushTri(
        x00, y00, st0.z, u0, v0,
        x01, y01, st1.z, u0, v1,
        x11, y11, st1.z, u1, v1
      );
      pushTri(
        x00, y00, st0.z, u0, v0,
        x11, y11, st1.z, u1, v1,
        x10, y10, st0.z, u1, v0
      );
    }
  }

  // Close rear mechanical coupling cap at station 0 (facing -Z)
  const rear = CARAPACE_STATIONS[0];
  for (let i = 0; i < nProf; i++) {
    const j = (i + 1) % nProf;
    const x0 = SECTION_PROFILE[i][0] * rear.rx;
    const y0 = SECTION_PROFILE[i][1] * rear.ry;
    const x1 = SECTION_PROFILE[j][0] * rear.rx;
    const y1 = SECTION_PROFILE[j][1] * rear.ry;
    pushTri(
      0, 0, rear.z, 0.5, 0.5,
      x0, y0, rear.z, 0.5 + SECTION_PROFILE[i][0] * 0.25, 0.5 + SECTION_PROFILE[i][1] * 0.25,
      x1, y1, rear.z, 0.5 + SECTION_PROFILE[j][0] * 0.25, 0.5 + SECTION_PROFILE[j][1] * 0.25
    );
  }

  const carapace = new THREE.BufferGeometry();
  carapace.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  carapace.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  carapace.computeVertexNormals();

  // Raised mirrored shoulder armor plates with chamfered edges
  const parts: THREE.BufferGeometry[] = [carapace];
  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.34, -0.09);
  plateShape.lineTo(0.30, -0.06);
  plateShape.lineTo(0.34, 0.05);
  plateShape.lineTo(0.14, 0.11);
  plateShape.lineTo(-0.28, 0.09);
  plateShape.closePath();

  for (const sign of [-1, 1]) {
    const plate = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 1,
    });
    plate.center();
    // Orient along Z and tilt outward over the broad shoulder
    plate.rotateY(Math.PI * 0.5);
    plate.rotateZ(-sign * 0.42);
    plate.rotateY(sign * 0.1);
    plate.translate(sign * 0.39, 0.18, -0.04);
    parts.push(plate);
  }

  // Subtle dorsal spine ridge
  const dorsal = new THREE.BoxGeometry(0.12, 0.06, 0.62);
  dorsal.translate(0, 0.31, -0.06);
  parts.push(dorsal);

  return mergeParts(parts);
}

/**
 * Builds mirrored swept lateral stabilizer fins (custom beveled wedge geometry).
 */
function buildStabilizerFins(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const finShape = new THREE.Shape();
  // In XZ plane: X = lateral span, Y(shape) = Z longitudinal
  finShape.moveTo(0.28, 0.12);
  finShape.lineTo(0.49, -0.14);
  finShape.lineTo(0.68, -0.64);
  finShape.lineTo(0.56, -0.66);
  finShape.lineTo(0.32, -0.42);
  finShape.closePath();

  for (const sign of [-1, 1]) {
    const fin = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 1,
    });
    // Map shape XY -> world XZ (extrude depth along Y)
    fin.rotateX(-Math.PI * 0.5);
    fin.translate(0, 0.02, 0);
    if (sign < 0) {
      // Mirror across X and fix winding
      fin.scale(-1, 1, 1);
      const nonIdx = fin.index ? fin.toNonIndexed() : fin;
      const pos = nonIdx.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        const bx = pos.getX(i + 1);
        const by = pos.getY(i + 1);
        const bz = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, bx, by, bz);
      }
      pos.needsUpdate = true;
      nonIdx.computeVertexNormals();
      if (nonIdx !== fin) fin.dispose();
      parts.push(nonIdx);
    } else {
      parts.push(fin);
    }
  }

  return mergeParts(parts);
}

/**
 * Builds paired 3-segment articulated sentinel tails with per-vertex aTailWeight
 * so the vertex shader can procedurally wave and lag distal segments.
 */
function buildSentinelTails(): THREE.BufferGeometry {
  const segSpecs: ReadonlyArray<{
    zStart: number;
    length: number;
    rStart: number;
    rEnd: number;
    yDrop: number;
  }> = [
    { zStart: -0.71, length: 0.24, rStart: 0.056, rEnd: 0.045, yDrop: -0.02 },
    { zStart: -0.97, length: 0.22, rStart: 0.043, rEnd: 0.032, yDrop: -0.045 },
    { zStart: -1.21, length: 0.19, rStart: 0.028, rEnd: 0.014, yDrop: -0.07 },
  ];

  const parts: THREE.BufferGeometry[] = [];
  for (const sign of [-1, 1]) {
    for (const seg of segSpecs) {
      const link = new THREE.CylinderGeometry(
        seg.rEnd,
        seg.rStart,
        seg.length,
        6,
        1,
        false
      );
      // Cylinder is along +Y; rotate so top (rEnd) points to -Z
      link.rotateX(-Math.PI * 0.5);
      const zCenter = seg.zStart - seg.length * 0.5;
      link.translate(sign * 0.105, seg.yDrop, zCenter);
      parts.push(link);
    }
  }

  const merged = mergeParts(parts);
  const pos = merged.attributes.position;
  const weights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    // 0 at z = -0.70, 1 at z = -1.42
    const w = THREE.MathUtils.clamp((-0.7 - z) / 0.72, 0, 1);
    weights[i] = w * w;
  }
  merged.setAttribute('aTailWeight', new THREE.BufferAttribute(weights, 1));
  return merged;
}

/**
 * Builds the recessed octagonal optical socket + machined metallic bezel ring.
 */
function buildOpticalBezel(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Raised machined bezel ring with genuine central opening
  const outerShape = new THREE.Shape();
  const rOut = 0.192;
  const rIn = 0.136;
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * rOut;
    const y = Math.sin(a) * rOut * 0.76;
    if (i === 0) outerShape.moveTo(x, y);
    else outerShape.lineTo(x, y);
  }
  outerShape.closePath();

  const hole = new THREE.Path();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * rIn;
    const y = Math.sin(a) * rIn * 0.76;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  outerShape.holes.push(hole);

  const bezelRing = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  bezelRing.translate(0, 0, 0.59);
  parts.push(bezelRing);

  // Dark inner backing cup behind lens so rear views never leak light
  const cup = new THREE.CylinderGeometry(0.145, 0.13, 0.06, 8);
  cup.rotateX(Math.PI * 0.5);
  cup.scale(1, 0.76, 1);
  cup.translate(0, 0, 0.56);
  parts.push(cup);

  return mergeParts(parts);
}

/**
 * Builds the recessed beveled octagonal optical lens at Z = 0.608
 * plus a narrow low-profile rear identification strip at Z = -0.73.
 */
function buildOpticalLens(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Frontal 8-sided polygonal lens with radial UVs centered at (0.5, 0.5)
  const lens = new THREE.CircleGeometry(0.134, 8);
  lens.rotateZ(Math.PI / 8);
  lens.scale(1, 0.76, 1);
  lens.translate(0, 0, 0.608);
  parts.push(lens);

  // Narrow rear cohort identification strip (visible when drone flies away)
  const rearStrip = new THREE.PlaneGeometry(0.14, 0.032);
  rearStrip.rotateY(Math.PI);
  rearStrip.translate(0, 0.045, -0.728);
  parts.push(rearStrip);

  return mergeParts(parts);
}

export function buildDroneGeometries(): DroneGeometrySet {
  return {
    chassis: buildCarapaceAndShoulders(),
    fins: buildStabilizerFins(),
    tails: buildSentinelTails(),
    bezel: buildOpticalBezel(),
    optics: buildOpticalLens(),
  };
}
