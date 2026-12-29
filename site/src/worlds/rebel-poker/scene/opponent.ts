import * as THREE from 'three';
import { TABLE_SURFACE_Y } from './table';
import type { TextureLibrary } from './textures';

export interface OpponentController {
  readonly group: THREE.Group;
  readonly setThinking: (thinking: boolean) => void;
  readonly setShowdown: (showdown: boolean) => void;
  readonly setHoldingCards: (holding: boolean) => void;
  readonly update: (elapsedSec: number) => void;
}

/**
 * Creates a sculpted curled wide-brim Western Stetson hat brim using displaced rings.
 */
function createCurledBrimGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.37, 0.385, 0.016, 36, 3);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const normR = Math.max(0, (r - 0.15) / 0.24);
    // Classic cowboy hat side curl up (+Y at |x|), slight dip down at front/back (z)
    const sideCurl = Math.pow(Math.abs(x) / Math.max(0.01, r), 1.8) * normR * normR * 0.055;
    const frontDip = -Math.pow(Math.abs(z) / Math.max(0.01, r), 1.6) * normR * 0.028;
    pos.setY(i, y + sideCurl + frontDip);
    pos.setZ(i, z * 1.12);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Atmospheric seated Western card player at (0, 0, -1.43).
 * Never linked to private hand strength or bluffing decisions.
 */
