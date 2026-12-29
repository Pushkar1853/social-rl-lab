import * as THREE from 'three';
import { CHAMBER } from './chamberLayout';
import type { ChamberDisplaySurface } from './displayCanvas';
import type { MaterialRegistry } from './materials';
import { BLOOM_LAYER } from './postProcessing';
import { applyMeterBoxUVs } from './proceduralTextures';

export interface CeremonialFurniture {
  readonly group: THREE.Group;
  dispose: () => void;
}

function createTurnedTableLegGeometry(height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.048, 0.11),
    new THREE.Vector2(0.056, 0.22),
    new THREE.Vector2(0.072, height * 0.45),
    new THREE.Vector2(0.052, height * 0.68),
    new THREE.Vector2(0.044, height * 0.78),
    new THREE.Vector2(0.064, height * 0.88),
    new THREE.Vector2(0.064, height),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createCanopyPillarGeometry(height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.065, 0.0),
    new THREE.Vector2(0.065, 0.18),
    new THREE.Vector2(0.045, 0.26),
    new THREE.Vector2(0.050, height * 0.5),
    new THREE.Vector2(0.042, height - 0.22),
    new THREE.Vector2(0.062, height - 0.10),
    new THREE.Vector2(0.062, height),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function buildDispatchBox(
  materials: MaterialRegistry,
  track: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const box = new THREE.Group();
  const W = 0.48;
  const H = 0.23;
  const D = 0.34;

  // Main oak body
  const bodyGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(W, H * 0.74, D), 0.8, 0.8)
  );
  const body = new THREE.Mesh(bodyGeo, materials.oakPolished);
  body.position.y = (H * 0.74) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  box.add(body);

  // Gently pitched hinged lid
  const lidGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(W + 0.012, H * 0.26, D + 0.012), 0.8, 0.8)
  );
  const lid = new THREE.Mesh(lidGeo, materials.oakPolished);
  lid.position.y = H * 0.87;
  lid.rotation.x = 0.04;
  lid.castShadow = true;
  box.add(lid);

  // Brass perimeter bindings & corner guards
  const cornerGeo = track(new THREE.BoxGeometry(0.042, H + 0.008, 0.042));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const guard = new THREE.Mesh(cornerGeo, materials.brassAged);
      guard.position.set(sx * (W / 2 - 0.012), H / 2, sz * (D / 2 - 0.012));
      box.add(guard);
    }
  }

  // Top & bottom brass trim straps
  const strapXGeo = track(new THREE.BoxGeometry(W + 0.018, 0.018, 0.018));
  for (const sz of [-1, 1]) {
    const strap = new THREE.Mesh(strapXGeo, materials.brassPolished);
    strap.position.set(0, H * 0.74, sz * (D / 2 + 0.004));
    box.add(strap);
  }

  // Front recessed lock plate & clasp
  const lockGeo = track(new THREE.BoxGeometry(0.075, 0.058, 0.012));
  const lock = new THREE.Mesh(lockGeo, materials.brassPolished);
  lock.position.set(0, H * 0.62, D / 2 + 0.005);
  box.add(lock);

  const claspGeo = track(new THREE.BoxGeometry(0.024, 0.068, 0.016));
  const clasp = new THREE.Mesh(claspGeo, materials.brassPolished);
  clasp.position.set(0, H * 0.72, D / 2 + 0.009);
  box.add(clasp);

  // Two rear brass hinges
  const hingeGeo = track(new THREE.CylinderGeometry(0.009, 0.009, 0.048, 8));
  for (const hx of [-0.14, 0.14]) {
    const hinge = new THREE.Mesh(hingeGeo, materials.brassAged);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(hx, H * 0.74, -D / 2 - 0.006);
    box.add(hinge);
  }

  return box;
}

/**
 * Builds the ceremonial Golden Mace (~1.45m long) horizontally along X
 * with LatheGeometry turned shaft, bulbous ribbed head, open TubeGeometry
 * crown arches, orb & cross finial, and cradle brackets.
 */
