import * as THREE from 'three';
import { TABLE_SURFACE_Y } from './table';

export interface OpponentController {
  readonly group: THREE.Group;
  readonly setThinking: (thinking: boolean) => void;
  readonly update: (elapsedSec: number) => void;
}

/**
 * Composed stylized low-poly frontier card player at (0, 0, -1.43).
 * - Weathered dark waistcoat, rolled sleeves, broad-brim hat.
 * - Sculpted facial planes and expressive eyes under partial shadow.
 * - Relaxed seated posture with visible hands near the cards.
 * - Restrained breathing, blinking, and occasional chip handling.
 * Never linked to private hand strength or bluffing decisions.
 */
export function createFrontierOpponent(reducedMotion: boolean): OpponentController {
  const group = new THREE.Group();
  group.position.set(0, 0, -1.43);

  const waistcoatMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.82,
    metalness: 0.06,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xd8cfc0,
    roughness: 0.86,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc99a74,
    roughness: 0.68,
    metalness: 0.02,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x2b1d14,
    roughness: 0.78,
    metalness: 0.05,
  });
  const hatBandMat = new THREE.MeshStandardMaterial({
    color: 0x8f6b36,
    roughness: 0.45,
    metalness: 0.55,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xeae5dc,
    roughness: 0.4,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.2,
  });

  // Upper torso assembly (moves gently with breathing)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.96, 0);
  group.add(torsoGroup);

  // Waistcoat torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.52, 8),
    waistcoatMat
  );
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Shirt collar V-inset + subtle brass watch-chain detail
  const collar = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.22, 6),
    shirtMat
  );
  collar.rotation.x = Math.PI;
  collar.position.set(0, 0.16, 0.17);
  torsoGroup.add(collar);

  const watchChain = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.006, 6, 16, Math.PI),
    hatBandMat
  );
  watchChain.rotation.z = Math.PI;
  watchChain.position.set(0.06, -0.02, 0.25);
  torsoGroup.add(watchChain);

  // Shoulders & rolled-sleeve arms reaching forward to table
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.29, 0.16, 0.02);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.066, 0.056, 0.3, 8),
      shirtMat
    );
    upper.position.set(side * 0.03, -0.13, 0.06);
    upper.rotation.x = -0.35;
    upper.rotation.z = side * 0.14;
    upper.castShadow = true;
    armGroup.add(upper);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.042, 0.32, 8),
      skinMat
    );
    forearm.position.set(side * 0.01, -0.25, 0.28);
    forearm.rotation.x = Math.PI / 2 - 0.12;
    forearm.rotation.z = side * 0.2;
    forearm.castShadow = true;
    armGroup.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.BoxGeometry(0.082, 0.032, 0.095),
      skinMat
    );
    hand.position.set(-side * 0.04, TABLE_SURFACE_Y - 0.96 + 0.032, 0.45);
    hand.castShadow = true;
    armGroup.add(hand);

    return { armGroup, hand };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoGroup.add(leftArm.armGroup);
  torsoGroup.add(rightArm.armGroup);

  // Head & sculpted facial planes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.42, 0.04);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8),
    skinMat
  );
  neck.position.y = -0.1;
  headGroup.add(neck);

  // Faceted head
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.165, 1), skinMat);
  head.scale.set(0.88, 1.06, 0.94);
  head.castShadow = true;
  headGroup.add(head);

  // Jaw / chin plane
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.13), skinMat);
  jaw.position.set(0, -0.095, 0.045);
  headGroup.add(jaw);

  // Nose ridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 4), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.015, 0.16);
  headGroup.add(nose);

  // Brow ridge casting subtle shadow over eyes
  const brow = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.026, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 })
  );
  brow.position.set(0, 0.042, 0.142);
  headGroup.add(brow);

  // Eyes (with blink scaling)
  const eyes: THREE.Group[] = [];
  for (const sx of [-0.052, 0.052]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx, 0.012, 0.142);
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 10, 8),
      eyeWhiteMat
    );
    sclera.scale.set(1.15, 0.72, 0.6);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.01, 8, 8),
      irisMat
    );
    pupil.position.set(0, 0, 0.01);
    eyeGroup.add(pupil);

    headGroup.add(eyeGroup);
    eyes.push(eyeGroup);
  }

  // Broad-brim frontier hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.115, -0.01);
  hatGroup.rotation.x = 0.08;
  headGroup.add(hatGroup);

  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.37, 0.02, 24),
    hatMat
  );
  brim.scale.set(1.0, 1.0, 1.12);
  brim.castShadow = true;
  hatGroup.add(brim);

  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.175, 0.17, 16),
    hatMat
  );
  crown.position.y = 0.09;
  crown.castShadow = true;
  hatGroup.add(crown);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.173, 0.178, 0.032, 16),
    hatBandMat
  );
  band.position.y = 0.025;
  hatGroup.add(band);

  let isThinking = false;

  const update = (elapsedSec: number) => {
    if (reducedMotion) return;

    // Restrained breathing
    torsoGroup.position.y = 0.96 + Math.sin(elapsedSec * 1.45) * 0.008;

    // Subtle composed head gaze (neutral, never linked to hand strength)
    const thinkTilt = isThinking ? 0.05 : 0;
    headGroup.rotation.y = Math.sin(elapsedSec * 0.42) * 0.07;
    headGroup.rotation.x = 0.12 + thinkTilt + Math.sin(elapsedSec * 0.7) * 0.02;

    // Natural periodic blinking every ~4.5 seconds
    const blinkCycle = elapsedSec % 4.6;
    const blinkScale =
      blinkCycle > 4.44 && blinkCycle < 4.56 ? 0.12 : 1.0;
    for (const eye of eyes) {
      eye.scale.y = blinkScale;
    }

    // Occasional restrained right-hand chip tap
    const tapCycle = elapsedSec % 6.2;
    const tapLift =
      tapCycle > 5.6 && tapCycle < 6.0
        ? Math.sin(((tapCycle - 5.6) / 0.4) * Math.PI) * 0.018
        : 0;
    rightArm.hand.position.y = TABLE_SURFACE_Y - 0.96 + 0.032 + tapLift;
  };

  return {
    group,
    setThinking: (thinking: boolean) => {
      isThinking = thinking;
    },
    update,
  };
}
