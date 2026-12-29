import * as THREE from 'three';
import { CHAMBER } from './chamberLayout';
import type { MaterialRegistry } from './materials';
import { applyMeterBoxUVs } from './proceduralTextures';

export interface ChamberArchitecture {
  readonly group: THREE.Group;
  updateClock: (now?: Date) => void;
  dispose: () => void;
}

/**
 * Creates a pointed Gothic lancet arch frame (ExtrudeGeometry) using THREE.Shape.
 */
function createLancetArchGeometry(
  outerWidth: number,
  outerHeight: number,
  frameWidth: number,
  depth: number
): THREE.ExtrudeGeometry {
  const hw = outerWidth / 2;
  const springY = outerHeight * 0.62;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, springY);
  shape.quadraticCurveTo(-hw, outerHeight * 0.9, 0, outerHeight);
  shape.quadraticCurveTo(hw, outerHeight * 0.9, hw, springY);
  shape.lineTo(hw, 0);
  shape.closePath();

  const ihw = Math.max(0.08, hw - frameWidth);
  const iSpringY = springY - frameWidth * 0.25;
  const iTop = outerHeight - frameWidth * 1.15;

  const hole = new THREE.Path();
  hole.moveTo(-ihw, frameWidth * 0.4);
  hole.lineTo(-ihw, iSpringY);
  hole.quadraticCurveTo(-ihw, iTop * 0.9, 0, iTop);
  hole.quadraticCurveTo(ihw, iTop * 0.9, ihw, iSpringY);
  hole.lineTo(ihw, frameWidth * 0.4);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 14,
  });
  return applyMeterBoxUVs(geo, 1.6, 1.6) as THREE.ExtrudeGeometry;
}

/**
 * Creates a pointed lancet pane (filled) for frosted clerestory glazing.
 */
function createLancetPaneGeometry(
  width: number,
  height: number
): THREE.ShapeGeometry {
  const hw = width / 2;
  const springY = height * 0.62;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, springY);
  shape.quadraticCurveTo(-hw, height * 0.9, 0, height);
  shape.quadraticCurveTo(hw, height * 0.9, hw, springY);
  shape.lineTo(hw, 0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 12);
}

/**
 * Creates a turned oak baluster profile via LatheGeometry for the Strangers' & Press Galleries.
 */
function createBalusterGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.036, 0.08),
    new THREE.Vector2(0.022, 0.13),
    new THREE.Vector2(0.034, 0.28),
    new THREE.Vector2(0.038, 0.42),
    new THREE.Vector2(0.024, 0.58),
    new THREE.Vector2(0.018, 0.72),
    new THREE.Vector2(0.030, 0.80),
    new THREE.Vector2(0.022, 0.86),
    new THREE.Vector2(0.034, 0.92),
    new THREE.Vector2(0.034, 0.98),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function getLondonTimeParts(date: Date): { hour: number; minute: number; second: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? date.getUTCHours());
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? date.getUTCMinutes());
    const second = Number(parts.find((p) => p.type === 'second')?.value ?? date.getUTCSeconds());
    return { hour, minute, second };
  } catch {
    return {
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
    };
  }
}

