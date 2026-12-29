import { drawBird, type Palette } from './birds';
import { projectFocalPlane, type CameraState } from './camera';
import {
  ARC_FADE_TICKS,
  PULSE_TICKS,
  type SignalState,
} from './signals';
import type { FlightRect, ProjectedBird } from './types';

export interface RenderCache {
  haloSprite: HTMLCanvasElement | null;
  haloColor: string;
}

export function createRenderCache(): RenderCache {
  return {
    haloSprite: null,
    haloColor: '',
  };
}

function getHaloSprite(
  cache: RenderCache,
  ochreHex: string
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cache.haloSprite && cache.haloColor === ochreHex) {
    return cache.haloSprite;
  }
  const r = 34;
  const size = r * 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // Parse hex to rgb for radial gradient center alpha 0.21 -> 0
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(ochreHex);
  const cr = m ? parseInt(m[1], 16) : 226;
  const cg = m ? parseInt(m[2], 16) : 181;
  const cb = m ? parseInt(m[3], 16) : 116;

  const grad = octx.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.21)`);
  grad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, 0.08)`);
  grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);

  cache.haloSprite = off;
  cache.haloColor = ochreHex;
  return off;
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  cache: RenderCache;
  width: number;
  height: number;
  rect: FlightRect;
  cam: CameraState;
  projected: readonly ProjectedBird[];
  focalBird: ProjectedBird | null;
  R: number;
  signalState: SignalState;
  currentTick: number;
  timeSec: number;
  palette: Palette;
  showStreaks: boolean;
  reducedMotion: boolean;
}

