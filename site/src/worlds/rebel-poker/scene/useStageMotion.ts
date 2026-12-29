import { useEffect, type RefObject } from 'react';

export function useStageMotion(
  ref: RefObject<HTMLDivElement | null>,
  disabled: boolean
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let frame = 0;
    let lastTime = 0;

    const paint = () => {
      el.style.setProperty('--rp-dx', `${x * -8}px`);
      el.style.setProperty('--rp-dy', `${y * -8}px`);
      el.style.setProperty('--rp-rx', `${y * 0.4}deg`);
      el.style.setProperty('--rp-ry', `${x * -0.4}deg`);
    };

    paint();

    if (disabled || !window.matchMedia('(pointer: fine)').matches) {
      return;
    }

    const tick = (time: number) => {
      const dt = lastTime ? Math.min(time - lastTime, 50) : 16;
      lastTime = time;

      const damping = 1 - Math.exp(-dt / 155);

      x += (targetX - x) * damping;
      y += (targetY - y) * damping;

      paint();

      if (
        Math.abs(targetX - x) > 0.0005 ||
        Math.abs(targetY - y) > 0.0005
      ) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        lastTime = 0;
      }
    };

    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      targetX = Math.max(
        -1,
        Math.min(1, (event.clientX / window.innerWidth) * 2 - 1)
      );
      targetY = Math.max(
        -1,
        Math.min(1, (event.clientY / window.innerHeight) * 2 - 1)
      );

      schedule();
    };

    const reset = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
    };
  }, [ref, disabled]);
}
