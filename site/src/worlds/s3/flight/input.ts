import type { SteeringInput, Vec } from './types';

export interface InputCallbacks {
  getCanvasRect(): DOMRect;
  unproject(screenPt: Vec): Vec;
  pickBird(screenPt: Vec, isTouch: boolean): number | null;
  onSelectBird(id: number): void;
  onEmit(): void;
  onCycle(delta: -1 | 1): void;
  onStaticRotate(heading: Vec): void;
  onEscape(): void;
  isPaused(): boolean;
}

export interface InputBinding {
  state: SteeringInput;
  /** Advance pointer fadeout and tap timer each tick. */
  stepInput(dt: number): void;
  clear(): void;
  destroy(): void;
}

const DIRECTION_KEYS: Record<string, Vec> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyW: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

export function bindFlightInput(
  canvas: HTMLCanvasElement,
  cb: InputCallbacks
): InputBinding {
  const state: SteeringInput = {
    pointerWorld: null,
    pointerMode: 'none',
    pointerWeight: 0,
    tapTarget: null,
    tapRemainingSec: 0,
    keyHeading: null,
    keyBoost: false,
  };

  let pointerInside = false;
  let lastScreenPt: Vec | null = null;
  let activePointerId: number | null = null;
  let downScreenPt: Vec | null = null;
  let downTimeMs = 0;
  let downCandidateId: number | null = null;
  let isDragging = false;
  let suppressHover = false;

  const heldKeys = new Set<string>();

  function clientToCanvas(e: PointerEvent): Vec {
    const r = cb.getCanvasRect();
    const scaleX = r.width > 0 ? canvas.clientWidth / r.width : 1;
    const scaleY = r.height > 0 ? canvas.clientHeight / r.height : 1;
    return {
      x: (e.clientX - r.left) * scaleX,
      y: (e.clientY - r.top) * scaleY,
    };
  }

  function recomputeKeyHeading(): void {
    let kx = 0;
    let ky = 0;
    for (const code of heldKeys) {
      const dir = DIRECTION_KEYS[code];
      if (dir) {
        kx += dir.x;
        ky += dir.y;
      }
    }
    const mag = Math.hypot(kx, ky);
    if (mag > 1e-4) {
      state.keyHeading = { x: kx / mag, y: ky / mag };
      state.keyBoost = true;
      if (cb.isPaused()) {
        cb.onStaticRotate(state.keyHeading);
      }
    } else {
      state.keyHeading = null;
      state.keyBoost = false;
    }
  }

  function cancelPointerCapture(): void {
    if (activePointerId !== null) {
      try {
        if (canvas.hasPointerCapture(activePointerId)) {
          canvas.releasePointerCapture(activePointerId);
        }
      } catch {
        // Ignore capture release errors
      }
    }
    activePointerId = null;
    downScreenPt = null;
    downCandidateId = null;
    isDragging = false;
    suppressHover = false;
    if (!pointerInside) {
      state.pointerMode = 'none';
    }
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = clientToCanvas(e);
    const isTouch = e.pointerType === 'touch';

    activePointerId = e.pointerId;
    downScreenPt = pt;
    downTimeMs = performance.now();
    downCandidateId = cb.pickBird(pt, isTouch);
    isDragging = false;
    suppressHover = true;
    lastScreenPt = pt;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const pt = clientToCanvas(e);
    lastScreenPt = pt;
    pointerInside = true;

    // Keyboard wins until pointer moves again
    if (heldKeys.size === 0) {
      state.keyHeading = null;
      state.keyBoost = false;
    }

    if (activePointerId === e.pointerId && downScreenPt) {
      const moveDist = Math.hypot(
        pt.x - downScreenPt.x,
        pt.y - downScreenPt.y
      );
      if (moveDist > 6) {
        isDragging = true;
        downCandidateId = null;
        state.pointerMode = 'drag';
        state.pointerWeight = 1;
        state.pointerWorld = cb.unproject(pt);
        if (cb.isPaused()) {
          // Rotate focal heading toward pointer in paused mode
          const dx = pt.x - downScreenPt.x;
          const dy = pt.y - downScreenPt.y;
          const mag = Math.hypot(dx, dy);
          if (mag > 4) cb.onStaticRotate({ x: dx / mag, y: dy / mag });
        }
      }
      return;
    }

    // Fine-pointer hover steers gently
    if (!suppressHover && e.pointerType !== 'touch') {
      state.pointerMode = 'hover';
      state.pointerWeight = 1;
      state.pointerWorld = cb.unproject(pt);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) return;
    const pt = clientToCanvas(e);
    const elapsed = performance.now() - downTimeMs;
    const moveDist = downScreenPt
      ? Math.hypot(pt.x - downScreenPt.x, pt.y - downScreenPt.y)
      : Infinity;

    if (!isDragging && moveDist <= 6 && elapsed <= 350) {
      if (downCandidateId !== null) {
        cb.onSelectBird(downCandidateId);
      } else {
        // Empty tap sets temporary 1s steering target
        state.tapTarget = cb.unproject(pt);
        state.tapRemainingSec = 1.0;
      }
    }

    cancelPointerCapture();
    if (e.pointerType !== 'touch' && pointerInside) {
      state.pointerMode = 'hover';
      state.pointerWeight = 1;
      state.pointerWorld = cb.unproject(pt);
    } else {
      state.pointerMode = 'none';
    }
  };

  const onPointerLeave = () => {
    pointerInside = false;
    lastScreenPt = null;
    if (!isDragging) {
      state.pointerMode = 'none';
    }
  };

  const onPointerCancel = () => {
    cancelPointerCapture();
    state.pointerMode = 'none';
    state.pointerWeight = 0;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (document.activeElement !== canvas) return;

    if (e.code in DIRECTION_KEYS) {
      e.preventDefault();
      heldKeys.add(e.code);
      recomputeKeyHeading();
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        cb.onEmit();
      }
      return;
    }

    if (e.key === '[') {
      e.preventDefault();
      cb.onCycle(-1);
      return;
    }

    if (e.key === ']') {
      e.preventDefault();
      cb.onCycle(1);
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      clear();
      cb.onEscape();
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code in DIRECTION_KEYS) {
      heldKeys.delete(e.code);
      recomputeKeyHeading();
    }
  };

  const onBlur = () => {
    clear();
  };

  const onVisibilityChange = () => {
    if (document.hidden) clear();
  };

  function clear(): void {
    heldKeys.clear();
    state.keyHeading = null;
    state.keyBoost = false;
    state.tapTarget = null;
    state.tapRemainingSec = 0;
    state.pointerMode = 'none';
    state.pointerWeight = 0;
    state.pointerWorld = null;
    pointerInside = false;
    lastScreenPt = null;
    cancelPointerCapture();
  }

  function stepInput(dt: number): void {
    // Re-unproject live pointer each tick (camera may move in Follow mode)
    if (lastScreenPt && state.pointerMode !== 'none') {
      state.pointerWorld = cb.unproject(lastScreenPt);
    } else if (state.pointerWeight > 0) {
      // Ease out over 250ms on leave
      state.pointerWeight = Math.max(0, state.pointerWeight - dt / 0.25);
      if (state.pointerWeight === 0) {
        state.pointerWorld = null;
      }
    }

    if (state.tapRemainingSec > 0) {
      state.tapRemainingSec = Math.max(0, state.tapRemainingSec - dt);
      if (state.tapRemainingSec === 0) {
        state.tapTarget = null;
      }
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('lostpointercapture', onPointerCancel);
  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('blur', onBlur);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return {
    state,
    stepInput,
    clear,
    destroy() {
      clear();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('lostpointercapture', onPointerCancel);
      canvas.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('blur', onBlur);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}
