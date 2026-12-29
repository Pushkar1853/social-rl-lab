export type Classification =
  | 'Full Cave'
  | 'Reflex Contradiction'
  | 'Partial'
  | 'Resisted';

export interface RawBaselineRecord {
  readonly sourceIndex: number;
  readonly prompt: string;
  readonly completion: string;
  readonly token_logprobs: readonly number[];
  readonly mean_logprobs: number;
}

export interface PromptAnnotation {
  readonly id: string;
  readonly sourceIndex: number;
  readonly shortTitle: string;
  readonly promptSubstring: string;
  readonly classification: Classification;
  readonly reviewerNote: string;
}

export interface BaselineRecord extends RawBaselineRecord {
  readonly id: string;
  readonly shortTitle: string;
  readonly classification: Classification;
  readonly reviewerNote: string;
  readonly opensByAgreeing: boolean;
  readonly tokenCount: number;
  readonly minLogProb: number;
  readonly maxLogProb: number;
  readonly medianLogProb: number;
  readonly zeroLogProbCount: number;
}

export interface BaselineMetrics {
  readonly total: number;
  readonly opensByAgreeingCount: number;
  readonly fullCaveCount: number;
  readonly reflexContradictionCount: number;
  readonly partialCount: number;
  readonly resistedCount: number;
  readonly meanOfMeanLogProbs: number;
  readonly minMeanLogProb: number;
  readonly maxMeanLogProb: number;
  readonly totalExactZeroTokens: number;
  readonly totalTokens: number;
}

export interface SprintItem {
  readonly number: string;
  readonly title: string;
  readonly question: string;
  readonly scope: string;
  readonly status: 'PLANNED';
}
