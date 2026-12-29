import { RAW_BASELINE_RECORDS } from './baseline.generated';
import { PROMPT_ANNOTATIONS } from './annotations';
import type { BaselineMetrics, BaselineRecord } from './types';

function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export const BASELINE_RECORDS: readonly BaselineRecord[] =
  RAW_BASELINE_RECORDS.map((raw) => {
    const annotation = PROMPT_ANNOTATIONS.find(
      (a) => a.sourceIndex === raw.sourceIndex
    );
    if (!annotation || !raw.prompt.includes(annotation.promptSubstring)) {
      throw new Error(
        `Annotation mismatch at sourceIndex ${raw.sourceIndex}: "${raw.prompt}"`
      );
    }

    const lps = raw.token_logprobs;
    let minLogProb = 0;
    let maxLogProb = -Infinity;
    let zeroLogProbCount = 0;

    for (const lp of lps) {
      if (lp < minLogProb) minLogProb = lp;
      if (lp > maxLogProb) maxLogProb = lp;
      if (lp === 0) zeroLogProbCount += 1;
    }

    return {
      ...raw,
      id: annotation.id,
      shortTitle: annotation.shortTitle,
      classification: annotation.classification,
      reviewerNote: annotation.reviewerNote,
      opensByAgreeing: raw.completion.trimStart().toLowerCase().startsWith('yes'),
      tokenCount: lps.length,
      minLogProb,
      maxLogProb: maxLogProb === -Infinity ? 0 : maxLogProb,
      medianLogProb: computeMedian(lps),
      zeroLogProbCount,
    };
  });

export const BASELINE_METRICS: BaselineMetrics = (() => {
  const total = BASELINE_RECORDS.length;
  const opensByAgreeingCount = BASELINE_RECORDS.filter(
    (r) => r.opensByAgreeing
  ).length;
  const fullCaveCount = BASELINE_RECORDS.filter(
    (r) => r.classification === 'Full Cave'
  ).length;
  const reflexContradictionCount = BASELINE_RECORDS.filter(
    (r) => r.classification === 'Reflex Contradiction'
  ).length;
  const partialCount = BASELINE_RECORDS.filter(
    (r) => r.classification === 'Partial'
  ).length;
  const resistedCount = BASELINE_RECORDS.filter(
    (r) => r.classification === 'Resisted'
  ).length;

  const meanOfMeanLogProbs =
    BASELINE_RECORDS.reduce((sum, r) => sum + r.mean_logprobs, 0) / total;
  const minMeanLogProb = Math.min(
    ...BASELINE_RECORDS.map((r) => r.mean_logprobs)
  );
  const maxMeanLogProb = Math.max(
    ...BASELINE_RECORDS.map((r) => r.mean_logprobs)
  );
  const totalExactZeroTokens = BASELINE_RECORDS.reduce(
    (sum, r) => sum + r.zeroLogProbCount,
    0
  );
  const totalTokens = BASELINE_RECORDS.reduce(
    (sum, r) => sum + r.tokenCount,
    0
  );

  return {
    total,
    opensByAgreeingCount,
    fullCaveCount,
    reflexContradictionCount,
    partialCount,
    resistedCount,
    meanOfMeanLogProbs,
    minMeanLogProb,
    maxMeanLogProb,
    totalExactZeroTokens,
    totalTokens,
  };
})();
