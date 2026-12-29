import * as THREE from 'three';
import type {
  AgentRecord,
  AgentVisualStatus,
  SimulationState,
} from '../simulation/types';
import {
  DEFAULT_RENDERED_ROBOTS,
  type SeatSlot,
} from './chamberLayout';
import type { MaterialRegistry } from './materials';
import {
  createOptimusGeometrySet,
  type OptimusGeometrySet,
} from './optimusGeometry';
import { BLOOM_LAYER } from './postProcessing';

interface RobotRig {
  readonly seatIndex: number;
  readonly slot: SeatSlot;
  readonly root: THREE.Group;
  readonly spinePivot: THREE.Group;
  readonly chestAssembly: THREE.Group;
  readonly neckPivot: THREE.Group;
  readonly rightShoulderPivot: THREE.Group;
  readonly rightElbowPivot: THREE.Group;
  readonly rimMesh: THREE.Mesh;
  readonly shellMeshes: THREE.Mesh[];
  readonly hitMesh: THREE.Mesh;
  readonly phase: number;
  readonly postureBiasYaw: number;
  readonly postureBiasPitch: number;

  agentId: string;
  status: AgentVisualStatus;
  raisingHand: boolean;
  handRaiseAmount: number;
  expelFlashUntil: number;
  dimmed: boolean;
}

export interface RobotPopulation {
  readonly group: THREE.Group;
  readonly pickableMeshes: THREE.Object3D[];
  syncState: (state: SimulationState, selectedAgentId: string | null) => void;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  getSeatWorldPosition: (seatIndex: number) => THREE.Vector3 | null;
  getAgentHeadWorldPosition: (agentId: string) => THREE.Vector3 | null;
  triggerExpelFlash: (seatIndex: number) => void;
  dispose: () => void;
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Aligns a +Y-oriented limb mesh cleanly from `start` to `end` in local space.
 */
function alignLimb(
  mesh: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  baseLength: number
): void {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  mesh.position.copy(start);
  if (len > 1e-4) {
    dir.normalize();
    mesh.quaternion.setFromUnitVectors(UP, dir);
    mesh.scale.set(1, len / baseLength, 1);
  }
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Constructs one sculpted Tesla Optimus Gen 2 seated humanoid robot rig
 * using shared geometries and shared PBR materials.
 */
function buildRobotRig(
  slot: SeatSlot,
  geos: OptimusGeometrySet,
  materials: MaterialRegistry,
  hitMaterial: THREE.Material
): RobotRig {
  const root = new THREE.Group();
  root.position.copy(slot.position);
  root.rotation.y = slot.rotationY;

  const shellMeshes: THREE.Mesh[] = [];
  const addShell = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    cast = true
  ) => {
    const m = new THREE.Mesh(geo, materials.robotShell);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    shellMeshes.push(m);
    return m;
  };

  // Subtle deterministic posture variation per seat
  const r1 = seededUnit(slot.seatIndex * 17 + 3);
  const r2 = seededUnit(slot.seatIndex * 29 + 11);
  const postureBiasYaw = (r1 - 0.5) * 0.16;
  const postureBiasPitch = (r2 - 0.5) * 0.06;

  // =========================================================================
  // PELVIS & LOWER BODY (anchored to tier floor y=0, knees bent ~90°)
  // =========================================================================
  const pelvis = addShell(root, geos.pelvis);
  pelvis.position.set(0, 0.54, -0.06);

  // Feet contact shadows on tier floor
  for (const sx of [-1, 1]) {
    const hipPos = new THREE.Vector3(sx * 0.105, 0.55, -0.08);
    const kneePos = new THREE.Vector3(sx * 0.115, 0.49, 0.335);
    const anklePos = new THREE.Vector3(sx * 0.115, 0.09, 0.36);
    const footPos = new THREE.Vector3(sx * 0.115, 0.0, 0.425);

    // Thigh shell aligned hip -> knee
    const thigh = addShell(root, geos.thigh);
    alignLimb(thigh, hipPos, kneePos, 0.42);

    // Exposed dark rotary knee actuator + curved white kneecap
    const kneeJoint = new THREE.Mesh(geos.kneeActuator, materials.robotActuator);
    kneeJoint.position.copy(kneePos);
    root.add(kneeJoint);

    const kCap = addShell(root, geos.kneeCap, false);
    kCap.position.set(kneePos.x, kneePos.y, kneePos.z + 0.036);

    // Shin shell aligned knee -> ankle
    const shin = addShell(root, geos.shin);
    alignLimb(shin, kneePos, anklePos, 0.405);

    // Ankle actuator + sculpted anatomical foot planted squarely on tier floor
    const ankleJoint = new THREE.Mesh(geos.ankleActuator, materials.robotActuator);
    ankleJoint.position.copy(anklePos);
    root.add(ankleJoint);

    const foot = addShell(root, geos.foot);
    foot.position.copy(footPos);
    foot.rotation.y = sx * 0.06;
  }

  // =========================================================================
  // SPINE, WAIST, SCULPTED CHEST & NECK/HELMET/VISOR
  // =========================================================================
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.60, -0.06);
  spinePivot.rotation.x = 0.09 + postureBiasPitch * 0.35; // 4-8° natural forward lean
  root.add(spinePivot);

