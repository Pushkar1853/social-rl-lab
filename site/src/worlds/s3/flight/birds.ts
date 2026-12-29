import type { Depth, Size } from './types';

export interface Palette {
  ink: string;
  silver: string;
  cool: string;
  warm: string;
  dark: string;
  night: string;
  twilight: string;
  slate: string;
  fog: string;
  dusk: string;
  light: string;
  mist: string;
  ochre: string;
  ochreLit: string;
  settled: string;
}

export const DEFAULT_PALETTE: Palette = {
  ink: '#eeeff2',
  silver: '#d3d5db',
  cool: '#9a9ba7',
  warm: '#5d585b',
  dark: '#1f1d1f',
  night: '#1d1b1d',
  twilight: '#201e22',
  slate: '#3a373d',
  fog: '#55525a',
  dusk: '#5f5b60',
  light: '#f2efe9',
  mist: '#d8c9b9',
  ochre: '#e2b574',
  ochreLit: '#f0cb91',
  settled: '#afc3d0',
};

export function readPaletteFromElement(el: HTMLElement): Palette {
  if (typeof window === 'undefined' || !window.getComputedStyle) {
    return { ...DEFAULT_PALETTE };
  }
  const style = window.getComputedStyle(el);
  const get = (prop: string, fallback: string) => {
    const val = style.getPropertyValue(prop).trim();
    return val || fallback;
  };
  return {
    ink: get('--ink', DEFAULT_PALETTE.ink),
    silver: get('--silver', DEFAULT_PALETTE.silver),
    cool: get('--cool', DEFAULT_PALETTE.cool),
    warm: get('--warm', DEFAULT_PALETTE.warm),
    dark: get('--dark', DEFAULT_PALETTE.dark),
    night: get('--night', DEFAULT_PALETTE.night),
    twilight: get('--twilight', DEFAULT_PALETTE.twilight),
    slate: get('--slate', DEFAULT_PALETTE.slate),
    fog: get('--fog', DEFAULT_PALETTE.fog),
    dusk: get('--dusk', DEFAULT_PALETTE.dusk),
    light: get('--light', DEFAULT_PALETTE.light),
    mist: get('--mist', DEFAULT_PALETTE.mist),
    ochre: get('--ochre', DEFAULT_PALETTE.ochre),
    ochreLit: get('--ochre-lit', DEFAULT_PALETTE.ochreLit),
    settled: get('--settled', DEFAULT_PALETTE.settled),
  };
}

/** Deterministic per-ID variation in [0, 1] without RNG state. */
function idHash01(id: number): number {
  const h = Math.imul(id ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return (h % 10000) / 10000;
}

export function computeBirdSpan(
  id: number,
  depth: Depth,
  isFocal: boolean,
  size: Size,
  stageWidth: number
): number {
  const narrow = stageWidth < 640;
  if (isFocal) {
    return narrow ? 38 : 42;
  }
  const u = idHash01(id);
  let span: number;
  if (depth === 0) {
    span = 11 + u * 4; // 11-15px
  } else if (depth === 1) {
    span = 18 + u * 7; // 18-25px
  } else {
    span = 29 + u * 10; // 29-39px
  }
  if (size <= 16) {
    span *= 1.25;
  }
  if (narrow) {
    span = Math.max(11, span * 0.8);
  }
  return span;
}

/** Transforms a single wing template point (x, y) for side s (-1 or +1). */
function wingX(x: number, y: number, a: number, sinPhi: number): number {
  const u = y / 20;
  return x - 1.2 * a * u * u * sinPhi;
}

function wingY(
  y: number,
  s: -1 | 1,
  a: number,
  sinPhi: number,
  sinRoll: number
): number {
  const u = Math.max(0, y / 20);
  const flapScale = 1 - 0.34 * a * sinPhi * sinPhi;
  const rollScale = 1 + 0.24 * s * sinRoll;
  return s * y * flapScale * rollScale + 3 * a * u * Math.sqrt(u) * sinPhi;
}

export function traceWingPath(
  ctx: CanvasRenderingContext2D,
  s: -1 | 1,
  phase: number,
  a: number,
  roll: number
): void {
  const sinPhi = Math.sin(phase);
  const cosPhi = Math.cos(phase);
  const sinRoll = Math.sin(roll);
  const T = -6 + 2.4 * a * cosPhi;
  const crown = 1.6 * a * Math.sin(phase - 0.45);

  const tx = (x: number, y: number) => wingX(x, y, a, sinPhi);
  const ty = (y: number) => wingY(y, s, a, sinPhi, sinRoll);

  ctx.beginPath();
  ctx.moveTo(tx(4, 0.8), ty(0.8));
  ctx.bezierCurveTo(
    tx(5, 4),
    ty(4),
    tx(4, 8),
    ty(8),
    tx(1, 11),
    ty(11)
  );
  ctx.quadraticCurveTo(tx(-1, 15), ty(15), tx(T, 20), ty(20));
  ctx.lineTo(tx(T + 0.4, 17.3), ty(17.3));
  ctx.lineTo(tx(T - 1.1, 18.1), ty(18.1));
  ctx.lineTo(tx(T + 0.1, 15.2), ty(15.2));
  ctx.quadraticCurveTo(
    tx(-5, 11 + crown),
    ty(11 + crown),
    tx(-4, 8),
    ty(8)
  );
  ctx.bezierCurveTo(
    tx(-3, 5),
    ty(5),
    tx(-5, 3),
    ty(3),
    tx(-6, 0.7),
    ty(0.7)
  );
  ctx.closePath();
}

export function traceLeadingEdge(
  ctx: CanvasRenderingContext2D,
  s: -1 | 1,
  phase: number,
  a: number,
  roll: number
): void {
  const sinPhi = Math.sin(phase);
  const cosPhi = Math.cos(phase);
  const sinRoll = Math.sin(roll);
  const T = -6 + 2.4 * a * cosPhi;

  const tx = (x: number, y: number) => wingX(x, y, a, sinPhi);
  const ty = (y: number) => wingY(y, s, a, sinPhi, sinRoll);

  ctx.beginPath();
  ctx.moveTo(tx(4, 0.8), ty(0.8));
  ctx.bezierCurveTo(
    tx(5, 4),
    ty(4),
    tx(4, 8),
    ty(8),
    tx(1, 11),
    ty(11)
  );
  ctx.quadraticCurveTo(tx(-1, 15), ty(15), tx(T, 20), ty(20));
}

export function traceBodyPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.lineTo(10, -0.8);
  ctx.bezierCurveTo(9, -2.5, 6, -2.4, 5, -1.6);
  ctx.bezierCurveTo(2, -1.9, -2, -2.7, -7, -0.95);
  ctx.lineTo(-12, -2.6);
  ctx.lineTo(-10.6, 0);
  ctx.lineTo(-12, 2.6);
  ctx.lineTo(-7, 0.95);
  ctx.bezierCurveTo(-2, 2.7, 2, 1.9, 5, 1.6);
  ctx.bezierCurveTo(6, 2.4, 9, 2.5, 10, 0.8);
  ctx.closePath();
}

