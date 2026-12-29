import { useEffect, useState, type RefObject } from 'react';

export interface ElementSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

export function useElementSize<T extends HTMLElement>(
  ref: RefObject<T | null>,
  fallbackWidth = 640,
  fallbackHeight = 360
): ElementSize {
  const [size, setSize] = useState<ElementSize>(() => ({
    width: fallbackWidth,
    height: fallbackHeight,
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
  }));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      setSize((prev) =>
        prev.width === w && prev.height === h && prev.dpr === dpr
          ? prev
          : { width: w, height: h, dpr }
      );
    };

    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }

    const onResize = () => measure();
    window.addEventListener('resize', onResize);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [ref]);

  return size;
}
