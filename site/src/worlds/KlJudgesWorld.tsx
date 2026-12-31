import { useCallback, useEffect, useState } from 'react';
import { SPRINT1_DATA } from '../data/sprint1.generated';
import type { Sprint1ModeName, Sprint1SplitName } from '../data/sprint1Types';
import type { BetaKey } from './kl-judges/formatters';
import { HeroOpeningTrack } from './kl-judges/HeroOpeningTrack';
import {
  JudgeMatrixChapter,
  type ConfusionCellKey,
} from './kl-judges/JudgeMatrixChapter';
import { RoganGladenChapter } from './kl-judges/RoganGladenChapter';
import {
  ReadTheRunChapter,
  type TraceField,
} from './kl-judges/ReadTheRunChapter';

interface KlJudgesWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

const DEFAULT_BETA: BetaKey = '0.1';
const DEFAULT_RATE_MODE = 'observed' as const;
const DEFAULT_DEV_MODEL = 'gpt-4.1-mini';
const DEFAULT_CELL: ConfusionCellKey = 'fn';
const DEFAULT_STEP = 34;
const DEFAULT_FIELD: TraceField = 'mean_kl';

export function KlJudgesWorld({
  reducedMotion,
  onExitToDesktop,
}: KlJudgesWorldProps) {
  const [selectedBeta, setSelectedBeta] = useState<BetaKey>(DEFAULT_BETA);
  const [rateMode, setRateMode] = useState<'observed' | 'corrected'>(
    DEFAULT_RATE_MODE
  );
  const [selectedDevModel, setSelectedDevModel] =
    useState<string>(DEFAULT_DEV_MODEL);
  const [selectedCell, setSelectedCell] =
    useState<ConfusionCellKey>(DEFAULT_CELL);
  const [lensPinned, setLensPinned] = useState(false);
  const [selectedStep, setSelectedStep] = useState<number>(DEFAULT_STEP);
  const [traceField, setTraceField] = useState<TraceField>(DEFAULT_FIELD);
  const [splitFilter, setSplitFilter] = useState<'all' | Sprint1SplitName>('all');
  const [modeFilter, setModeFilter] = useState<'all' | Sprint1ModeName>('all');
  const [navTone, setNavTone] = useState<'dark' | 'paper'>('dark');
  const [announcement, setAnnouncement] = useState('');

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Escape returns to Desktop Hub (unless focus is inside an input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lensPinned) {
          setLensPinned(false);
          setAnnouncement('Correction lens released.');
          return;
        }
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lensPinned, onExitToDesktop]);

  // Adaptive top nav tone based on which band lies under y = 32px
  useEffect(() => {
    let rafId = 0;
    const updateTone = () => {
      rafId = 0;
      const probeY = 32;
      const paperSections = [
        document.getElementById('judge-calibration'),
        document.getElementById('rogan-gladen'),
      ];
      let onPaper = false;
      for (const el of paperSections) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          onPaper = true;
          break;
        }
      }
      setNavTone(onPaper ? 'paper' : 'dark');
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateTone);
    };

    updateTone();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleSelectBeta = useCallback((beta: BetaKey) => {
    setSelectedBeta(beta);
    setAnnouncement(`Selected beta ${beta}.`);
  }, []);

  const handleResetAll = useCallback(() => {
    setSelectedBeta(DEFAULT_BETA);
    setRateMode(DEFAULT_RATE_MODE);
    setSelectedDevModel(DEFAULT_DEV_MODEL);
    setSelectedCell(DEFAULT_CELL);
    setLensPinned(false);
    setSelectedStep(DEFAULT_STEP);
    setTraceField(DEFAULT_FIELD);
    setSplitFilter('all');
    setModeFilter('all');
    setAnnouncement('Reset all views to beta 0.1, observed rate, FN focus, and step 34.');
  }, []);

  return (
    <div className="kl-world">
      <a href="#kl-main" className="kl-skip-link">
        Skip to KL &amp; Judges monograph
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Subordinate fixed top bar (<= 64px desktop, <= 52px phone) */}
      <nav
        className={`kl-nav kl-nav--${navTone}`}
        aria-label="KL & Judges navigation"
      >
        <div className="kl-nav__left">
          <span className="kl-nav__badge">LIVE</span>
          <span className="kl-nav__topic">
            02 · KL &amp; Judges · KL-regularized RL &amp; LLM judges
          </span>
        </div>

        <div className="kl-nav__links">
          <a href="#hero-evidence" className="kl-nav__anchor">
            Sweep
          </a>
          <a href="#judge-calibration" className="kl-nav__anchor">
            Judge
          </a>
          <a href="#rogan-gladen" className="kl-nav__anchor">
            Correction
          </a>
          <a href="#read-the-run" className="kl-nav__anchor">
            Run
          </a>
          <button
            type="button"
            className="kl-nav__desktop-btn"
            onClick={onExitToDesktop}
          >
            <span aria-hidden="true">←</span>
            <span>Desktop</span>
          </button>
        </div>
      </nav>

      <main id="kl-main">
        <HeroOpeningTrack
          sweep={SPRINT1_DATA.kl_regularized_rl.sweep}
          selectedBeta={selectedBeta}
          onSelectBeta={handleSelectBeta}
          rateMode={rateMode}
          onRateModeChange={setRateMode}
          reducedMotion={reducedMotion}
        />

        <JudgeMatrixChapter
          devRows={SPRINT1_DATA.judge_ablation_dev}
          lockedTest={SPRINT1_DATA.locked_judge_test}
          selectedDevModel={selectedDevModel}
          onSelectDevModel={setSelectedDevModel}
          selectedCell={selectedCell}
          onSelectCell={setSelectedCell}
        />

        <RoganGladenChapter
          roganGladen={SPRINT1_DATA.baseline_rogan_gladen}
          lockedTest={SPRINT1_DATA.locked_judge_test}
          lensPinned={lensPinned}
          onToggleLensPinned={() => setLensPinned((v) => !v)}
        />

        <ReadTheRunChapter
          dataset={SPRINT1_DATA}
          selectedBeta={selectedBeta}
          onSelectBeta={handleSelectBeta}
          selectedStep={selectedStep}
          onSelectStep={setSelectedStep}
          traceField={traceField}
          onTraceFieldChange={setTraceField}
          splitFilter={splitFilter}
          onSplitFilterChange={setSplitFilter}
          modeFilter={modeFilter}
          onModeFilterChange={setModeFilter}
          onResetAll={handleResetAll}
          onExitToDesktop={onExitToDesktop}
        />
      </main>
    </div>
  );
}
