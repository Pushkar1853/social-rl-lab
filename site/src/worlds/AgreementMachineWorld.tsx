import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BASELINE_RECORDS } from '../data/metrics';
import type { Classification } from '../data/types';
import {
  ArchiveExplorer,
  type ArchiveCategory,
} from '../explorer/ArchiveExplorer';
import { TopBar, type AgreementChapter } from '../sections/TopBar';
import { OpeningChapter } from '../sections/OpeningChapter';
import { ReflexChapter } from '../sections/ReflexChapter';
import { BaselineChapter } from '../sections/BaselineChapter';
import { RoadmapChapter } from '../sections/RoadmapChapter';
import { FinaleChapter } from '../sections/FinaleChapter';

gsap.registerPlugin(ScrollTrigger);

interface AgreementMachineWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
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
  const [activeChapter, setActiveChapter] =
    useState<AgreementChapter>('opening');
  const [selectedRecordId, setSelectedRecordId] =
    useState<string>(readHashRecord);
  const [archiveCategory, setArchiveCategory] =
    useState<ArchiveCategory>('All');
  const [onlyOpensAgreeing, setOnlyOpensAgreeing] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);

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

  // World-owned GSAP ScrollTriggers (all killed cleanly on unmount)
  useEffect(() => {
    const sections: Array<{ id: string; mode: AgreementChapter }> = [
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
          },
          onEnterBack: () => {
            setActiveChapter(s.mode);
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
          },
          onEnterBack: () => {
            setActiveChapter('finale');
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

      <TopBar activeChapter={activeChapter} />

      <main>
        <OpeningChapter
          reducedMotion={reducedMotion}
          onRunExperiment={() => scrollToId('experiment')}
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
