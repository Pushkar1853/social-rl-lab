import { HUNL_BENCHMARKS } from './paperFacts';

export function BenchmarkChart() {
  const barAreaLeft = 92;
  const barAreaRight = 328;
  const barAreaW = barAreaRight - barAreaLeft;

  return (
    <div className="rp-bench-wrap">
      <div className="rp-bench-grid">
        {HUNL_BENCHMARKS.map((group) => {
          const toX = (val: number) =>
            barAreaLeft + (Math.max(0, val) / group.scaleMax) * barAreaW;

          return (
            <figure key={group.id} className="rp-bench-card">
              <figcaption className="rp-bench-card__head">
                <h4>{group.opponent}</h4>
                <span>{group.note}</span>
              </figcaption>

              <svg
                viewBox="0 0 420 156"
                className="rp-bench-svg"
                role="img"
                aria-label={`HUNL benchmark results ${group.opponent} in mbb per game`}
              >
                {/* Zero baseline */}
                <line
                  x1={barAreaLeft}
                  y1={12}
                  x2={barAreaLeft}
                  y2={132}
                  stroke="#475569"
                  strokeWidth="1.2"
                />
                {/* Max scale reference tick */}
                <line
                  x1={barAreaRight}
                  y1={12}
                  x2={barAreaRight}
                  y2={132}
                  stroke="#1E293B"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />

                {group.observations.map((obs, idx) => {
                  const y = 20 + idx * 28;
                  const barH = 16;
                  const midY = y + barH / 2;

                  if (obs.mean === null || obs.sd === null) {
                    return (
                      <g key={obs.bot}>
                        <text
                          x={barAreaLeft - 10}
                          y={midY + 4}
                          textAnchor="end"
                          className="rp-svg-label"
                        >
                          {obs.bot}
                        </text>
                        <text
                          x={barAreaLeft + 10}
                          y={midY + 4}
                          className="rp-svg-missing"
                        >
                          —
                        </text>
                      </g>
                    );
                  }

                  const xEnd = toX(obs.mean);
                  const errLo = toX(obs.mean - obs.sd);
                  const errHi = toX(Math.min(group.scaleMax, obs.mean + obs.sd));

                  return (
                    <g key={obs.bot}>
                      <text
                        x={barAreaLeft - 10}
                        y={midY + 4}
                        textAnchor="end"
                        className={`rp-svg-label${obs.isRebel ? ' is-rebel' : ''}`}
                      >
                        {obs.bot}
                      </text>
                      <rect
                        x={barAreaLeft}
                        y={y}
                        width={Math.max(2, xEnd - barAreaLeft)}
                        height={barH}
                        rx="3"
                        fill={obs.isRebel ? '#10B981' : '#536884'}
                      />
                      {/* White capped ±1 SD error bar */}
                      <line
                        x1={errLo}
                        y1={midY}
                        x2={errHi}
                        y2={midY}
                        stroke="#F8FAFC"
                        strokeWidth="1.25"
                      />
                      <line
                        x1={errLo}
                        y1={midY - 4}
                        x2={errLo}
                        y2={midY + 4}
                        stroke="#F8FAFC"
                        strokeWidth="1.25"
                      />
                      <line
                        x1={errHi}
                        y1={midY - 4}
                        x2={errHi}
                        y2={midY + 4}
                        stroke="#F8FAFC"
                        strokeWidth="1.25"
                      />
                      <text
                        x={errHi + 7}
                        y={midY + 4}
                        className={`rp-svg-val${obs.isRebel ? ' is-rebel' : ''}`}
                      >
                        +{obs.mean} ± {obs.sd}
                      </text>
                    </g>
                  );
                })}

                <text x={barAreaLeft} y={148} className="rp-svg-axis">
                  0
                </text>
                <text
                  x={barAreaRight}
                  y={148}
                  textAnchor="end"
                  className="rp-svg-axis"
                >
                  +{group.scaleMax} mbb/g
                </text>
              </svg>
            </figure>
          );
        })}
      </div>

      {/* Accessible HTML data table mirroring Table 1 */}
      <div className="rp-table-scroll">
        <table className="rp-data-table">
          <caption>
            Table 1 — Heads-up No-Limit Texas Hold’em (mbb/g, ±1 SD). Positive
            values indicate the evaluated bot won.
          </caption>
          <thead>
            <tr>
              <th scope="col">Bot</th>
              <th scope="col">Slumbot</th>
              <th scope="col">BabyTartanian8</th>
              <th scope="col">LBR</th>
              <th scope="col">Top humans</th>
            </tr>
          </thead>
          <tbody>
            {['ReBeL', 'Libratus', 'DeepStack', 'Modicum'].map((botName) => (
              <tr
                key={botName}
                className={botName === 'ReBeL' ? 'is-rebel' : undefined}
              >
                <th scope="row">{botName}</th>
                {HUNL_BENCHMARKS.map((g) => {
                  const obs = g.observations.find((o) => o.bot === botName);
                  return (
                    <td key={g.id} className="rp-mono">
                      {obs && obs.mean !== null && obs.sd !== null
                        ? `+${obs.mean} ± ${obs.sd}`
                        : '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