function buildGoldenMace(
  materials: MaterialRegistry,
  track: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const mace = new THREE.Group();
  mace.name = 'golden-mace';

  // Lathe profile along Y (0 .. 1.18m) then rotated to lie horizontally along X
  const shaftPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.02),
    new THREE.Vector2(0.052, 0.055),
    new THREE.Vector2(0.026, 0.10),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.044, 0.37), // decorative collar 1
    new THREE.Vector2(0.024, 0.40),
    new THREE.Vector2(0.025, 0.68),
    new THREE.Vector2(0.046, 0.71), // decorative collar 2
    new THREE.Vector2(0.026, 0.74),
    new THREE.Vector2(0.032, 0.94),
    new THREE.Vector2(0.058, 0.99), // neck flare
    new THREE.Vector2(0.095, 1.06), // bulbous ceremonial head
    new THREE.Vector2(0.105, 1.13),
    new THREE.Vector2(0.088, 1.20),
    new THREE.Vector2(0.064, 1.23),
  ];

  const shaftGeo = track(new THREE.LatheGeometry(shaftPts, 24));
  const shaft = new THREE.Mesh(shaftGeo, materials.brassPolished);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = -0.66;
  shaft.castShadow = true;
  shaft.layers.enable(BLOOM_LAYER);
  mace.add(shaft);

  // Ornamental raised ribs around the bulbous ceremonial head
  const ribGeo = track(new THREE.TorusGeometry(0.098, 0.01, 8, 24));
  for (const rx of [0.42, 0.48]) {
    const rib = new THREE.Mesh(ribGeo, materials.brassPolished);
    rib.rotation.y = Math.PI / 2;
    rib.position.x = rx;
    mace.add(rib);
  }

  // Open royal crown arches using 4 curved TubeGeometry ribs
  const crownBaseX = 0.56;
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(crownBaseX, cos * 0.072, sin * 0.072),
      new THREE.Vector3(crownBaseX + 0.065, cos * 0.092, sin * 0.092),
      new THREE.Vector3(crownBaseX + 0.13, cos * 0.048, sin * 0.048),
      new THREE.Vector3(crownBaseX + 0.155, 0, 0),
    ]);
    const archGeo = track(new THREE.TubeGeometry(curve, 16, 0.0085, 6, false));
    const arch = new THREE.Mesh(archGeo, materials.brassPolished);
    arch.layers.enable(BLOOM_LAYER);
    mace.add(arch);
  }

  // Small orb & cross finial at crown tip (overall length ~1.45m)
  const orbGeo = track(new THREE.SphereGeometry(0.026, 14, 12));
  const orb = new THREE.Mesh(orbGeo, materials.brassPolished);
  orb.position.x = crownBaseX + 0.175;
  orb.layers.enable(BLOOM_LAYER);
  mace.add(orb);

  const crossHGeo = track(new THREE.BoxGeometry(0.048, 0.011, 0.011));
  const crossVGeo = track(new THREE.BoxGeometry(0.011, 0.048, 0.011));
  const crossH = new THREE.Mesh(crossHGeo, materials.brassPolished);
  crossH.position.x = crownBaseX + 0.215;
  const crossV = new THREE.Mesh(crossVGeo, materials.brassPolished);
  crossV.position.x = crownBaseX + 0.215;
  mace.add(crossH, crossV);

  // Two dark oak & brass cradle brackets resting on the Table
  const cradleBaseGeo = track(new THREE.BoxGeometry(0.07, 0.055, 0.14));
  const cradleCupGeo = track(new THREE.TorusGeometry(0.045, 0.008, 8, 16, Math.PI));
  for (const cx of [-0.42, 0.28]) {
    const base = new THREE.Mesh(cradleBaseGeo, materials.oakDark);
    base.position.set(cx, -0.055, 0);
    mace.add(base);

    const cup = new THREE.Mesh(cradleCupGeo, materials.brassAged);
    cup.rotation.y = Math.PI / 2;
    cup.rotation.z = Math.PI;
    cup.position.set(cx, -0.01, 0);
    mace.add(cup);
  }

  return mace;
}

