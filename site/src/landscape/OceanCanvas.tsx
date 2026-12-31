import { useEffect, useRef, useState } from 'react';
import type { SolarState } from './solar';
import type { OceanRenderer } from './OceanRenderer';

interface OceanCanvasProps {
  solar: SolarState;
  paused: boolean;
  reducedMotion: boolean;
  zooming?: boolean;
}

function hasWebGLSupport(): boolean {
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

export function OceanCanvas({
  solar,
  paused,
  reducedMotion,
  zooming = false,
}: OceanCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<OceanRenderer | null>(null);
  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);
  const [webglActive, setWebglActive] = useState(false);

  pausedRef.current = paused;
  reducedMotionRef.current = reducedMotion;

  // Initialize GLSL OceanRenderer once
  useEffect(() => {
    if (!hasWebGLSupport()) {
      setWebglActive(false);
      return;
    }

    let disposed = false;
    let instance: OceanRenderer | null = null;

    const handleResize = () => instance?.resize();
    const handleVisibility = () => {
      if (!instance) return;
      const shouldPause =
        document.hidden || pausedRef.current || reducedMotionRef.current;
      instance.setReducedMotion(reducedMotionRef.current);
      instance.setPaused(shouldPause);
      if (shouldPause) {
        instance.renderOnce();
      }
    };

    import('./OceanRenderer')
      .then(({ OceanRenderer }) => {
        if (disposed || !canvasRef.current) return;
        instance = new OceanRenderer(canvasRef.current, solar);
        rendererRef.current = instance;
        instance.setReducedMotion(reducedMotionRef.current);
        if (pausedRef.current || reducedMotionRef.current || document.hidden) {
          instance.setPaused(true);
          instance.renderOnce();
        }
        setWebglActive(true);
      })
      .catch(() => {
        setWebglActive(false);
      });

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      instance?.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push solar uniform updates smoothly
  useEffect(() => {
    rendererRef.current?.updateSolar(solar);
  }, [solar]);

  // Pause/resume RAF loop cleanly when entering World 1, hiding tab, or toggling reduced motion
  useEffect(() => {
    const instance = rendererRef.current;
    if (!instance) return;
    instance.setReducedMotion(reducedMotion);
    const shouldPause = paused || reducedMotion || document.hidden;
    instance.setPaused(shouldPause);
    if (shouldPause) {
      instance.renderOnce();
    }
  }, [paused, reducedMotion]);

  return (
    <div
      className={`ocean-backdrop${zooming ? ' ocean-backdrop--zooming' : ''}`}
      style={{ background: solar.fallbackGradient }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className={`ocean-canvas${webglActive ? ' ocean-canvas--ready' : ''}`}
      />
    </div>
  );
}
