import { useEffect, useMemo, useState } from 'react';
import {
  EXPLORATION_BARS_N4,
  formatMeanSe,
} from './data/paperResults';
import {
  computeExplorationMetrics,
  createExplorationState,
  stepExplorationState,
  type ExplorationN,
  type ExplorationState,
} from './simulation/exploration';

const N_OPTIONS: readonly ExplorationN[] = [2, 4, 6, 8];
const AGENT_COLORS = [
  'var(--ochre)',
  'var(--settled)',
  'var(--silver)',
  'var(--ochre-lit)',
  'var(--ink)',
  'var(--cool)',
  'var(--mist)',
  'var(--light)',
];

export function ExplorationSandbox() {
  const [seed, setSeed] = useState(3910);
  const [n, setN] = useState<ExplorationN>(4);
  const [comms, setComms] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [state, setState] = useState<ExplorationState>(() =>
    createExplorationState(4, true, 3910)
  );

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      setState((prev) => stepExplorationState(prev));
    }, 180);
    return () => window.clearInterval(id);
  }, [state.running]);

  const metrics = useMemo(() => computeExplorationMetrics(state), [state]);

  const resetWith = (
    nextN: ExplorationN,
    nextComms: boolean,
    nextSeed: number
  ) => {
    setN(nextN);
    setComms(nextComms);
    setSeed(nextSeed);
    setState(createExplorationState(nextN, nextComms, nextSeed));
  };

  // Compute responsive viewBox for zoom control centered on (450, 280)
  const vbWidth = 900 / zoom;
  const vbHeight = 560 / zoom;
  const vbX = 450 - vbWidth / 2;
  const vbY = 280 - vbHeight / 2;

  return (
    <section
      id="s3-experiment-b"
      className="s3-section"
      aria-labelledby="s3-exp-b-heading"
    >
      <div className="s3-container">
        <div className="s3-section__header">
          <div className="s3-section__eyebrow">
            02 / DECENTRALIZED EXPLORATION
          </div>
          <div className="s3-badge s3-badge--sim">
            Illustrative simulation
          </div>
        </div>

        <h2 id="s3-exp-b-heading" className="s3-section__title">
          Searching a 391-room branching maze without redundant paths
        </h2>
        <p className="s3-prose">
          Multiple explorers spawn in the central hub of a seeded 391-room
          branching tree containing one hidden exit. With{' '}
          <strong>Communication ON</strong>, agents broadcast branch claims and
          explored updates to divide the tree. With{' '}
          <strong>Communication OFF</strong>, agents explore independently and
          frequently duplicate teammates&apos; corridors (highlighted in amber).
        </p>

        <div className="s3-controls-bar">
          <div className="s3-control-group" role="group" aria-label="Explorer count">
            <span className="s3-control-label">AGENTS (N)</span>
            {N_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`s3-chip${n === opt ? ' s3-chip--active' : ''}`}
                onClick={() => resetWith(opt, comms, seed)}
              >
                {opt}
              </button>
            ))}
          </div>

          <div
            className="s3-control-group"
            role="group"
            aria-label="Communication toggle"
          >
            <button
              type="button"
              className={`s3-chip${comms ? ' s3-chip--active' : ''}`}
              onClick={() => resetWith(n, true, seed)}
            >
              Communication ON (Branch Sharing)
            </button>
            <button
              type="button"
              className={`s3-chip${!comms ? ' s3-chip--warn' : ''}`}
              onClick={() => resetWith(n, false, seed)}
            >
              Communication OFF (Independent)
            </button>
          </div>
        </div>

        <div className="s3-sandbox-grid s3-sandbox-grid--wide-stage">
          <div className="s3-sandbox-stage">
            <div className="s3-tree-toolbar">
              <div className="s3-legend-inline">
                <span>
                  <i style={{ background: 'var(--slate)' }} /> Unexplored
                </span>
                <span>
                  <i style={{ background: 'var(--settled)' }} /> Explored
                </span>
                <span>
                  <i style={{ background: 'var(--ochre)' }} /> Duplicate search
                </span>
                <span>
                  <i style={{ background: 'var(--ink)' }} /> Exit
                </span>
              </div>
              <div className="s3-zoom-controls">
                <button
                  type="button"
                  className="s3-btn s3-btn--xs"
                  onClick={() => setZoom((z) => Math.max(1, +(z - 0.35).toFixed(2)))}
                  aria-label="Zoom out maze"
                >
                  −
                </button>
                <span className="s3-mono">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  className="s3-btn s3-btn--xs"
                  onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.35).toFixed(2)))}
                  aria-label="Zoom in maze"
                >
                  +
                </button>
              </div>
            </div>

            <svg
              className="s3-tree-svg"
              viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
              role="img"
              aria-label={`391-room branching tree exploration with ${n} agents and communication ${comms ? 'ON' : 'OFF'}`}
            >
              {/* Tree edges */}
              {state.rooms.map((room) => {
                if (room.parent === null) return null;
                const parent = state.rooms[room.parent];
                const visits = state.visitCounts[room.id];
                const isClaimed = comms && state.claims.has(room.id) && visits === 0;
                const stroke =
                  visits > 1
                    ? 'var(--ochre)'
                    : visits === 1
                    ? 'var(--settled)'
                    : isClaimed
                    ? 'var(--silver)'
                    : 'var(--slate)';
                return (
                  <line
                    key={`e-${room.id}`}
                    x1={parent.x}
                    y1={parent.y}
                    x2={room.x}
                    y2={room.y}
                    stroke={stroke}
                    strokeWidth={visits > 0 ? 1.65 : 0.9}
                    strokeDasharray={isClaimed ? '3 2' : undefined}
                    opacity={visits > 0 ? 0.9 : 0.65}
                  />
                );
              })}

              {/* Tree rooms */}
              {state.rooms.map((room) => {
                const visits = state.visitCounts[room.id];
                if (room.isExit) {
                  const found = state.exitTick !== null;
                  return (
                    <g key={`r-${room.id}`}>
                      <circle
                        cx={room.x}
                        cy={room.y}
                        r={found ? 7.5 : 5}
                        fill={found ? 'var(--ochre-lit)' : 'var(--twilight)'}
                        stroke="var(--ink)"
                        strokeWidth="2"
                      />
                    </g>
                  );
                }
                if (visits === 0 && room.id !== 0) return null;
                return (
                  <circle
                    key={`r-${room.id}`}
                    cx={room.x}
                    cy={room.y}
                    r={room.id === 0 ? 4.5 : visits > 1 ? 2.6 : 2.1}
                    fill={
                      room.id === 0
                        ? 'var(--ink)'
                        : visits > 1
                        ? 'var(--ochre)'
                        : 'var(--settled)'
                    }
                  />
                );
              })}

              {/* Active explorers */}
              {state.agents.map((agent) => {
                const room = state.rooms[agent.roomId];
                const col = AGENT_COLORS[agent.id % AGENT_COLORS.length];
                return (
                  <g
                    key={`ag-${agent.id}`}
                    transform={`translate(${room.x}, ${room.y})`}
                  >
                    <circle r="7" fill={col} opacity="0.24" />
                    <circle
                      r="3.8"
                      fill={col}
                      stroke="var(--night)"
                      strokeWidth="1.2"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="s3-controls-bar s3-controls-bar--compact">
              <button
                type="button"
                className="s3-btn s3-btn--primary"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    running:
                      prev.exitTick !== null || prev.exhausted
                        ? false
                        : !prev.running,
                  }))
                }
                disabled={state.exitTick !== null || state.exhausted}
              >
                {state.running ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                className="s3-btn"
                onClick={() =>
                  setState((prev) =>
                    stepExplorationState({ ...prev, running: false })
                  )
                }
                disabled={state.exitTick !== null || state.exhausted}
              >
                Step
              </button>
              <button
                type="button"
                className="s3-btn"
                onClick={() => resetWith(n, comms, seed)}
              >
                Reset
              </button>
              <button
                type="button"
                className="s3-btn"
                onClick={() => resetWith(n, comms, seed + 29)}
              >
                New tree
              </button>
            </div>
          </div>

          <div className="s3-sandbox-panel">
            <div className="s3-panel-title">LIVE EXPLORATION METRICS</div>

            <div className="s3-metrics-strip s3-metrics-strip--two">
              <div className="s3-metric-cell">
                <span>Coverage</span>
                <strong>
                  {metrics.uniqueVisited} / {metrics.totalRooms} (
                  {metrics.coveragePct.toFixed(1)}%)
                </strong>
              </div>
              <div className="s3-metric-cell">
                <span>Duplicate ratio</span>
                <strong
                  className={
                    metrics.duplicateRatioPct > 20 ? 's3-warn' : 's3-ok'
                  }
                >
                  {metrics.duplicateRatioPct.toFixed(1)}%
                </strong>
              </div>
              <div className="s3-metric-cell">
                <span>Elapsed ticks</span>
                <strong>{metrics.tick}</strong>
              </div>
              <div className="s3-metric-cell">
                <span>Steps to exit</span>
                <strong>
                  {metrics.exitTick !== null ? `${metrics.exitTick} ticks` : 'Searching…'}
                </strong>
              </div>
              <div className="s3-metric-cell">
                <span>Forward arrivals</span>
                <strong>{metrics.totalArrivals}</strong>
              </div>
              <div className="s3-metric-cell">
                <span>Redundant visits</span>
                <strong>{metrics.teamDuplicateArrivals}</strong>
              </div>
              <div className="s3-metric-cell">
                <span>Backtrack steps</span>
                <strong>{metrics.backtrackArrivals}</strong>
              </div>
              <div className="s3-metric-cell">
                <span>Mode</span>
                <strong>{comms ? 'Comms ON' : 'Comms OFF'}</strong>
              </div>
            </div>

            <div
              className={`s3-status-banner${
                metrics.exitTick !== null ? ' s3-status-banner--ok' : ''
              }`}
            >
              {metrics.exitTick !== null
                ? `Exit discovered at tick ${metrics.exitTick} by Agent ${(state.exitFinder ?? 0) + 1}`
                : 'Reset preserves the exact 391-room tree and exit for controlled ON vs OFF comparison.'}
            </div>

            <p className="s3-note">
              Baseline note: in arXiv:2611.08615,{' '}
              <strong>s³: No Communication</strong> and{' '}
              <strong>Solo Best-of-N</strong> are distinct experimental
              baselines. The Communication OFF mode above illustrates
              independent search generally; backtracking along exhausted
              branches is tracked separately from redundant team search.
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
                {EXPLORATION_BARS_N4.map((row) => (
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
              At N = 4, s³ beats Solo Best-of-4 by{' '}
              <strong>+9.37 percentage points</strong> (89.58% vs 80.21%) and
              drops by <strong>−19.27 percentage points</strong> when messaging
              is disabled (70.31%). In the reported experiments, peer messaging
              cuts repeated room searches by nearly 50%. Notice also that
              Individual Reward reaches 90.62% ± 1.40% here—because unlike
              Information Aggregation, exploration does not suffer from a
              free-rider dilemma.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
