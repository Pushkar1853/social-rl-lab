export type SupportDetent = 'covered' | 'thin' | 'unseen';
export type IsolationMode = 'both' | 'constrained' | 'dpo';

export interface DetentSpec {
  readonly id: SupportDetent;
  readonly label: string;
  readonly angleDeg: number; // 240 deg arc: -120, 0, +120
  readonly boundaryX: number; // SVG x-coordinate on 640-wide schematic scope (familiar left -> unfamiliar right)
  readonly headline: string;
  readonly summary: string;
  readonly constrainedNote: string;
  readonly dpoNote: string;
  readonly utilityStatus: string;
}

export const DETENT_ORDER: readonly SupportDetent[] = [
  'covered',
  'thin',
  'unseen',
];

export const DETENT_SPECS: Readonly<Record<SupportDetent, DetentSpec>> = {
  covered: {
    id: 'covered',
    label: 'Covered',
    angleDeg: -120,
    boundaryX: 492,
    headline: 'Pair sits inside dataset support',
    summary:
      'Both chosen and rejected actions lie inside the hatched empirical evidence region. Constrained offline RL and DPO agree on direction.',
    constrainedNote:
      'Support-constrained policy follows empirical preference smoothly inside the evidence boundary.',
    dpoNote:
      'DPO preference margin aligns with observed comparisons where reference density is well populated.',
    utilityStatus: 'Within empirical support',
  },
  thin: {
    id: 'thin',
    label: 'Thin',
    angleDeg: 0,
    boundaryX: 356,
    headline: 'Evidence thins at the pair boundary',
    summary:
      'The hatched support region narrows to the edge of the fixed preference pair. The two methods begin to diverge in how they treat scarce actions.',
    constrainedNote:
      'Support-constrained curve bends back as action familiarity drops toward the boundary.',
    dpoNote:
      'Dashed DPO preference arrow still pushes upward at the pair even as local evidence thins.',
    utilityStatus: 'Borderline support · rising extrapolation risk',
  },
  unseen: {
    id: 'unseen',
    label: 'Unseen',
    angleDeg: 120,
    boundaryX: 214,
    headline: 'Evidence retreats — extrapolation unknown',
    summary:
      'The fixed preference pair now sits outside the hatched dataset support. Empirical guidance terminates at the boundary; true utility beyond it is unobserved.',
    constrainedNote:
      'Explicitly support-constrained curve halts and bends back before entering unsupported action space.',
    dpoNote:
      'Dashed DPO preference arrow persists over the pair without empirical support — extrapolation unknown.',
    utilityStatus: 'Extrapolation unknown · utility withheld',
  },
};

export const ISOLATION_MODES: readonly {
  readonly id: IsolationMode;
  readonly label: string;
}[] = [
  { id: 'both', label: 'Both' },
  { id: 'constrained', label: 'Constrained' },
  { id: 'dpo', label: 'DPO' },
];

export const PAIR_ANCHOR_X = 392; // Fixed horizontal position of the chosen/rejected preference pair

export function detentFromAngle(angleDeg: number): SupportDetent {
  const clamped = Math.max(-120, Math.min(120, angleDeg));
  if (clamped < -60) return 'covered';
  if (clamped > 60) return 'unseen';
  return 'thin';
}

export function stepDetent(
  current: SupportDetent,
  delta: -1 | 1
): SupportDetent {
  const idx = DETENT_ORDER.indexOf(current);
  const nextIdx = Math.max(0, Math.min(DETENT_ORDER.length - 1, idx + delta));
  return DETENT_ORDER[nextIdx];
}

/**
 * Generates authored symbolic SVG paths (in a 640x320 scope coordinate frame)
 * for the explicitly support-constrained curve and the DPO preference trend.
 * No numeric scores or fabricated measurements — strictly symbolic relative preference.
 */
export function buildSymbolicCurves(detent: SupportDetent): {
  readonly boundaryX: number;
  readonly constrainedPath: string;
  readonly constrainedEnd: { readonly x: number; readonly y: number };
  readonly dpoEmpiricalPath: string;
  readonly dpoExtrapPath: string;
  readonly dpoPairY: number;
  readonly pairInSupport: boolean;
} {
  const spec = DETENT_SPECS[detent];
  const bx = spec.boundaryX;

  if (detent === 'covered') {
    return {
      boundaryX: bx,
      constrainedPath:
        'M 72 246 C 165 232, 270 170, 392 126 C 435 112, 466 116, 492 138',
      constrainedEnd: { x: 492, y: 138 },
      dpoEmpiricalPath:
        'M 72 250 C 175 234, 285 162, 392 118 C 436 100, 468 90, 492 84',
      dpoExtrapPath: 'M 492 84 C 524 77, 554 72, 578 68',
      dpoPairY: 118,
      pairInSupport: true,
    };
  }

  if (detent === 'thin') {
    return {
      boundaryX: bx,
      constrainedPath:
        'M 72 246 C 150 232, 232 184, 304 150 C 330 138, 346 154, 356 184',
      constrainedEnd: { x: 356, y: 184 },
      dpoEmpiricalPath:
        'M 72 250 C 162 234, 256 178, 356 128',
      dpoExtrapPath: 'M 356 128 C 415 100, 488 78, 578 64',
      dpoPairY: 112,
      pairInSupport: false,
    };
  }

  // Unseen: empirical evidence retreats far left; constrained line terminates/bends back at boundary;
  // DPO arrow remains at pair while extension is explicitly labeled "Extrapolation unknown".
  return {
    boundaryX: bx,
    constrainedPath:
      'M 72 246 C 122 234, 166 202, 194 186 C 204 182, 210 198, 214 224',
    constrainedEnd: { x: 214, y: 224 },
    dpoEmpiricalPath: 'M 72 250 C 126 236, 174 202, 214 176',
    dpoExtrapPath: 'M 214 176 C 296 128, 392 94, 578 62',
    dpoPairY: 102,
    pairInSupport: false,
  };
}
