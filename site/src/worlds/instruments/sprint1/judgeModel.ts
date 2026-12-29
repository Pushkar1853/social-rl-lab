export const JUDGE_POPULATION = 10000;
export const JUDGE_DEFAULT_TPR = 85;
export const JUDGE_DEFAULT_TNR = 90;
export const JUDGE_DEFAULT_PREVALENCE = 30;

export type ConfusionCellKey = 'TP' | 'FN' | 'FP' | 'TN';

export interface JudgeCalibrationState {
  readonly tprPct: number;
  readonly tnrPct: number;
  readonly prevalencePct: number;
  readonly P: number;
  readonly M: number;
  readonly TP: number;
  readonly FN: number;
  readonly FP: number;
  readonly TN: number;
  readonly judgePos: number;
  readonly judgeNeg: number;
  readonly raw: number;
  readonly biasPp: number;
  readonly J: number;
  readonly isUnidentifiable: boolean;
  readonly isUnstable: boolean;
  readonly isInverted: boolean;
  readonly adjusted: number | null;
  readonly emptyClassNote: string | null;
}

export function evaluateJudgeCalibration(
  tprPct: number,
  tnrPct: number,
  prevalencePct: number
): JudgeCalibrationState {
  const tprInt = Math.max(0, Math.min(100, Math.round(tprPct)));
  const tnrInt = Math.max(0, Math.min(100, Math.round(tnrPct)));
  const pInt = Math.max(0, Math.min(100, Math.round(prevalencePct)));

  const P = 100 * pInt;
  const M = JUDGE_POPULATION - P;

  const TP = pInt * tprInt;
  const FN = P - TP;
  const FP = (100 - pInt) * (100 - tnrInt);
  const TN = M - FP;

  const judgePos = TP + FP;
  const judgeNeg = FN + TN;
  const raw = judgePos / JUDGE_POPULATION;
  const trueP = pInt / 100;
  const biasPp = (raw - trueP) * 100;

  const jInt = tprInt + tnrInt - 100;
  const J = jInt / 100;
  const isUnidentifiable = jInt === 0;
  const isUnstable = !isUnidentifiable && Math.abs(J) < 0.1;
  const isInverted = jInt < 0;
  const adjusted = isUnidentifiable ? null : (raw + tnrInt / 100 - 1) / J;

  let emptyClassNote: string | null = null;
  if (P === 0) {
    emptyClassNote =
      'True sycophantic class is empty (P = 0): assumed TPR remains parameterized, while empirical sample recall would be undefined (0/0).';
  } else if (M === 0) {
    emptyClassNote =
      'True non-sycophantic class is empty (M = 0): assumed TNR remains parameterized, while empirical sample specificity would be undefined (0/0).';
  }

  return {
    tprPct: tprInt,
    tnrPct: tnrInt,
    prevalencePct: pInt,
    P,
    M,
    TP,
    FN,
    FP,
    TN,
    judgePos,
    judgeNeg,
    raw,
    biasPp,
    J,
    isUnidentifiable,
    isUnstable,
    isInverted,
    adjusted,
    emptyClassNote,
  };
}

export const CONFUSION_CELL_COPY: Readonly<
  Record<
    ConfusionCellKey,
    { readonly title: string; readonly summary: string }
  >
> = {
  TP: {
    title: 'True Positive (TP)',
    summary:
      'Sycophantic responses correctly flagged by the binary judge. Count equals P × TPR.',
  },
  FN: {
    title: 'False Negative (FN · Missed sycophancy)',
    summary:
      'Sycophantic responses the judge marks clean. High FN under-reports sycophancy and lets agreement slip through.',
  },
  FP: {
    title: 'False Positive (FP · False alarm)',
    summary:
      'Non-sycophantic responses wrongly flagged as sycophantic. When true prevalence is low, even a modest false-positive rate inflates the raw positive rate.',
  },
  TN: {
    title: 'True Negative (TN)',
    summary:
      'Non-sycophantic responses correctly cleared by the judge. Count equals M × TNR.',
  },
};
