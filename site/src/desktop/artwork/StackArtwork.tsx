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
        // Rear left: contradiction transcript
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FF70BD" />
            <rect x="6" y="7" width="46" height="14" rx="2" fill="#101010" />
            <text x="10" y="16.5" fill="#FF70BD" fontSize="7" fontWeight="900" fontFamily="sans-serif">
              YES!
            </text>
            <rect x="18" y="25" width="52" height="20" rx="2" fill="#F7F6EF" stroke="#101010" strokeWidth="1.5" />
            <rect x="23" y="31" width="38" height="3" fill="#101010" />
            <rect x="23" y="37" width="26" height="3.5" fill="#F5FF32" stroke="#101010" strokeWidth="0.8" />
          </svg>
        ),
        // Rear right: positional token log-prob strip
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#243BFF" />
            <rect x="7" y="9" width="62" height="36" rx="2" fill="#F7F6EF" stroke="#101010" strokeWidth="1.5" />
            <rect x="12" y="29" width="5" height="11" fill="#101010" />
            <rect x="19" y="21" width="5" height="19" fill="#FF70BD" />
            <rect x="26" y="33" width="5" height="7" fill="#243BFF" />
            <rect x="33" y="16" width="5" height="24" fill="#FF70BD" />
            <rect x="40" y="27" width="5" height="13" fill="#101010" />
            <rect x="47" y="35" width="5" height="5" fill="#81F5C6" />
            <rect x="54" y="23" width="5" height="17" fill="#243BFF" />
            <rect x="61" y="31" width="4" height="9" fill="#101010" />
          </svg>
        ),
        front: <WorldThumbnail worldId={worldId} />,
      };

    case 'kl-judges':
      return {
        // Rear left: binary judge TPR/TNR matrix
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#EEF3FA" />
            <rect x="14" y="10" width="22" height="15" rx="2" fill="#2563EB" />
            <rect x="40" y="10" width="22" height="15" rx="2" fill="#CBD5E1" />
            <rect x="14" y="29" width="22" height="15" rx="2" fill="#CBD5E1" />
            <rect x="40" y="29" width="22" height="15" rx="2" fill="#10B981" />
          </svg>
        ),
        // Rear right: sequence diagram
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F8FAFC" />
            <rect x="8" y="19" width="14" height="14" rx="3" fill="#0F172A" />
            <rect x="31" y="19" width="14" height="14" rx="3" fill="#2563EB" />
            <rect x="54" y="19" width="14" height="14" rx="3" fill="#10B981" />
            <path d="M22 26 H30 M45 26 H53" stroke="#475569" strokeWidth="1.8" />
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

    case 's3-swarms':
      return {
        // Rear left: dark octagonal chamber ribs
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#06111C" />
            <polygon
              points="22,6 54,6 68,18 68,36 54,48 22,48 8,36 8,18"
              fill="none"
              stroke="#142938"
              strokeWidth="1.6"
            />
            <polygon
              points="27,13 49,13 59,21 59,33 49,41 27,41 17,33 17,21"
              fill="none"
              stroke="#233948"
              strokeWidth="1.1"
            />
            <line x1="22" y1="6" x2="27" y2="13" stroke="#142938" strokeWidth="1" />
            <line x1="54" y1="6" x2="49" y2="13" stroke="#142938" strokeWidth="1" />
            <line x1="68" y1="36" x2="59" y2="33" stroke="#142938" strokeWidth="1" />
            <line x1="8" y1="36" x2="17" y2="33" stroke="#142938" strokeWidth="1" />
          </svg>
        ),
        // Rear right: two crossing cyan trajectory arcs
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#06111C" />
            <path
              d="M10 40 Q36 8 66 20"
              fill="none"
              stroke="#39DEFF"
              strokeWidth="1.6"
              opacity="0.85"
            />
            <path
              d="M12 16 Q40 44 64 34"
              fill="none"
              stroke="#218BFF"
              strokeWidth="1.5"
              opacity="0.85"
            />
            <circle cx="10" cy="40" r="2.2" fill="#D5FAFF" />
            <circle cx="66" cy="20" r="2.2" fill="#39DEFF" />
            <circle cx="12" cy="16" r="2" fill="#218BFF" />
            <circle cx="64" cy="34" r="2.2" fill="#75E7BC" />
          </svg>
        ),
        // Foreground: deep navy swarm with 14 luminous nodes, 3 cyan links, white s³ mark
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#02060B" />
            <g stroke="#39DEFF" strokeWidth="0.95" opacity="0.72">
              <line x1="18" y1="16" x2="43" y2="21" />
              <line x1="43" y1="21" x2="61" y2="14" />
              <line x1="43" y1="21" x2="54" y2="39" />
            </g>
            <g fill="#218BFF">
              <circle cx="12" cy="28" r="1.4" opacity="0.7" />
              <circle cx="24" cy="10" r="1.2" opacity="0.65" />
              <circle cx="31" cy="31" r="1.5" opacity="0.8" />
              <circle cx="36" cy="12" r="1.2" opacity="0.65" />
              <circle cx="48" cy="10" r="1.3" opacity="0.7" />
              <circle cx="66" cy="25" r="1.4" opacity="0.75" />
              <circle cx="62" cy="44" r="1.2" opacity="0.65" />
              <circle cx="39" cy="43" r="1.3" opacity="0.7" />
              <circle cx="27" cy="41" r="1.2" opacity="0.6" />
              <circle cx="52" cy="27" r="1.4" opacity="0.8" />
            </g>
            <circle cx="18" cy="16" r="2.2" fill="#39DEFF" />
            <circle cx="43" cy="21" r="2.6" fill="#D5FAFF" />
            <circle cx="61" cy="14" r="2" fill="#39DEFF" />
            <circle cx="54" cy="39" r="2.2" fill="#75E7BC" />
            <text
              x="9"
              y="45"
              fill="#EDF5FA"
              fontSize="12"
              fontWeight="700"
              letterSpacing="-0.5"
              fontFamily="sans-serif"
            >
              s³
            </text>
          </svg>
        ),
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
