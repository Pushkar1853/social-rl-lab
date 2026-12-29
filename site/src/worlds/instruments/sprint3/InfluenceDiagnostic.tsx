import { useId } from 'react';
import { CausalForkIcon } from './AtlasIcons';
import {
  AGENT_IDS,
  parseKey,
  RIVER_ROW,
  type AgentDecision,
  type AgentId,
  type CommonsAction,
  type CommonsBoard,
  type CounterfactualPreview,
} from './commonsModel';

interface InfluenceDiagnosticProps {
  readonly provenance: string;
  readonly board: CommonsBoard;
  readonly lambda: number;
  readonly selectedAgent: AgentId;
  readonly showOverlay: boolean;
  readonly decision: AgentDecision;
  readonly altAction: CommonsAction;
  readonly preview: CounterfactualPreview;
  readonly onSelectAgent: (id: AgentId) => void;
  readonly onSelectAltAction: (action: CommonsAction) => void;
  readonly onToggleOverlay: () => void;
}

const NODE_COORDS: Readonly<
  Record<AgentId, { readonly x: number; readonly y: number }>
> = {
  A: { x: 96, y: 58 },
  B: { x: 384, y: 58 },
  C: { x: 240, y: 162 },
};

export function InfluenceDiagnostic({
  provenance,
  board,
  lambda,
  selectedAgent,
  showOverlay,
  decision,
  altAction,
  preview,
  onSelectAgent,
  onSelectAltAction,
  onToggleOverlay,
}: InfluenceDiagnosticProps) {
  const uid = useId();
  const arrowId = `at-arrow-${uid}`;
  const altSelectId = `at-alt-${uid}`;
  const maxMi = Math.max(0, ...decision.edges.map((e) => e.miNats));
  const agentRow = board.agents.find((a) => a.id === selectedAgent);

  return (
    <aside
      className="at-specimen-sheet"
      aria-label="Counterfactual causal diagnostic specimen sheet"
    >
      <span className="at-reg-cross at-reg-cross--tl" aria-hidden="true" />
      <span className="at-reg-cross at-reg-cross--br" aria-hidden="true" />

      <div className="at-specimen-head">
        <span className="at-mono-kicker">
          <CausalForkIcon size={18} className="at-icon" /> SPECIMEN SHEET · AGENT{' '}
          {selectedAgent}
        </span>
        <h2 className="at-specimen-title">Counterfactual influence</h2>
        <p className="at-specimen-lead">
          Tick {board.tick} · model coords{' '}
          <code>
            ({agentRow?.x ?? 0},{agentRow?.y ?? 0})
          </code>{' '}
          · λ = {lambda.toFixed(2)}. Factual{' '}
          <strong>{decision.chosenAction}</strong> vs alternative{' '}
          <strong>{altAction}</strong>.
        </p>
      </div>

      {/* Agent selector + alternative action + overlay toggle */}
      <div className="at-specimen-controls">
        <div
          className="at-agent-pills"
          role="group"
          aria-label="Inspected agent"
        >
          {AGENT_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`at-key${
                id === selectedAgent ? ' at-key--selected' : ''
              }`}
              aria-pressed={id === selectedAgent}
              onClick={() => onSelectAgent(id)}
            >
              <span className="at-key__ink">Agent {id}</span>
              <span className="at-key__chalk" aria-hidden="true">
                Agent {id}
              </span>
            </button>
          ))}
        </div>

        <div className="at-alt-row">
          <label htmlFor={altSelectId} className="at-alt-label">
            <span className="at-mono-kicker">Alternative a′</span>
            <select
              id={altSelectId}
              className="at-select"
              value={altAction}
              onChange={(e) =>
                onSelectAltAction(e.target.value as CommonsAction)
              }
              aria-label="Alternative first action for ghost preview"
            >
              {decision.legalActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                  {act === decision.chosenAction ? ' (factual)' : ''}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`at-key${showOverlay ? ' at-key--selected' : ''}`}
            aria-pressed={showOverlay}
            onClick={onToggleOverlay}
          >
            <span className="at-key__ink">
              {showOverlay ? 'Trail overlay: ON' : 'Trail overlay: OFF'}
            </span>
            <span className="at-key__chalk" aria-hidden="true">
              {showOverlay ? 'Trail overlay: ON' : 'Trail overlay: OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Directed SVG causal influence graph */}
      <figure className="at-graph-box">
        <figcaption className="at-mono-kicker">
          EXPECTED INFLUENCE I(a_t^{selectedAgent}; a_{'{t+1}'}^k | s_t) IN NATS
        </figcaption>
        <svg
          className="at-graph-svg"
          viewBox="0 0 480 205"
          width={480}
          height={205}
          role="img"
          aria-label={`Directed causal influence graph from Agent ${selectedAgent}: ${decision.edges
            .map((e) => `${e.from} to ${e.to} is ${e.miNats.toFixed(4)} nats`)
            .join(', ')}.`}
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="10"
              markerHeight="10"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#1F3B5C" />
            </marker>
          </defs>

          {decision.edges.map((edge) => {
            const from = NODE_COORDS[edge.from];
            const to = NODE_COORDS[edge.to];
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy) || 1;
            const pad = 28;
            const x1 = from.x + (dx / len) * pad;
            const y1 = from.y + (dy / len) * pad;
            const x2 = to.x - (dx / len) * pad;
            const y2 = to.y - (dy / len) * pad;
            const strokeW =
              maxMi > 1e-6 ? 1.5 + (edge.miNats / maxMi) * 3.5 : 1.5;

            const isHorizontal = Math.abs(dy) < 10;
            const mx = (x1 + x2) / 2 + (isHorizontal ? 0 : dx > 0 ? -48 : 48);
            const my = (y1 + y2) / 2 + (isHorizontal ? -16 : 6);

            return (
              <g key={`${edge.from}-${edge.to}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#1F3B5C"
                  strokeWidth={strokeW}
                  strokeDasharray={edge.miNats < 1e-5 ? '4 4' : undefined}
                  markerEnd={`url(#${arrowId})`}
                />
                <text
                  x={mx}
                  y={my}
                  textAnchor="middle"
                  className="at-graph-label"
                  paintOrder="stroke"
                  stroke="#F2F5F1"
                  strokeWidth="5"
                >
                  I({edge.from}→{edge.to}) = {edge.miNats.toFixed(4)} nats
                </text>
              </g>
            );
          })}

          {AGENT_IDS.map((id) => {
            const pt = NODE_COORDS[id];
            const isSel = id === selectedAgent;
            return (
              <g key={id}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={22}
                  fill={isSel ? '#0F241E' : '#F2F5F1'}
                  stroke="#1D3B32"
                  strokeWidth={isSel ? 2.4 : 1.5}
                />
                <text
                  x={pt.x}
                  y={pt.y + 4}
                  textAnchor="middle"
                  className="at-graph-node"
                  fill={isSel ? '#EEF2EC' : '#0F241E'}
                >
                  {id}
                </text>
              </g>
            );
          })}
        </svg>
      </figure>

      {/* Per-action KL table distinguishing expected MI vs individual intervention KL */}
      <div className="at-table-block">
        <p className="at-table-note">
          Expected mutual information <code>I</code> averages individual
          intervention KL terms <code>d_jk(a) = D_KL(P_k^a ‖ M_k)</code> over
          base policy <code>q_j(a)</code>.
        </p>
        <div className="at-table-scroll">
          <table className="at-mini-table">
            <thead>
              <tr>
                <th scope="col">Action a</th>
                <th scope="col" className="num">
                  q_j(a)
                </th>
                <th scope="col" className="num">
                  Base
                </th>
                {decision.edges.map((e) => (
                  <th key={e.to} scope="col" className="num">
                    d_{e.from}
                    {e.to}(a)
                  </th>
                ))}
                <th scope="col" className="num">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {decision.legalActions.map((act) => (
                <tr
                  key={act}
                  className={
                    act === decision.chosenAction ? 'is-chosen' : undefined
                  }
                >
                  <th scope="row">
                    {act}
                    {act === decision.chosenAction ? ' · chosen' : ''}
                  </th>
                  <td className="num">{decision.qDist[act].toFixed(3)}</td>
                  <td className="num">{decision.baseScores[act].toFixed(3)}</td>
                  {decision.edges.map((e) => (
                    <td key={e.to} className="num">
                      {e.klByAction[act].toFixed(4)}
                    </td>
                  ))}
                  <td className="num">
                    {decision.totalScores[act].toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-tick paused trail inset + changed positions */}
      <div className="at-inset-block">
        <div className="at-inset-visual">
          <span className="at-mono-kicker">3-TICK PAUSED TRAIL INSET</span>
          <svg
            className="at-inset-svg"
            viewBox="0 0 200 200"
            width={168}
            height={168}
            role="img"
            aria-label={`Static trail inset comparing factual and ghost trajectories over 3 ticks for Agent ${selectedAgent}.`}
          >
            <rect
              x={0}
              y={0}
              width={200}
              height={200}
              fill="#F2F5F1"
              stroke="#1D3B32"
              strokeWidth="1.2"
            />
            {board.mode === 'cleanup' && (
              <rect
                x={0}
                y={RIVER_ROW * 20}
                width={200}
                height={20}
                fill="rgba(31,59,92,0.12)"
              />
            )}
            {board.apples.map((ak) => {
              const { x, y } = parseKey(ak);
              return (
                <circle
                  key={ak}
                  cx={(x + 0.5) * 20}
                  cy={(y + 0.5) * 20}
                  r={2.5}
                  fill="#227C6B"
                  stroke="#0F241E"
                  strokeWidth="0.6"
                />
              );
            })}
            {AGENT_IDS.map((id) => {
              const fPts = preview.factualTrails[id]
                .map(
                  (p) => `${(p.x + 0.5) * 20 - 1.5},${(p.y + 0.5) * 20 - 1.5}`
                )
                .join(' ');
              const gPts = preview.ghostTrails[id]
                .map(
                  (p) => `${(p.x + 0.5) * 20 + 1.5},${(p.y + 0.5) * 20 + 1.5}`
                )
                .join(' ');
              return (
                <g key={id}>
                  <polyline
                    points={fPts}
                    fill="none"
                    stroke={
                      id === selectedAgent
                        ? lambda > 0
                          ? '#227C6B'
                          : '#1F3B5C'
                        : '#1F3B5C'
                    }
                    strokeWidth={id === selectedAgent ? 2.4 : 1.4}
                  />
                  <polyline
                    points={gPts}
                    fill="none"
                    stroke={id === selectedAgent ? '#C4573A' : '#516B62'}
                    strokeWidth={id === selectedAgent ? 2.1 : 1.3}
                    strokeDasharray="4 3"
                  />
                </g>
              );
            })}
            {board.agents.map((a) => (
              <circle
                key={a.id}
                cx={(a.x + 0.5) * 20}
                cy={(a.y + 0.5) * 20}
                r={5}
                fill={a.id === selectedAgent ? '#0F241E' : '#F2F5F1'}
                stroke="#1D3B32"
                strokeWidth="1.2"
              />
            ))}
          </svg>
        </div>

        <div className="at-inset-table-wrap">
          <table className="at-mini-table">
            <thead>
              <tr>
                <th scope="col">Agent</th>
                <th scope="col">1st (F / G)</th>
                <th scope="col">Tick +3 (F / G)</th>
              </tr>
            </thead>
            <tbody>
              {preview.changedAgents.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.id}</th>
                  <td>
                    {row.firstFactualAction} / {row.firstGhostAction}
                  </td>
                  <td>
                    ({row.factualEnd.x},{row.factualEnd.y}) / ({row.ghostEnd.x},
                    {row.ghostEnd.y})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model caveat + provenance */}
      <div className="at-caveat">
        <p className="at-formula">
          I(a_t^j; a_{'{t+1}'}^k | s_t) = Σ_a q_j(a) · D_KL(P_k^a ‖ M_k)
        </p>
        <p>
          <strong>Model caveat.</strong> This graph computes mutual information
          using the exploratory base distribution <code>q_j</code> and a
          one-step modeled response <code>P_k^a</code>. It does not establish
          causality from observed behavior alone. Ghost preview never commits
          state to the live simulation.
        </p>
        <p className="at-provenance" role="note">
          {provenance}
        </p>
      </div>
    </aside>
  );
}
