/**
 * Regret matching:
 * sigma(a) = max(R(a), 0) / sum_b max(R(b), 0)
 * Falls back to uniform over legal actions when all positive regrets are zero.
 */
export function regretMatch(regrets: Float64Array, out?: Float64Array): Float64Array {
  const n = regrets.length;
  const strategy = out ?? new Float64Array(n);
  let posSum = 0;
  for (let i = 0; i < n; i++) {
    const r = regrets[i] > 0 ? regrets[i] : 0;
    strategy[i] = r;
    posSum += r;
  }
  if (posSum > 1e-12) {
    const inv = 1 / posSum;
    for (let i = 0; i < n; i++) {
      strategy[i] *= inv;
    }
  } else if (n > 0) {
    const u = 1 / n;
    for (let i = 0; i < n; i++) {
      strategy[i] = u;
    }
  }
  return strategy;
}

export function normalizeAverageStrategy(strategySum: Float64Array): Float64Array {
  const n = strategySum.length;
  const avg = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += strategySum[i];
  if (sum > 1e-12) {
    const inv = 1 / sum;
    for (let i = 0; i < n; i++) avg[i] = strategySum[i] * inv;
  } else if (n > 0) {
    const u = 1 / n;
    for (let i = 0; i < n; i++) avg[i] = u;
  }
  return avg;
}
