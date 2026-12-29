import * as THREE from 'three';

export const DESKTOP_CAMERA_POS = new THREE.Vector3(0.06, 1.98, 2.68);
export const DESKTOP_LOOK_TARGET = new THREE.Vector3(-0.04, 0.88, -0.26);

export const MOBILE_CAMERA_POS = new THREE.Vector3(0, 2.48, 3.45);
export const MOBILE_LOOK_TARGET = new THREE.Vector3(0, 0.78, -0.1);

export interface PokerCameraController {
  readonly camera: THREE.PerspectiveCamera;
  readonly resize: (width: number, height: number, drawerOpen: boolean) => void;
  readonly setPointer: (nx: number, ny: number) => void;
  readonly setLeanIn: (amount: number) => void;
  readonly update: (dt: number, elapsedSec: number) => void;
}

export function createPokerCameraController(
  width: number,
  height: number,
  reducedMotion: boolean
): PokerCameraController {
  const aspect = Math.max(0.4, width / Math.max(1, height));
  const camera = new THREE.PerspectiveCamera(41, aspect, 0.1, 45);

  let isMobile = width < 768;
  let targetShiftX = 0;
  let currentShiftX = 0;

  let targetPointerX = 0;
  let targetPointerY = 0;
  let currentPointerX = 0;
  let currentPointerY = 0;

  let targetLean = 0;
  let currentLean = 0;

  const basePos = new THREE.Vector3();
  const baseLook = new THREE.Vector3();

  const applyImmediate = () => {
    if (isMobile) {
      basePos.copy(MOBILE_CAMERA_POS);
      baseLook.copy(MOBILE_LOOK_TARGET);
      camera.position.copy(basePos);
      camera.lookAt(baseLook);
      return;
    }
    basePos.set(
      DESKTOP_CAMERA_POS.x + currentShiftX * 0.65,
      DESKTOP_CAMERA_POS.y - currentLean * 0.06,
      DESKTOP_CAMERA_POS.z - currentLean * 0.16
    );
    baseLook.set(
      DESKTOP_LOOK_TARGET.x + currentShiftX,
      DESKTOP_LOOK_TARGET.y - currentLean * 0.03,
      DESKTOP_LOOK_TARGET.z
    );
    camera.position.copy(basePos);
    camera.lookAt(baseLook);
  };

  const resize = (w: number, h: number, drawerOpen: boolean) => {
    const nextAspect = Math.max(0.4, w / Math.max(1, h));
    isMobile = w < 768;
    camera.aspect = nextAspect;
    camera.fov = isMobile ? 48 : 41;
    targetShiftX = !isMobile && drawerOpen ? 0.24 : 0;
    if (reducedMotion) {
      currentShiftX = targetShiftX;
    }
    applyImmediate();
    camera.updateProjectionMatrix();
  };

  resize(width, height, false);

  const update = (dt: number, elapsedSec: number) => {
    const damp = 1 - Math.exp(-5.5 * dt);
    currentShiftX += (targetShiftX - currentShiftX) * damp;
    currentLean += (targetLean - currentLean) * damp;
    currentPointerX += (targetPointerX - currentPointerX) * damp;
    currentPointerY += (targetPointerY - currentPointerY) * damp;

    if (isMobile) {
      camera.position.copy(MOBILE_CAMERA_POS);
      camera.lookAt(MOBILE_LOOK_TARGET);
      return;
    }

    const breatheY = reducedMotion ? 0 : Math.sin(elapsedSec * 1.15) * 0.008;
    const breatheX = reducedMotion ? 0 : Math.cos(elapsedSec * 0.65) * 0.006;
    const parX = reducedMotion ? 0 : currentPointerX * 0.095;
    const parY = reducedMotion ? 0 : currentPointerY * 0.055;

    camera.position.set(
      DESKTOP_CAMERA_POS.x + currentShiftX * 0.65 + parX + breatheX,
      DESKTOP_CAMERA_POS.y - currentLean * 0.06 + parY + breatheY,
      DESKTOP_CAMERA_POS.z - currentLean * 0.16
    );
    camera.lookAt(
      DESKTOP_LOOK_TARGET.x + currentShiftX + parX * 0.25,
      DESKTOP_LOOK_TARGET.y - currentLean * 0.03 + parY * 0.25,
      DESKTOP_LOOK_TARGET.z
    );
  };

  return {
    camera,
    resize,
    setPointer: (nx: number, ny: number) => {
      targetPointerX = THREE.MathUtils.clamp(nx, -1, 1);
      targetPointerY = THREE.MathUtils.clamp(ny, -1, 1);
    },
    setLeanIn: (amount: number) => {
      targetLean = THREE.MathUtils.clamp(amount, 0, 1);
    },
    update,
  };
}
