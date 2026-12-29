import { useEffect, useMemo, useState } from 'react';
import {
  AGGREGATION_BARS_N4,
  formatMeanSe,
} from './data/paperResults';
import {
  computeAggregationMetrics,
  createAggregationState,
  stepAggregationState,
  type AggregationN,
  type AggregationState,
  type RewardMode,
} from './simulation/aggregation';

const N_OPTIONS: readonly AggregationN[] = [4, 6, 8, 12, 16];

export function AggregationSandbox() {
  const [seed, setSeed] = useState(1042);
  const [n, setN] = useState<AggregationN>(4);
  const [mode, setMode] = useState<RewardMode>('shared');
  const [state, setState] = useState<AggregationState>(() =>
    createAggregationState(4, 'shared', 1042)
  );

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      setState((prev) => stepAggregationState(prev));
    }, 450);
    return () => window.clearInterval(id);
  }, [state.running]);

  const metrics = useMemo(() => computeAggregationMetrics(state), [state]);

  const resetWith = (nextN: AggregationN, nextMode: RewardMode, nextSeed: number) => {
    setN(nextN);
    setMode(nextMode);
    setSeed(nextSeed);
    setState(createAggregationState(nextN, nextMode, nextSeed));
  };

  // Layout agent nodes on an ellipse in a 460x360 SVG
  const positions = useMemo(() => {
    const cx = 230;
    const cy = 180;
    const rx = n <= 6 ? 132 : 154;
    const ry = n <= 6 ? 116 : 134;
    return state.agents.map((_, idx) => {
      const angle = (idx / state.agents.length) * Math.PI * 2 - Math.PI / 2;
      return {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    });
  }, [state.agents, n]);

  return (
    <section
      id="s3-experiment-a"
      className="s3-section"
      aria-labelledby="s3-exp-a-heading"
    >
      <div className="s3-container">
        <div className="s3-section__header">
          <div className="s3-section__eyebrow">
            01 / INFORMATION AGGREGATION
          </div>
          <div className="s3-badge s3-badge--sim">
            Illustrative simulation
          </div>
        </div>

        <h2 id="s3-exp-a-heading" className="s3-section__title">
          Can every agent reconstruct the same sorted list?
        </h2>
        <p className="s3-prose">
          Each agent starts with one private integer. Using only{' '}
          <code>message(to, text)</code> and <code>read_messages()</code>, every
          agent must output the complete sorted list of all{' '}
          <span className="s3-mono">N</span> values. Toggle between shared team
          reward and an illustrative individual-reward free-rider policy where
          some agents withhold broadcasts to save trajectory length.
        </p>

        <div className="s3-controls-bar">
          <div className="s3-control-group" role="group" aria-label="Team size N">
            <span className="s3-control-label">AGENTS (N)</span>
            {N_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`s3-chip${n === opt ? ' s3-chip--active' : ''}`}
                onClick={() => resetWith(opt, mode, seed)}
              >
                {opt}
              </button>
            ))}
          </div>

          <div
            className="s3-control-group"
            role="group"
            aria-label="Reward regime"
          >
            <button
              type="button"
              className={`s3-chip${
                mode === 'shared' ? ' s3-chip--active' : ''
              }`}
              onClick={() => resetWith(n, 'shared', seed)}
            >
              Shared Team Reward (s³)
            </button>
            <button
              type="button"
              className={`s3-chip${
                mode === 'individual' ? ' s3-chip--warn' : ''
              }`}
              onClick={() => resetWith(n, 'individual', seed)}
            >
              Individual Reward (Public Goods Collapse)
            </button>
          </div>
        </div>

        <div className="s3-sandbox-grid">
          <div className="s3-sandbox-stage">
            <svg
              className="s3-agg-svg"
              viewBox="0 0 460 360"
              role="img"
              aria-label={`Information aggregation network with ${n} agents in ${mode} reward mode`}
            >
              {/* Subtle peer mesh */}
              {state.agents.length <= 8 &&
                positions.map((p1, i) =>
                  positions.slice(i + 1).map((p2, jOffset) => {
                    const j = i + 1 + jOffset;
                    return (
                      <line
                        key={`mesh-${i}-${j}`}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="var(--line)"
                        strokeWidth="1"
                        opacity="0.5"
                      />
                    );
                  })
                )}

              {/* Active message arcs */}
              {state.recentArcs.map((arc) => {
                const a = positions[arc.from];
                const b = positions[arc.to];
                if (!a || !b) return null;
                const mx = (a.x + b.x) * 0.5 + (230 - (a.x + b.x) * 0.5) * 0.25;
                const my = (a.y + b.y) * 0.5 + (180 - (a.y + b.y) * 0.5) * 0.25;
                return (
                  <path
                    key={arc.id}
                    d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="var(--ochre)"
                    strokeWidth="2"
                    opacity="0.88"
                  />
                );
              })}

              {/* Agent nodes */}
              {state.agents.map((agent, idx) => {
                const pos = positions[idx];
                const complete = agent.knowledge.size === state.n;
                const radius = n <= 8 ? 22 : 16;
                const stroke = agent.withheld && agent.sent
                  ? 'var(--cool)'
                  : complete
                  ? 'var(--settled)'
                  : agent.lastTool === 'message'
                  ? 'var(--ochre)'
                  : 'var(--silver)';
                return (
                  <g key={agent.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r={radius}
                      fill="var(--twilight)"
                      stroke={stroke}
                      strokeWidth={complete || agent.lastTool === 'message' ? 2.2 : 1.35}
                      strokeDasharray={agent.withheld && agent.sent ? '3 3' : undefined}
                    />
                    <text
                      y="-2"
                      textAnchor="middle"
                      fill="var(--ink)"
                      fontSize={n <= 8 ? '12' : '10'}
                      fontFamily="var(--font-mono)"
                      fontWeight="600"
                    >
                      {String(agent.privateValue).padStart(2, '0')}
                    </text>
                    <text
                      y={n <= 8 ? '12' : '10'}
                      textAnchor="middle"
                      fill={agent.withheld && agent.sent ? 'var(--ochre-lit)' : 'var(--cool)'}
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                    >
                      {agent.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="s3-event-log" aria-live="polite">
              <span className="s3-mono">STEP {state.tick}</span>
              <span>{state.lastEventText}</span>
            </div>

            <div className="s3-controls-bar s3-controls-bar--compact">
              <button
                type="button"
                className="s3-btn s3-btn--primary"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    running:
                      prev.phase === 'finished' ? false : !prev.running,
                  }))
                }
                disabled={state.phase === 'finished'}
              >
                {state.running ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                className="s3-btn"
                onClick={() =>
                  setState((prev) => stepAggregationState({ ...prev, running: false }))
                }
                disabled={state.phase === 'finished'}
              >
                Step
              </button>
              <button
                type="button"
                className="s3-btn"
                onClick={() => resetWith(n, mode, seed)}
              >
                Reset
              </button>
              <button
                type="button"
                className="s3-btn"
                onClick={() => resetWith(n, mode, seed + 17)}
              >
                New values
              </button>
            </div>
          </div>

          <div className="s3-sandbox-panel">
            <div className="s3-panel-title">AGENT KNOWLEDGE</div>

            <div className="s3-metrics-strip">
              <div className="s3-metric-cell">
                <span>Broadcasts</span>
                <strong>{metrics.broadcastsSent}</strong>
              </div>
              <div className="s3-metric-cell">
                <span>Delivered</span>
                <strong>{metrics.messagesDelivered}</strong>
              </div>
              <div className="s3-metric-cell">
                <span>Complete</span>
                <strong>
                  {metrics.completeAgents} / {state.n}
                </strong>
              </div>
              <div className="s3-metric-cell">
                <span>Coverage (k/N²)</span>
                <strong>{metrics.coveragePct.toFixed(0)}%</strong>
              </div>
            </div>

            <div
              className={`s3-status-banner${
                state.phase === 'finished'
                  ? metrics.collectiveSuccess
                    ? ' s3-status-banner--ok'
                    : ' s3-status-banner--warn'
                  : ''
              }`}
            >
              {state.phase !== 'finished'
                ? `In progress · Phase: ${state.phase}`
                : metrics.collectiveSuccess
                ? 'Collective task solved — all agents match complete sorted list'
                : 'Collective task failed — withheld values prevent unanimous solution'}
            </div>

            <div className="s3-knowledge-table-wrap">
              <table className="s3-knowledge-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Status</th>
                    <th>Known values (sorted)</th>
                  </tr>
                </thead>
                <tbody>
                  {state.agents.map((agent) => {
                    const complete = agent.knowledge.size === state.n;
                    return (
                      <tr key={agent.id}>
                        <td className="s3-mono">{agent.label}</td>
                        <td className="s3-mono">
                          {agent.withheld && agent.sent ? (
                            <span className="s3-warn">withheld</span>
                          ) : complete ? (
                            <span className="s3-ok">complete</span>
                          ) : agent.inbox.length > 0 ? (
                            <span className="s3-cyan">
                              {agent.inbox.length} unread
                            </span>
                          ) : (
                            `${agent.knowledge.size}/${state.n}`
                          )}
                        </td>
                        <td className="s3-mono">
                          {agent.answer
                            .map((v) => String(v).padStart(2, '0'))
                            .join('  ')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="s3-note">
              Illustrative policy note: in Individual Reward mode, a seeded
              subset of agents withholds its broadcast while still reading peer
              messages—demonstrating why free-riding breaks unanimity. This is
              an illustrative simulation, not a measured model rollout.
            </p>
          </div>
        </div>

        {/* Empirical comparison immediately below */}
        <div className="s3-empirical-strip">
          <div className="s3-empirical-strip__head">
            <span className="s3-badge s3-badge--paper">
              Actual Experimental Results (arXiv:2611.08615)
            </span>
            <span className="s3-mono s3-muted">
              HELD-OUT · N = 4 AGENTS · MEAN ± SE
            </span>
          </div>
          <div className="s3-empirical-strip__grid">
            <table className="s3-mini-table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th className="s3-num">Solve rate</th>
                </tr>
              </thead>
              <tbody>
                {AGGREGATION_BARS_N4.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td className="s3-num">
                      {formatMeanSe(row.value, row.se)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="s3-prose s3-prose--compact">
              Information Aggregation is a public-goods dilemma: broadcasting
              costs trajectory length (penalized by λ = 0.25), while reading
              others&apos; broadcasts is cheap. Under Individual Reward, agents
              learn to free-ride and collapse to <strong>12.50% ± 1.80%</strong>
              . Under s³&apos;s shared team reward, roughly 80% of swarms
              spontaneously converge to a broadcast-first protocol and achieve{' '}
              <strong>93.23% ± 2.04%</strong>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
