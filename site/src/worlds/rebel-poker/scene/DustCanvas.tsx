import { useEffect, useRef } from 'react';

interface DustCanvasProps {
  readonly reducedMotion: boolean;
}

interface DustParticle {
  x: number;
  y: number;
  radius: number;
  vy: number;
  vx: number;
  baseAlpha: number;
  phase: number;
  freq: number;
}

function createParticles(count: number, width: number, height: number): DustParticle[] {
  const list: DustParticle[] = [];
  for (let i = 0; i < count; i++) {
    // Bias density toward upper-left & middle lantern-lit zone, sparser near foreground cards
    const u1 = Math.random();
    const u2 = Math.random();
    const x = Math.min(width, Math.max(0, (u1 * 0.72 + u2 * 0.28) * width));
    const yBias = Math.pow(Math.random(), 1.35);
    const y = yBias * height * 0.82;

    list.push({
      x,
      y,
      radius: 0.35 + Math.random() * 1.0,
      vy: -(2 + Math.random() * 5),
      vx: (Math.random() - 0.5) * 6,
      baseAlpha: 0.035 + Math.random() * 0.145,
      phase: Math.random() * Math.PI * 2,
      freq: 0.4 + Math.random() * 0.7,
    });
  }
  return list;
}

export function DustCanvas({ reducedMotion }: DustCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion || typeof window === 'undefined') return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = parent.clientWidth || 1280;
    let height = parent.clientHeight || 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = parent.clientWidth || 1280;
      height = parent.clientHeight || 720;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const compact = width < 860;
    const particles = createParticles(compact ? 16 : 32, width, height);

    let rafId = 0;
    let lastDraw = 0;
    let isVisible = !document.hidden;
    let isIntersecting = true;

    const draw = (now: number) => {
      rafId = 0;
      if (!isVisible || !isIntersecting) return;

      if (lastDraw && now - lastDraw < 33) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const dt = lastDraw ? Math.min((now - lastDraw) / 1000, 0.1) : 0.033;
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);

      const t = now / 1000;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.y < -4) {
          p.y = height * 0.84;
          p.x = Math.random() * width;
        }
        if (p.x < -4) p.x = width + 4;
        if (p.x > width + 4) p.x = -4;

        const mod = 0.55 + 0.45 * Math.sin(t * p.freq + p.phase);
        const alpha = p.baseAlpha * mod;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 224, 170, ${alpha.toFixed(4)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!rafId && isVisible && isIntersecting) {
        lastDraw = 0;
        rafId = requestAnimationFrame(draw);
      }
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      isVisible = !document.hidden;
      if (isVisible) start();
      else stop();
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(parent);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          isIntersecting = entries.some((entry) => entry.isIntersecting);
          if (isIntersecting) start();
          else stop();
        },
        { threshold: 0.05 }
      );
      intersectionObserver.observe(parent);
    }

    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return <canvas ref={canvasRef} className="rp-dust-canvas" aria-hidden="true" />;
}
