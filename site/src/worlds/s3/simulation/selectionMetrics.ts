import type { SelectionSnapshot } from './swarmTypes';

const COHESION_REFERENCE_RADIUS = 12;

export function computeSelectionSnapshot(
  selectedIds: readonly number[],
  primaryId: number | null,
  pos: Float32Array,
  vel: Float32Array,
  cohortMask: Uint8Array,
  agentCount: number,
  activeLinksMap: ReadonlyMap<number, number>,
  simTime: number,
  communicationEnabled: boolean
): SelectionSnapshot {
  const n = selectedIds.length;
  if (n === 0) {
    return {
      ids: [],
      count: 0,
      primaryId: null,
      centroid: [0, 0, 0],
      meanVelocity: [0, 0, 0],
      meanSpeed: 0,
      cohesion: null,
      activeLinks: 0,
      activeCohortMembers: 0,
      communicationEnabled,
    };
  }

  let cx = 0;
  let cy = 0;
  let cz = 0;
  let mvx = 0;
  let mvy = 0;
  let mvz = 0;
  let sumSpeed = 0;
  let cohortMembers = 0;

  const selectedSet = new Set<number>();

  for (let k = 0; k < n; k++) {
    const id = selectedIds[k];
    selectedSet.add(id);
    const i3 = id * 3;
    cx += pos[i3];
    cy += pos[i3 + 1];
    cz += pos[i3 + 2];

    const vx = vel[i3];
    const vy = vel[i3 + 1];
    const vz = vel[i3 + 2];
    mvx += vx;
    mvy += vy;
    mvz += vz;
    sumSpeed += Math.hypot(vx, vy, vz);

    if (cohortMask[id] === 1) {
      cohortMembers++;
    }
  }

  const invN = 1 / n;
  cx *= invN;
  cy *= invN;
  cz *= invN;
  mvx *= invN;
  mvy *= invN;
  mvz *= invN;
  const meanSpeed = sumSpeed * invN;

  // Bounded spatial compactness cohesion C = 1 / (1 + (r_rms / 12)^2)
  let cohesion: number | null = null;
  if (n > 1) {
    let sumSq = 0;
    for (let k = 0; k < n; k++) {
      const i3 = selectedIds[k] * 3;
      const dx = pos[i3] - cx;
      const dy = pos[i3 + 1] - cy;
      const dz = pos[i3 + 2] - cz;
      sumSq += dx * dx + dy * dy + dz * dz;
    }
    const rRms = Math.sqrt(sumSq * invN);
    const ratio = rRms / COHESION_REFERENCE_RADIUS;
    cohesion = 1 / (1 + ratio * ratio);
  }

  // Active directed communication links
  let activeLinks = 0;
  if (communicationEnabled) {
    if (n === 1) {
      const targetId = selectedIds[0];
      activeLinksMap.forEach((expiry, key) => {
        if (expiry < simTime) return;
        const fromId = Math.floor(key / agentCount);
        const toId = key - fromId * agentCount;
        if (fromId === targetId || toId === targetId) {
          activeLinks++;
        }
      });
    } else {
      activeLinksMap.forEach((expiry, key) => {
        if (expiry < simTime) return;
        const fromId = Math.floor(key / agentCount);
        const toId = key - fromId * agentCount;
        if (selectedSet.has(fromId) && selectedSet.has(toId)) {
          activeLinks++;
        }
      });
    }
  }

  return {
    ids: selectedIds,
    count: n,
    primaryId: primaryId ?? selectedIds[0],
    centroid: [cx, cy, cz],
    meanVelocity: [mvx, mvy, mvz],
    meanSpeed,
    cohesion,
    activeLinks,
    activeCohortMembers: cohortMembers,
    communicationEnabled,
  };
}
