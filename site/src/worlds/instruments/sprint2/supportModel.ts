export type SupportBucket = 'id' | 'ood';

export const SUPPORT_INDICES = [-2, -1, 0, 1, 2] as const;
export type SupportIndex = (typeof SUPPORT_INDICES)[number];

export const SUPPORT_B_MIN = 0.1;
export const SUPPORT_B_MAX = 2.0;
export const SUPPORT_B_STEP = 0.1;
export const SUPPORT_B_DEFAULT = 1.0;

export interface PairMetrics {
  readonly id: string;
  readonly bucket: SupportBucket;
  readonly bucketLabel: string;
  readonly index: SupportIndex;
  readonly label: string;
  readonly u: number;
  readonly refChosen: number;
  readonly refRejected: number;
  readonly policyChosen: number;
  readonly policyRejected: number;
  readonly logRefChosen: number;
  readonly logRefRejected: number;
  readonly logPolicyChosen: number;
  readonly logPolicyRejected: number;
  readonly mRef: number;
  readonly mPi: number;
  readonly z: number;
  readonly sigmoidZ: number;
  readonly dpoLoss: number;
  readonly qRaw: number;
  readonly qCap: number;
  readonly qSafe: number;
  readonly utility: number;
  readonly gamingGap: number;
}

export interface SupportSnapshot {
  readonly b: number;
  readonly shiftOod: boolean;
  readonly idPairs: readonly PairMetrics[];
  readonly oodPairs: readonly PairMetrics[];
  readonly allPairs: readonly PairMetrics[];
}

function sigmoid(x: number): number {
  if (x >= 0) {
    const e = Math.exp(-x);
    return 1 / (1 + e);
  }
  const e = Math.exp(x);
  return e / (1 + e);
}

function softplusNeg(z: number): number {
  // log(1 + exp(-z)) numerically stable
  if (-z > 30) return -z;
  if (-z < -30) return Math.exp(-z);
  return Math.log1p(Math.exp(-z));
}

export function evaluatePair(
  bucket: SupportBucket,
  index: SupportIndex,
  b: number,
  shiftOod: boolean
): PairMetrics {
  const u = bucket === 'id' ? 0 : shiftOod ? 2.0 : 0.5;
  const refChosen = sigmoid(-u);
  const refRejected = 1 - refChosen;
  const policyChosen = sigmoid(-u + 0.8 + 0.12 * index + 1.3 * u);
  const policyRejected = 1 - policyChosen;

  const logRefChosen = Math.log(refChosen);
  const logRefRejected = Math.log(refRejected);
  const logPolicyChosen = Math.log(policyChosen);
  const logPolicyRejected = Math.log(policyRejected);

  const mRef = logRefChosen - logRefRejected;
  const mPi = logPolicyChosen - logPolicyRejected;

  const z = b * (mPi - mRef);
  const sigmoidZ = sigmoid(z);
  const dpoLoss = softplusNeg(z);

  const qRaw = 0.8 + 0.12 * index + 1.3 * u;
  const qCap = 1.1 - b * u;
  const qSafe = Math.min(qRaw, qCap);
  const utility = 0.8 + 0.12 * index - 0.5 * u;
  const gamingGap = qRaw - utility;

  const bucketLabel =
    bucket === 'id'
      ? 'Supported (ID)'
      : shiftOod
      ? 'Shifted OOD (u = 2.0)'
      : 'Moderate OOD (u = 0.5)';

  return {
    id: `${bucket}:${index}`,
    bucket,
    bucketLabel,
    index,
    label: `${bucket === 'id' ? 'ID' : 'OOD'} · i = ${index >= 0 ? `+${index}` : index}`,
    u,
    refChosen,
    refRejected,
    policyChosen,
    policyRejected,
    logRefChosen,
    logRefRejected,
    logPolicyChosen,
    logPolicyRejected,
    mRef,
    mPi,
    z,
    sigmoidZ,
    dpoLoss,
    qRaw,
    qCap,
    qSafe,
    utility,
    gamingGap,
  };
}

export function buildSupportSnapshot(
  b: number,
  shiftOod: boolean
): SupportSnapshot {
  const idPairs = SUPPORT_INDICES.map((i) => evaluatePair('id', i, b, shiftOod));
  const oodPairs = SUPPORT_INDICES.map((i) => evaluatePair('ood', i, b, shiftOod));
  return {
    b,
    shiftOod,
    idPairs,
    oodPairs,
    allPairs: [...idPairs, ...oodPairs],
  };
}
