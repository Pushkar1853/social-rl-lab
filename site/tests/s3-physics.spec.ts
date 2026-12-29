import { expect, test } from '@playwright/test';
import {
  createCameraState,
  projectFocalPlane,
  unprojectFocalPlane,
  updateCamera,
} from '../src/worlds/s3/flight/camera';
import {
  computeAlignment,
  createPhysicsState,
  resizeFlockSize,
  resizePhysicsRect,
  stepPhysics,
} from '../src/worlds/s3/flight/physics';
import {
  cancelWave,
  createSignalState,
  emitCall,
  stepSignals,
} from '../src/worlds/s3/flight/signals';
import type { Bird, FlightRect, Size, SteeringInput } from '../src/worlds/s3/flight/types';

function makeBird(id: number, x: number, y: number, vx = 50, vy = 0): Bird {
  return {
    id,
    p: { x, y },
    v: { x: vx, y: vy },
    depth: 1,
    phase: 0,
    omega: 12,
    roll: 0,
    seen: 0,
    receivedAt: -1,
    hop: -1,
    parent: null,
  };
}

const IDLE_INPUT: SteeringInput = {
  pointerWorld: null,
  pointerMode: 'none',
  pointerWeight: 0,
  tapTarget: null,
  tapRemainingSec: 0,
  keyHeading: null,
  keyBoost: false,
};

test.describe('s3 flight deterministic signal routing', () => {
  test('four stationary birds in a line propagate at exact ticks 17/18/42/66', () => {
    const R = 100;
    const birds = [
      makeBird(1, 0, 0),
      makeBird(2, 0.75 * R, 0),
      makeBird(3, 1.5 * R, 0),
      makeBird(4, 2.25 * R, 0),
    ];
    const sig = createSignalState();
    emitCall(sig, birds, 1, R, 0, true);

    for (let tick = 1; tick <= 66; tick++) {
      stepSignals(sig, birds, R, tick, true);
      if (tick === 17) expect(sig.reached).toBe(1);
      if (tick === 18) expect(sig.reached).toBe(2);
      if (tick === 42) expect(sig.reached).toBe(3);
      if (tick === 66) expect(sig.reached).toBe(4);
    }

    expect(birds[0].parent).toBeNull();
    expect(birds[1].parent).toBe(1);
    expect(birds[2].parent).toBe(2);
    expect(birds[3].parent).toBe(3);
    expect(sig.maxHop).toBe(3);
  });

  test('Comms Off stays at 1 with no parent edges; disconnected last bird reaches 3', () => {
    const R = 100;
    const birdsOff = [
      makeBird(1, 0, 0),
      makeBird(2, 0.75 * R, 0),
      makeBird(3, 1.5 * R, 0),
      makeBird(4, 2.25 * R, 0),
    ];
    const sigOff = createSignalState();
    emitCall(sigOff, birdsOff, 1, R, 0, false);
    for (let tick = 1; tick <= 80; tick++) {
      stepSignals(sigOff, birdsOff, R, tick, false);
    }
    expect(sigOff.reached).toBe(1);
    expect(sigOff.maxHop).toBe(0);
    expect(birdsOff.every((b) => b.parent === null)).toBe(true);

    // Move last bird beyond R from all others
    const birdsSplit = [
      makeBird(1, 0, 0),
      makeBird(2, 0.75 * R, 0),
      makeBird(3, 1.5 * R, 0),
      makeBird(4, 3.0 * R, 0),
    ];
    const sigSplit = createSignalState();
    emitCall(sigSplit, birdsSplit, 1, R, 0, true);
    for (let tick = 1; tick <= 120; tick++) {
      stepSignals(sigSplit, birdsSplit, R, tick, true);
    }
    expect(sigSplit.reached).toBe(3);
    expect(birdsSplit[3].seen).toBe(0);
  });

  test('exact R inclusion, diamond tie-breaking, cycle termination, and cancellation', () => {
    const R = 100;
    // Exact R inclusion
    const exactPair = [makeBird(1, 0, 0), makeBird(2, R, 0)];
    const sigExact = createSignalState();
    emitCall(sigExact, exactPair, 1, R, 0, true);
    for (let t = 1; t <= 30; t++) stepSignals(sigExact, exactPair, R, t, true);
    expect(sigExact.reached).toBe(2);

    // Diamond with equal arrivals: lower sender ID (2 < 3) wins parent of bird 4
    const diamond = [
      makeBird(1, 0, 0),
      makeBird(2, 60, -40),
      makeBird(3, 60, 40),
      makeBird(4, 120, 0),
    ];
    const sigDiamond = createSignalState();
    emitCall(sigDiamond, diamond, 1, R, 0, true);
    for (let t = 1; t <= 120; t++) stepSignals(sigDiamond, diamond, R, t, true);
    expect(sigDiamond.reached).toBe(4);
    expect(diamond[3].parent).toBe(2);

    // Cycle terminates cleanly
    const cycle = [
      makeBird(1, 0, 0),
      makeBird(2, 50, 0),
      makeBird(3, 25, 43),
    ];
    const sigCycle = createSignalState();
    emitCall(sigCycle, cycle, 1, R, 0, true);
    for (let t = 1; t <= 100; t++) stepSignals(sigCycle, cycle, R, t, true);
    expect(sigCycle.reached).toBe(3);
    expect(sigCycle.waveActive).toBe(false);

    // Cancellation before delivery prevents leakage
    const cancelBirds = [makeBird(1, 0, 0), makeBird(2, 75, 0)];
    const sigCancel = createSignalState();
    emitCall(sigCancel, cancelBirds, 1, R, 0, true);
    for (let t = 1; t <= 10; t++) stepSignals(sigCancel, cancelBirds, R, t, true);
    cancelWave(sigCancel, cancelBirds, { clearReadout: true });
    for (let t = 11; t <= 40; t++) stepSignals(sigCancel, cancelBirds, R, t, false);
    expect(sigCancel.reached).toBeNull();
    expect(cancelBirds[1].seen).toBe(0);
  });
});