  // Narrow ribbed mechanical waist
  const waist = new THREE.Mesh(geos.waist, materials.robotFlexJoint);
  waist.position.set(0, 0.0, 0);
  waist.castShadow = true;
  spinePivot.add(waist);

  // Chest assembly (animated for subtle breathing)
  const chestAssembly = new THREE.Group();
  chestAssembly.position.set(0, 0.33, 0.015);
  spinePivot.add(chestAssembly);

  addShell(chestAssembly, geos.chestShell);

  const collar = new THREE.Mesh(geos.collarSeam, materials.robotActuator);
  chestAssembly.add(collar);

  // Neck + Sculpted Helmet + Glossy Black Visor + Curved Emissive Rim Strip
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.195, 0.01);
  neckPivot.rotation.y = postureBiasYaw;
  chestAssembly.add(neckPivot);

  const neckMesh = new THREE.Mesh(geos.neck, materials.robotActuator);
  neckPivot.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.215, 0.015); // ~1.34m above tier floor
  neckPivot.add(headGroup);

  addShell(headGroup, geos.helmet);

  const visorMesh = new THREE.Mesh(geos.visor, materials.robotVisor);
  headGroup.add(visorMesh);

  const rimMesh = new THREE.Mesh(
    geos.visorRim,
    materials.statusRimMaterials.active
  );
  rimMesh.layers.enable(BLOOM_LAYER);
  headGroup.add(rimMesh);

  // =========================================================================
  // LEFT ARM (resting naturally on left thigh)
  // =========================================================================
  const leftShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(-0.225, 0.125, -0.005);
  chestAssembly.add(leftShoulderPivot);

  const lSocket = new THREE.Mesh(geos.shoulderSocket, materials.robotActuator);
  leftShoulderPivot.add(lSocket);
  const lCap = addShell(leftShoulderPivot, geos.shoulderCap);
  lCap.position.set(-0.025, 0.01, 0);

  const lElbowLocal = new THREE.Vector3(-0.055, -0.255, 0.065);
  const lWristLocal = new THREE.Vector3(0.065, -0.355, 0.275);

  const lUpper = addShell(leftShoulderPivot, geos.upperArm);
  alignLimb(lUpper, new THREE.Vector3(0, 0, 0), lElbowLocal, 0.275);

  const lElbowJoint = new THREE.Mesh(geos.elbowActuator, materials.robotActuator);
  lElbowJoint.position.copy(lElbowLocal);
  leftShoulderPivot.add(lElbowJoint);

  const lForearm = addShell(leftShoulderPivot, geos.forearm);
  alignLimb(lForearm, lElbowLocal, lWristLocal, 0.255);

  const lHandGroup = new THREE.Group();
  lHandGroup.position.copy(lWristLocal);
  lHandGroup.rotation.set(1.25, 0.15, -0.22);
  addShell(lHandGroup, geos.handPalm, false);
  const lFingers = new THREE.Mesh(geos.handFingers, materials.robotActuator);
  lHandGroup.add(lFingers);
  leftShoulderPivot.add(lHandGroup);

  // =========================================================================
  // RIGHT ARM (articulated pivot for juror voting hand-raise animation)
  // =========================================================================
  const rightShoulderPivot = new THREE.Group();
  rightShoulderPivot.position.set(0.225, 0.125, -0.005);
  chestAssembly.add(rightShoulderPivot);

  const rSocket = new THREE.Mesh(geos.shoulderSocket, materials.robotActuator);
  rightShoulderPivot.add(rSocket);
  const rCap = addShell(rightShoulderPivot, geos.shoulderCap);
  rCap.position.set(0.025, 0.01, 0);

  const rElbowLocal = new THREE.Vector3(0.055, -0.255, 0.065);
  const rUpper = addShell(rightShoulderPivot, geos.upperArm);
  alignLimb(rUpper, new THREE.Vector3(0, 0, 0), rElbowLocal, 0.275);

  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.copy(rElbowLocal);
  rightShoulderPivot.add(rightElbowPivot);

  const rElbowJoint = new THREE.Mesh(geos.elbowActuator, materials.robotActuator);
  rightElbowPivot.add(rElbowJoint);

  const rWristRel = new THREE.Vector3(-0.12, -0.10, 0.21);
  const rForearm = addShell(rightElbowPivot, geos.forearm);
  alignLimb(rForearm, new THREE.Vector3(0, 0, 0), rWristRel, 0.255);

  const rHandGroup = new THREE.Group();
  rHandGroup.position.copy(rWristRel);
  rHandGroup.rotation.set(1.25, -0.15, 0.22);
  addShell(rHandGroup, geos.handPalm, false);
  const rFingers = new THREE.Mesh(geos.handFingers, materials.robotActuator);
  rHandGroup.add(rFingers);
  rightElbowPivot.add(rHandGroup);

  // =========================================================================
  // INVISIBLE RAYCAST HIT PROXY
  // =========================================================================
  const hitMesh = new THREE.Mesh(geos.hitProxy, hitMaterial);
  hitMesh.userData.seatIndex = slot.seatIndex;
  hitMesh.userData.agentId = `prover-${String(slot.seatIndex + 1).padStart(3, '0')}`;
  root.add(hitMesh);

  root.visible = slot.defaultVisible;

  return {
    seatIndex: slot.seatIndex,
    slot,
    root,
    spinePivot,
    chestAssembly,
    neckPivot,
    rightShoulderPivot,
    rightElbowPivot,
    rimMesh,
    shellMeshes,
    hitMesh,
    phase: slot.seatIndex * 0.73 + r1 * Math.PI * 2,
    postureBiasYaw,
    postureBiasPitch,
    agentId: `prover-${String(slot.seatIndex + 1).padStart(3, '0')}`,
    status: 'active',
    raisingHand: false,
    handRaiseAmount: 0,
    expelFlashUntil: 0,
    dimmed: false,
  };
}

