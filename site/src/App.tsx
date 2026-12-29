import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type {
  AgreementStampScene,
  StampChapterMode,
} from './scene/AgreementStampScene';
import { BASELINE_RECORDS } from './data/metrics';
import type { Classification } from './data/types';
import { TopBar } from './sections/TopBar';
import { OpeningChapter, type InkMark } from './sections/OpeningChapter';
import { ReflexChapter } from './sections/ReflexChapter';
import { BaselineChapter } from './sections/BaselineChapter';
import {
  ArchiveExplorer,
  type ArchiveCategory,
} from './explorer/ArchiveExplorer';
import { RoadmapChapter } from './sections/RoadmapChapter';
import { FinaleChapter } from './sections/FinaleChapter';

gsap.registerPlugin(ScrollTrigger);

function supportsWebGL(): boolean {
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

function getInitialRecordId(): string {
  if (typeof window === 'undefined') return '01-canberra';
  const match = window.location.hash.match(/^#record=([a-z0-9-]+)$/i);
  if (match && BASELINE_RECORDS.some((r) => r.id === match[1])) {
    return match[1];
  }
  return '01-canberra';
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<AgreementStampScene | null>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglReady, setWebglReady] = useState(false);
  const [activeChapter, setActiveChapter] =
    useState<StampChapterMode>('opening');
  const [inkMarks, setInkMarks] = useState<InkMark[]>([]);
  const markIdRef = useRef(1);

  const [selectedRecordId, setSelectedRecordId] =
    useState<string>(getInitialRecordId);
  const [category, setCategory] = useState<ArchiveCategory>('All');
  const [onlyOpensAgreeing, setOnlyOpensAgreeing] = useState(false);

  // Respect prefers-reduced-motion dynamically
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Jump to deep-linked record on initial load if #record= is present
  useEffect(() => {
    if (window.location.hash.startsWith('#record=')) {
      const el = document.getElementById('records');
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 60);
      }
    }
  }, []);

  // Initialize persistent Three.js mechanical YES stamp
  useEffect(() => {
    if (reducedMotion || !supportsWebGL()) {
      setWebglReady(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let instance: AgreementStampScene | null = null;

    const handleResize = () => instance?.resize();
    const handleVisibility = () => instance?.setVisible(!document.hidden);
    const handlePointerMove = (e: PointerEvent) => {
      if (!instance) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      instance.setPointer(nx, ny);
    };

    void import('./scene/AgreementStampScene')
      .then(({ AgreementStampScene: StampCtor }) => {
        if (disposed || !canvas) return;
        instance = new StampCtor({ canvas });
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

  // GSAP ScrollTrigger choreography across all chapters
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

    const finaleEl = document.querySelector('.finale-section');
    if (finaleEl) {
      triggers.push(
        ScrollTrigger.create({
          trigger: finaleEl,
          start: 'top 65%',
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

    return () => {
      for (const t of triggers) t.kill();
    };
  }, []);

  // Playful press-to-compress & release-to-stamp interaction on the Opening stage
  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activeChapter !== 'opening' || !sceneRef.current) return;
      if ((e.target as HTMLElement).closest('button, a')) return;
      sceneRef.current.beginPress();
    },
    [activeChapter]
  );

  const handleStagePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activeChapter !== 'opening' || !sceneRef.current) return;
      const pressure = sceneRef.current.endPress();
      const xPct = Math.min(
        Math.max((e.clientX / window.innerWidth) * 100, 12),
        88
      );
      const yPct = Math.min(
        Math.max((e.clientY / window.innerHeight) * 100, 18),
        78
      );
      const id = markIdRef.current++;
      const rotDeg = ((id * 17) % 24) - 12;

      setInkMarks((prev) => {
        const next: InkMark[] = [
          ...prev.slice(-4),
          { id, xPct, yPct, rotDeg, opacity: 0.45 + pressure * 0.45 },
        ];
        // Older impressions fade gracefully (max 5 marks)
        return next.map((m, idx) => ({
          ...m,
          opacity: Number(
            (0.28 + ((idx + 1) / next.length) * 0.62).toFixed(2)
          ),
        }));
      });
    },
    [activeChapter]
  );

  const scrollToElement = useCallback(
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
    setCategory('All');
    setOnlyOpensAgreeing(false);
    setSelectedRecordId('01-canberra');
    scrollToElement('records');
  }, [scrollToElement]);

  const handleSelectRecordFromBaseline = useCallback(
    (id: string) => {
      setCategory('All');
      setOnlyOpensAgreeing(false);
      setSelectedRecordId(id);
      scrollToElement('records');
    },
    [scrollToElement]
  );

  const handleFilterFromBaseline = useCallback(
    (cat: Classification) => {
      setCategory(cat);
      setOnlyOpensAgreeing(false);
      const first = BASELINE_RECORDS.find((r) => r.classification === cat);
      if (first) setSelectedRecordId(first.id);
      scrollToElement('records');
    },
    [scrollToElement]
  );

  return (
    <>
      <a href="#records" className="skip-link">
        Skip to all 15 records
      </a>

      <div className="print-grain" aria-hidden="true" />

      <TopBar activeChapter={activeChapter} />

      {/* Persistent Three.js mechanical rubber stamp stage */}
      {!reducedMotion && (
        <div
          className={
            activeChapter === 'opening' && webglReady
              ? 'stamp-stage stamp-stage--interactive'
              : 'stamp-stage'
          }
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleStagePointerUp}
          aria-hidden="true"
        >
          <canvas ref={canvasRef} className="stamp-canvas" />
        </div>
      )}

      <main>
        <OpeningChapter
          reducedMotion={reducedMotion}
          webglReady={webglReady}
          inkMarks={inkMarks}
          onRunExperiment={() => scrollToElement('experiment')}
        />

        <ReflexChapter onInspectCanberra={handleInspectCanberra} />

        <BaselineChapter
          onSelectRecord={handleSelectRecordFromBaseline}
          onFilterCategory={handleFilterFromBaseline}
        />

        <ArchiveExplorer
          selectedId={selectedRecordId}
          onSelectId={setSelectedRecordId}
          category={category}
          onCategoryChange={setCategory}
          onlyOpensAgreeing={onlyOpensAgreeing}
          onOnlyOpensAgreeingChange={setOnlyOpensAgreeing}
        />

        <RoadmapChapter />
      </main>

      <FinaleChapter />
    </>
  );
}
