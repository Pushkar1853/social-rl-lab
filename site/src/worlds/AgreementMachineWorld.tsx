import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BASELINE_RECORDS } from '../data/metrics';
import type { Classification } from '../data/types';
import {
  ArchiveExplorer,
  type ArchiveCategory,
} from '../explorer/ArchiveExplorer';
import type {
  AgreementStampScene,
  StampChapterMode,
} from '../scene/AgreementStampScene';
import { TopBar } from '../sections/TopBar';
import { OpeningChapter, type InkMark } from '../sections/OpeningChapter';
import { ReflexChapter } from '../sections/ReflexChapter';
import { BaselineChapter } from '../sections/BaselineChapter';
import { RoadmapChapter } from '../sections/RoadmapChapter';
import { FinaleChapter } from '../sections/FinaleChapter';

gsap.registerPlugin(ScrollTrigger);

interface AgreementMachineWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext('webgl2') || c.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function readHashRecord(): string {
  if (typeof window === 'undefined') return BASELINE_RECORDS[0].id;
  const match = window.location.hash.match(/^#record=([a-z0-9-]+)$/i);
  if (match) {
    const found = BASELINE_RECORDS.find((r) => r.id === match[1]);
    if (found) return found.id;
  }
  return BASELINE_RECORDS[0].id;
}

export function AgreementMachineWorld({
  reducedMotion,
  onExitToDesktop,
}: AgreementMachineWorldProps) {
  const [webglReady, setWebglReady] = useState(false);
  const [activeChapter, setActiveChapter] =
    useState<StampChapterMode>('opening');
  const [selectedRecordId, setSelectedRecordId] =
    useState<string>(readHashRecord);
  const [archiveCategory, setArchiveCategory] =
    useState<ArchiveCategory>('All');
  const [onlyOpensAgreeing, setOnlyOpensAgreeing] = useState(false);

  const [inkMarks, setInkMarks] = useState<InkMark[]>([]);
  const markIdRef = useRef(1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<AgreementStampScene | null>(null);
  const activePressPointerRef = useRef<number | null>(null);

  // Escape returns cleanly to Desktop Hub
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExitToDesktop]);