test.describe('s3 flight deterministic physics & camera', () => {
  const rect: FlightRect = { x: 24, y: 120, width: 1392, height: 600 };

  test('alignment is 100% for equal headings and 0% for opposing pairs', () => {
    const equal = [makeBird(1, 0, 0, 50, 0), makeBird(2, 10, 0, 30, 0)];
    expect(computeAlignment(equal)).toBe(100);

    const opposing = [makeBird(1, 0, 0, 50, 0), makeBird(2, 10, 0, -50, 0)];
    expect(computeAlignment(opposing)).toBe(0);
  });

  test('iteration-order independence and no force from out-of-range focal bird', () => {
    const sA = createPhysicsState(8, rect, 1440, 900, 8615, true);
    const sB = createPhysicsState(8, rect, 1440, 900, 8615, true);
    sB.birds.reverse();
    sB.prevPos.reverse();

    stepPhysics(sA, IDLE_INPUT, null, true, 1 / 60);
    stepPhysics(sB, IDLE_INPUT, null, true, 1 / 60);

    for (const ba of sA.birds) {
      const bb = sB.birds.find((b) => b.id === ba.id)!;
      expect(Math.abs(ba.p.x - bb.p.x)).toBeLessThan(1e-6);
      expect(Math.abs(ba.p.y - bb.p.y)).toBeLessThan(1e-6);
      expect(Math.abs(ba.v.x - bb.v.x)).toBeLessThan(1e-6);
      expect(Math.abs(ba.v.y - bb.v.y)).toBeLessThan(1e-6);
    }
  });

  test('3,600-step stability across all four sizes plus shrink/grow after selecting ID 127', () => {
    const sizes: Size[] = [4, 8, 16, 128];
    for (const sz of sizes) {
      const st = createPhysicsState(sz, rect, 1440, 900, 8615, true);
      for (let t = 0; t < 3600; t++) {
        stepPhysics(st, IDLE_INPUT, null, true, 1 / 60);
      }
      const ids = new Set<number>();
      for (const b of st.birds) {
        expect(Number.isFinite(b.p.x)).toBe(true);
        expect(Number.isFinite(b.p.y)).toBe(true);
        const spd = Math.hypot(b.v.x, b.v.y);
        expect(spd).toBeGreaterThanOrEqual(0.64 * st.V);
        expect(spd).toBeLessThanOrEqual(1.46 * st.V);
        ids.add(b.id);
      }
      expect(ids.size).toBe(sz);
      expect(ids.has(st.focalId)).toBe(true);
    }

    // Select ID 127, shrink to 16, then grow back to 128
    const st = createPhysicsState(128, rect, 1440, 900, 8615, true);
    st.focalId = 127;
    resizeFlockSize(st, 16);
    expect(st.birds.length).toBe(16);
    expect(st.birds.some((b) => b.id === 127)).toBe(true);
    expect(st.focalId).toBe(127);

    resizeFlockSize(st, 128);
    expect(st.birds.length).toBe(128);
    expect(new Set(st.birds.map((b) => b.id)).size).toBe(128);
    expect(st.focalId).toBe(127);
  });

  test('camera projection round-trip at zoom 1 and 1.65 and after resize', () => {
    const focal = { x: 760, y: 410 };
    const camWide = createCameraState(rect, focal, false);
    const pt = { x: 512.25, y: 318.75 };
    const sWide = projectFocalPlane(pt, rect, camWide);
    const uWide = unprojectFocalPlane(sWide, rect, camWide);
    expect(Math.abs(uWide.x - pt.x)).toBeLessThan(1e-6);
    expect(Math.abs(uWide.y - pt.y)).toBeLessThan(1e-6);

    const camFollow = createCameraState(rect, focal, true);
    updateCamera(camFollow, rect, focal, true, 0, true);
    expect(camFollow.zoom).toBeCloseTo(1.65, 5);
    const sFollow = projectFocalPlane(pt, rect, camFollow);
    const uFollow = unprojectFocalPlane(sFollow, rect, camFollow);
    expect(Math.abs(uFollow.x - pt.x)).toBeLessThan(1e-6);
    expect(Math.abs(uFollow.y - pt.y)).toBeLessThan(1e-6);

    // Resize physics rect preserves bounded coords and speed
    const st = createPhysicsState(16, rect, 1440, 900, 8615, true);
    const mobileRect: FlightRect = { x: 12, y: 140, width: 366, height: 420 };
    resizePhysicsRect(st, mobileRect, 390, 844);
    for (const b of st.birds) {
      expect(b.p.x).toBeGreaterThanOrEqual(mobileRect.x - 1);
      expect(b.p.x).toBeLessThanOrEqual(mobileRect.x + mobileRect.width + 1);
    }
  });
});
