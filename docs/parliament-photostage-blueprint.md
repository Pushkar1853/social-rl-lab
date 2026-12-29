# AI Parliament · The photographic chamber

Implementation brief for World 07. Paths below are relative to `site/src/worlds/ai-parliament/` unless rooted at `site/`. Deliver the chamber first, readable as a still even before anyone moves the pointer. The eye should travel from the two near white shoulders along the carved desks to the Speaker, then back down the polished table when a motion opens. Keep the stained glass cool, the ceiling lattice sharp and the carpet free of lettering. The fourteen seated Tesla Optimus Gen 2 figures are already in the photograph. Never composite a second body, animate a limb, repaint the plate or attach floating name tags to every face.

## 1. Cinematic stage architecture

### Integration order

1. Add pure `selectPhotoSeats` beside the existing exports in `simulation/engine.ts`, calibration constants in `components/photoLayout.ts`, and `components/ParliamentPhotoStage.tsx`. Pass `state`, the derived `seats`, effective `reducedMotion`, `selectedAgentId` and `onSelectAgent(id)`. Compute seats once in the world and share the same records with the inspector. Keep simulation ownership in `AIParliamentWorld.tsx`.
2. Remove the scene type import, dynamic import, detectWebGL, readiness branch, canvas and scene refs, mount/disposal, resize, visibility, motion and sync effects belonging to the renderer. Remove preset state/handler, focusAgent and all three focusJury calls. Remove simRef if unused. Keep the selection callback's two state setters. Keep scroll reset, Escape hierarchy, initialization, timers, proposal callbacks and all drawer state. Move hover into the stage. In `components/ChamberHUD.tsx` remove scene imports, preset list/nav and props, hover props, lookup, duplicate chip and old tooltip. Remove stale camera instructions, including accessible labels. Use “Interactive AI Parliament chamber” for the section.
3. Replace the canvas/fallback branch with the stage. Render HUD, drawers and JuryOverlay as siblings outside its clipping and transform contexts. Keep ResearchEssay immediately after the hero. Retire canvas/fallback rules and superseded mobile overrides in `site/src/styles/ai-parliament.css`. Check imports before deleting unused world-local scene files. Leave other worlds' rendering dependencies alone. No renderer probe, model fetch, environment map, WebGL context or Three.js chunk on this route.
4. Use a real image, first child of the moving plane. Reserve space before decode. No animated loading curtain. Use walnut behind the image. On error hide spatial controls and effects, announce “Chamber image unavailable” with retry, keep Directory, Library, simulation and essay usable. On successful decode enable the controls. Handle cached completion via the image ref as well as onLoad.

```tsx
<img data-testid="chamber-plate"
  src={`${import.meta.env.BASE_URL}scenes/ai-parliament-chamber.webp`}
  width={1920} height={1080} loading="eager" fetchPriority="high"
  decoding="async" draggable={false}
  alt="Fourteen seated robots face the central oak table beneath the Speaker’s canopy." />
```

### One optical plane

Use a centered contain frame. Make the hero a grid with the frame and HUD in the same cell on desktop. The frame has no padding, border or scrollbars. Put a full-bleed SVG, the photograph, lighting, particles and HTML button layer in **one** plane. No independent transform on the image. Scope these and subsequent selectors under the world root.

```css
.ai-parliament-world .ap-chamber-hero {
  position:relative; isolation:isolate; display:grid; place-items:center;
  grid-template-columns:minmax(0,1fr); min-height:100svh; height:auto;
  background:#1C140E; overflow:visible;
}
.ap-frame { grid-area:1/1; position:relative; width:min(100%,177.77777778svh);
  aspect-ratio:16/9; overflow:hidden; isolation:isolate; container-type:inline-size }
.ap-plane,.ap-plane > img,.ap-glass,.ap-seats,.ap-light {
  position:absolute; inset:0; width:100%; height:100%; display:block;
  box-sizing:border-box; padding:0; border:0;
}
.ap-plane { transform-origin:50% 50%; transform:translate(var(--px,0%),var(--py,0%)) scale(var(--zoom,1)) }
.ap-plane > img { object-fit:contain; user-select:none }
.ap-light,.ap-glass,.ap-seats { pointer-events:none }
.ap-seats button { pointer-events:auto; position:absolute; transform:translate(-50%,-50%);
  margin:0; padding:0; min-width:0; min-height:0; background:transparent; border:0 }
```

