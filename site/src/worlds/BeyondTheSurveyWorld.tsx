import { useCallback, useEffect, useRef, useState } from 'react';
import '../styles/sprint2-braun.css';
import sprint2RunData from '../data/sprints/sprint2-run.json';
import type { Sprint2RunRecord } from '../data/sprints/types';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
} from './shared/sprintSlotValidation';
import { useInstrumentWorld } from './shared/useInstrumentWorld';
import { useTrackProgress } from './shared/useTrackProgress';
import {
  DETENT_ORDER,
  DETENT_SPECS,
  type IsolationMode,
  type SupportDetent,
} from './instruments/sprint2/supportModel';
import {
  IsolationRocker,
  RotaryDial,
  ScopeDiagram,
} from './instruments/sprint2/SupportExplorer';
import { SpecSheet } from './instruments/sprint2/SpecSheet';

interface BeyondTheSurveyWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function BeyondTheSurveyWorld({
  reducedMotion,
  onExitToDesktop,
}: BeyondTheSurveyWorldProps) {
  const { registryEntry, validated, h1Ref, reduced } =
    useInstrumentWorld<Sprint2RunRecord>(
      'offline-rl-dpo',
      sprint2RunData,
      reducedMotion,
      onExitToDesktop
    );

  const [detent, setDetent] = useState<SupportDetent>('covered');
  const [isolation, setIsolation] = useState<IsolationMode>('both');
  const [abHeld, setAbHeld] = useState(false);
  const [abLocked, setAbLocked] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [chromeTone, setChromeTone] = useState<'light' | 'dark'>('light');

  const trackRef = useRef<HTMLDivElement | null>(null);
  const manualRef = useRef<HTMLDivElement | null>(null);
  const benchRef = useRef<HTMLElement | null>(null);

  const progress = useTrackProgress(trackRef, reduced);

  // Adapt subordinate top chrome tone across concrete (light) -> charcoal (dark) -> enamel (light) -> charcoal (dark)
  useEffect(() => {
    const updateTone = () => {
      const manualTop = manualRef.current?.getBoundingClientRect().top ?? Infinity;
      const benchTop = benchRef.current?.getBoundingClientRect().top ?? Infinity;
      if (benchTop <= 56) {
        setChromeTone('dark');
      } else if (manualTop <= 56) {
        setChromeTone('light');
      } else if (!reduced && progress > 0.42) {
        setChromeTone('dark');
      } else {
        setChromeTone('light');
      }
    };
    updateTone();
    window.addEventListener('scroll', updateTone, { passive: true });
    window.addEventListener('resize', updateTone, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateTone);
      window.removeEventListener('resize', updateTone);
    };
  }, [progress, reduced]);

  const handleChangeDetent = useCallback((next: SupportDetent) => {
    setDetent(next);
    setAnnouncement(
      `Support detent set to ${DETENT_SPECS[next].label}: ${DETENT_SPECS[next].headline}.`
    );
  }, []);

  const handleChangeIsolation = useCallback((next: IsolationMode) => {
    setIsolation(next);
    setAnnouncement(`Curve isolation set to ${next}.`);
  }, []);

  const handleReset = useCallback(() => {
    setDetent('covered');
    setIsolation('both');
    setAbHeld(false);
    setAbLocked(false);
    setAnnouncement('Reset to Covered support and Both curves.');
  }, []);

  // Scroll choreography phases over 180svh track:
  // 0..0.35: lettering slips behind wheel
  // 0.35..0.75: smoked-glass scope magnifies toward full bleed charcoal
  // 0.75..1.00: phosphor sweep reveals full schematic; dial docks
  const pLetter = reduced ? 0 : clamp01(progress / 0.35);
  const pGlass = reduced ? 0 : clamp01((progress - 0.35) / 0.4);
  const pDock = reduced ? 0 : clamp01((progress - 0.75) / 0.25);

  const spec = DETENT_SPECS[detent];
  const abActive = abHeld || abLocked;
  const benchDisplayedDetent: SupportDetent = abActive ? 'covered' : detent;
  const benchSilhouetteDetent: SupportDetent = abActive ? detent : 'covered';

  return (
    <main
      className="br-world"
      data-sprint="2"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <a className="br-skip" href="#br-through-glass">
        Skip to support mechanism scope
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Subordinate fixed hardware strip (≤56px desktop, ≤48px phone) */}
      <header className={`br-chrome br-chrome--${chromeTone}`}>
        <div className="br-chrome__left">
          <span className="br-chrome__led" aria-hidden="true" />
          <span className="br-chrome__code">03 · OFFLINE RL VS DPO</span>
        </div>

        <nav className="br-chrome__nav" aria-label="Research worlds">
          {EDITORIAL_SPRINT_ORDER.map((sprintId) => {
            const item = EDITORIAL_SPRINT_META[sprintId];
            const isCurrent = sprintId === 'offline-rl-dpo';
            return (
              <a
                key={sprintId}
                href={`?world=${sprintId}#world/${sprintId}`}
                className={`br-chrome__link${
                  isCurrent ? ' br-chrome__link--current' : ''
                }`}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Sprint ${item.padded}: ${item.navTopic}`}
              >
                {item.padded}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          className="br-chrome__exit"
          onClick={onExitToDesktop}
        >
          Desktop
        </button>
      </header>

      {/* BAND 1 — POWER ON (180svh cast concrete track -> transitions into charcoal glass) */}
      <section
        ref={trackRef}
        className={`br-track${reduced ? ' br-track--reduced' : ''}`}
        aria-labelledby="br-title"
      >
        <div
          className="br-stage"
          style={
            {
              '--p-letter': pLetter,
              '--p-glass': pGlass,
              '--p-dock': pDock,
            } as React.CSSProperties
          }
        >
          {/* Cast concrete surface + grazing light */}
          <div className="br-stage__concrete" aria-hidden="true" />
          {/* Expanding smoked-glass charcoal veil */}
          <div
            className="br-stage__charcoal-veil"
            style={{ opacity: pGlass * 0.96 }}
            aria-hidden="true"
          />

          {/* Recessed orange mechanical preview flag */}
          <div
            className="br-flag"
            style={{ opacity: 1 - pGlass * 0.85 }}
          >
            <span className="br-flag__notch" aria-hidden="true" />
            <span>Mechanism preview · Awaiting run</span>
          </div>

          {/* Monumental stamped title (slips behind the wheel on 0-35% scroll) */}
          <div
            className="br-hero-type"
            style={{
              transform: reduced
                ? 'none'
                : `translate3d(${pLetter * 64}px, ${pLetter * 18}px, 0)`,
              opacity: 1 - pGlass * 0.92,
            }}
          >
            <h1 id="br-title" ref={h1Ref} tabIndex={-1} className="br-h1">
              Beyond
              <br />
              Support
            </h1>
            <p className="br-hero-prompt">
              Turn toward sparse support
            </p>
          </div>

          {/* Edge margin anchor */}
          <aside className="br-margin-anchor" aria-label="Control note">
            <span>DETENT · {spec.label.toUpperCase()}</span>
          </aside>

          {/* 54vw rotary dial centered at ~71% width, ~57% height */}
          <div
            className="br-hero-dial-pos"
            style={{
              transform: reduced
                ? 'none'
                : `translate3d(${pGlass * 12}vw, ${pGlass * 8}vh, 0) scale(${
                    1 - pGlass * 0.36
                  })`,
              opacity: 1 - pDock * 0.88,
            }}
          >
            <RotaryDial
              detent={detent}
              onChangeDetent={handleChangeDetent}
              size="hero"
              reducedMotion={reduced}
            />
          </div>

          {/* Left-lower smoked-glass scope that magnifies into full bleed */}
          <div
            className="br-hero-scope-pos"
            style={{
              transform: reduced
                ? 'none'
                : `translate3d(${pGlass * 14}vw, ${-pGlass * 16}vh, 0) scale(${
                    1 + pGlass * 0.42
                  })`,
            }}
          >
            <ScopeDiagram
              detent={detent}
              isolation={isolation}
              sweepReveal={pDock > 0.25}
              compact={pGlass < 0.5}
              caption={`${spec.label}: ${spec.headline}`}
            />
          </div>

          {/* Docked control bar appearing at 75-100% of track */}
          <div
            className="br-dock-bar"
            style={{
              opacity: reduced ? 0 : pDock,
              pointerEvents: pDock > 0.5 ? 'auto' : 'none',
            }}
            aria-hidden={reduced || pDock <= 0.5}
          >
            <div className="br-dock-bar__stops">
              {DETENT_ORDER.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`br-chip${d === detent ? ' br-chip--active' : ''}`}
                  onClick={() => handleChangeDetent(d)}
                  tabIndex={pDock > 0.5 ? 0 : -1}
                >
                  {DETENT_SPECS[d].label}
                </button>
              ))}
            </div>
            <span className="br-dock-bar__hint">Scroll into scope ↓</span>
          </div>

          {/* Vertical support boundary landmark carried across the cut into Band 2 */}
          <div
            className="br-cut-landmark"
            style={{
              left: `${(DETENT_SPECS[detent].boundaryX / 640) * 100}%`,
              opacity: reduced ? 0.5 : 0.25 + pDock * 0.75,
            }}
            aria-hidden="true"
          />
        </div>
      </section>

      {/* BAND 2 — THROUGH THE GLASS (85svh+ charcoal normal-flow explanation) */}
      <section
        id="br-through-glass"
        className="br-glass-band"
        aria-labelledby="br-glass-title"
      >
        <div
          className="br-glass-band__rail-line"
          style={{ left: `${(DETENT_SPECS[detent].boundaryX / 640) * 100}%` }}
          aria-hidden="true"
        />

        <div className="br-glass-band__inner">
          <div className="br-glass-band__head">
            <div>
              <p className="br-eyebrow">THROUGH THE GLASS · MECHANISM</p>
              <h2 id="br-glass-title" className="br-chapter-title">
                {spec.headline}
              </h2>
            </div>
            <IsolationRocker
              isolation={isolation}
              onChangeIsolation={handleChangeIsolation}
              onReset={handleReset}
            />
          </div>

          <div className="br-glass-band__stage">
            <div className="br-glass-band__scope">
              <ScopeDiagram
                detent={detent}
                isolation={isolation}
                caption={spec.summary}
              />
            </div>

            <div className="br-glass-band__controls">
              <RotaryDial
                detent={detent}
                onChangeDetent={handleChangeDetent}
                size="compact"
                reducedMotion={reduced}
              />

              <div className="br-readout-lines">
                <div className="br-readout-line br-readout-line--phosphor">
                  <span className="br-readout-line__key">
                    ● Support-constrained (solid)
                  </span>
                  <p>{spec.constrainedNote}</p>
                </div>
                <div className="br-readout-line br-readout-line--amber">
                  <span className="br-readout-line__key">
                    ◆ DPO margin (dashed)
                  </span>
                  <p>{spec.dpoNote}</p>
                </div>
                <div className="br-readout-line br-readout-line--status">
                  <span className="br-readout-line__key">Utility status</span>
                  <p>{spec.utilityStatus}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3 — SERVICE MANUAL (95svh+ enamel light reversal #1) */}
      <div ref={manualRef}>
        <SpecSheet
          validated={validated}
          evaluationProtocol={registryEntry.evaluationProtocol}
          detent={detent}
          reducedMotion={reduced}
        />
      </div>

      {/* BAND 4 — DARK LISTENING BENCH (80svh+ charcoal dark reversal #2) */}
      <section
        ref={benchRef}
        id="br-bench"
        className="br-bench"
        aria-labelledby="br-bench-title"
      >
        <div className="br-bench__inner">
          <div className="br-bench__head">
            <div>
              <p className="br-eyebrow">LISTENING BENCH · A/B COMPARISON</p>
              <h2 id="br-bench-title" className="br-chapter-title">
                Compare against Covered
              </h2>
              <p className="br-bench__lead">
                Both silhouettes sit registered on one scope. Hold the A/B lever — or
                toggle for keyboard — to swap between your saved state (
                <strong>{spec.label}</strong>) and the <strong>Covered</strong> reference.
              </p>
            </div>

            <div className="br-ab-cluster">
              {/* Wide tactile press-and-hold A/B lever (≥180px wide) */}
              <button
                type="button"
                className={`br-ab-lever${abActive ? ' br-ab-lever--engaged' : ''}`}
                onPointerDown={() => setAbHeld(true)}
                onPointerUp={() => setAbHeld(false)}
                onPointerLeave={() => setAbHeld(false)}
                onPointerCancel={() => setAbHeld(false)}
                onClick={() => {
                  // Keyboard Enter/Space activation toggles cleanly
                  if (!abHeld) {
                    setAbLocked((v) => !v);
                  }
                }}
                aria-pressed={abActive}
              >
                <span className="br-ab-lever__side">
                  A · Saved ({spec.label})
                </span>
                <span className="br-ab-lever__thumb" aria-hidden="true" />
                <span className="br-ab-lever__side">B · Covered</span>
              </button>

              <button
                type="button"
                className="br-ab-toggle"
                aria-pressed={abLocked}
                onClick={() => setAbLocked((v) => !v)}
              >
                {abLocked ? 'Release B lock' : 'Lock B (keyboard)'}
              </button>
            </div>
          </div>

          <ScopeDiagram
            detent={benchDisplayedDetent}
            isolation={isolation}
            compareSilhouette={benchSilhouetteDetent}
            caption={
              detent === 'covered'
                ? 'Saved state is currently Covered — turn the dial to Thin or Unseen to see the two silhouettes separate.'
                : abActive
                ? `Showing B (Covered) in foreground with saved state (${spec.label}) ghosted behind.`
                : `Showing A (saved: ${spec.label}) in foreground with Covered reference ghosted behind.`
            }
          />

          {/* Engraved bottom lip: Reset and Return to Desktop */}
          <footer className="br-lip">
            <div className="br-lip__meta">
              <span>SRL-02 · OFFLINE RL VS DPO</span>
              <span>Mechanism preview · Awaiting run</span>
            </div>
            <div className="br-lip__actions">
              <button
                type="button"
                className="br-lip__btn"
                onClick={handleReset}
              >
                Reset to Covered + Both
              </button>
              <button
                type="button"
                className="br-lip__btn br-lip__btn--exit"
                onClick={onExitToDesktop}
              >
                Return to Desktop
              </button>
            </div>
          </footer>
        </div>
      </section>
    </main>
  );
}
