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

    case 'rebel-poker':
      return {
        // Rear left: 13x13 belief range heatmap preview
        backLeft: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#111827" />
            <g opacity="0.9">
              <rect x="10" y="9" width="8" height="8" rx="1" fill="#10B981" />
              <rect x="20" y="9" width="8" height="8" rx="1" fill="#10B981" opacity="0.72" />
              <rect x="30" y="9" width="8" height="8" rx="1" fill="#10B981" opacity="0.45" />
              <rect x="10" y="19" width="8" height="8" rx="1" fill="#10B981" opacity="0.65" />
              <rect x="20" y="19" width="8" height="8" rx="1" fill="#10B981" />
              <rect x="30" y="19" width="8" height="8" rx="1" fill="#10B981" opacity="0.35" />
              <rect x="10" y="29" width="8" height="8" rx="1" fill="#10B981" opacity="0.3" />
              <rect x="20" y="29" width="8" height="8" rx="1" fill="#10B981" opacity="0.5" />
              <rect x="30" y="29" width="8" height="8" rx="1" fill="#10B981" opacity="0.85" />
            </g>
            <rect x="44" y="11" width="22" height="5" rx="1" fill="#10B981" />
            <rect x="44" y="20" width="14" height="5" rx="1" fill="#E9AF65" />
            <rect x="44" y="29" width="18" height="5" rx="1" fill="#475569" />
            <text x="10" y="47" fill="#A6B3C5" fontSize="6" fontFamily="monospace">
              PBS 1,326
            </text>
          </svg>
        ),
        // Rear right: oxblood engraved card back
        backRight: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F5F0E3" />
            <rect x="5" y="5" width="66" height="44" rx="2" fill="#4B141A" />
            <rect x="9" y="9" width="58" height="36" fill="none" stroke="#C9A568" strokeWidth="1" />
            <polygon points="38,14 52,27 38,40 24,27" fill="none" stroke="#D8B77A" strokeWidth="1.2" />
            <circle cx="38" cy="27" r="5" fill="none" stroke="#D8B77A" strokeWidth="1" />
          </svg>
        ),
        // Foreground: walnut backing, emerald felt inset, amber lamp glow, belief arcs, angled ivory cards, red & charcoal chips
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#482919" />
            <rect x="4" y="4" width="68" height="46" rx="14" fill="#174936" stroke="#C29B54" strokeWidth="1" />
            {/* Restrained amber lamp reflection */}
            <ellipse cx="38" cy="14" rx="22" ry="9" fill="#E9AF65" opacity="0.16" />
            {/* Fine drafting-style belief arcs behind the cards */}
            <path d="M18 32 A20 20 0 0 1 58 32" fill="none" stroke="#10B981" strokeWidth="1.1" opacity="0.55" />
            <path d="M23 32 A15 15 0 0 1 53 32" fill="none" stroke="#34D399" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.45" />
            {/* Two angled ivory playing cards */}
            <g transform="translate(31 28) rotate(-11)">
              <rect x="-10" y="-14" width="20" height="28" rx="2.5" fill="#F5F0E3" stroke="#182232" strokeWidth="1" />
              <text x="-6" y="-4" fill="#111827" fontSize="8" fontWeight="700" fontFamily="monospace">
                A
              </text>
              <circle cx="0" cy="4" r="2.6" fill="#111827" />
            </g>
            <g transform="translate(45 27) rotate(10)">
              <rect x="-10" y="-14" width="20" height="28" rx="2.5" fill="#F5F0E3" stroke="#182232" strokeWidth="1" />
              <text x="-6" y="-4" fill="#B91C1C" fontSize="8" fontWeight="700" fontFamily="monospace">
                J
              </text>
              <polygon points="0,0 3,4 0,8 -3,4" fill="#B91C1C" />
            </g>
            {/* Foreground stack of red and charcoal chips */}
            <g transform="translate(15 41)">
              <ellipse cx="0" cy="3" rx="6.5" ry="2.6" fill="#252B36" stroke="#D5DCE6" strokeWidth="0.6" />
              <ellipse cx="0" cy="0.5" rx="6.5" ry="2.6" fill="#A6332D" stroke="#F5F0E3" strokeWidth="0.6" />
              <ellipse cx="0" cy="-2" rx="6.5" ry="2.6" fill="#252B36" stroke="#D5DCE6" strokeWidth="0.6" />
            </g>
            <g transform="translate(61 42)">
              <ellipse cx="0" cy="2" rx="6" ry="2.4" fill="#A6332D" stroke="#F5F0E3" strokeWidth="0.6" />
              <ellipse cx="0" cy="-0.5" rx="6" ry="2.4" fill="#C68A30" stroke="#F5F0E3" strokeWidth="0.6" />
            </g>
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
        // Foreground: multi-agent governance chamber
        front: (
          <svg viewBox="0 0 76 54" width="76" height="54" aria-hidden="true">
            <rect width="76" height="54" fill="#F8FAFC" />
            <path d="M14 40 A24 24 0 0 1 62 40" fill="none" stroke="#1E3A8A" strokeWidth="4.5" strokeDasharray="5 3" />
            <path d="M22 40 A16 16 0 0 1 54 40" fill="none" stroke="#0D9488" strokeWidth="4" strokeDasharray="4 3" />
            <circle cx="38" cy="40" r="4" fill="#0F172A" />
          </svg>
        ),
      };
  }
}
