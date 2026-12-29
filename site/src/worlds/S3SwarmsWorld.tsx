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
  FormationMode,
  MarqueeRect,
  PointerMode,
  SwarmTriggerEvent,
} from './s3/simulation/swarmTypes';
import { SwarmHero } from './s3/SwarmHero';
import { SelectionMarquee } from './s3/SelectionMarquee';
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
  const marqueeRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SwarmSceneController | null>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [agentCount, setAgentCount] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 120 : 288
  );
  const [activeBeat, setActiveBeat] = useState(0);
  const [stageVisible, setStageVisible] = useState(true);
  const [heroCollapsed, setHeroCollapsed] = useState(false);

  // React-owned simulation controls & multi-selection
  const [selectedIds, setSelectedIds] = useState<readonly number[]>([]);
  const [primaryAgentId, setPrimaryAgentId] = useState<number | null>(null);
  const [pointerMode, setPointerMode] = useState<PointerMode>('inspect');
  const [formation, setFormation] = useState<FormationMode>('free');
  const [communicationEnabled, setCommunicationEnabled] = useState(true);

  // Sync refs so async scene initialization or context restoration reapplies state cleanly
  const progressRef = useRef(0);
  const pointerModeRef = useRef<PointerMode>(pointerMode);
  const formationRef = useRef<FormationMode>(formation);
  const communicationRef = useRef(communicationEnabled);
  const selectionRef = useRef<readonly number[]>(selectedIds);
  const primaryRef = useRef<number | null>(primaryAgentId);

  pointerModeRef.current = pointerMode;
  formationRef.current = formation;
  communicationRef.current = communicationEnabled;
  selectionRef.current = selectedIds;
  primaryRef.current = primaryAgentId;

  const cohortSize = NARRATIVE_BEATS[activeBeat]?.cohortSize ?? 4;

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Ref-driven marquee update (never rerenders the world during pointer drag)
  const updateMarqueeDom = useCallback((rect: MarqueeRect | null) => {
    const el = marqueeRef.current;
    if (!el) return;
    if (!rect || (rect.width < 2 && rect.height < 2)) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    el.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
    el.style.width = `${rect.width}px`;
    el.style.height = `${rect.height}px`;
    const label = el.querySelector<HTMLElement>('[data-marquee-count]');
    if (label) {
      label.textContent = `${rect.previewCount}`;
    }
  }, []);

  // Escape priority: cancel active marquee -> clear selection -> return to desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (sceneRef.current?.cancelInteraction()) {
        return;
      }
      if (selectedIds.length > 0) {
        setSelectedIds([]);
        setPrimaryAgentId(null);
        sceneRef.current?.selectAgents([], null);
      } else {
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds.length, onExitToDesktop]);

  // Dynamic import & lifecycle of Three.js Battle Room (StrictMode safe, idempotent dispose)
  useEffect(() => {
    if (!detectWebGL2()) {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let instance: SwarmSceneController | null = null;
    let observer: IntersectionObserver | null = null;
    let isStageIntersecting = true;

    const updateVisibility = () => {
      instance?.setVisible(isStageIntersecting && !document.hidden);
    };

    const handleResize = () => instance?.resize();
    const handleVisibility = () => updateVisibility();

    import('../scene/s3/SwarmScene')
      .then(({ SwarmScene }) => {
        if (disposed || !canvasRef.current) return;
        instance = new SwarmScene({
          canvas: canvasRef.current,
          reducedMotion,
          onSelectionChange: (ids, primaryId) => {
            setSelectedIds(ids);
            setPrimaryAgentId(primaryId);
          },
          onMarqueeChange: updateMarqueeDom,
          onFormationReset: () => setFormation('free'),
          onContextStateChange: (available) => {
            if (!disposed) setWebglReady(available);
          },
        });
        sceneRef.current = instance;
        setAgentCount(instance.agentCount);

        // Reapply React-owned state after async initialization
        instance.setProgress(progressRef.current);
        instance.setPointerMode(pointerModeRef.current);
        instance.setFormation(formationRef.current);
        instance.setCommunicationEnabled(communicationRef.current);
        instance.selectAgents(selectionRef.current, primaryRef.current);

        setWebglReady(true);
        updateVisibility();
      })
      .catch(() => {
        if (!disposed) setWebglReady(false);
      });

    if (narrativeRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isStageIntersecting = entries[0]?.isIntersecting ?? true;
          setStageVisible(isStageIntersecting);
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
  }, [reducedMotion, updateMarqueeDom]);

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
            progressRef.current = self.progress;
            sceneRef.current?.setProgress(self.progress);
            const nextBeat = getBeatIndexForProgress(self.progress);
            setActiveBeat((prev) => (prev === nextBeat ? prev : nextBeat));
            const collapsed = self.progress > 0.08;
            setHeroCollapsed((prev) => (prev === collapsed ? prev : collapsed));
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

  const handleSelectAgent = useCallback((id: number | null) => {
    const nextIds = id === null ? [] : [id];
    setSelectedIds(nextIds);
    setPrimaryAgentId(id);
    sceneRef.current?.selectAgents(nextIds, id);
  }, []);

  const handleSelectCohort = useCallback(() => {
    sceneRef.current?.selectActiveCohort();
  }, []);

  const handlePointerModeChange = useCallback((mode: PointerMode) => {
    setPointerMode(mode);
    sceneRef.current?.setPointerMode(mode);
  }, []);

  const handleFormationChange = useCallback((mode: FormationMode) => {
    setFormation(mode);
    sceneRef.current?.setFormation(mode);
  }, []);

  const handleCommunicationChange = useCallback((enabled: boolean) => {
    setCommunicationEnabled(enabled);
    sceneRef.current?.setCommunicationEnabled(enabled);
  }, []);

  const handleTrigger = useCallback((event: SwarmTriggerEvent) => {
    sceneRef.current?.trigger(event);
  }, []);

  const handleSelectBeat = useCallback(
    (index: number) => {
      const beat = NARRATIVE_BEATS[index];
      if (!beat) return;
      setActiveBeat(index);
      const midpoint = (beat.startProgress + beat.endProgress) * 0.5;
      progressRef.current = midpoint;
      sceneRef.current?.setProgress(midpoint);
      document.getElementById(`s3-beat-${beat.code}`)?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    },
    [reducedMotion]
  );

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
              data-mode={pointerMode}
              className={`s3-stage-canvas${webglReady ? ' s3-stage-canvas--ready' : ''}`}
            />
            <SelectionMarquee ref={marqueeRef} />
            <SwarmHero
              agentCount={agentCount}
              cohortSize={cohortSize}
              selectedCount={selectedIds.length}
              webglReady={webglReady}
              heroCollapsed={heroCollapsed}
              selectedAgentId={primaryAgentId}
              formation={formation}
              pointerMode={pointerMode}
              communicationEnabled={communicationEnabled}
              onFormationChange={handleFormationChange}
              onPointerModeChange={handlePointerModeChange}
              onCommunicationChange={handleCommunicationChange}
              onTrigger={handleTrigger}
              onSelectAgent={(id) => handleSelectAgent(id)}
              onSelectCohort={handleSelectCohort}
              onExploreClick={() => scrollToId('s3-beat-01')}
            />
          </div>

          <SwarmNarrative
            activeBeat={activeBeat}
            reducedMotion={reducedMotion}
            onSelectBeat={handleSelectBeat}
          />
        </section>

        {/* Live Agent / Multi-Selection Telemetry Inspector (docked inside stage visibility) */}
        <AgentInspector
          sceneRef={sceneRef}
          selectedIds={selectedIds}
          primaryAgentId={primaryAgentId}
          agentCount={agentCount}
          cohortSize={cohortSize}
          webglReady={webglReady}
          stageVisible={stageVisible}
          onClose={() => handleSelectAgent(null)}
          onInspectPrimary={(id) => handleSelectAgent(id)}
          onPrev={() =>
            handleSelectAgent(
              primaryAgentId === null
                ? 0
                : (primaryAgentId - 1 + agentCount) % agentCount
            )
          }
          onNext={() =>
            handleSelectAgent(
              primaryAgentId === null ? 0 : (primaryAgentId + 1) % agentCount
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
