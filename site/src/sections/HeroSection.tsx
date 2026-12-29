import { useEffect, useRef, useState } from 'react';
import type { FoldScene } from '../scene/FoldScene';

function supportsWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function HeroSection() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglReady, setWebglReady] = useState(false);
  const [dissolveOpacity, setDissolveOpacity] = useState(1);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || !supportsWebGL()) {
      setWebglReady(false);
      return;
    }

    const canvas = canvasRef.current;
    const track = trackRef.current;
    if (!canvas || !track) return;

    let disposed = false;
    let sceneInstance: FoldScene | null = null;

    const computeScrollProgress = (): number => {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      return scrolled / scrollable;
    };

    const handleScroll = () => {
      const p = computeScrollProgress();
      sceneInstance?.setScrollProgress(p);
      const dissolveT = Math.min(Math.max((p - 0.65) / 0.35, 0), 1);
      setDissolveOpacity(1 - dissolveT * 0.92);
    };

    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const handlePointerMove = (e: PointerEvent) => {
      if (!isFinePointer || !sceneInstance) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      sceneInstance.setPointer(nx, ny);
    };

    const handleResize = () => {
      sceneInstance?.resize();
      handleScroll();
    };

    const handleVisibility = () => {
      sceneInstance?.setVisible(!document.hidden);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        sceneInstance?.setVisible(Boolean(entry?.isIntersecting) && !document.hidden);
      },
      { threshold: 0.01 }
    );
    observer.observe(track);

    void import('../scene/FoldScene')
      .then(({ FoldScene: FoldSceneCtor }) => {
        if (disposed || !canvas) return;
        sceneInstance = new FoldSceneCtor({
          canvas,
          initialScrollProgress: computeScrollProgress(),
        });
        setWebglReady(true);
        handleScroll();
      })
      .catch(() => {
        setWebglReady(false);
      });

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    if (isFinePointer) {
      window.addEventListener('pointermove', handlePointerMove, {
        passive: true,
      });
    }

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (isFinePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
      }
      sceneInstance?.dispose();
    };
  }, [reducedMotion]);

  return (
    <section
      id="top"
      ref={trackRef}
      className={reducedMotion ? 'hero-track hero-track--static' : 'hero-track'}
      aria-label="Social RL Lab opening"
    >
      <div className="hero-sticky">
        <img
          src="./fold-still.svg"
          alt="Cold slate-teal architectural street folding upward toward a foggy horizon"
          className="hero-still"
          style={{ opacity: reducedMotion ? 1 : dissolveOpacity }}
        />

        {!reducedMotion && (
          <canvas
            ref={canvasRef}
            className={webglReady ? 'hero-canvas hero-canvas--ready' : 'hero-canvas'}
            style={{ opacity: webglReady ? dissolveOpacity : 0 }}
            aria-hidden="true"
          />
        )}

        <div className="film-grain" aria-hidden="true" />
        <div className="hero-vignette" aria-hidden="true" />

        <div className="container hero-overlay">
          <div className="hero-title-wrap">
            <h1 className="hero-title">SOCIAL RL LAB</h1>
          </div>

          <div className="hero-footer">
            <p className="hero-caption">
              Four weeks of experiments in open-weight post-training, social
              influence and AI safety.
            </p>
            <div className="hero-meta-col">
              <span className="meta-label">
                SPRINT 0 BASELINE · QWEN2.5-1.5B-INSTRUCT
              </span>
              <span className="hero-scroll-cue" aria-hidden="true">
                {reducedMotion ? 'ARCHIVE BELOW ↓' : 'SCROLL TO UNFOLD ↓'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
