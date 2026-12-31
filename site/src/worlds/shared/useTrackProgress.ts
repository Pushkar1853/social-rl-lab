import { useEffect, useRef, useState } from 'react';

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

/**
 * Tracks normalized scroll progress [0..1] through a tall sticky track:
 * progress = (-trackRect.top) / max(1, trackHeight - stageHeight).
 * Uses passive scroll/resize listeners and a single coalesced RAF per frame.
 * When reducedMotion is true, pinning is disabled and progress stays at 0.
 */
export function useTrackProgress(
  trackRef: React.RefObject<HTMLElement | null>,
  reducedMotion: boolean
): number {
  const [progress, setProgress] = useState<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);

  useEffect(() => {
    if (reducedMotion) {
      lastRef.current = 0;
      setProgress(0);
      return;
    }

    const measure = () => {
      rafRef.current = null;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const stageHeight = window.innerHeight || 900;
      const travel = Math.max(1, rect.height - stageHeight);
      const next = clamp01(-rect.top / travel);
      if (Math.abs(next - lastRef.current) > 0.0008) {
        lastRef.current = next;
        setProgress(next);
      }
    };

    const schedule = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [trackRef, reducedMotion]);

  return progress;
}