export function createFrontierOpponent(
  reducedMotion: boolean,
  textures: TextureLibrary
): OpponentController {
  const group = new THREE.Group();
  group.position.set(0, 0, -1.43);

  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x5c3f2b,
    map: textures.get('leather', 'diff', 2, 2),
    normalMap: textures.get('leather', 'nor_gl', 2, 2),
    roughnessMap: textures.get('leather', 'rough', 2, 2),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.9,
    metalness: 0.02,
  });

  const coatSleeveMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f27,
    map: textures.get('leather', 'diff', 2, 2),
    roughnessMap: textures.get('leather', 'rough', 2, 2),
    roughness: 0.94,
    metalness: 0.01,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x9b8c78,
    roughness: 0.94,
    metalness: 0.0,
  });

  const kerchiefMat = new THREE.MeshStandardMaterial({
    color: 0x591e1a,
    roughness: 0.9,
    metalness: 0.01,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x9e7152,
    roughness: 0.78,
    metalness: 0.01,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2c1e15,
    roughness: 0.92,
    metalness: 0.02,
  });

  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x2c1d13,
    map: textures.get('leather', 'diff', 3, 2),
    roughnessMap: textures.get('leather', 'rough', 3, 2),
    roughness: 0.84,
    metalness: 0.03,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb68d4c,
    roughness: 0.36,
    metalness: 0.82,
  });

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe8e0d2,
    roughness: 0.45,
  });

  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.25,
  });

  // Upper torso assembly (moves with breathing and showdown lean-in)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.96, 0);
  group.add(torsoGroup);

  // Broad leather-vest torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.29, 0.54, 14),
    vestMat
  );
  torso.scale.set(1.12, 1, 0.82);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Shoulder yoke
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    vestMat
  );
  shoulders.scale.set(1.18, 0.42, 0.74);
  shoulders.position.set(0, 0.23, 0);
  shoulders.castShadow = true;
  torsoGroup.add(shoulders);

  // Subtle recessed collared shirt V-front & frontier burgundy neckerchief
  const shirtFront = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.02, 0.17, 10),
    shirtMat
  );
  shirtFront.scale.set(1.1, 1, 0.35);
  shirtFront.position.set(0, 0.18, 0.185);
  torsoGroup.add(shirtFront);

  const kerchief = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.024, 8, 18),
    kerchiefMat
  );
  kerchief.rotation.x = Math.PI * 0.46;
  kerchief.position.set(0, 0.255, 0.05);
  torsoGroup.add(kerchief);

  const kerchiefKnot = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 8),
    kerchiefMat
  );
  kerchiefKnot.scale.set(1.15, 0.9, 0.7);
  kerchiefKnot.position.set(0, 0.22, 0.165);
  torsoGroup.add(kerchiefKnot);

  // Brass pocket watch chain & vest buttons
  const watchChain = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.0055, 6, 18, Math.PI),
    brassMat
  );
  watchChain.rotation.z = Math.PI;
  watchChain.position.set(0.065, -0.02, 0.23);
  torsoGroup.add(watchChain);

  const btnGeo = new THREE.SphereGeometry(0.009, 8, 8);
  for (let b = 0; b < 4; b++) {
    const btn = new THREE.Mesh(btnGeo, brassMat);
    btn.position.set(0, 0.08 - b * 0.065, 0.225);
    torsoGroup.add(btn);
  }

  // Arms & hands resting naturally near table edge (dark coat sleeves)
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.28, 0.16, 0.02);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.06, 0.34, 12),
      coatSleeveMat
    );
    upper.position.set(side * 0.03, -0.14, 0.07);
    upper.rotation.x = -0.44;
    upper.rotation.z = side * 0.18;
    upper.castShadow = true;
    armGroup.add(upper);

    // Subtle linen cuff peeking out of coat sleeve
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.011, 8, 14),
      shirtMat
    );
    cuff.position.set(side * 0.02, -0.25, 0.17);
    cuff.rotation.x = Math.PI * 0.42;
    armGroup.add(cuff);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.044, 0.34, 12),
      coatSleeveMat
    );
    forearm.position.set(-side * 0.01, -0.25, 0.31);
    forearm.rotation.x = Math.PI / 2 - 0.1;
    forearm.rotation.z = side * 0.28;
    forearm.castShadow = true;
    armGroup.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 10),
      skinMat
    );
    hand.scale.set(0.95, 0.56, 1.15);
    hand.position.set(-side * 0.075, TABLE_SURFACE_Y - 0.96 + 0.036, 0.47);
    hand.castShadow = true;
    armGroup.add(hand);

    return { armGroup, hand };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoGroup.add(leftArm.armGroup);
  torsoGroup.add(rightArm.armGroup);

  // Subtle back-facing fanned cards held in opponent's hands (purely decorative silhouette)
  const heldCardsGroup = new THREE.Group();
  heldCardsGroup.position.set(-0.02, TABLE_SURFACE_Y - 0.96 + 0.095, 0.5);
  const heldCardMat = new THREE.MeshStandardMaterial({
    color: 0x203d63,
    roughness: 0.78,
    metalness: 0,
  });
  const heldCardGeo = new THREE.BoxGeometry(0.11, 0.15, 0.004);
  for (const [hx, hz, rz] of [
    [-0.032, 0, 0.14],
    [0.032, -0.005, -0.14],
  ]) {
    const hc = new THREE.Mesh(heldCardGeo, heldCardMat);
    hc.position.set(hx, 0, hz);
    hc.rotation.set(-0.22, 0, rz);
    hc.castShadow = true;
    heldCardsGroup.add(hc);
  }
  torsoGroup.add(heldCardsGroup);

  // Head & sculpted Western facial silhouette
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.43, 0.04);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 0.13, 12),
    skinMat
  );
  neck.position.y = -0.1;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 16), skinMat);
  head.scale.set(0.86, 1.07, 0.93);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Sculpted angular jaw & chin
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.135), skinMat);
  jaw.position.set(0, -0.095, 0.045);
  headGroup.add(jaw);

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), skinMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.012, 0.162);
  headGroup.add(nose);

  // Shaded brow ridge
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.026, 0.05), hairMat);
  brow.position.set(0, 0.044, 0.142);
  headGroup.add(brow);

  // Expressive frontier handlebar mustache + short stubble chin
  const stacheLeft = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.016, 0.055, 6, 8),
    hairMat
  );
  stacheLeft.position.set(-0.036, -0.056, 0.145);
  stacheLeft.rotation.z = 1.18;
  stacheLeft.rotation.y = 0.25;
  headGroup.add(stacheLeft);

  const stacheRight = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.016, 0.055, 6, 8),
    hairMat
  );
  stacheRight.position.set(0.036, -0.056, 0.145);
  stacheRight.rotation.z = -1.18;
  stacheRight.rotation.y = -0.25;
  headGroup.add(stacheRight);

  // Eyes under hat shadow
  const eyes: THREE.Group[] = [];
  for (const sx of [-0.05, 0.05]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx, 0.014, 0.142);
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 8),
      eyeWhiteMat
    );
    sclera.scale.set(1.15, 0.7, 0.6);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.0095, 8, 8),
      irisMat
    );
    pupil.position.set(0, 0, 0.01);
    eyeGroup.add(pupil);

    headGroup.add(eyeGroup);
    eyes.push(eyeGroup);
  }

  // Sculpted wide-brim Stetson hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.115, -0.01);
  hatGroup.rotation.x = 0.09;
  headGroup.add(hatGroup);

  const brim = new THREE.Mesh(createCurledBrimGeometry(), hatMat);
  brim.castShadow = true;
  brim.receiveShadow = true;
  hatGroup.add(brim);

  // Pinched Stetson crown
  const crownGeo = new THREE.CylinderGeometry(0.135, 0.175, 0.18, 22, 2);
  const cPos = crownGeo.getAttribute('position');
  for (let i = 0; i < cPos.count; i++) {
    const y = cPos.getY(i);
    if (y > 0.03) {
      const x = cPos.getX(i);
      // Pinch center crease slightly down
      const pinch = Math.exp(-(x * x) / 0.005) * 0.032;
      cPos.setY(i, y - pinch);
    }
  }
  crownGeo.computeVertexNormals();
  const crown = new THREE.Mesh(crownGeo, hatMat);
  crown.position.y = 0.095;
  crown.castShadow = true;
  hatGroup.add(crown);

  // Leather hat band + brass buckle
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.172, 0.177, 0.034, 22),
    vestMat
  );
  band.position.y = 0.028;
  hatGroup.add(band);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.038, 0.012), brassMat);
  buckle.position.set(-0.155, 0.028, 0.082);
  buckle.rotation.y = -Math.PI / 3;
  hatGroup.add(buckle);

  let isThinking = false;
  let isShowdown = false;
  let leanProgress = 0;
  let thinkProgress = 0;

  const update = (elapsedSec: number) => {
    if (reducedMotion) {
      torsoGroup.position.z = isShowdown ? 0.06 : 0;
      torsoGroup.rotation.x = isShowdown ? 0.07 : 0;
      return;
    }

    // Smooth state transitions
    thinkProgress += ((isThinking ? 1 : 0) - thinkProgress) * 0.08;
    leanProgress += ((isShowdown ? 1 : 0) - leanProgress) * 0.06;

    // Restrained breathing & showdown lean-in
    torsoGroup.position.y = 0.96 + Math.sin(elapsedSec * 1.4) * 0.007;
    torsoGroup.position.z = leanProgress * 0.08;
    torsoGroup.rotation.x = leanProgress * 0.085;

    // Subtle composed head gaze + thinking head-tilt
    headGroup.rotation.y = Math.sin(elapsedSec * 0.4) * 0.065;
    headGroup.rotation.x = 0.11 + thinkProgress * 0.065 + Math.sin(elapsedSec * 0.68) * 0.018;
    headGroup.rotation.z = thinkProgress * 0.055;

    // Natural periodic blinking every ~4.6s
    const blinkCycle = elapsedSec % 4.6;
    const blinkScale = blinkCycle > 4.44 && blinkCycle < 4.56 ? 0.12 : 1.0;
    for (const eye of eyes) {
      eye.scale.y = blinkScale;
    }

    // Occasional restrained right-hand chip tap
    const tapCycle = elapsedSec % 6.4;
    const tapLift =
      tapCycle > 5.8 && tapCycle < 6.2
        ? Math.sin(((tapCycle - 5.8) / 0.4) * Math.PI) * 0.016
        : 0;
    rightArm.hand.position.y = TABLE_SURFACE_Y - 0.96 + 0.034 + tapLift;
  };

  return {
    group,
    setThinking: (thinking: boolean) => {
      isThinking = thinking;
    },
    setShowdown: (showdown: boolean) => {
      isShowdown = showdown;
    },
    setHoldingCards: (holding: boolean) => {
      heldCardsGroup.visible = holding;
    },
    update,
  };
}
