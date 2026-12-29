import { useCallback, useEffect, useRef } from 'react';
import '../styles/s3.css';
import { SwarmHero, type SwarmHeroHandle } from './s3/SwarmHero';
import { SwarmNarrative } from './s3/SwarmNarrative';
import { AggregationSandbox } from './s3/AggregationSandbox';
import { ExplorationSandbox } from './s3/ExplorationSandbox';
import { ResearchResults } from './s3/ResearchResults';
import { TrainingMethod } from './s3/TrainingMethod';
import { PaperFooter } from './s3/PaperFooter';

interface S3SwarmsWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function S3SwarmsWorld({
  reducedMotion,
  onExitToDesktop,
}: S3SwarmsWorldProps) {
  const heroRef = useRef<SwarmHeroHandle | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleExploreResearch = useCallback(() => {
    const section = document.getElementById('s3-experiment-a');
    const heading = document.getElementById('s3-exp-a-heading');
    if (section) {
      section.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }, [reducedMotion]);

  const handleBackToFlock = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
    heroRef.current?.focusCanvas();
  }, [reducedMotion]);

  return (
    <div className="s3-world">
      <a href="#s3-evidence" className="skip-link">
        Skip to reported paper results
      </a>

      <SwarmHero
        ref={heroRef}
        reducedMotion={reducedMotion}
        onExitToDesktop={onExitToDesktop}
        onExploreResearch={handleExploreResearch}
      />

      <main className="s3-research-main">
        {/* Short unpinned mechanism bridge */}
        <SwarmNarrative />

        {/* Experiment A: Information Aggregation */}
        <AggregationSandbox />

        {/* Experiment B: Decentralized Exploration */}
        <ExplorationSandbox />

        {/* Editorial Evidence Section (5 native SVG figures) */}
        <ResearchResults reducedMotion={reducedMotion} />

        {/* Training Method & Equations */}
        <TrainingMethod />

        {/* Citation Footer */}
        <PaperFooter
          onExitToDesktop={onExitToDesktop}
          onBackToSwarm={handleBackToFlock}
        />
      </main>
    </div>
  );
}
