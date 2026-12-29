# ReBeL Poker — Cinematic Art Direction & Photostage Blueprint

**Branch** `worlds/rebel-poker`  
**Implementation root** `site/src/worlds/rebel-poker/`  
**Stage asset** `site/public/scenes/rebel-poker-stage.webp`  
**Target experience** Photorealistic first-person Western poker, 1899  
**Implementation owner** Devin  
**Scope** Presentation, interaction, animation and visual architecture. Preserve the existing poker engine and research experience.

---

## 01 — Creative direction

### The North Star

The player should feel seated at a real wooden poker table, looking across at two people in a dimly lit Western camp. Every card, chip, shadow and interaction should reinforce that physical relationship.

The photograph supplies the environment. The interface supplies the playable objects.

The first impression should be the photograph, immediately followed by the player's cards, then the available poker decision. Research and strategy remain accessible without competing for attention.

The desired aesthetic combines:

- The cinematic, first-person composition of a late-19th-century Western poker game.
- The tactile material quality of aged playing cards, glazed ceramic chips, worn leather and engraved brass.
- The precision and restraint of a contemporary research interface.
- Deliberate, responsive physical interactions with convincing weight.

### Non-negotiable visual rules

1. Use the supplied photographic stage exactly as provided.
2. Preserve both photographed opponents and the original camera perspective.
3. Do not reconstruct the environment using Three.js geometry.
4. Do not generate replacement scenery, characters, hands or furniture.
5. Do not introduce a green felt table.
6. Do not place a conventional dashboard over the center of the photograph.
7. Do not use emoji, Unicode suit glyphs as primary card artwork, generic icon libraries or default browser buttons.
8. Do not introduce glowing neon accents, futuristic gradients or blue glass panels into the playable table.
9. Every visible poker object must correspond to actual game state.
10. The existing research narrative, solver and game logic remain authoritative.

The environment should feel quiet enough that the sound of a single chip landing on wood would feel significant.

---

## 02 — Existing codebase audit

The implementation must follow the existing world architecture.

### Verified repository structure

```text
site/
├── public/
│   └── scenes/
│       └── rebel-poker-stage.webp
└── src/
    └── worlds/
        └── rebel-poker/
            ├── RebelPokerWorld.tsx
            ├── rebel-poker.css
            ├── tokens.css
            ├── game/
            ├── solver/
            ├── __tests__/
            ├── research/
            ├── scene/
            │   ├── PokerScene.tsx
            │   ├── animations.ts
            │   ├── atmosphere.ts
            │   ├── beliefArc.ts
            │   ├── camera.ts
            │   ├── cardAtlas.ts
            │   ├── cards.ts
            │   ├── chips.ts
            │   ├── courtArt.ts
            │   ├── createScene.ts
            │   ├── dispose.ts
            │   ├── lighting.ts
            │   ├── opponent.ts
            │   ├── room.ts
            │   ├── table.ts
            │   └── textures.ts
            └── ui/
                ├── ActionDistribution.tsx
                ├── ActionPanel.tsx
                ├── BeliefShift.tsx
                ├── BetSizer.tsx
                ├── GameHUD.tsx
                ├── HandHistory.tsx
                ├── HandResult.tsx
                ├── PlayerSeat.tsx
                ├── RangeMatrix.tsx
                ├── ReturnBar.tsx
                ├── SessionStats.tsx
                └── StrategyDrawer.tsx
```

### Existing technical constraints

The world currently uses React, TypeScript, Vite, CSS, Three.js and Vitest.

The existing `RebelPokerWorld.tsx` owns:

```tsx
const [drawerOpen, setDrawerOpen] = useState(false);
const [tableMode, setTableMode] = useState<TableMode>('saloon');
const [peekingCards, setPeekingCards] = useState(false);
```

The existing `usePokerGame()` hook already provides all required poker state and callbacks.

```tsx
const {
  state,
  session,
  currentHandDecisions,
  submitVisitorAction,
  applyAiDecision,
  recordStreetRanges,
  dealNextHand,
  resetStacks,
  canDealNextHand,
  needsStackReset,
} = usePokerGame();
```

The existing `useSolver()` hook already provides the thinking state and research data.

```tsx
const {
  isThinking,
  lastDecision,
  visitorMatrix169,
  aiPublicMatrix169,
  rangeEntropy,
  beliefShift,
} = useSolver({
  state,
  applyAiDecision,
  recordStreetRanges,
});
```

Preserve these hooks and their behavior.

### Verified game model

| Property | Existing contract |
|---|---|
| `state.players[0]` | Human visitor |
| `state.players[1]` | ReBeL AI |
| `state.players[seat].hole` | Readonly array of numeric cards |
| `state.players[seat].stack` | Remaining chips |
| `state.players[seat].streetCommitted` | Current-street commitment |
| `state.board` | Public community cards |
| `state.actor` | `0`, `1` or `null` |
| `state.button` | Dealer seat |
| `state.handId` | Current hand identifier |
| `state.revision` | Game-state revision |
| `state.history` | Ordered hand events |
| `state.result` | Settlement result or `null` |
| `BIG_BLIND` | `100` |
| `SMALL_BLIND` | `50` |
| `STARTING_STACK` | `10_000` |

### Required existing selectors

Import these from `../game/selectors` wherever appropriate.

```tsx
import {
  canRevealAiCards,
  formatBb,
  formatChips,
  formatSignedBb,
  formatStreetLabel,
  isHandOver,
  isVisitorTurn,
  selectActionEvents,
  selectLegalActions,
  selectPot,
} from '../game/selectors';
```

Do not duplicate the rules contained in these selectors.

### Baseline verification

The existing codebase passed all **13 tests across six test files** using Vitest's runner config loader without caching. The existing TypeScript check also passed.

The stage asset was inspected and confirmed to be a 1920×1080 WebP. In this checkout, `site/public/scenes/` appears untracked. Ensure the actual WebP is included in the implementation commit.

---

## 03 — Implementation file plan

### Replace or modify

| File | Required change |
|---|---|
| `RebelPokerWorld.tsx` | Remove environment mode, connect interactive cards, preserve research and solver |
| `scene/PokerScene.tsx` | Replace WebGL implementation with photographic stage |
| `ui/ReturnBar.tsx` | Rebuild as minimal Western navigation |
| `ui/GameHUD.tsx` | Remove duplicate card rack and pot pill, simplify seats and controls |
| `ui/ActionPanel.tsx` | Implement tactile poker decision dock |
| `ui/BetSizer.tsx` | Implement engraved slider and sizing presets |
| `ui/PlayerSeat.tsx` | Implement compact leather seat plates |
| `ui/HandResult.tsx` | Implement restrained result banner |
| `rebel-poker.css` | Replace obsolete scene and table HUD styling while preserving research and drawer styling |
| `tokens.css` | Retain existing tokens and add scoped photographic tokens |

### Create

```text
scene/
├── VintageCard.tsx
├── CommunityBoard.tsx
├── HoleCards.tsx
├── ChipStack.tsx
├── PotCluster.tsx
├── DustCanvas.tsx
├── useStageMotion.ts
├── useChipFlights.ts
└── photostage.css

ui/
├── PokerIcon.tsx
└── western-controls.css
```

Do not install additional packages. React, SVG, CSS, Canvas 2D and the Web Animations API are sufficient.

### Legacy Three.js files

Once the replacement is complete, inspect imports across `site/src`.

```bash
cd site

rg "createPokerScene|PokerSceneInstance|TableMode" src

rg "rebel-poker/scene|from ['\"].*/scene/" src
```

Delete legacy scene modules only after confirming there are no remaining consumers.

Do not uninstall `three` or remove its Vite chunk configuration. Other worlds may still depend on it.

The new poker scene must create **zero WebGL contexts**.

---

# 04 — Photographic stage architecture

## 4.1 Composition

The supplied image is the master coordinate system.

All physical poker objects must live inside the same transformed 16:9 container as the background photograph.

The HUD lives outside that transformed container.

```text
┌──────────────────────────────────────────────────────────────────┐
│ ← Desktop   06 / ReBeL Poker                  Research  Strategy │
│                                                                  │
│  ReBeL AI                 TAN OPPONENT              RED OPPONENT │
│  98.00 BB                                                        │
│                     chips       ▧ ▧                              │
│                                                                  │
│                             ◉  POT                               │
│                                                                  │
│                     ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐                     │
│                     │  │ │  │ │  │ │  │ │  │                     │
│                     └──┘ └──┘ └──┘ └──┘ └──┘                     │
│                                                                  │
│                                             chips                │
│                         ╱────╲────╲                              │
│                        ╱ A    ╲ K  ╲        Peek   Hand Log      │
│  YOU                  ╱   ♠    ╲ ♥  ╲      ┌───────────────────┐ │
│  99.50 BB  D          ╲         ╲    ╲     │ Fold  Call  Raise │ │
│                        ╲─────────╲────╲    └───────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

All coordinates below refer to the photograph, independent of the browser viewport.

## 4.2 Exact anchor specification

| Object | Center X | Center Y | Width relative to stage | Orientation |
|---|---:|---:|---:|---|
| Opponent cards | 48% | 25% | 8.8% combined | `rotateX(54deg)` |
| Opponent chips | 34% | 26% | 7% cluster | `rotateX(57deg)` on faces |
| Iron ring reference | 49% | 36.5% | Existing photograph | Untouched |
| Pot chip cluster | 45.3% | 36.5% | 5.5% | `rotateX(49deg)` on faces |
| Pot plaque | 54.3% | 36.5% | 9.5% maximum | Screen-legible |
| Community board | 50% | 51% | 35% combined | `rotateX(42deg)` |
| Deck shoe | 26% | 42% | 4.5% | `rotateX(48deg) rotateZ(-9deg)` |
| Player chips | 73% | 73% | 9.5% cluster | `rotateX(42deg)` on faces |
| Player hole cards | 48% | 79% | 19% combined | `rotateX(23deg)` |
| Inspected hole cards | 48% | 73% | 22% combined | `rotateX(5deg)` |

The iron ring must remain visibly recognizable between the chips and plaque. Do not paint over it or replace it with a generated metallic circle.

## 4.3 Responsive stage sizing

Use a center-positioned cover stage with a native 16:9 aspect ratio.

At 1440×900, the photograph must occupy a 1600×900 stage with 80px cropped from each side. At 1280×720 and 1920×1080, it should fill the viewport exactly before overscan.

The existing implementation reserves 44px above the scene. Remove that reservation for the photographic stage. The navigation must float over the photograph.

```css
.rebel-world .rp-game-viewport {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 100svh;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  background: #100e0b;
}

.rebel-world .rp-scene-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 1;
}

.rebel-world .rp-photo-frame {
  position: absolute;
  left: 50%;
  top: 50%;
  width: max(100%, calc(100svh * 16 / 9));
  aspect-ratio: 16 / 9;
  transform: translate(-50%, -50%);
  container-type: inline-size;
}

.rebel-world .rp-photo-world {
  position: absolute;
  inset: 0;
  transform-origin: 50% 50%;
  transform:
    perspective(1800px)
    translate3d(var(--rp-dx, 0px), var(--rp-dy, 0px), 0)
    rotateX(var(--rp-rx, 0deg))
    rotateY(var(--rp-ry, 0deg))
    scale(1.035);
  transform-style: preserve-3d;
  will-change: transform;
}

.rebel-world .rp-photo-plate {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  pointer-events: none;
}

.rebel-world .rp-stage-anchor {
  position: absolute;
  left: var(--rp-x);
  top: var(--rp-y);
  transform: translate(-50%, -50%);
  transform-style: preserve-3d;
}
```

The constant `scale(1.035)` provides overscan for the parallax. Because all physical objects share the transform, the photograph and cards stay registered.

Use container-width units for card sizes, chip diameters and physical shadows.

```css
width: 6.35cqw;
```

Avoid viewport-width sizing for objects anchored to the wood.

## 4.4 `PokerScene.tsx` replacement

Remove:

- `hasWebGL()`
- `createPokerScene`
- `PokerSceneInstance`
- WebGL fallback state
- `TableMode`
- Three.js canvas initialization
- Procedural belief arcs and environmental geometry.

Use this component structure.

```tsx
import { useRef } from 'react';
import type { GameState } from '../game/types';
import { canRevealAiCards } from '../game/selectors';
import { CommunityBoard } from './CommunityBoard';
import { HoleCards } from './HoleCards';
import { ChipStack } from './ChipStack';
import { PotCluster } from './PotCluster';
import { DustCanvas } from './DustCanvas';
import { VintageCard } from './VintageCard';
import { useStageMotion } from './useStageMotion';
import { useChipFlights } from './useChipFlights';
import './photostage.css';

interface PokerSceneProps {
  readonly state: GameState;
  readonly isAiThinking: boolean;
  readonly drawerOpen: boolean;
  readonly peekingCards: boolean;
  readonly reducedMotion: boolean;
  readonly onTogglePeek: () => void;
}

const stageUrl =
  `${import.meta.env.BASE_URL}scenes/rebel-poker-stage.webp`;

