import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useElementSize } from '../shared/useElementSize';
import {
  CleanupRiverIcon,
  CompassRoseIcon,
  HarvestBerryIcon,
  PauseIcon,
  PlayIcon,
  StepIcon,
} from './AtlasIcons';
import {
  AGENT_IDS,
  GRID_SIZE,
  LAMBDA_MAX,
  LAMBDA_MIN,
  LAMBDA_STEP,
  parseKey,
  renderTextBoard,
  RIVER_ROW,
  type AgentId,
  type CommonsBoard,
  type CommonsMode,
  type CounterfactualPreview,
} from './commonsModel';

interface CommonsGridProps {
  readonly provenance: string;
  readonly firstAction: string;
  readonly board: CommonsBoard;
  readonly lambda: number;
  readonly playing: boolean;
  readonly selectedAgent: AgentId;
  readonly showOverlay: boolean;
  readonly preview: CounterfactualPreview | null;
  readonly fontsReady: boolean;
  readonly onChangeLambda: (next: number) => void;
  readonly onTogglePlay: () => void;
  readonly onStep: () => void;
  readonly onReset: () => void;
  readonly onSwitchMode: (mode: CommonsMode) => void;
  readonly onSelectAgent: (id: AgentId) => void;
}

const SECTOR_COLS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const SECTOR_ROWS = ['1', '2', '3', '4', '5', '6'] as const;

function AtlasKeyButton({
  pressed,
  disabled,
  onClick,
  ariaLabel,
  className = '',
  children,
}: {
  readonly pressed?: boolean;
  readonly disabled?: boolean;
  readonly onClick: () => void;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`at-key${pressed ? ' at-key--selected' : ''}${
        className ? ` ${className}` : ''
      }`}
      aria-pressed={pressed}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      <span className="at-key__ink">{children}</span>
      <span className="at-key__chalk" aria-hidden="true">
        {children}
      </span>
    </button>
  );
}

