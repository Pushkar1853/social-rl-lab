import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../game/types';
import { createPokerScene, type PokerSceneInstance } from './createScene';
import type { TableMode } from './table';

interface PokerSceneProps {
  readonly state: GameState;
  readonly rangeEntropy: number;
  readonly isAiThinking: boolean;
  readonly drawerOpen: boolean;
  readonly tableMode: TableMode;
  readonly peekingCards: boolean;
  readonly reducedMotion: boolean;
}

function hasWebGL(): boolean {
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

export function PokerScene({
  state,
  rangeEntropy,
  isAiThinking,
  drawerOpen,
  tableMode,
  peekingCards,
  reducedMotion,
}: PokerSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<PokerSceneInstance | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Keep latest drawerOpen in a ref so resize listener never reads stale state
  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;

  // Mount Three.js scene & handle resize + offscreen IntersectionObserver pause
  useEffect(() => {
    if (!canvasRef.current || !hasWebGL()) {
      setWebglFailed(true);
      return;
    }

    let instance: PokerSceneInstance | null = null;
    try {
      instance = createPokerScene(canvasRef.current, reducedMotion);
      sceneRef.current = instance;
      setWebglFailed(false);
    } catch {
      setWebglFailed(true);
      return;
    }

    const onResize = () => instance?.resize(drawerOpenRef.current);
    const onVisibility = () => instance?.setPaused(document.hidden);

    const observer =
      typeof IntersectionObserver !== 'undefined' && containerRef.current
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry) {
                instance?.setPaused(!entry.isIntersecting || document.hidden);
              }
            },
            { threshold: 0.05 }
          )
        : null;

    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      instance?.dispose();
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  // Sync game state + belief arc + thinking animation
  useEffect(() => {
    sceneRef.current?.syncGame(state, rangeEntropy, isAiThinking, drawerOpen);
  }, [state, rangeEntropy, isAiThinking, drawerOpen, reducedMotion]);

  // Sync Saloon / Camp Table visual mode without resetting gameplay
  useEffect(() => {
    sceneRef.current?.setTableMode(tableMode);
  }, [tableMode, reducedMotion]);

  // Sync keyboard-accessible card peek toggle
  useEffect(() => {
    sceneRef.current?.setPeeking(peekingCards);
  }, [peekingCards, reducedMotion]);

  // Adjust camera framing when strategy drawer opens/closes
  useEffect(() => {
    sceneRef.current?.resize(drawerOpen);
  }, [drawerOpen]);

  return (
    <div ref={containerRef} className="rp-scene-stage" aria-hidden="true">
      {!webglFailed ? (
        <canvas ref={canvasRef} className="rp-scene-canvas" />
      ) : (
        <div className="rp-scene-fallback">
          <div className="rp-scene-fallback__table" />
        </div>
      )}
    </div>
  );
}