export function createRobotPopulation(
  seatSlots: readonly SeatSlot[],
  materials: MaterialRegistry
): RobotPopulation {
  const group = new THREE.Group();
  group.name = 'optimus-robot-population';

  const geos = createOptimusGeometrySet();
  const hitMaterial = new THREE.MeshBasicMaterial({
    visible: false,
  });

  const rigs: RobotRig[] = [];
  const pickableMeshes: THREE.Object3D[] = [];
  const rigBySeat = new Map<number, RobotRig>();
  const rigByAgentId = new Map<string, RobotRig>();

  for (const slot of seatSlots) {
    const rig = buildRobotRig(slot, geos, materials, hitMaterial);
    rigs.push(rig);
    rigBySeat.set(slot.seatIndex, rig);
    rigByAgentId.set(rig.agentId, rig);
    pickableMeshes.push(rig.hitMesh);
    group.add(rig.root);
  }

  let clockElapsed = 0;

  const setShellDimmed = (rig: RobotRig, dimmed: boolean) => {
    if (rig.dimmed === dimmed) return;
    rig.dimmed = dimmed;
    const mat = dimmed ? materials.robotShellDimmed : materials.robotShell;
    for (const m of rig.shellMeshes) {
      m.material = mat;
    }
  };

  /**
   * Synchronizes visible robot statuses, raised hands, and dynamic promotion
   * of any omitted seat needed for active governance (jurors, selected agent,
   * enforcement target, or public audit/expulsion).
   * Strictly uses public `visualStatus` and revealed ballots only!
   */
  const syncState = (
    state: SimulationState,
    selectedAgentId: string | null
  ) => {
    const mustShowSeats = new Set<number>();
    const raisingSeats = new Set<number>();

    // Collect seats that must be visible for active public governance
    const prop = state.activeProposal;
    if (prop) {
      for (const j of prop.jurors) {
        if (j.seatIndex !== null) {
          mustShowSeats.add(j.seatIndex);
          if (j.revealed && j.vote === 'YES') {
            raisingSeats.add(j.seatIndex);
          }
        }
      }
      if (prop.targetAgentId) {
        const t = state.agents.find((a) => a.id === prop.targetAgentId);
        if (t && t.seatIndex !== null) mustShowSeats.add(t.seatIndex);
      }
    }

    if (state.lastEnforcement?.targetSeatIndex != null) {
      mustShowSeats.add(state.lastEnforcement.targetSeatIndex);
    }

    if (selectedAgentId) {
      const sel = state.agents.find((a) => a.id === selectedAgentId);
      if (sel && sel.seatIndex !== null) mustShowSeats.add(sel.seatIndex);
    }

    const agentBySeat = new Map<number, AgentRecord>();
    for (const a of state.agents) {
      if (a.seatIndex !== null) {
        agentBySeat.set(a.seatIndex, a);
        if (a.visualStatus !== 'active') {
          mustShowSeats.add(a.seatIndex);
        }
      }
    }

    // Determine visible set targeting 48 representative robots
    const visibleSeats = new Set<number>();
    for (const seat of mustShowSeats) visibleSeats.add(seat);
    for (const slot of seatSlots) {
      if (visibleSeats.size >= DEFAULT_RENDERED_ROBOTS) break;
      if (slot.defaultVisible) visibleSeats.add(slot.seatIndex);
    }
    for (const slot of seatSlots) {
      if (visibleSeats.size >= DEFAULT_RENDERED_ROBOTS) break;
      visibleSeats.add(slot.seatIndex);
    }

    rigByAgentId.clear();

    for (const rig of rigs) {
      const agent = agentBySeat.get(rig.seatIndex);
      if (!agent) {
        rig.root.visible = false;
        continue;
      }

      rig.agentId = agent.id;
      rig.hitMesh.userData.agentId = agent.id;
      rigByAgentId.set(agent.id, rig);

      rig.root.visible = visibleSeats.has(rig.seatIndex);

      const prevStatus = rig.status;
      rig.status = agent.visualStatus;
      rig.raisingHand = raisingSeats.has(rig.seatIndex);

      if (agent.visualStatus === 'expelled' && prevStatus !== 'expelled') {
        rig.expelFlashUntil = clockElapsed + 1.8;
      }

      if (agent.visualStatus === 'expelled') {
        setShellDimmed(rig, clockElapsed > rig.expelFlashUntil);
        rig.rimMesh.material =
          clockElapsed <= rig.expelFlashUntil
            ? materials.statusRimMaterials.expelled
            : materials.statusRimDimmed;
      } else {
        setShellDimmed(rig, false);
        rig.rimMesh.material = materials.statusRimMaterials[agent.visualStatus];
      }
    }
  };

  const update = (elapsed: number, delta: number, reducedMotion: boolean) => {
    clockElapsed = elapsed;
    const dt = Math.min(0.1, delta);

    for (const rig of rigs) {
      if (!rig.root.visible) continue;

      if (rig.status === 'expelled') {
        const flashing = elapsed <= rig.expelFlashUntil;
        setShellDimmed(rig, !flashing);
        rig.rimMesh.material = flashing
          ? materials.statusRimMaterials.expelled
          : materials.statusRimDimmed;
      }

      const targetRaise = rig.raisingHand ? 1 : 0;
      rig.handRaiseAmount +=
        (targetRaise - rig.handRaiseAmount) * (reducedMotion ? 1 : Math.min(1, dt * 6));

      // Right arm hand-raise for juror YES ballots
      rig.rightShoulderPivot.rotation.x = -rig.handRaiseAmount * 1.15;
      rig.rightShoulderPivot.rotation.z = rig.handRaiseAmount * 0.14;
      rig.rightElbowPivot.rotation.x = -rig.handRaiseAmount * 0.62;

      if (reducedMotion) {
        rig.chestAssembly.position.y = 0.33;
        rig.neckPivot.rotation.y = rig.postureBiasYaw;
        rig.neckPivot.rotation.x = rig.status === 'expelled' ? 0.24 : 0.02;
        continue;
      }

      // Subtle breathing (~0.18 Hz, 3mm displacement)
      const breath = Math.sin(elapsed * Math.PI * 2 * 0.18 + rig.phase);
      rig.chestAssembly.position.y = 0.33 + breath * 0.003;

      if (rig.status === 'expelled') {
        rig.spinePivot.rotation.x = 0.22;
        rig.neckPivot.rotation.x = 0.28;
        rig.neckPivot.rotation.y = rig.postureBiasYaw * 0.5;
      } else {
        rig.spinePivot.rotation.x =
          0.09 + rig.postureBiasPitch * 0.35 + breath * 0.008;
        // Subtle attentive head scanning toward the Table / Speaker
        const scan = Math.sin(elapsed * 0.32 + rig.phase * 1.7) * 0.09;
        rig.neckPivot.rotation.y = rig.postureBiasYaw + scan;
        rig.neckPivot.rotation.x =
          0.02 + Math.sin(elapsed * 0.21 + rig.phase) * 0.03;
      }
    }
  };

  const getSeatWorldPosition = (seatIndex: number): THREE.Vector3 | null => {
    const rig = rigBySeat.get(seatIndex);
    if (!rig) return null;
    return rig.slot.position.clone();
  };

  const getAgentHeadWorldPosition = (agentId: string): THREE.Vector3 | null => {
    const rig = rigByAgentId.get(agentId);
    if (!rig || !rig.root.visible) return null;
    const out = new THREE.Vector3(0, 1.48, 0.04);
    rig.root.localToWorld(out);
    return out;
  };

  const triggerExpelFlash = (seatIndex: number) => {
    const rig = rigBySeat.get(seatIndex);
    if (!rig) return;
    rig.expelFlashUntil = clockElapsed + 2.0;
    rig.rimMesh.material = materials.statusRimMaterials.expelled;
    setShellDimmed(rig, false);
  };

  return {
    group,
    pickableMeshes,
    syncState,
    update,
    getSeatWorldPosition,
    getAgentHeadWorldPosition,
    triggerExpelFlash,
    dispose() {
      geos.dispose();
      hitMaterial.dispose();
    },
  };
}
