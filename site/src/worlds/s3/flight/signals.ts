import type { Bird, Call, Delivery, PulseRing, SignalArc, Vec } from './types';

export const PULSE_TICKS = 24;
export const RELAY_DELAY_TICKS = 6;
export const ARC_FADE_TICKS = 15; // ~240ms at 60Hz
export const MAX_VISIBLE_PULSES = 6;
export const MAX_VISIBLE_ARCS = 18;

export interface PendingBroadcast {
  callId: number;
  senderId: number;
  tick: number;
}

export interface SignalState {
  nextCallId: number;
  activeCall: Call | null;
  deliveries: Delivery[];
  pendingBroadcasts: PendingBroadcast[];
  pulses: PulseRing[];
  arcs: SignalArc[];
  reached: number | null;
  maxHop: number | null;
  waveActive: boolean;
  /** Remaining ticks to fade residual visuals when Comms turns off (200ms ~ 12 ticks). */
  residueFadeTicks: number;
  /** Static parent edges recorded in paused/reduced-motion mode. */
  staticEdges: { from: number; to: number; origin: Vec; destination: Vec; hop: number }[];
}

export function createSignalState(): SignalState {
  return {
    nextCallId: 0,
    activeCall: null,
    deliveries: [],
    pendingBroadcasts: [],
    pulses: [],
    arcs: [],
    reached: null,
    maxHop: null,
    waveActive: false,
    residueFadeTicks: 0,
    staticEdges: [],
  };
}

