import { useState } from 'react';
import { formatCard } from '../game/cards';
import { formatChips, formatStreetLabel } from '../game/selectors';
import type { CompletedHandRecord, RecordedDecision } from '../game/session';
import { ActionDistribution } from '../ui/ActionDistribution';
import { BeliefShift } from '../ui/BeliefShift';

interface StrategyReasoningProps {
  readonly lastCompletedHand: CompletedHandRecord | null;
  readonly currentHandDecisions: readonly RecordedDecision[];
  readonly onReturnToTable: () => void;
}

export function StrategyReasoning({
  lastCompletedHand,
  currentHandDecisions,
  onReturnToTable,
}: StrategyReasoningProps) {
  const decisions =
    lastCompletedHand && lastCompletedHand.decisions.length > 0
      ? lastCompletedHand.decisions
      : currentHandDecisions;

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const clampedIdx =
    decisions.length > 0 ? Math.min(selectedIdx, decisions.length - 1) : 0;
  const current = decisions[clampedIdx] ?? null;

  return (
    <section id="rp-beat-03" className="rp-beat">
      <div className="rp-beat__inner">
        <span className="rp-kicker">BEAT 03 · STRATEGY &amp; REASONING</span>
        <h2 className="rp-beat__headline">
          A strong strategy sometimes looks inconsistent.
        </h2>

        <p className="rp-beat__lead">
          In imperfect-information equilibria, the AI intentionally mixes
          between checking, calling, value betting, and bluffing from the exact
          same public state so its range remains balanced and hard to exploit.
        </p>

        {!current ? (
          <div className="rp-empty-timeline">
            <h3>No AI decisions recorded yet</h3>
            <p>
              Play a hand at the table above to capture real belief snapshots,
              mixed-strategy probabilities, and estimated incremental EV for
              each street. We never fabricate a mock session.
            </p>
            <button
              type="button"
              className="rp-btn rp-btn--primary"
              onClick={onReturnToTable}
            >
              Play a hand ↑
            </button>
          </div>
        ) : (
          <div className="rp-timeline-card">
            <div className="rp-timeline-track" role="tablist" aria-label="Recorded AI decisions">
              {decisions.map((dec, idx) => (
                <button
                  key={dec.id}
                  type="button"
                  role="tab"
                  aria-selected={clampedIdx === idx}
                  className={`rp-timeline-node${clampedIdx === idx ? ' is-active' : ''}`}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <span className="rp-kicker">{formatStreetLabel(dec.street)}</span>
                  <strong>{dec.chosenAction}</strong>
                </button>
              ))}
            </div>

            <div className="rp-timeline-detail">
              <div className="rp-timeline-meta">
                <div>
                  <span className="rp-kicker">HAND &amp; STREET</span>
                  <strong className="rp-mono">
                    Hand #{String(current.handId).padStart(2, '0')} ·{' '}
                    {formatStreetLabel(current.street)}
                  </strong>
                </div>
                <div>
                  <span className="rp-kicker">POT AT DECISION</span>
                  <strong className="rp-mono">
                    {formatChips(current.pot)} chips
                  </strong>
                </div>
                <div>
                  <span className="rp-kicker">SAMPLED ACTION</span>
                  <strong className="rp-positive">{current.chosenAction}</strong>
                </div>
                <div>
                  <span className="rp-kicker">BOARD</span>
                  <div className="rp-mini-cards">
                    {current.board.length > 0 ? (
                      current.board.map((c, i) => (
                        <span key={i}>{formatCard(c)}</span>
                      ))
                    ) : (
                      <span className="rp-muted">Preflop</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rp-timeline-columns">
                <div>
                  <h4 className="rp-matrix-heading">
                    Mixed-strategy distribution &amp; EV
                  </h4>
                  <ActionDistribution
                    diagnostics={current.diagnostics}
                    chosenLabel={current.chosenAction}
                  />
                </div>
                <div>
                  <h4 className="rp-matrix-heading">Belief Shift</h4>
                  <BeliefShift shift={current.beliefShift} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
