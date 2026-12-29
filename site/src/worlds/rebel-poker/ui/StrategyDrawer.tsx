import { formatStreetLabel } from '../game/selectors';
import type {
  BeliefShiftSnapshot,
  RangeMatrixCell,
  SolverResponse,
} from '../solver/types';
import { ActionDistribution } from './ActionDistribution';
import { BeliefShift } from './BeliefShift';
import { RangeMatrix } from './RangeMatrix';

interface StrategyDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly visitorMatrix169: readonly RangeMatrixCell[];
  readonly lastDecision: SolverResponse | null;
  readonly beliefShift: BeliefShiftSnapshot | null;
  readonly onJumpToMethodology: () => void;
}

export function StrategyDrawer({
  open,
  onClose,
  visitorMatrix169,
  lastDecision,
  beliefShift,
  onJumpToMethodology,
}: StrategyDrawerProps) {
  return (
    <aside
      id="rp-strategy-drawer"
      className={`rp-drawer${open ? ' is-open' : ''}`}
      aria-label="Strategy and belief-state diagnostics"
      aria-hidden={!open}
    >
      <div className="rp-drawer__header">
        <span className="rp-kicker">STRATEGY</span>
        <button
          type="button"
          className="rp-drawer__close"
          onClick={onClose}
          aria-label="Close strategy drawer"
        >
          ×
        </button>
      </div>

      <div className="rp-drawer__body">
        <section className="rp-drawer__section">
          <h3 className="rp-drawer__title">Estimated visitor range</h3>
          <p className="rp-drawer__sub">
            AI cannot see your cards. Updating heuristic beliefs over 1,326
            possible combinations.
          </p>
          <RangeMatrix cells={visitorMatrix169} />
        </section>

        <section className="rp-drawer__section">
          <div className="rp-drawer__section-head">
            <h3 className="rp-drawer__title">Last AI decision</h3>
            {lastDecision && (
              <span className="rp-kicker">
                {formatStreetLabel(lastDecision.street)}
              </span>
            )}
          </div>
          <ActionDistribution
            diagnostics={lastDecision?.diagnostics ?? null}
            chosenLabel={lastDecision?.chosenLabel}
          />
        </section>

        <section className="rp-drawer__section">
          <h3 className="rp-drawer__title">Belief Shift</h3>
          <BeliefShift shift={beliefShift} />
        </section>

        <section className="rp-drawer__section rp-drawer__diagnostics">
          <div className="rp-diag-row">
            <span>Search depth</span>
            <span className="rp-mono">
              {lastDecision ? `${lastDecision.searchDepth} plies` : '—'}
            </span>
          </div>
          <div className="rp-diag-row">
            <span>Traversals</span>
            <span className="rp-mono">
              {lastDecision ? lastDecision.traversals : '—'}
            </span>
          </div>
          <div className="rp-diag-row">
            <span>Computation time</span>
            <span className="rp-mono">
              {lastDecision ? `${lastDecision.computeMs} ms` : '—'}
            </span>
          </div>
        </section>
      </div>

      <footer className="rp-drawer__footer">
        <p>
          Illustrative client-side belief-state solver (not the original trained
          ReBeL neural network).
        </p>
        <button
          type="button"
          className="rp-link-btn"
          onClick={onJumpToMethodology}
        >
          Methodology ↗
        </button>
      </footer>
    </aside>
  );
}