function unitVec(v: Vec): Vec {
  const len = Math.hypot(v.x, v.y);
  if (len < 1e-8) return { x: 1, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

function regionKeyFor(p: Vec): number {
  const gx = Math.floor(p.x / 120);
  const gy = Math.floor(p.y / 120);
  return ((gx & 0xffff) << 16) ^ (gy & 0xffff);
}

function addPulseVisual(state: SignalState, pulse: PulseRing): void {
  if (pulse.isOrigin) {
    state.pulses.unshift(pulse);
  } else {
    state.pulses.push(pulse);
  }
  if (state.pulses.length > MAX_VISIBLE_PULSES) {
    // Keep origin pulses and distinct regions where possible
    const seenRegions = new Set<number>();
    const kept: PulseRing[] = [];
    for (const p of state.pulses) {
      if (p.isOrigin) {
        kept.push(p);
        seenRegions.add(p.regionKey);
      }
    }
    for (const p of state.pulses) {
      if (kept.length >= MAX_VISIBLE_PULSES) break;
      if (!p.isOrigin && !seenRegions.has(p.regionKey)) {
        kept.push(p);
        seenRegions.add(p.regionKey);
      }
    }
    for (const p of state.pulses) {
      if (kept.length >= MAX_VISIBLE_PULSES) break;
      if (!kept.includes(p)) kept.push(p);
    }
    state.pulses = kept.slice(0, MAX_VISIBLE_PULSES);
  }
}

function addArcVisual(state: SignalState, arc: SignalArc): void {
  state.arcs.push(arc);
  if (state.arcs.length > MAX_VISIBLE_ARCS) {
    const seenRegions = new Set<number>();
    const kept: SignalArc[] = [];
    // Prioritize newest and distinct regions
    for (let i = state.arcs.length - 1; i >= 0; i--) {
      const a = state.arcs[i];
      if (!seenRegions.has(a.regionKey)) {
        kept.push(a);
        seenRegions.add(a.regionKey);
        if (kept.length >= MAX_VISIBLE_ARCS) break;
      }
    }
    if (kept.length < MAX_VISIBLE_ARCS) {
      for (let i = state.arcs.length - 1; i >= 0; i--) {
        const a = state.arcs[i];
        if (!kept.includes(a)) {
          kept.push(a);
          if (kept.length >= MAX_VISIBLE_ARCS) break;
        }
      }
    }
    kept.reverse();
    state.arcs = kept;
  }
}

export function clearBirdSignalMarks(birds: Bird[]): void {
  for (let i = 0; i < birds.length; i++) {
    const b = birds[i];
    b.seen = 0;
    b.receivedAt = -1;
    b.hop = -1;
    b.parent = null;
  }
}

export function cancelWave(
  state: SignalState,
  birds: Bird[],
  opts: { clearReadout: boolean; fadeResidue?: boolean }
): void {
  state.deliveries.length = 0;
  state.pendingBroadcasts.length = 0;
  state.activeCall = null;
  state.waveActive = false;
  state.staticEdges.length = 0;
  clearBirdSignalMarks(birds);

  if (opts.clearReadout) {
    state.reached = null;
    state.maxHop = null;
  }
  if (opts.fadeResidue) {
    state.residueFadeTicks = 12; // ~200ms at 60Hz
  } else {
    state.pulses.length = 0;
    state.arcs.length = 0;
    state.residueFadeTicks = 0;
  }
}

function broadcastFromSender(
  state: SignalState,
  birds: readonly Bird[],
  sender: Bird,
  callId: number,
  R: number,
  currentTick: number,
  isOrigin: boolean
): void {
  const r2 = R * R + 1e-6;
  if (!isOrigin) {
    addPulseVisual(state, {
      callId,
      x: sender.p.x,
      y: sender.p.y,
      startTick: currentTick,
      isOrigin: false,
      maxR: R,
      regionKey: regionKeyFor(sender.p),
    });
  }

  for (let i = 0; i < birds.length; i++) {
    const target = birds[i];
    if (target.id === sender.id) continue;
    const dx = target.p.x - sender.p.x;
    const dy = target.p.y - sender.p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= r2) {
      const d = Math.sqrt(d2);
      const delay = Math.max(1, Math.ceil((PULSE_TICKS * d) / Math.max(1e-6, R)));
      state.deliveries.push({
        callId,
        from: sender.id,
        to: target.id,
        tick: currentTick + delay,
        hop: sender.hop + 1,
        origin: { x: sender.p.x, y: sender.p.y },
        destination: { x: target.p.x, y: target.p.y },
      });
    }
  }
}

export function emitCall(
  state: SignalState,
  birds: Bird[],
  focalId: number,
  R: number,
  currentTick: number,
  comms: boolean
): Call | null {
  const source = birds.find((b) => b.id === focalId);
  if (!source) return null;

  // Fresh call replaces pending work, marks, and steering memory
  state.deliveries.length = 0;
  state.pendingBroadcasts.length = 0;
  state.pulses.length = 0;
  state.arcs.length = 0;
  state.staticEdges.length = 0;
  state.residueFadeTicks = 0;
  clearBirdSignalMarks(birds);

  const callId = ++state.nextCallId;
  const call: Call = {
    id: callId,
    source: source.id,
    heading: unitVec(source.v),
    start: currentTick,
  };
  state.activeCall = call;

  source.seen = callId;
  source.receivedAt = currentTick;
  source.hop = 0;
  source.parent = null;

  state.reached = 1;
  state.maxHop = 0;

  addPulseVisual(state, {
    callId,
    x: source.p.x,
    y: source.p.y,
    startTick: currentTick,
    isOrigin: true,
    maxR: R,
    regionKey: regionKeyFor(source.p),
  });

  if (!comms) {
    // Comms Off schedules ZERO deliveries, so reach stays 1/N
    state.waveActive = false;
    return call;
  }

  broadcastFromSender(state, birds, source, callId, R, currentTick, true);
  state.waveActive =
    state.deliveries.length > 0 || state.pendingBroadcasts.length > 0;
  return call;
}

export interface SignalStepResult {
  waveCompleted: boolean;
  deliveredCount: number;
}

export function stepSignals(
  state: SignalState,
  birds: Bird[],
  R: number,
  currentTick: number,
  comms: boolean
): SignalStepResult {
  // Prune expired pulses & arcs
  if (state.residueFadeTicks > 0) {
    state.residueFadeTicks--;
    if (state.residueFadeTicks === 0) {
      state.pulses.length = 0;
      state.arcs.length = 0;
    }
  } else {
    if (state.pulses.length > 0) {
      state.pulses = state.pulses.filter(
        (p) => currentTick - p.startTick < PULSE_TICKS
      );
    }
    if (state.arcs.length > 0) {
      state.arcs = state.arcs.filter(
        (a) => currentTick - a.createdTick < ARC_FADE_TICKS
      );
    }
  }

  const call = state.activeCall;
  if (!call || !comms) {
    return { waveCompleted: false, deliveredCount: 0 };
  }

  const wasActive = state.waveActive;
  let deliveredCount = 0;

  // Build quick ID -> Bird map (never treat ID as array index)
  const byId = new Map<number, Bird>();
  for (let i = 0; i < birds.length; i++) {
    byId.set(birds[i].id, birds[i]);
  }

  // 1. Process due deliveries ordered by (tick, hop, sender ID, target ID)
  const due: Delivery[] = [];
  const remainingDeliveries: Delivery[] = [];
  for (let i = 0; i < state.deliveries.length; i++) {
    const d = state.deliveries[i];
    if (d.callId !== call.id) continue;
    if (d.tick <= currentTick) {
      due.push(d);
    } else {
      remainingDeliveries.push(d);
    }
  }
  state.deliveries = remainingDeliveries;

  if (due.length > 1) {
    due.sort(
      (a, b) =>
        a.tick - b.tick ||
        a.hop - b.hop ||
        a.from - b.from ||
        a.to - b.to
    );
  }

  for (let i = 0; i < due.length; i++) {
    const ev = due[i];
    if (ev.callId !== call.id || !comms) continue;
    const target = byId.get(ev.to);
    if (!target) continue;
    if (target.seen === call.id) continue; // First arrival wins

    target.seen = call.id;
    target.receivedAt = currentTick;
    target.hop = ev.hop;
    target.parent = ev.from;
    deliveredCount++;

    state.reached = (state.reached ?? 1) + 1;
    state.maxHop = Math.max(state.maxHop ?? 0, ev.hop);

    addArcVisual(state, {
      callId: call.id,
      from: ev.from,
      to: ev.to,
      origin: ev.origin,
      destination: ev.destination,
      createdTick: currentTick,
      regionKey: regionKeyFor(ev.destination),
    });

    // Schedule relay broadcast after 6 ticks
    state.pendingBroadcasts.push({
      callId: call.id,
      senderId: target.id,
      tick: currentTick + RELAY_DELAY_TICKS,
    });
  }

  // 2. Process due relay broadcasts AFTER all due receipts
  const dueBroadcasts: PendingBroadcast[] = [];
  const remainingBroadcasts: PendingBroadcast[] = [];
  for (let i = 0; i < state.pendingBroadcasts.length; i++) {
    const pb = state.pendingBroadcasts[i];
    if (pb.callId !== call.id) continue;
    if (pb.tick <= currentTick) {
      dueBroadcasts.push(pb);
    } else {
      remainingBroadcasts.push(pb);
    }
  }
  state.pendingBroadcasts = remainingBroadcasts;

  if (dueBroadcasts.length > 1) {
    dueBroadcasts.sort((a, b) => a.tick - b.tick || a.senderId - b.senderId);
  }

  for (let i = 0; i < dueBroadcasts.length; i++) {
    const pb = dueBroadcasts[i];
    const sender = byId.get(pb.senderId);
    if (!sender || sender.seen !== call.id) continue;
    broadcastFromSender(state, birds, sender, call.id, R, currentTick, false);
  }

  state.waveActive =
    state.deliveries.length > 0 || state.pendingBroadcasts.length > 0;

  return {
    waveCompleted: wasActive && !state.waveActive,
    deliveredCount,
  };
}

/**
 * Runs a signal call to completion against frozen bird positions
 * (used in reduced-motion / paused mode).
 */
export function runStaticWave(
  state: SignalState,
  birds: Bird[],
  focalId: number,
  R: number,
  startTick: number,
  comms: boolean
): void {
  const call = emitCall(state, birds, focalId, R, startTick, comms);
  if (!call || !comms) return;

  let t = startTick;
  const maxSteps = 4000;
  while (state.waveActive && t - startTick < maxSteps) {
    t++;
    stepSignals(state, birds, R, t, true);
  }

  // Build static parent tree from resulting parent pointers
  const byId = new Map<number, Bird>();
  for (const b of birds) byId.set(b.id, b);

  state.staticEdges.length = 0;
  for (const b of birds) {
    if (b.seen === call.id && b.parent !== null) {
      const parent = byId.get(b.parent);
      if (parent) {
        state.staticEdges.push({
          from: parent.id,
          to: b.id,
          origin: { x: parent.p.x, y: parent.p.y },
          destination: { x: b.p.x, y: b.p.y },
          hop: b.hop,
        });
      }
    }
  }
}
