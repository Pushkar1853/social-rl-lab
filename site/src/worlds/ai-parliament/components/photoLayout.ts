export const calibration = [
  [6.7, 59.5, 6.7, 70.0, 1.0], // 0 L1
  [17.3, 58.5, 17.3, 66.5, 0.82], // 1 L2
  [23.9, 57.5, 23.9, 64.0, 0.68], // 2 L3
  [28.5, 56.8, 28.5, 62.0, 0.56], // 3 L4
  [31.6, 56.5, 31.6, 61.0, 0.48], // 4 L5
  [34.7, 56.5, 34.7, 60.0, 0.42], // 5 L6
  [92.6, 59.5, 92.6, 70.0, 1.0], // 6 R1
  [83.0, 58.5, 83.0, 66.5, 0.82], // 7 R2
  [77.0, 57.8, 77.0, 64.0, 0.68], // 8 R3
  [72.8, 57.2, 72.8, 62.2, 0.56], // 9 R4
  [69.5, 56.8, 69.5, 61.2, 0.48], // 10 R5
  [67.4, 56.6, 67.4, 60.2, 0.43], // 11 R6
  [65.3, 56.5, 65.3, 59.5, 0.38], // 12 R7
  [50.4, 54.5, 50.4, 58.0, 0.48], // 13 Speaker
] as const;

export const table = [50.4, 64.5] as const;

export const lamps = [
  [29.8, 21],
  [70.2, 21],
] as const;

export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;

export const SEAT_LABELS: readonly string[] = [
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'L6',
  'R1',
  'R2',
  'R3',
  'R4',
  'R5',
  'R6',
  'R7',
  'Speaker’s chair',
] as const;

export function formatPhotoSeatLabel(seatIndex: number | undefined): string {
  if (seatIndex === undefined || seatIndex < 0 || seatIndex >= SEAT_LABELS.length) {
    return 'Directory only';
  }
  return SEAT_LABELS[seatIndex];
}

export function getNearestSameBenchGapPct(seatIndex: number): number {
  if (seatIndex === 13) return 10;
  const benchStart = seatIndex < 6 ? 0 : 6;
  const benchEnd = seatIndex < 6 ? 5 : 12;
  const x = calibration[seatIndex][0];
  let minGap = Infinity;
  for (let i = benchStart; i <= benchEnd; i++) {
    if (i === seatIndex) continue;
    const gap = Math.abs(calibration[i][0] - x);
    if (gap < minGap) minGap = gap;
  }
  return Number.isFinite(minGap) ? minGap : 10;
}

export interface SeatGeometry {
  readonly seatIndex: number;
  readonly label: string;
  readonly headX: number;
  readonly headY: number;
  readonly torsoX: number;
  readonly torsoY: number;
  readonly scale: number;
  readonly svgHeadX: number;
  readonly svgHeadY: number;
  readonly svgTorsoX: number;
  readonly svgTorsoY: number;
  readonly r: number;
  readonly rx: number;
  readonly ry: number;
  readonly outerRx: number;
  readonly outerRy: number;
  readonly hitLeftPct: number;
  readonly hitTopPct: number;
  readonly hitWidthPct: number;
  readonly hitHeightPct: number;
}

export const SEAT_GEOMETRY: readonly SeatGeometry[] = calibration.map(
  ([headX, headY, torsoX, torsoY, scale], seatIndex) => {
    const nearestGapPct = getNearestSameBenchGapPct(seatIndex);
    const r = 39 * scale;
    const maxHalfWidthSvg = 0.46 * nearestGapPct * (STAGE_WIDTH / 100);
    const rx = Math.min(r, maxHalfWidthSvg);
    const ry = 1.08 * r;
    const outerRx = Math.min(1.15 * r, maxHalfWidthSvg);
    const outerRy = 1.15 * ry;

    const hitWidthPct = Math.min(
      (100 * 112 * scale) / STAGE_WIDTH,
      0.94 * nearestGapPct
    );
    const hitHeightPct = torsoY - headY + (2 * r * 100) / STAGE_HEIGHT;

    return {
      seatIndex,
      label: SEAT_LABELS[seatIndex],
      headX,
      headY,
      torsoX,
      torsoY,
      scale,
      svgHeadX: (headX * STAGE_WIDTH) / 100,
      svgHeadY: (headY * STAGE_HEIGHT) / 100,
      svgTorsoX: (torsoX * STAGE_WIDTH) / 100,
      svgTorsoY: (torsoY * STAGE_HEIGHT) / 100,
      r,
      rx,
      ry,
      outerRx,
      outerRy,
      hitLeftPct: headX,
      hitTopPct: (headY + torsoY) / 2,
      hitWidthPct,
      hitHeightPct,
    };
  }
);

export const TABLE_SVG_X = (table[0] * STAGE_WIDTH) / 100;
export const TABLE_SVG_Y = (table[1] * STAGE_HEIGHT) / 100;
