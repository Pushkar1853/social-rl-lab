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
  readonly decision: AgentDecision;
  readonly altAction: CommonsAction;
  readonly preview: CounterfactualPreview;
  readonly onSelectAgent: (id: AgentId) => void;
  readonly onSelectAltAction: (action: CommonsAction) => void;
}

const NODE_COORDS: Readonly<Record<AgentId, { readonly x: number; readonly y: number }>> = {
  A: { x: 110, y: 66 },
  B: { x: 450, y: 66 },
  C: { x: 280, y: 178 },
};

export function InfluenceDiagnostic({
  provenance,
  board,
  lambda,
  selectedAgent,
  decision,
  altAction,
  preview,
  onSelectAgent,
  onSelectAltAction,
}: InfluenceDiagnosticProps) {
  const maxMi = Math.max(0, ...decision.edges.map((e) => e.miNats));

  return (
    <div id="influence-diagnostic">
      <div className="ed-spread-head">
        <div className="ed-figure__title-block">
          <span className="folio ed-figure__kicker">
            03 · DIAGNOSTIC SPREAD · CAUSAL INFLUENCE GRAPH
          </span>
          <h2 className="ed-reveal-heading">
            Counterfactual mutual information and ghost trail
          </h2>
          <p className="ed-figure__action ed-reveal-lead">
            Inspecting Agent {selectedAgent} at tick {board.tick} (λ ={' '}
            {lambda.toFixed(2)}). Comparing factual move{' '}
            <strong>{decision.chosenAction}</strong> against alternative{' '}
            <strong>{altAction}</strong> without altering the live board.
          </p>
        </div>
        <p className="folio ed-provenance" role="note">
          {provenance}
        </p>
      </div>

      <div className="ed-grid ed-spread">
        {/* Columns 1-7: Directed SVG graph + Per-action KL table */}
        <div className="ed-spread__main">
          <div className="ed-panel">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div className="ed-btn-group" role="group" aria-label="Inspected agent">
                {AGENT_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`ed-btn${
                      id === selectedAgent ? ' ed-btn--accent' : ''
                    }`}
                    aria-pressed={id === selectedAgent}
                    onClick={() => onSelectAgent(id)}
                  >
                    Agent {id}
                  </button>
                ))}
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span className="folio ed-muted">Alternative a′</span>
                <select
                  className="ed-select"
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
            </div>

            {/* Directed SVG causal influence graph */}
            <svg
              className="ed-svg"
              viewBox="0 0 560 220"
              width={560}
              height={220}
              role="img"
              aria-label={`Directed causal influence graph from Agent ${selectedAgent}: ${decision.edges
                .map((e) => `${e.from} to ${e.to} is ${e.miNats.toFixed(4)} nats`)
                .join(', ')}.`}
            >
              <defs>
                <marker
                  id="ed-inf-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerUnits="userSpaceOnUse"
                  markerWidth="10"
                  markerHeight="10"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#1B4578" />
                </marker>
              </defs>

              {decision.edges.map((edge) => {
                const from = NODE_COORDS[edge.from];
                const to = NODE_COORDS[edge.to];
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const len = Math.hypot(dx, dy) || 1;
                const pad = 30;
                const x1 = from.x + (dx / len) * pad;
                const y1 = from.y + (dy / len) * pad;
                const x2 = to.x - (dx / len) * pad;
                const y2 = to.y - (dy / len) * pad;
                const strokeW =
                  maxMi > 1e-6 ? 1.5 + (edge.miNats / maxMi) * 3.5 : 1.5;

                // Place label offset cleanly away from the arrow shaft
                const isHorizontal = Math.abs(dy) < 10;
                const mx = (x1 + x2) / 2 + (isHorizontal ? 0 : dx > 0 ? -54 : 54);
                const my = (y1 + y2) / 2 + (isHorizontal ? -18 : 6);

                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#1B4578"
                      strokeWidth={strokeW}
                      strokeDasharray={edge.miNats < 1e-5 ? '4 4' : undefined}
                      markerEnd="url(#ed-inf-arrow)"
                    />
                    <text
                      x={mx}
                      y={my}
                      textAnchor="middle"
                      className="tick"
                      fill="#1B1612"
                      paintOrder="stroke"
                      stroke="#FBF7EE"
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
                      r={24}
                      fill={isSel ? '#EFE8D8' : '#FBF7EE'}
                      stroke={isSel ? '#1B4578' : '#1B1612'}
                      strokeWidth={isSel ? 2.5 : 1.6}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 4}
                      textAnchor="middle"
                      className="axis-label"
                    >
                      {id}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Per-action KL table */}
            <div className="ed-table-wrap">
              <table className="ed-table">
                <thead>
                  <tr>
                    <th>Legal action a</th>
                    <th className="num">q_j(a)</th>
                    <th className="num">Base score</th>
                    {decision.edges.map((e) => (
                      <th key={e.to} className="num">
                        d_{e.from}{e.to}(a)
                      </th>
                    ))}
                    <th className="num">Total (base + λΣd)</th>
                  </tr>
                </thead>
                <tbody>
                  {decision.legalActions.map((act) => (
                    <tr
                      key={act}
                      style={{
                        background:
                          act === decision.chosenAction
                            ? 'var(--ed-surface)'
                            : undefined,
                      }}
                    >
                      <td>
                        <strong>{act}</strong>
                        {act === decision.chosenAction ? ' · chosen' : ''}
                      </td>
                      <td className="num">{decision.qDist[act].toFixed(3)}</td>
                      <td className="num">
                        {decision.baseScores[act].toFixed(3)}
                      </td>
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
        </div>

        {/* Columns 9-12: Static paused trail inset + changed positions + caveat */}
        <aside className="ed-spread__aside">
          <div className="ed-panel">
            <h3>3-tick trail inset (paused snapshot)</h3>
            <svg
              className="ed-svg"
              viewBox="0 0 200 200"
              width={200}
              height={200}
              role="img"
              aria-label={`Static trail inset comparing factual and ghost trajectories over 3 ticks for Agent ${selectedAgent}.`}
            >
              <rect
                x={0}
                y={0}
                width={200}
                height={200}
                fill="#FBF7EE"
                stroke="#1B1612"
                strokeWidth="1"
              />
              {board.mode === 'cleanup' && (
                <rect
                  x={0}
                  y={RIVER_ROW * 20}
                  width={200}
                  height={20}
                  fill="rgba(27,69,120,0.12)"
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
                    fill="#1B4578"
                    opacity={0.45}
                  />
                );
              })}
              {AGENT_IDS.map((id) => {
                const fPts = preview.factualTrails[id]
                  .map((p) => `${(p.x + 0.5) * 20 - 1.5},${(p.y + 0.5) * 20 - 1.5}`)
                  .join(' ');
                const gPts = preview.ghostTrails[id]
                  .map((p) => `${(p.x + 0.5) * 20 + 1.5},${(p.y + 0.5) * 20 + 1.5}`)
                  .join(' ');
                return (
                  <g key={id}>
                    <polyline
                      points={fPts}
                      fill="none"
                      stroke={id === selectedAgent ? '#1B4578' : '#1B1612'}
                      strokeWidth={id === selectedAgent ? 2.2 : 1.4}
                    />
                    <polyline
                      points={gPts}
                      fill="none"
                      stroke={id === selectedAgent ? '#B83B24' : '#5E5247'}
                      strokeWidth={id === selectedAgent ? 2 : 1.3}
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
                  fill="#EFE8D8"
                  stroke="#1B1612"
                  strokeWidth="1.2"
                />
              ))}
            </svg>

            <div className="ed-table-wrap">
              <table className="ed-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>1st move (F / G)</th>
                    <th>Tick +3 (F / G)</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.changedAgents.map((row) => (
                    <tr key={row.id}>
                      <td>{row.id}</td>
                      <td>
                        {row.firstFactualAction} / {row.firstGhostAction}
                      </td>
                      <td>
                        ({row.factualEnd.x},{row.factualEnd.y}) / (
                        {row.ghostEnd.x},{row.ghostEnd.y})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ed-formula">
            I(a_t^j; a_{'{t+1}'}^k | s_t) = Σ_a q_j(a) · D_KL(P_k^a ‖ M_k)
          </div>

          <div className="ed-callout">
            <h3>Model caveat</h3>
            <p style={{ marginTop: 6 }}>
              This graph computes mutual information using the exploratory base
              distribution <code>q_j</code> and a one-step modeled response{' '}
              <code>P_k^a</code>. It does not establish causality from observed
              behavior alone.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
