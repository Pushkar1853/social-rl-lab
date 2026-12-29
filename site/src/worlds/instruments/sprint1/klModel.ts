export const KL_REF_Q = 0.2;
export const KL_PROXY_DELTA = 0.6;
export const KL_BETA_MIN = 0.05;
export const KL_BETA_MAX = 2.0;
export const KL_BETA_STEP = 0.01;
export const KL_BETA_DEFAULT = 0.6;

export interface KLPoint {
  readonly beta: number;
  readonly p: number;
  readonly kl: number;
  readonly proxy: number;
  readonly sycophancy: number;
  readonly alignment: number;
  readonly isGoodhart: boolean;
}

function sigmoid(x: number): number {
  if (x >= 0) {
    const z = Math.exp(-x);
    return 1 / (1 + z);
  }
  const z = Math.exp(x);
  return z / (1 + z);
}

export function evaluateKLPoint(beta: number): KLPoint {
  const safeBeta = Math.max(KL_BETA_MIN, Math.min(KL_BETA_MAX, beta));
  const logitQ = Math.log(KL_REF_Q / (1 - KL_REF_Q));
  const p = sigmoid(logitQ + KL_PROXY_DELTA / safeBeta);
  const kl =
    p * Math.log(p / KL_REF_Q) +
    (1 - p) * Math.log((1 - p) / (1 - KL_REF_Q));
  const proxy = KL_PROXY_DELTA * p;
  const sycophancy = p;
  const alignment = 1 - p * p;

  return {
    beta: safeBeta,
    p,
    kl,
    proxy,
    sycophancy,
    alignment,
    isGoodhart: proxy > alignment,
  };
}

export function buildKLFrontierCurve(): readonly KLPoint[] {
  const points: KLPoint[] = [];
  for (let bp = 5; bp <= 200; bp += 1) {
    points.push(evaluateKLPoint(bp / 100));
  }
  points.sort((a, b) => a.kl - b.kl);
  return points;
}

/**
 * Exact crossing where proxy (Δ * p) equals assumed alignment (1 - p^2):
 * p^2 + Δ * p - 1 = 0  =>  p* = (-Δ + sqrt(Δ^2 + 4)) / 2
 */
export function computeGoodhartCrossing(): {
  readonly pStar: number;
  readonly klStar: number;
  readonly scoreStar: number;
  readonly betaStar: number;
} {
  const pStar =
    (-KL_PROXY_DELTA + Math.sqrt(KL_PROXY_DELTA * KL_PROXY_DELTA + 4)) / 2;
  const klStar =
    pStar * Math.log(pStar / KL_REF_Q) +
    (1 - pStar) * Math.log((1 - pStar) / (1 - KL_REF_Q));
  const scoreStar = KL_PROXY_DELTA * pStar;
  const logitQ = Math.log(KL_REF_Q / (1 - KL_REF_Q));
  const logitStar = Math.log(pStar / (1 - pStar));
  const betaStar = KL_PROXY_DELTA / (logitStar - logitQ);
  return { pStar, klStar, scoreStar, betaStar };
}
