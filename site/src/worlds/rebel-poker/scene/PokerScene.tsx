import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../game/types';
import { createPokerScene, type PokerSceneInstance } from './createScene';

interface PokerSceneProps {
  readonly state: GameState;
  readonly rangeEntropy: number;
  readonly isAiThinking: boolean;
  readonly drawerOpen: boolean;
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
  reducedMotion,
}: PokerSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<PokerSceneInstance | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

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

    const onResize = () => instance?.resize(drawerOpen);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Sync game state + belief arc + thinking animation
  useEffect(() => {
    sceneRef.current?.syncGame(state, rangeEntropy, isAiThinking, drawerOpen);
  }, [state, rangeEntropy, isAiThinking, drawerOpen]);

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