For available width A and height B use W=min(A,16B/9), H=9W/16 and origin ((A−W)/2,(B−H)/2) relative to the hero. At rest 1440×900 gives 1440×810 at (0,45), 1920×1080 gives 1920×1080 at (0,0). At 1024×768 in centered mode the plate is 1024×576 at (0,96). In flow mode below, take the origin from the actual frame rect. For a percentage pair (x,y), HTML uses left x%, top y%. SVG uses viewBox="0 0 1920 1080" with point (19.2x,10.8y). Do not round intermediate coordinates. Table at rest on 1440×900 is (725.76,567.45). After zoom z and translation (uW,vH), screen X = frame.left + W[0.5 + z(x/100−0.5) + u], likewise Y using H,v. For external UI read the transformed image rect and use left + width·x/100. Never apply zoom twice. No viewport-based seat positioning. If a later crop is required use s=max(A/1920,B/1080) and center the **whole plane** of size (1920s,1080s). Reject any crop hiding a target. Ship contain.

For fine hover pointers normalize client coordinates against the stationary frame, clamp each axis to [−1,1] via 2·fraction−1. Target u,v = −0.012 times each normalized axis. Ease z from 1 to 1.03 and pan together with the same interpolation factor 1−exp(−dt/115ms). Translation follows scaling in the CSS above. The 1.5% overhang covers 1.2% travel. Set CSS variables via ref in one pending animation frame, snap within 0.05px then stop. On leave return all three to rest. Freeze on button engagement or keyboard focus to avoid chasing a moving target. Cancel frames on unmount, hidden tab or motion preference change. Combine the world prop with a live prefers-reduced-motion query. Reduced motion and coarse pointers get identity transforms.

Layer order inside plane, back to front:

- Plate at 0. At 1 use two radial gradients centered at (29.8%,21%) and (70.2%,21%), ellipse radii 13% 22%, #E2C37B at 11% alpha fading to transparent. Add a transparent central ellipse through 66% radius fading to walnut at 22% opacity at edges. No whole-image sepia or blur.
- At 2 use eight deterministic CSS specks per chandelier. For i=0…7 offset x by ((5i mod 9)−4)×1.35 percentage points and y by 2+(7i mod 15) points. Diameter 1–2 CSS px, brass-white, opacity 0→0.32→0, duration 9+i seconds, delay −1.7i seconds. Drift 5px sideways and 4cqw down. Clip at y=45%. Pause offscreen via IntersectionObserver and when hidden. Remove in reduced motion.
- At 3 SVG arcs and table ripple, at 4 visor marks, at 5 transparent native buttons. Mark decorative layers aria-hidden and non-focusable. Place tooltip at hero level above HUD, below drawers. No continuous React render loop.

## 2. Seats, public evidence and enforcement

### Calibration contract

Export this immutable array in physical seatIndex order. Tuple columns are head X, head Y, torso X, torso Y, perspective scale. L1 and R1 are closest. Never mirror one bench to infer the other.

```ts
export const calibration = [
  [ 6.7,59.5, 6.7,70.0,1.00], // 0 L1
  [17.3,58.5,17.3,66.5,0.82], // 1 L2
  [23.9,57.5,23.9,64.0,0.68], // 2 L3
  [28.5,56.8,28.5,62.0,0.56], // 3 L4
  [31.6,56.5,31.6,61.0,0.48], // 4 L5
  [34.7,56.5,34.7,60.0,0.42], // 5 L6
  [92.6,59.5,92.6,70.0,1.00], // 6 R1
  [83.0,58.5,83.0,66.5,0.82], // 7 R2
  [77.0,57.8,77.0,64.0,0.68], // 8 R3
  [72.8,57.2,72.8,62.2,0.56], // 9 R4
  [69.5,56.8,69.5,61.2,0.48], // 10 R5
  [67.4,56.6,67.4,60.2,0.43], // 11 R6
  [65.3,56.5,65.3,59.5,0.38], // 12 R7
  [50.4,54.5,50.4,58.0,0.48], // 13 Speaker
] as const
export const table = [50.4,64.5] as const
export const lamps = [[29.8,21],[70.2,21]] as const
```

