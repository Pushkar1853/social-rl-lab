import type { Depth, FlightRect, ProjectedBird, Vec } from './types';

export interface CameraState {
  zoom: number;
  followBlend: number;
  focalX: number;
  focalY: number;
  deltaX: number;
  deltaY: number;
}

export const FOLLOW_ZOOM = 1.65;

export function depthParallaxFactor(depth: Depth): number {
  if (depth === 0) return 0.96;
  if (depth === 2) return 1.04;
  return 1.0;
}

export function createCameraState(
  rect: FlightRect,
  focalPos: Vec,
  follow: boolean
): CameraState {
  const ox = rect.x + rect.width * 0.5;
  const oy = rect.y + rect.height * 0.5;
  return {
    zoom: follow ? FOLLOW_ZOOM : 1,
    followBlend: follow ? 1 : 0,
    focalX: focalPos.x,
    focalY: focalPos.y,
    deltaX: follow ? focalPos.x - ox : 0,
    deltaY: follow ? focalPos.y - oy : 0,
  };
}

export function updateCamera(
  cam: CameraState,
  rect: FlightRect,
  focalPos: Vec,
  follow: boolean,
  dt: number,
  instant: boolean
): void {
  const targetZoom = follow ? FOLLOW_ZOOM : 1;
  const targetBlend = follow ? 1 : 0;

  if (instant) {
    cam.zoom = targetZoom;
    cam.followBlend = targetBlend;
    cam.focalX = focalPos.x;
    cam.focalY = focalPos.y;
  } else {
    const k = 1 - Math.exp(-dt / 0.38);
    cam.zoom += (targetZoom - cam.zoom) * k;
    cam.followBlend += (targetBlend - cam.followBlend) * k;
    cam.focalX += (focalPos.x - cam.focalX) * k;
    cam.focalY += (focalPos.y - cam.focalY) * k;
  }

  const ox = rect.x + rect.width * 0.5;
  const oy = rect.y + rect.height * 0.5;
  cam.deltaX = cam.followBlend * (cam.focalX - ox);
  cam.deltaY = cam.followBlend * (cam.focalY - oy);
}

/**
 * Projects a world-space point P into canvas CSS pixel coordinates.
 * Applies depth parallax offset capped to 6px and faded to zero within R of focal.
 */
export function projectPoint(
  p: Vec,
  depth: Depth,
  rect: FlightRect,
  cam: CameraState,
  R: number,
  isFocal: boolean
): Vec {
  const ox = rect.x + rect.width * 0.5;
  const oy = rect.y + rect.height * 0.5;
  const fxOff = cam.focalX - ox;
  const fyOff = cam.focalY - oy;
  const b = cam.followBlend;

  let sx = ox + cam.zoom * (p.x - ox - b * fxOff);
  let sy = oy + cam.zoom * (p.y - oy - b * fyOff);

  if (!isFocal && b > 1e-4 && depth !== 1) {
    const distToFocal = Math.hypot(p.x - cam.focalX, p.y - cam.focalY);
    if (distToFocal > R) {
      const fade = Math.min(1, (distToFocal - R) / Math.max(1, R));
      const df = depthParallaxFactor(depth);
      let dx = (1 - df) * b * fxOff * fade;
      let dy = (1 - df) * b * fyOff * fade;
      const mag = Math.hypot(dx, dy);
      if (mag > 6) {
        const s = 6 / mag;
        dx *= s;
        dy *= s;
      }
      sx += dx;
      sy += dy;
    }
  }

  return { x: sx, y: sy };
}

/**
 * Projects a point on the focal plane (no depth parallax offset).
 */
export function projectFocalPlane(
  p: Vec,
  rect: FlightRect,
  cam: CameraState
): Vec {
  const ox = rect.x + rect.width * 0.5;
  const oy = rect.y + rect.height * 0.5;
  return {
    x: ox + cam.zoom * (p.x - ox - cam.followBlend * (cam.focalX - ox)),
    y: oy + cam.zoom * (p.y - oy - cam.followBlend * (cam.focalY - oy)),
  };
}

/**
 * Inverts the focal-plane projection from canvas CSS pixel coordinates back to world space.
 */
export function unprojectFocalPlane(
  screenPt: Vec,
  rect: FlightRect,
  cam: CameraState
): Vec {
  const ox = rect.x + rect.width * 0.5;
  const oy = rect.y + rect.height * 0.5;
  const invZoom = 1 / Math.max(1e-4, cam.zoom);
  return {
    x: ox + (screenPt.x - ox) * invZoom + cam.followBlend * (cam.focalX - ox),
    y: oy + (screenPt.y - oy) * invZoom + cam.followBlend * (cam.focalY - oy),
  };
}

/**
 * Hit-tests the final drawn projected bird points.
 * Radius: max(isTouch ? 22 : 12, halfSpan + 4).
 * Ties resolved by foreground (focal > depth descending) then ID ascending.
 */
export function pickProjectedBird(
  projected: readonly ProjectedBird[],
  screenPt: Vec,
  isTouch: boolean
): number | null {
  const minR = isTouch ? 22 : 12;
  let bestId: number | null = null;
  let bestDist = Infinity;
  let bestPriority = -1;

  for (let i = 0; i < projected.length; i++) {
    const pb = projected[i];
    const hitR = Math.max(minR, pb.span * 0.5 + 4);
    const d = Math.hypot(screenPt.x - pb.x, screenPt.y - pb.y);
    if (d > hitR) continue;

    const priority = pb.isFocal ? 10 : pb.depth;
    if (
      d < bestDist - 0.5 ||
      (Math.abs(d - bestDist) <= 0.5 &&
        (priority > bestPriority ||
          (priority === bestPriority &&
            (bestId === null || pb.id < bestId))))
    ) {
      bestId = pb.id;
      bestDist = d;
      bestPriority = priority;
    }
  }

  return bestId;
}
