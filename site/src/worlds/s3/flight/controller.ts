import {
  computeBirdSpan,
  readPaletteFromElement,
  type Palette,
} from './birds';
import {
  createCameraState,
  pickProjectedBird,
  projectPoint,
  unprojectFocalPlane,
  updateCamera,
  type CameraState,
} from './camera';
import { bindFlightInput, type InputBinding } from './input';
import {
  computeAlignment,
  computeGlideAmplitude,
  createPhysicsState,
  getFocalNeighborCount,
  resizeFlockSize,
  resizePhysicsRect,
  stepPhysics,
  type PhysicsState,
} from './physics';
import { createRenderCache, renderFlightFrame } from './render';
import {
  cancelWave,
  createSignalState,
  emitCall,
  runStaticWave,
  stepSignals,
  type SignalState,
} from './signals';
import type {
  FlightController,
  FlightOptions,
  FlightRect,
  ProjectedBird,
  Readout,
  Settings,
  Vec,
} from './types';

const FIXED_DT = 1 / 60;
const MAX_FRAME_ELAPSED_MS = 80;
const MAX_STEPS_PER_FRAME = 4;
const REPORT_INTERVAL_MS = 200; // 5Hz

function formatId(id: number): string {
  return String(id).padStart(3, '0');
}

function measureFlightRect(
  stage: HTMLElement,
  canvas: HTMLCanvasElement
): { width: number; height: number; rect: FlightRect } {
  const cw = Math.max(0, Math.round(canvas.clientWidth));
  const ch = Math.max(0, Math.round(canvas.clientHeight));
  if (cw === 0 || ch === 0) {
    return { width: 0, height: 0, rect: { x: 0, y: 0, width: 0, height: 0 } };
  }

  const canvasBox = canvas.getBoundingClientRect();
  const headerEl = stage.querySelector<HTMLElement>('[data-s3-header]');
  const lowerEl = stage.querySelector<HTMLElement>('[data-s3-lower]');

  let topPad = 16;
  if (headerEl) {
    const hb = headerEl.getBoundingClientRect();
    topPad = Math.max(16, Math.round(hb.bottom - canvasBox.top + 16));
  }

  let bottomLimit = ch - 16;
  if (lowerEl) {
    const lb = lowerEl.getBoundingClientRect();
    bottomLimit = Math.min(ch - 16, Math.round(lb.top - canvasBox.top - 16));
  }

  const sidePad = cw < 640 ? 12 : 24;
  const usableH = Math.max(160, bottomLimit - topPad);
  const usableW = Math.max(180, cw - sidePad * 2);

  return {
    width: cw,
    height: ch,
    rect: {
      x: sidePad,
      y: Math.min(topPad, Math.max(16, ch - usableH - 16)),
      width: usableW,
      height: usableH,
    },
  };
}

