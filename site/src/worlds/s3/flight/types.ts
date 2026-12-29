export type Size = 4 | 8 | 16 | 128;
export type Depth = 0 | 1 | 2;

export interface Vec {
  x: number;
  y: number;
}

export interface Bird {
  id: number;
  p: Vec;
  v: Vec;
  depth: Depth;
  phase: number;
  omega: number;
  roll: number;
  seen: number;
  receivedAt: number;
  hop: number;
  parent: number | null;
}

export interface Call {
  id: number;
  source: number;
  heading: Vec;
  start: number;
}

export interface Delivery {
  callId: number;
  from: number;
  to: number;
  tick: number;
  hop: number;
  origin: Vec;
  destination: Vec;
}

export interface Settings {
  size: Size;
  comms: boolean;
  follow: boolean;
  paused: boolean;
  reducedMotion: boolean;
}

export interface Readout {
  focalId: number;
  neighbors: number;
  reached: number | null;
  maxHop: number | null;
  alignment: number;
}

export interface FlightController {
  configure(next: Settings): void;
  select(id: number): void;
  cycle(delta: -1 | 1): void;
  emit(): void;
  destroy(): void;
}

export interface FlightOptions {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  seed: number;
  initial: Settings;
  report(value: Readonly<Readout>): void;
  announce(text: string): void;
}

export type MountFlight = (options: FlightOptions) => FlightController;

export interface FlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PulseRing {
  callId: number;
  x: number;
  y: number;
  startTick: number;
  isOrigin: boolean;
  maxR: number;
  regionKey: number;
}

export interface SignalArc {
  callId: number;
  from: number;
  to: number;
  origin: Vec;
  destination: Vec;
  createdTick: number;
  regionKey: number;
}

export interface SteeringInput {
  /** World-space pointer position (focal plane) when hovering or dragging. */
  pointerWorld: Vec | null;
  pointerMode: 'none' | 'hover' | 'drag';
  /** 0..1 smooth fadeout weight for pointer steering. */
  pointerWeight: number;
  /** Temporary tap target in world coords. */
  tapTarget: Vec | null;
  tapRemainingSec: number;
  /** Normalized keyboard heading vector when canvas focused. */
  keyHeading: Vec | null;
  keyBoost: boolean;
}

export interface ProjectedBird {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: Depth;
  span: number;
  phase: number;
  glideAmp: number;
  roll: number;
  isFocal: boolean;
  seen: number;
  receivedAt: number;
  hop: number;
  parent: number | null;
}