export function PokerScene({
  state,
  isAiThinking,
  drawerOpen,
  peekingCards,
  reducedMotion,
  onTogglePeek,
}: PokerSceneProps) {
  const worldRef = useRef<HTMLDivElement>(null);

  useStageMotion(worldRef, reducedMotion || drawerOpen);

  const flights = useChipFlights(state, reducedMotion);
  const revealAi = canRevealAiCards(state);

  return (
    <div
      className="rp-scene-stage"
      data-reduced-motion={reducedMotion}
    >
      <div className="rp-photo-frame">
        <div ref={worldRef} className="rp-photo-world">
          <img
            className="rp-photo-plate"
            src={stageUrl}
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority="high"
          />

          <div className="rp-lantern-light" aria-hidden="true" />

          <div className="rp-deck-shoe" aria-hidden="true">
            <VintageCard card={null} faceUp={false} />
          </div>

          <ChipStack
            seat={1}
            amount={state.players[1].stack}
          />

          <HoleCards
            seat={1}
            cards={revealAi ? state.players[1].hole : []}
            faceUp={revealAi}
            thinking={isAiThinking}
            handId={state.handId}
            reducedMotion={reducedMotion}
            winningCards={state.result?.winningCards}
          />

          <PotCluster state={state} />

          <CommunityBoard
            cards={state.board}
            handId={state.handId}
            winningCards={state.result?.winningCards}
            reducedMotion={reducedMotion}
          />

          <ChipStack
            seat={0}
            amount={state.players[0].stack}
          />

          <HoleCards
            seat={0}
            cards={state.players[0].hole}
            faceUp
            peeking={peekingCards}
            onTogglePeek={onTogglePeek}
            disabled={drawerOpen}
            handId={state.handId}
            reducedMotion={reducedMotion}
            winningCards={state.result?.winningCards}
          />

          <div className="rp-chip-flights" aria-hidden="true">
            {flights.map((flight) => (
              <span
                key={flight.id}
                className={`rp-flying-chip rp-flying-chip--${flight.seat}`}
                style={{ animationDelay: `${flight.delay}ms` }}
              />
            ))}
          </div>

          <DustCanvas reducedMotion={reducedMotion} />
        </div>
      </div>

      <div className="rp-photo-vignette" aria-hidden="true" />
    </div>
  );
}
```

The plate must be loaded through `import.meta.env.BASE_URL`. The existing `vite.config.ts` uses `base: './'`.

Verify the built asset resolves correctly when the site is served beneath `/social-rl-lab/`.

---

# 05 — Camera, light and atmosphere

## 5.1 Damped cursor parallax

The camera should suggest a seated player shifting their gaze.

Maximum displacement:

- Horizontal movement of ±8px.
- Vertical movement of ±8px.
- Horizontal tilt of ±0.4°.
- Vertical tilt of ±0.4°.

Use frame-rate-independent damping.

### `scene/useStageMotion.ts`

```tsx
import { useEffect, type RefObject } from 'react';

export function useStageMotion(
  ref: RefObject<HTMLDivElement | null>,
  disabled: boolean
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let frame = 0;
    let lastTime = 0;

    const paint = () => {
      el.style.setProperty('--rp-dx', `${x * -8}px`);
      el.style.setProperty('--rp-dy', `${y * -8}px`);
      el.style.setProperty('--rp-rx', `${y * 0.4}deg`);
      el.style.setProperty('--rp-ry', `${x * -0.4}deg`);
    };

    paint();

    if (
      disabled ||
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }

    const tick = (time: number) => {
      const dt = lastTime
        ? Math.min(time - lastTime, 50)
        : 16;

      lastTime = time;

      const damping = 1 - Math.exp(-dt / 155);

      x += (targetX - x) * damping;
      y += (targetY - y) * damping;

      paint();

      if (
        Math.abs(targetX - x) > 0.0005 ||
        Math.abs(targetY - y) > 0.0005
      ) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        lastTime = 0;
      }
    };

    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      targetX = Math.max(
        -1,
        Math.min(1, event.clientX / window.innerWidth * 2 - 1)
      );

      targetY = Math.max(
        -1,
        Math.min(1, event.clientY / window.innerHeight * 2 - 1)
      );

      schedule();
    };

    const reset = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
    };
  }, [ref, disabled]);
}
```

Avoid React state updates during pointer movement.

## 5.2 Vignette

The photograph already contains substantial environmental contrast. Preserve its detail.

```css
.rebel-world .rp-photo-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 8;
  background:
    radial-gradient(
      ellipse 82% 76% at 49% 48%,
      transparent 42%,
      rgba(24, 13, 6, 0.07) 68%,
      rgba(12, 7, 4, 0.38) 100%
    ),
    linear-gradient(
      to bottom,
      rgba(8, 6, 4, 0.19),
      transparent 17%,
      transparent 76%,
      rgba(10, 6, 3, 0.23)
    );
}
```

The central wood must remain warm and detailed.

Avoid global sepia filters, artificial film scratches and heavy contrast adjustment.

## 5.3 Lantern breathing

Add a restrained amber light wash over the table.

```css
.rebel-world .rp-lantern-light {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse 45% 53% at 40% 43%,
    rgba(255, 184, 100, 0.12),
    rgba(255, 163, 71, 0.035) 54%,
    transparent 82%
  );
  mix-blend-mode: screen;
  animation: rp-lantern-breathe 8.6s ease-in-out infinite;
}

@keyframes rp-lantern-breathe {
  0%, 100% { opacity: 0.38; }
  23% { opacity: 0.51; }
  47% { opacity: 0.42; }
  68% { opacity: 0.59; }
  84% { opacity: 0.46; }
}
```

The effect should be perceptible after watching for several seconds.

## 5.4 Dust motes

Implement `DustCanvas.tsx` as a transparent Canvas 2D overlay.

```tsx
interface DustCanvasProps {
  readonly reducedMotion: boolean;
}
```

Requirements:

| Parameter | Value |
|---|---|
| Desktop particle count | 32 |
| Compact-screen particle count | 16 |
| Particle radius | 0.35–1.35 CSS px |
| Particle color | `#FFE0AA` |
| Opacity | 0.035–0.18 |
| Upward velocity | 2–7 CSS px/s |
| Horizontal drift | ±3 CSS px/s |
| Device pixel ratio cap | 1.5 |
| Render cadence | 30fps |
| Highest density | Upper-left and middle lantern-lit area |
| Lowest density | Foreground player cards |

Implementation requirements:

- Initialize particles once per canvas mount.
- Use a `ResizeObserver` on the canvas parent.
- Use `requestAnimationFrame` and skip frames until 33ms have elapsed.
- Draw soft circular particles using `ctx.arc()`.
- Modulate opacity using a slow sine function with independent phases.
- Wrap particles at the canvas boundaries.
- Pause when the document becomes hidden.
- Pause when the game viewport is outside the visible page using `IntersectionObserver`.
- Disconnect observers and cancel animation frames on unmount.
- Skip canvas animation entirely under reduced motion.
- Never intercept pointer events.

```css
.rebel-world .rp-dust-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  mix-blend-mode: screen;
  opacity: 0.75;
}
```

---

# 06 — Vintage playing card system

## 6.1 Design language

Each card should resemble an individual printed object placed on the table.

Physical characteristics:

- Warm ivory paper.
- Slightly darkened edges.
- Fine engraved border.
- Visible fibers at close inspection.
- Small corner radius.
- Deep, restrained red inks.
- Charcoal black inks.
- A geometric Victorian card back with symmetrical indigo ornamentation.
- Clear corner indices readable at gameplay size.

Avoid pure white card stock and oversized floating suit icons.

## 6.2 Component contract

### `scene/VintageCard.tsx`

```tsx
import { useId } from 'react';
import {
  cardRank,
  cardSuit,
  RANK_CHARS,
  RANK_NAMES,
  SUIT_NAMES,
  type SuitIndex,
} from '../game/cards';
import type { Card } from '../game/types';

export interface VintageCardProps {
  readonly card: Card | null;
  readonly faceUp: boolean;
  readonly highlighted?: boolean;
  readonly className?: string;
}
```

Existing numeric card encoding:

```tsx
const rank = cardRank(card);
const suit = cardSuit(card);

const displayRank =
  RANK_CHARS[rank] === 'T' ? '10' : RANK_CHARS[rank];

const red = suit === 1 || suit === 2;
```

Never use truthiness to determine whether a card exists. Card `0` is a valid two of clubs.

## 6.3 SVG geometry

All cards use:

```tsx
viewBox="0 0 180 252"
```

This gives a 5:7 proportion.

| Feature | Specification |
|---|---|
| Outer bounds | `180 × 252` |
| Corner radius | `9` |
| Inner frame inset | `7` |
| Secondary hairline inset | `10` |
| Rank position | `x=21, y=34` |
| Corner pip center | `x=21, y=50` |
| Full-sized pip | `24–29` SVG units |
| Center badge | `x=90, y=126` |
| Bottom indices | Exact 180° rotation |

### Paper and ink

```tsx
const PAPER_LIGHT = '#F1E5C9';
const PAPER_DARK = '#E4D2AC';
const RED_INK = '#9A271F';
const BLACK_INK = '#1C1814';
const BACK_BLUE = '#243E63';
const BACK_INK = '#D8E1EE';
```

### SVG paper definition

Generate unique IDs with `useId()`.

```tsx
const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
```

```tsx
<defs>
  <radialGradient
    id={`${uid}-paper`}
    cx="45%"
    cy="35%"
    r="79%"
  >
    <stop offset="0%" stopColor="#F1E5C9" />
    <stop offset="72%" stopColor="#EDDEBE" />
    <stop offset="100%" stopColor="#E4D2AC" />
  </radialGradient>

  <filter
    id={`${uid}-grain`}
    x="0%"
    y="0%"
    width="100%"
    height="100%"
    colorInterpolationFilters="sRGB"
  >
    <feTurbulence
      type="fractalNoise"
      baseFrequency="0.85"
      numOctaves={3}
      seed={17}
      stitchTiles="stitch"
    />
    <feColorMatrix type="saturate" values="0" />
  </filter>

  <clipPath id={`${uid}-clip`}>
    <rect width="180" height="252" rx="9" />
  </clipPath>
</defs>

<rect
  x="0.75"
  y="0.75"
  width="178.5"
  height="250.5"
  rx="9"
  fill={`url(#${uid}-paper)`}
  stroke="#B8A37A"
  strokeWidth="1.5"
/>

<rect
  x="7"
  y="7"
  width="166"
  height="238"
  rx="5"
  fill="none"
  stroke="#846A43"
  strokeOpacity="0.44"
  strokeWidth="0.8"
/>

<rect
  width="180"
  height="252"
  filter={`url(#${uid}-grain)`}
  clipPath={`url(#${uid}-clip)`}
  opacity="0.055"
  style={{ mixBlendMode: 'multiply' }}
/>
```

Keep grain static. Never animate `feTurbulence`.

## 6.4 Custom engraved suit paths

Use the following original SVG paths.

```tsx
const SUIT_PATHS: Record<SuitIndex, string> = {
  // Clubs
  0: `
    M12 1.5
    C8.6 1.5 6.5 4.3 7.3 7.3
    C7.6 8.5 8.5 9.6 9.4 10.4
    C7.8 9.6 6.2 9.2 4.7 9.8
    C1.3 11.1 .7 15.1 2.9 17.5
    C5.1 20 9.1 19.2 10.9 16
    C10.7 19.2 9.5 21.2 7.6 22.5
    H16.4
    C14.5 21.2 13.3 19.2 13.1 16
    C14.9 19.2 18.9 20 21.1 17.5
    C23.3 15.1 22.7 11.1 19.3 9.8
    C17.8 9.2 16.2 9.6 14.6 10.4
    C15.5 9.6 16.4 8.5 16.7 7.3
    C17.5 4.3 15.4 1.5 12 1.5Z
  `,

  // Diamonds
  1: `
    M12 1
    C14.6 5 17.5 8.5 21 12
    C17.5 15.5 14.6 19 12 23
    C9.4 19 6.5 15.5 3 12
    C6.5 8.5 9.4 5 12 1Z
  `,

  // Hearts
  2: `
    M12 22
    C10.2 19.3 3.1 14 1.9 9.6
    C.8 5.2 3.7 1.9 7.3 2.1
    C9.6 2.2 11.1 3.7 12 5.3
    C12.9 3.7 14.4 2.2 16.7 2.1
    C20.3 1.9 23.2 5.2 22.1 9.6
    C20.9 14 13.8 19.3 12 22Z
  `,

  // Spades
  3: `
    M12 1
    C10.3 3.9 3.1 9 2 12.8
    C.8 16.7 3.6 19.6 7 19
    C8.8 18.7 10.1 17.3 10.9 15.5
    C10.8 18.8 9.6 21.1 7.4 22.5
    H16.6
    C14.4 21.1 13.2 18.8 13.1 15.5
    C13.9 17.3 15.2 18.7 17 19
    C20.4 19.6 23.2 16.7 22 12.8
    C20.9 9 13.7 3.9 12 1Z
  `,
};
```

Create a reusable pip renderer.

```tsx
function SuitPip({
  suit,
  x,
  y,
  size,
  inverted = false,
}: {
  suit: SuitIndex;
  x: number;
  y: number;
  size: number;
  inverted?: boolean;
}) {
  return (
    <g
      transform={`
        translate(${x} ${y})
        rotate(${inverted ? 180 : 0})
        scale(${size / 24})
        translate(-12 -12)
      `}
    >
      <path
        d={SUIT_PATHS[suit]}
        fill={suit === 1 || suit === 2 ? RED_INK : BLACK_INK}
      />
    </g>
  );
}
```

## 6.5 Corner indices

```tsx
<g fill={red ? RED_INK : BLACK_INK}>
  <text
    x="21"
    y="34"
    textAnchor="middle"
    fontFamily="Georgia, Playfair Display, Archivo, serif"
    fontWeight="700"
    fontSize={displayRank === '10' ? 24 : 29}
    letterSpacing="-1"
  >
    {displayRank}
  </text>

  <SuitPip suit={suit} x={21} y={50} size={18} />
</g>
```

Render the same group at the bottom using:

```tsx
transform="rotate(180 90 126)"
```

Georgia is the primary serif. Do not introduce external runtime font requests.

## 6.6 Accurate number-card pip layouts

Use these coordinates rather than a single oversized center suit for every card.

```tsx
type PipPosition = readonly [number, number];

const PIP_LAYOUTS: Record<number, readonly PipPosition[]> = {
  2: [[90, 58], [90, 194]],

  3: [[90, 58], [90, 126], [90, 194]],

  4: [[56, 58], [124, 58], [56, 194], [124, 194]],

  5: [
    [56, 58], [124, 58],
    [90, 126],
    [56, 194], [124, 194],
  ],

  6: [
    [56, 58], [124, 58],
    [56, 126], [124, 126],
    [56, 194], [124, 194],
  ],

  7: [
    [56, 58], [124, 58],
    [90, 92],
    [56, 126], [124, 126],
    [56, 194], [124, 194],
  ],

  8: [
    [56, 58], [124, 58],
    [90, 92],
    [56, 126], [124, 126],
    [90, 160],
    [56, 194], [124, 194],
  ],

  9: [
    [56, 54], [124, 54],
    [56, 102], [124, 102],
    [90, 126],
    [56, 150], [124, 150],
    [56, 198], [124, 198],
  ],

  10: [
    [56, 54], [124, 54],
    [90, 78],
    [56, 102], [124, 102],
    [56, 150], [124, 150],
    [90, 174],
    [56, 198], [124, 198],
  ],
};
```

```tsx
const number = rank + 2;

{PIP_LAYOUTS[number]?.map(([x, y], index) => (
  <SuitPip
    key={index}
    suit={suit}
    x={x}
    y={y}
    size={number >= 9 ? 23 : 27}
    inverted={y > 126}
  />
))}
```

## 6.7 Ace and court badges

Aces receive a large central engraved suit within nested ornamental medallions.

Jacks, Queens and Kings receive distinct heraldic badges.

| Rank | Motif |
|---|---|
| A | Oversized suit, radial engraving, double oval |
| J | Crossed sabers beneath an engraved letter |
| Q | Floral coronet with central gemstone |
| K | Tall three-point crown with engraved band |

Use these master shapes.

```tsx
const COURT_MOTIFS = {
  J: 'M65 96L114 148M115 96L66 148M60 103L73 91M107 91L120 103',
  Q: 'M61 116Q90 132 119 116L112 139H68ZM61 116L66 97L79 112L90 91L101 112L114 97L119 116Z',
  K: 'M59 101L75 115L90 88L105 115L121 101L113 138H67ZM67 130H113M71 144H109',
};
```

Surround court badges with:

```tsx
<ellipse
  cx="90"
  cy="126"
  rx="48"
  ry="69"
  fill="none"
  stroke="#967346"
  strokeWidth="1.4"
/>

<ellipse
  cx="90"
  cy="126"
  rx="43"
  ry="64"
  fill="none"
  stroke="#967346"
  strokeWidth="0.7"
  strokeDasharray="2 2"
/>
```

Add two small suit pips centered at `(90, 72)` and `(90, 180)`. Render the lower one inverted.

Use antique gold sparingly. The suit ink should remain the dominant color.

## 6.8 Indigo Victorian card back

The card back should have an ivory perimeter, a dense blue lattice, ornamental corner flourishes and a symmetrical central rosette.

```tsx
function CardBack({ uid }: { uid: string }) {
  return (
    <svg
      viewBox="0 0 180 252"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={`${uid}-lattice`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M8 0L16 8L8 16L0 8Z M4 8L8 4L12 8L8 12Z"
            fill="none"
            stroke="#D8E1EE"
            strokeWidth="0.75"
            opacity="0.69"
          />
          <circle cx="8" cy="8" r="0.9" fill="#D8E1EE" />
        </pattern>
      </defs>

      <rect width="180" height="252" rx="9" fill="#E8DCBF" />

      <rect
        x="6"
        y="6"
        width="168"
        height="240"
        rx="5"
        fill="#243E63"
      />

      <rect
        x="11"
        y="11"
        width="158"
        height="230"
        rx="3"
        fill={`url(#${uid}-lattice)`}
        stroke="#D8E1EE"
        strokeWidth="1.5"
      />

      <rect
        x="15"
        y="15"
        width="150"
        height="222"
        rx="2"
        fill="none"
        stroke="#D8E1EE"
        strokeWidth="0.7"
      />

      <g
        transform="translate(90 126)"
        fill="none"
        stroke="#D8E1EE"
      >
        <circle r="52" fill="#243E63" strokeWidth="1.5" />
        <circle r="47" strokeWidth="0.8" />
        <circle r="42" strokeDasharray="2 2" />

        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d="M0 -40C-15 -28 -13 -10 0 0C13 -10 15 -28 0 -40Z"
            transform={`rotate(${i * 22.5})`}
            strokeWidth="0.85"
          />
        ))}

        <circle r="12" fill="#243E63" />
        <path d="M0 -9L7 0L0 9L-7 0Z" fill="#D8E1EE" />
      </g>

      {[0, 180].map((angle) => (
        <g
          key={angle}
          transform={`rotate(${angle} 90 126)`}
          stroke="#D8E1EE"
          strokeWidth="1.15"
          fill="none"
        >
          <path d="M23 58V23H58Q34 29 34 44Q34 56 23 58Z" />
          <path d="M157 58V23H122Q146 29 146 44Q146 56 157 58Z" />
          <path d="M64 32Q90 14 116 32Q90 50 64 32Z" />
          <circle cx="90" cy="32" r="5" />
        </g>
      ))}
    </svg>
  );
}
```

## 6.9 CSS flipping architecture

Use nested transform layers.

```text
Card placement
└── Deal flight
    └── Hover and inspect transform
        └── Flip rotor
            ├── Front SVG
            └── Back SVG
