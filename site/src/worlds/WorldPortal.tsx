import { useEffect, useState } from 'react';
import { getStackArtwork } from '../desktop/artwork/StackArtwork';
import type { WorldId } from './registry';

export type PortalPhase = 'idle' | 'entering' | 'exiting';

interface WorldPortalProps {
  phase: PortalPhase;
  originRect: DOMRect | null;
  reducedMotion: boolean;
  worldId: WorldId;
}

export function WorldPortal({
  phase,
  originRect,
  reducedMotion,
  worldId,
}: WorldPortalProps) {
  const [expanded, setExpanded] = useState(false);
  const artwork = getStackArtwork(worldId);
  const isDarkWorld = worldId === 's3-swarms';

  useEffect(() => {
    if (phase === 'idle') {
      setExpanded(false);
      return;
    }

    let outerRaf = 0;
    let innerRaf = 0;

    if (phase === 'entering') {
      setExpanded(false);
      outerRaf = requestAnimationFrame(() => {
        innerRaf = requestAnimationFrame(() => setExpanded(true));
      });
    } else if (phase === 'exiting') {
      setExpanded(true);
      outerRaf = requestAnimationFrame(() => {
        innerRaf = requestAnimationFrame(() => setExpanded(false));
      });
    }

    return () => {
      cancelAnimationFrame(outerRaf);
      cancelAnimationFrame(innerRaf);
    };
  }, [phase]);

  if (phase === 'idle') return null;

  if (reducedMotion) {
    return (
      <div
        className={`world-portal-fade${
          phase === 'entering' ? ' world-portal-fade--in' : ''
        }`}
        style={isDarkWorld ? { background: '#02060B' } : undefined}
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
        background: isDarkWorld ? '#02060B' : undefined,
      }
    : {
        left: `${startRect.left}px`,
        top: `${startRect.top}px`,
        width: `${startRect.width}px`,
        height: `${startRect.height}px`,
        borderRadius: '9px',
        background: isDarkWorld ? '#02060B' : undefined,
      };

  return (
    <div className="world-portal-card" style={style} aria-hidden="true">
      <div className="world-portal-card__art">{artwork.front}</div>
    </div>
  );
}