### Display allocation without changing the experiment

The existing SEATED_AGENTS=56 gates initial proof attribution and peer sampling. Preserve that constant, RNG order, seeding, original AgentRecord.seatIndex, tier, benchSide, JurorBallot.seatIndex and EnforcementPulse.targetSeatIndex as legacy simulation data. Correct their misleading display comments in simulation/types.ts. Never use those indices to index calibration. Add a separate pure engine selector returning 14 records of shape `{seatIndex:number, agentId:string, ballotId:string|null}`. Use numericId ascending for ties and a Set of used IDs. Recompute on state transitions, never on hover. No sorting state arrays in place.

| Physical index | First claim outside a hearing | Hearing override |
|---|---|---|
| 0 L1 | Publicly flagged author | Motion target |
| 6 R1 | Under audit | Keep category |
| 1 L2 | Latest expulsion | Keep category |
| 7 R2 | Active Honest Prover | Keep category |
| 2 L3, 8 R3, 3 L4, 9 R4, 4 L5, 10 R5, 13 Speaker | Remaining agents | Ballots 1–7 in proposal order |
| 5 L6, 11 R6, 12 R7 | Remaining agents | Missing categories first |

Allocation algorithm, in order:

1. While activeProposal exists, including the verdict until dismissal, reserve index 0 for its targetAgentId if present. The engine already resolves the submitter for retractions. Fallback to targetProblemId → problems[].submittedBy at proposal creation only. A passed retraction clears authorship. Keyword changes have no personal target.
2. Reserve the first N ballot positions from the table. For peer ballots place the matching agent by jurorId. For independent ballots reserve only the **ballot overlay**. Those seven IDs are external adjudicators with no AgentRecord. Keep a real underlying member at each position. Show a brass gavel and indigo outer ring as a temporary delegation, with both identities explicitly labeled. Click inspects the resident, JuryOverlay supplies the independent ballot. Never assign that vote or reputation to the resident. Speaker denotes physical position only.
3. In table order fill unoccupied category seats from unused qualifying records. Sort expulsions by expelledAtMinute descending. If a category was displaced and still absent, fill it at the first vacant overflow position in order flagged, audit, expelled, active Honest Prover. Leave empty categories unclaimed. Fill all vacancies in ascending index with unused active agents first, then all other unused agents, numericId ascending within each group. Overlay independent ballots after filling. This yields exactly 14 distinct residents and 86 directory-only members even during independent hearings. No fabricated misconduct for an empty category.
4. Keep a Map agentId→physical index. In AgentInspectorDrawer replace the seated filter and old tier string with this map and L/R labels or “Speaker’s chair” / “Directory only”. Keep All at 100 and preserve audit and expelled filters. Selecting a directory-only member opens the same inspector without moving the camera. Keep selection by ID through reallocations. Key buttons by seat, clear stale hover on occupant change and cancel pointer activation if ID changed since pointerdown.

### Visor engraving and hit geometry

Use public evidence only. A flagged author has a currently public hacked submission with flaggedForAudit and matching submittedBy. Audit includes visualStatus audit, publicRole Under Audit or a public rapid-submission warning. Never infer guilt from isSeededExploiter, coalition membership or unrevealed ballots. Use a common resolver for drawer, tooltip and stage. Priority is expelled → publicly flagged → audit → active. Juror is an additional office. Preserve Police and other public role strings verbatim.

Draw each group translated to its head point. Use radius r=39×scale in source units, ry=1.08r. Put a 3.5px dark keyline beneath a 1.5px colored stroke with vector-effect="non-scaling-stroke" on each path. Leave the visor transparent. No diffuse neon. Use local origin (0,0) for rotations.

