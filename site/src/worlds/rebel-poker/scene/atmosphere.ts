import * as THREE from 'three';
import type { TableMode } from './table';

export interface SaloonAtmosphere {
  readonly group: THREE.Group;
  readonly setMode: (mode: TableMode) => void;
  readonly update: (elapsedSec: number) => void;
}

const SHAFT_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const SHAFT_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;

varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vViewDir;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  // vUv.y: 1.0 at window opening, 0.0 near tabletop
  float along = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
  // Soft view-angle compensation to eliminate hard cylinder silhouette edges
  float ndv = abs(dot(normalize(vNormalWorld), normalize(vViewDir)));
  float edgeFade = pow(smoothstep(0.04, 0.72, ndv), 1.45);

  // Low-frequency drifting golden dust turbulence
  float n1 = noise(vec2(vUv.x * 5.0 + uTime * 0.035, vUv.y * 2.5 - uTime * 0.02));
  float n2 = noise(vec2(vUv.x * 11.0 - uTime * 0.02, vUv.y * 5.0 + uTime * 0.015));
  float dust = 0.72 + 0.28 * (n1 * 0.65 + n2 * 0.35);

  float alpha = uOpacity * along * edgeFade * dust;
  gl_FragColor = vec4(uColor, alpha);
}
`;

const MOTES_VERT = /* glsl */ `
attribute float aPhase;
attribute float aSize;

uniform float uTime;
uniform float uReducedMotion;
uniform float uPixelRatio;

varying float vAlpha;

void main() {
  vec3 pos = position;
  if (uReducedMotion < 0.5) {
    pos.x += sin(uTime * 0.22 + aPhase) * 0.09 + cos(uTime * 0.11 + aPhase * 1.7) * 0.04;
    pos.y += cos(uTime * 0.17 + aPhase * 1.3) * 0.06;
    pos.z += sin(uTime * 0.19 + aPhase * 0.8) * 0.07;
  }

  // Highlight motes floating inside the diagonal left-window light shaft
  float shaftDist = abs((pos.y - 1.55) + (pos.x + 0.65) * 0.48);
  float inBeam = smoothstep(1.35, 0.12, shaftDist) * smoothstep(2.2, -1.6, pos.x);
  float twinkle = 0.7 + 0.3 * sin(uTime * 0.9 + aPhase * 3.1);
  vAlpha = (0.12 + 0.58 * inBeam) * twinkle;

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPos;
  gl_PointSize = clamp(aSize * uPixelRatio * (3.2 / max(0.8, -mvPos.z)), 1.0, 4.5);
}
`;

const MOTES_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float mask = smoothstep(0.5, 0.08, d);
  gl_FragColor = vec4(uColor, mask * vAlpha);
}
`;

export function createSaloonAtmosphere(
  reducedMotion: boolean,
  isMobile: boolean
): SaloonAtmosphere {
  const group = new THREE.Group();

  // =========================================================================
  // 1. VOLUMETRIC GOLDEN WINDOW GOD-RAY SHAFTS (saloon mode only)
  // =========================================================================
  const shaftsGroup = new THREE.Group();
  const shaftUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: isMobile ? 0.055 : 0.078 },
    uColor: { value: new THREE.Color(0xffcc82) },
  };

  const shaftMat = new THREE.ShaderMaterial({
    vertexShader: SHAFT_VERT,
    fragmentShader: SHAFT_FRAG,
    uniforms: shaftUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  // 4 tapered pane-aligned shafts angling from the left window (-2.25, 1.9, -1.55) onto the table
  const shaftSpecs: ReadonlyArray<{
    from: [number, number, number];
    to: [number, number, number];
    rTop: number;
    rBot: number;
  }> = [
    { from: [-2.18, 2.28, -1.78], to: [0.35, 0.82, -0.42], rTop: 0.24, rBot: 0.62 },
    { from: [-2.12, 2.15, -1.38], to: [0.55, 0.8, 0.02], rTop: 0.25, rBot: 0.66 },
    { from: [-2.22, 1.78, -1.65], to: [0.1, 0.8, -0.18], rTop: 0.22, rBot: 0.56 },
    { from: [-2.15, 1.68, -1.25], to: [0.38, 0.78, 0.3], rTop: 0.22, rBot: 0.58 },
  ];

  const up = new THREE.Vector3(0, 1, 0);
  for (const spec of shaftSpecs) {
    const pFrom = new THREE.Vector3(...spec.from);
    const pTo = new THREE.Vector3(...spec.to);
    const dir = new THREE.Vector3().subVectors(pTo, pFrom);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(pFrom, pTo).multiplyScalar(0.5);

    const geo = new THREE.CylinderGeometry(spec.rTop, spec.rBot, len, 18, 1, true);
    const mesh = new THREE.Mesh(geo, shaftMat);
    mesh.position.copy(mid);
    // Align cylinder +Y axis toward window (from pTo to pFrom) so vUv.y=1 is at window
    const axis = dir.clone().normalize().negate();
    mesh.quaternion.setFromUnitVectors(up, axis);
    shaftsGroup.add(mesh);
  }
  group.add(shaftsGroup);

  // =========================================================================
  // 2. SUNLIT DRIFTING DUST MOTES (single THREE.Points draw call)
  // =========================================================================
  const count = isMobile ? 260 : 840;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    // Concentrate ~55% of motes along the golden window beam path
    if (i < count * 0.55) {
      const t = rand();
      positions[i * 3] = THREE.MathUtils.lerp(-2.2, 0.9, t) + (rand() - 0.5) * 0.7;
      positions[i * 3 + 1] = THREE.MathUtils.lerp(2.35, 0.92, t) + (rand() - 0.5) * 0.55;
      positions[i * 3 + 2] = THREE.MathUtils.lerp(-1.65, 0.35, t) + (rand() - 0.5) * 0.9;
    } else {
      positions[i * 3] = (rand() - 0.5) * 4.4;
      positions[i * 3 + 1] = 0.85 + rand() * 1.95;
      positions[i * 3 + 2] = (rand() - 0.5) * 3.4 - 0.35;
    }
    phases[i] = rand() * Math.PI * 2;
    sizes[i] = 1.1 + rand() * 1.8;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const moteUniforms = {
    uTime: { value: 0 },
    uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    uColor: { value: new THREE.Color(0xffe1ac) },
  };

  const moteMat = new THREE.ShaderMaterial({
    vertexShader: MOTES_VERT,
    fragmentShader: MOTES_FRAG,
    uniforms: moteUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  const setMode = (mode: TableMode) => {
    shaftsGroup.visible = mode === 'saloon';
    moteUniforms.uColor.value.setHex(mode === 'camp' ? 0xffcb88 : 0xffe1ac);
  };

  const update = (elapsedSec: number) => {
    if (reducedMotion) return;
    shaftUniforms.uTime.value = elapsedSec;
    moteUniforms.uTime.value = elapsedSec;
  };

  return { group, setMode, update };
}
