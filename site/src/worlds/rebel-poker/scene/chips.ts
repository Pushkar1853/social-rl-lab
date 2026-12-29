import * as THREE from 'three';
import type { GameState } from '../game/types';
import { selectPot } from '../game/selectors';
import { TABLE_SURFACE_Y } from './table';

interface ChipSpec {
  readonly value: number;
  readonly baseHex: string;
  readonly stripeHex: string;
  readonly label: string;
}

const CHIP_SPECS: readonly ChipSpec[] = [
  { value: 1000, baseHex: '#C68A30', stripeHex: '#F3E5C0', label: '1K' }, // Ochre
  { value: 500, baseHex: '#6D4C7D', stripeHex: '#E5D8EC', label: '500' }, // Muted purple
  { value: 100, baseHex: '#252B36', stripeHex: '#D5DCE6', label: '100' }, // Charcoal
  { value: 25, baseHex: '#1F5C43', stripeHex: '#E5DFD0', label: '25' }, // Forest green
  { value: 5, baseHex: '#A6332D', stripeHex: '#F2E7D8', label: '5' }, // Brick red
  { value: 1, baseHex: '#EAE3D2', stripeHex: '#52493F', label: '1' }, // Ivory
];

const CHIP_RADIUS = 0.056;
const CHIP_HEIGHT = 0.012;
const MAX_CHIPS_PER_DENOM = 48;

function createChipTopTexture(spec: ChipSpec): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = spec.baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Alternating edge inserts
  ctx.fillStyle = spec.stripeHex;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(a);
    ctx.fillRect(-7, -64, 14, 14);
    ctx.restore();
  }

  // Molded inner ring
  ctx.strokeStyle = spec.stripeHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.stroke();

  // Inner inlay disc
  ctx.fillStyle = '#F5F0E3';
  ctx.beginPath();
  ctx.arc(64, 64, 30, 0, Math.PI * 2);
  ctx.fill();

  // Stamped denomination
  ctx.fillStyle = '#18181B';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.label, 64, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChipSideTexture(spec: ChipSpec): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = spec.baseHex;
  ctx.fillRect(0, 0, 256, 32);
  ctx.fillStyle = spec.stripeHex;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(i * (256 / 6) + 8, 0, 16, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function decomposeChips(amount: number, maxVisualChips: number): number[] {
  const counts = CHIP_SPECS.map(() => 0);
  let rem = Math.max(0, Math.floor(amount));
  let total = 0;
  for (let i = 0; i < CHIP_SPECS.length; i++) {
    const val = CHIP_SPECS[i].value;
    if (rem >= val && total < maxVisualChips) {
      const n = Math.min(Math.floor(rem / val), maxVisualChips - total, 12);
      counts[i] = n;
      rem -= n * val;
      total += n;
    }
  }
  return counts;
}

export interface TableChipsController {
  readonly group: THREE.Group;
  readonly syncState: (state: GameState) => void;
  readonly dispose: () => void;
}

export function createTableChips(): TableChipsController {
  const group = new THREE.Group();
  const geo = new THREE.CylinderGeometry(CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT, 24);
  const dummy = new THREE.Object3D();

  const meshes: THREE.InstancedMesh[] = CHIP_SPECS.map((spec) => {
    const sideMat = new THREE.MeshStandardMaterial({
      map: createChipSideTexture(spec),
      roughness: 0.48,
      metalness: 0.08,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: createChipTopTexture(spec),
      roughness: 0.44,
      metalness: 0.08,
    });
    const inst = new THREE.InstancedMesh(
      geo,
      [sideMat, topMat, topMat],
      MAX_CHIPS_PER_DENOM
    );
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.count = 0;
    group.add(inst);
    return inst;
  });

  // Dealer button disc (ivory/brass)
  const buttonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.016, 24),
    new THREE.MeshStandardMaterial({
      color: 0xf5f0e3,
      roughness: 0.35,
      metalness: 0.12,
    })
  );
  buttonMesh.castShadow = true;
  buttonMesh.receiveShadow = true;
  group.add(buttonMesh);

  const syncState = (state: GameState) => {
    const countsUsed = CHIP_SPECS.map(() => 0);

    const placeStackGroup = (
      amount: number,
      baseX: number,
      baseZ: number,
      maxChips: number
    ) => {
      const denomCounts = decomposeChips(amount, maxChips);
      let col = 0;
      for (let d = 0; d < CHIP_SPECS.length; d++) {
        const n = denomCounts[d];
        if (n <= 0) continue;
        const cx = baseX + (col % 3) * (CHIP_RADIUS * 2.25);
        const cz = baseZ + Math.floor(col / 3) * (CHIP_RADIUS * 2.25);
        for (let k = 0; k < n; k++) {
          const idx = countsUsed[d];
          if (idx >= MAX_CHIPS_PER_DENOM) break;
          dummy.position.set(
            cx + ((k % 2) - 0.5) * 0.002,
            TABLE_SURFACE_Y + CHIP_HEIGHT * (k + 0.5),
            cz + (((k + 1) % 2) - 0.5) * 0.002
          );
          dummy.rotation.set(0, k * 0.35 + d * 0.7, 0);
          dummy.updateMatrix();
          meshes[d].setMatrixAt(idx, dummy.matrix);
          countsUsed[d]++;
        }
        col++;
      }
    };

    // Visitor stack (lower-right of table), AI stack (upper-left), Center pot
    placeStackGroup(state.players[0].stack, 0.72, 0.44, 18);
    placeStackGroup(state.players[1].stack, -0.95, -0.58, 18);
    placeStackGroup(selectPot(state), -0.14, -0.34, 14);

    for (let d = 0; d < meshes.length; d++) {
      meshes[d].count = countsUsed[d];
      meshes[d].instanceMatrix.needsUpdate = true;
    }

    // Dealer button position
    if (state.button === 0) {
      buttonMesh.position.set(0.45, TABLE_SURFACE_Y + 0.009, 0.52);
    } else {
      buttonMesh.position.set(-0.45, TABLE_SURFACE_Y + 0.009, -0.54);
    }
  };

  return {
    group,
    syncState,
    dispose: () => {
      // Disposed via scene traversal
    },
  };
}
