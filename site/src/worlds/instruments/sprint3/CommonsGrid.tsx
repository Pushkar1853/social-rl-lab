import { useCallback, useId, useRef } from 'react';
import {
  AGENT_IDS,
  AGENT_META,
  MAP_NODES,
  type AgentId,
  type ForkComparison,
  type LegalActionSpec,
  type NodeId,
} from './commonsModel';

export type CompareLayerMode = 'factual' | 'both' | 'alternative';

interface CommonsGridProps {
  comparison: ForkComparison;
  actor: AgentId;
  observer: AgentId;
  legalActions: readonly LegalActionSpec[];
  layerMode: CompareLayerMode;
  splitPercent: number; // 0..100 for draggable tracing-paper edge
  canGoBack: boolean;
  onSelectActor: (id: AgentId) => void;
  onSelectObserver: (id: AgentId) => void;
  onSelectFactual: (id: LegalActionSpec['id']) => void;
  onSelectAlternative: (id: LegalActionSpec['id']) => void;
  onChangeLayerMode: (mode: CompareLayerMode) => void;
  onChangeSplit: (pct: number) => void;
  onAdvance: () => void;
  onBack: () => void;
  onReset: () => void;
}

function nodePathD(nodes: readonly NodeId[]): string {
  if (nodes.length < 2) return '';
  const a = MAP_NODES[nodes[0]];
  const b = MAP_NODES[nodes[1]];
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 22;
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
}

