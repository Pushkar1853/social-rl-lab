import * as THREE from 'three';
import type { EnforcementPulse } from '../simulation/types';

export interface EnforcementEffects {
  trigger: (pulse: EnforcementPulse, targetPos: THREE.Vector3 | null) => void;
  update: (delta: number) => void;
  dispose: () => void;
}

export function createEnforcementEffects(
  scene: THREE.Scene
): EnforcementEffects {
  const group = new THREE.Group();
  group.name = 'enforcement-effects';

  const spot = new THREE.SpotLight(0xffb84d, 0, 22, Math.PI / 9, 0.55, 2);
  spot.position.set(0, 8.2, -1.5);
  const target = new THREE.Object3D();
  target.position.set(0, 1.0, -3.2);
  group.add(target);
  spot.target = target;
  group.add(spot);

  // Subtle floor ring highlight around the targeted seat during verdicts
  const ringGeo = new THREE.RingGeometry(0.32, 0.42, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffb84d,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.03, -3.2);
  group.add(ring);

  scene.add(group);

  let remaining = 0;
  let duration = 2.4;

  const trigger = (pulse: EnforcementPulse, targetPos: THREE.Vector3 | null) => {
    const color =
      pulse.passed && pulse.type === 'sanction_agent'
        ? 0xff4d5a
        : pulse.passed
        ? 0x5be3ff
        : 0xffb84d;

    spot.color.setHex(color);
    ringMat.color.setHex(color);

    const pos = targetPos ?? new THREE.Vector3(0, 0.9, -3.2);
    target.position.set(pos.x, pos.y + 0.9, pos.z);
    ring.position.set(pos.x, pos.y + 0.025, pos.z);

    duration = 2.6;
    remaining = duration;
  };

  const update = (delta: number) => {
    if (remaining <= 0) {
      spot.intensity = 0;
      ringMat.opacity = 0;
      return;
    }
    remaining = Math.max(0, remaining - delta);
    const t = remaining / duration;
    const envelope = Math.sin(t * Math.PI);
    spot.intensity = envelope * 220;
    ringMat.opacity = envelope * 0.55;
    const s = 1 + (1 - t) * 0.35;
    ring.scale.set(s, s, 1);
  };

  const dispose = () => {
    ringGeo.dispose();
    ringMat.dispose();
    scene.remove(group);
  };

  return { trigger, update, dispose };
}