export function CommonsGrid({
  provenance,
  firstAction,
  board,
  lambda,
  playing,
  selectedAgent,
  showOverlay,
  preview,
  fontsReady,
  onChangeLambda,
  onTogglePlay,
  onStep,
  onReset,
  onSwitchMode,
  onSelectAgent,
}: CommonsGridProps) {
  const uid = useId();
  const lambdaId = `at-lambda-${uid}`;
  const basinRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { width, height, dpr } = useElementSize(basinRef, 500, 500);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width < 10 || height < 10) return;

    const backingW = Math.max(1, Math.round(width * dpr));
    const backingH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(backingW / width, 0, 0, backingH / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const cellW = width / GRID_SIZE;
    const cellH = height / GRID_SIZE;

    // Opaque mineral linen map ground
    ctx.fillStyle = '#F2F5F1';
    ctx.fillRect(0, 0, width, height);

    // Cleanup river band with double indigo river lines at RIVER_ROW
    if (board.mode === 'cleanup') {
      const ry = RIVER_ROW * cellH;
      ctx.fillStyle = 'rgba(31, 59, 92, 0.11)';
      ctx.fillRect(0, ry, width, cellH);

      ctx.strokeStyle = '#1F3B5C';
      ctx.lineWidth = 1.4;
      const drawRiverWave = (yCenter: number) => {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 6) {
          const wy = yCenter + Math.sin((x / width) * Math.PI * 10) * 2.2;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      };
      drawRiverWave(ry + cellH * 0.34);
      drawRiverWave(ry + cellH * 0.66);
    }

    // Crisp 10x10 simulation grid lines
    ctx.strokeStyle = 'rgba(29, 59, 50, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < GRID_SIZE; i++) {
      const gx = Math.round(i * cellW * dpr) / dpr + 0.5 / dpr;
      const gy = Math.round(i * cellH * dpr) / dpr + 0.5 / dpr;
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
    }
    ctx.stroke();

    // Terracotta diagonal waste hatching
    ctx.strokeStyle = '#C4573A';
    ctx.lineWidth = 1.6;
    for (const wk of board.waste) {
      const { x, y } = parseKey(wk);
      const x0 = x * cellW + cellW * 0.14;
      const y0 = y * cellH + cellH * 0.14;
      const x1 = (x + 1) * cellW - cellW * 0.14;
      const y1 = (y + 1) * cellH - cellH * 0.14;
      ctx.beginPath();
      ctx.moveTo(x0, y1);
      ctx.lineTo(x1, y0);
      ctx.moveTo(x0 + cellW * 0.24, y1);
      ctx.lineTo(x1, y0 + cellH * 0.24);
      ctx.moveTo(x0, y1 - cellH * 0.24);
      ctx.lineTo(x1 - cellW * 0.24, y0);
      ctx.stroke();
    }

    // Outlined berry clusters for apples
    const berryR = Math.max(2.6, Math.min(cellW, cellH) * 0.105);
    for (const ak of board.apples) {
      const { x, y } = parseKey(ak);
      const cx = (x + 0.5) * cellW;
      const cy = (y + 0.5) * cellH;
      const pts = [
        { dx: -berryR * 0.75, dy: berryR * 0.55 },
        { dx: berryR * 0.75, dy: berryR * 0.55 },
        { dx: 0, dy: -berryR * 0.65 },
      ];
      ctx.fillStyle = '#227C6B';
      ctx.strokeStyle = '#0F241E';
      ctx.lineWidth = 1.1;
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(cx + p.dx, cy + p.dy, berryR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Counterfactual trails overlay when active (never mutates live board)
    if (showOverlay && preview) {
      const drawPolyline = (
        pts: readonly { x: number; y: number }[],
        offsetPx: number
      ) => {
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const px = (pt.x + 0.5) * cellW + offsetPx;
          const py = (pt.y + 0.5) * cellH + offsetPx;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      };

      for (const id of AGENT_IDS) {
        const isFocus = id === preview.agentId;
        const fPts = preview.factualTrails[id];
        const gPts = preview.ghostTrails[id];

        if (fPts.length >= 2) {
          ctx.save();
          if (lambda > 0 && isFocus) {
            // Cooperative influence double stroke (#227C6B) with dark outline
            ctx.strokeStyle = '#0F241E';
            ctx.lineWidth = 6.2;
            drawPolyline(fPts, -2.5);
            ctx.strokeStyle = '#227C6B';
            ctx.lineWidth = 4.2;
            drawPolyline(fPts, -2.5);
            ctx.strokeStyle = '#F2F5F1';
            ctx.lineWidth = 1.3;
            drawPolyline(fPts, -2.5);
          } else {
            // Factual baseline solid indigo (#1F3B5C)
            ctx.strokeStyle = isFocus ? '#1F3B5C' : 'rgba(31, 59, 92, 0.58)';
            ctx.lineWidth = isFocus ? 2.6 : 1.7;
            drawPolyline(fPts, -2.5);
          }
          const end = fPts[fPts.length - 1];
          const ex = (end.x + 0.5) * cellW - 2.5;
          const ey = (end.y + 0.5) * cellH - 2.5;
          ctx.fillStyle = lambda > 0 && isFocus ? '#227C6B' : '#1F3B5C';
          ctx.strokeStyle = '#0F241E';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if (gPts.length >= 2) {
          ctx.save();
          // Counterfactual terracotta dashed (#C4573A)
          ctx.strokeStyle = isFocus ? '#C4573A' : 'rgba(196, 87, 58, 0.65)';
          ctx.lineWidth = isFocus ? 2.3 : 1.6;
          ctx.setLineDash([5, 4]);
          drawPolyline(gPts, 3);
          ctx.setLineDash([]);
          const end = gPts[gPts.length - 1];
          const ex = (end.x + 0.5) * cellW + 3;
          const ey = (end.y + 0.5) * cellH + 3;
          ctx.fillStyle = '#F2F5F1';
          ctx.strokeStyle = '#C4573A';
          ctx.lineWidth = 1.8;
          ctx.fillRect(ex - 4, ey - 4, 8, 8);
          ctx.strokeRect(ex - 4, ey - 4, 8, 8);
          ctx.restore();
        }
      }
    }

    // Distinct agent markers: A = circle, B = square, C = diamond
    const r = Math.max(10, Math.min(cellW, cellH) * 0.34);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(r * 1.05)}px "JetBrains Mono", ui-monospace, monospace`;

    for (const a of board.agents) {
      const cx = (a.x + 0.5) * cellW;
      const cy = (a.y + 0.5) * cellH;
      const isSelected = a.id === selectedAgent;

      ctx.save();
      ctx.beginPath();
      if (a.id === 'A') {
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      } else if (a.id === 'B') {
        const s = r * 0.88;
        ctx.rect(cx - s, cy - s, s * 2, s * 2);
      } else {
        const d = r * 1.1;
        ctx.moveTo(cx, cy - d);
        ctx.lineTo(cx + d, cy);
        ctx.lineTo(cx, cy + d);
        ctx.lineTo(cx - d, cy);
        ctx.closePath();
      }

      ctx.fillStyle = isSelected ? '#0F241E' : '#F2F5F1';
      ctx.fill();
      ctx.lineWidth = isSelected ? 2.6 : 2;
      ctx.strokeStyle = isSelected ? '#0F241E' : '#1D3B32';
      ctx.stroke();

      if (isSelected) {
        ctx.beginPath();
        if (a.id === 'A') {
          ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2);
        } else if (a.id === 'B') {
          const s = r * 0.88 + 3.5;
          ctx.rect(cx - s, cy - s, s * 2, s * 2);
        } else {
          const d = r * 1.1 + 3.5;
          ctx.moveTo(cx, cy - d);
          ctx.lineTo(cx + d, cy);
          ctx.lineTo(cx, cy + d);
          ctx.lineTo(cx - d, cy);
          ctx.closePath();
        }
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = '#1D3B32';
        ctx.stroke();
      }

      ctx.fillStyle = isSelected ? '#EEF2EC' : '#0F241E';
      ctx.fillText(a.id, cx, cy + 0.5);
      ctx.restore();
    }
  }, [board, width, height, dpr, selectedAgent, showOverlay, preview, lambda, fontsReady]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const gx = Math.floor((cx / rect.width) * GRID_SIZE);
    const gy = Math.floor((cy / rect.height) * GRID_SIZE);

    const hit = board.agents.find((a) => a.x === gx && a.y === gy);
    if (hit) {
      onSelectAgent(hit.id);
    }
  };

  const totalReturn = board.agents.reduce((acc, a) => acc + a.ret, 0);

  return (
    <section
      id="at-instrument"
      className="at-map-col"
      aria-label="Commons survey basin and transport controls"
    >
      {/* Botanical mode keys above the map */}
      <div className="at-map-top">
        <div className="at-mode-group" role="group" aria-label="Environment mode">
          <AtlasKeyButton
            pressed={board.mode === 'harvest'}
            onClick={() => onSwitchMode('harvest')}
          >
            <HarvestBerryIcon size={20} className="at-icon" />
            <span>Harvest</span>
          </AtlasKeyButton>
          <AtlasKeyButton
            pressed={board.mode === 'cleanup'}
            onClick={() => onSwitchMode('cleanup')}
          >
            <CleanupRiverIcon size={20} className="at-icon" />
            <span>Cleanup</span>
          </AtlasKeyButton>
        </div>

        <p className="at-first-action">
          <span className="at-mono-kicker">FIRST ACTION</span> {firstAction}
        </p>
      </div>

      {/* Indexed survey frame with registration crosses and A–F / 1–6 collar */}
      <figure className="at-plate-figure">
        <div className="at-indexed-frame">
          <span className="at-reg-cross at-reg-cross--tl" aria-hidden="true" />
          <span className="at-reg-cross at-reg-cross--br" aria-hidden="true" />

          {/* Top A-F survey sectors */}
          <div className="at-collar at-collar--top" aria-hidden="true">
            {SECTOR_COLS.map((c) => (
              <span key={c} className="at-collar__sector">
                {c}
              </span>
            ))}
          </div>

          {/* Left 1-6 survey sectors */}
          <div className="at-collar at-collar--left" aria-hidden="true">
            {SECTOR_ROWS.map((r) => (
              <span key={r} className="at-collar__sector">
                {r}
              </span>
            ))}
          </div>

          {/* Center 10x10 simulation basin */}
          <div ref={basinRef} className="at-basin">
            <canvas
              ref={canvasRef}
              className="at-basin__canvas"
              onClick={handleCanvasClick}
              aria-label={`10 by 10 ${board.mode} grid at tick ${board.tick}. Agents at ${board.agents
                .map((a) => `${a.id} (${a.x},${a.y})`)
                .join(', ')}. ${board.apples.length} apples remaining.`}
            />
          </div>

          {/* Right 1-6 survey sectors */}
          <div className="at-collar at-collar--right" aria-hidden="true">
            {SECTOR_ROWS.map((r) => (
              <span key={r} className="at-collar__sector">
                {r}
              </span>
            ))}
          </div>

          {/* Bottom A-F survey sectors + compass watermark */}
          <div className="at-collar at-collar--bottom" aria-hidden="true">
            {SECTOR_COLS.map((c) => (
              <span key={c} className="at-collar__sector">
                {c}
              </span>
            ))}
          </div>

          <div className="at-compass-watermark" aria-hidden="true">
            <CompassRoseIcon size={64} />
          </div>
        </div>

        <figcaption className="at-plate-caption">
          <span className="at-mono-kicker">Survey sectors · 10×10 simulation</span>
          <span className="at-plate-legend">
            <span>○ A · □ B · ◇ C</span>
            <span>● Berries</span>
            {board.mode === 'cleanup' && <span>≈ River / // Waste</span>}
            {showOverlay && (
              <span>— Factual · ═ Influence · -- Counterfactual</span>
            )}
          </span>
        </figcaption>
      </figure>

      {/* Transport controls immediately below map */}
      <div className="at-transport" role="group" aria-label="Simulation playback">
        <AtlasKeyButton
          pressed={playing}
          onClick={onTogglePlay}
          ariaLabel={playing ? 'Pause simulation' : 'Play simulation'}
        >
          {playing ? (
            <PauseIcon size={20} className="at-icon" />
          ) : (
            <PlayIcon size={20} className="at-icon" />
          )}
          <span>{playing ? 'Pause' : 'Play'}</span>
        </AtlasKeyButton>

        <AtlasKeyButton
          disabled={playing}
          onClick={onStep}
          ariaLabel="Advance one tick"
        >
          <StepIcon size={20} className="at-icon" />
          <span>Step</span>
        </AtlasKeyButton>

        <AtlasKeyButton onClick={onReset}>
          <span>Reset</span>
        </AtlasKeyButton>
      </div>

      {/* Ruler slider for λ */}
      <div className="at-ruler-block">
        <div className="at-ruler-head">
          <label htmlFor={lambdaId} className="at-mono-kicker">
            SOCIAL-INFLUENCE WEIGHT λ
          </label>
          <output htmlFor={lambdaId} className="at-kl-readout">
            λ = {lambda.toFixed(2)}
          </output>
        </div>
        <input
          id={lambdaId}
          type="range"
          className="at-range"
          min={LAMBDA_MIN}
          max={LAMBDA_MAX}
          step={LAMBDA_STEP}
          value={lambda}
          aria-label="Social-influence weight lambda"
          onChange={(e) => onChangeLambda(Number(e.target.value))}
        />
        <div className="at-ruler-ends">
          <span>0.00 (independent)</span>
          <span>1.00</span>
          <span>2.00 (strong influence)</span>
        </div>
      </div>

      {/* Telemetry strip + accessible agent selector buttons */}
      <div className="at-telemetry" aria-label="Commons state readouts">
        <div>
          <span className="at-mono-kicker">Tick</span>
          <output className="at-kl-readout">{board.tick}</output>
        </div>
        <div>
          <span className="at-mono-kicker">Apples</span>
          <output className="at-kl-readout">{board.apples.length}</output>
        </div>
        <div>
          <span className="at-mono-kicker">Collective return</span>
          <output className="at-kl-readout">{totalReturn}</output>
        </div>
        {board.mode === 'cleanup' && (
          <div>
            <span className="at-mono-kicker">River waste</span>
            <output className="at-kl-readout">{board.waste.length}</output>
          </div>
        )}
      </div>

      <div className="at-agent-bar" role="group" aria-label="Inspect agent on basin">
        {board.agents.map((a) => (
          <AtlasKeyButton
            key={a.id}
            pressed={selectedAgent === a.id}
            onClick={() => onSelectAgent(a.id)}
          >
            <span>
              Agent {a.id} ({a.x},{a.y}) · R={a.ret}
            </span>
          </AtlasKeyButton>
        ))}
      </div>

      <p className="at-provenance" role="note">
        {provenance}
      </p>

      <details className="at-text-details">
        <summary>Textual 10×10 board coordinates &amp; model rules</summary>
        <pre className="at-text-board" aria-label="Selectable text board">
          {renderTextBoard(board)}
        </pre>
        <p className="at-model-note">
          Deterministic 10×10 grid starting with A(2,2), B(4,2), C(7,7) and
          apples at <code>(x + 2y) mod 7 = 0</code>. Cleanup reserves row 5 as a
          river initially dirty at even <code>x</code>. Simultaneous moves
          resolve from one snapshot; contested moves stay put.
        </p>
      </details>
    </section>
  );
}
