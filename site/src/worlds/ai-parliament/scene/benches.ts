import * as THREE from 'three';
import { BENCH_SECTIONS, CHAMBER } from './chamberLayout';
import type { MaterialRegistry } from './materials';
import { applyMeterBoxUVs } from './proceduralTextures';

export interface ChamberBenches {
  readonly group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds a convex, softly segmented emerald leather seat cushion geometry
 * with rounded front/back edges and physical-meter UVs (~0.55m leather repeat).
 */
function createSeatCushionGeometry(
  depth: number,
  height: number,
  length: number
): THREE.BufferGeometry {
  const segX = 12;
  const segY = 4;
  const segZ = Math.max(16, Math.round(length / 0.16));
  const geo = new THREE.BoxGeometry(depth, height, length, segX, segY, segZ);
  const pos = geo.getAttribute('position');

  const halfD = depth / 2;
  const halfH = height / 2;
  const halfL = length / 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / halfD; // -1..1
    const ny = y / halfH; // -1..1
    const nz = z / halfL; // -1..1

    // Soft pillowed crown on top surface + rolled front edge
    if (ny > 0) {
      const crownX = Math.cos(nx * Math.PI * 0.48);
      const crownZ = Math.min(1, (1 - Math.abs(nz)) * 8);
      // Subtle cushion segment seams every ~0.95m along length
      const seam = Math.abs(Math.sin((z / 0.95) * Math.PI));
      const seamDip = (1 - Math.pow(seam, 0.35)) * 0.012;
      y += crownX * crownZ * 0.028 - seamDip;
    }

    // Round off sharp corners along X and Z
    const edgeRoundX = Math.max(0, Math.abs(nx) - 0.78) / 0.22;
    const edgeRoundZ = Math.max(0, Math.abs(nz) - 0.92) / 0.08;
    const pull = (edgeRoundX * edgeRoundX + edgeRoundZ * edgeRoundZ) * 0.016;
    if (Math.abs(ny) > 0.6) {
      y -= Math.sign(ny) * pull;
    }
    x *= 1 - Math.abs(ny) * 0.04;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return applyMeterBoxUVs(geo, 0.55, 0.55);
}

/**
 * Builds a diamond-tufted emerald leather backrest geometry with vertex
 * displacement at button centers (0.18m horizontal, 0.16m vertical spacing,
 * ~13mm recess) and returns the local positions of all button dimples so
 * instanced leather buttons can be placed accurately.
 */
function createTuftedBackrestGeometry(
  thickness: number,
  height: number,
  length: number,
  inwardSign: number
): { geometry: THREE.BufferGeometry; buttonPoints: THREE.Vector3[] } {
  const segX = 4;
  const segY = Math.max(14, Math.round(height / 0.032));
  const segZ = Math.max(36, Math.round(length / 0.045));
  const geo = new THREE.BoxGeometry(thickness, height, length, segX, segY, segZ);

  const spacingZ = 0.18;
  const spacingY = 0.16;
  const marginZ = 0.14;
  const marginY = 0.09;

  // Compute staggered diamond grid of button centers on the inward-facing surface
  const buttonPoints: THREE.Vector3[] = [];
  const halfT = thickness / 2;
  const halfH = height / 2;
  const halfL = length / 2;

  let rowIdx = 0;
  for (let by = -halfH + marginY; by <= halfH - marginY; by += spacingY * 0.5) {
    const offsetZ = (rowIdx % 2) * (spacingZ * 0.5);
    for (
      let bz = -halfL + marginZ + offsetZ;
      bz <= halfL - marginZ;
      bz += spacingZ
    ) {
      buttonPoints.push(new THREE.Vector3(inwardSign * (halfT - 0.011), by, bz));
    }
    rowIdx++;
  }

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);