export function mountFlight(options: FlightOptions): FlightController {
  const { canvas, stage, seed, report, announce } = options;
  let settings: Settings = { ...options.initial };
  let destroyed = false;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    return {
      configure() {},
      select() {},
      cycle() {},
      emit() {},
      destroy() {},
    };
  }

  const palette: Palette = readPaletteFromElement(
    stage.closest<HTMLElement>('.s3-world') ?? stage
  );
  const renderCache = createRenderCache();

  let cssWidth = Math.max(320, Math.round(canvas.clientWidth) || 1280);
  let cssHeight = Math.max(260, Math.round(canvas.clientHeight) || 720);
  let dprCap = 2;
  let showStreaks = true;
  let slowFrames = 0;

  const initialMeasure = measureFlightRect(stage, canvas);
  if (initialMeasure.width > 0 && initialMeasure.height > 0) {
    cssWidth = initialMeasure.width;
    cssHeight = initialMeasure.height;
  }
  const initialRect: FlightRect =
    initialMeasure.rect.width > 0
      ? initialMeasure.rect
      : { x: 24, y: 120, width: cssWidth - 48, height: Math.max(240, cssHeight - 240) };

  const physics: PhysicsState = createPhysicsState(
    settings.size,
    initialRect,
    cssWidth,
    cssHeight,
    seed,
    settings.comms
  );
  const signals: SignalState = createSignalState();

  const initialFocal =
    physics.birds.find((b) => b.id === physics.focalId)?.p ?? {
      x: initialRect.x + initialRect.width * 0.5,
      y: initialRect.y + initialRect.height * 0.5,
    };
  const cam: CameraState = createCameraState(
    physics.rect,
    initialFocal,
    settings.follow
  );

  let projected: ProjectedBird[] = [];
  let focalProjected: ProjectedBird | null = null;
  let lastBackingW = 0;
  let lastBackingH = 0;
  let lastDpr = 0;

  function syncBackingStore(w: number, h: number): boolean {
    if (w <= 0 || h <= 0) return false;
    const rawDpr = window.devicePixelRatio || 1;
    const budgetDpr = Math.sqrt(6_000_000 / Math.max(1, w * h));
    const d = Math.min(rawDpr, dprCap, budgetDpr);
    const bw = Math.max(1, Math.round(w * d));
    const bh = Math.max(1, Math.round(h * d));
    if (bw !== lastBackingW || bh !== lastBackingH || d !== lastDpr) {
      canvas.width = bw;
      canvas.height = bh;
      ctx!.setTransform(bw / w, 0, 0, bh / h, 0, 0);
      lastBackingW = bw;
      lastBackingH = bh;
      lastDpr = d;
      return true;
    }
    return false;
  }

  function buildReadout(): Readout {
    return {
      focalId: physics.focalId,
      neighbors: getFocalNeighborCount(physics),
      reached: signals.reached,
      maxHop: signals.maxHop,
      alignment: computeAlignment(physics.birds),
    };
  }

  let lastReportMs = 0;
  function emitReadout(force: boolean): void {
    const now = performance.now();
    if (!force && now - lastReportMs < REPORT_INTERVAL_MS) return;
    lastReportMs = now;
    report(buildReadout());
  }

  function projectBirds(alpha: number): void {
    const birds = physics.birds;
    const prev = physics.prevPos;
    const n = birds.length;
    if (projected.length !== n) {
      projected = new Array(n);
    }
    focalProjected = null;

    for (let i = 0; i < n; i++) {
      const b = birds[i];
      const pp = prev[i] ?? b.p;
      const ix = pp.x + (b.p.x - pp.x) * alpha;
      const iy = pp.y + (b.p.y - pp.y) * alpha;
      const isFocal = b.id === physics.focalId;
      const screen = projectPoint(
        { x: ix, y: iy },
        b.depth,
        physics.rect,
        cam,
        physics.R,
        isFocal
      );
      const span = computeBirdSpan(
        b.id,
        b.depth,
        isFocal,
        settings.size,
        cssWidth
      );
      const glideAmp = settings.reducedMotion
        ? 0.45
        : computeGlideAmplitude(physics.meta.get(b.id), physics.timeSec);

      const entry: ProjectedBird = {
        id: b.id,
        x: screen.x,
        y: screen.y,
        vx: b.v.x,
        vy: b.v.y,
        depth: b.depth,
        span,
        phase: b.phase,
        glideAmp,
        roll: b.roll,
        isFocal,
        seen: b.seen,
        receivedAt: b.receivedAt,
        hop: b.hop,
        parent: b.parent,
      };
      projected[i] = entry;
      if (isFocal) focalProjected = entry;
    }
  }

  function syncScenicParallax(): void {
    if (settings.reducedMotion) {
      stage.style.setProperty('--cam-dx', '0px');
      stage.style.setProperty('--cam-dy', '0px');
      return;
    }
    stage.style.setProperty('--cam-dx', `${(-cam.deltaX).toFixed(2)}px`);
    stage.style.setProperty('--cam-dy', `${(-cam.deltaY).toFixed(2)}px`);
  }

  function drawCurrent(alpha: number): void {
    if (destroyed || cssWidth <= 0 || cssHeight <= 0) return;
    syncBackingStore(cssWidth, cssHeight);
    projectBirds(alpha);
    syncScenicParallax();
    renderFlightFrame({
      ctx: ctx!,
      cache: renderCache,
      width: cssWidth,
      height: cssHeight,
      rect: physics.rect,
      cam,
      projected,
      focalBird: focalProjected,
      R: physics.R,
      signalState: signals,
      currentTick: physics.tick,
      timeSec: physics.timeSec,
      palette,
      showStreaks,
      reducedMotion: settings.reducedMotion,
    });
  }

  function getFocalPos(): Vec {
    const f = physics.birds.find((b) => b.id === physics.focalId);
    return f ? f.p : { x: physics.rect.x + physics.rect.width * 0.5, y: physics.rect.y + physics.rect.height * 0.5 };
  }

  function selectBird(id: number): void {
    if (destroyed) return;
    const found = physics.birds.find((b) => b.id === id);
    if (!found || found.id === physics.focalId) return;
    physics.focalId = found.id;
    if (settings.paused || settings.reducedMotion) {
      updateCamera(cam, physics.rect, found.p, settings.follow, 0, true);
      drawCurrent(1);
    }
    emitReadout(true);
    announce(`Focal bird switched to ${formatId(found.id)}`);
  }

  function cycleBird(delta: -1 | 1): void {
    if (destroyed || physics.birds.length === 0) return;
    const sorted = [...physics.birds].sort((a, b) => a.id - b.id);
    const idx = sorted.findIndex((b) => b.id === physics.focalId);
    const nextIdx = (idx + delta + sorted.length) % sorted.length;
    selectBird(sorted[nextIdx].id);
  }

  function triggerEmit(): void {
    if (destroyed) return;
    if (settings.paused || settings.reducedMotion) {
      runStaticWave(
        signals,
        physics.birds,
        physics.focalId,
        physics.R,
        physics.tick,
        settings.comms
      );
      drawCurrent(1);
      emitReadout(true);
      const r = signals.reached ?? 1;
      const n = physics.birds.length;
      if (!settings.comms) {
        announce(`Signal sent with Comms off. Reached 1 of ${n}.`);
      } else {
        announce(
          `Static wave complete. Reached ${r} of ${n} in ${signals.maxHop ?? 0} hops.`
        );
      }
      return;
    }

    emitCall(
      signals,
      physics.birds,
      physics.focalId,
      physics.R,
      physics.tick,
      settings.comms
    );
    emitReadout(true);
    if (!settings.comms) {
      announce(`Signal sent with Comms off. Reached 1 of ${physics.birds.length}.`);
    }
  }

  const input: InputBinding = bindFlightInput(canvas, {
    getCanvasRect: () => canvas.getBoundingClientRect(),
    unproject: (pt) => unprojectFocalPlane(pt, physics.rect, cam),
    pickBird: (pt, isTouch) => pickProjectedBird(projected, pt, isTouch),
    onSelectBird: selectBird,
    onEmit: triggerEmit,
    onCycle: cycleBird,
    onStaticRotate(heading) {
      const f = physics.birds.find((b) => b.id === physics.focalId);
      if (!f) return;
      const spd = Math.hypot(f.v.x, f.v.y) || physics.V;
      f.v.x = heading.x * spd;
      f.v.y = heading.y * spd;
      drawCurrent(1);
      emitReadout(true);
    },
    onEscape() {
      stage.dispatchEvent(new CustomEvent('s3:escape-steer'));
    },
    isPaused: () => settings.paused || settings.reducedMotion,
  });

  // Animation loop management
  let rafId = 0;
  let lastFrameMs = 0;
  let accumulatorSec = 0;
  let isIntersecting = true;

  function shouldRunLoop(): boolean {
    return (
      !destroyed &&
      !settings.paused &&
      !document.hidden &&
      isIntersecting
    );
  }

  function stopLoop(): void {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameMs = 0;
    accumulatorSec = 0;
  }

  function frame(nowMs: number): void {
    rafId = 0;
    if (!shouldRunLoop()) return;

    if (lastFrameMs === 0) {
      lastFrameMs = nowMs;
    }
    const elapsedMs = Math.min(MAX_FRAME_ELAPSED_MS, Math.max(0, nowMs - lastFrameMs));
    lastFrameMs = nowMs;

    const frameStart = performance.now();
    accumulatorSec += elapsedMs / 1000;

    let steps = 0;
    while (accumulatorSec >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      input.stepInput(FIXED_DT);
      stepPhysics(physics, input.state, signals.activeCall, settings.comms, FIXED_DT);
      const sigRes = stepSignals(
        signals,
        physics.birds,
        physics.R,
        physics.tick,
        settings.comms
      );
      if (sigRes.waveCompleted) {
        emitReadout(true);
        announce(
          `Reached ${signals.reached ?? 1} of ${physics.birds.length} in ${signals.maxHop ?? 0} hops.`
        );
      }
      updateCamera(cam, physics.rect, getFocalPos(), settings.follow, FIXED_DT, false);
      accumulatorSec -= FIXED_DT;
      steps++;
    }
    // Discard excess backlog
    if (steps === MAX_STEPS_PER_FRAME && accumulatorSec > FIXED_DT) {
      accumulatorSec = 0;
    }

    const alpha = Math.max(0, Math.min(1, accumulatorSec / FIXED_DT));
    drawCurrent(alpha);
    emitReadout(false);

    // Budget guard: if consistently over 14ms work, drop streaks then cap DPR at 1.5
    const workMs = performance.now() - frameStart;
    if (workMs > 14) {
      slowFrames++;
      if (slowFrames > 45 && showStreaks) {
        showStreaks = false;
        slowFrames = 0;
      } else if (slowFrames > 90 && dprCap > 1.5) {
        dprCap = 1.5;
        slowFrames = 0;
      }
    } else if (slowFrames > 0) {
      slowFrames--;
    }

    rafId = requestAnimationFrame(frame);
  }

  function startLoop(): void {
    if (!shouldRunLoop() || rafId !== 0) return;
    lastFrameMs = 0;
    accumulatorSec = 0;
    rafId = requestAnimationFrame(frame);
  }

  // Resize observer on stage & header/lower chrome
  function handleResize(): void {
    if (destroyed) return;
    const m = measureFlightRect(stage, canvas);
    if (m.width <= 0 || m.height <= 0) return;
    const rectChanged =
      m.width !== cssWidth ||
      m.height !== cssHeight ||
      Math.abs(m.rect.x - physics.rect.x) > 1 ||
      Math.abs(m.rect.y - physics.rect.y) > 1 ||
      Math.abs(m.rect.width - physics.rect.width) > 1 ||
      Math.abs(m.rect.height - physics.rect.height) > 1;
    cssWidth = m.width;
    cssHeight = m.height;
    if (rectChanged) {
      resizePhysicsRect(physics, m.rect, cssWidth, cssHeight);
      updateCamera(cam, physics.rect, getFocalPos(), settings.follow, 0, true);
      projected = [];
    }
    drawCurrent(1);
    emitReadout(true);
  }

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(stage);
    const headerEl = stage.querySelector<HTMLElement>('[data-s3-header]');
    const lowerEl = stage.querySelector<HTMLElement>('[data-s3-lower]');
    if (headerEl) resizeObserver.observe(headerEl);
    if (lowerEl) resizeObserver.observe(lowerEl);
  }

  let intersectionObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        if (isIntersecting) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(stage);
  }

  const onVisibility = () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  // Rearmed DPR media query listener
  let dprMedia: MediaQueryList | null = null;
  const onDprChange = () => {
    if (destroyed) return;
    syncBackingStore(cssWidth, cssHeight);
    drawCurrent(1);
    armDprListener();
  };
  function armDprListener(): void {
    if (dprMedia) {
      dprMedia.removeEventListener('change', onDprChange);
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      const q = `(resolution: ${window.devicePixelRatio || 1}dppx)`;
      dprMedia = window.matchMedia(q);
      dprMedia.addEventListener('change', onDprChange);
    }
  }
  armDprListener();

  // Synchronous first frame
  drawCurrent(1);
  emitReadout(true);
  if (shouldRunLoop()) {
    startLoop();
  }

  return {
    configure(next: Settings) {
      if (destroyed) return;
      const prev = settings;
      settings = { ...next };

      if (next.size !== prev.size) {
        cancelWave(signals, physics.birds, {
          clearReadout: true,
          fadeResidue: false,
        });
        resizeFlockSize(physics, next.size);
        projected = [];
        input.clear();
        announce(`Flock size set to ${next.size} birds.`);
      }

      if (!next.comms && prev.comms) {
        cancelWave(signals, physics.birds, {
          clearReadout: true,
          fadeResidue: !next.paused && !next.reducedMotion,
        });
        announce('Comms off. Local calls will not relay.');
      } else if (next.comms && !prev.comms) {
        announce('Comms on. Send a signal to relay across neighbors.');
      }

      if (next.follow !== prev.follow) {
        if (next.paused || next.reducedMotion) {
          updateCamera(cam, physics.rect, getFocalPos(), next.follow, 0, true);
        }
        announce(next.follow ? 'Follow camera on.' : 'Follow camera off.');
      }

      if (next.paused !== prev.paused) {
        if (next.paused) {
          stopLoop();
          announce('Flight motion paused.');
        } else {
          startLoop();
          announce('Flight motion resumed.');
        }
      }

      if (next.reducedMotion !== prev.reducedMotion && next.reducedMotion) {
        updateCamera(cam, physics.rect, getFocalPos(), next.follow, 0, true);
      }

      drawCurrent(1);
      emitReadout(true);
    },

    select: selectBird,
    cycle: cycleBird,
    emit: triggerEmit,

    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      input.destroy();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (dprMedia) {
        dprMedia.removeEventListener('change', onDprChange);
        dprMedia = null;
      }
    },
  };
}
