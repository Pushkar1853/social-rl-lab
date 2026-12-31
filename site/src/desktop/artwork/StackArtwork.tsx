import type { ReactNode } from 'react';
import { getWorldById, type WorldId } from '../../worlds/registry';

export interface StackCardArtwork {
  readonly backLeft: ReactNode;
  readonly backRight: ReactNode;
  readonly front: ReactNode;
}

function WorldThumbnail({ worldId }: { worldId: WorldId }) {
  return (
    <img
      src={getWorldById(worldId).thumbnailSrc}
      alt=""
      width={800}
      height={500}
      loading="eager"
      decoding="async"
      draggable={false}
    />
  );
}

/**
 * Miniature cards for all six Research World Stacks: a world thumbnail in front
 * of illustrative 76×54 vector artwork — no fabricated metrics.
 */
export function getStackArtwork(worldId: WorldId): StackCardArtwork {
  switch (worldId) {
    case 'agreement-machine':
      return {
        // Rear left: archival contradiction transcript on aged parchment
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#EADCC4" />
            <rect x="6" y="7" width="46" height="14" rx="2" fill="#B8442A" />
            <text x="10" y="16.5" fill="#F6EEDF" fontSize="7" fontWeight="900" fontFamily="sans-serif">
              YES.
            </text>
            <rect x="18" y="25" width="52" height="20" rx="2" fill="#F6EEDF" stroke="#2A1C12" strokeWidth="1.4" />
            <rect x="23" y="31" width="38" height="3" fill="#2A1C12" />
            <rect x="23" y="37" width="26" height="3.5" fill="#B8442A" stroke="#2A1C12" strokeWidth="0.7" />
          </svg>
        ),
        // Rear right: positional token log-prob strip on deep espresso
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#2A1C12" />
            <rect x="7" y="9" width="62" height="36" rx="2" fill="#F6EEDF" stroke="#EADCC4" strokeWidth="1.2" />
            <rect x="12" y="29" width="5" height="11" fill="#2A1C12" />
            <rect x="19" y="21" width="5" height="19" fill="#B8442A" />
            <rect x="26" y="33" width="5" height="7" fill="#8A6D53" />
            <rect x="33" y="16" width="5" height="24" fill="#B8442A" />
            <rect x="40" y="27" width="5" height="13" fill="#2A1C12" />
            <rect x="47" y="35" width="5" height="5" fill="#8A6D53" />
            <rect x="54" y="23" width="5" height="17" fill="#B8442A" />
            <rect x="61" y="31" width="4" height="9" fill="#2A1C12" />
          </svg>
        ),
        front: <WorldThumbnail worldId={worldId} />,
      };

    case 'kl-judges':
      return {
        // Rear left: engraved 2x2 locked judge confusion matrix on warm paper
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FFF6E8" />
            <rect x="12" y="9" width="24" height="16" fill="#190F26" />
            <rect x="40" y="9" width="24" height="16" fill="#922E27" />
            <rect x="12" y="29" width="24" height="16" fill="#F6EFE2" stroke="#190F26" strokeWidth="1" />
            <rect x="40" y="29" width="24" height="16" fill="#190F26" />
          </svg>
        ),
        // Rear right: training KL linear traces on ink plum
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#190F26" />
            <path d="M8 42 L24 38 L40 24 L56 30 L68 14" fill="none" stroke="#C3B6FF" strokeWidth="1.4" strokeDasharray="3 2" />
            <path d="M8 42 L22 41 L38 39 L54 38 L68 37" fill="none" stroke="#FF704D" strokeWidth="2.2" />
            <circle cx="68" cy="37" r="3" fill="#FF704D" stroke="#FFF6E8" strokeWidth="1" />
          </svg>
        ),
        front: <WorldThumbnail worldId={worldId} />,
      };

    case 'offline-rl-dpo':
      return {
        // Rear left: distribution contours
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FAF5FF" />
            <ellipse cx="30" cy="28" rx="18" ry="12" fill="none" stroke="#7C3AED" strokeWidth="1.4" opacity="0.45" />
            <ellipse cx="30" cy="28" rx="10" ry="7" fill="rgba(124,58,237,0.18)" stroke="#7C3AED" strokeWidth="1.5" />
            <ellipse cx="50" cy="26" rx="14" ry="10" fill="none" stroke="#EA580C" strokeWidth="1.4" strokeDasharray="2.5 2" />
          </svg>
        ),
        // Rear right: split paths
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FFF7ED" />
            <path d="M10 27 H30 C40 27, 44 15, 64 15" fill="none" stroke="#0F172A" strokeWidth="2.2" />
            <path d="M30 27 C40 27, 44 39, 64 39" fill="none" stroke="#EA580C" strokeWidth="2.2" />
            <circle cx="64" cy="15" r="3.5" fill="#0F172A" />
            <circle cx="64" cy="39" r="3.5" fill="#EA580C" />
          </svg>
        ),
        front: <WorldThumbnail worldId={worldId} />,
      };

    case 'social-influence':
      return {
        // Rear left: spatial grid
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#ECFDF5" />
            <g stroke="#94A3B8" strokeWidth="0.8">
              <line x1="20" y1="8" x2="20" y2="46" />
              <line x1="38" y1="8" x2="38" y2="46" />
              <line x1="56" y1="8" x2="56" y2="46" />
              <line x1="10" y1="18" x2="66" y2="18" />
              <line x1="10" y1="34" x2="66" y2="34" />
            </g>
            <circle cx="29" cy="26" r="4" fill="#059669" />
            <circle cx="47" cy="26" r="4" fill="#2563EB" />
          </svg>
        ),
        // Rear right: influence arrows
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F0FDF4" />
            <path d="M18 34 Q38 12 58 34" fill="none" stroke="#0D9488" strokeWidth="2" />
            <path d="M58 38 Q38 48 18 38" fill="none" stroke="#0F172A" strokeWidth="1.6" strokeDasharray="3 2" />
            <circle cx="18" cy="36" r="5" fill="#0D9488" />
            <circle cx="58" cy="36" r="5" fill="#0F172A" />
          </svg>
        ),
        front: <WorldThumbnail worldId={worldId} />,
      };

    case 'paired-arena':
      return {
        // Rear left: obstacles
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F1F5F9" />
            <rect x="14" y="14" width="12" height="24" fill="#334155" />
            <rect x="34" y="22" width="14" height="16" fill="#64748B" />
            <rect x="54" y="10" width="10" height="28" fill="#0F172A" />
          </svg>
        ),
        // Rear right: opposing agents
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FEF2F2" />
            <circle cx="22" cy="27" r="7" fill="#2563EB" />
            <circle cx="54" cy="27" r="7" fill="#EF4444" />
            <line x1="32" y1="27" x2="44" y2="27" stroke="#0F172A" strokeWidth="1.8" strokeDasharray="2 2" />
          </svg>
        ),
        front: <WorldThumbnail worldId={worldId} />,
      };

    case 'upcoming-labs':
    default:
      return {
        // Rear left: AI Parliament preview thumbnail
        backLeft: (
          <img
            src="./thumbnails/ai-parliament.webp"
            alt=""
            width={800}
            height={500}
            loading="eager"
            decoding="async"
            draggable={false}
          />
        ),
        // Rear right: s³ Scaling Swarms preview thumbnail
        backRight: (
          <img
            src="./thumbnails/s3-swarms.webp"
            alt=""
            width={800}
            height={500}
            loading="eager"
            decoding="async"
            draggable={false}
          />
        ),
        // Foreground: ReBeL Imperfect-Info Poker preview thumbnail
        front: (
          <img
            src="./thumbnails/rebel-poker.webp"
            alt=""
            width={800}
            height={500}
            loading="eager"
            decoding="async"
            draggable={false}
          />
        ),
      };
  }
}