```

Each transform has one responsibility. A deal animation must never overwrite a card's fan angle or flip rotation.

```tsx
export function VintageCard({
  card,
  faceUp,
  highlighted = false,
  className = '',
}: VintageCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const visible = faceUp && card !== null;

  const label = visible
    ? `${RANK_NAMES[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}`
    : 'Face-down card';

  return (
    <div
      className={`rp-vcard ${className}`}
      data-face-up={visible}
      data-winning={highlighted}
      role="img"
      aria-label={label}
    >
      <div className="rp-vcard__rotor">
        <div className="rp-vcard__side rp-vcard__front">
          {visible && <CardFace card={card} uid={uid} />}
        </div>

        <div className="rp-vcard__side rp-vcard__back">
          <CardBack uid={uid} />
        </div>
      </div>
    </div>
  );
}
```

Implement `CardFace` using the paper, index, pip and court definitions above.

```css
.rebel-world .rp-vcard {
  position: relative;
  width: 100%;
  aspect-ratio: 5 / 7;
  perspective: 900px;
  transform-style: preserve-3d;
}

.rebel-world .rp-vcard__rotor {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  transform: rotateY(180deg);
  transition: transform 480ms cubic-bezier(.22, .72, .18, 1);
}

.rebel-world .rp-vcard[data-face-up="true"] .rp-vcard__rotor {
  transform: rotateY(0deg);
}