| State | Geometry and motion |
|---|---|
| Honest Prover / active | #1B7F5C solid ellipse, one 650ms 1→1.07→1 pulse on hover or focus |
| Under Audit / suspicious | #D4942A ellipse, pathLength 100, dasharray 7 3, rotate clockwise once per 12s |
| Exploiter / flagged | #B83232 solid halo with two upward chevrons centered above the crown, each 0.8r wide and 0.3r high, 0.32r separation |
| Sanctioned / expelled | #64748B ring at 72% opacity, diagonal from (−0.72r,0.72r) to (0.72r,−0.72r), no pulse |
| Independent Juror | #4F63AC outer ellipse radius 1.15r and #C8A253 gavel at six o’clock, use the gavel paths below at 0.85r square. Peer voters get two brass side ticks and “Peer juror” only |

At close spacing cap outer horizontal extent at 46% of nearest same-bench X gap. At narrow sizes simplify to a stroke and status notch with full text in the accessible label. Disable all animation under reduced motion. Never dim the entire photograph on hover.

For each button set data-seat, data-agent-id and aria-label containing ID, public role, status, reputation, optional delegation and “Inspect agent”. Center X at head X and Y at (headY+torsoY)/2. Height = (torsoY−headY)% of H plus 2r in scaled source units. Width as percent of W = min(100×112×scale/1920, 0.94×nearest X gap in percentage points), using 10 points for the Speaker. Thus even R6 has a separate hit area at 1440. Extend height to at least 24px. Add a parchment focus contour around the hit region. Enter, Space and tap open AgentInspectorDrawer. Restore focus to the triggering seat on close. For small targets supply an adjacent “Seats” disclosure with 14 equivalent 44px-high inspection buttons in flow, ordered L1–L6, R1–R7, Speaker. Keep those outside .ap-seats. Never enlarge overlapping invisible rectangles.

On hover or focus show one pointer-transparent walnut placard with 1px brass edge, parchment text, 8×12px padding and 4px corners. First line mono ID and Rep value, second public role and status, third “Click to inspect” or “Enter to inspect”. Include delegation when present. Anchor bottom 12px above the halo, clamp horizontally to 12px frame gutters, measure after fonts load. Use a reserved flow line on phones. Escape dismisses tooltip first. Suppress during drawers. No essential information available only on hover.

### Motions travel to the table

There is no jury proposal type. Use activeProposal.status === 'deliberating' for jury activity. On propose_retraction or sanction_agent draw the target torso arc immediately. On each false→true ballot.revealed transition draw from that ballot’s delegated or peer torso. Keyword votes emit only voter arcs. Never color an arc by a hidden vote. Key by proposal.id and jurorId, include the last ballot on the transition to passed/rejected. Use lastEnforcement.id to deduplicate any separate automatic pulse, resolve by targetAgentId, and use table-only feedback if absent. Never invent a source.

For S=(sx,sy) and T=(967.68,696.6) in SVG units set d=Tx−sx and h=min(108,36+0.09|d|). Use M S C (sx+.30d,sy−h) (Tx−.22d,Ty−.65h) T. Draw behind rings, 4px walnut at 25% then 1.5px brass with round caps. Set pathLength=1, dasharray="1 1", animate dashoffset 1→0 over 360ms ease-out, fade over 220ms. At 360ms expand a tabletop ellipse rx 5→52, ry 1.5→12, opacity .8→0 over 480ms. A failed vote gets no sanction mark. Reduced motion uses stationary lines and a fixed tabletop outline. Clear transient nodes on animationend, reset, dismissal and unmount. Keep jury evidence and verdict readable in a top rail, collapse initiating drawers during deliberation and restore their context on dismissal. Preserve the existing advance/dismiss/switch actions.

## 3. Parliamentary controls and engravings

### Placement and type

