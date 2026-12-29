import { useState } from 'react';
import { formatChips, selectActionEvents } from '../game/selectors';
import type { GameState } from '../game/types';

interface HandHistoryProps {
  readonly state: GameState;
}

export function HandHistory({ state }: HandHistoryProps) {
  const [open, setOpen] = useState(false);
  const actions = selectActionEvents(state);

  return (
    <aside
      className={`rp-history-card${open ? ' is-open' : ''}`}
      aria-label="Betting history"
    >
      <button
        type="button"
        className="rp-history-card__toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="rp-kicker">HISTORY ({actions.length})</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="rp-history-card__list">
          {actions.length === 0 ? (
            <p className="rp-history-card__empty">Blinds posted. Waiting for action.</p>
          ) : (
            <ul>
              {actions.map((ev, idx) => (
                <li key={idx}>
                  <span className="rp-history-street">{ev.street.slice(0, 4)}</span>
                  <span className="rp-history-actor">
                    {ev.seat === 0 ? 'You' : 'AI'}
                  </span>
                  <span className="rp-history-act">
                    {ev.action}
                    {ev.raiseTo !== undefined
                      ? ` to ${formatChips(ev.raiseTo)}`
                      : ev.amount > 0
                        ? ` ${formatChips(ev.amount)}`
                        : ''}
                    {ev.isAllIn ? ' (all-in)' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}