.rebel-world .rp-vcard__side {
  position: absolute;
  inset: 0;
  border-radius: 5%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.rebel-world .rp-vcard__side svg {
  display: block;
  width: 100%;
  height: 100%;
}

.rebel-world .rp-vcard__front {
  transform: rotateY(0deg) translateZ(0.3px);
}

.rebel-world .rp-vcard__back {
  transform: rotateY(180deg) translateZ(0.3px);
}

.rebel-world .rp-vcard[data-winning="true"] {
  filter:
    drop-shadow(0 0 1px #F8D999)
    drop-shadow(0 0 7px rgba(224, 173, 83, 0.5));
}
```

### Critical privacy requirement

Never render hidden opponent ranks, suits, SVG faces, accessible labels or data attributes before `canRevealAiCards(state)` is true.

The opponent's cards remain face-down after a fold.

---

# 07 — Physical card interactions

## 7.1 Community board

### `scene/CommunityBoard.tsx`

```tsx
interface CommunityBoardProps {
  readonly cards: readonly Card[];
  readonly handId: number;
  readonly winningCards?: readonly Card[];
  readonly reducedMotion: boolean;
}
```

Render five stable slots.

```tsx
{Array.from({ length: 5 }, (_, index) => {
  const card = cards[index] ?? null;

  return (
    <div className="rp-board-slot" key={index}>
      {card !== null && (
        <div
          key={`${handId}-${index}-${card}`}
          className="rp-board-deal"
        >
          <VintageCard
            card={card}
            faceUp
            highlighted={winningCards?.includes(card)}
          />
        </div>
      )}
    </div>
  );
})}
```

```css
.rebel-world .rp-community-board {
  position: absolute;
  left: 50%;
  top: 51%;
  display: flex;
  gap: 0.72cqw;
  transform:
    translate(-50%, -50%)
    perspective(1100px)
    rotateX(42deg);
  transform-style: preserve-3d;
}

.rebel-world .rp-board-slot {
  position: relative;
  width: 6.35cqw;
  aspect-ratio: 5 / 7;
  border-radius: 5%;
  transform-style: preserve-3d;
}

.rebel-world .rp-board-slot:empty {
  border: 1px solid rgba(192, 151, 84, 0.23);
  box-shadow:
    inset 0 1px 2px rgba(31, 18, 8, 0.25),
    0 1px 0 rgba(250, 222, 167, 0.09);
}

.rebel-world .rp-board-deal {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  filter:
    drop-shadow(0 1px 1px rgba(24, 13, 5, 0.58))
    drop-shadow(2px 5px 4px rgba(24, 13, 5, 0.28));
}
```

The guides should feel lightly pressed into the plank surface. They should be barely visible before the flop.

### Deal timing

| Event | Delay | Travel | Flip |
|---|---:|---:|---:|
| First flop card | 0ms | 310ms | 390ms |
| Second flop card | 105ms | 310ms | 390ms |
| Third flop card | 210ms | 310ms | 390ms |
| Turn | 0ms | 340ms | 440ms |
| River | 0ms | 380ms | 480ms |

Start the flip at approximately 55% of the flight.

Use a CSS keyframe on the rotor for freshly mounted public cards, since a mounted `faceUp` card otherwise has no transition from its initial orientation.

```css
@keyframes rp-board-flip {
  0%, 25% { transform: rotateY(180deg); }
  70% { transform: rotateY(-7deg); }
  100% { transform: rotateY(0deg); }
}

@keyframes rp-board-arrive {
  0% {
    opacity: 0;
    transform:
      translate3d(var(--rp-flight-x), var(--rp-flight-y), 70px)
      rotateZ(-12deg)
      scale(.82);
  }
  12% { opacity: 1; }
  78% {
    transform: translate3d(0, 0, 4px) rotateZ(.8deg);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) rotateZ(0deg);
  }
}
```

Compute the source-to-destination displacement from the deck shoe and destination slot using bounding rectangles. Convert the screen displacement into the destination plane's coordinate system, including compensation for the board's X rotation.

Animate only newly revealed cards.

Existing flop cards must remain perfectly still when the turn or river arrives.

For an all-in runout where multiple streets arrive together, stagger all newly mounted cards in their actual board order.

## 7.2 Opponent hole cards

The photographs contain two seated people. The active opponent is the tan-coated figure.

The red-shirted figure remains environmental scenery. Do not create a second AI seat.

```css
.rebel-world .rp-hole--ai {
  position: absolute;
  left: 48%;
  top: 25%;
  display: flex;
  transform:
    translate(-50%, -50%)
    perspective(1100px)
    rotateX(54deg);
  transform-style: preserve-3d;
}

.rebel-world .rp-hole--ai .rp-hole__card {
  width: 4.55cqw;
  filter:
    drop-shadow(0 1px 1px rgba(19, 12, 6, .58))
    drop-shadow(2px 4px 3px rgba(19, 12, 6, .27));
}

.rebel-world .rp-hole--ai .rp-hole__card:first-child {
  transform: rotateZ(-4deg);
}

.rebel-world .rp-hole--ai .rp-hole__card:last-child {
  margin-left: -0.35cqw;
  transform: rotateZ(5deg);
}
```

### Thinking state

A restrained golden reflection moves across the card edges.

```css
.rebel-world .rp-hole--ai[data-thinking="true"]::after {
  content: "";
  position: absolute;
  inset: -5%;
  border-radius: 12%;
  pointer-events: none;
  box-shadow: 0 0 16px rgba(235, 184, 94, .3);
  animation: rp-ai-think 2.4s ease-in-out infinite;
}

@keyframes rp-ai-think {
  0%, 100% { opacity: .22; }
  50% { opacity: .72; }
}
```

### Showdown

When `canRevealAiCards(state)` changes to `true`:

1. Lift the pair 5px.
2. Rotate the first card over 560ms.
3. Begin the second flip 125ms later.
4. Settle both onto the wood.
5. Highlight cards included in `state.result?.winningCards`.

Preserve stable slot keys across the face-down to face-up transition.

Do not remount opponent cards when revealing them.

## 7.3 Player hole cards

The player's cards are the primary interactive objects.

```css
.rebel-world .rp-hole--visitor {
  position: absolute;
  left: 48%;
  top: 79%;
  display: flex;
  align-items: flex-end;
  pointer-events: auto;
  transform:
    translate(-50%, -50%)
    perspective(1100px)
    rotateX(23deg);
  transform-style: preserve-3d;
  transform-origin: center bottom;
  transition:
    top 420ms cubic-bezier(.2, .8, .2, 1),
    transform 420ms cubic-bezier(.2, .8, .2, 1);
}

.rebel-world .rp-hole--visitor .rp-hole__card {
  position: relative;
  width: 10.35cqw;
  transform-origin: 50% 91%;
  transform-style: preserve-3d;
  transition: transform 260ms cubic-bezier(.2, .8, .2, 1);
}

.rebel-world .rp-hole--visitor .rp-hole__card:first-child {
  transform: rotateZ(-5deg);
}

.rebel-world .rp-hole--visitor .rp-hole__card:last-child {
  margin-left: -1.7cqw;
  transform: rotateZ(5deg);
}

.rebel-world .rp-hole__surface {
  transform-style: preserve-3d;
  transition:
    transform 210ms cubic-bezier(.22, .8, .28, 1),
    filter 210ms ease;
  filter:
    drop-shadow(0 1px 1px rgba(22, 13, 7, .75))
    drop-shadow(1px 4px 3px rgba(22, 13, 7, .42))
    drop-shadow(4px 11px 9px rgba(22, 13, 7, .23));
}
```

### Hover behavior

When hovering over either card:

- Lift both cards 8px.
- Lift the targeted card another 6px.
- Tilt the targeted card toward the pointer.
- Limit additional rotation to ±4°.
- Increase the contact-shadow spread.
- Increase the brightness by a maximum of 3%.

```css
@media (hover: hover) and (pointer: fine) {
  .rebel-world .rp-hole--visitor:hover .rp-hole__surface {
    transform: translateY(-8px);
  }

  .rebel-world .rp-hole--visitor .rp-hole__card:hover .rp-hole__surface {
    transform:
      translateY(-14px)
      rotateX(var(--rp-card-rx, 0deg))
      rotateY(var(--rp-card-ry, 0deg));
    filter:
      brightness(1.03)
      drop-shadow(0 2px 2px rgba(22, 13, 7, .48))
      drop-shadow(5px 17px 12px rgba(22, 13, 7, .32));
  }
}
```

Calculate pointer tilt using the untransformed card wrapper.

```tsx
const rect = event.currentTarget.getBoundingClientRect();

const x = (event.clientX - rect.left) / rect.width - 0.5;
const y = (event.clientY - rect.top) / rect.height - 0.5;

event.currentTarget.style.setProperty(
  '--rp-card-rx',
  `${Math.max(-4, Math.min(4, -y * 8))}deg`
);

event.currentTarget.style.setProperty(
  '--rp-card-ry',
  `${Math.max(-4, Math.min(4, x * 8))}deg`
);
```

Reset custom properties to `0deg` on pointer leave.

## 7.4 Peek / Inspect mode

Clicking or tapping the player's cards toggles the same `peekingCards` state used by the dock's Peek button.

Use a native button for the interactive card group.

```tsx
<button
  type="button"
  className="rp-hole rp-hole--visitor"
  aria-label={peeking ? 'Lower your cards' : 'Inspect your cards'}
  aria-pressed={peeking}
  disabled={disabled}
  data-peeking={peeking}
  onClick={onTogglePeek}
>
  {/* Individual card placement and motion wrappers */}
</button>
```

Reset native button appearance.

```css
.rebel-world button.rp-hole--visitor {
  appearance: none;
  background: transparent;
  padding: 0;
  border: 0;
  cursor: pointer;
  color: inherit;
  -webkit-tap-highlight-color: transparent;
}

.rebel-world .rp-hole--visitor[data-peeking="true"] {
  top: 73%;
  transform:
    translate(-50%, -50%)
    perspective(1100px)
    rotateX(5deg)
    scale(1.16);
  z-index: 7;
}

.rebel-world .rp-hole--visitor[data-peeking="true"]
.rp-hole__surface {
  filter:
    drop-shadow(0 0 2px rgba(255, 222, 160, .68))
    drop-shadow(0 7px 8px rgba(26, 14, 7, .32))
    drop-shadow(6px 24px 19px rgba(26, 14, 7, .34));
}

.rebel-world .rp-hole--visitor:focus-visible {
  outline: 2px solid #EDC77F;
  outline-offset: 9px;
  border-radius: 8px;
}
```

Interaction rules:

- One click raises the cards.
- A second click lowers them.
- Enter and Space work through native button behavior.
- Escape lowers inspected cards before exiting the world.
- Opening Strategy lowers the cards.
- Starting a new hand lowers the cards.
- Resetting stacks lowers the cards.
- Inspect mode never blocks the community board or betting dock.
- Inspect mode does not pause game logic or solver activity.

## 7.5 Hole-card deal flight

The deck shoe is a small face-down stack at `(26%, 42%)`.

Create the impression of several cards using layered shadows beneath one indigo card back.

```css
.rebel-world .rp-deck-shoe {
  position: absolute;
  left: 26%;
  top: 42%;
  width: 4.5cqw;
  transform:
    translate(-50%, -50%)
    perspective(1050px)
    rotateX(48deg)
    rotateZ(-9deg);
  border-radius: 5%;
  box-shadow:
    0 1px #D4C4A6,
    0 3px #BCA786,
    0 5px #E0D1B1,
    0 7px #B4A182,
    2px 11px 6px rgba(15, 8, 4, .4);
}
```

Deal the four hole cards in an alternating seat sequence consistent with `state.button`.

| Card | Delay | Duration |
|---|---:|---:|
| First recipient | 0ms | 360ms |
| Second recipient | 105ms | 410ms |
| Third recipient | 210ms | 360ms |
| Fourth recipient | 315ms | 410ms |

Player cards flip during their final approach. Opponent cards stay face-down.

Use the Web Animations API for travel from the measured deck position to the destination. Cancel outstanding flights on hand change or unmount.

The game must remain responsive while dealing.

---

# 08 — Ceramic chip system

## 8.1 Material specification

Chips should feel like physical ceramic counters with painted edge inserts, worn rims and shallow engraved centers.

| Denomination | Body | Insert | Edge |
|---|---|---|---|
| 50 | `#84332D` | `#E7D5B1` | `#4D1D19` |
| 100 | `#285442` | `#E7D5B1` | `#173328` |
| 500 | `#B88C42` | `#2C2117` | `#775426` |

These are visual denominations within the existing 10,000-chip stack.

The numeric seat plate remains authoritative.

## 8.2 Original SVG chip face

```tsx
interface ChipFaceProps {
  readonly denomination: 50 | 100 | 500;
}

const CHIP_COLORS = {
  50: ['#84332D', '#E7D5B1', '#4D1D19'],
  100: ['#285442', '#E7D5B1', '#173328'],
  500: ['#B88C42', '#2C2117', '#775426'],
} as const;

export function ChipFace({ denomination }: ChipFaceProps) {
  const [body, insert, edge] = CHIP_COLORS[denomination];

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={edge} />
      <circle cx="50" cy="50" r="46" fill={body} />

      {Array.from({ length: 8 }, (_, index) => (
        <path
          key={index}
          d="M43 4Q50 2 57 4L55 17Q50 15 45 17Z"
          transform={`rotate(${index * 45} 50 50)`}
          fill={insert}
        />
      ))}

      <circle
        cx="50"
        cy="50"
        r="32"
        fill="none"
        stroke={insert}
        strokeWidth="1.6"
      />

      <circle
        cx="50"
        cy="50"
        r="28"
        fill="none"
        stroke={insert}
        strokeWidth="0.9"
        strokeDasharray="1.5 2"
      />

      <circle
        cx="50"
        cy="50"
        r="21"
        fill={insert}
        opacity="0.94"
      />

      <text
        x="50"
        y="56"
        fontFamily="Georgia, serif"
        fontWeight="700"
        fontSize="18"
        textAnchor="middle"
        fill={denomination === 500 ? body : edge}
      >
        {denomination}
      </text>

      <path
        d="M11 30Q28 1 61 5"
        stroke="#FFF1C8"
        strokeOpacity=".36"
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
}
```

## 8.3 Stack construction

```tsx
interface ChipStackProps {
  readonly seat: 0 | 1;
  readonly amount: number;
}
```

Build stacks using a wrapper containing multiple absolutely positioned ceramic discs.

Each disc receives:

- A striped cylindrical side wall.
- A perspective-compressed top face.
- A consistent thickness.
- A subtle deterministic rotation.
- A contact shadow underneath the entire stack.

Do not rotate the complete stack into a flattened pile. Apply perspective to the individual disc faces while keeping stack height vertical.

```css
.rebel-world .rp-chip-stack {
  position: absolute;
  width: var(--rp-chip-size);
  height: var(--rp-chip-size);
  pointer-events: none;
}

.rebel-world .rp-chip-disc {
  position: absolute;
  inset: 0;
  transform: translateY(calc(var(--rp-layer) * -0.18cqw));
}

.rebel-world .rp-chip-disc__side {
  position: absolute;
  inset: 21% 1% 11%;
  border-radius: 50%;
  background: repeating-linear-gradient(
    90deg,
    var(--rp-chip-edge) 0% 13%,
    var(--rp-chip-insert) 13% 20%,
    var(--rp-chip-edge) 20% 33%
  );
  box-shadow: 0 1px 1px rgba(15, 8, 3, .48);
}

.rebel-world .rp-chip-disc__face {
  position: absolute;
  inset: 0;
  transform:
    perspective(700px)
    rotateX(var(--rp-chip-tilt))
    rotateZ(var(--rp-chip-turn));
}

.rebel-world .rp-chip-disc__face svg {
  display: block;
  width: 100%;
  height: 100%;
}

.rebel-world .rp-chip-stack::before {
  content: "";
  position: absolute;
  inset: 35% -12% 5%;
  border-radius: 50%;
  background: rgba(22, 12, 5, .47);
  filter: blur(4px);
  transform: translate(5%, 13%);
}
```

### Stack density

Use a maximum of three main piles per seat.

| Stack amount | Visual density |
|---|---|
| 0 | No chips |
| 1–499 | One shallow pile |
| 500–2,499 | Two small piles |
| 2,500–5,999 | Three medium piles |
| 6,000–10,000 | Three substantial piles |
| Above 10,000 | Taller piles plus one loose disc |

Limit the maximum visible discs per pile to 12.

Use this deterministic height formula:

```tsx
const visibleCount = amount <= 0
  ? 0
  : Math.min(36, Math.max(1, Math.round(Math.sqrt(amount) * 0.27)));
```

Distribute discs across piles according to the selected density. Use a stable per-disc rotation such as `(index * 17 + seat * 31) % 45`.

The decorative pile is a compressed visual representation. Do not claim that every rendered disc sums to the exact stack.

### Placement

```css
.rebel-world .rp-chip-cluster--visitor {
  position: absolute;
  left: 73%;
  top: 73%;
  width: 9.5cqw;
  height: 6cqw;
  transform: translate(-50%, -50%);
  --rp-chip-size: 3.2cqw;
  --rp-chip-tilt: 42deg;
}

.rebel-world .rp-chip-cluster--ai {
  position: absolute;
  left: 34%;
  top: 26%;
  width: 7cqw;
  height: 4.5cqw;
  transform: translate(-50%, -50%);
  --rp-chip-size: 2.4cqw;
  --rp-chip-tilt: 57deg;
}
```

Use asymmetric pile centers within each cluster:

```text
Pile A  20% X, 58% Y
Pile B  48% X, 28% Y
Pile C  76% X, 64% Y
```

The middle pile sits slightly farther away.

## 8.4 Pot cluster and plaque

### `scene/PotCluster.tsx`

```tsx
interface PotClusterProps {
  readonly state: GameState;
}
```

Use:

```tsx
const pot = state.result?.potAwarded ?? selectPot(state);
```

The pot label should distinguish an awarded pot from a live pot.

```tsx
<div className="rp-pot-plaque" aria-live="polite">
  <span className="rp-pot-plaque__caption">
    {state.result ? 'AWARDED' : 'POT'}
  </span>

  <strong>{formatBb(pot).toUpperCase()}</strong>

  <span className="rp-pot-plaque__amount">
    ${formatChips(pot)}
  </span>
</div>
```

The `$` treatment is a visual convention for the simulated game. The existing model stores integer chips and has no real-money conversion. Retain chip units in the sizing input and research experience. If a currency denomination would imply an unsupported conversion, display `CHIPS` in the plaque instead.

```css
.rebel-world .rp-pot-plaque {
  position: absolute;
  left: 54.3%;
  top: 36.5%;
  transform: translate(-50%, -50%);
  display: grid;
  justify-items: center;
  gap: 1px;
  padding: 5px 11px 6px;
  min-width: 7.2cqw;
  max-width: 9.5cqw;
  background:
    linear-gradient(150deg, #35271B, #1B140F);
  color: #EDDAB3;
  border: 1px solid #A47D43;
  border-radius: 4px;
  box-shadow:
    inset 0 0 0 2px #21170F,
    inset 0 0 0 3px rgba(199, 160, 96, .24),
    1px 3px 5px rgba(16, 9, 4, .35);
  font-variant-numeric: tabular-nums;
}

.rebel-world .rp-pot-plaque__caption {
  font: 600 9px var(--rp-font-ui);
  color: #C6A365;
  letter-spacing: .17em;
}

.rebel-world .rp-pot-plaque strong {
  font: 700 clamp(13px, 1.1cqw, 19px) Georgia, serif;
}

.rebel-world .rp-pot-plaque__amount {
  font: 10px var(--rp-font-mono);
  color: #CCB997;
}
```

Avoid a duplicate pot display in the action panel or top-right HUD.

## 8.5 Chip-slide animation

Every successful bet, call or raise must produce a short physical chip movement from the correct seat toward the pot.

Use `state.history` through `selectActionEvents(state)`.

```tsx
interface ChipFlight {
  readonly id: string;
  readonly seat: 0 | 1;
  readonly delay: number;
}
```

### `scene/useChipFlights.ts`

```tsx
import { useEffect, useRef, useState } from 'react';
import { selectActionEvents } from '../game/selectors';
import type { GameState } from '../game/types';

export function useChipFlights(
  state: GameState,
  reducedMotion: boolean
) {
  const [flights, setFlights] = useState<ChipFlight[]>([]);

  const cursor = useRef({
    handId: state.handId,
    count: selectActionEvents(state).length,
  });

  const timers = useRef(new Set<number>());

  useEffect(() => {
    const actions = selectActionEvents(state);
    const previous = cursor.current;

    const reset =
      previous.handId !== state.handId ||
      actions.length < previous.count;

    cursor.current = {
      handId: state.handId,
      count: actions.length,
    };

    if (reset || reducedMotion) {
      timers.current.forEach(window.clearTimeout);
      timers.current.clear();
      setFlights([]);
      return;
    }

    const batch: ChipFlight[] = [];

    actions.slice(previous.count).forEach((event, index) => {
      if (
        event.amount <= 0 ||
        !['bet', 'raise', 'call'].includes(event.action)
      ) {
        return;
      }

      const count = Math.min(
        4,
        Math.max(1, Math.ceil(event.amount / 500))
      );

      for (let i = 0; i < count; i++) {
        batch.push({
          id: `${state.handId}-${previous.count + index}-${i}`,
          seat: event.seat,
          delay: index * 115 + i * 42,
        });
      }
    });

    if (!batch.length) return;

    setFlights((current) => [...current, ...batch]);

    const ids = new Set(batch.map((flight) => flight.id));

    const timer = window.setTimeout(() => {
      setFlights((current) =>
        current.filter((flight) => !ids.has(flight.id))
      );

      timers.current.delete(timer);
    }, 650 + Math.max(...batch.map((flight) => flight.delay)));

    timers.current.add(timer);
  }, [state, reducedMotion]);

  useEffect(() => {
    const current = timers.current;

    return () => {
      current.forEach(window.clearTimeout);
      current.clear();
    };
  }, []);

  return flights;
}
```

Render each moving disc using `ChipFace` or its equivalent ceramic CSS surface inside the `.rp-flying-chip` wrapper.

```css
.rebel-world .rp-chip-flights {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.rebel-world .rp-flying-chip {
  position: absolute;
  width: 2.5cqw;
  aspect-ratio: 1;
  animation: rp-chip-slide 470ms cubic-bezier(.19, .72, .24, 1) both;
}

.rebel-world .rp-flying-chip--0 {
  --rp-from-x: 73%;
  --rp-from-y: 73%;
}

.rebel-world .rp-flying-chip--1 {
  --rp-from-x: 34%;
  --rp-from-y: 26%;
}

@keyframes rp-chip-slide {
  0% {
    left: var(--rp-from-x);
    top: var(--rp-from-y);
    opacity: 0;
    transform: translate(-50%, -50%) rotateX(45deg) rotateZ(0);
  }
  12% { opacity: 1; }
  82% {
    left: 45.8%;
    top: 36.2%;
    opacity: 1;
    transform: translate(-50%, -50%) rotateX(49deg) rotateZ(118deg);
  }
  100% {
    left: 45.3%;
    top: 36.5%;
    opacity: 0;
    transform: translate(-50%, -50%) rotateX(49deg) rotateZ(127deg);
  }
}
```

A final call that immediately settles a hand must still generate a chip flight. The history event is the source of truth.

Checks and folds produce no chip flight.

---

# 09 — Western visual identity

## 9.1 Color palette

Retain the original `tokens.css` variables for research and Strategy.

Add a new scoped palette.

```css
.rebel-world {
  --rp-west-ink: #1C1510;
  --rp-west-espresso: #241A13;
  --rp-west-walnut: #38271C;
  --rp-west-leather: #493122;
  --rp-west-oxblood: #662A24;
  --rp-west-oxblood-light: #8C4035;

  --rp-west-brass: #B78C4E;
  --rp-west-brass-light: #DFC089;
  --rp-west-gold: #D5A65A;
  --rp-west-gold-light: #EDCA87;
  --rp-west-gold-dark: #93652F;

  --rp-west-paper: #F1E5C9;
  --rp-west-paper-muted: #C9B798;
  --rp-west-rule: rgba(208, 165, 97, .46);
  --rp-west-focus: #F5D79A;

  --rp-west-serif: Georgia, 'Playfair Display', 'Archivo', serif;
  --rp-west-ease: cubic-bezier(.22, .78, .24, 1);

  --rp-west-shadow:
    0 2px 3px rgba(10, 6, 3, .44),
    0 7px 18px rgba(10, 6, 3, .22);
}
```

### Typography hierarchy

| Element | Typeface | Size | Weight |
|---|---|---:|---:|
| World title | Georgia | 16px | 700 |
| Main action | Georgia | 16px | 700 |
| Action amount | IBM Plex Mono | 12px | 500 |
| Seat name | Inter | 11px | 600 |
| Seat stack | Georgia | 19px | 700 |
| Pot value | Georgia | 15–19px | 700 |
| Metadata | IBM Plex Mono | 10–11px | 500 |
| Preset | Inter | 12px | 600 |
| Navigation | Inter | 13px | 500 |
| Result | Georgia | 21px | 700 |

Avoid excessive uppercase lettering. Use uppercase for small engraved captions only.

---

# 10 — Original SVG icon suite

Create `ui/PokerIcon.tsx`.

Every icon uses the same geometry, stroke hierarchy and rounded engraved line treatment.

No icon library dependency.

```tsx
import type { ReactNode } from 'react';

const icons = {
  desktop: (
    <>
      <path d="M17 10H3M9 4L3 10L9 16" />
      <path d="M15 5H17V15H15" />
    </>
  ),

  fold: (
    <>
      <rect
        x="3.2"
        y="3.5"
        width="8.5"
        height="12"
        rx="1.2"
        transform="rotate(-13 7.45 9.5)"
      />
      <path d="M10 4L15.8 5.2Q17 5.5 16.7 6.8L14.9 15.7Q14.6 17 13.3 16.7L9 15.8" />
      <path d="M6.6 7.3L12.8 13.5M12.8 7.3L6.6 13.5" />
    </>
  ),

  check: (
    <>
      <path d="M3 10.3L7.5 14.5L16.7 5.4" />
      <path d="M3 17H17" />
      <path d="M5 4V6M9 2.5V5" />
    </>
  ),

  call: (
    <>
      <ellipse cx="10" cy="6.2" rx="6.7" ry="3.1" />
      <path d="M3.3 6.2V10Q3.3 13.1 10 13.1T16.7 10V6.2" />
      <path d="M3.3 10V13.5Q3.3 16.6 10 16.6T16.7 13.5V10" />
      <path d="M7 9V12M13 9V12M7 13V16M13 13V16" />
    </>
  ),

  raise: (
    <>
      <ellipse cx="7.5" cy="10.5" rx="5.2" ry="2.4" />
      <path d="M2.3 10.5V14.6Q2.3 17 7.5 17T12.7 14.6V10.5" />
      <path d="M5.5 13V16.5M9.5 13V16.5" />
      <path d="M14.5 11V2.8M11.3 6L14.5 2.8L17.7 6" />
    </>
  ),

  peek: (
    <>
      <path d="M2 10Q5.3 5.3 10 5.3T18 10Q14.7 14.7 10 14.7T2 10Z" />
      <circle cx="10" cy="10" r="2.3" />
      <path d="M4 5V3H8M12 17H16V15" />
    </>
  ),

  lower: (
    <>
      <path d="M3 7Q6 10 10 10T17 7" />
      <path d="M5 9L3.5 11M10 10V13M15 9L16.5 11" />
      <path d="M6 15H14" />
    </>
  ),

  deal: (
    <>
      <rect x="6.5" y="3" width="7" height="12" rx="1.1" />
      <path d="M6.5 5L3.4 6Q2.3 6.3 2.7 7.5L5.2 16Q5.6 17.2 6.8 16.8L10 15.7" />
      <path d="M13.5 5L16.6 6Q17.7 6.3 17.3 7.5L14.8 16Q14.4 17.2 13.2 16.8L10 15.7" />
      <path d="M10 6.2L11.7 8.5L10 10.8L8.3 8.5Z" />
    </>
  ),

  research: (
    <>
      <path d="M10 5Q6.8 2.5 2.5 3.5V15Q6.5 14 10 16.5Q13.5 14 17.5 15V3.5Q13.2 2.5 10 5Z" />
      <path d="M10 5V16.5M5 7H7.4M5 10H7.4M12.6 7H15M12.6 10H15" />
    </>
  ),

  strategy: (
    <>
      <rect x="2.5" y="2.5" width="15" height="15" rx="1.6" />
      <path d="M7.5 2.5V17.5M12.5 2.5V17.5M2.5 7.5H17.5M2.5 12.5H17.5" />
      <rect
        x="8.3"
        y="8.3"
        width="3.4"
        height="3.4"
        rx=".4"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="13.3"
        y="3.3"
        width="3.4"
        height="3.4"
        rx=".4"
        fill="currentColor"
        stroke="none"
        opacity=".55"
      />
    </>
  ),

  history: (
    <>
      <path d="M5 3H15Q16 3 16 4V17L13 15.5L10 17L7 15.5L4 17V4Q4 3 5 3Z" />
      <path d="M7 6.5H13M7 9.5H13M7 12.5H11" />
    </>
  ),

  close: (
    <>
      <path d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" />
    </>
  ),

  rebuy: (
    <>
      <ellipse cx="8" cy="7" rx="5.5" ry="2.6" />
      <path d="M2.5 7V12Q2.5 14.6 8 14.6H9.5" />
      <path d="M13.5 7V9M12 14H18M15 11V17" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type PokerIconName = keyof typeof icons;

interface PokerIconProps {
  readonly name: PokerIconName;
  readonly size?: number;
  readonly className?: string;
}

export function PokerIcon({
  name,
  size = 20,
  className,
}: PokerIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {icons[name]}
    </svg>
  );
}
```

### Icon sizing

- Main decision buttons use 20px.
- Peek and Hand Log use 17px.
- Navigation uses 18px.
- Result CTAs use 20px.
- Icons inherit the button's text color.

---

# 11 — Action dock

## 11.1 Composition

The dock sits against the lower-right edge, separate from the player's cards.

```text
                         [ Peek ] [ Hand Log ]

                         ┌───────────────────────────────┐
                         │ YOUR TURN             FLOP    │
                         │                               │
                         │ Raise to   [  450 ]   4.50 BB │
                         │ ───────────◉────────────────  │
                         │ [ 1/3 ] [ 1/2 ] [ Pot ] [All-In]│
                         │                               │
                         │ [ Fold ] [ Call ] [ Raise to ]│
                         │            100        450     │
                         └───────────────────────────────┘
```

Use the available legal actions. Never manufacture a betting option.

### Desktop dimensions

| Viewport | Dock width | Right inset | Bottom inset |
|---|---:|---:|---:|
| 1280×720 | 352px | 18px | 18px |
| 1440×900 | 386px | 24px | 24px |
| 1920×1080 | 420px | 32px | 30px |

```css
.rebel-world .rp-hud__corner-right {
  position: absolute;
  right: clamp(18px, 1.67vw, 32px);
  bottom: clamp(18px, 2.67svh, 30px);
  width: clamp(352px, 26.8vw, 420px);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  pointer-events: auto;
}

.rebel-world .rp-action-panel,
.rebel-world .rp-result-panel {
  position: relative;
  padding: 12px;
  border: 1px solid var(--rp-west-rule);
  border-radius: 8px;
  background:
    linear-gradient(
      135deg,
      rgba(65, 44, 29, .96),
      rgba(29, 20, 14, .97)
    );
  box-shadow:
    inset 0 1px rgba(255, 226, 172, .1),
    inset 0 0 0 3px rgba(25, 16, 9, .35),
    var(--rp-west-shadow);
  color: var(--rp-west-paper);
}
```

Keep the maximum dock height around 216px at 1280×720.

The player chip cluster at 73% X, 73% Y must remain visible. If measured overlap occurs, shift the physical visitor chip cluster to 69% X, 68% Y at that breakpoint, retaining the same stage coordinate system.

## 11.2 Button material

All major buttons should have a beveled upper edge, an engraved inner rule, a shallow lower extrusion and a deliberate pressed state.

```css
.rebel-world .rp-action-panel .rp-btn,
.rebel-world .rp-result-panel .rp-btn,
.rebel-world .rp-west-btn {
  --button-top: #493426;
  --button-bottom: #2D2017;
  --button-edge: #86613B;
  --button-text: #F1E5C9;
  --button-depth: #160F0A;

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 48px;
  padding: 8px 12px;
  border: 1px solid var(--button-edge);
  border-radius: 5px;
  background:
    linear-gradient(180deg, var(--button-top), var(--button-bottom));
  color: var(--button-text);
  box-shadow:
    inset 0 1px rgba(255, 242, 206, .2),
    inset 0 0 0 2px rgba(20, 12, 5, .13),
    0 3px 0 var(--button-depth),
    0 5px 8px rgba(10, 6, 3, .23);
  font: 700 16px var(--rp-west-serif);
  cursor: pointer;
  isolation: isolate;
  transition:
    transform 130ms var(--rp-west-ease),
    box-shadow 130ms var(--rp-west-ease),
    filter 130ms ease,
    border-color 130ms ease;
}

.rebel-world .rp-action-panel .rp-btn--danger {
  --button-top: #65332B;
  --button-bottom: #40211D;
  --button-edge: #9B5C49;
  --button-text: #F0D5C1;
  --button-depth: #291410;
}

.rebel-world .rp-action-panel .rp-btn--secondary,
.rebel-world .rp-result-panel .rp-btn--secondary {
  --button-top: #59412B;
  --button-bottom: #342419;
  --button-edge: #B38A51;
  --button-text: #F1D8A8;
  --button-depth: #21150E;
}

.rebel-world .rp-action-panel .rp-btn--primary,
.rebel-world .rp-result-panel .rp-btn--primary {
  --button-top: #E8C17D;
  --button-bottom: #BC883E;
  --button-edge: #F0CD8C;
  --button-text: #28190D;
  --button-depth: #70451E;
}
```

### Every interaction state

```css
@media (hover: hover) {
  .rebel-world .rp-action-panel .rp-btn:hover:not(:disabled),
  .rebel-world .rp-result-panel .rp-btn:hover:not(:disabled),
  .rebel-world .rp-west-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    filter: brightness(1.09);
    border-color: #E5BE7B;
  }
}

.rebel-world .rp-action-panel .rp-btn:active:not(:disabled),
.rebel-world .rp-result-panel .rp-btn:active:not(:disabled),
.rebel-world .rp-west-btn:active:not(:disabled) {
  transform: translateY(2px);
  filter: brightness(.94);
  box-shadow:
    inset 0 2px 3px rgba(22, 12, 5, .32),
    0 1px 0 var(--button-depth);
}

.rebel-world .rp-action-panel .rp-btn:focus-visible,
.rebel-world .rp-result-panel .rp-btn:focus-visible,
.rebel-world .rp-west-btn:focus-visible {
  outline: 2px solid var(--rp-west-focus);
  outline-offset: 4px;
}

.rebel-world .rp-action-panel .rp-btn:disabled,
.rebel-world .rp-result-panel .rp-btn:disabled,
.rebel-world .rp-west-btn:disabled {
  cursor: default;
  filter: saturate(.38);
  opacity: .54;
  transform: none;
  box-shadow: inset 0 1px rgba(255, 241, 210, .08);
}

.rebel-world .rp-west-btn[aria-pressed="true"],
.rebel-world .rp-west-btn[aria-expanded="true"] {
  border-color: #DBB16B;
  background: linear-gradient(#543B24, #382512);
  color: #F4D79D;
  box-shadow:
    inset 0 0 0 2px rgba(199, 151, 73, .18),
    inset 0 2px 5px rgba(17, 9, 3, .25);
}
```

## 11.3 `ActionPanel.tsx` behavior

Preserve the existing component contract.

```tsx
interface ActionPanelProps {
  readonly state: GameState;
  readonly isAiThinking: boolean;
  readonly onAction: (action: PlayerAction) => boolean;
}
```

The legal action object and its presets should remain stable while the visitor changes slider values.

The existing effect depends on `legal.presets`. Since the selector can return a fresh array, this can reset the visitor's selected amount during rendering.

Use:

```tsx
const legal = useMemo(
  () => selectLegalActions(state),
  [state]
);

const yourTurn = isVisitorTurn(state);
const canWager = legal.canBet || legal.canRaise;

const defaultWager =
  legal.presets.find((preset) => preset.key === 'half')?.raiseTo
  ?? legal.minRaiseTo;

const [wagerTarget, setWagerTarget] = useState(defaultWager);

useEffect(() => {
  if (canWager) {
    setWagerTarget(defaultWager);
  }
}, [
  state.handId,
  state.revision,
  canWager,
  defaultWager,
]);
```

Retain the submission guard.

```tsx
const [submittedRevision, setSubmittedRevision] = useState(-1);

const controlsDisabled =
  !yourTurn ||
  isAiThinking ||
  submittedRevision === state.revision;

const submit = (action: PlayerAction) => {
  if (controlsDisabled) return;

  if (onAction(action)) {
    setSubmittedRevision(state.revision);
  }
};
```

Reset the submission guard when a new hand begins, including a stack reset that returns to hand ID 1.

```tsx
const clampedWager = Math.max(
  legal.minRaiseTo,
  Math.min(legal.maxRaiseTo, wagerTarget)
);
```

### Action mapping

| Legal condition | Label | Icon | Callback |
|---|---|---|---|
| `legal.canFold` | Fold | `fold` | `{ type: 'fold' }` |
| `legal.canCheck` | Check | `check` | `{ type: 'check' }` |
| `legal.canCall` | Call | `call` | `{ type: 'call' }` |
| `legal.canBet` | Bet | `raise` | `{ type: 'bet', raiseTo: clampedWager }` |
| `legal.canRaise` | Raise to | `raise` | `{ type: 'raise', raiseTo: clampedWager }` |

### Example decision button

```tsx
<button
  type="button"
  className="rp-btn rp-btn--primary"
  disabled={controlsDisabled}
  onClick={() =>
    submit({
      type: legal.canBet ? 'bet' : 'raise',
      raiseTo: clampedWager,
    })
  }
>
  <PokerIcon name="raise" />

  <span className="rp-action-label">
    <span>
      {clampedWager === legal.maxRaiseTo
        ? 'All-In'
        : legal.canBet
          ? 'Bet'
          : 'Raise to'}
    </span>

    <small>{formatChips(clampedWager)}</small>
  </span>
</button>
```

```css
.rebel-world .rp-action-panel__buttons {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 8px;
}

.rebel-world .rp-action-label {
  display: grid;
  justify-items: start;
  line-height: 1.12;
  white-space: nowrap;
}

.rebel-world .rp-action-label small {
  font: 500 11px var(--rp-font-mono);
  margin-top: 3px;
}
```

During the AI's turn, collapse the wager sizer and show a small leather status strip.

```text
ReBeL AI is thinking…
```

Keep the stage fully visible. Do not display unavailable actions as interactive controls.

---

# 12 — Bet sizer

Preserve the existing `BetSizerProps`.

```tsx
interface BetSizerProps {
  readonly verb: 'Bet' | 'Raise to';
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly presets: readonly SizingPreset[];
  readonly disabled: boolean;
  readonly onChange: (nextValue: number) => void;
}
```

## 12.1 Layout

```text
Raise to      [ 450 ]       4.50 BB
───────────────◉────────────────────
[ 1/3 ]    [ 1/2 ]    [ Pot ]   [ All-In ]
```

The main action buttons should be below the sizer. This prevents layout movement when the wager changes.

## 12.2 Engraved brass rail

```css
.rebel-world .rp-sizer {
  display: grid;
  gap: 6px;
  margin: 7px 0 11px;
}

.rebel-world .rp-sizer__row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rebel-world .rp-sizer__label {
  color: #D9C3A0;
  font: 13px var(--rp-west-serif);
}

.rebel-world .rp-sizer__number {
  width: 86px;
  height: 30px;
  border: 1px solid #8A673F;
  border-radius: 4px;
  background: #20170F;
  color: #F0DCB8;
  box-shadow: inset 0 2px 4px rgba(9, 5, 3, .4);
  text-align: right;
  padding: 0 8px;
  font: 500 13px var(--rp-font-mono);
  font-variant-numeric: tabular-nums;
  appearance: textfield;
}

.rebel-world .rp-sizer__bb {
  margin-left: auto;
  color: #D9B875;
  font: 500 12px var(--rp-font-mono);
}

.rebel-world .rp-sizer__slider {
  appearance: none;
  width: 100%;
  height: 24px;
  background: transparent;
  cursor: pointer;
  margin: 0;
}

.rebel-world .rp-sizer__slider::-webkit-slider-runnable-track {
  height: 5px;
  border-radius: 3px;
  border: 1px solid #72502D;
  background:
    linear-gradient(
      to right,
      #D5A65A 0%,
      #D5A65A var(--rp-progress),
      #241A12 var(--rp-progress),
      #241A12 100%
    );
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, .5);
}

.rebel-world .rp-sizer__slider::-webkit-slider-thumb {
  appearance: none;
  width: 19px;
  height: 19px;
  margin-top: -8px;
  border-radius: 50%;
  border: 1px solid #E3C186;
  background:
    radial-gradient(
      circle,
      #70502A 0 12%,
      #C69B59 13% 33%,
      #806036 34% 42%,
      #DCB779 43% 66%,
      #9C7139 67%
    );
  box-shadow:
    0 2px 3px rgba(13, 7, 3, .48),
    inset 0 1px rgba(255, 239, 199, .56);
}

.rebel-world .rp-sizer__slider::-moz-range-track {
  height: 5px;
  border-radius: 3px;
  background: #241A12;
  border: 1px solid #72502D;
}

.rebel-world .rp-sizer__slider::-moz-range-progress {
  height: 5px;
  background: #D5A65A;
}

.rebel-world .rp-sizer__slider::-moz-range-thumb {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  border: 1px solid #E3C186;
  background: radial-gradient(circle, #805B2C, #DAB474 65%, #916733);
}
```

Calculate progress from the existing bounds.

```tsx
const progress = max > min
  ? ((clamped - min) / (max - min)) * 100
  : 100;
```

```tsx
style={{
  '--rp-progress': `${progress}%`,
} as React.CSSProperties}
```

Use integer step sizes that permit the exact maximum, including short all-in amounts. A `step={1}` range is safe for the existing integer-chip model.

## 12.3 Quick-pot controls

```tsx
const presetLabels: Record<SizingPreset['key'], string> = {
  third: '1/3',
  half: '1/2',
  pot: 'Pot',
  allin: 'All-In',
};
```

```tsx
{presets.map((preset) => (
  <button
    key={preset.key}
    type="button"
    disabled={disabled}
    aria-pressed={clamped === preset.raiseTo}
    aria-label={`${preset.label}, ${preset.raiseTo} chips`}
    className={`rp-preset-btn${
      clamped === preset.raiseTo ? ' is-selected' : ''
    }`}
    onClick={() => onChange(preset.raiseTo)}
  >
    {presetLabels[preset.key]}
  </button>
))}
```

Only render presets returned by the poker engine. Existing legal-action generation may omit unavailable presets or remove duplicate amounts.

Selecting All-In sets the amount. The player must still press the primary decision button to submit.

```css
.rebel-world .rp-sizer__presets {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 6px;
}

.rebel-world .rp-preset-btn {
  height: 29px;
  border: 1px solid #785A37;
  border-radius: 4px;
  background: linear-gradient(#433021, #302116);
  color: #DCC6A0;
  font: 600 12px var(--rp-font-ui);
  cursor: pointer;
  transition:
    background 140ms ease,
    color 140ms ease,
    transform 140ms ease;
}

.rebel-world .rp-preset-btn:hover:not(:disabled) {
  border-color: #CCA35F;
  color: #F8E4BC;
}

.rebel-world .rp-preset-btn.is-selected {
  background: linear-gradient(#D6AD6C, #AD7C3B);
  border-color: #E2C187;
  color: #24190F;
  box-shadow: inset 0 1px 2px rgba(59, 34, 8, .2);
}

.rebel-world .rp-preset-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.rebel-world .rp-preset-btn:disabled {
  opacity: .46;
  cursor: default;
}
```

---

# 13 — Navigation and return bar

## 13.1 Remove the environment mode

Remove the following from `RebelPokerWorld.tsx`:

```tsx
import type { TableMode } from './scene/table';
```

```tsx
const [tableMode, setTableMode] = useState<TableMode>('saloon');
```

Remove these props everywhere:

```tsx
tableMode={tableMode}
onTableModeChange={setTableMode}
```

Remove the conditional Saloon / Camp Table buttons and their obsolete styles.

There is one photographic poker environment.

## 13.2 New `ReturnBar.tsx`

```tsx
import { PokerIcon } from './PokerIcon';

interface ReturnBarProps {
  readonly drawerOpen: boolean;
  readonly onExitToDesktop: () => void;
  readonly onToggleDrawer: () => void;
  readonly onJumpToResearch: () => void;
}

export function ReturnBar({
  drawerOpen,
  onExitToDesktop,
  onToggleDrawer,
  onJumpToResearch,
}: ReturnBarProps) {
  return (
    <header className="world-return-bar rp-return-bar">
      <div className="rp-return-bar__left">
        <button
          type="button"
          className="rp-west-btn rp-return-btn"
          onClick={onExitToDesktop}
        >
          <PokerIcon name="desktop" size={18} />
          <span>Desktop</span>
        </button>

        <span className="rp-return-bar__title">
          <span className="rp-return-bar__index">06</span>
          <span aria-hidden="true"> / </span>
          ReBeL Poker
        </span>
      </div>

      <nav
        className="rp-return-bar__right"
        aria-label="Poker research tools"
      >
        <button
          type="button"
          className="rp-west-btn rp-nav-btn"
          onClick={onJumpToResearch}
        >
          <PokerIcon name="research" size={18} />
          <span>Research</span>
        </button>

        <button
          type="button"
          className="rp-west-btn rp-nav-btn rp-nav-btn--strategy"
          aria-expanded={drawerOpen}
          aria-controls="rp-strategy-drawer"
          onClick={onToggleDrawer}
        >
          <PokerIcon name="strategy" size={18} />
          <span>Strategy</span>
        </button>
      </nav>
    </header>
  );
}
```

The title is a passive identity label. It should have no misleading button behavior.

## 13.3 Navigation styling

```css
.rebel-world .rp-return-bar {
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  height: 56px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px clamp(16px, 1.7vw, 32px);
  background: linear-gradient(
    to bottom,
    rgba(12, 8, 5, .66),
    rgba(12, 8, 5, .19) 70%,
    transparent
  );
  border: 0;
  backdrop-filter: none;
  pointer-events: none;
}

.rebel-world .rp-return-bar__left,
.rebel-world .rp-return-bar__right {
  display: flex;
  align-items: center;
  gap: 10px;
  pointer-events: auto;
}

.rebel-world .rp-return-bar .rp-west-btn {
  min-height: 36px;
  padding: 7px 12px;
  gap: 7px;
  border-radius: 5px;
  border-color: rgba(191, 147, 80, .57);
  background: linear-gradient(
    rgba(61, 42, 28, .91),
    rgba(30, 21, 14, .92)
  );
  color: #F0DEBD;
  font: 500 13px var(--rp-font-ui);
  box-shadow:
    inset 0 1px rgba(255, 226, 170, .12),
    0 2px 4px rgba(9, 5, 3, .32);
}

.rebel-world .rp-return-bar__title {
  padding-left: 6px;
  color: #F0DFC0;
  font: 700 16px var(--rp-west-serif);
  text-shadow: 0 1px 4px rgba(0, 0, 0, .8);
}

.rebel-world .rp-return-bar__index {
  font: 500 12px var(--rp-font-mono);
  color: #CFAD74;
}
```

Retain the existing `--rp-bar-h: 44px` token for research components unless all dependent offsets have been audited. Use a separate `--rp-photo-bar-h: 56px` for the new navigation.

---

# 14 — Minimal HUD and seat plates

## 14.1 `GameHUD.tsx` restructuring

Keep its existing prop interface and the exact `StrategyDrawer` invocation.

Remove the following duplicated visual objects:

- `.rp-hud__top-row`
- `.rp-hud__top-right`
- `.rp-pot-pill`
- `.rp-board-strip--corner`
- Extra `PlayingCardChip` instances inside the playable seat presentation.
- Large cards inside `PlayerSeat`.
- Duplicate `Research` shortcut in the lower-left metadata.

The physical stage now owns all dealt cards and the pot.

Maintain a concise accessible announcement of the street, pot and publicly revealed cards. Use a visually hidden live region if required.

Proposed structure:

```tsx
<div className={`rp-hud${drawerOpen ? ' rp-hud--drawer-open' : ''}`}>
  <div className="rp-hud__stage-column">
    <div className="rp-seat-position rp-seat-position--ai">
      {/* Existing AI PlayerSeat with compact photographic presentation */}
    </div>

    <div className="rp-seat-position rp-seat-position--visitor">
      {/* Existing visitor PlayerSeat with compact photographic presentation */}
      {/* Hand and session metadata */}
    </div>

    <div className="rp-hud__corner-right">
      {logOpen && (
        <div className="rp-hud__log-popover">
          <HandHistory state={state} />
        </div>
      )}

      <div className="rp-hud__quick-tools">
        {/* Peek and Hand Log */}
      </div>

      <div className="rp-hud__controls-slot">
        {/* Existing HandResult or ActionPanel switch */}
      </div>
    </div>
  </div>

  <StrategyDrawer
    open={drawerOpen}
    onClose={onCloseDrawer}
    visitorMatrix169={visitorMatrix169}
    lastDecision={lastDecision}
    beliefShift={beliefShift}
    onJumpToMethodology={onJumpToMethodology}
  />
</div>
```

```css
.rebel-world .rp-hud {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  pointer-events: none;
}

.rebel-world .rp-hud__stage-column {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  pointer-events: none;
}

.rebel-world .rp-seat-position {
  position: absolute;
  left: clamp(18px, 1.67vw, 32px);
  pointer-events: none;
}

.rebel-world .rp-seat-position--ai {
  top: 68px;
}

.rebel-world .rp-seat-position--visitor {
  bottom: clamp(18px, 2.67svh, 30px);
}
```

## 14.2 Opponent seat plate

```text
┌─────────────────────┐
│ •  ReBeL AI       D │
│    98.00 BB         │
│    Thinking…        │
└─────────────────────┘
```

## 14.3 Visitor seat plate

```text
┌─────────────────────┐
│    You            D │
│    99.50 BB         │
│    In play  0.50 BB │
└─────────────────────┘

H#04   2W / 3H   +4.50 BB
```

The brass dealer button follows `state.button`. Exactly one player receives it.

### Material

```css
.rebel-world .rp-seat-plate {
  position: relative;
  min-width: 152px;
  max-width: 195px;
  padding: 10px 13px;
  border: 1px solid rgba(177, 133, 72, .66);
  border-radius: 6px;
  background:
    repeating-linear-gradient(
      115deg,
      rgba(255, 225, 178, .018) 0 1px,
      transparent 1px 4px
    ),
    linear-gradient(145deg, #422D20, #21160F);
  box-shadow:
    inset 0 0 0 3px rgba(20, 12, 7, .29),
    inset 0 1px rgba(241, 210, 160, .14),
    var(--rp-west-shadow);
  color: #EBD8B6;
}

.rebel-world .rp-seat-plate[data-active="true"] {
  border-color: #D7AE69;
  box-shadow:
    inset 0 0 0 2px rgba(216, 170, 92, .15),
    0 0 9px rgba(191, 137, 60, .14),
    var(--rp-west-shadow);
}

.rebel-world .rp-seat-plate__name {
  font: 600 11px var(--rp-font-ui);
  letter-spacing: .055em;
  color: #DECAA5;
}

.rebel-world .rp-seat-plate__stack {
  display: block;
  margin-top: 2px;
  font: 700 19px var(--rp-west-serif);
  font-variant-numeric: tabular-nums;
}

.rebel-world .rp-seat-plate__status {
  font: 10px var(--rp-font-mono);
  color: #C8AC7A;
}

.rebel-world .rp-dealer-coin {
  display: inline-grid;
  place-items: center;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  border: 1px solid #E1BA73;
  background:
    radial-gradient(circle at 34% 28%, #E9CA8A, #B18341 68%, #775126);
  box-shadow:
    inset 0 0 0 2px #8B642E,
    inset 0 0 0 3px #D4AB63,
    0 2px 3px rgba(10, 6, 3, .45);
  color: #36240F;
  font: 700 13px Georgia, serif;
}
```

### Seat behavior

Use the existing `PlayerSeat` data.

- `name="ReBeL AI"` for seat 1.
- `name="You"` for seat 0.
- `stack` formatted using `formatBb`.
- `isButton` controls the dealer coin.
- `isActive` controls the brass edge highlighting.
- `isThinking` displays a breathing brass dot and `Thinking…`.
- `folded` displays `Folded`.
- `allIn` displays `All-In`.
- `streetCommitted > 0` displays the current commitment.

Retain `PlayingCardChip` exports if other components import them.

## 14.4 Peek and Hand Log

```tsx
<button
  type="button"
  className="rp-west-btn rp-tool-btn"
  aria-pressed={peekingCards}
  onClick={onTogglePeek}
>
  <PokerIcon name={peekingCards ? 'lower' : 'peek'} size={17} />
  {peekingCards ? 'Lower' : 'Peek'}
</button>

<button
  type="button"
  className="rp-west-btn rp-tool-btn"
  aria-expanded={logOpen}
  onClick={() => setLogOpen((prev) => !prev)}
>
  <PokerIcon name="history" size={17} />
  Hand Log
</button>
```

Use 34px button height, 12px Inter labels and a quiet walnut background.

The hand log should open upward above the action dock, with a maximum height of `min(360px, 42svh)` and independent scrolling.

Preserve access to the current session information and Reset functionality. Put Reset inside the hand-log utility area to prevent accidental mid-hand resets.

---

# 15 — Showdown and hand completion

Preserve the current `HandResultProps`.

```tsx
interface HandResultProps {
  readonly result: HandResultModel;
  readonly canDealNextHand: boolean;
  readonly needsStackReset: boolean;
  readonly onNextHand: () => void;
  readonly onResetStacks: () => void;
  readonly onOpenStrategy: () => void;
}
```

## 15.1 Result composition

Replace the decision dock in the lower-right corner.

```text
┌───────────────────────────────────┐
│ SHOWDOWN                +12.50 BB │
│                                   │
│ You win                           │
│ Two Pair, Kings and Sevens        │
│                                   │
│ [ Deal Next Hand ]   [ Strategy ] │
└───────────────────────────────────┘
```

For a loss:

```text
ReBeL AI wins
Flush, Ace high
```

For a split pot:

```text
Split pot
```

For a fold:

```text
You win
Opponent folded
```

Use actual game results.

```tsx
const split = result.winners.length > 1;

const title = split
  ? 'Split pot'
  : result.winners.includes(0)
    ? 'You win'
    : 'ReBeL AI wins';

const winner = result.winners[0];

const winningLabel =
  result.reason === 'showdown' &&
  result.showdownHands &&
  winner !== undefined
    ? result.showdownHands[winner].label
    : result.summary;
```

Use `formatSignedBb(result.netDelta[0])`.

Display both evaluated hands in a compact secondary detail row when available.

Never identify hidden cards after a fold.

## 15.2 Result animation

- Showdown cards flip first.
- The result banner fades up after approximately 480ms.
- Highlight winning cards with a warm, restrained rim.
- Do not dim the photographic stage behind the banner.
- Do not use confetti, fireworks or jackpot effects.

```css
@keyframes rp-result-arrive {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.rebel-world .rp-result-panel {
  animation: rp-result-arrive 320ms var(--rp-west-ease) both;
}

.rebel-world .rp-result-panel[data-showdown="true"] {
  animation-delay: 480ms;
}
```

## 15.3 CTAs

```tsx
{canDealNextHand && (
  <button
    type="button"
    className="rp-btn rp-btn--primary"
    onClick={onNextHand}
  >
    <PokerIcon name="deal" />
    Deal Next Hand
  </button>
)}

{needsStackReset && (
  <button
    type="button"
    className="rp-btn rp-btn--primary"
    onClick={onResetStacks}
  >
    <PokerIcon name="rebuy" />
    Rebuy
  </button>
)}

<button
  type="button"
  className="rp-btn rp-btn--secondary"
  onClick={onOpenStrategy}
>
  <PokerIcon name="strategy" />
  Strategy
</button>
```

When `needsStackReset` is true, provide a small explanatory line indicating that both stacks return to 10,000 chips and session statistics reset. This matches the existing `resetStacks` behavior.

---

# 16 — World integration

## 16.1 `RebelPokerWorld.tsx`

Preserve the existing game and solver hooks.

Remove `TableMode` state and replace the scene call with:

```tsx
<PokerScene
  state={state}
  isAiThinking={isThinking}
  drawerOpen={drawerOpen}
  peekingCards={peekingCards}
  reducedMotion={reducedMotion}
  onTogglePeek={() => setPeekingCards((previous) => !previous)}
/>
```

Remove `rangeEntropy` from the scene props. Continue passing it to the HUD and other existing consumers.

Introduce shared callbacks.

```tsx
const handleTogglePeek = useCallback(() => {
  setPeekingCards((previous) => !previous);
}, []);

const handleOpenDrawer = useCallback(() => {
  setPeekingCards(false);
  setDrawerOpen(true);
}, []);

const handleToggleDrawer = useCallback(() => {
  setPeekingCards(false);
  setDrawerOpen((previous) => !previous);
}, []);

const handleNextHand = useCallback(() => {
  setPeekingCards(false);
  dealNextHand();
}, [dealNextHand]);

const handleResetStacks = useCallback(() => {
  setPeekingCards(false);
  resetStacks();
}, [resetStacks]);
```

Use `handleTogglePeek` consistently for both the physical cards and HUD control.

Update `GameHUD` callbacks:

```tsx
onNextHand={handleNextHand}
onResetStacks={handleResetStacks}
onTogglePeek={handleTogglePeek}
onOpenDrawer={handleOpenDrawer}
onCloseDrawer={() => setDrawerOpen(false)}
```

## 16.2 Escape precedence

Replace the existing Escape handler with:

```tsx
useEffect(() => {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.repeat) return;

    if (drawerOpen) {
      event.preventDefault();
      setDrawerOpen(false);
      return;
    }

    if (peekingCards) {
      event.preventDefault();
      setPeekingCards(false);
      return;
    }

    onExitToDesktop();
  };

  window.addEventListener('keydown', onKeyDown);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
  };
}, [drawerOpen, peekingCards, onExitToDesktop]);
```

If the hand log is open, give it local Escape handling with appropriate propagation control before the world exits.

---

# 17 — Strategy drawer and research preservation

## 17.1 Protected files

Do not modify:

```text
game/*
solver/*
__tests__/*
research/*
ui/StrategyDrawer.tsx
```

Keep the existing Strategy drawer's analytical visual language.

Its current width is 384px when open at desktop sizes.

The research interface remains precise, contemporary and legible. Western ornamentation belongs to the playable poker environment.

## 17.2 Drawer layout

The photographic scene should retain its full viewport coordinate system when the drawer opens.

Do not resize or recenter the photograph. Moving the camera when Strategy opens would break spatial continuity.

The drawer should overlay the right side.

```css
.rebel-world .rp-hud > .rp-drawer {
  position: absolute;
  right: 0;
  top: var(--rp-bar-h);
  bottom: 0;
  height: auto;
  z-index: 30;
}
```

Keep the existing drawer surface, internal spacing, colors, matrix, controls and transitions.

When the drawer is open:

- Pause camera parallax.
- Lower the visitor's cards.
- Disable interaction with the player card group.
- Preserve active game state.
- Keep Strategy's close affordance available.
- Prevent the obscured action dock from remaining keyboard-focusable.
- Use an explicitly positioned compact action layout on the remaining left side if the player must respond while inspecting Strategy.

Do not scale down the entire table into a smaller 16:9 window.

## 17.3 Research links

Preserve:

```tsx
scrollToElement('rp-research')
```

```tsx
scrollToElement('rp-beat-05')
```

Preserve the existing `ResearchNarrative` invocation and all its data.

```tsx
<ResearchNarrative
  lastCompletedHand={session.lastCompletedHand}
  currentHandDecisions={currentHandDecisions}
  liveVisitorMatrix={visitorMatrix169}
  liveAiMatrix={aiPublicMatrix169}
  onReturnToTable={handleReturnToTable}
  onExitToDesktop={onExitToDesktop}
/>
```

Keep the verified `arXiv:2007.13544v2` essay, charts, explanations and navigation intact.

Do not add unrelated author or dissertation references anywhere in code, UI, comments, metadata or documentation.

---

# 18 — Responsive behavior

## 18.1 Desktop acceptance coordinates

These positions are measured before the shared 3.5% overscan and camera movement.

### 1280×720

| Object | X | Y |
|---|---:|---:|
| Opponent cards | 614px | 180px |
| Opponent chips | 435px | 187px |
| Iron ring | 627px | 263px |
| Board | 640px | 367px |
| Player cards | 614px | 569px |
| Player chips | 934px | 526px |

### 1440×900

The photographic stage measures 1600×900 and begins at horizontal position −80px.

| Object | X | Y |
|---|---:|---:|
| Opponent cards | 688px | 225px |
| Opponent chips | 464px | 234px |
| Iron ring | 704px | 329px |
| Board | 720px | 459px |
| Player cards | 688px | 711px |
| Player chips | 1088px | 657px |

### 1920×1080

| Object | X | Y |
|---|---:|---:|
| Opponent cards | 922px | 270px |
| Opponent chips | 653px | 281px |
| Iron ring | 941px | 394px |
| Board | 960px | 551px |
| Player cards | 922px | 853px |
| Player chips | 1402px | 788px |

These coordinates are the registration reference for screenshot comparison.

## 18.2 Compact desktop

For widths below 1180px:

- Reduce the dock width to 320px.
- Reduce action button font size to 14px.
- Reduce seat plates to 140px minimum width.
- Reduce metadata spacing.
- Preserve the table's physical proportions.
- Verify that the player's cards remain fully visible during inspect mode.

## 18.3 Tablet and portrait

A wide cinematic plate cannot remain fully visible in a narrow portrait viewport while maintaining full-bleed cover.

Use an intentional compact layout.

At widths below 860px or aspect ratios narrower than 4:3:

1. Reserve a lower region for poker controls.
2. Keep the photographic stage in the upper playable region.
3. Size the 16:9 stage against that region using a container query or measured dimensions.
4. Preserve the central opponents, iron ring and board.
5. Move seat information into compact corner badges.
6. Reduce nonessential metadata.
7. Keep the action controls below the physical player cards.
8. Provide at least 44px touch targets for primary actions.
9. Avoid horizontal page scrolling.
10. Keep research accessible through the same navigation.

For very narrow screens, allow the board to grow slightly relative to the plate for readability. Keep all five community cards visible.

At widths below 560px, use icon-first navigation with accessible names and shorten the title to `ReBeL Poker`.

---

# 19 — Motion and interaction timing

Use one consistent motion vocabulary.

| Interaction | Duration | Easing |
|---|---:|---|
| Button hover | 130ms | `cubic-bezier(.22,.78,.24,1)` |
| Button press | 90ms | ease-out |
| Slider response | Immediate | Native |
| Card hover | 210ms | `cubic-bezier(.22,.8,.28,1)` |
| Card tilt | 140ms | ease-out |
| Peek | 420ms | `cubic-bezier(.2,.8,.2,1)` |
| Lower cards | 340ms | ease-out |
| Hole-card travel | 360–410ms | ease-out |
| Community travel | 310–380ms | ease-out |
| Community flip | 390–480ms | ease-in-out |
| Opponent showdown | 560ms | ease-in-out |
| Chip slide | 470ms | `cubic-bezier(.19,.72,.24,1)` |
| Result entrance | 320ms | ease-out |
| AI thinking | 2.4s | cyclic |
| Lantern breathing | 8.6s | cyclic |
| Camera damping | 155ms time constant | exponential |

Never delay or modify the reducer, solver or actual hand progression to accommodate animation.

The presentation may temporarily animate a transition between two already valid game states.

---

# 20 — Accessibility and reduced motion

## 20.1 Reduced motion

The existing `reducedMotion` prop is authoritative.

When enabled:

- Disable camera parallax.
- Disable camera tilt.
- Disable dust movement.
- Disable lantern breathing.
- Disable AI breathing animations.
- Disable card flight and flip animation.
- Disable chip travel.
- Preserve Peek as an instantaneous presentation change.
- Reveal showdown cards immediately.
- Show hand results immediately.
- Retain all gameplay and keyboard interaction.

```css
.rebel-world .rp-scene-stage[data-reduced-motion="true"] *,
.rebel-world .rp-scene-stage[data-reduced-motion="true"] *::before,
.rebel-world .rp-scene-stage[data-reduced-motion="true"] *::after {
  animation: none !important;
  transition: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .rebel-world .rp-game-viewport *,
  .rebel-world .rp-game-viewport *::before,
  .rebel-world .rp-game-viewport *::after,
  .rebel-world .rp-return-bar * {
    animation: none !important;
    transition: none !important;
  }
}
```

Also expose reduced-motion state on `.rp-game-viewport` to cover the HUD when users override browser preferences through the application.

## 20.2 Accessibility requirements

- All actions must be native buttons.
- Visible text labels remain available.
- SVG icons use `aria-hidden="true"`.
- Face-up cards use complete accessible names.
- Hidden cards expose only `Face-down card`.
- The dealer button exposes an accessible `Dealer` label.
- The current pot uses a polite live region.
- The result banner uses a polite live region.
- The thinking indicator announces once per status change.
- The range input has a meaningful accessible label and value.
- The slider works with arrow keys, Home and End.
- Focus outlines remain visible on all walnut and gold surfaces.
- No poker action should require pointer hover.
- Active and disabled states must be distinguishable beyond color.

---

# 21 — Performance guardrails

### Rendering budget

| Element | Target |
|---|---|
| Photographic image | One existing 1920×1080 WebP |
| WebGL contexts | Zero |
| Canvas elements | One transparent Canvas 2D |
| Dust particles | Maximum 32 desktop |
| Mounted physical playing cards | Maximum 10 including deck representation |
| Visible discs per stack | Maximum 12 |
| Live animation loops | Camera damping when active and dust |
| React pointer-movement rerenders | Zero |
| External font requests | Zero additional |
| Added npm dependencies | Zero |

### Implementation rules

1. Keep the plate mounted across all hand changes.
2. Avoid tying scene reconstruction to `state.revision`.
3. Use stable keys for existing cards and board slots.
4. Animate newly mounted cards only.
5. Use refs for cursor tracking.
6. Avoid continuous full-stage blur filters.
7. Avoid per-frame React state updates.
8. Memoize expensive SVG faces where appropriate.
9. Clean up timers and observers.
10. Pause ambient effects while reading the research narrative.
11. Do not create animation effects during server-side or non-browser rendering.
12. Handle image loading failures without displaying a broken image icon. Preserve accessible game controls and expose a quiet loading-error message.

---

# 22 — CSS migration strategy

The existing `rebel-poker.css` includes the old WebGL scene, HUD, controls, drawer and research styles.

Do not replace the entire stylesheet indiscriminately.

Remove obsolete declarations associated with:

```text
.rp-scene-canvas
.rp-scene-fallback
.rp-scene-fallback__table
.rp-mode-toggle
.rp-mode-toggle__btn
.rp-hud__top-row
.rp-hud__top-right
.rp-board-strip--corner
.rp-pot-pill
```

Audit remaining references before deleting shared card and seat styles.

Retain all rules required by:

```text
.rp-drawer
.rp-drawer__*
RangeMatrix
ActionDistribution
BeliefShift
ResearchNarrative
Research charts
Research navigation
Research typography
Research layout
```

Import new world styling in an explicit order.

```tsx
import './rebel-poker.css';
import './scene/photostage.css';
import './ui/western-controls.css';
```

Keep `@import './tokens.css';` in `rebel-poker.css`.

Remove redundant component-level imports if all three stylesheets are imported through `RebelPokerWorld.tsx`.

Scope every new selector under `.rebel-world`.

Avoid broad selectors such as:

```css
button { ... }
svg { ... }
canvas { ... }
```

The other worlds must remain untouched.

---

# 23 — Implementation sequence

## Phase A — Establish the photograph

- Verify that the WebP is tracked.
- Remove the Saloon / Camp Table mode.
- Replace `PokerScene.tsx`.
- Establish the 16:9 coordinate frame.
- Overlay the navigation on the photograph.
- Verify the unobstructed plate at all three desktop resolutions.
- Confirm zero WebGL contexts.

**Exit criterion:** The supplied image is the complete environment, without any procedural room geometry.

## Phase B — Build the physical poker objects

- Implement `VintageCard`.
- Implement face-down indigo backs.
- Implement all numeric pip layouts.
- Implement court badges and aces.
- Position opponent cards.
- Position the community board.
- Position player hole cards.
- Add the deck shoe.
- Build chip stacks and pot plaque.

**Exit criterion:** A static screenshot resembles a photographed poker table containing physically placed cards and chips.

## Phase C — Interaction

- Implement damped stage movement.
- Implement hover and tilt.
- Implement Peek.
- Implement dealing from the shoe.
- Implement staggered board reveals.
- Implement showdown flips.
- Implement chip travel from action history.
- Add restrained light and dust effects.

**Exit criterion:** The game feels tactile and responsive while retaining correct poker behavior.

## Phase D — Western interface

- Implement `PokerIcon`.
- Rebuild `ReturnBar`.
- Rebuild the seat plates.
- Rebuild the action panel.
- Rebuild the bet sizer.
- Rebuild the result banner.
- Preserve the hand log and session controls.
- Validate Strategy drawer behavior.

**Exit criterion:** All playable controls share one visual language and leave the central scene unobstructed.

## Phase E — Verification

- Run the existing tests.
- Run production build.
- Inspect each target viewport.
- Exercise every legal action.
- Verify hidden-card privacy.
- Verify reduced motion.
- Verify research and strategy functionality.
- Remove unused scene modules only after the import audit.

---

# 24 — Verification matrix

## 24.1 Automated checks

From `site/`:

```bash
npm test
```

Expected result:

```text
Test Files  6 passed (6)
Tests       13 passed (13)
```

```bash
npm run build
```

Expected result:

```text
Baseline ingestion succeeds
TypeScript reports zero errors
Vite production build succeeds
```

Verify the protected directories remain unchanged.

```bash
git diff -- \
  src/worlds/rebel-poker/game \
  src/worlds/rebel-poker/solver \
  src/worlds/rebel-poker/__tests__ \
  src/worlds/rebel-poker/research \
  src/worlds/rebel-poker/ui/StrategyDrawer.tsx
```

Expected output is empty.

Verify the stage asset is tracked.

```bash
git ls-files --error-unmatch public/scenes/rebel-poker-stage.webp
```

Verify the obsolete scene no longer appears in the active render path.

```bash
rg "createPokerScene|WebGLRenderer|hasWebGL|TableMode" \
  src/worlds/rebel-poker/RebelPokerWorld.tsx \
  src/worlds/rebel-poker/scene/PokerScene.tsx \
  src/worlds/rebel-poker/ui/ReturnBar.tsx
```

Expected output is empty.

## 24.2 Gameplay checks

| Scenario | Required behavior |
|---|---|
| Initial deal | Player sees two valid cards, opponent sees two backs |
| Hover player card | Natural lift and limited tilt |
| Click player card | Inspect mode opens |
| Click Peek | Same inspect mode opens |
| Escape while inspecting | Cards lower |
| Fold | Opponent cards remain hidden |
| Check | No fabricated chip movement |
| Call | Correct chip slide and updated pot |
| Bet | Correct legal target and chip slide |
| Raise | Correct `raiseTo` amount |
| All-In preset | Amount changes without submitting |
| All-in submission | Exact maximum is submitted |
| AI thinking | Subtle thinking highlight and status |
| Flop | Three staggered cards |
| Turn | One new card, flop stays still |
| River | One new card, previous board stays still |
| All-in runout | All newly revealed cards appear in order |
| Showdown | Opponent cards flip, winning cards highlight |
| Split pot | Correct result and delta |
| Next hand | Board and Peek reset |
| Rebuy | Stacks and session reset through the existing callback |
| Strategy | Existing drawer opens and closes correctly |
| Research | Existing essay scroll target works |
| Return to table | World returns to the playable stage |
| Desktop | Existing exit callback works |

## 24.3 Screenshot acceptance

Capture all of the following at 1440×900:

1. Initial preflop state.
2. AI thinking.
3. Player hover.
4. Peek active.
5. Flop with bet sizer visible.
6. Turn with a raised pot.
7. River with large chip stacks.
8. Showdown victory.
9. Showdown loss.
10. Fold settlement.
11. Strategy drawer open.
12. Research narrative.
13. Reduced-motion mode.

Repeat preflop, Peek, flop and showdown at 1280×720 and 1920×1080.

Verify:

- No horizontal overflow.
- No clipped action labels.
- No overlapping betting controls and player cards.
- No duplicate board or pot.
- No duplicate opponent seat.
- No face-up opponent cards before showdown.
- No artwork drifting relative to wood grain.
- No exposed background edges during parallax.
- No unreadable corner indices.
- No missing image requests.
- No console errors.
- No unhandled page errors.
- No React key warnings.
- No SVG ID collisions.
- No WebGL initialization during poker gameplay.

## 24.4 Visual occupancy

At 1440×900, the opaque HUD surfaces should occupy less than 20% of the photograph.

Physical playing cards, chips and the pot are part of the table composition. Measure navigation, seat plates, action dock and other interface chrome separately.

The photograph should remain dominant even while the full wager sizer is visible.

---

# 25 — Definition of done

The implementation is complete only when all of the following are true.

- [ ] The supplied photographic stage is used verbatim.
- [ ] Both photographed figures remain intact.
- [ ] The procedural room and table are gone from the active render path.
- [ ] The stage loads correctly under `/social-rl-lab/`.
- [ ] No poker WebGL context is created.
- [ ] All physical table objects share the photographic coordinate system.
- [ ] The pot sits beside the original iron ring.
- [ ] All 52 card faces render correctly.
- [ ] Card backs use the original indigo filigree design.
- [ ] Hole cards support hover, tilt, Inspect and keyboard interaction.
- [ ] Community cards deal and flip in correct order.
- [ ] Opponent cards remain confidential until legitimate showdown.
- [ ] Ceramic chips respond to actual betting events.
- [ ] All action buttons use the custom SVG suite.
- [ ] The wager slider retains user-selected values.
- [ ] The environment mode selector has been removed.
- [ ] The main HUD leaves more than 80% of the photograph unobstructed.
- [ ] The existing Strategy drawer remains functional.
- [ ] All research content remains intact.
- [ ] Reduced motion is fully supported.
- [ ] All 13 existing tests pass.
- [ ] The production build passes with zero TypeScript errors.
- [ ] Browser verification at 1440×900 reports zero console and page errors.
- [ ] The photographic asset is included in Git.

---

**Final creative direction for Devin**

Treat the supplied photograph as the finished production environment. Spend the implementation effort on the things the player touches and watches move. The aged paper, engraved indigo backs, ceramic chip edges, warm contact shadows and restrained brass controls should make the screen feel like a place where a poker hand is actually taking place.

The poker table is the experience. The interface should quietly support it.

---

*Verification note — This is the implementation blueprint. No application files were modified. The existing 13 tests and TypeScript check passed. The sandbox's read-only restrictions prevented the standard production build and saving the Markdown file, so production build and browser acceptance remain implementation gates.*