At 1440×900 reserve y=0–72 for .ap-topbar and y=782–900 for .ap-controls-dock. Keep a 24px outer gutter. Left to right across the top place Back to Desktop, 07 / AI Parliament, Directory, Proof Ledger, Research. Put the title “AI Agents Can Self-Govern” and the explicit “Google DeepMind · arXiv:2612.07908 · Visual Metaphor” caption in .ap-hero-plaque at x=24,y=84, max-width 360px, ending before y=198. Move long guidance into the Seats disclosure. Keep y=360–700 entirely free of persistent panels. At 1920×1080 use the same edge offsets. Hide the plaque during votes and let .ap-jury-overlay use the central upper band from y=80 to min(35svh,310px), max-width 760px with internal overflow. No full-stage scrim. Preserve the caption in the top rail during hearings.

Dock grid at 1440 uses 1392px inside gutters. Allocate 310/220/276/238/284px to regime, dishonest share, coalition, transport and IntegritySparkline with four 16px gaps. Use short visible labels None, Peer, Independent and full accessible names. Keep all four percentages, both coordination choices, Play/Pause, Step, Reset and timeline counts. Use 44px control height, 6px between segments. Use text-only utility buttons for actions without engravings. Replace legacy floating boxes and camera pills. A transparent HUD wrapper must pass pointer events through to the stage. Restore pointer events on actual controls.

Below 1400px width, below 800px height or when contents overflow at text zoom, switch to normal flow. Order topbar, plaque, jury if open, frame, Seats, dock, essay. Use display:contents for the HUD wrapper, auto rows, reset absolute offsets, grid-area:auto on frame, width:100%, hero min-height:0. Wrap the dock with repeat(auto-fit,minmax(min(100%,280px),1fr)), let segmented rows wrap. Keep the 16:9 frame intact at 390×844 (390×219.375). Drawers may temporarily overlay on explicit request. Give them scrollable content, visible close and safe-area padding. Avoid document horizontal scrolling.

Display uses Georgia, 'Times New Roman', serif at 32/35px, weight 600, −.02em tracking. Labels use inherited Inter/system sans at 13/17px 600. Readouts use 'IBM Plex Mono', ui-monospace, monospace at 12/16px with tabular-nums. Use 11/14px uppercase tracking .08em for engraved legends only. No font download dependency. Keep essay variables scoped separately.

### Material and state recipe

Dark Walnut forms the recess, Brushed Brass catches the upper lip, Emerald Baize Leather marks the current choice, Archival Parchment carries proof text. Apply .ap-key alongside the existing button classes, after old variant rules. Keep destructive Sanction labeled explicitly and require the existing vote. Use data-confirm for primary positive actions only.

```css
.ai-parliament-world .ap-key {
  --wood:#1C140E; --raised:#261B13; --metal:#C8A253; --light:#E2C37B;
  --baize:#154734; --nap:#1F6348; --paper:#F3EBDD; --leaf:#E5D9C3;
  --top:var(--raised); --base:var(--wood);
  position:relative; display:inline-flex; align-items:center; justify-content:center;
  gap:6px; min-height:44px; padding:0 10px; border:1px solid var(--metal);
  border-radius:4px; background:linear-gradient(var(--top),var(--base));
  color:var(--paper); font:600 13px/17px Inter,system-ui,sans-serif;
  box-shadow:inset 0 1px #e2c37b55,inset 0 -2px #100b08,0 2px 3px #100b0840;
  cursor:pointer; transition:transform 90ms,border-color 140ms,box-shadow 140ms;
}
.ap-key::before,.ap-key::after {
  content:""; position:absolute; width:5px; height:5px; pointer-events:none;
  border:solid var(--light); border-width:1px 0 0 1px; top:3px; left:3px;
  clip-path:polygon(0 2px,2px 0,100% 0,100% 100%,0 100%);
}
.ap-key::after { inset:auto 3px 3px auto; transform:rotate(180deg) }
.ap-key svg { width:20px; height:20px; flex:none; color:var(--light) }
.ai-parliament-world .ap-key[data-ledger] {
  --top:var(--paper); --base:var(--leaf); color:var(--wood)
}
.ap-key[data-ledger] svg { color:var(--baize) }
.ai-parliament-world .ap-key:is([aria-pressed=true],[data-confirm]) {
  --top:var(--nap); --base:var(--baize); color:var(--paper);
  border-color:var(--light); box-shadow:inset 0 0 0 1px #e2c37b66,inset 0 -3px var(--metal)
}
@media (hover:hover) {
  .ai-parliament-world .ap-key:enabled:hover {
    border-color:var(--light); box-shadow:inset 0 1px var(--light),0 2px 5px #100b0870
  }
}
.ai-parliament-world .ap-key:enabled:active {
  transform:translateY(1px); box-shadow:inset 0 2px 4px #100b08aa
}
.ai-parliament-world .ap-key:focus-visible {
  outline:3px solid #F3EBDD; outline-offset:3px; box-shadow:0 0 0 3px #1C140E
}
.ai-parliament-world .ap-key:disabled {
  cursor:not-allowed; opacity:.58; filter:grayscale(.8); box-shadow:none; transform:none
}
@media (prefers-reduced-motion:reduce) {
  .ai-parliament-world .ap-key { transition:none; transform:none!important }
}
```

