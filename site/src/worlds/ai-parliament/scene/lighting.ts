import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import type { MaterialRegistry } from './materials';
import { BLOOM_LAYER } from './postProcessing';

export interface ChamberLighting {
  readonly group: THREE.Group;
  dispose: () => void;
}

const ASSET_ROOT = `${import.meta.env.BASE_URL}textures/ai-parliament/`;

/**
 * Builds a Gothic Revival brass chandelier suspended from the coffered ceiling
 * with 8 warm tungsten filament bulbs tagged for selective bloom.
 */
function buildChandelier(
  z: number,
  materials: MaterialRegistry,
  geometriesToDispose: THREE.BufferGeometry[]
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 6.05, z);

  // Suspension rod up to coffered ceiling (y = 11.4 -> local y = 5.35)
  const rodGeo = new THREE.CylinderGeometry(0.022, 0.022, 5.35, 10);
  geometriesToDispose.push(rodGeo);
  const rod = new THREE.Mesh(rodGeo, materials.brassAged);
  rod.position.y = 2.675;
  g.add(rod);

  // Ceiling rose canopy
  const roseGeo = new THREE.CylinderGeometry(0.22, 0.08, 0.14, 16);
  geometriesToDispose.push(roseGeo);
  const rose = new THREE.Mesh(roseGeo, materials.brassAged);
  rose.position.y = 5.26;
  g.add(rose);

  // Central finial hub
  const hubGeo = new THREE.SphereGeometry(0.14, 16, 12);
  geometriesToDispose.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, materials.brassPolished);
  hub.scale.set(1, 1.35, 1);
  g.add(hub);

  const dropGeo = new THREE.ConeGeometry(0.08, 0.24, 12);
  geometriesToDispose.push(dropGeo);
  const drop = new THREE.Mesh(dropGeo, materials.brassPolished);
  drop.rotation.x = Math.PI;
  drop.position.y = -0.26;
  g.add(drop);

  // Octagonal Gothic brass corona ring
  const ringGeo = new THREE.TorusGeometry(0.88, 0.032, 10, 32);
  geometriesToDispose.push(ringGeo);
  const ring = new THREE.Mesh(ringGeo, materials.brassAged);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  const innerRingGeo = new THREE.TorusGeometry(0.54, 0.02, 8, 24);
  geometriesToDispose.push(innerRingGeo);
  const innerRing = new THREE.Mesh(innerRingGeo, materials.brassPolished);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.22;
  g.add(innerRing);

  // 8 radial arms, candle cups, and warm tungsten bulbs
  const armGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.88, 8);
  const cupGeo = new THREE.CylinderGeometry(0.065, 0.038, 0.09, 12);
  const bulbGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const strutGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.96, 6);
  geometriesToDispose.push(armGeo, cupGeo, bulbGeo, strutGeo);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const arm = new THREE.Mesh(armGeo, materials.brassAged);
    arm.position.set(cos * 0.44, 0, sin * 0.44);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = -angle;
    g.add(arm);

    const strut = new THREE.Mesh(strutGeo, materials.brassAged);
    strut.position.set(cos * 0.44, 0.42, sin * 0.44);
    strut.lookAt(0, 0.88, 0);
    strut.rotateX(Math.PI / 2);
    g.add(strut);

    const cup = new THREE.Mesh(cupGeo, materials.brassPolished);
    cup.position.set(cos * 0.88, 0.06, sin * 0.88);
    g.add(cup);

    const bulb = new THREE.Mesh(bulbGeo, materials.lampFilament);
    bulb.position.set(cos * 0.88, 0.145, sin * 0.88);
    bulb.layers.enable(BLOOM_LAYER);
    g.add(bulb);
  }

  return g;
}

export function createChamberLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  materials: MaterialRegistry
): ChamberLighting {
  const group = new THREE.Group();
  group.name = 'chamber-lighting';
  const geometriesToDispose: THREE.BufferGeometry[] = [];

  let disposed = false;
  let environmentRT: THREE.WebGLRenderTarget | null = null;

  // 1. HDRI Image-Based Lighting (PMREM)
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  new RGBELoader().load(
    `${ASSET_ROOT}chamber_env_1k.hdr`,
    (hdr) => {
      if (disposed) {
        hdr.dispose();
        pmrem.dispose();
        return;
      }
      environmentRT = pmrem.fromEquirectangular(hdr);
      scene.environment = environmentRT.texture;
      scene.environmentIntensity = 0.65;
      hdr.dispose();
      pmrem.dispose();
    },
    undefined,
    () => {
      // Safe fallback if HDRI fails to load
      pmrem.dispose();
    }
  );

  // 2. Subtle warm-top / dark-oak-floor hemisphere bounce so shadows keep detail
  const hemi = new THREE.HemisphereLight(0xffe7c7, 0x1e1510, 0.34);
  group.add(hemi);

  // 3. Upper clerestory key light (primary shadow caster)
  const key = new THREE.DirectionalLight(0xffedd5, 1.65);
  key.position.set(-4, 10.5, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -11;
  key.shadow.camera.right = 11;
  key.shadow.camera.top = 15;
  key.shadow.camera.bottom = -15;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 45;
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.018;
  group.add(key);

  // 4. Cool gallery fill light
  const fill = new THREE.DirectionalLight(0xcbdfff, 0.45);
  fill.position.set(5, 9, -3);
  group.add(fill);

  // 5. Three warm tungsten chandeliers along the central axis
  const chandelierSpecs = [
    { z: -3.8, intensity: 75 },
    { z: 0.0, intensity: 95 },
    { z: 3.8, intensity: 65 },
  ];

  for (const spec of chandelierSpecs) {
    const fixture = buildChandelier(spec.z, materials, geometriesToDispose);
    group.add(fixture);

    const pt = new THREE.PointLight(0xffd194, spec.intensity, 26, 2);
    pt.position.set(0, 6.55, spec.z);
    group.add(pt);
  }

  // 6. Speaker's Chair & Canopy warm accent spotlight
  const speakerSpot = new THREE.SpotLight(0xffdfac, 180, 22, Math.PI / 5, 0.55, 2);
  speakerSpot.position.set(0, 7.0, -6.0);
  const speakerTarget = new THREE.Object3D();
  speakerTarget.position.set(0, 2.0, -9.8);
  group.add(speakerTarget);
  speakerSpot.target = speakerTarget;
  group.add(speakerSpot);

  // 7. Golden Mace & Table accent spotlight
  const maceSpot = new THREE.SpotLight(0xffe1ac, 65, 16, Math.PI / 6, 0.58, 2);
  maceSpot.position.set(1.2, 4.8, 2.0);
  const maceTarget = new THREE.Object3D();
  maceTarget.position.set(0, 0.9, -0.8);
  group.add(maceTarget);
  maceSpot.target = maceTarget;
  group.add(maceSpot);

  scene.add(group);

  return {
    group,
    dispose() {
      disposed = true;
      if (environmentRT) {
        environmentRT.dispose();
        environmentRT = null;
      }
      scene.environment = null;
      for (const geo of geometriesToDispose) geo.dispose();
      scene.remove(group);
    },
  };
}