    const isFrontFace = inwardSign * x > halfT * 0.72;
    if (isFrontFace) {
      const ny = y / halfH;
      const nz = z / halfL;
      // Base convex puff
      let puff = Math.cos(ny * Math.PI * 0.44) * 0.018;
      // Round top & bottom edges
      const endFade = Math.min(1, (1 - Math.abs(nz)) * 14);
      puff *= endFade;

      // Recess around each diamond tuft button center (~13mm deep)
      let minD2 = 1e9;
      for (let b = 0; b < buttonPoints.length; b++) {
        const bp = buttonPoints[b];
        const dy = y - bp.y;
        const dz = z - bp.z;
        const d2 = dy * dy + dz * dz;
        if (d2 < minD2) minD2 = d2;
      }
      const dist = Math.sqrt(minD2);
      const dimple = Math.exp(-(dist * dist) / (0.044 * 0.044)) * 0.016;

      // Subtle diamond crease lines between buttons
      const uDiag = Math.abs(Math.sin(((z / spacingZ) + (y / spacingY)) * Math.PI));
      const vDiag = Math.abs(Math.sin(((z / spacingZ) - (y / spacingY)) * Math.PI));
      const crease =
        ((1 - Math.pow(uDiag, 0.4)) + (1 - Math.pow(vDiag, 0.4))) * 0.0028;

      x += inwardSign * (puff - dimple - crease);
    }

