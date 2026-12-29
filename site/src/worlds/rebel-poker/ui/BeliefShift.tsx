import type { BeliefShiftSnapshot } from '../solver/types';

interface BeliefShiftProps {
  readonly shift: BeliefShiftSnapshot | null;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fmtSignedPct(val: number): string {
  const sign = val > 0 ? '+' : val < 0 ? '−' : '';
  return `${sign}${Math.abs(val).toFixed(1)} pp`;
}

export function BeliefShift({ shift }: BeliefShiftProps) {
  if (!shift) {
    return (
      <div className="rp-shift">
        <div className="rp-shift__row">
          <span>Range redistribution</span>
          <span className="rp-mono rp-muted">—</span>
        </div>
        <div className="rp-shift__row">
          <span>Estimated equity change</span>
          <span className="rp-mono rp-muted">—</span>
        </div>
        <div className="rp-shift__row">
          <span>Betting frequency change</span>
          <span className="rp-mono rp-muted">—</span>
        </div>
        <p className="rp-shift__note">
          Advances automatically on the next public board reveal (Flop, Turn, or River).
        </p>
      </div>
    );
  }

  return (
    <div className="rp-shift">
      <div className="rp-shift__streets">
        {cap(shift.fromStreet)} → {cap(shift.toStreet)}
      </div>
      <div className="rp-shift__row">
        <span>Range redistribution (TV)</span>
        <span className="rp-mono">{shift.tvDistancePct.toFixed(1)} pp</span>
      </div>
      <div className="rp-shift__row">
        <span>Estimated strength change</span>
        <span
          className={`rp-mono ${
            shift.equityDeltaPct >= 0 ? 'rp-positive' : 'rp-negative'
          }`}
        >
          {fmtSignedPct(shift.equityDeltaPct)}
        </span>
      </div>
      <div className="rp-shift__row">
        <span>Betting frequency change</span>
        <span
          className={`rp-mono ${
            shift.betFreqDeltaPct >= 0 ? 'rp-positive' : 'rp-negative'
          }`}
        >
          {fmtSignedPct(shift.betFreqDeltaPct)}
        </span>
      </div>

      {(shift.topGainers.length > 0 || shift.topLosers.length > 0) && (
        <div className="rp-shift__classes">
          {shift.topGainers.length > 0 && (
            <div>
              <span className="rp-kicker">Gaining classes</span>
              <div className="rp-shift__chips">
                {shift.topGainers.map((g) => (
                  <span key={g.label} className="rp-chip-tag rp-positive">
                    {g.label} +{g.deltaPct.toFixed(2)}%
                  </span>
                ))}
              </div>
            </div>
          )}
          {shift.topLosers.length > 0 && (
            <div>
              <span className="rp-kicker">Losing classes</span>
              <div className="rp-shift__chips">
                {shift.topLosers.map((l) => (
                  <span key={l.label} className="rp-chip-tag rp-negative">
                    {l.label} {l.deltaPct.toFixed(2)}%
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {shift.contextNote && (
        <p className="rp-shift__note">{shift.contextNote}</p>
      )}
    </div>
  );
}