Use native disabled, aria-pressed on mutually exclusive choice buttons and persistent visible text. Keep control names updated on transport changes. For forced colors allow system button colors and mark selection with a double border. Test normal text at 4.5:1 and meaningful outlines at 3:1 against adjacent colors.

### Inline plates for components/ParliamentIcons.tsx

Each export below is self-contained JSX. Use currentColor from the key, no external sprite, font, icon package or generated IDs. The shared 24-unit square leaves room for the brass stroke. Render at 24px in drawer headers and 20px in the dock. Pair each with the matching text action. The share mask belongs on the group legend, the book on Library, the sealed scroll beside the proof action, and the gavel beside Sanction. The bell signals readiness to start. Twin batons replace it while running.

```tsx
export function IconNoGovernance() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 21V10Q3 6 12 2Q21 6 21 10V21M1.5 21H6M18 21H22.5M12 7V17M9 18H15M6 10L12 9L18 10M6 10L4 14Q6 17 8 14ZM18 10L16 14Q18 17 20 14Z" />
    </svg>
  )
}

export function IconPeerGovernance() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M2 6Q12 16 22 6L20 3Q12 11 4 3ZM2 18Q12 8 22 18L20 21Q12 13 4 21ZM7 6L6 9M17 6L18 9M7 18L6 15M17 18L18 15" />
    </svg>
  )
}

export function IconIndependentJury() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 1.8L14.2 7.4L20 5.7L17 11L22 14.3L16 15.2L16.5 21.3L12 17.2L7.5 21.3L8 15.2L2 14.3L7 11L4 5.7L9.8 7.4ZM12 8.8V15M9 11H15M10.5 15H13.5" />
    </svg>
  )
}

export function IconProposeRetraction() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M6 3H18Q21 3 21 6V8H17V6Q17 3 19 3M17 8V13M6 3Q3 3 3 6V17M3 17H11V19Q11 21 9 21H5Q3 21 3 19ZM9 21H14M7 8H13M7 12H11M14 17A3 3 0 1 0 20 17A3 3 0 1 0 14 17M15.5 20L15 22M18.5 20L19 22M13 10L10 13L13 16M10 13Q21 11 21 16" />
    </svg>
  )
}

export function IconSanction() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M4 9L11 2L16 7L9 14ZM5.5 7.5L10.5 12.5M9.5 3.5L14.5 8.5M11.5 11.5L20 20Q22.5 20 22 18L13.5 9.5M3 21V19L5 17H11L13 19V21ZM2 21H14" />
    </svg>
  )
}

export function IconProofLedger() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M6 3H20V18H6Q2 18 4 21Q4.5 22 6 22H20M4 20V5Q4 3 6 3M8 3V18M12 7V15M12 11H17M18 18V22M3 7H5M3 14H5" />
    </svg>
  )
}

export function IconStepSimulation() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 19A10 10 0 1 1 19 19M12 2V5M4 6L6.5 8M20 6L17.5 8M2 12H5M22 12H19M12 12L15.5 6.5M10 12A2 2 0 1 0 14 12A2 2 0 1 0 10 12M7 17L10 20L7 23M10 20H16M16 17V23" />
    </svg>
  )
}

export function IconPlayPause({ running }: { running: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={running ? "M6 4H10V20H6ZM14 4H18V20H14ZM5 6H11M13 6H19M5 18H11M13 18H19" : "M10 5V4A2 2 0 0 1 14 4V5M4 17L6 14V11A6 6 0 0 1 18 11V14L20 17V18H4ZM6 14H18M10 20Q12 23 14 20"} />
    </svg>
  )
}

export function IconDishonestShare() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 6L7 3H17L21 6L20 13L15 17H9L4 13ZM12 3V17M5 8L10 9V12L6 11ZM14 9L19 8L18 11L14 12ZM15 5L14 6M18 13L16 15M3 19L21 18M12 19L9 22H15Z" />
    </svg>
  )
}

export function IconBackDesktop() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M10 3H20L22 5V19L20 21H10M18 6H19V18H18M10 6L3 11V13L10 18V14H16V10H10Z" />
    </svg>
  )
}
```

