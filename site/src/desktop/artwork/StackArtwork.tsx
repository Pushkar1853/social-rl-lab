import type { ReactNode } from 'react';
import type { WorldId } from '../../worlds/registry';

export interface StackCardArtwork {
  readonly backLeft: ReactNode;
  readonly backRight: ReactNode;
  readonly front: ReactNode;
}

/**
 * Bespoke 76×54 SVG miniature preview cards for all six Research World Stacks.
 * Illustrative original vector artwork only — no fabricated metrics.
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
        // Foreground: vivid YES stamp on electric yellow
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F5FF32" />
            <text
              x="38"
              y="41"
              textAnchor="middle"
              fill="#101010"
              fontSize="24"
              fontWeight="900"
              letterSpacing="-1.2"
              fontFamily="sans-serif"
            >
              YES.
            </text>
            <g transform="translate(46 24) rotate(-13)">
              <rect x="-15" y="-14" width="30" height="14" rx="3" fill="#243BFF" stroke="#101010" strokeWidth="1.5" />
              <rect x="-6" y="-19" width="12" height="5" rx="2" fill="#101010" />
              <line x1="-8" y1="0" x2="-8" y2="8" stroke="#E8EEFF" strokeWidth="2" />
              <line x1="8" y1="0" x2="8" y2="8" stroke="#E8EEFF" strokeWidth="2" />
              <path d="M-3 1 L3 3 L-3 5 L3 7" fill="none" stroke="#FF5DB3" strokeWidth="2" strokeLinecap="round" />
              <rect x="-14" y="7" width="28" height="4.5" rx="1" fill="#101010" />
              <rect x="-13" y="11.5" width="26" height="3" fill="#E63950" />
            </g>
          </svg>
        ),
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
        // Foreground: diverging policy curves
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F7F9FC" />
            <line x1="10" y1="43" x2="66" y2="43" stroke="#CBD5E1" strokeWidth="1.2" />
            <path
              d="M12 42 C24 41, 28 15, 36 15 C44 15, 48 41, 62 42"
              fill="rgba(37,99,235,0.16)"
              stroke="#2563EB"
              strokeWidth="2"
            />
            <path
              d="M18 42 C30 41, 36 20, 46 20 C56 20, 58 41, 68 42"
              fill="rgba(236,72,153,0.14)"
              stroke="#EC4899"
              strokeWidth="2"
              strokeDasharray="3 2"
            />
            <text x="10" y="14" fill="#0F172A" fontSize="7" fontWeight="700" fontFamily="monospace">
              KL
            </text>
          </svg>
        ),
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
        // Foreground: paired preference cards
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FFFFFF" />
            <rect x="8" y="10" width="27" height="34" rx="3" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
            <rect x="41" y="10" width="27" height="34" rx="3" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.6" />
            <path d="M16 27 L20 31 L28 22" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M50 22 L59 31 M59 22 L50 31" stroke="#E11D48" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ),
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
        // Foreground: connected multi-agent graph
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F6FFFA" />
            <g stroke="#0F172A" strokeWidth="1.4" opacity="0.5">
              <line x1="20" y1="18" x2="54" y2="16" />
              <line x1="20" y1="18" x2="38" y2="39" />
              <line x1="54" y1="16" x2="38" y2="39" />
              <line x1="54" y1="16" x2="60" y2="38" />
            </g>
            <circle cx="20" cy="18" r="5.5" fill="#10B981" stroke="#0F172A" strokeWidth="1.4" />
            <circle cx="54" cy="16" r="5.5" fill="#2563EB" stroke="#0F172A" strokeWidth="1.4" />
            <circle cx="38" cy="39" r="5.5" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.4" />
            <circle cx="60" cy="38" r="4" fill="#EC4899" stroke="#0F172A" strokeWidth="1.3" />
          </svg>
        ),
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
        // Foreground: isometric 3D terrain arena
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F8FAFC" />
            <polygon points="38,10 66,24 38,38 10,24" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.4" />
            <polygon points="10,24 38,38 38,44 10,30" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.2" />
            <polygon points="66,24 38,38 38,44 66,30" fill="#64748B" stroke="#0F172A" strokeWidth="1.2" />
            <polygon points="38,17 47,21.5 38,26 29,21.5" fill="#2563EB" stroke="#0F172A" strokeWidth="1.1" />
            <circle cx="26" cy="25" r="3" fill="#10B981" stroke="#0F172A" strokeWidth="1" />
            <circle cx="51" cy="24" r="3" fill="#EF4444" stroke="#0F172A" strokeWidth="1" />
          </svg>
        ),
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
        // Rear left: parliamentary seating arc
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F8FAFC" />
            <path d="M16 39 A22 22 0 0 1 60 39" fill="none" stroke="#2563EB" strokeWidth="4" strokeDasharray="4 3" />
            <path d="M24 39 A14 14 0 0 1 52 39" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeDasharray="3 3" />
          </svg>
        ),
        // Rear right: simulation grid
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#EFF6FF" />
            <rect x="12" y="10" width="14" height="14" rx="2" fill="#3B82F6" />
            <rect x="31" y="10" width="14" height="14" rx="2" fill="#93C5FD" />
            <rect x="50" y="10" width="14" height="14" rx="2" fill="#1D4ED8" />
            <rect x="12" y="29" width="14" height="14" rx="2" fill="#93C5FD" />
            <rect x="31" y="29" width="14" height="14" rx="2" fill="#1D4ED8" />
            <rect x="50" y="29" width="14" height="14" rx="2" fill="#60A5FA" />
          </svg>
        ),
        // Foreground: playing cards (game-theoretic poker self-play)
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#FAF9F5" />
            <g transform="translate(30 28) rotate(-12)">
              <rect x="-12" y="-17" width="24" height="34" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
              <text x="-7" y="-5" fill="#0F172A" fontSize="9" fontWeight="800" fontFamily="sans-serif">
                A
              </text>
              <circle cx="0" cy="4" r="3.2" fill="#0F172A" />
            </g>
            <g transform="translate(46 27) rotate(10)">
              <rect x="-12" y="-17" width="24" height="34" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
              <text x="-7" y="-5" fill="#E11D48" fontSize="9" fontWeight="800" fontFamily="sans-serif">
                K
              </text>
              <polygon points="0,-1 4,4 0,9 -4,4" fill="#E11D48" />
            </g>
          </svg>
        ),
      };
  }
}
