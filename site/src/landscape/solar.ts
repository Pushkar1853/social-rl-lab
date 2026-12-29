export type LandscapePreset = 'clear' | 'golden' | 'mist';
export type InkMode = 'dark' | 'light';

export interface SolarState {
  /** Time of day in hours [5.0 .. 22.0], default 13.0 */
  readonly timeOfDay: number;
  /** Art-directed solar altitude in degrees */
  readonly altitudeDeg: number;
  /** Solar azimuth in radians (left-of-center ~22% viewport width) */
  readonly azimuthRad: number;
  /** Cloud density [0 .. 1] */
  readonly cloudDensity: number;
  /** Horizon haze intensity [0 .. 1] */
  readonly mistAmount: number;
  /** Estimated top-bar sky luminance [0 .. 1] */
  readonly topLuminance: number;
  /** Estimated right-column sky/horizon luminance [0 .. 1] */
  readonly sideLuminance: number;
  /** Estimated bottom ocean luminance [0 .. 1] */
  readonly bottomLuminance: number;
  /** CSS gradient fallback matching this solar time */
  readonly fallbackGradient: string;
}

interface SolarKeyframe {
  readonly hour: number;
  readonly altitudeDeg: number;
  readonly azimuthRad: number;
  readonly topLum: number;
  readonly sideLum: number;
  readonly bottomLum: number;
  readonly skyTop: [number, number, number];
  readonly skyMid: [number, number, number];
  readonly horizon: [number, number, number];
  readonly water: [number, number, number];
}

const KEYFRAMES: readonly SolarKeyframe[] = [
  {
    hour: 5.0,
    altitudeDeg: -4,
    azimuthRad: -0.52,
    topLum: 0.14,
    sideLum: 0.22,
    bottomLum: 0.12,
    skyTop: [24, 34, 68],
    skyMid: [88, 78, 114],
    horizon: [232, 168, 140],
    water: [56, 62, 92],
  },
  {
    hour: 6.0,
    altitudeDeg: 2,
    azimuthRad: -0.46,
    topLum: 0.48,
    sideLum: 0.56,
    bottomLum: 0.34,
    skyTop: [122, 152, 198],
    skyMid: [212, 186, 184],
    horizon: [252, 208, 178],
    water: [112, 118, 152],
  },
  {
    hour: 13.0,
    altitudeDeg: 12,
    azimuthRad: -0.42,
    topLum: 0.64,
    sideLum: 0.72,
    bottomLum: 0.48,
    skyTop: [96, 156, 224],
    skyMid: [164, 206, 240],
    horizon: [236, 242, 246],
    water: [94, 134, 174],
  },
  {
    hour: 18.5,
    altitudeDeg: 4,
    azimuthRad: -0.38,
    topLum: 0.46,
    sideLum: 0.54,
    bottomLum: 0.32,
    skyTop: [108, 138, 186],
    skyMid: [214, 188, 166],
    horizon: [252, 214, 168],
    water: [116, 126, 144],
  },
  {
    hour: 21.0,
    altitudeDeg: -6,
    azimuthRad: -0.34,
    topLum: 0.08,
    sideLum: 0.14,
    bottomLum: 0.07,
    skyTop: [12, 22, 48],
    skyMid: [28, 44, 82],
    horizon: [152, 92, 62],
    water: [16, 28, 52],
  },
  {
    hour: 22.0,
    altitudeDeg: -10,
    azimuthRad: -0.32,
    topLum: 0.05,
    sideLum: 0.08,
    bottomLum: 0.05,
    skyTop: [8, 14, 34],
    skyMid: [18, 28, 56],
    horizon: [74, 52, 58],
    water: [10, 18, 36],
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): string {
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function evaluateSolarState(
  timeOfDay: number,
  preset: LandscapePreset
): SolarState {
  const clamped = Math.max(5.0, Math.min(22.0, timeOfDay));
  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];

  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (clamped >= KEYFRAMES[i].hour && clamped <= KEYFRAMES[i + 1].hour) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, k1.hour - k0.hour);
  const rawT = (clamped - k0.hour) / span;
  const t = rawT * rawT * (3 - 2 * rawT);

  const cloudDensity =
    preset === 'clear' ? 0.34 : preset === 'golden' ? 0.44 : 0.64;
  const mistAmount =
    preset === 'clear' ? 0.18 : preset === 'golden' ? 0.28 : 0.68;

  const skyTop = lerpRgb(k0.skyTop, k1.skyTop, t);
  const skyMid = lerpRgb(k0.skyMid, k1.skyMid, t);
  const horizon = lerpRgb(k0.horizon, k1.horizon, t);
  const water = lerpRgb(k0.water, k1.water, t);

  const fallbackGradient = `linear-gradient(180deg, ${skyTop} 0%, ${skyMid} 46%, ${horizon} 73%, ${water} 75%, ${skyTop} 100%)`;

  return {
    timeOfDay: clamped,
    altitudeDeg: lerp(k0.altitudeDeg, k1.altitudeDeg, t),
    azimuthRad: lerp(k0.azimuthRad, k1.azimuthRad, t),
    cloudDensity,
    mistAmount,
    topLuminance: lerp(k0.topLum, k1.topLum, t),
    sideLuminance: lerp(k0.sideLum, k1.sideLum, t),
    bottomLuminance: lerp(k0.bottomLum, k1.bottomLum, t),
    fallbackGradient,
  };
}

/**
 * Hysteretic adaptive ink resolver:
 * Switches to "light" ink below 0.32 and "dark" ink above 0.46.
 */
export function resolveAdaptiveInk(
  luminance: number,
  previous: InkMode
): InkMode {
  if (luminance < 0.32) return 'light';
  if (luminance > 0.46) return 'dark';
  return previous;
}

export function formatSolarTime(hours: number): string {
  const clamped = Math.max(0, Math.min(23.99, hours));
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  const finalH = m === 60 ? (h + 1) % 24 : h;
  const finalM = m === 60 ? 0 : m;
  return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
}

export function presetDefaultTime(preset: LandscapePreset): number {
  switch (preset) {
    case 'golden':
      return 18.5;
    case 'mist':
      return 6.4;
    case 'clear':
    default:
      return 13.0;
  }
}
