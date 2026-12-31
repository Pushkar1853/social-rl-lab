import { useEffect, useState } from 'react';
import { getStackArtwork } from '../desktop/artwork/StackArtwork';
import type { WorldId } from './registry';

export type PortalPhase = 'idle' | 'entering' | 'exiting';

interface WorldPortalProps {
  phase: PortalPhase;
  worldId: WorldId;
  originRect: DOMRect | null;
  reducedMotion: boolean;
}

export function WorldPortal({
  phase,
  worldId,
  originRect,
  reducedMotion,
}: WorldPortalProps) {
  const [expanded, setExpanded] = useState(false);
  const artwork = getStackArtwork(worldId);

  useEffect(() => {
    if (phase === 'idle') {
      setExpanded(false);
      return;
    }
    if (phase === 'entering') {
      setExpanded(false);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setExpanded(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    if (phase === 'exiting') {
      setExpanded(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setExpanded(false));
      });
      return () => cancelAnimationFrame(raf);
    }
    return undefined;
  }, [phase]);

  if (phase === 'idle') return null;

  if (reducedMotion) {
    return (
      <div
        className={`world-portal-fade${
          phase === 'entering' ? ' world-portal-fade--in' : ''
        }`}
        aria-hidden="true"
      />
    );
  }

  const startRect = originRect ?? {
    left: window.innerWidth - 110,
    top: 90,
    width: 76,
    height: 54,
  };

  const style = expanded
    ? {
        left: '0px',
        top: '0px',
        width: '100vw',
        height: '100vh',
        borderRadius: '0px',
      }
    : {
        left: `${startRect.left}px`,
        top: `${startRect.top}px`,
        width: `${startRect.width}px`,
        height: `${startRect.height}px`,
        borderRadius: '9px',
      };

  return (
    <div className="world-portal-card" style={style} aria-hidden="true">
      <div className="world-portal-card__art">{artwork.front}</div>
    </div>
  );
}
