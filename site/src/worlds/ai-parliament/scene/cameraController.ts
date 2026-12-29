import * as THREE from 'three';
import { gsap } from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export type CameraPreset =
  | 'overview'
  | 'speaker'
  | 'table'
  | 'benches'
  | 'mace'
  | 'gallery'
  | 'reset';

interface PresetPose {
  readonly pos: [number, number, number];
  readonly target: [number, number, number];
}

const PRESET_POSES: Record<Exclude<CameraPreset, 'reset'>, PresetPose> = {
  // Cinematic wide Westminster overview from southern entrance looking north
  overview: {
    pos: [0.0, 4.15, 9.4],
    target: [0.0, 2.05, -3.2],
  },
  // Ornate carved Speaker's Chair, canopy & working London clock
  speaker: {
    pos: [0.0, 2.75, -3.8],
    target: [0.0, 2.55, -9.8],
  },
  // Table of the House, Dispatch Boxes, Evidence Ledger & opposing front benches
  table: {
    pos: [2.15, 2.55, 1.35],
    target: [0.0, 1.05, -3.15],
  },
  // Close-up on sculpted pearl-white Optimus Gen 2 robots seated on tufted emerald leather
  benches: {
    pos: [0.65, 1.72, 1.65],
    target: [-3.15, 1.15, -1.65],
  },
  // Dedicated Golden Mace & Dispatch Boxes close-up
  mace: {
    pos: [0.95, 1.62, 1.05],
    target: [0.0, 0.96, -0.95],
  },
  // Elevated Press/Strangers' Gallery vantage
  gallery: {
    pos: [-4.9, 6.45, 7.6],
    target: [0.4, 1.5, -3.2],
  },
};

export interface ChamberCameraController {
  readonly controls: OrbitControls;
  setPreset: (preset: CameraPreset, reducedMotion: boolean) => void;
  focusPoint: (
    target: THREE.Vector3,
    cameraPos: THREE.Vector3,
    reducedMotion: boolean
  ) => void;
  focusJury: (reducedMotion: boolean) => void;
  update: () => void;
  dispose: () => void;
}

export function createCameraController(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLCanvasElement
): ChamberCameraController {
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.85;
  controls.panSpeed = 0.55;
  controls.minDistance = 1.6;
  controls.maxDistance = 16.5;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Initial overview pose
  const init = PRESET_POSES.overview;
  camera.position.set(...init.pos);
  controls.target.set(...init.target);
  controls.update();

  let activeTweens: gsap.core.Tween[] = [];

  const killTweens = () => {
    for (const tw of activeTweens) tw.kill();
    activeTweens = [];
  };

  // Cancel scripted transitions when the user manually orbits
  const onUserStart = () => {
    killTweens();
  };
  controls.addEventListener('start', onUserStart);

  const animateTo = (
    pos: THREE.Vector3,
    target: THREE.Vector3,
    reducedMotion: boolean,
    duration = 1.15
  ) => {
    killTweens();
    if (reducedMotion) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      return;
    }

    activeTweens.push(
      gsap.to(camera.position, {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        duration,
        ease: 'power2.inOut',
      }),
      gsap.to(controls.target, {
        x: target.x,
        y: target.y,
        z: target.z,
        duration,
        ease: 'power2.inOut',
      })
    );
  };

  const setPreset = (preset: CameraPreset, reducedMotion: boolean) => {
    const key = preset === 'reset' ? 'overview' : preset;
    const pose = PRESET_POSES[key];
    animateTo(
      new THREE.Vector3(...pose.pos),
      new THREE.Vector3(...pose.target),
      reducedMotion
    );
  };

  const focusPoint = (
    target: THREE.Vector3,
    cameraPos: THREE.Vector3,
    reducedMotion: boolean
  ) => {
    animateTo(cameraPos, target, reducedMotion, 0.95);
  };

  const focusJury = (reducedMotion: boolean) => {
    animateTo(
      new THREE.Vector3(0.4, 3.25, 4.6),
      new THREE.Vector3(0.0, 1.35, -3.4),
      reducedMotion,
      1.05
    );
  };

  const update = () => {
    controls.update();
    // Clamp camera softly inside chamber walls so it never clips outside oak paneling
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -6.5, 6.5);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.95, 10.6);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -10.8, 11.1);
  };

  const dispose = () => {
    killTweens();
    controls.removeEventListener('start', onUserStart);
    controls.dispose();
  };

  return {
    controls,
    setPreset,
    focusPoint,
    focusJury,
    update,
    dispose,
  };
}
