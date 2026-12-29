import * as THREE from 'three';

export interface HoverAnchor {
  readonly agentId: string;
  readonly x: number;
  readonly y: number;
}

export interface ChamberInteractionOptions {
  canvas: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  pickableMeshes: THREE.Object3D[];
  getAgentHeadWorldPosition: (agentId: string) => THREE.Vector3 | null;
  onSelectAgent: (agentId: string) => void;
  onHoverAgent?: (agentId: string | null, anchor?: HoverAnchor | null) => void;
}

export interface ChamberInteraction {
  refreshAnchor: () => void;
  dispose: () => void;
}

export function createChamberInteraction(
  options: ChamberInteractionOptions
): ChamberInteraction {
  const {
    canvas,
    camera,
    pickableMeshes,
    getAgentHeadWorldPosition,
    onSelectAgent,
    onHoverAgent,
  } = options;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const projected = new THREE.Vector3();

  let hoveredAgentId: string | null = null;
  let downX = 0;
  let downY = 0;
  let dragged = false;

  const projectAgentAnchor = (agentId: string): HoverAnchor | null => {
    const world = getAgentHeadWorldPosition(agentId);
    if (!world) return null;
    projected.copy(world).project(camera);
    if (projected.z > 1) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((projected.x + 1) * 0.5) * rect.width;
    const y = ((-projected.y + 1) * 0.5) * rect.height;
    return { agentId, x, y };
  };

  const pickAtEvent = (e: PointerEvent): string | null => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(pickableMeshes, false);
    for (const hit of hits) {
      if (!hit.object.parent?.visible) continue;
      const agentId = hit.object.userData?.agentId as string | undefined;
      if (agentId) return agentId;
    }
    return null;
  };

  const onPointerDown = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
    dragged = false;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
      dragged = true;
    }
    const hitId = pickAtEvent(e);
    canvas.style.cursor = hitId ? 'pointer' : '';
    if (hitId !== hoveredAgentId) {
      hoveredAgentId = hitId;
      onHoverAgent?.(hitId, hitId ? projectAgentAnchor(hitId) : null);
    } else if (hitId) {
      onHoverAgent?.(hitId, projectAgentAnchor(hitId));
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (dragged) return;
    const hitId = pickAtEvent(e);
    if (hitId) {
      onSelectAgent(hitId);
    }
  };

  const onPointerLeave = () => {
    if (hoveredAgentId !== null) {
      hoveredAgentId = null;
      canvas.style.cursor = '';
      onHoverAgent?.(null, null);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);

  return {
    refreshAnchor() {
      if (hoveredAgentId) {
        onHoverAgent?.(hoveredAgentId, projectAgentAnchor(hoveredAgentId));
      }
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.style.cursor = '';
    },
  };
}
