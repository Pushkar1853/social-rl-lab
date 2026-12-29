import * as THREE from 'three';

export interface SaloonAtmosphere {
  readonly group: THREE.Group;
  readonly update: (elapsedSec: number) => void;
}

export function createSaloonAtmosphere(reducedMotion: boolean): SaloonAtmosphere {
  const group = new THREE.Group();

  // Subtle translucent amber light shaft cone under the hanging lamp
  const coneGeo = new THREE.ConeGeometry(1.75, 2.2, 28, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffd296,
    transparent: true,
    opacity: 0.032,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0, 1.72, -0.1);
  group.add(cone);

  // ~100 drifting dust motes caught in the warm lamp light
  const count = 96;
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 3.4;
    const y = 0.9 + rand() * 1.85;
    const z = (rand() - 0.5) * 2.6 - 0.2;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(positions, 3);
  geo.setAttribute('position', attr);

  const mat = new THREE.PointsMaterial({
    color: 0xffe2b5,
    size: 0.018,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);

  const update = (elapsedSec: number) => {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const ph = phases[i];
      positions[i * 3] = basePositions[i * 3] + Math.sin(elapsedSec * 0.25 + ph) * 0.08;
      positions[i * 3 + 1] =
        basePositions[i * 3 + 1] + Math.cos(elapsedSec * 0.18 + ph * 1.3) * 0.05;
      positions[i * 3 + 2] =
        basePositions[i * 3 + 2] + Math.sin(elapsedSec * 0.2 + ph * 0.7) * 0.06;
    }
    attr.needsUpdate = true;
  };

  return { group, update };
}