export function createChamberArchitecture(
  materials: MaterialRegistry
): ChamberArchitecture {
  const group = new THREE.Group();
  group.name = 'chamber-architecture';
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // =========================================================================
  // 1. FLOOR, CARPET, CRIMSON SWORD LINES & STEPPED TIER PLATFORMS
  // =========================================================================
  const floorGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.width, 0.12, CHAMBER.length), 1.8, 1.8)
  );
  const floor = new THREE.Mesh(floorGeo, materials.carpet);
  floor.position.set(0, -0.06, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Twin crimson floor sword lines (x = ±1.8, width = 0.055m)
  const swordLineGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.swordLineWidth, 0.006, 15.6), 1.2, 1.2)
  );
  for (const side of [-1, 1]) {
    const line = new THREE.Mesh(swordLineGeo, materials.crimsonLine);
    line.position.set(side * CHAMBER.swordLineX, 0.003, -0.2);
    line.receiveShadow = true;
    group.add(line);
  }

  // Stepped tier risers and carpeted landings on left & right sides
  for (let tier = 1; tier < CHAMBER.tierCount; tier++) {
    const tierY = tier * CHAMBER.tierRiseY;
    const innerEdge = CHAMBER.frontSeatX - 0.56 + tier * CHAMBER.tierPitchX;
    const width = CHAMBER.halfWidth - innerEdge;
    const centerX = innerEdge + width / 2;

    const riserGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(width, CHAMBER.tierRiseY, 16.4), 1.6, 1.6)
    );
    const treadGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(width + 0.02, 0.018, 16.4), 1.8, 1.8)
    );
    const nosingGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(0.05, 0.032, 16.4), 1.4, 1.4)
    );

    for (const side of [-1, 1]) {
      const riser = new THREE.Mesh(riserGeo, materials.oakDark);
      riser.position.set(side * centerX, tierY - CHAMBER.tierRiseY / 2, -0.25);
      riser.receiveShadow = true;
      group.add(riser);

      const tread = new THREE.Mesh(treadGeo, materials.carpet);
      tread.position.set(side * centerX, tierY + 0.005, -0.25);
      tread.receiveShadow = true;
      group.add(tread);

      const nosing = new THREE.Mesh(nosingGeo, materials.oakTimber);
      nosing.position.set(side * innerEdge, tierY - 0.006, -0.25);
      nosing.receiveShadow = true;
      group.add(nosing);
    }
  }

  // =========================================================================
  // 2. GOTHIC REVIVAL CARVED OAK WALLS, PILASTERS, LANCET ARCHES & CLERESTORY
  // =========================================================================
  const sideWallGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.26, CHAMBER.height, CHAMBER.length), 2.8, 2.8)
  );
  const endWallGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.width + 0.5, CHAMBER.height, 0.28), 2.8, 2.8)
  );

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(sideWallGeo, materials.oakPanel);
    wall.position.set(side * (CHAMBER.halfWidth + 0.13), CHAMBER.height / 2, 0);
    wall.receiveShadow = true;
    group.add(wall);
  }
  for (const end of [-1, 1]) {
    const wall = new THREE.Mesh(endWallGeo, materials.oakPanel);
    wall.position.set(0, CHAMBER.height / 2, end * (CHAMBER.halfLength + 0.14));
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Modular Gothic wall bays along East & West walls (8 bays of 2.8m)
  const bayCount = 8;
  const bayWidth = 2.8;
  const bayStartZ = -((bayCount - 1) * bayWidth) / 2;

  const pilasterGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.26, CHAMBER.height - 0.6, 0.24), 1.4, 1.4)
  );
  const pilasterBaseGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.36, 0.42, 0.34), 1.2, 1.2)
  );
  const pilasterCapGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.36, 0.22, 0.34), 1.2, 1.2)
  );
  const lowerArchGeo = track(createLancetArchGeometry(2.1, 3.65, 0.18, 0.14));
  const clerestoryArchGeo = track(createLancetArchGeometry(1.85, 3.55, 0.16, 0.18));
  const clerestoryPaneGeo = track(createLancetPaneGeometry(1.56, 3.28));
  const trefoilGeo = track(new THREE.TorusGeometry(0.18, 0.028, 8, 18));
  const mullionGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.06, 2.95, 0.08), 1.2, 1.2)
  );
  const transomGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(1.56, 0.06, 0.08), 1.2, 1.2)
  );
  const corbelGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(1.28, 0.36, 0.24), 1.2, 1.2)
  );

  for (const side of [-1, 1]) {
    const wallX = side * CHAMBER.halfWidth;
    const inward = -side;

    // Pilasters between bays
    for (let i = 0; i <= bayCount; i++) {
      const z = bayStartZ - bayWidth / 2 + i * bayWidth;

      const pil = new THREE.Mesh(pilasterGeo, materials.oakTimber);
      pil.position.set(wallX + inward * 0.12, CHAMBER.height / 2, z);
      pil.castShadow = true;
      pil.receiveShadow = true;
      group.add(pil);

      const base = new THREE.Mesh(pilasterBaseGeo, materials.oakDark);
      base.position.set(wallX + inward * 0.16, 0.21, z);
      group.add(base);

      const cap = new THREE.Mesh(pilasterCapGeo, materials.oakTimber);
      cap.position.set(wallX + inward * 0.16, CHAMBER.galleryFloorY - 0.15, z);
      group.add(cap);

      // Gallery support corbel
      const corbel = new THREE.Mesh(corbelGeo, materials.oakDark);
      corbel.position.set(
        wallX + inward * (CHAMBER.galleryProjection * 0.5),
        CHAMBER.galleryFloorY - 0.22,
        z
      );
      corbel.castShadow = true;
      group.add(corbel);
    }

    // Lower Gothic lancet recesses & Upper clerestory stained/frosted lancet windows
    for (let b = 0; b < bayCount; b++) {
      const z = bayStartZ + b * bayWidth;

      // Lower carved oak lancet arch
      const lArch = new THREE.Mesh(lowerArchGeo, materials.oakTimber);
      lArch.position.set(wallX + inward * 0.02, 0.95, z);
      lArch.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      lArch.receiveShadow = true;
      group.add(lArch);

      // Trefoil medallion inside lower arch head
      const trefoil = new THREE.Mesh(trefoilGeo, materials.oakTimber);
      trefoil.position.set(wallX + inward * 0.11, 3.85, z);
      trefoil.rotation.y = Math.PI / 2;
      group.add(trefoil);

      // Upper clerestory lancet window (above gallery, y = 6.7..10.25)
      const cPane = new THREE.Mesh(clerestoryPaneGeo, materials.clerestoryGlass);
      cPane.position.set(wallX + inward * 0.04, 6.85, z);
      cPane.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      group.add(cPane);

      const cArch = new THREE.Mesh(clerestoryArchGeo, materials.oakDark);
      cArch.position.set(wallX + inward * 0.05, 6.72, z);
      cArch.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      group.add(cArch);

      const mullion = new THREE.Mesh(mullionGeo, materials.oakDark);
      mullion.position.set(wallX + inward * 0.11, 8.28, z);
      mullion.rotation.y = Math.PI / 2;
      group.add(mullion);
    }

    // Layered horizontal cornices separating lower wall and gallery
    const corniceGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(0.32, 0.24, CHAMBER.length), 1.6, 1.6)
    );
    const cornice = new THREE.Mesh(corniceGeo, materials.oakTimber);
    cornice.position.set(wallX + inward * 0.16, CHAMBER.galleryFloorY - 0.05, 0);
    group.add(cornice);

    const topCornice = new THREE.Mesh(corniceGeo, materials.oakTimber);
    topCornice.position.set(wallX + inward * 0.16, CHAMBER.height - 0.42, 0);
    group.add(topCornice);
  }

  // North & South end-wall Gothic lancet arcades (behind Speaker & above entrance)
  const endBayCount = 4;
  const endBayPitch = 3.1;
  const endStartX = -((endBayCount - 1) * endBayPitch) / 2;
  for (const end of [-1, 1]) {
    const wallZ = end * CHAMBER.halfLength;
    const inward = -end;
    for (let i = 0; i < endBayCount; i++) {
      const x = endStartX + i * endBayPitch;
      const arch = new THREE.Mesh(lowerArchGeo, materials.oakTimber);
      arch.position.set(x, 0.95, wallZ + inward * 0.02);
      arch.rotation.y = end === -1 ? 0 : Math.PI;
      group.add(arch);

      const cPane = new THREE.Mesh(clerestoryPaneGeo, materials.clerestoryGlass);
      cPane.position.set(x, 6.85, wallZ + inward * 0.04);
      cPane.rotation.y = end === -1 ? 0 : Math.PI;
      group.add(cPane);

      const cArch = new THREE.Mesh(clerestoryArchGeo, materials.oakDark);
      cArch.position.set(x, 6.72, wallZ + inward * 0.05);
      cArch.rotation.y = end === -1 ? 0 : Math.PI;
      group.add(cArch);

      // Vertical mullion + horizontal transom on end-wall clerestory windows
      const endMullion = new THREE.Mesh(mullionGeo, materials.oakDark);
      endMullion.position.set(x, 8.28, wallZ + inward * 0.11);
      group.add(endMullion);

      const endTransom = new THREE.Mesh(transomGeo, materials.oakDark);
      endTransom.position.set(x, 7.65, wallZ + inward * 0.11);
      group.add(endTransom);
    }
  }

  // =========================================================================
  // 3. OVERHANGING STRANGERS' & PRESS GALLERIES + TURNED OAK BALUSTERS
  // =========================================================================
  const galY = CHAMBER.galleryFloorY;
  const proj = CHAMBER.galleryProjection;
  const railY = CHAMBER.galleryHandrailY;
  const innerX = CHAMBER.halfWidth - proj;
  const innerZ = CHAMBER.halfLength - proj;

  // Side gallery decks & fascia
  const sideDeckGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(proj, 0.28, CHAMBER.length), 1.6, 1.6)
  );
  const sideFasciaGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.14, 0.42, CHAMBER.length - proj * 2 + 0.14), 1.6, 1.6)
  );
  const sideBrassRailGeo = track(
    new THREE.CylinderGeometry(0.028, 0.028, CHAMBER.length - proj * 2, 12)
  );

  for (const side of [-1, 1]) {
    const deck = new THREE.Mesh(sideDeckGeo, materials.oakDark);
    deck.position.set(side * (CHAMBER.halfWidth - proj / 2), galY, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    const fascia = new THREE.Mesh(sideFasciaGeo, materials.oakTimber);
    fascia.position.set(side * innerX, galY + 0.08, 0);
    group.add(fascia);

    const brassRail = new THREE.Mesh(sideBrassRailGeo, materials.brassPolished);
    brassRail.rotation.x = Math.PI / 2;
    brassRail.position.set(side * innerX, railY, 0);
    group.add(brassRail);
  }

  // End gallery decks & fascia (North Press Gallery & South Strangers' Gallery)
  const endDeckGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.width, 0.28, proj), 1.6, 1.6)
  );
  const endFasciaGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.width - proj * 2 + 0.14, 0.42, 0.14), 1.6, 1.6)
  );
  const endBrassRailGeo = track(
    new THREE.CylinderGeometry(0.028, 0.028, CHAMBER.width - proj * 2, 12)
  );

  for (const end of [-1, 1]) {
    const deck = new THREE.Mesh(endDeckGeo, materials.oakDark);
    deck.position.set(0, galY, end * (CHAMBER.halfLength - proj / 2));
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    const fascia = new THREE.Mesh(endFasciaGeo, materials.oakTimber);
    fascia.position.set(0, galY + 0.08, end * innerZ);
    group.add(fascia);

    const brassRail = new THREE.Mesh(endBrassRailGeo, materials.brassPolished);
    brassRail.rotation.z = Math.PI / 2;
    brassRail.position.set(0, railY, end * innerZ);
    group.add(brassRail);
  }

  // Instanced turned oak balusters around all 4 gallery fronts (~0.18m spacing)
  const balusterGeo = track(createBalusterGeometry());
  const balusterPositions: THREE.Vector3[] = [];
  const spacing = 0.19;

  for (const side of [-1, 1]) {
    for (let z = -innerZ + 0.2; z <= innerZ - 0.2; z += spacing) {
      balusterPositions.push(new THREE.Vector3(side * innerX, galY + 0.16, z));
    }
  }
  for (const end of [-1, 1]) {
    for (let x = -innerX + 0.2; x <= innerX - 0.2; x += spacing) {
      // Leave clean opening directly behind the House of Commons clock on North gallery
      if (end === -1 && Math.abs(x) < 0.72) continue;
      balusterPositions.push(new THREE.Vector3(x, galY + 0.16, end * innerZ));
    }
  }

  const balusters = new THREE.InstancedMesh(
    balusterGeo,
    materials.oakTimber,
    balusterPositions.length
  );
  const dummy = new THREE.Object3D();
  balusterPositions.forEach((pos, idx) => {
    dummy.position.copy(pos);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balusters.setMatrixAt(idx, dummy.matrix);
  });
  balusters.instanceMatrix.needsUpdate = true;
  group.add(balusters);

  // =========================================================================
  // 4. COFFERED OAK TIMBER CEILING & CARVED BRASS BOSSES
  // =========================================================================
  const ceilingSlabGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.width + 0.4, 0.24, CHAMBER.length + 0.4), 2.0, 2.0)
  );
  const ceilingSlab = new THREE.Mesh(ceilingSlabGeo, materials.oakDark);
  ceilingSlab.position.set(0, CHAMBER.height + 0.08, 0);
  group.add(ceilingSlab);

  const transBeamGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.width, 0.46, 0.34), 1.6, 1.6)
  );
  const longBeamGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.28, 0.36, CHAMBER.length), 1.6, 1.6)
  );
  const bossGeo = track(new THREE.OctahedronGeometry(0.14, 1));

  for (let i = 0; i <= bayCount; i++) {
    const z = bayStartZ - bayWidth / 2 + i * bayWidth;
    const beam = new THREE.Mesh(transBeamGeo, materials.oakTimber);
    beam.position.set(0, CHAMBER.height - 0.18, z);
    group.add(beam);

    for (const bx of [-3.4, 0, 3.4]) {
      const boss = new THREE.Mesh(bossGeo, materials.brassAged);
      boss.position.set(bx, CHAMBER.height - 0.42, z);
      boss.scale.set(1, 0.55, 1);
      group.add(boss);
    }
  }
  for (const lx of [-3.4, 0, 3.4]) {
    const purlin = new THREE.Mesh(longBeamGeo, materials.oakTimber);
    purlin.position.set(lx, CHAMBER.height - 0.14, 0);
    group.add(purlin);
  }

  // =========================================================================
  // 5. WORKING HOUSE OF COMMONS CLOCK (Europe/London) AT (0, 5.7, -10.55)
  // =========================================================================
  const clockGroup = new THREE.Group();
  clockGroup.name = 'house-of-commons-clock';
  clockGroup.position.copy(CHAMBER.clockCenter);

  // Carved oak backing housing
  const clockBackGeo = track(new THREE.CylinderGeometry(0.62, 0.65, 0.16, 36));
  const clockBack = new THREE.Mesh(clockBackGeo, materials.oakDark);
  clockBack.rotation.x = Math.PI / 2;
  clockBack.position.z = -0.05;
  clockGroup.add(clockBack);

  // Outer & inner layered brass torus bezel (outer diameter ~1.05m -> r = 0.525m)
  const outerBezelGeo = track(new THREE.TorusGeometry(0.525, 0.052, 16, 48));
  const outerBezel = new THREE.Mesh(outerBezelGeo, materials.brassPolished);
  outerBezel.position.z = 0.04;
  clockGroup.add(outerBezel);

  const innerBezelGeo = track(new THREE.TorusGeometry(0.468, 0.024, 12, 48));
  const innerBezel = new THREE.Mesh(innerBezelGeo, materials.brassAged);
  innerBezel.position.z = 0.052;
  clockGroup.add(innerBezel);

  // Warm ivory 1024² dial face
  const dialGeo = track(new THREE.CircleGeometry(0.47, 48));
  const dial = new THREE.Mesh(dialGeo, materials.clockDial);
  dial.position.z = 0.036;
  clockGroup.add(dial);

  // Separate 3D hour & minute hands pivoted at center
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.z = 0.054;
  const hourHandGeo = track(new THREE.BoxGeometry(0.032, 0.27, 0.01));
  const hourHandMesh = new THREE.Mesh(hourHandGeo, materials.clockHand);
  hourHandMesh.position.y = 0.11;
  hourHandPivot.add(hourHandMesh);
  clockGroup.add(hourHandPivot);

  const minuteHandPivot = new THREE.Group();
  minuteHandPivot.position.z = 0.064;
  const minuteHandGeo = track(new THREE.BoxGeometry(0.022, 0.37, 0.01));
  const minuteHandMesh = new THREE.Mesh(minuteHandGeo, materials.clockHand);
  minuteHandMesh.position.y = 0.16;
  minuteHandPivot.add(minuteHandMesh);
  clockGroup.add(minuteHandPivot);

  // Brass central cap
  const pinGeo = track(new THREE.SphereGeometry(0.032, 14, 12));
  const pin = new THREE.Mesh(pinGeo, materials.brassPolished);
  pin.position.z = 0.072;
  clockGroup.add(pin);

  group.add(clockGroup);

  let lastSecond = -1;
  const updateClock = (now = new Date()) => {
    const { hour, minute, second } = getLondonTimeParts(now);
    if (second === lastSecond) return;
    lastSecond = second;

    hourHandPivot.rotation.z =
      (-Math.PI * 2 * ((hour % 12) + minute / 60)) / 12;
    minuteHandPivot.rotation.z =
      (-Math.PI * 2 * (minute + second / 60)) / 60;
  };

  updateClock();

  return {
    group,
    updateClock,
    dispose() {
      for (const g of geometries) g.dispose();
    },
  };
}