    // Softly round top crest of backrest
    if (y > halfH * 0.85) {
      const t = (y - halfH * 0.85) / (halfH * 0.15);
      x *= 1 - t * t * 0.22;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  applyMeterBoxUVs(geo, 0.55, 0.55);

  return { geometry: geo, buttonPoints };
}

/**
 * Builds perimeter leather piping around a rectangular cushion edge.
 */
function createPipingGeometry(
  xOffset: number,
  yOffset: number,
  length: number
): THREE.TubeGeometry {
  const halfL = length / 2 - 0.02;
  const curve = new THREE.LineCurve3(
    new THREE.Vector3(xOffset, yOffset, -halfL),
    new THREE.Vector3(xOffset, yOffset, halfL)
  );
  return new THREE.TubeGeometry(curve, 16, 0.0055, 6, false);
}

export function createChamberBenches(
  materials: MaterialRegistry
): ChamberBenches {
  const group = new THREE.Group();
  group.name = 'chamber-benches';
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Collect all world-space button matrices for a single InstancedMesh
  const buttonMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  const seatHeight = 0.15;
  const backThickness = 0.12;
  const backHeight = CHAMBER.benchBackHeight - CHAMBER.seatCushionHeight; // 0.52m
  const plinthHeight = CHAMBER.seatCushionHeight - seatHeight; // 0.31m

  for (const side of ['left', 'right'] as const) {
    const sideSign = side === 'left' ? -1 : 1;
    const inward = -sideSign;

    for (let tier = 0; tier < CHAMBER.tierCount; tier++) {
      const seatX = sideSign * (CHAMBER.frontSeatX + tier * CHAMBER.tierPitchX);
      const tierY = tier * CHAMBER.tierRiseY;

      for (const sec of BENCH_SECTIONS) {
        const length = sec.zEnd - sec.zStart;
        const centerZ = (sec.zStart + sec.zEnd) / 2;

        const benchGroup = new THREE.Group();
        benchGroup.position.set(seatX, tierY, centerZ);

        // 1. Dark oak plinth base
        const plinthGeo = track(
          applyMeterBoxUVs(
            new THREE.BoxGeometry(CHAMBER.benchDepth - 0.06, plinthHeight, length - 0.04),
            1.4,
            1.4
          )
        );
        const plinth = new THREE.Mesh(plinthGeo, materials.oakDark);
        plinth.position.set(-inward * 0.02, plinthHeight / 2, 0);
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        benchGroup.add(plinth);

        // Contact shadow under bench plinth
        const shadowGeo = track(
          new THREE.PlaneGeometry(CHAMBER.benchDepth + 0.18, length + 0.12)
        );
        const shadow = new THREE.Mesh(shadowGeo, materials.contactShadow);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.set(0, 0.008, 0);
        benchGroup.add(shadow);

        // 2. Sculpted emerald leather seat cushion
        const seatGeo = track(
          createSeatCushionGeometry(CHAMBER.benchDepth, seatHeight, length - 0.08)
        );
        const seat = new THREE.Mesh(seatGeo, materials.leatherCushion);
        seat.position.set(0, CHAMBER.seatCushionHeight - seatHeight / 2, 0);
        seat.castShadow = true;
        seat.receiveShadow = true;
        benchGroup.add(seat);

        // Front & top leather piping along seat cushion
        const seatPipeGeo = track(
          createPipingGeometry(
            inward * (CHAMBER.benchDepth / 2 - 0.01),
            CHAMBER.seatCushionHeight - 0.005,
            length - 0.08
          )
        );
        const seatPipe = new THREE.Mesh(seatPipeGeo, materials.leatherBase);
        benchGroup.add(seatPipe);

        // 3. Diamond-tufted emerald leather backrest
        const backX = -inward * (CHAMBER.benchDepth / 2 - backThickness / 2 + 0.02);
        const backY = CHAMBER.seatCushionHeight + backHeight / 2 - 0.02;
        const { geometry: backGeo, buttonPoints } = createTuftedBackrestGeometry(
          backThickness,
          backHeight,
          length - 0.08,
          inward
        );
        track(backGeo);

        const backMesh = new THREE.Mesh(backGeo, materials.leatherBase);
        backMesh.position.set(backX, backY, 0);
        backMesh.castShadow = true;
        backMesh.receiveShadow = true;
        benchGroup.add(backMesh);

        // Top crest piping along backrest
        const backPipeGeo = track(
          createPipingGeometry(
            backX + inward * (backThickness / 2 - 0.015),
            backY + backHeight / 2 - 0.01,
            length - 0.08
          )
        );
        const backPipe = new THREE.Mesh(backPipeGeo, materials.leatherCushion);
        benchGroup.add(backPipe);

        // Oak timber cap rail behind backrest
        const capRailGeo = track(
          applyMeterBoxUVs(new THREE.BoxGeometry(0.065, backHeight + 0.04, length), 1.4, 1.4)
        );
        const capRail = new THREE.Mesh(capRailGeo, materials.oakTimber);
        capRail.position.set(backX - inward * (backThickness / 2 + 0.03), backY, 0);
        capRail.castShadow = true;
        capRail.receiveShadow = true;
        benchGroup.add(capRail);

        // 4. Carved oak end panels & rounded armrests at each end of section
        const endPanelGeo = track(
          applyMeterBoxUVs(new THREE.BoxGeometry(CHAMBER.benchDepth + 0.06, 0.72, 0.065), 1.2, 1.2)
        );
        const armrestGeo = track(
          new THREE.CylinderGeometry(0.034, 0.034, CHAMBER.benchDepth + 0.08, 12)
        );
        const brassCapGeo = track(new THREE.SphereGeometry(0.022, 10, 8));

        for (const endSign of [-1, 1]) {
          const ez = endSign * (length / 2 - 0.02);
          const panel = new THREE.Mesh(endPanelGeo, materials.oakTimber);
          panel.position.set(-inward * 0.01, 0.36, ez);
          panel.castShadow = true;
          panel.receiveShadow = true;
          benchGroup.add(panel);

          const arm = new THREE.Mesh(armrestGeo, materials.oakPolished);
          arm.rotation.z = Math.PI / 2;
          arm.position.set(-inward * 0.01, 0.72, ez);
          benchGroup.add(arm);

          const stud = new THREE.Mesh(brassCapGeo, materials.brassAged);
          stud.position.set(inward * (CHAMBER.benchDepth / 2 + 0.025), 0.72, ez);
          benchGroup.add(stud);
        }

        // Accumulate world-space button matrices for instancing
        for (const bp of buttonPoints) {
          dummy.position.set(
            seatX + backX + bp.x,
            tierY + backY + bp.y,
            centerZ + bp.z
          );
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(0.55, 1.0, 1.0);
          dummy.updateMatrix();
          buttonMatrices.push(dummy.matrix.clone());
        }

        group.add(benchGroup);
      }
    }
  }

  // Single InstancedMesh for all dark-green leather tufting buttons
  const buttonGeo = track(new THREE.SphereGeometry(0.013, 8, 6));
  const buttons = new THREE.InstancedMesh(
    buttonGeo,
    materials.leatherButton,
    buttonMatrices.length
  );
  buttonMatrices.forEach((m, i) => buttons.setMatrixAt(i, m));
  buttons.instanceMatrix.needsUpdate = true;
  group.add(buttons);

  return {
    group,
    dispose() {
      for (const g of geometries) g.dispose();
    },
  };
}