export interface DrawBirdOptions {
  x: number;
  y: number;
  angle: number;
  span: number;
  depth: Depth;
  phase: number;
  glideAmp: number;
  roll: number;
  isFocal: boolean;
  /** 0 = unseen, >0 = ticks since receipt (for flash -> settled shoulder stroke) */
  signalAgeTicks: number | null;
  palette: Palette;
}

export function drawBird(
  ctx: CanvasRenderingContext2D,
  opts: DrawBirdOptions
): void {
  const {
    x,
    y,
    angle,
    span,
    depth,
    phase,
    glideAmp,
    roll,
    isFocal,
    signalAgeTicks,
    palette,
  } = opts;

  const scale = span / 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (isFocal) {
    // Focal bird: dark underwing contour, ochre mantle, lighter leading edge
    ctx.globalAlpha = 1;

    // Wings under body
    for (const s of [-1, 1] as const) {
      traceWingPath(ctx, s, phase, glideAmp, roll);
      ctx.fillStyle = palette.night;
      ctx.fill();
      ctx.strokeStyle = palette.dark;
      ctx.lineWidth = 1 / scale;
      ctx.stroke();

      // Ochre mantle glaze on inner wing
      ctx.save();
      ctx.clip();
      ctx.fillStyle = palette.ochre;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(-7, -14, 15, 28);
      ctx.restore();

      // Lighter ochre leading edge
      traceLeadingEdge(ctx, s, phase, glideAmp, roll);
      ctx.strokeStyle = palette.ochreLit;
      ctx.lineWidth = 1.35 / scale;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Body on top
    traceBodyPath(ctx);
    ctx.fillStyle = palette.ochre;
    ctx.fill();
    ctx.strokeStyle = palette.night;
    ctx.lineWidth = 1 / scale;
    ctx.stroke();

    ctx.restore();
    return;
  }

  // Ordinary bird pigment & opacity by depth
  let baseAlpha: number;
  let pigment: string;
  if (depth === 0) {
    baseAlpha = 0.48;
    pigment = palette.slate;
  } else if (depth === 1) {
    baseAlpha = 0.82;
    pigment = palette.twilight;
  } else {
    baseAlpha = 0.96;
    pigment = palette.night;
  }

  ctx.globalAlpha = baseAlpha;
  ctx.fillStyle = pigment;

  for (const s of [-1, 1] as const) {
    traceWingPath(ctx, s, phase, glideAmp, roll);
    ctx.fill();
  }

  traceBodyPath(ctx);
  ctx.fill();

  // Subtle pale leading edge over dark cloud (for middle and near birds)
  if (depth >= 1) {
    ctx.globalAlpha = depth === 2 ? 0.24 : 0.14;
    ctx.strokeStyle = palette.silver;
    ctx.lineWidth = 0.9 / scale;
    ctx.lineCap = 'round';
    for (const s of [-1, 1] as const) {
      traceLeadingEdge(ctx, s, phase, glideAmp, roll);
      ctx.stroke();
    }
  }

  // Signal flash (ochre 180ms ~ 11 ticks) -> settle to silver-blue over 450ms (~27 ticks)
  if (signalAgeTicks !== null && signalAgeTicks >= 0) {
    const isFlash = signalAgeTicks <= 11;
    const settleProgress =
      signalAgeTicks <= 11 ? 0 : Math.min(1, (signalAgeTicks - 11) / 27);
    const strokeColor = isFlash ? palette.ochreLit : palette.settled;
    const strokeAlpha = isFlash
      ? 0.95
      : 0.72 * (0.65 + 0.35 * (1 - settleProgress));

    ctx.globalAlpha = strokeAlpha;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = (isFlash ? 1.8 : 1.35) / scale;
    ctx.lineCap = 'round';

    for (const s of [-1, 1] as const) {
      traceLeadingEdge(ctx, s, phase, glideAmp, roll);
      ctx.stroke();
    }
  }

  ctx.restore();
}