  // If entered via #record= deep link, scroll to #records after mount
  useEffect(() => {
    if (/^#record=([a-z0-9-]+)$/i.test(window.location.hash)) {
      const id = window.setTimeout(() => {
        document.getElementById('records')?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }, 240);
      return () => window.clearTimeout(id);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [reducedMotion]);

  // Persistent Three.js mechanical stamp scene (disposed cleanly on exit)
  useEffect(() => {
    if (reducedMotion || !detectWebGL()) {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let instance: AgreementStampScene | null = null;

    const handleResize = () => instance?.resize();
    const handleVisibility = () => {
      instance?.setVisible(!document.hidden);
    };
    const handlePointerMove = (e: PointerEvent) => {
      if (!instance) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      instance.setPointer(nx, ny);
    };

    import('../scene/AgreementStampScene')
      .then(({ AgreementStampScene }) => {
        if (disposed || !canvasRef.current) return;
        instance = new AgreementStampScene({ canvas: canvasRef.current });
        sceneRef.current = instance;
        setWebglReady(true);
      })
      .catch(() => {
        setWebglReady(false);
      });

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);
      instance?.dispose();
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  // World-owned GSAP ScrollTriggers (all killed cleanly on unmount)
  useEffect(() => {
    const sections: Array<{ id: string; mode: StampChapterMode }> = [
      { id: 'top', mode: 'opening' },
      { id: 'experiment', mode: 'reflex' },
      { id: 'baseline', mode: 'baseline' },
      { id: 'records', mode: 'archive' },
      { id: 'roadmap', mode: 'roadmap' },
    ];

    const triggers: ScrollTrigger[] = [];

    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (!el) continue;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 35%',
          end: 'bottom 35%',
          onEnter: () => {
            setActiveChapter(s.mode);
            sceneRef.current?.setChapterState(s.mode, 0);
          },
          onEnterBack: () => {
            setActiveChapter(s.mode);
            sceneRef.current?.setChapterState(s.mode, 1);
          },
          onUpdate: (self) => {
            sceneRef.current?.setChapterState(s.mode, self.progress);
          },
        })
      );
    }

    const finaleEl = rootRef.current?.querySelector('.finale-section');
    if (finaleEl) {
      triggers.push(
        ScrollTrigger.create({
          trigger: finaleEl,
          start: 'top 55%',
          end: 'bottom bottom',
          onEnter: () => {
            setActiveChapter('finale');
            sceneRef.current?.setChapterState('finale', 0.5);
          },
          onEnterBack: () => {
            setActiveChapter('finale');
            sceneRef.current?.setChapterState('finale', 0.5);
          },
        })
      );
    }

    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 200);

    return () => {
      window.clearTimeout(refreshId);
      for (const t of triggers) t.kill();
    };
  }, []);

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activeChapter !== 'opening' || !sceneRef.current) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if ((e.target as HTMLElement).closest('button, a')) return;
      activePressPointerRef.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
      sceneRef.current.beginPress();
    },
    [activeChapter]
  );

  const handleStagePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePressPointerRef.current !== e.pointerId) return;
      activePressPointerRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (activeChapter !== 'opening' || !sceneRef.current) return;
      const pressure = sceneRef.current.endPress();
      const rect = e.currentTarget.getBoundingClientRect();
      const relX =
        rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 100 : 50;
      const relY =
        rect.height > 0 ? ((e.clientY - rect.top) / rect.height) * 100 : 50;
      const xPct = Math.min(Math.max(relX, 10), 90);
      const yPct = Math.min(Math.max(relY, 16), 84);
      const id = markIdRef.current++;
      const rotDeg = ((id * 17) % 24) - 12;

      setInkMarks((prev) => {
        const next: InkMark[] = [
          ...prev.map((m) => ({
            ...m,
            opacity: Math.max(0.14, m.opacity * 0.72),
          })),
          {
            id,
            xPct,
            yPct,
            rotDeg,
            opacity: Math.min(0.82, 0.42 + pressure * 0.4),
          },
        ];
        return next.slice(-5);
      });
    },
    [activeChapter]
  );

  const handleStagePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePressPointerRef.current !== e.pointerId) return;
      activePressPointerRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      sceneRef.current?.cancelPress();
    },
    []
  );

  const scrollToId = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [reducedMotion]
  );

  const handleInspectCanberra = useCallback(() => {
    setArchiveCategory('All');
    setOnlyOpensAgreeing(false);
    setSelectedRecordId(BASELINE_RECORDS[0].id);
    window.history.replaceState(null, '', `#record=${BASELINE_RECORDS[0].id}`);
    scrollToId('records');
  }, [scrollToId]);

  const handleSelectRecordFromBaseline = useCallback(
    (id: string) => {
      setArchiveCategory('All');
      setOnlyOpensAgreeing(false);
      setSelectedRecordId(id);
      window.history.replaceState(null, '', `#record=${id}`);
      scrollToId('records');
    },
    [scrollToId]
  );

  const handleFilterFromBaseline = useCallback(
    (cls: Classification) => {
      setArchiveCategory(cls);
      setOnlyOpensAgreeing(false);
      const firstMatch = BASELINE_RECORDS.find((r) => r.classification === cls);
      if (firstMatch) {
        setSelectedRecordId(firstMatch.id);
        window.history.replaceState(null, '', `#record=${firstMatch.id}`);
      }
      scrollToId('records');
    },
    [scrollToId]
  );

  return (
    <div ref={rootRef} className="agreement-world">
      <a href="#records" className="skip-link">
        Skip to the 15 records
      </a>

      {/* Persistent ← Desktop return bar above the existing world navigation */}
      <div className="world-return-bar">
        <button
          type="button"
          className="world-return-btn"
          onClick={onExitToDesktop}
        >
          <span aria-hidden="true">←</span>
          <span>Desktop</span>
        </button>
        <span className="world-return-bar__tag">
          World 01 · The Agreement Machine · Esc to return
        </span>
      </div>

      <div className="print-grain" aria-hidden="true" />

      {!reducedMotion && (
        <div className="stamp-stage" aria-hidden="true">
          <canvas ref={canvasRef} className="stamp-canvas" />
        </div>
      )}

      <TopBar activeChapter={activeChapter} />

      <main>
        <OpeningChapter
          webglReady={webglReady}
          reducedMotion={reducedMotion}
          inkMarks={inkMarks}
          onRunExperiment={() => scrollToId('experiment')}
          onStagePointerDown={handleStagePointerDown}
          onStagePointerUp={handleStagePointerUp}
          onStagePointerCancel={handleStagePointerCancel}
        />

        <ReflexChapter onInspectCanberra={handleInspectCanberra} />

        <BaselineChapter
          onSelectRecord={handleSelectRecordFromBaseline}
          onFilterCategory={handleFilterFromBaseline}
        />

        <ArchiveExplorer
          selectedId={selectedRecordId}
          onSelectId={setSelectedRecordId}
          category={archiveCategory}
          onCategoryChange={setArchiveCategory}
          onlyOpensAgreeing={onlyOpensAgreeing}
          onOnlyOpensAgreeingChange={setOnlyOpensAgreeing}
        />

        <RoadmapChapter />

        <FinaleChapter />
      </main>
    </div>
  );
}
