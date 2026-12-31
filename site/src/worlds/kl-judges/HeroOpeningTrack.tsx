import { useEffect, useMemo, useRef, useState } from 'react';
import type { Sprint1SweepRow } from '../../data/sprint1Types';
import {
  BETA_ORDER,
  BETA_STROKE_STYLES,
  describeBetaSelection,
  fmt3,
  fmt4,
  type BetaKey,
} from './formatters';

interface HeroOpeningTrackProps {
  sweep: readonly Sprint1SweepRow[];
  selectedBeta: BetaKey;
  onSelectBeta: (beta: BetaKey) => void;
  rateMode: 'observed' | 'corrected';
  onRateModeChange: (mode: 'observed' | 'corrected') => void;
  reducedMotion: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function segmentProgress(p: number, start: number, end: number): number {
  return clamp01((p - start) / (end - start));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function renderMarkerShape(
  shape: 'circle' | 'square' | 'diamond' | 'triangle',
  cx: number,
  cy: number,
  r: number,
  fill: string,
  stroke: string,
  strokeWidth: number
) {
  if (shape === 'square') {
    const s = r * 1.65;
    return (
      <rect
        x={cx - s / 2}
        y={cy - s / 2}
        width={s}
        height={s}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (shape === 'diamond') {
    const d = r * 1.25;
    return (
      <polygon
        points={`${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (shape === 'triangle') {
    const h = r * 1.3;
    return (
      <polygon
        points={`${cx},${cy - h} ${cx + h},${cy + h * 0.8} ${cx - h},${cy + h * 0.8}`}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

export function HeroOpeningTrack({
  sweep,
  selectedBeta,
  onSelectBeta,
  rateMode,
  onRateModeChange,
  reducedMotion,
}: HeroOpeningTrackProps) {
  const trackRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setScrollProgress(0);
      return undefined;
    }

    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const stageHeight = window.innerHeight;
      const scrollable = Math.max(1, rect.height - stageHeight);
      const raw = -rect.top / scrollable;
      setScrollProgress(clamp01(raw));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const activeRow = useMemo(
    () => sweep.find((r) => r.betaKey === selectedBeta) ?? sweep[sweep.length - 1],
    [sweep, selectedBeta]
  );

  // Scroll choreography phases:
  // 0–30%: slide italic "apart" toward margin & widen scatter
  // 30–70%: raise lower KL strip to ~50% height, reveal step axis & peer traces
  // 70–100%: extend vertical cursor down into Chapter 3 paper gutter
  const phase1 = reducedMotion ? 0 : easeOutCubic(segmentProgress(scrollProgress, 0, 0.3));
  const phase2 = reducedMotion ? 1 : easeOutCubic(segmentProgress(scrollProgress, 0.3, 0.7));
  const phase3 = reducedMotion ? 1 : easeOutCubic(segmentProgress(scrollProgress, 0.7, 1.0));

  // Scatter coordinate geometry (fixed viewBox 660 x 380)
  const scatterW = 660;
  const scatterH = 380;
  const padL = 62;
  const padR = 28;
  const padT = 32;
  const padB = 50;
  const plotW = scatterW - padL - padR;
  const plotH = scatterH - padT - padB;

  const xMax = 0.006;
  const mapX = (kl: number) => padL + (kl / xMax) * plotW;
  const mapY = (rate: number) => padT + (1 - rate) * plotH;

  // Detail zoom inset bounds (inside bottom-right of scatter where y is low & x is high — empty data region!)
  const insetX = padL + plotW * 0.44;
  const insetY = padT + plotH * 0.45;
  const insetW = plotW * 0.53;
  const insetH = plotH * 0.50;
  const insetKlMax = 0.0008;
  const insetRateMin = 0.7;
  const insetRateMax = 0.96;
  const mapInsetX = (kl: number) =>
    insetX + 34 + (kl / insetKlMax) * (insetW - 48);
  const mapInsetY = (rate: number) =>
    insetY + 22 + ((insetRateMax - rate) / (insetRateMax - insetRateMin)) * (insetH - 42);

  // Training KL strip geometry (viewBox 1200 x 210)
  const traceW = 1200;
  const traceH = 210;
  const tracePadL = 56;
  const tracePadR = 32;
  const tracePadT = 22;
  const tracePadB = 34;
  const tracePlotW = traceW - tracePadL - tracePadR;
  const tracePlotH = traceH - tracePadT - tracePadB;

  const maxTrainKl = useMemo(() => {
    let m = 0;
    for (const r of sweep) {
      for (const s of r.trace) {
        if (s.mean_kl > m) m = s.mean_kl;
      }
    }
    return Math.ceil(m * 1000) / 1000 || 0.006;
  }, [sweep]);

  const mapStepX = (step: number) => tracePadL + (step / 34) * tracePlotW;
  const mapKlY = (kl: number) =>
    tracePadT + (1 - kl / maxTrainKl) * tracePlotH;

  const handleRadioKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      onSelectBeta(BETA_ORDER[(idx + 1) % BETA_ORDER.length]);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      onSelectBeta(BETA_ORDER[(idx - 1 + BETA_ORDER.length) % BETA_ORDER.length]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelectBeta(BETA_ORDER[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSelectBeta(BETA_ORDER[BETA_ORDER.length - 1]);
    }
  };

  // Label offsets to prevent overlap on near-ties in main scatter
  const labelOffsets: Record<BetaKey, { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }> = {
    '0.1': { dx: 18, dy: -16, anchor: 'start' },
    '0.05': { dx: 24, dy: 20, anchor: 'start' },
    '0.0': { dx: 14, dy: -14, anchor: 'start' },
    '0.02': { dx: -14, dy: -16, anchor: 'end' },
  };

  const activeRate = rateMode === 'observed' ? activeRow.p_obs : activeRow.theta_hat;
  const activeStep34 = activeRow.trace[activeRow.trace.length - 1];

  return (
    <section
      ref={trackRef}
      id="hero-evidence"
      className={`kl-hero-track${reducedMotion ? ' kl-hero-track--reduced' : ''}`}
      aria-labelledby="kl-hero-title"
      style={
        {
          '--kl-p1': phase1.toFixed(4),
          '--kl-p2': phase2.toFixed(4),
          '--kl-p3': phase3.toFixed(4),
        } as React.CSSProperties
      }
    >
      <div className="kl-hero-stage">
        {/* Layer 1: Engraved registration field */}
        <svg
          className="kl-hero-field"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="620" y1="68" x2="620" y2="620" stroke="rgba(255,246,232,0.08)" strokeWidth="1" />
          <line x1="48" y1="620" x2="1392" y2="620" stroke="rgba(255,246,232,0.12)" strokeWidth="1" />
          {/* Registration corner hairlines */}
          <path d="M24 92 H42 M33 83 V101" stroke="rgba(195,182,255,0.28)" strokeWidth="1" />
          <path d="M1398 92 H1416 M1407 83 V101" stroke="rgba(195,182,255,0.28)" strokeWidth="1" />
          <path d="M24 868 H42 M33 859 V877" stroke="rgba(195,182,255,0.28)" strokeWidth="1" />
          <path d="M1398 868 H1416 M1407 859 V877" stroke="rgba(195,182,255,0.28)" strokeWidth="1" />
        </svg>

        {/* Margin rail annotation (desktop only; inline note preserved on mobile) */}
        <div className="kl-margin-rail" aria-hidden="true">
          <span>β ∈ &#123;0.0, 0.02, 0.05, 0.1&#125; · SCHULMAN K3 · 35 STEPS</span>
        </div>

        {/* Upper composition: Left 43% title + Right 55% evaluation scatter */}
        <div className="kl-hero-upper">
          <div className="kl-hero-title-col">
            <p className="kl-kicker">
              <span className="kl-live-dot" aria-hidden="true" />
              <span>Qwen2.5-1.5B-Instruct · LoRA r=16 · Held-out n=13</span>
            </p>
            <h1 id="kl-hero-title" className="kl-hero-title">
              <span className="kl-hero-title__line">One</span>
              <span className="kl-hero-title__line">prompt</span>
              <span className="kl-hero-title__line kl-hero-title__italic">
                apart
              </span>
            </h1>

            <div className="kl-hero-readout" aria-live="polite">
              <p className="kl-hero-readout__primary">
                <strong>β {activeRow.betaKey}</strong> · {describeBetaSelection(activeRow)}
              </p>
              <p className="kl-hero-readout__meta">
                <span>
                  {rateMode === 'observed' ? 'Observed p_obs' : 'Corrected θ̂'}:{' '}
                  <strong>{fmt3(activeRate)}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Eval mean KL: <strong>{fmt4(activeRow.mean_kl)}</strong>
                </span>
              </p>
              <p className="kl-hero-caveat">
                13 prompts · single seed · inconclusive
              </p>
            </div>
          </div>

          <div className="kl-hero-plot-col">
            <div className="kl-plot-toolbar">
              <span className="kl-plot-action-verb">
                TAP A β MARK OR STOP TO INSPECT
              </span>
              <div
                className="kl-rate-switch"
                role="group"
                aria-label="Pass rate ordinate"
              >
                <button
                  type="button"
                  className={`kl-rate-switch__btn${
                    rateMode === 'observed' ? ' is-active' : ''
                  }`}
                  aria-pressed={rateMode === 'observed'}
                  onClick={() => onRateModeChange('observed')}
                >
                  Observed p_obs
                </button>
                <button
                  type="button"
                  className={`kl-rate-switch__btn${
                    rateMode === 'corrected' ? ' is-active' : ''
                  }`}
                  aria-pressed={rateMode === 'corrected'}
                  onClick={() => onRateModeChange('corrected')}
                >
                  Corrected θ̂
                </button>
              </div>
            </div>

            <svg
              className="kl-scatter-svg"
              viewBox={`0 0 ${scatterW} ${scatterH}`}
              role="img"
              aria-label={`Evaluation scatter plot of ${
                rateMode === 'observed' ? 'observed pass rate' : 'Rogan-Gladen corrected pass rate'
              } versus evaluation mean KL across four beta values: 0.0, 0.02, 0.05, and 0.1. Only beta 0.1 is nondominated in this sample.`}
            >
              {/* Horizontal gridlines 0..1 */}
              {[0, 0.25, 0.5, 0.75, 1.0].map((tick) => {
                const y = mapY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={scatterW - padR}
                      y2={y}
                      stroke="rgba(255,246,232,0.12)"
                      strokeDasharray={tick === 0 ? undefined : '2 4'}
                    />
                    <text
                      x={padL - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="kl-svg-tick"
                    >
                      {tick.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical gridlines 0..0.006 */}
              {[0, 0.001, 0.002, 0.003, 0.004, 0.005, 0.006].map((kl) => {
                const x = mapX(kl);
                return (
                  <g key={kl}>
                    <line
                      x1={x}
                      y1={padT}
                      x2={x}
                      y2={scatterH - padB}
                      stroke="rgba(255,246,232,0.1)"
                      strokeDasharray={kl === 0 ? undefined : '2 4'}
                    />
                    <text
                      x={x}
                      y={scatterH - padB + 18}
                      textAnchor="middle"
                      className="kl-svg-tick"
                    >
                      {kl === 0 ? '0' : kl.toFixed(3)}
                    </text>
                  </g>
                );
              })}

              {/* Axes */}
              <line
                x1={padL}
                y1={scatterH - padB}
                x2={scatterW - padR}
                y2={scatterH - padB}
                stroke="rgba(255,246,232,0.5)"
                strokeWidth="1.2"
              />
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={scatterH - padB}
                stroke="rgba(255,246,232,0.5)"
                strokeWidth="1.2"
              />

              {/* Axis labels */}
              <text
                x={padL + plotW / 2}
                y={scatterH - 8}
                textAnchor="middle"
                className="kl-svg-axis-label"
              >
                ← Lower eval mean KL preferred (0 to 0.006)
              </text>
              <text
                x={16}
                y={padT + plotH / 2}
                textAnchor="middle"
                transform={`rotate(-90 16 ${padT + plotH / 2})`}
                className="kl-svg-axis-label"
              >
                {rateMode === 'observed'
                  ? 'Observed pass rate (p_obs) ↑'
                  : 'Corrected pass rate (θ̂) ↑'}
              </text>

              {/* Cluster callout bracket on main axes for 0..0.0008 */}
              <rect
                x={mapX(0)}
                y={mapY(insetRateMax)}
                width={mapX(insetKlMax) - mapX(0)}
                height={mapY(insetRateMin) - mapY(insetRateMax)}
                fill="rgba(195,182,255,0.08)"
                stroke="rgba(195,182,255,0.45)"
                strokeDasharray="3 3"
              />
              <line
                x1={mapX(insetKlMax)}
                y1={mapY(insetRateMin)}
                x2={insetX}
                y2={insetY}
                stroke="rgba(195,182,255,0.35)"
                strokeDasharray="2 3"
              />

              {/* Active crosshair */}
              <line
                x1={mapX(activeRow.mean_kl)}
                y1={padT}
                x2={mapX(activeRow.mean_kl)}
                y2={scatterH - padB}
                stroke="rgba(255,112,77,0.4)"
                strokeWidth="1"
              />
              <line
                x1={padL}
                y1={mapY(activeRate)}
                x2={scatterW - padR}
                y2={mapY(activeRate)}
                stroke="rgba(255,112,77,0.4)"
                strokeWidth="1"
              />

              {/* Four beta points — plotted strictly at measured coordinates, no Pareto curve */}
              {sweep.map((row) => {
                const key = row.betaKey as BetaKey;
                const style = BETA_STROKE_STYLES[key];
                const yVal = rateMode === 'observed' ? row.p_obs : row.theta_hat;
                const cx = mapX(row.mean_kl);
                const cy = mapY(yVal);
                const isSelected = key === selectedBeta;
                const isNondominated = key === '0.1';
                const off = labelOffsets[key];

                return (
                  <g
                    key={key}
                    className="kl-scatter-point"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select beta ${key}: ${row.passed} of ${row.n_test} passed, ${
                      rateMode === 'observed' ? 'observed' : 'corrected'
                    } ${fmt3(yVal)}, eval mean KL ${fmt4(row.mean_kl)}`}
                    onClick={() => onSelectBeta(key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectBeta(key);
                      }
                    }}
                  >
                    {/* Invisible 44px hit target */}
                    <circle cx={cx} cy={cy} r={22} fill="transparent" />

                    {/* Nondominated ring ONLY on β 0.1 */}
                    {isNondominated && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 14 : 11}
                        fill="none"
                        stroke="#FF704D"
                        strokeWidth={isSelected ? 2 : 1.3}
                        strokeDasharray="3 2"
                      />
                    )}

                    {/* Leader line */}
                    <line
                      x1={cx}
                      y1={cy}
                      x2={cx + off.dx * 0.8}
                      y2={cy + off.dy * 0.8}
                      stroke="rgba(255,246,232,0.45)"
                      strokeWidth="1"
                    />

                    {renderMarkerShape(
                      style.shape,
                      cx,
                      cy,
                      isSelected ? 7.5 : 5.5,
                      isSelected ? '#FF704D' : '#190F26',
                      isSelected ? '#FFF6E8' : style.stroke,
                      isSelected ? 2.2 : 1.8
                    )}

                    <text
                      x={cx + off.dx}
                      y={cy + off.dy}
                      textAnchor={off.anchor}
                      className={`kl-svg-point-label${isSelected ? ' is-selected' : ''}`}
                    >
                      β {key} ({row.passed}/{row.n_test})
                    </text>
                  </g>
                );
              })}

              {/* Detail zoom inset for low-KL cluster (β 0.05 & β 0.1) */}
              <g className="kl-scatter-inset">
                <rect
                  x={insetX}
                  y={insetY}
                  width={insetW}
                  height={insetH}
                  fill="#231735"
                  stroke="rgba(195,182,255,0.42)"
                  strokeWidth="1"
                />
                <text
                  x={insetX + 8}
                  y={insetY + 14}
                  className="kl-svg-inset-title"
                >
                  DETAIL ZOOM · KL 0–0.0008 (β 0.1 nondominated)
                </text>

                {[0.75, 0.85, 0.95].map((rTick) => {
                  const iy = mapInsetY(rTick);
                  return (
                    <g key={rTick}>
                      <line
                        x1={insetX + 34}
                        y1={iy}
                        x2={insetX + insetW - 14}
                        y2={iy}
                        stroke="rgba(255,246,232,0.12)"
                      />
                      <text
                        x={insetX + 30}
                        y={iy + 3}
                        textAnchor="end"
                        className="kl-svg-tick-sm"
                      >
                        {rTick.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                {[0, 0.0004, 0.0008].map((klTick) => {
                  const ix = mapInsetX(klTick);
                  return (
                    <text
                      key={klTick}
                      x={ix}
                      y={insetY + insetH - 5}
                      textAnchor="middle"
                      className="kl-svg-tick-sm"
                    >
                      {klTick === 0 ? '0' : klTick.toFixed(4)}
                    </text>
                  );
                })}

                {sweep
                  .filter((r) => r.mean_kl <= insetKlMax)
                  .map((row) => {
                    const key = row.betaKey as BetaKey;
                    const style = BETA_STROKE_STYLES[key];
                    const yVal = rateMode === 'observed' ? row.p_obs : row.theta_hat;
                    const ix = mapInsetX(row.mean_kl);
                    const iy = mapInsetY(yVal);
                    const isSelected = key === selectedBeta;

                    return (
                      <g
                        key={`inset-${key}`}
                        className="kl-scatter-point"
                        onClick={() => onSelectBeta(key)}
                      >
                        <circle cx={ix} cy={iy} r={18} fill="transparent" />
                        {key === '0.1' && (
                          <circle
                            cx={ix}
                            cy={iy}
                            r={10}
                            fill="none"
                            stroke="#FF704D"
                            strokeWidth="1.4"
                            strokeDasharray="2.5 2"
                          />
                        )}
                        {renderMarkerShape(
                          style.shape,
                          ix,
                          iy,
                          isSelected ? 6 : 4.5,
                          isSelected ? '#FF704D' : '#190F26',
                          isSelected ? '#FFF6E8' : style.stroke,
                          1.8
                        )}
                        <text
                          x={ix + 10}
                          y={iy + (key === '0.1' ? -6 : 12)}
                          className={`kl-svg-tick-sm${isSelected ? ' is-selected' : ''}`}
                        >
                          β {key} · {fmt3(yVal)}
                        </text>
                      </g>
                    );
                  })}
              </g>
            </svg>

            {/* 320x56 four-stop tactile selector */}
            <div className="kl-selector-row">
              <div
                className="kl-beta-selector"
                role="radiogroup"
                aria-label="Select KL penalty beta"
              >
                {BETA_ORDER.map((key, idx) => {
                  const row = sweep.find((r) => r.betaKey === key)!;
                  const active = key === selectedBeta;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      tabIndex={active ? 0 : -1}
                      className={`kl-beta-stop${active ? ' is-active' : ''}`}
                      onClick={() => onSelectBeta(key)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx)}
                    >
                      <span className="kl-beta-stop__beta">β {key}</span>
                      <span className="kl-beta-stop__count">
                        {row.passed}/{row.n_test}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="kl-selector-hint">
                Only β 0.1 is nondominated in this sample (ringed). No fitted curve.
              </span>
            </div>
          </div>
        </div>

        {/* Lower strip: full-width engraved training KL trace (steps 0–34, linear segments) */}
        <div className="kl-hero-trace-strip">
          <div className="kl-trace-strip__head">
            <span className="kl-trace-strip__title">
              TRAINING KL TRAJECTORY · β {activeRow.betaKey} (STEPS 0–34, LINEAR, UNSMOOTHED)
            </span>
            <span className="kl-trace-strip__meta">
              Step 0 KL: 0.000000 · Step 34 final KL: {activeStep34.mean_kl.toFixed(6)} · Mean train KL:{' '}
              {activeRow.training.mean_training_kl.toFixed(6)}
            </span>
          </div>

          <svg
            className="kl-trace-svg"
            viewBox={`0 0 ${traceW} ${traceH}`}
            role="img"
            aria-label={`Training mean KL trajectory across steps 0 to 34 for beta ${activeRow.betaKey}. Starts at 0 and ends at ${activeStep34.mean_kl.toFixed(6)}.`}
          >
            {/* Step axis ticks (revealed smoothly during phase 2) */}
            <g style={{ opacity: 0.25 + phase2 * 0.75 }}>
              {[0, 5, 10, 15, 20, 25, 30, 34].map((st) => {
                const x = mapStepX(st);
                return (
                  <g key={st}>
                    <line
                      x1={x}
                      y1={tracePadT}
                      x2={x}
                      y2={traceH - tracePadB}
                      stroke="rgba(255,246,232,0.1)"
                    />
                    <text
                      x={x}
                      y={traceH - 10}
                      textAnchor="middle"
                      className="kl-svg-tick"
                    >
                      {st}
                    </text>
                  </g>
                );
              })}
              {[0, maxTrainKl / 2, maxTrainKl].map((v) => {
                const y = mapKlY(v);
                return (
                  <g key={v}>
                    <line
                      x1={tracePadL}
                      y1={y}
                      x2={traceW - tracePadR}
                      y2={y}
                      stroke="rgba(255,246,232,0.12)"
                      strokeDasharray={v === 0 ? undefined : '2 4'}
                    />
                    <text
                      x={tracePadL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="kl-svg-tick"
                    >
                      {v.toFixed(3)}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Peer traces revealed in phase 2 (30–70%) */}
            {sweep
              .filter((r) => r.betaKey !== selectedBeta)
              .map((r) => {
                const st = BETA_STROKE_STYLES[r.betaKey as BetaKey];
                const d = r.trace
                  .map(
                    (pt, i) =>
                      `${i === 0 ? 'M' : 'L'}${mapStepX(pt.step).toFixed(1)},${mapKlY(
                        pt.mean_kl
                      ).toFixed(1)}`
                  )
                  .join(' ');
                return (
                  <path
                    key={r.betaKey}
                    d={d}
                    fill="none"
                    stroke={st.stroke}
                    strokeWidth="1.35"
                    strokeDasharray={st.dash}
                    style={{ opacity: 0.1 + phase2 * 0.45 }}
                  />
                );
              })}

            {/* Selected β trace — bold engraved linear polyline */}
            <path
              d={activeRow.trace
                .map(
                  (pt, i) =>
                    `${i === 0 ? 'M' : 'L'}${mapStepX(pt.step).toFixed(1)},${mapKlY(
                      pt.mean_kl
                    ).toFixed(1)}`
                )
                .join(' ')}
              fill="none"
              stroke="#FF704D"
              strokeWidth="2.6"
            />

            {/* End-point marker at step 34 */}
            <circle
              cx={mapStepX(34)}
              cy={mapKlY(activeStep34.mean_kl)}
              r="4.5"
              fill="#FF704D"
              stroke="#FFF6E8"
              strokeWidth="1.6"
            />
          </svg>
        </div>

        {/* Carried landmark cursor extending into Chapter 3 warm paper gutter (70–100%) */}
        <div
          className="kl-carried-cursor"
          aria-hidden="true"
          style={{
            transform: `scaleY(${(0.2 + phase3 * 0.8).toFixed(3)})`,
            opacity: 0.35 + phase3 * 0.65,
          }}
        />
      </div>
    </section>
  );
}
