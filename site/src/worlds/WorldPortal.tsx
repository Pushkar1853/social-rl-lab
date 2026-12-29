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

const PORTAL_BG: Record<WorldId, string> = {
  'agreement-machine': '#f5ff32',
  'kl-judges': '#080B10',
  'offline-rl-dpo': '#F2F3EE',
  'social-influence': '#172b20',
  'paired-arena': '#121312',
  'upcoming-labs': '#0f172a',
};

export function WorldPortal({
  phase,
  worldId,
  originRect,
  reducedMotion,
}: WorldPortalProps) {
  const [expanded, setExpanded] = useState(false);
  const artwork = getStackArtwork(worldId);
  const bg = PORTAL_BG[worldId] ?? '#f5ff32';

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
        style={{ backgroundColor: bg }}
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
        backgroundColor: bg,
      }
    : {
        left: `${startRect.left}px`,
        top: `${startRect.top}px`,
        width: `${startRect.width}px`,
        height: `${startRect.height}px`,
        borderRadius: '9px',
        backgroundColor: bg,
      };

  return (
    <div className="world-portal-card" style={style} aria-hidden="true">
      <div className="world-portal-card__art">{artwork.front}</div>
    </div>
  );
}