export function CommonsGrid({
  comparison,
  actor,
  observer,
  legalActions,
  layerMode,
  splitPercent,
  canGoBack,
  onSelectActor,
  onSelectObserver,
  onSelectFactual,
  onSelectAlternative,
  onChangeLayerMode,
  onChangeSplit,
  onAdvance,
  onBack,
  onReset,
}: CommonsGridProps) {
  const uid = useId();
  const mapRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const otherAgents = AGENT_IDS.filter((id) => id !== actor);

  const updateSplitFromClientX = useCallback(
    (clientX: number) => {
      const el = mapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pct = Math.max(
        8,
        Math.min(92, ((clientX - rect.left) / Math.max(1, rect.width)) * 100)
      );
      onChangeSplit(Math.round(pct));
      if (layerMode !== 'both') {
        onChangeLayerMode('both');
      }
    },
    [layerMode, onChangeLayerMode, onChangeSplit]
  );

  const handleEdgePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      updateSplitFromClientX(e.clientX);
    },
    [updateSplitFromClientX]
  );

  const handleEdgePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      updateSplitFromClientX(e.clientX);
    },
    [updateSplitFromClientX]
  );

  const handleEdgePointerUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  const handleEdgeKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeLayerMode('both');
        onChangeSplit(Math.max(8, splitPercent - 6));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeLayerMode('both');
        onChangeSplit(Math.min(92, splitPercent + 6));
      } else if (e.key === 'Home') {
        e.preventDefault();
        onChangeLayerMode('both');
        onChangeSplit(8);
      } else if (e.key === 'End') {
        e.preventDefault();
        onChangeLayerMode('both');
        onChangeSplit(92);
      }
    },
    [onChangeLayerMode, onChangeSplit, splitPercent]
  );

  const factualPath = nodePathD(comparison.factual.actorPath);
  const altPath = nodePathD(comparison.alternative.actorPath);
  const westDepletedInFactual = !comparison.factual.nextPatches['west-bank'];
  const westIntactInAlt = comparison.alternative.nextPatches['west-bank'];

  const showFactual = layerMode === 'factual' || layerMode === 'both';
  const showAlt = layerMode === 'alternative' || layerMode === 'both';

  // Render observer's reachable paths from its current position
  const observerStart = comparison.snapshot.positions[observer];

  return (
    <section
      id="at-tracing"
      className="at-tracing"
      aria-labelledby="at-tracing-title"
    >
      {/* Registration cross carried from Band 1 */}
      <div className="at-reg-cross-bar" aria-hidden="true">
        <span className="at-reg-cross">+</span>
        <span>REGISTRATION · WEST BANK PATCH ALIGNED</span>
        <span>STEP {comparison.snapshot.step}</span>
      </div>

      <div className="at-tracing__inner">
        <header className="at-tracing__head">
          <div>
            <p className="at-kicker">SEQUENTIAL SOCIAL DILEMMA · TRACING SHEET</p>
            <h2 id="at-tracing-title" className="at-chapter-title">
              What if {actor} {comparison.alternative.action.id === 'wait' ? 'waits' : 'chooses differently'}?
            </h2>
            <p className="at-tracing__sub">
              A designed sequential social dilemma: a private harvest removes a shared
              opportunity. Both branches recompute from the identical pre-action snapshot
              with all other decisions held fixed.
            </p>
          </div>

          {/* Layer mode buttons + step history controls */}
          <div className="at-tracing__toolbar">
            <div
              className="at-layer-switch"
              role="radiogroup"
              aria-label="Comparison layer"
            >
              {(['factual', 'both', 'alternative'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={layerMode === m}
                  className={`at-pill${layerMode === m ? ' at-pill--active' : ''}`}
                  onClick={() => onChangeLayerMode(m)}
                >
                  {m === 'factual'
                    ? 'Factual'
                    : m === 'both'
                    ? 'Both'
                    : 'Alternative'}
                </button>
              ))}
            </div>

            <div className="at-history-btns">
              <button
                type="button"
                className="at-action-btn"
                onClick={onAdvance}
              >
                Advance (factual)
              </button>
              <button
                type="button"
                className="at-action-btn"
                onClick={onBack}
                disabled={!canGoBack}
              >
                Back
              </button>
              <button
                type="button"
                className="at-action-btn at-action-btn--ghost"
                onClick={onReset}
              >
                Reset
              </button>
            </div>
          </div>
        </header>

        {/* Interactive cartographic graph of paths over terrain */}
        <figure className="at-map-plate">
          <div className="at-map-plate__meta">
            <span className="at-schematic-stamp">Schematic · No measured results</span>
            <span className="at-verdict-chip" data-verdict={comparison.verdict}>
              {comparison.verdict}
            </span>
          </div>

          <div ref={mapRef} className="at-map-canvas">
            <svg
              className="at-map-svg"
              viewBox="0 0 960 540"
              role="img"
              aria-label={`Cartographic path graph comparing ${actor} factual action "${comparison.factual.action.label}" versus alternative "${comparison.alternative.action.label}" for observer ${observer}. Verdict: ${comparison.verdict}.`}
            >
              <defs>
                <pattern
                  id={`stipple-${uid}`}
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="1.15" fill="#317865" opacity="0.7" />
                  <circle cx="6" cy="5.5" r="0.9" fill="#092F32" opacity="0.45" />
                </pattern>
                <clipPath id={`clip-alt-${uid}`}>
                  <rect
                    x={layerMode === 'both' ? (splitPercent / 100) * 960 : 0}
                    y="0"
                    width={
                      layerMode === 'both'
                        ? 960 - (splitPercent / 100) * 960
                        : 960
                    }
                    height="540"
                  />
                </clipPath>
              </defs>

              {/* Irregular topographic isolines on pale silt */}
              <g fill="none" stroke="#092F32" strokeOpacity="0.14" strokeWidth="1.1">
                <path d="M -20 120 C 160 72, 320 165, 520 112 C 700 62, 830 148, 980 96" />
                <path d="M -20 186 C 180 140, 340 218, 540 168 C 720 122, 840 198, 980 162" />
                <path d="M -20 390 C 170 344, 330 434, 540 388 C 730 344, 835 424, 980 378" />
                <path d="M -20 460 C 185 418, 355 495, 560 450 C 745 408, 845 480, 980 442" />
              </g>

              {/* Branching estuary channel */}
              <path
                d="M -20 264 C 145 240, 275 234, 438 258 C 562 276, 650 182, 745 112 C 815 62, 895 54, 980 46 L 980 132 C 885 140, 810 156, 738 212 C 668 266, 610 318, 725 362 C 805 392, 895 402, 980 404 L 980 470 C 865 466, 755 446, 646 404 C 530 358, 468 332, 338 334 C 215 336, 100 352, -20 378 Z"
                fill="#317865"
                fillOpacity="0.16"
                stroke="#317865"
                strokeOpacity="0.45"
                strokeWidth="1.4"
              />

              {/* Registration cross fixed on the shared West Bank patch */}
              <g stroke="#792941" strokeWidth="1.2" opacity="0.65">
                <line x1="344" y1="242" x2="344" y2="330" />
                <line x1="300" y1="286" x2="388" y2="286" />
                <circle cx="344" cy="286" r="24" fill="none" strokeDasharray="3 4" />
              </g>

              {/* Stippled resource patches */}
              {(
                [
                  { id: 'west-bank', node: MAP_NODES['west-patch'], r: 34 },
                  { id: 'upstream', node: MAP_NODES['upstream-patch'], r: 28 },
                  { id: 'south-shoal', node: MAP_NODES['south-shoal'], r: 26 },
                ] as const
              ).map((p) => {
                const presentNow = comparison.snapshot.patches[p.id];
                const depletedFactual =
                  p.id === 'west-bank' && westDepletedInFactual && showFactual;
                return (
                  <g key={p.id}>
                    <circle
                      cx={p.node.x}
                      cy={p.node.y}
                      r={p.r}
                      fill={presentNow ? `url(#stipple-${uid})` : 'none'}
                      stroke={presentNow ? '#317865' : '#792941'}
                      strokeWidth={presentNow ? 1.8 : 1.5}
                      strokeDasharray={presentNow ? undefined : '4 4'}
                    />
                    {/* Crossed patch when unavailable in factual branch */}
                    {(!presentNow || depletedFactual) && (
                      <g stroke="#792941" strokeWidth="2.6" strokeLinecap="round">
                        <line
                          x1={p.node.x - 14}
                          y1={p.node.y - 14}
                          x2={p.node.x + 14}
                          y2={p.node.y + 14}
                        />
                        <line
                          x1={p.node.x + 14}
                          y1={p.node.y - 14}
                          x2={p.node.x - 14}
                          y2={p.node.y + 14}
                        />
                      </g>
                    )}
                    <text
                      x={p.node.x}
                      y={p.node.y + p.r + 16}
                      textAnchor="middle"
                      fill="#092F32"
                      fontSize="12"
                      fontFamily="Manrope, sans-serif"
                      fontWeight="600"
                    >
                      {p.node.label}
                    </text>
                  </g>
                );
              })}

              {/* Factual branch routes (solid mulberry/estuary) */}
              {showFactual && (
                <g>
                  {factualPath && (
                    <path
                      d={factualPath}
                      fill="none"
                      stroke="#792941"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                  )}
                  {comparison.factual.observerOptions
                    .filter((o) => o.targetNode !== observerStart)
                    .map((opt) => (
                      <path
                        key={`f-${opt.id}`}
                        d={nodePathD([observerStart, opt.targetNode])}
                        fill="none"
                        stroke="#092F32"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    ))}
                </g>
              )}

              {/* Alternative branch routes (dotted ochre/jade, clipped by tracing-paper edge in Both mode) */}
              {showAlt && (
                <g clipPath={layerMode === 'both' ? `url(#clip-alt-${uid})` : undefined}>
                  {layerMode === 'both' && (
                    <rect
                      x={(splitPercent / 100) * 960}
                      y="0"
                      width={960 - (splitPercent / 100) * 960}
                      height="540"
                      fill="#FFF8E2"
                      fillOpacity="0.42"
                    />
                  )}
                  {altPath && (
                    <path
                      d={altPath}
                      fill="none"
                      stroke="#317865"
                      strokeWidth="4"
                      strokeDasharray="3 8"
                      strokeLinecap="round"
                    />
                  )}
                  {comparison.alternative.observerOptions
                    .filter((o) => o.targetNode !== observerStart)
                    .map((opt) => (
                      <path
                        key={`a-${opt.id}`}
                        d={nodePathD([observerStart, opt.targetNode])}
                        fill="none"
                        stroke="#B87A00"
                        strokeWidth="3.2"
                        strokeDasharray="4 7"
                        strokeLinecap="round"
                      />
                    ))}
                  {westIntactInAlt && (
                    <circle
                      cx={MAP_NODES['west-patch'].x}
                      cy={MAP_NODES['west-patch'].y}
                      r="34"
                      fill={`url(#stipple-${uid})`}
                      stroke="#317865"
                      strokeWidth="2.2"
                    />
                  )}
                </g>
              )}

              {/* Clickable agent markers (A circle, B square, C diamond) */}
              {AGENT_IDS.map((id) => {
                const node = MAP_NODES[comparison.snapshot.positions[id]];
                const meta = AGENT_META[id];
                const isActor = id === actor;
                const isObs = id === observer;
                return (
                  <g
                    key={id}
                    className="at-agent-node"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${meta.name} (${meta.shapeLabel}, ${meta.roleLabel}) as actor`}
                    onClick={() => onSelectActor(id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectActor(id);
                      }
                    }}
                  >
                    {meta.shape === 'circle' && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isActor ? 22 : 18}
                        fill={isActor ? '#792941' : isObs ? '#FFCC67' : '#092F32'}
                        stroke="#F2E8C9"
                        strokeWidth="2.5"
                      />
                    )}
                    {meta.shape === 'square' && (
                      <rect
                        x={node.x - (isActor ? 20 : 17)}
                        y={node.y - (isActor ? 20 : 17)}
                        width={isActor ? 40 : 34}
                        height={isActor ? 40 : 34}
                        rx="3"
                        fill={isActor ? '#792941' : isObs ? '#FFCC67' : '#092F32'}
                        stroke="#F2E8C9"
                        strokeWidth="2.5"
                      />
                    )}
                    {meta.shape === 'diamond' && (
                      <polygon
                        points={`${node.x},${node.y - 23} ${node.x + 23},${node.y} ${node.x},${node.y + 23} ${node.x - 23},${node.y}`}
                        fill={isActor ? '#792941' : isObs ? '#FFCC67' : '#092F32'}
                        stroke="#F2E8C9"
                        strokeWidth="2.5"
                      />
                    )}
                    <text
                      x={node.x}
                      y={node.y + 5}
                      textAnchor="middle"
                      fill={isObs && !isActor ? '#092F32' : '#F2E8C9'}
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="Manrope, sans-serif"
                    >
                      {id}
                    </text>
                    <text
                      x={node.x}
                      y={node.y - 29}
                      textAnchor="middle"
                      fill="#092F32"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="Manrope, sans-serif"
                    >
                      {isActor ? 'ACTOR' : isObs ? 'OBSERVER' : 'CONTROL'}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Broad draggable tracing-paper edge (desktop Both mode) */}
            {layerMode === 'both' && (
              <div
                className="at-paper-edge"
                style={{ left: `${splitPercent}%` }}
                role="slider"
                tabIndex={0}
                aria-label="Tracing paper comparison edge between factual and alternative branches"
                aria-valuemin={8}
                aria-valuemax={92}
                aria-valuenow={splitPercent}
                aria-valuetext={`Schematic control position: ${splitPercent}% split between factual left and alternative right`}
                onPointerDown={handleEdgePointerDown}
                onPointerMove={handleEdgePointerMove}
                onPointerUp={handleEdgePointerUp}
                onPointerCancel={handleEdgePointerUp}
                onKeyDown={handleEdgeKeyDown}
              >
                <span className="at-paper-edge__handle">
                  ◀ Factual · Alt ▶
                </span>
              </div>
            )}
          </div>

          <figcaption className="at-map-plate__legend">
            <span>
              <strong>Solid</strong> = factual ({actor}: {comparison.factual.action.label})
            </span>
            <span>
              <strong>Dotted</strong> = alternative ({actor}: {comparison.alternative.action.label})
            </span>
            <span>
              <strong>✕ Crossed patch</strong> = unavailable after depletion
            </span>
          </figcaption>
        </figure>

        {/* Direct probe controls: Actor, Observer, Factual, Alternative (all legal including same-action check) */}
        <div className="at-probe-controls">
          <div className="at-probe-group">
            <span className="at-probe-label">1. Actor (moves first)</span>
            <div className="at-probe-row" role="group" aria-label="Select actor">
              {AGENT_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`at-pill${actor === id ? ' at-pill--active' : ''}`}
                  aria-pressed={actor === id}
                  onClick={() => onSelectActor(id)}
                >
                  {id} · {AGENT_META[id].roleLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="at-probe-group">
            <span className="at-probe-label">2. Observer (next turn)</span>
            <div className="at-probe-row" role="group" aria-label="Select observer">
              {otherAgents.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`at-pill${observer === id ? ' at-pill--active' : ''}`}
                  aria-pressed={observer === id}
                  onClick={() => onSelectObserver(id)}
                >
                  {id} · {AGENT_META[id].roleLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="at-probe-group">
            <span className="at-probe-label">3. Factual move ({actor})</span>
            <div className="at-probe-row" role="group" aria-label="Select factual action">
              {legalActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  className={`at-pill${
                    comparison.factual.action.id === act.id
                      ? ' at-pill--active'
                      : ''
                  }`}
                  aria-pressed={comparison.factual.action.id === act.id}
                  onClick={() => onSelectFactual(act.id)}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>

          <div className="at-probe-group">
            <span className="at-probe-label">
              4. Counterfactual alternative ({actor}, includes same-action check)
            </span>
            <div
              className="at-probe-row"
              role="group"
              aria-label="Select alternative action"
            >
              {legalActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  className={`at-pill${
                    comparison.alternative.action.id === act.id
                      ? ' at-pill--alt'
                      : ''
                  }`}
                  aria-pressed={comparison.alternative.action.id === act.id}
                  onClick={() => onSelectAlternative(act.id)}
                >
                  {act.label}
                  {act.id === comparison.factual.action.id ? ' (same)' : ''}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
