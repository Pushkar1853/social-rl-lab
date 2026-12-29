import { formatChips, formatSignedBb } from '../game/selectors';
import type { SessionStats as SessionStatsModel } from '../game/session';

interface SessionStatsProps {
  readonly session: SessionStatsModel;
  readonly availableStack: number;
  readonly handId: number;
  readonly onResetStacks: () => void;
}

export function SessionStats({
  session,
  availableStack,
  handId,
  onResetStacks,
}: SessionStatsProps) {
  const profitClass =
    session.netChips > 0
      ? 'rp-positive'
      : session.netChips < 0
        ? 'rp-negative'
        : '';

  return (
    <aside className="rp-session-card" aria-label="Session statistics">
      <div className="rp-session-card__row">
        <span className="rp-kicker">SESSION</span>
        <button
          type="button"
          className="rp-link-btn"
          onClick={onResetStacks}
          title="Reset both stacks to 10,000 chips"
        >
          Reset Stacks
        </button>
      </div>
      <div className="rp-session-card__grid">
        <div>
          <span className="rp-session-card__label">Hand</span>
          <strong className="rp-mono">#{String(handId).padStart(2, '0')}</strong>
        </div>
        <div>
          <span className="rp-session-card__label">Completed</span>
          <strong className="rp-mono">{session.handsCompleted}</strong>
        </div>
        <div>
          <span className="rp-session-card__label">Available</span>
          <strong className="rp-mono">{formatChips(availableStack)}</strong>
        </div>
        <div>
          <span className="rp-session-card__label">Settled P/L</span>
          <strong className={`rp-mono ${profitClass}`}>
            {formatSignedBb(session.netChips)}
          </strong>
        </div>
      </div>
    </aside>
  );
}