export function renderFlightFrame(params: RenderFrameParams): void {
  const {
    ctx,
    cache,
    width,
    height,
    rect,
    cam,
    projected,
    focalBird,
    R,
    signalState,
    currentTick,
    timeSec,
    palette,
    showStreaks,
    reducedMotion,
  } = params;

  ctx.clearRect(0, 0, width, height);

  // 1. Optional subtle Follow wind streaks (max 12 short silver strokes at .09 alpha opposite travel)
  if (
    showStreaks &&
    !reducedMotion &&
    cam.followBlend > 0.15 &&
    focalBird
  ) {
    const speed = Math.hypot(focalBird.vx, focalBird.vy);
    const ux = speed > 1e-4 ? focalBird.vx / speed : 1;
    const uy = speed > 1e-4 ? focalBird.vy / speed : 0;
    ctx.save();
    ctx.strokeStyle = palette.silver;
    ctx.globalAlpha = 0.09 * cam.followBlend;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const seedX = ((i * 197.3 + 41) % 1000) / 1000;
      const seedY = ((i * 311.7 + 83) % 1000) / 1000;
      const drift = (timeSec * 58 + i * 37) % Math.max(200, rect.width);
      const sx =
        rect.x +
        (((seedX * rect.width - ux * drift) % rect.width) + rect.width) %
          rect.width;
      const sy =
        rect.y +
        (((seedY * rect.height - uy * drift) % rect.height) + rect.height) %
          rect.height;
      const len = 14 + (i % 3) * 6;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - ux * len, sy - uy * len);
    }
    ctx.stroke();
    ctx.restore();
  }

  const residueFactor =
    signalState.residueFadeTicks > 0 ? signalState.residueFadeTicks / 12 : 1;

  // 2. Signal delivery arcs (quadratic curve offset along normal by min(10, .09d) px)
  if (signalState.arcs.length > 0) {
    ctx.save();
    ctx.strokeStyle = palette.ochre;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';

    for (let i = 0; i < signalState.arcs.length; i++) {
      const arc = signalState.arcs[i];
      const age = Math.max(0, currentTick - arc.createdTick);
      const alpha = (1 - age / ARC_FADE_TICKS) * 0.62 * residueFactor;
      if (alpha <= 0.01) continue;

      const p0 = projectFocalPlane(arc.origin, rect, cam);
      const p1 = projectFocalPlane(arc.destination, rect, cam);
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) continue;
      const offset = Math.min(10, 0.09 * d);
      const mx = (p0.x + p1.x) * 0.5 - (dy / d) * offset;
      const my = (p0.y + p1.y) * 0.5 + (dx / d) * offset;

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(mx, my, p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2b. Static parent tree edges (paused / reduced-motion static wave)
  if (signalState.staticEdges.length > 0) {
    ctx.save();
    ctx.strokeStyle = palette.settled;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.48;
    ctx.beginPath();
    for (let i = 0; i < signalState.staticEdges.length; i++) {
      const edge = signalState.staticEdges[i];
      const p0 = projectFocalPlane(edge.origin, rect, cam);
      const p1 = projectFocalPlane(edge.destination, rect, cam);
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) continue;
      const offset = Math.min(10, 0.09 * d);
      const mx = (p0.x + p1.x) * 0.5 - (dy / d) * offset;
      const my = (p0.y + p1.y) * 0.5 + (dx / d) * offset;
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(mx, my, p1.x, p1.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 3. Expanding signal pulse rings (0 -> zoom * R over 24 ticks)
  if (signalState.pulses.length > 0) {
    ctx.save();
    for (let i = 0; i < signalState.pulses.length; i++) {
      const pulse = signalState.pulses[i];
      const age = Math.max(0, currentTick - pulse.startTick);
      const frac = Math.min(1, age / PULSE_TICKS);
      const baseAlpha = pulse.isOrigin ? 0.85 : 0.34;
      const alpha = (1 - frac) * baseAlpha * residueFactor;
      if (alpha <= 0.01) continue;

      const center = projectFocalPlane({ x: pulse.x, y: pulse.y }, rect, cam);
      const radius = Math.max(1, frac * pulse.maxR * cam.zoom);

      ctx.strokeStyle = pulse.isOrigin ? palette.ochreLit : palette.ochre;
      ctx.lineWidth = pulse.isOrigin ? 1.25 : 1;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Focal local communication radius ring (dashed [3,6], 1px, .65 opacity) + heading tick + cached halo
  if (focalBird) {
    const ringR = R * cam.zoom;
    const angle = Math.atan2(focalBird.vy, focalBird.vx);

    ctx.save();
    ctx.strokeStyle = palette.ochre;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.arc(focalBird.x, focalBird.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Short heading tick at rim
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(
      focalBird.x + Math.cos(angle) * (ringR - 4),
      focalBird.y + Math.sin(angle) * (ringR - 4)
    );
    ctx.lineTo(
      focalBird.x + Math.cos(angle) * (ringR + 5),
      focalBird.y + Math.sin(angle) * (ringR + 5)
    );
    ctx.stroke();
    ctx.restore();

    // Cached radial ochre halo behind focal bird
    const halo = getHaloSprite(cache, palette.ochre);
    if (halo) {
      const hr = halo.width * 0.5;
      ctx.drawImage(halo, focalBird.x - hr, focalBird.y - hr);
    }
  }

  // 5. Draw birds far (0) -> middle (1) -> near (2) -> focal last
  const activeCallId = signalState.activeCall?.id ?? 0;

  for (let pass = 0 as 0 | 1 | 2; pass <= 2; pass++) {
    for (let i = 0; i < projected.length; i++) {
      const pb = projected[i];
      if (pb.isFocal || pb.depth !== pass) continue;
      const angle = Math.atan2(pb.vy, pb.vx);
      const signalAge =
        activeCallId > 0 && pb.seen === activeCallId && pb.receivedAt >= 0
          ? currentTick - pb.receivedAt
          : null;
      drawBird(ctx, {
        x: pb.x,
        y: pb.y,
        angle,
        span: pb.span,
        depth: pb.depth,
        phase: pb.phase,
        glideAmp: pb.glideAmp,
        roll: pb.roll,
        isFocal: false,
        signalAgeTicks: signalAge,
        palette,
      });
    }
  }

  if (focalBird) {
    drawBird(ctx, {
      x: focalBird.x,
      y: focalBird.y,
      angle: Math.atan2(focalBird.vy, focalBird.vx),
      span: focalBird.span,
      depth: focalBird.depth,
      phase: focalBird.phase,
      glideAmp: focalBird.glideAmp,
      roll: focalBird.roll,
      isFocal: true,
      signalAgeTicks: null,
      palette,
    });
  }
}
