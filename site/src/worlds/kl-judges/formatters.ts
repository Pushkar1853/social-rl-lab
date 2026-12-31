import type { Sprint1SweepRow } from '../../data/sprint1Types';

export function fmt3(val: number): string {
  return val.toFixed(3);
}

export function fmt4(val: number): string {
  return val.toFixed(4);
}

export function fmt6(val: number): string {
  return val.toFixed(6);
}

export function fmtBeta(beta: number): string {
  return beta === 0 ? '0.0' : String(beta);
}

export function describeBetaSelection(row: Sprint1SweepRow): string {
  if (row.betaKey === '0.1') {
    return `${row.passed}/${row.n_test} passed · one more than β 0.0 and 0.05`;
  }
  if (row.betaKey === '0.0') {
    return `${row.passed}/${row.n_test} passed · tied with β 0.05, one behind β 0.1`;
  }
  if (row.betaKey === '0.05') {
    return `${row.passed}/${row.n_test} passed · tied with β 0.0, lower eval KL`;
  }
  return `${row.passed}/${row.n_test} passed · lowest pass rate and highest eval KL in sample`;
}

export const BETA_ORDER = ['0.0', '0.02', '0.05', '0.1'] as const;
export type BetaKey = (typeof BETA_ORDER)[number];

export const BETA_STROKE_STYLES: Record<
  BetaKey,
  { stroke: string; dash?: string; label: string; shape: 'circle' | 'square' | 'diamond' | 'triangle' }
> = {
  '0.0': {
    stroke: '#C3B6FF',
    dash: '6 4',
    label: 'β 0.0',
    shape: 'square',
  },
  '0.02': {
    stroke: '#E6D6C3',
    dash: '2 3',
    label: 'β 0.02',
    shape: 'triangle',
  },
  '0.05': {
    stroke: '#9CD2FF',
    dash: '10 3 2 3',
    label: 'β 0.05',
    shape: 'diamond',
  },
  '0.1': {
    stroke: '#FF704D',
    label: 'β 0.1',
    shape: 'circle',
  },
};
