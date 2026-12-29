import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface OptimusGeometrySet {
  readonly pelvis: THREE.BufferGeometry;
  readonly waist: THREE.BufferGeometry;
  readonly chestShell: THREE.BufferGeometry;
  readonly collarSeam: THREE.BufferGeometry;
  readonly neck: THREE.BufferGeometry;
  readonly helmet: THREE.BufferGeometry;
  readonly visor: THREE.BufferGeometry;
  readonly visorRim: THREE.BufferGeometry;
  readonly shoulderCap: THREE.BufferGeometry;
  readonly shoulderSocket: THREE.BufferGeometry;
  readonly upperArm: THREE.BufferGeometry;
  readonly elbowActuator: THREE.BufferGeometry;
  readonly forearm: THREE.BufferGeometry;
  readonly handPalm: THREE.BufferGeometry;
  readonly handFingers: THREE.BufferGeometry;
  readonly thigh: THREE.BufferGeometry;
  readonly kneeActuator: THREE.BufferGeometry;
  readonly kneeCap: THREE.BufferGeometry;
  readonly shin: THREE.BufferGeometry;
  readonly ankleActuator: THREE.BufferGeometry;
  readonly foot: THREE.BufferGeometry;
  readonly hitProxy: THREE.BufferGeometry;
  dispose: () => void;
}

/**
 * Helper to create a tapered elliptical limb shell oriented along +Y from y=0 to y=length.
 * Zero BoxGeometry is used anywhere in the robot construction.
 */
