import { useRef } from 'react';
import type { InkMode } from '../landscape/solar';
import type { WorldEntry } from '../worlds/registry';
import { getStackArtwork } from './artwork/StackArtwork';

interface WorldStackProps {
  world: WorldEntry;
  ink: InkMode;
  reducedMotion: boolean;
  staggerIndex: number;
  onActivate: (world: WorldEntry, cardRect: DOMRect) => void;
}

export function WorldStack({
  world,
  ink,
  reducedMotion,
  staggerIndex,
  onActivate,
}: WorldStackProps) {
  const backLeftRef = useRef<HTMLDivElement | null>(null);
  const backRightRef = useRef<HTMLDivElement | null>(null);
  const frontRef = useRef<HTMLDivElement | null>(null);
  const artwork = getStackArtwork(world.id);

  const animateFan = (expanded: boolean) => {
    if (reducedMotion) return;
    import('gsap')
      .then(({ gsap }) => {
        const ease = expanded ? 'elastic.out(1, 0.65)' : 'power3.out';
        const duration = expanded ? 0.42 : 0.28;
        if (backLeftRef.current) {
          gsap.to(backLeftRef.current, {
            rotation: expanded ? -16 : -9,
            x: expanded ? -14 : -8,
            y: expanded ? -2 : 0,
            duration,
            ease,
            overwrite: 'auto',
          });
        }
        if (backRightRef.current) {
          gsap.to(backRightRef.current, {
            rotation: expanded ? 16 : 9,
            x: expanded ? 14 : 8,
            y: expanded ? -2 : 0,
            duration,
            ease,
            overwrite: 'auto',
          });
        }
        if (frontRef.current) {
          gsap.to(frontRef.current, {
            y: expanded ? -5 : 0,
            scale: expanded ? 1.03 : 1,
            duration,
            ease,
            overwrite: 'auto',
          });
        }
      })
      .catch(() => {
        // CSS fallback hover remains intact
      });
  };

  const handleClick = () => {
    const rect =
      frontRef.current?.getBoundingClientRect() ??
      new DOMRect(window.innerWidth - 110, 120, 76, 54);
    onActivate(world, rect);
  };

  return (
    <button
      type="button"
      className="world-stack"
      data-ink={ink}
      style={{ animationDelay: `${120 + staggerIndex * 60}ms` }}
      onMouseEnter={() => animateFan(true)}
      onMouseLeave={() => animateFan(false)}
      onFocus={() => animateFan(true)}
      onBlur={() => animateFan(false)}
      onClick={handleClick}
      aria-label={`${world.label} (${world.status})`}
    >
      <div className="world-stack__cards" aria-hidden="true">
        <div
          ref={backLeftRef}
          className="world-stack__card world-stack__card--left"
        >
          {artwork.backLeft}
        </div>
        <div
          ref={backRightRef}
          className="world-stack__card world-stack__card--right"
        >
          {artwork.backRight}
        </div>
        <div
          ref={frontRef}
          className="world-stack__card world-stack__card--front"
        >
          {artwork.front}
          {world.status === 'LIVE' && (
            <span className="world-stack__live-dot" />
          )}
        </div>
      </div>

      <span className="world-stack__label">
        <span className="world-stack__name">{world.label}</span>
        {world.status === 'LIVE' ? (
          <span className="world-stack__pill world-stack__pill--live">
            LIVE
          </span>
        ) : world.status === 'Preview' ? (
          <span className="world-stack__pill world-stack__pill--preview">
            Preview
          </span>
        ) : world.label !== 'Upcoming' ? (
          <span className="world-stack__pill">Upcoming</span>
        ) : null}
      </span>
    </button>
  );
}