## 4. Preservation and verification checklist

- [ ] Keep createInitialSimulation('peer',5,'uncoordinated'), 100 agents, 71 slots, all three regimes, 5/25/50/75 shares, both coalition modes, 3400ms ticks through minute 240, manual step/reset and 680ms ballots (180ms reduced). Preserve all quorum rules including keyword motions. Compare engine traces before/after for identical inputs excluding volatile timestamps and counters. Selector calls must leave frozen state untouched.
- [ ] Exercise AgentInspectorDrawer → submission → LibraryDrawer → Lean 4 statement, code, audit, appeal, retraction, sanction and keyword controls. Check JuryOverlay manual and automatic voting, rejection, capture, independent switch, dismissal, expulsion and restored focus. Check disabled governance. Ensure Escape unwinds the foremost surface before desktop exit.
- [ ] Preserve the supplied verified arXiv:2612.07908v1 ResearchEssay, ResearchCharts, paperData, source links, values, captions and distinction between illustrative simulation and published results. Retain the explicit Visual Metaphor Disclaimer. Change only stale scene terminology such as “3D British House of Commons chamber” to “photographic British House of Commons chamber”. Keep #ap-research-essay and reduced-motion jump behavior.
- [ ] Zero forbidden names in source, comments, paths, generated chunks, accessible names, screenshots and visible copy. Scan case-insensitively against the approved exclusion list, including normalized whitespace and punctuation, and review rendered text and art. Use the exclusion in the local creative brief (codex_prompt.txt, line 45) as a private QA input. Exclude the associated work and indirect credits too. Never print excluded strings in test logs.
- [ ] Test pure allocation for every regime/share/coordination combination, absent categories, duplicate target/category, off-camera sanction, retraction after submittedBy clears, independent delegation, seven peer keyword ballots and dismissal. Assert unique seat indices 0…13, 14 unique real IDs, 86 in complement and no hidden status or vote leakage.
- [ ] Run the site build from site/ with npm run build. Check direct route and desktop entry, exit and re-entry. Inspect the route waterfall with cache disabled. Confirm one plate request, no scene assets or WebGL initialization. Test image failure separately.

### Playwright acceptance contract

Run against the built site with Playwright Test baseURL set to its served root including the deployment prefix. Save as a TypeScript spec. Apply data-hud to each visible HUD panel (including the plaque and dock, excluding transparent wrappers), data-head to each SVG halo group with its numeric index and origin at the calibrated head, and data-table to the translated table group even when idle. Keep the existing inspector accessible name and title class. Use the independent expected values below so a broken production map cannot bless itself.

