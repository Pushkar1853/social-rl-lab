import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../styles/s3.css';
import type { SwarmSceneController } from '../scene/s3/SwarmScene';
import {
  getBeatIndexForProgress,
  NARRATIVE_BEATS,
} from './s3/data/narrative';
import type {
  AgentSnapshot,
  SwarmTriggerEvent,
} from './s3/simulation/swarmPhysics';
import { SwarmHero } from './s3/SwarmHero';
import { SwarmNarrative } from './s3/SwarmNarrative';
import { AgentInspector } from './s3/AgentInspector';
import { AggregationSandbox } from './s3/AggregationSandbox';
import { ExplorationSandbox } from './s3/ExplorationSandbox';
import { ResearchResults } from './s3/ResearchResults';
import { TrainingMethod } from './s3/TrainingMethod';
import { PaperFooter } from './s3/PaperFooter';

gsap.registerPlugin(ScrollTrigger);

interface S3SwarmsWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

function detectWebGL2(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

export function S3SwarmsWorld({
  reducedMotion,
  onExitToDesktop,
}: S3SwarmsWorldProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const narrativeRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<SwarmSceneController | null>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [agentCount, setAgentCount] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 120 : 288
  );
  const [activeBeat, setActiveBeat] = useState(0);
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [agentSnapshot, setAgentSnapshot] = useState<AgentSnapshot | null>(
    null
  );

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Escape closes inspector first, otherwise returns to Desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedAgentId !== null) {
        setSelectedAgentId(null);
        setAgentSnapshot(null);
        sceneRef.current?.selectAgent(null);
      } else {
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedAgentId, onExitToDesktop]);

  // Dynamic import & lifecycle of Three.js Battle Room (StrictMode safe, idempotent dispose)
  useEffect(() => {
    if (!detectWebGL2()) {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let instance: SwarmSceneController | null = null;
    let observer: IntersectionObserver | null = null;
    let stageVisible = true;

    const updateVisibility = () => {
      instance?.setVisible(stageVisible && !document.hidden);
    };

    const handleResize = () => instance?.resize();
    const handleVisibility = () => updateVisibility();

    import('../scene/s3/SwarmScene')
      .then(({ SwarmScene }) => {
        if (disposed || !canvasRef.current) return;
        instance = new SwarmScene({
          canvas: canvasRef.current,
          reducedMotion,
          onSelect: (id) => {
            setSelectedAgentId(id);
            if (id === null) {
              setAgentSnapshot(null);
            } else if (instance) {
              setAgentSnapshot(instance.getAgentSnapshot(id));
            }
          },
        });
        sceneRef.current = instance;
        setAgentCount(instance.agentCount);
        setWebglReady(true);
        updateVisibility();
      })
      .catch(() => {
        if (!disposed) setWebglReady(false);
      });

    if (narrativeRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          stageVisible = entries[0]?.isIntersecting ?? true;
          updateVisibility();
        },
        { rootMargin: '120px 0px' }
      );
      observer.observe(narrativeRef.current);
    }

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      instance?.dispose();
      instance = null;
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  // World-owned GSAP ScrollTriggers (5-beat narrative + figure reveals)
  useEffect(() => {
    const triggers: ScrollTrigger[] = [];
    const animations: gsap.core.Tween[] = [];

    if (narrativeRef.current) {
      triggers.push(
        ScrollTrigger.create({
          trigger: narrativeRef.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            sceneRef.current?.setProgress(self.progress);
            const nextBeat = getBeatIndexForProgress(self.progress);
            setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
          },
        })
      );
    }

    if (!reducedMotion && rootRef.current) {
      const figures = rootRef.current.querySelectorAll<HTMLElement>(
        '[data-s3-reveal]'
      );
      figures.forEach((fig) => {
        const tween = gsap.fromTo(
          fig,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: fig,
              start: 'top 84%',
              once: true,
            },
          }
        );
        animations.push(tween);
        if (tween.scrollTrigger) {
          triggers.push(tween.scrollTrigger);
        }
      });
    }

    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 180);

    return () => {
      window.clearTimeout(refreshTimer);
      for (const a of animations) a.kill();
      for (const t of triggers) t.kill();
    };
  }, [reducedMotion]);

  // Live inspector snapshot polling at ~6 Hz without rerendering the whole world
  useEffect(() => {
    if (selectedAgentId === null) {
      setAgentSnapshot(null);
      return;
    }

    const readSnapshot = () => {
      if (sceneRef.current) {
        setAgentSnapshot(sceneRef.current.getAgentSnapshot(selectedAgentId));
      } else {
        // Fallback snapshot when WebGL2 is unavailable
        const cohortSize = NARRATIVE_BEATS[activeBeat]?.cohortSize ?? 4;
        setAgentSnapshot({
          id: selectedAgentId,
          privateValue: ((selectedAgentId * 17 + 23) % 89) + 10,
          knowledgeCount: Math.min(cohortSize, 1 + (selectedAgentId % cohortSize)),
          cohortSize,
          inboxUnread: selectedAgentId % 3,
          lastTool:
            selectedAgentId % 2 === 0 ? 'message(to, text)' : 'read_messages()',
          speed: 2.6 + (selectedAgentId % 5) * 0.35,
          localNeighbors: 5 + (selectedAgentId % 4),
          isCohort: selectedAgentId < cohortSize,
        });
      }
    };

    readSnapshot();
    const id = window.setInterval(readSnapshot, 160);
    return () => window.clearInterval(id);
  }, [selectedAgentId, activeBeat]);

  const handleSelectAgent = useCallback((id: number | null) => {
    setSelectedAgentId(id);
    sceneRef.current?.selectAgent(id);
  }, []);

  const handleTrigger = useCallback((event: SwarmTriggerEvent) => {
    sceneRef.current?.trigger(event);
  }, []);

  const handleSelectBeat = useCallback((index: number) => {
    const beat = NARRATIVE_BEATS[index];
    if (!beat) return;
    setActiveBeat(index);
    const midpoint = (beat.startProgress + beat.endProgress) * 0.5;
    sceneRef.current?.setProgress(midpoint);
    document.getElementById(`s3-beat-${beat.code}`)?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [reducedMotion]);

  const scrollToId = useCallback(
    (id: string) => {
      document.getElementById(id)?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [reducedMotion]
  );

  return (
    <div ref={rootRef} className="s3-world">
      <a href="#s3-evidence" className="skip-link">
        Skip to actual paper results
      </a>

      {/* Persistent ← Desktop return bar */}
      <div className="world-return-bar s3-return-bar">
        <button
          type="button"
          className="world-return-btn s3-return-btn"
          onClick={onExitToDesktop}
        >
          <span aria-hidden="true">←</span>
          <span>Desktop</span>
        </button>
        <nav className="s3-return-nav" aria-label="World sections">
          <button type="button" onClick={() => scrollToId('s3-experiment-a')}>
            Aggregation
          </button>
          <button type="button" onClick={() => scrollToId('s3-experiment-b')}>
            Exploration
          </button>
          <button type="button" onClick={() => scrollToId('s3-evidence')}>
            Results
          </button>
          <button type="button" onClick={() => scrollToId('s3-method')}>
            Method
          </button>
        </nav>
        <span className="world-return-bar__tag s3-return-tag">
          s³ / WORLD 06
        </span>
      </div>

      <main>
        {/* 500svh immersive narrative container with sticky 100svh 3D Battle Room */}
        <section
          ref={narrativeRef}
          id="s3-swarm-stage"
          className="s3-narrative"
          aria-label="Interactive 3D swarm and five-beat narrative"
        >
          <div className="s3-stage-sticky">
            <canvas
              ref={canvasRef}
              className={`s3-stage-canvas${webglReady ? ' s3-stage-canvas--ready' : ''}`}
            />
            <SwarmHero
              agentCount={agentCount}
              webglReady={webglReady}
              selectedAgentId={selectedAgentId}
              onTrigger={handleTrigger}
              onSelectAgent={(id) => handleSelectAgent(id)}
              onExploreClick={() => scrollToId('s3-beat-01')}
            />
          </div>

          <SwarmNarrative
            activeBeat={activeBeat}
            reducedMotion={reducedMotion}
            onSelectBeat={handleSelectBeat}
          />
        </section>

        {/* Live Agent Inspector rail / mobile bottom sheet */}
        <AgentInspector
          snapshot={agentSnapshot}
          agentCount={agentCount}
          onClose={() => handleSelectAgent(null)}
          onPrev={() =>
            handleSelectAgent(
              selectedAgentId === null
                ? 0
                : (selectedAgentId - 1 + agentCount) % agentCount
            )
          }
          onNext={() =>
            handleSelectAgent(
              selectedAgentId === null ? 0 : (selectedAgentId + 1) % agentCount
            )
          }
        />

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
          onBackToSwarm={() =>
            window.scrollTo({
              top: 0,
              behavior: reducedMotion ? 'auto' : 'smooth',
            })
          }
        />
      </main>
    </div>
  );
}
