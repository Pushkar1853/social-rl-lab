import { gsap } from 'gsap';
import type * as THREE from 'three';

/**
 * GSAP event-driven animation timings matching the blueprint:
 * Card deal: 180-240ms
 * Card flip: 220ms
 */
export function animateCardDeal(
  mesh: THREE.Mesh,
  from: THREE.Vector3,
  to: THREE.Vector3,
  delaySec: number,
  reducedMotion: boolean
): void {
  gsap.killTweensOf(mesh.position);
  if (reducedMotion) {
    mesh.position.copy(to);
    return;
  }
  mesh.position.copy(from);
  gsap.to(mesh.position, {
    x: to.x,
    y: to.y,
    z: to.z,
    duration: 0.22,
    delay: delaySec,
    ease: 'power2.out',
  });
}

export function animateCardFlip(
  mesh: THREE.Mesh,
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
    duration: 0.22,
    ease: 'power2.inOut',
  });
}