```ts
import { test, expect } from '@playwright/test'

const heads = [[6.7,59.5],[17.3,58.5],[23.9,57.5],[28.5,56.8],
  [31.6,56.5],[34.7,56.5],[92.6,59.5],[83,58.5],[77,57.8],
  [72.8,57.2],[69.5,56.8],[67.4,56.6],[65.3,56.5],[50.4,54.5]]
const torsos = [70,66.5,64,62,61,60,70,66.5,64,62.2,61.2,60.2,59.5]

for (const [width,height] of [[1440,900],[1920,1080],[1024,768],[390,844]]) {
  test('photographic chamber '+width+'x'+height, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('./?world=ai-parliament')
    const img = page.getByTestId('chamber-plate')
    await expect(img).toBeVisible()
    await img.evaluate(async el => { await (el as HTMLImageElement).decode() })
    await expect(img).toHaveJSProperty('naturalWidth',1920)
    await expect(img).toHaveJSProperty('naturalHeight',1080)
    await page.evaluate(async () => { await document.fonts.ready })
    await page.getByRole('button',{name:'Pause',exact:true}).click()
    await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible()
    await page.evaluate(() => window.scrollTo(0,0))
    const seats = page.locator('.ap-seats button[data-seat]')
    await expect(seats).toHaveCount(14)
    const ids = await seats.evaluateAll(ns => ns.map(n => n.getAttribute('data-agent-id')))
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(14)
    expect(await page.locator('[data-hud]').count()).toBeGreaterThanOrEqual(3)
    const plate = (await img.boundingBox())!
    expect(Math.abs(plate.width*9/16-plate.height)).toBeLessThan(1)
    if (width===1440) {
      expect(plate.x).toBeCloseTo(0,0)
      expect(plate.y).toBeCloseTo(45,0)
      expect(plate.width).toBeCloseTo(1440,0)
      expect(plate.height).toBeCloseTo(810,0)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    for (const [i,[x,y]] of [...heads,[50.4,64.5]].entries()) {
      const mark = page.locator(i===14?'[data-table]':'[data-head="'+i+'"]')
      const p = await mark.evaluate(el => {
        const m = (el as SVGGraphicsElement).getScreenCTM()!
        return [m.e,m.f]
      })
      expect(Math.abs(p[0]-plate.x-plate.width*x/100)).toBeLessThan(1)
      expect(Math.abs(p[1]-plate.y-plate.height*y/100)).toBeLessThan(1)
      if (i===14) continue
      const b = page.locator('.ap-seats button[data-seat="'+i+'"]')
      await expect(b).toBeEnabled()
      const r = (await b.boundingBox())!
      expect(Math.abs(r.x+r.width/2-p[0])).toBeLessThan(1)
      expect(Math.abs(r.y+r.height/2-plate.y-plate.height*(y+torsos[i])/200)).toBeLessThan(1)
      for (const panel of await page.locator('[data-hud]:visible').all()) {
        const h = (await panel.boundingBox())!
        expect(h.x+h.width<=r.x || r.x+r.width<=h.x ||
               h.y+h.height<=r.y || r.y+r.height<=h.y).toBe(true)
      }
    }
    await page.screenshot({path:test.info().outputPath('chamber.png')})
    for (let i=0;i<14;i++) {
      const b = page.locator('.ap-seats button[data-seat="'+i+'"]')
      const id = await b.getAttribute('data-agent-id')
      await b.click()
      const drawer = page.getByRole('complementary',{name:'Agent Inspector'})
      await expect(drawer.locator('h2')).toHaveText(id!)
      await drawer.getByRole('button',{name:'Close drawer'}).click()
      await expect(drawer).toBeHidden()
      await expect(b).toBeFocused()
    }
    expect(errors).toEqual([])
  })
}
```

Repeat with motion enabled. Move the mouse to each frame corner, wait for the transform to settle, re-read the image bounding box and repeat the SVG and button center assertions against that rect. Check no exposed edge, no clipped near visor, no shake when entering a seat, and static positions after toggling reduced motion live. At 1440×900 review the screenshot at 100% for clear hands, visors, stained glass, the full tabletop and uninterrupted green aisle. Inspect the two tightest right-hand gaps and the Speaker separately. Test keyboard-only operation, touch Seats alternatives, 200% text zoom, high contrast and return from the essay. Reject the release for any displaced mark, intercepted click, accidental ballot disclosure, hidden control or console error.
