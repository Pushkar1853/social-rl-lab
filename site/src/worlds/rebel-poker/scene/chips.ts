import * as THREE from 'three';
import { selectPot } from '../game/selectors';
import type { GameState } from '../game/types';
import { TABLE_SURFACE_Y } from './table';

interface ChipSpec {
  readonly value: number;
  readonly baseHex: string;
  readonly stripeHex: string;
  readonly accentHex: string;
  readonly label: string;
}

const CHIP_SPECS: readonly ChipSpec[] = [
  { value: 1000, baseHex: '#B87C28', stripeHex: '#F0E1BC', accentHex: '#6F4312', label: '1K' },
  { value: 500, baseHex: '#5F416E', stripeHex: '#E5D8EC', accentHex: '#3A2345', label: '500' },
  { value: 100, baseHex: '#252931', stripeHex: '#D8CEBA', accentHex: '#9C7B44', label: '100' },
  { value: 25, baseHex: '#1D523C', stripeHex: '#E7DEC8', accentHex: '#8E6D3A', label: '25' },
  { value: 5, baseHex: '#9A2E27', stripeHex: '#EFE4D0', accentHex: '#521714', label: '5' },
  { value: 1, baseHex: '#E2D8C2', stripeHex: '#483D32', accentHex: '#8F6F3D', label: '1' },
];

const CHIP_RADIUS = 0.056;
const CHIP_HEIGHT = 0.0125;
const MAX_CHIPS_PER_DENOM = 52;