function createLimbLathe(
  length: number,
  profile: ReadonlyArray<[radius: number, t: number]>,
  scaleX = 1.0,
  scaleZ = 1.0,
  radialSegments = 16
): THREE.BufferGeometry {
  const pts = profile.map(([r, t]) => new THREE.Vector2(r, t * length));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  if (scaleX !== 1.0 || scaleZ !== 1.0) {
    geo.scale(scaleX, 1.0, scaleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted anatomical Tesla Optimus Gen 2 chestplate:
 * Custom symmetrical Shape with broad upper shoulders, curved pectorals,
 * tapered lower waist, 14mm bevels, and convex front curvature with a shallow
 * central sternum division.
 */
function createChestShellGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.195);
  shape.quadraticCurveTo(0.115, -0.19, 0.135, -0.12);
  shape.quadraticCurveTo(0.185, -0.02, 0.21, 0.105);
  shape.quadraticCurveTo(0.205, 0.175, 0.13, 0.192);
  shape.quadraticCurveTo(0.055, 0.196, 0, 0.184);
  shape.quadraticCurveTo(-0.055, 0.196, -0.13, 0.192);
  shape.quadraticCurveTo(-0.205, 0.175, -0.21, 0.105);
  shape.quadraticCurveTo(-0.185, -0.02, -0.135, -0.12);
  shape.quadraticCurveTo(-0.115, -0.19, 0, -0.195);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 4,
    curveSegments: 16,
  });

  // Center around Z = 0
  geo.translate(0, 0, -0.095);

  // Sculpt convex pectoral curvature + shallow sternum groove on front (+Z)
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.22;
    const ny = y / 0.20;
    const r2 = nx * nx + ny * ny;

    if (z > 0.02) {
      // Convex anatomical dome on chest front
      const dome = Math.max(0, 1 - r2 * 0.72) * 0.042;
      // Subtle pectoral contour + shallow central sternum seam
      const sternum = Math.exp(-(x * x) / (0.022 * 0.022)) * 0.008;
      z += dome - sternum;
    } else if (z < -0.02) {
      // Smooth contoured scapular back shell
      const backCurve = Math.max(0, 1 - r2 * 0.65) * 0.024;
      z -= backCurve;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted ovoid helmet (0.21 × 0.27 × 0.235 m) with tapered jaw & slightly
 * flattened rear crown, plus matching anterior glossy-black wrapped visor
 * and curved emissive rim tube.
 */
function createHeadGeometries(): {
  helmet: THREE.BufferGeometry;
  visor: THREE.BufferGeometry;
  visorRim: THREE.BufferGeometry;
} {
  const rx = 0.105;
  const ry = 0.135;
  const rz = 0.1175;

  const deformHead = (geo: THREE.BufferGeometry, offsetOut = 0) => {
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Scale unit sphere to target head dimensions
      x *= rx + offsetOut;
      y *= ry + offsetOut;
      z *= rz + offsetOut;

      // Narrow bottom third by ~15% for sleek Tesla Optimus jaw taper
      if (y < -0.02) {
        const t = Math.min(1, (-y - 0.02) / (ry - 0.02));
        const jawScale = 1 - t * 0.16;
        x *= jawScale;
        z *= 1 - t * 0.08;
      }

      // Slightly flatten rear crown (-Z)
      if (z < 0) {
        z *= 0.92;
      }

      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const helmet = deformHead(new THREE.SphereGeometry(1, 28, 22), 0);

  // Anterior visor wrapping temples (~70% of face, facing +Z)
  // In Three.js SphereGeometry, phi=Math.PI/2 is +Z; phi ranges [0, 2*PI]
  const visorRaw = new THREE.SphereGeometry(
    1,
    24,
    18,
    Math.PI * 0.14, // phiStart (wraps right temple)
    Math.PI * 0.72, // phiLength (~130 deg around +Z face)
    Math.PI * 0.18, // thetaStart (brow line)
    Math.PI * 0.66  // thetaLength (down to chin)
  );
  const visor = deformHead(visorRaw, 0.0032);

  // Continuous curved emissive rim tracing brow, temples, and jawline
  const rimPts: THREE.Vector3[] = [];
  const sampleHeadPoint = (phi: number, theta: number, extra: number) => {
    const ux = -Math.cos(phi) * Math.sin(theta);
    const uy = Math.cos(theta);
    const uz = Math.sin(phi) * Math.sin(theta);

    let x = ux * (rx + extra);
    const y = uy * (ry + extra);
    let z = uz * (rz + extra);

    if (y < -0.02) {
      const t = Math.min(1, (-y - 0.02) / (ry - 0.02));
      x *= 1 - t * 0.16;
      z *= 1 - t * 0.08;
    }
    return new THREE.Vector3(x, y, z);
  };

  // Sweep along the visor's upper brow & temple edge for a restrained, iconic rim strip
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const phi = Math.PI * (0.16 + u * 0.68);
    // Subtle arch over brow, dipping slightly toward temples
    const theta = Math.PI * (0.24 - Math.sin(u * Math.PI) * 0.045);
    rimPts.push(sampleHeadPoint(phi, theta, 0.0052));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts);
  const visorRim = new THREE.TubeGeometry(rimCurve, 44, 0.0042, 6, false);

  return { helmet, visor, visorRim };
}

/**
 * Builds sculpted five-fingered Optimus Gen 2 hand geometry (palm + merged capsule fingers).
 */
function createHandGeometries(): {
  handPalm: THREE.BufferGeometry;
  handFingers: THREE.BufferGeometry;
} {
  const palm = new THREE.SphereGeometry(0.044, 14, 12);
  palm.scale(0.95, 1.15, 0.42);
  palm.translate(0, 0.045, 0);

  const fingerParts: THREE.BufferGeometry[] = [];
  // Four curled fingers + opposing thumb using CapsuleGeometry
  const fingerSpecs = [
    { x: -0.030, y: 0.095, z: 0.008, len: 0.062, rotX: 0.45, rotZ: 0.06 },
    { x: -0.010, y: 0.102, z: 0.010, len: 0.070, rotX: 0.48, rotZ: 0.02 },
    { x: 0.010, y: 0.099, z: 0.009, len: 0.066, rotX: 0.46, rotZ: -0.02 },
    { x: 0.029, y: 0.090, z: 0.006, len: 0.054, rotX: 0.42, rotZ: -0.07 },
    // Thumb
    { x: -0.044, y: 0.052, z: 0.016, len: 0.046, rotX: 0.35, rotZ: 0.58 },
  ];

  for (const f of fingerSpecs) {
    const cap = new THREE.CapsuleGeometry(0.0075, f.len, 4, 8);
    cap.rotateX(f.rotX);
    cap.rotateZ(f.rotZ);
    cap.translate(f.x, f.y + f.len * 0.35, f.z + 0.014);
    fingerParts.push(cap);
  }

  const merged = mergeGeometries(fingerParts, false);
  for (const p of fingerParts) p.dispose();
  const handFingers = merged ?? new THREE.CapsuleGeometry(0.01, 0.05, 4, 8);

  return { handPalm: palm, handFingers };
}

/**
 * Rounded, bevelled anatomical foot shell (0.105 × 0.085 × 0.25 m).
 */
function createFootGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.042, -0.09);
  shape.quadraticCurveTo(-0.052, 0.0, -0.048, 0.10);
  shape.quadraticCurveTo(-0.042, 0.135, 0, 0.138);
  shape.quadraticCurveTo(0.042, 0.135, 0.048, 0.10);
  shape.quadraticCurveTo(0.052, 0.0, 0.042, -0.09);
  shape.quadraticCurveTo(0, -0.112, -0.042, -0.09);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.036, 0.015);
  geo.computeVertexNormals();
  return geo;
}