export function createCeremonialFurniture(
  materials: MaterialRegistry,
  displaySurface: ChamberDisplaySurface
): CeremonialFurniture {
  const group = new THREE.Group();
  group.name = 'ceremonial-furniture';
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // =========================================================================
  // 1. SPEAKER'S CHAIR & 4.4M GOTHIC CANOPY AT (0, 0.54, -9.8)
  // =========================================================================
  const speakerGroup = new THREE.Group();
  speakerGroup.name = 'speakers-chair';
  speakerGroup.position.set(
    CHAMBER.speakerChairPos.x,
    0,
    CHAMBER.speakerChairPos.z
  );

  // Three stepped oak dais levels (0.18m each -> top y = 0.54m)
  const daisSteps = [
    { w: 3.1, d: 2.5, y: 0.09 },
    { w: 2.55, d: 2.05, y: 0.27 },
    { w: 2.05, d: 1.65, y: 0.45 },
  ];
  for (const step of daisSteps) {
    const sGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(step.w, 0.18, step.d), 1.4, 1.4)
    );
    const mesh = new THREE.Mesh(sGeo, materials.oakDark);
    mesh.position.y = step.y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    speakerGroup.add(mesh);

    const runnerGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(step.w - 0.16, 0.012, step.d - 0.16), 1.6, 1.6)
    );
    const runner = new THREE.Mesh(runnerGeo, materials.carpet);
    runner.position.y = step.y + 0.096;
    runner.receiveShadow = true;
    speakerGroup.add(runner);
  }

  // Dais assembly root at y = 0.54
  const throneRoot = new THREE.Group();
  throneRoot.position.y = CHAMBER.speakerChairPos.y;
  speakerGroup.add(throneRoot);

  // Recessed shadow backing panel behind throne
  const backPanelGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(1.58, 3.35, 0.16), 1.4, 1.4)
  );
  const backPanel = new THREE.Mesh(backPanelGeo, materials.oakDark);
  backPanel.position.set(0, 1.68, -0.52);
  backPanel.castShadow = true;
  backPanel.receiveShadow = true;
  throneRoot.add(backPanel);

  // Emerald leather throne seat & high tufted back
  const thronePlinthGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.92, 0.44, 0.72), 1.0, 1.0)
  );
  const thronePlinth = new THREE.Mesh(thronePlinthGeo, materials.oakTimber);
  thronePlinth.position.set(0, 0.22, -0.06);
  throneRoot.add(thronePlinth);

  const throneSeatGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.84, 0.16, 0.66), 0.55, 0.55)
  );
  const throneSeat = new THREE.Mesh(throneSeatGeo, materials.leatherCushion);
  throneSeat.position.set(0, 0.52, -0.04);
  throneSeat.castShadow = true;
  throneRoot.add(throneSeat);

  const throneBackGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.84, 1.55, 0.14), 0.55, 0.55)
  );
  const throneBack = new THREE.Mesh(throneBackGeo, materials.leatherBase);
  throneBack.position.set(0, 1.34, -0.34);
  throneBack.castShadow = true;
  throneRoot.add(throneBack);

  // Carved oak throne armrests
  const throneArmGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.14, 0.42, 0.68), 1.0, 1.0)
  );
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(throneArmGeo, materials.oakPolished);
    arm.position.set(sx * 0.48, 0.66, -0.04);
    arm.castShadow = true;
    throneRoot.add(arm);
  }

  // Four turned oak structural uprights supporting the Gothic canopy
  const pillarGeo = track(createCanopyPillarGeometry(3.25));
  for (const sx of [-0.74, 0.74]) {
    for (const sz of [-0.46, 0.44]) {
      const pillar = new THREE.Mesh(pillarGeo, materials.oakTimber);
      pillar.position.set(sx, 0, sz);
      pillar.castShadow = true;
      throneRoot.add(pillar);
    }
  }

  // Layered Gothic canopy roof & pointed front gable
  const canopyDeckGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(1.76, 0.28, 1.18), 1.2, 1.2)
  );
  const canopyDeck = new THREE.Mesh(canopyDeckGeo, materials.oakTimber);
  canopyDeck.position.set(0, 3.28, -0.01);
  canopyDeck.castShadow = true;
  throneRoot.add(canopyDeck);

  // Pointed Gothic gable pediment (ExtrudeGeometry)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.88, 0);
  gableShape.quadraticCurveTo(-0.52, 0.65, 0, 1.02);
  gableShape.quadraticCurveTo(0.52, 0.65, 0.88, 0);
  gableShape.closePath();
  const gableGeo = track(
    applyMeterBoxUVs(
      new THREE.ExtrudeGeometry(gableShape, {
        depth: 0.96,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
      }),
      1.2,
      1.2
    )
  );
  const gable = new THREE.Mesh(gableGeo, materials.oakDark);
  gable.position.set(0, 3.38, -0.49);
  gable.castShadow = true;
  throneRoot.add(gable);

  // Four tapering Gothic pinnacles + central spire with brass finials (~4.4m total)
  const pinnacleGeo = track(new THREE.ConeGeometry(0.085, 0.85, 6));
  const finialGeo = track(new THREE.SphereGeometry(0.042, 10, 8));
  const pinnacleCoords: Array<[number, number, number]> = [
    [-0.78, 3.82, 0.44],
    [0.78, 3.82, 0.44],
    [-0.78, 3.82, -0.46],
    [0.78, 3.82, -0.46],
    [0, 4.35, 0.0],
  ];
  for (const [px, py, pz] of pinnacleCoords) {
    const pin = new THREE.Mesh(pinnacleGeo, materials.oakTimber);
    pin.position.set(px, py, pz);
    throneRoot.add(pin);

    const fin = new THREE.Mesh(finialGeo, materials.brassPolished);
    fin.position.set(px, py + 0.44, pz);
    throneRoot.add(fin);
  }

  // Central raised brass heraldic portcullis medallion on canopy frieze
  const crestBackGeo = track(new THREE.CylinderGeometry(0.28, 0.30, 0.06, 28));
  const crestBack = new THREE.Mesh(crestBackGeo, materials.speakerCrest);
  crestBack.rotation.x = Math.PI / 2;
  crestBack.position.set(0, 3.24, 0.59);
  throneRoot.add(crestBack);

  const crestRingGeo = track(new THREE.TorusGeometry(0.29, 0.024, 10, 32));
  const crestRing = new THREE.Mesh(crestRingGeo, materials.brassPolished);
  crestRing.position.set(0, 3.24, 0.62);
  throneRoot.add(crestRing);

  group.add(speakerGroup);

  // =========================================================================
  // 2. TABLE OF THE HOUSE AT (0, 0, -3.2) — 1.65m × 5.2m × 0.82m
  // =========================================================================
  const tableGroup = new THREE.Group();
  tableGroup.name = 'table-of-the-house';
  tableGroup.position.copy(CHAMBER.tableCenter);

  const TW = CHAMBER.tableWidth;
  const TL = CHAMBER.tableLength;
  const TH = CHAMBER.tableHeight;

  // Bevelled polished oak tabletop
  const topShape = new THREE.Shape();
  topShape.moveTo(-TW / 2, -TL / 2);
  topShape.lineTo(TW / 2, -TL / 2);
  topShape.lineTo(TW / 2, TL / 2);
  topShape.lineTo(-TW / 2, TL / 2);
  topShape.closePath();

  const topGeo = track(
    applyMeterBoxUVs(
      new THREE.ExtrudeGeometry(topShape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 2,
      }),
      1.4,
      1.4
    )
  );
  const tabletop = new THREE.Mesh(topGeo, materials.oakPolished);
  tabletop.rotation.x = Math.PI / 2;
  tabletop.position.y = TH;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  tableGroup.add(tabletop);

  // Recessed apron panels under tabletop
  const apronGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(TW - 0.16, 0.16, TL - 0.18), 1.2, 1.2)
  );
  const apron = new THREE.Mesh(apronGeo, materials.oakDark);
  apron.position.y = TH - 0.14;
  apron.castShadow = true;
  tableGroup.add(apron);

  // 6 turned oak legs + stretchers + contact shadows
  const legGeo = track(createTurnedTableLegGeometry(TH - 0.08));
  const legShadowGeo = track(new THREE.PlaneGeometry(0.36, 0.36));
  const legZCoords = [-TL / 2 + 0.32, 0, TL / 2 - 0.32];
  const legXCoords = [-TW / 2 + 0.18, TW / 2 - 0.18];

  for (const lz of legZCoords) {
    for (const lx of legXCoords) {
      const leg = new THREE.Mesh(legGeo, materials.oakTimber);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      tableGroup.add(leg);

      const lShadow = new THREE.Mesh(legShadowGeo, materials.contactShadow);
      lShadow.rotation.x = -Math.PI / 2;
      lShadow.position.set(lx, 0.008, lz);
      tableGroup.add(lShadow);
    }

    // Cross stretcher
    const crossGeo = track(
      applyMeterBoxUVs(new THREE.BoxGeometry(TW - 0.38, 0.055, 0.055), 1.2, 1.2)
    );
    const cross = new THREE.Mesh(crossGeo, materials.oakDark);
    cross.position.set(0, 0.18, lz);
    tableGroup.add(cross);
  }

  // Central longitudinal stretcher
  const longStretcherGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(0.065, 0.055, TL - 0.64), 1.2, 1.2)
  );
  const longStretcher = new THREE.Mesh(longStretcherGeo, materials.oakDark);
  longStretcher.position.set(0, 0.18, 0);
  tableGroup.add(longStretcher);

  // =========================================================================
  // 3. TWIN DISPATCH BOXES (facing opposing benches)
  // =========================================================================
  const leftDispatch = buildDispatchBox(materials, track);
  leftDispatch.position.set(-0.44, TH + 0.014, 0.55);
  leftDispatch.rotation.y = -Math.PI / 2;
  tableGroup.add(leftDispatch);

  const rightDispatch = buildDispatchBox(materials, track);
  rightDispatch.position.set(0.44, TH + 0.014, 0.55);
  rightDispatch.rotation.y = Math.PI / 2;
  tableGroup.add(rightDispatch);

  // =========================================================================
  // 4. GOLDEN MACE (horizontal across southern end of Table)
  // =========================================================================
  const mace = buildGoldenMace(materials, track);
  mace.position.set(0.0, TH + 0.095, TL / 2 - 0.34);
  tableGroup.add(mace);

  // =========================================================================
  // 5. PARLIAMENTARY VOLUMES (leather-bound standing & stacked books)
  // =========================================================================
  const bookSpecs = [
    { x: -0.26, z: -0.55, w: 0.048, h: 0.25, d: 0.19, matIdx: 0 },
    { x: -0.20, z: -0.55, w: 0.052, h: 0.27, d: 0.20, matIdx: 1 },
    { x: -0.14, z: -0.55, w: 0.044, h: 0.24, d: 0.18, matIdx: 2 },
    { x: -0.08, z: -0.55, w: 0.050, h: 0.26, d: 0.19, matIdx: 0 },
    { x: -0.02, z: -0.55, w: 0.046, h: 0.25, d: 0.19, matIdx: 3 },
    { x: 0.04, z: -0.55, w: 0.052, h: 0.27, d: 0.20, matIdx: 1 },
    { x: 0.10, z: -0.55, w: 0.045, h: 0.24, d: 0.18, matIdx: 0 },
    { x: 0.16, z: -0.55, w: 0.050, h: 0.26, d: 0.19, matIdx: 2 },
    { x: 0.22, z: -0.55, w: 0.048, h: 0.25, d: 0.19, matIdx: 3 },
  ];

  const bookEndGeo = track(new THREE.BoxGeometry(0.024, 0.20, 0.16));
  for (const bx of [-0.32, 0.28]) {
    const end = new THREE.Mesh(bookEndGeo, materials.brassAged);
    end.position.set(bx, TH + 0.114, -0.55);
    tableGroup.add(end);
  }

  for (const b of bookSpecs) {
    const coverGeo = track(new THREE.BoxGeometry(b.w, b.h, b.d));
    const cover = new THREE.Mesh(
      coverGeo,
      materials.bookBindings[b.matIdx % materials.bookBindings.length]
    );
    cover.position.set(b.x, TH + 0.014 + b.h / 2, b.z);
    cover.castShadow = true;
    tableGroup.add(cover);

    const pagesGeo = track(new THREE.BoxGeometry(b.w - 0.01, b.h - 0.016, b.d - 0.01));
    const pages = new THREE.Mesh(pagesGeo, materials.paperPage);
    pages.position.set(b.x, TH + 0.014 + b.h / 2, b.z + 0.004);
    tableGroup.add(pages);
  }

  // Folded parliamentary order papers near Dispatch Boxes
  const paperStackGeo = track(new THREE.BoxGeometry(0.22, 0.016, 0.30));
  const paperLeft = new THREE.Mesh(paperStackGeo, materials.paperPage);
  paperLeft.position.set(-0.36, TH + 0.022, 1.25);
  paperLeft.rotation.y = 0.08;
  tableGroup.add(paperLeft);

  const paperRight = new THREE.Mesh(paperStackGeo, materials.paperPage);
  paperRight.position.set(0.38, TH + 0.022, 1.18);
  paperRight.rotation.y = -0.11;
  tableGroup.add(paperRight);

  // =========================================================================
  // 6. LOW-PROFILE BRASS-FRAMED PARLIAMENTARY EVIDENCE READING SURFACE
  //    (Mounted cleanly at the northern end of the Table, never obscuring the Speaker)
  // =========================================================================
  const lecternGroup = new THREE.Group();
  lecternGroup.name = 'evidence-reading-desk';
  lecternGroup.position.set(0, TH + 0.014, -1.68);

  const baseGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(1.18, 0.08, 0.52), 0.9, 0.9)
  );
  const lecternBase = new THREE.Mesh(baseGeo, materials.oakDark);
  lecternBase.position.y = 0.04;
  lecternGroup.add(lecternBase);

  const framePivot = new THREE.Group();
  framePivot.position.set(0, 0.34, 0);
  framePivot.rotation.x = -0.48; // ~27° ergonomic reading incline toward overview
  lecternGroup.add(framePivot);

  const frameGeo = track(
    applyMeterBoxUVs(new THREE.BoxGeometry(1.26, 0.66, 0.045), 0.8, 0.8)
  );
  const frameMesh = new THREE.Mesh(frameGeo, materials.brassAged);
  frameMesh.castShadow = true;
  framePivot.add(frameMesh);

  const screenGeo = track(new THREE.PlaneGeometry(1.18, 0.59));
  const screenMat = new THREE.MeshStandardMaterial({
    map: displaySurface.texture,
    roughness: 0.68,
    metalness: 0.02,
    emissive: 0xffe8c2,
    emissiveMap: displaySurface.texture,
    emissiveIntensity: 0.06,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = 0.025;
  framePivot.add(screenMesh);

  tableGroup.add(lecternGroup);
  group.add(tableGroup);

  return {
    group,
    dispose() {
      screenMat.dispose();
      for (const g of geometries) g.dispose();
    },
  };
}
