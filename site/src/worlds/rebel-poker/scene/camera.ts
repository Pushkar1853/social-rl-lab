import * as THREE from 'three';

export const DESKTOP_CAMERA_POS = new THREE.Vector3(0, 2.25, 3.35);
export const DESKTOP_LOOK_TARGET = new THREE.Vector3(0, 0.68, -0.15);

export const MOBILE_CAMERA_POS = new THREE.Vector3(0, 2.65, 3.75);
export const MOBILE_LOOK_TARGET = new THREE.Vector3(0, 0.64, -0.05);

export function createPokerCamera(width: number, height: number): THREE.PerspectiveCamera {
  const aspect = Math.max(0.4, width / Math.max(1, height));
  const camera = new THREE.PerspectiveCamera(39, aspect, 0.1, 40);
  updatePokerCamera(camera, width, height, false);
  return camera;
}

export function updatePokerCamera(
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  drawerOpen: boolean
): void {
  const aspect = Math.max(0.4, width / Math.max(1, height));
  const isMobile = width < 768;

  camera.aspect = aspect;
  camera.fov = isMobile ? 46 : 39;

  if (isMobile) {
    camera.position.copy(MOBILE_CAMERA_POS);
    camera.lookAt(MOBILE_LOOK_TARGET);
  } else {
    // Slightly shift look target left when strategy drawer is open on desktop so cards stay centered in view
    const shiftX = drawerOpen ? 0.22 : 0;
    camera.position.set(
      DESKTOP_CAMERA_POS.x + shiftX * 0.6,
      DESKTOP_CAMERA_POS.y,
      DESKTOP_CAMERA_POS.z
    );
    camera.lookAt(
      DESKTOP_LOOK_TARGET.x + shiftX,
      DESKTOP_LOOK_TARGET.y,
      DESKTOP_LOOK_TARGET.z
    );
  }

  camera.updateProjectionMatrix();
}
