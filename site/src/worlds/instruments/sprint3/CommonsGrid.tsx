import { useEffect, useRef } from 'react';
import { FigureShell } from '../shared/FigureShell';
import { RangeField } from '../shared/RangeField';
import { useElementSize } from '../shared/useElementSize';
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
  readonly selectedAgent: AgentId | null;
  readonly preview: CounterfactualPreview | null;
  readonly onChangeLambda: (next: number) => void;
  readonly onTogglePlay: () => void;
  readonly onStep: () => void;
  readonly onReset: () => void;
  readonly onSwitchMode: (mode: CommonsMode) => void;
  readonly onSelectAgent: (id: AgentId | null) => void;
}

const AGENT_STROKES: Readonly<Record<AgentId, string>> = {
  A: '#1B4578',
  B: '#1B1612',
  C: '#5E5247',
};

export function CommonsGrid({
  provenance,
  firstAction,
  board,
  lambda,
  playing,
  selectedAgent,
  preview,
  onChangeLambda,
  onTogglePlay,
  onStep,
  onReset,
  onSwitchMode,
  onSelectAgent,
}: CommonsGridProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { width, height, dpr } = useElementSize(frameRef, 480, 480);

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

    // Paper ground
    ctx.fillStyle = '#FBF7EE';
    ctx.fillRect(0, 0, width, height);

    // Cleanup river band (row 5)
    if (board.mode === 'cleanup') {
      ctx.fillStyle = 'rgba(27, 69, 120, 0.11)';
      ctx.fillRect(0, RIVER_ROW * cellH, width, cellH);
    }

    // Crisp pixel-snapped grid lines
    ctx.strokeStyle = 'rgba(27, 22, 18, 0.18)';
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

    // Waste marks (diagonal strokes)
    ctx.strokeStyle = '#5E5247';
    ctx.lineWidth = 1.8;
    for (const wk of board.waste) {
      const { x, y } = parseKey(wk);
      const x0 = x * cellW + cellW * 0.2;
      const y0 = y * cellH + cellH * 0.2;
      const x1 = (x + 1) * cellW - cellW * 0.2;
      const y1 = (y + 1) * cellH - cellH * 0.2;
      ctx.beginPath();
      ctx.moveTo(x0, y1);
      ctx.lineTo(x1, y0);
      ctx.moveTo(x0 + cellW * 0.18, y1);
      ctx.lineTo(x1, y0 + cellH * 0.18);
      ctx.stroke();
    }

    // Apples (small solid fruit disks)
    ctx.fillStyle = '#1B4578';
    const fruitR = Math.max(3.5, Math.min(cellW, cellH) * 0.15);
    for (const ak of board.apples) {
      const { x, y } = parseKey(ak);
      ctx.beginPath();
      ctx.arc((x + 0.5) * cellW, (y + 0.5) * cellH, fruitR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Counterfactual trails overlay (solid factual, dashed ghost)
    if (preview) {
      const drawTrail = (
        pts: readonly { x: number; y: number }[],
        stroke: string,
        dashed: boolean,
        offsetPx: number
      ) => {
        if (pts.length < 2) return;
        ctx.save();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = dashed ? 2 : 2.4;
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const px = (pt.x + 0.5) * cellW + offsetPx;
          const py = (pt.y + 0.5) * cellH + offsetPx;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // Distinct endpoint marker
        const end = pts[pts.length - 1];
        const ex = (end.x + 0.5) * cellW + offsetPx;
        const ey = (end.y + 0.5) * cellH + offsetPx;
        ctx.setLineDash([]);
        if (dashed) {
          ctx.strokeStyle = stroke;
          ctx.fillStyle = '#FBF7EE';
          ctx.fillRect(ex - 4, ey - 4, 8, 8);
          ctx.strokeRect(ex - 4, ey - 4, 8, 8);
        } else {
          ctx.fillStyle = stroke;
          ctx.beginPath();
          ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      for (const id of AGENT_IDS) {
        const isFocus = id === preview.agentId;
        drawTrail(
          preview.factualTrails[id],
          isFocus ? '#1B4578' : 'rgba(27,22,18,0.65)',
          false,
          -2
        );
        drawTrail(
          preview.ghostTrails[id],
          isFocus ? '#B83B24' : 'rgba(94,82,71,0.75)',
          true,
          3
        );
      }
    }

    // Outlined lettered agents
    const agentR = Math.max(10, Math.min(cellW, cellH) * 0.34);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(agentR * 1.1)}px "IBM Plex Mono", monospace`;

    for (const a of board.agents) {
      const cx = (a.x + 0.5) * cellW;
      const cy = (a.y + 0.5) * cellH;
      const isSelected = a.id === selectedAgent;

      ctx.beginPath();
      ctx.arc(cx, cy, agentR, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#EFE8D8' : '#FBF7EE';
      ctx.fill();
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeStyle = isSelected ? '#1B4578' : AGENT_STROKES[a.id];
      ctx.stroke();

      ctx.fillStyle = '#1B1612';
      ctx.fillText(a.id, cx, cy + 0.5);
    }
  }, [board, width, height, dpr, selectedAgent, preview]);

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
    <FigureShell
      id="commons-grid"
      chapterNumber="02 · PRIMARY INSTRUMENT · 3A"
      heading="Harvest and Cleanup social dilemma"
      firstAction={firstAction}
      provenance={provenance}
      layout="square"
      primaryControl={
        <div className="ed-sliders-stack">
          <RangeField
            label="Social-influence weight λ"
            value={lambda}
            min={LAMBDA_MIN}
            max={LAMBDA_MAX}
            step={LAMBDA_STEP}
            displayValue={`λ = ${lambda.toFixed(2)}`}
            minLabel="0.00 (independent)"
            maxLabel="2.00 (strong influence)"
            onChange={onChangeLambda}
          />
          <div className="ed-btn-group" role="group" aria-label="Simulation playback">
            <button
              type="button"
              className={`ed-btn${playing ? ' ed-btn--accent' : ' ed-btn--active'}`}
              onClick={onTogglePlay}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="ed-btn"
              disabled={playing}
              onClick={onStep}
            >
              Step
            </button>
          </div>
        </div>
      }
      stage={
        <>
          <div className="ed-legend" aria-label="Board symbols">
            <span className="ed-legend__item">
              <strong style={{ color: '#1B4578' }} aria-hidden="true">●</strong> Apple
            </span>
            <span className="ed-legend__item">
              <strong aria-hidden="true">◯</strong> Agent A / B / C
            </span>
            {board.mode === 'cleanup' && (
              <span className="ed-legend__item">
                <strong aria-hidden="true">//</strong> River waste (row 5)
              </span>
            )}
            {preview && (
              <span className="ed-legend__item">
                Solid = factual · Dashed = ghost alternative
              </span>
            )}
          </div>

          <div ref={frameRef} className="ed-canvas-frame">
            <canvas
              ref={canvasRef}
              className="ed-commons-canvas"
              onClick={handleCanvasClick}
              aria-label={`10 by 10 ${board.mode} grid at tick ${board.tick}. Agents at ${board.agents
                .map((a) => `${a.id} (${a.x},${a.y})`)
                .join(', ')}. ${board.apples.length} apples remaining.`}
            />
          </div>

          <div className="ed-agent-bar" role="group" aria-label="Inspect agent">
            {board.agents.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`ed-btn${
                  selectedAgent === a.id ? ' ed-btn--accent' : ''
                }`}
                aria-pressed={selectedAgent === a.id}
                onClick={() => onSelectAgent(a.id)}
              >
                Agent {a.id} ({a.x},{a.y}) · R={a.ret}
              </button>
            ))}
          </div>
        </>
      }
      outputs={
        <div className="ed-readouts" aria-label="Commons state">
          <div className="ed-readout">
            <span className="ed-readout__label">Mode</span>
            <output className="ed-readout__val">
              {board.mode === 'harvest' ? 'Harvest' : 'Cleanup'}
            </output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Tick</span>
            <output className="ed-readout__val">{board.tick}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Apples</span>
            <output className="ed-readout__val">{board.apples.length}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Collective return</span>
            <output className="ed-readout__val">{totalReturn}</output>
          </div>
          {board.mode === 'cleanup' && (
            <div className="ed-readout">
              <span className="ed-readout__label">Waste cells</span>
              <output className="ed-readout__val">{board.waste.length}</output>
            </div>
          )}
        </div>
      }
      secondaryControls={
        <div className="ed-btn-group" role="group" aria-label="Environment mode">
          <button
            type="button"
            className={`ed-btn${board.mode === 'harvest' ? ' ed-btn--active' : ''}`}
            onClick={() => onSwitchMode('harvest')}
          >
            Harvest
          </button>
          <button
            type="button"
            className={`ed-btn${board.mode === 'cleanup' ? ' ed-btn--active' : ''}`}
            onClick={() => onSwitchMode('cleanup')}
          >
            Cleanup
          </button>
        </div>
      }
      onReset={onReset}
      caption="Select any agent on the grid or via the buttons below to pause playback and inspect its directed counterfactual causal influence and 3-tick alternative trajectory."
      modelNotes={
        <>
          <p>
            Deterministic 10×10 grid starting with A(2,2), B(4,2), C(7,7) and
            apples at <code>(x + 2y) mod 7 = 0</code>. Cleanup reserves row 5 as
            a river initially dirty at even <code>x</code>. Simultaneous moves
            resolve from one snapshot; contested moves stay put.
          </p>
          <p>
            Each agent evaluates legal actions under base policy{' '}
            <code>q_j = softmax(score / 0.5)</code> (immediate fruit +1,
            nearest-fruit Manhattan decrease +0.2, clean +0.5, wait 0) plus{' '}
            <code>λ · Σ d_jk(a)</code> using a one-step counterfactual projection
            of neighbor response <code>P_k^a</code>. Setting <code>λ = 0</code>{' '}
            removes the influence bonus completely.
          </p>
        </>
      }
      tableAlternative={
        <pre className="ed-text-board" aria-label="Selectable text board">
          {renderTextBoard(board)}
        </pre>
      }
    />
  );
}