export function createOptimusGeometrySet(): OptimusGeometrySet {
  // Pelvis: flattened sculpted ellipsoid (0.32 × 0.18 × 0.24 m)
  const pelvis = new THREE.SphereGeometry(1, 20, 14);
  pelvis.scale(0.16, 0.092, 0.12);
  pelvis.computeVertexNormals();

  // Ribbed mechanical waist (height 0.16 m)
  const waist = createLimbLathe(
    0.16,
    [
      [0.105, 0.0],
      [0.082, 0.22],
      [0.094, 0.36],
      [0.074, 0.52],
      [0.090, 0.68],
      [0.078, 0.84],
      [0.102, 1.0],
    ],
    1.18,
    0.88,
    18
  );

  const chestShell = createChestShellGeometry();

  // Thin dark collarbone seam tracing upper chest
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.175, 0.135, 0.088),
    new THREE.Vector3(-0.085, 0.112, 0.122),
    new THREE.Vector3(0.0, 0.104, 0.128),
    new THREE.Vector3(0.085, 0.112, 0.122),
    new THREE.Vector3(0.175, 0.135, 0.088),
  ]);
  const collarSeam = new THREE.TubeGeometry(collarCurve, 24, 0.0055, 6, false);

  // Nested dark mechanical neck (height 0.10 m)
  const neck = createLimbLathe(
    0.105,
    [
      [0.056, 0.0],
      [0.046, 0.25],
      [0.052, 0.48],
      [0.042, 0.72],
      [0.048, 1.0],
    ],
    1.0,
    1.05,
    14
  );

  const { helmet, visor, visorRim } = createHeadGeometries();

  // Shoulder pauldron (white flattened sphere Ø0.16m) + dark rotary socket
  const shoulderCap = new THREE.SphereGeometry(0.078, 16, 12);
  shoulderCap.scale(0.95, 1.06, 1.0);
  const shoulderSocket = new THREE.CylinderGeometry(0.054, 0.054, 0.075, 14);
  shoulderSocket.rotateZ(Math.PI / 2);

  // Upper arm (0.275 m, tapers toward elbow)
  const upperArm = createLimbLathe(
    0.275,
    [
      [0.042, 0.0],
      [0.056, 0.18],
      [0.053, 0.48],
      [0.046, 0.78],
      [0.036, 1.0],
    ],
    0.92,
    1.05,
    14
  );

  const elbowActuator = new THREE.CylinderGeometry(0.038, 0.038, 0.068, 14);
  elbowActuator.rotateZ(Math.PI / 2);

  // Forearm (0.255 m, asymmetric flare near elbow tapering to wrist cuff)
  const forearm = createLimbLathe(
    0.255,
    [
      [0.036, 0.0],
      [0.050, 0.16],
      [0.046, 0.42],
      [0.036, 0.78],
      [0.029, 0.94],
      [0.032, 1.0],
    ],
    0.9,
    1.08,
    14
  );

  const { handPalm, handFingers } = createHandGeometries();

  // Thigh (0.42 m, contoured elliptical shell fuller near hip)
  const thigh = createLimbLathe(
    0.42,
    [
      [0.058, 0.0],
      [0.082, 0.18],
      [0.078, 0.45],
      [0.068, 0.76],
      [0.054, 1.0],
    ],
    0.94,
    1.08,
    16
  );

  const kneeActuator = new THREE.CylinderGeometry(0.056, 0.056, 0.095, 14);
  kneeActuator.rotateZ(Math.PI / 2);

  const kneeCap = new THREE.SphereGeometry(0.062, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6);
  kneeCap.rotateX(Math.PI / 2);
  kneeCap.scale(0.88, 1.05, 0.75);

  // Shin (0.405 m, tapered elliptical shell)
  const shin = createLimbLathe(
    0.405,
    [
      [0.050, 0.0],
      [0.066, 0.18],
      [0.060, 0.48],
      [0.046, 0.78],
      [0.036, 1.0],
    ],
    0.90,
    1.12,
    16
  );

  const ankleActuator = new THREE.CylinderGeometry(0.038, 0.038, 0.078, 12);
  ankleActuator.rotateZ(Math.PI / 2);

  const foot = createFootGeometry();

  // Clean invisible capsule proxy for smooth raycasting & picking
  const hitProxy = new THREE.CapsuleGeometry(0.26, 0.85, 4, 10);
  hitProxy.translate(0, 0.92, 0.08);

  const allGeos: THREE.BufferGeometry[] = [
    pelvis,
    waist,
    chestShell,
    collarSeam,
    neck,
    helmet,
    visor,
    visorRim,
    shoulderCap,
    shoulderSocket,
    upperArm,
    elbowActuator,
    forearm,
    handPalm,
    handFingers,
    thigh,
    kneeActuator,
    kneeCap,
    shin,
    ankleActuator,
    foot,
    hitProxy,
  ];

  return {
    pelvis,
    waist,
    chestShell,
    collarSeam,
    neck,
    helmet,
    visor,
    visorRim,
    shoulderCap,
    shoulderSocket,
    upperArm,
    elbowActuator,
    forearm,
    handPalm,
    handFingers,
    thigh,
    kneeActuator,
    kneeCap,
    shin,
    ankleActuator,
    foot,
    hitProxy,
    dispose() {
      for (const g of allGeos) g.dispose();
    },
  };
}
