import { useState } from 'react';
import { formatCard } from '../game/cards';
import type { CompletedHandRecord } from '../game/session';
import { aggregateRangeTo169 } from '../solver/beliefs';
import { CLASS_LABELS, NUM_CLASSES } from '../solver/combinations';
import type { RangeMatrixCell } from '../solver/types';
import { RangeMatrix } from '../ui/RangeMatrix';
import { PBSFlowDiagram } from './PBSFlowDiagram';

interface PublicBeliefStateProps {
  readonly lastCompletedHand: CompletedHandRecord | null;
  readonly liveVisitorMatrix: readonly RangeMatrixCell[];
  readonly liveAiMatrix: readonly RangeMatrixCell[];
}

function probsToMatrix(probs: readonly number[]): readonly RangeMatrixCell[] {
  const maxP = Math.max(0.001, ...probs);
  const cells: RangeMatrixCell[] = new Array(NUM_CLASSES);
  for (let i = 0; i < NUM_CLASSES; i++) {
    const row = Math.floor(i / 13);
    const col = i % 13;
    const p = probs[i] ?? 0;
    const prior = 1 / NUM_CLASSES;
    cells[i] = {
      row,
      col,
      label: CLASS_LABELS[i],
      posterior: p,
      prior,
      density: p / prior,
      intensity: Math.max(0, Math.min(1, p / maxP)),
      combosRemaining: row === col ? 6 : row < col ? 4 : 12,
    };
  }
  return cells;
}

export function PublicBeliefState({
  lastCompletedHand,
  liveVisitorMatrix,
  liveAiMatrix,
}: PublicBeliefStateProps) {
  const streetSnapshots = lastCompletedHand?.streetRanges ?? [];
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const clampedIdx =
    streetSnapshots.length > 0
      ? Math.min(selectedIdx, streetSnapshots.length - 1)
      : 0;
  const activeSnap = streetSnapshots[clampedIdx] ?? null;

  const visitorCells = activeSnap
    ? probsToMatrix(activeSnap.visitorPublic169)
    : liveVisitorMatrix;
  const aiCells = activeSnap
    ? probsToMatrix(activeSnap.aiPublic169)
    : liveAiMatrix;

  // Keep reference to aggregateRangeTo169 clean if needed later
  void aggregateRangeTo169;

  return (
    <section id="rp-beat-02" className="rp-beat">
      <div className="rp-beat__inner">
        <span className="rp-kicker">BEAT 02 · REBEL AND PUBLIC BELIEF STATES</span>
        <h2 className="rp-beat__headline">Search over what both players believe.</h2>

        <p className="rp-beat__lead">
          ReBeL’s core insight is to elevate the search state from a bare public
          board to a <strong>Public Belief State (PBS)</strong>: the public
          history paired with both players’ common-knowledge distributions over
          all 1,326 private hands.
        </p>

        <PBSFlowDiagram />

        <div className="rp-replay-panel">
          <div className="rp-replay-panel__head">
            <div>
              <span className="rp-kicker">
                {activeSnap
                  ? `HAND #${String(lastCompletedHand?.handId ?? 1).padStart(2, '0')} · PUBLIC RANGE REPLAY`
                  : 'LIVE TABLE PUBLIC RANGES'}
              </span>
              <h3>Both public belief distributions side by side</h3>
            </div>

            {streetSnapshots.length > 0 && (
              <div className="rp-street-tabs" role="tablist" aria-label="Street replay selector">
                {streetSnapshots.map((snap, idx) => (
                  <button
                    key={snap.street}
                    type="button"
                    role="tab"
                    aria-selected={clampedIdx === idx}
                    className={`rp-pill-tab${clampedIdx === idx ? ' is-active' : ''}`}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    {snap.street}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeSnap && activeSnap.board.length > 0 && (
            <div className="rp-replay-board">
              <span className="rp-kicker">BOARD</span>
              <div className="rp-mini-cards">
                {activeSnap.board.map((c, i) => (
                  <span key={i}>{formatCard(c)}</span>
                ))}
              </div>
            </div>
          )}

          <div className="rp-dual-matrices">
            <div>
              <h4 className="rp-matrix-heading">Visitor public range</h4>
              <RangeMatrix
                cells={visitorCells}
                compact
                ariaLabel="Visitor public belief range"
              />
            </div>
            <div>
              <h4 className="rp-matrix-heading">AI public range</h4>
              <RangeMatrix
                cells={aiCells}
                compact
                ariaLabel="AI public belief range"
              />
            </div>
          </div>

          <p className="rp-replay-note">
            In the published paper, neural value and policy networks operate
            directly over these 2 × 1,326 distributions. This browser world
            demonstrates the same belief-update structure using a lightweight
            client-side heuristic likelihood model.
          </p>
        </div>
      </div>
    </section>
  );
}