function createChipTopTexture(spec: ChipSpec): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;

  ctx.fillStyle = spec.baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle matte clay grain
  let seed = spec.value * 97 + 13;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 650; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // 6 sculpted edge-stripe clay inserts
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(a);
    ctx.fillStyle = spec.stripeHex;
    ctx.fillRect(-13, -half, 26, 28);
    ctx.fillStyle = spec.accentHex;
    ctx.fillRect(-4, -half, 8, 28);
    ctx.restore();
  }

  // Recessed outer bevel shadow ring
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(half, half, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Molded dotted inlay ring
  ctx.strokeStyle = spec.stripeHex;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(half, half, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Recessed center vintage parchment medallion
  const medGrad = ctx.createRadialGradient(half - 8, half - 8, 6, half, half, 60);
  medGrad.addColorStop(0, '#f7eed9');
  medGrad.addColorStop(0.82, '#e6d8b8');
  medGrad.addColorStop(1, '#c3b08a');
  ctx.fillStyle = medGrad;
  ctx.beginPath();
  ctx.arc(half, half, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = spec.accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(half, half, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Classic serif denomination stamp
  ctx.fillStyle = '#221c17';
  ctx.font = '700 40px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.label, half, half + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createChipSideTexture(spec: ChipSpec): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = spec.baseHex;
  ctx.fillRect(0, 0, 256, 32);
  for (let i = 0; i < 6; i++) {
    const x = i * (256 / 6) + 8;
    ctx.fillStyle = spec.stripeHex;
    ctx.fillRect(x, 0, 18, 32);
    ctx.fillStyle = spec.accentHex;
    ctx.fillRect(x + 6, 0, 6, 32);
  }
  // Subtle top/bottom bevel shading along cylinder rim
  const rimGrad = ctx.createLinearGradient(0, 0, 0, 32);
  rimGrad.addColorStop(0, 'rgba(255,255,255,0.14)');
  rimGrad.addColorStop(0.2, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(0.8, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, 256, 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createDealerButtonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(115, 110, 10, 128, 128, 124);
  g.addColorStop(0, '#faf3e3');
  g.addColorStop(0.78, '#e6d8b8');
  g.addColorStop(1, '#bfa97e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#9c783c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#251e17';
  ctx.font = '700 112px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('D', 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactAoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  g.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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

interface FlyingChip {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  elapsed: number;
  duration: number;
  active: boolean;
}

export interface TableChipsController {
  readonly group: THREE.Group;
  readonly syncState: (state: GameState, reducedMotion: boolean) => void;
  readonly update: (dt: number) => void;
  readonly dispose: () => void;
}

export function createTableChips(): TableChipsController {
  const group = new THREE.Group();
  const geo = new THREE.CylinderGeometry(
    CHIP_RADIUS * 0.985,
    CHIP_RADIUS,
    CHIP_HEIGHT,
    28
  );
  const dummy = new THREE.Object3D();

  const materialsPerDenom: Array<[THREE.MeshStandardMaterial, THREE.MeshStandardMaterial]> = [];
  const meshes: THREE.InstancedMesh[] = CHIP_SPECS.map((spec) => {
    const sideMat = new THREE.MeshStandardMaterial({
      map: createChipSideTexture(spec),
      roughness: 0.72,
      metalness: 0.04,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: createChipTopTexture(spec),
      roughness: 0.68,
      metalness: 0.04,
    });
    materialsPerDenom.push([sideMat, topMat]);
    const inst = new THREE.InstancedMesh(
      geo,
      [sideMat, topMat, topMat],
      MAX_CHIPS_PER_DENOM
    );
    inst.frustumCulled = false;
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.count = 0;
    group.add(inst);
    return inst;
  });

  // Soft contact AO discs beneath visitor, AI, and pot chip zones
  const aoTex = createContactAoTexture();
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
  });
  const aoSpots: ReadonlyArray<readonly [number, number, number]> = [
    [0.84, 0.48, 0.56],
    [-0.84, -0.56, 0.56],
    [-0.02, -0.35, 0.48],
  ];
  for (const [ax, az, sc] of aoSpots) {
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc * 0.75), aoMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(ax, TABLE_SURFACE_Y + 0.0014, az);
    group.add(disc);
  }

  // Engraved ivory/brass Dealer button disc
  const dealerTopTex = createDealerButtonTexture();
  const buttonSideMat = new THREE.MeshStandardMaterial({
    color: 0xb68d4c,
    roughness: 0.36,
    metalness: 0.75,
  });
  const buttonTopMat = new THREE.MeshStandardMaterial({
    map: dealerTopTex,
    roughness: 0.42,
    metalness: 0.1,
  });
  const buttonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.07, 0.017, 28),
    [buttonSideMat, buttonTopMat, buttonTopMat]
  );
  buttonMesh.castShadow = true;
  buttonMesh.receiveShadow = true;
  group.add(buttonMesh);

  // Pool of 4 flying chips for parabolic toss-into-pot animations
  const flyingPool: FlyingChip[] = [];
  for (let i = 0; i < 4; i++) {
    const [sMat, tMat] = materialsPerDenom[3 + (i % 2)]; // $25 / $5 chips
    const m = new THREE.Mesh(geo, [sMat, tMat, tMat]);
    m.castShadow = true;
    m.visible = false;
    group.add(m);
    flyingPool.push({
      mesh: m,
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      elapsed: 0,
      duration: 0.34,
      active: false,
    });
  }

  let lastPot = 0;
  let lastHandId = -1;

  const triggerPotToss = (fromVisitor: boolean) => {
    const startX = fromVisitor ? 0.72 : -0.78;
    const startZ = fromVisitor ? 0.46 : -0.56;
    for (let i = 0; i < 3; i++) {
      const slot = flyingPool[i];
      slot.from.set(startX + (i - 1) * 0.05, TABLE_SURFACE_Y + 0.06, startZ);
      slot.to.set(
        -0.06 + (i - 1) * 0.065,
        TABLE_SURFACE_Y + 0.02 + i * 0.01,
        -0.35 + (i % 2) * 0.03
      );
      slot.elapsed = -i * 0.055;
      slot.duration = 0.32;
      slot.active = true;
      slot.mesh.visible = false;
    }
  };

  const syncState = (state: GameState, reducedMotion: boolean) => {
    const pot = selectPot(state);
    if (!reducedMotion && state.handId === lastHandId && pot > lastPot) {
      let fromVisitor = true;
      for (let i = state.history.length - 1; i >= 0; i--) {
        const ev = state.history[i];
        if (ev.kind === 'action') {
          fromVisitor = ev.seat === 0;
          break;
        }
      }
      triggerPotToss(fromVisitor);
    }
    lastPot = pot;
    lastHandId = state.handId;

    const countsUsed = CHIP_SPECS.map(() => 0);

    const placeStackGroup = (
      amount: number,
      baseX: number,
      baseZ: number,
      maxChips: number,
      seedBase: number
    ) => {
      const denomCounts = decomposeChips(amount, maxChips);
      let col = 0;
      for (let d = 0; d < CHIP_SPECS.length; d++) {
        const n = denomCounts[d];
        if (n <= 0) continue;
        const cx = baseX + (col % 3) * (CHIP_RADIUS * 2.22);
        const cz = baseZ + Math.floor(col / 3) * (CHIP_RADIUS * 2.22);
        for (let k = 0; k < n; k++) {
          const idx = countsUsed[d];
          if (idx >= MAX_CHIPS_PER_DENOM) break;
          // Deterministic organic micro-jitter per chip
          const h = Math.sin((seedBase + d * 31 + k * 17) * 12.9898) * 43758.5453;
          const jx = (h - Math.floor(h) - 0.5) * 0.0055;
          const h2 = Math.sin((seedBase + d * 47 + k * 29) * 78.233) * 19341.231;
          const jz = (h2 - Math.floor(h2) - 0.5) * 0.0055;
          dummy.position.set(
            cx + jx,
            TABLE_SURFACE_Y + CHIP_HEIGHT * (k + 0.5),
            cz + jz
          );
          dummy.rotation.set(0, k * 0.48 + d * 0.9, 0);
          dummy.updateMatrix();
          meshes[d].setMatrixAt(idx, dummy.matrix);
          countsUsed[d]++;
        }
        col++;
      }
    };

    // Visitor stack (right), AI stack (upper-left), Center pot
    placeStackGroup(state.players[0].stack, 0.72, 0.42, 20, 101);
    placeStackGroup(state.players[1].stack, -0.96, -0.58, 20, 202);
    placeStackGroup(pot, -0.14, -0.36, 16, 303);

    for (let d = 0; d < meshes.length; d++) {
      meshes[d].count = countsUsed[d];
      meshes[d].instanceMatrix.needsUpdate = true;
    }

    if (state.button === 0) {
      buttonMesh.position.set(0.46, TABLE_SURFACE_Y + 0.009, 0.52);
    } else {
      buttonMesh.position.set(-0.46, TABLE_SURFACE_Y + 0.009, -0.54);
    }
  };

  const update = (dt: number) => {
    for (const f of flyingPool) {
      if (!f.active) continue;
      f.elapsed += dt;
      if (f.elapsed < 0) continue;
      const t = Math.min(1, f.elapsed / f.duration);
      f.mesh.visible = true;
      f.mesh.position.lerpVectors(f.from, f.to, t);
      f.mesh.position.y += Math.sin(t * Math.PI) * 0.16;
      f.mesh.rotation.x = Math.sin(t * Math.PI) * 0.45;
      f.mesh.rotation.y = t * Math.PI * 1.4;
      if (t >= 1) {
        f.active = false;
        f.mesh.visible = false;
      }
    }
  };

  return {
    group,
    syncState,
    update,
    dispose: () => {
      // Disposed via scene traversal
    },
  };
}
