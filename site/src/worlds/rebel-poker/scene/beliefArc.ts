import * as THREE from 'three';
import { TABLE_SURFACE_Y } from './table';

export interface BeliefArcController {
  readonly group: THREE.Group;
  readonly setEntropy: (entropy: number) => void;
  readonly setHighlighted: (highlighted: boolean) => void;
  readonly pulse: () => void;
  readonly update: (elapsedSec: number) => void;
}

/**
 * Translucent emerald arc behind the opponent's cards.
 * - Arc spread represents normalized range entropy (contracting as uncertainty narrows).
 * - Opacity stays <= ~0.20 (slightly elevated only during reveal pulse or Strategy drawer open).
 */
export function createBeliefArc(): BeliefArcController {
  const group = new THREE.Group();
  group.position.set(0, TABLE_SURFACE_Y + 0.004, -0.74);
  group.rotation.x = -Math.PI / 2;

  const mat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  let currentEntropy = 1.0;
  let targetEntropy = 1.0;
  let highlighted = false;
  let pulseEnergy = 0;

  const innerGeo = new THREE.RingGeometry(0.32, 0.355, 48, 1, 0, Math.PI);
  const outerGeo = new THREE.RingGeometry(0.38, 0.395, 48, 1, 0, Math.PI);
  const innerMesh = new THREE.Mesh(innerGeo, mat);
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  group.add(innerMesh);
  group.add(outerMesh);

  const rebuildSpread = (entropy: number) => {
    const spread = Math.PI * (0.28 + 0.72 * Math.max(0.05, Math.min(1, entropy)));
    const start = (Math.PI - spread) * 0.5;
    innerMesh.geometry.dispose();
    innerMesh.geometry = new THREE.RingGeometry(0.32, 0.355, 48, 1, start, spread);
    outerMesh.geometry.dispose();
    outerMesh.geometry = new THREE.RingGeometry(0.38, 0.395, 48, 1, start, spread);
  };

  rebuildSpread(1.0);

  return {
    group,
    setEntropy: (entropy: number) => {
      targetEntropy = Math.max(0.05, Math.min(1, entropy));
    },
    setHighlighted: (isHi: boolean) => {
      highlighted = isHi;
    },
    pulse: () => {
      pulseEnergy = 1.0;
    },
    update: (elapsedSec: number) => {
      if (Math.abs(targetEntropy - currentEntropy) > 0.004) {
        currentEntropy += (targetEntropy - currentEntropy) * 0.1;
        rebuildSpread(currentEntropy);
      }
      if (pulseEnergy > 0.005) {
        pulseEnergy *= 0.93;
      } else {
        pulseEnergy = 0;
      }
      const breathe = Math.sin(elapsedSec * 1.4) * 0.015;
      const baseOp = highlighted ? 0.2 : 0.14;
      mat.opacity = Math.min(0.24, baseOp + pulseEnergy * 0.08 + breathe);
      outerMat.opacity = Math.min(0.15, (highlighted ? 0.11 : 0.07) + pulseEnergy * 0.06);
    },
  };
}
