import { gsap } from 'gsap';
import type * as THREE from 'three';

/**
 * Spring-arc card deal with subtle parabolic lift (220ms).
 */
export function animateCardDeal(
  mesh: THREE.Object3D,
  from: THREE.Vector3,
  to: THREE.Vector3,
  delaySec: number,
  reducedMotion: boolean
): void {
  const prev = mesh.userData.dealTween as gsap.core.Tween | undefined;
  prev?.kill();
  gsap.killTweensOf(mesh.position);
  if (reducedMotion) {
    mesh.position.copy(to);
    return;
  }
  mesh.position.copy(from);
  const arcPeak = Math.max(from.y, to.y) + 0.14;
  const proxy = { t: 0 };
  mesh.userData.dealTween = gsap.to(proxy, {
    t: 1,
    duration: 0.28,
    delay: delaySec,
    ease: 'power2.out',
    onUpdate: () => {
      const k = proxy.t;
      mesh.position.x = from.x + (to.x - from.x) * k;
      mesh.position.z = from.z + (to.z - from.z) * k;
      const baseY = from.y + (to.y - from.y) * k;
      mesh.position.y = baseY + Math.sin(k * Math.PI) * (arcPeak - baseY);
    },
    onComplete: () => {
      mesh.position.copy(to);
    },
  });
}

export function animateCardFlip(
  mesh: THREE.Object3D,
  faceUp: boolean,
  reducedMotion: boolean
): void {
  gsap.killTweensOf(mesh.rotation);
  const targetZ = faceUp ? 0 : Math.PI;
  if (reducedMotion) {
    mesh.rotation.z = targetZ;
    return;
  }
  gsap.to(mesh.rotation, {
    z: targetZ,
    duration: 0.24,
    ease: 'power2.inOut',
  });
}
