# Social RL Lab · Three independent instrument worlds

Implementation specification for `worlds/sprints-1-4-preview` following `4a854cc`. This handoff changes documentation only.

## Art direction and release boundary

At thumbnail size, hide all words. 01 stays a warm book page. 02 reads as a pale rectangular machine with twin black meters. 03 has a tall binding, dark title plate and a square illustrated basin. 04 fills the viewport with a dark drafting grid, luminous paths and a clipped switchboard. Reject a build if swapping typography and colors would make any two compositions interchangeable.

| Route | First question | First action | Persistent visual anchor |
|---|---|---|---|
| `?world=kl-judges` | Existing monograph | Unchanged | Archival paper |
| `?world=offline-rl-dpo` | What changes beyond observed support? | Flip OOD SHIFT | Rack aligned with two instrument wells |
| `?world=social-influence` | Whose next action changes? | Inspect an agent and its alternative | Indexed map beside a specimen sheet |
| `?world=paired-arena` | Can the solver escape a trap the protagonist cannot? | Draft a wall or preview a proposal | Editable blueprint and binary return gauges |

**Freeze 01 completely.** Leave `site/src/worlds/TetherObservatoryWorld.tsx`, `site/src/worlds/shared/EditorialSprintShell.tsx`, `site/src/styles/sprints-editorial.css`, `site/src/worlds/instruments/sprint1/**`, shared instrument components, global resets, existing font variables and the four run files byte-identical. Leave obsolete 02–04 editorial selectors dormant. No cleanup pass. Preserve desktop, portals, routing, history and Agreement Machine.

### Reference translation

Use the supplied Rams ten-principles grid, T3 grille, ET66 keys and Teenage Engineering restraint to assign each function a physical position. Use the Walkable Atlas and Alex Cui map directions for indexing, negative space and marginal lettering. Botanical plates suggest fine leaders from a specimen to its evidence. Use the [aerospace telemetry study](https://dribbble.com/shots/27317600-Dashboard-Design-Aerospace-Exploration-Telemetry-Interface) for simultaneous monitoring, and the supplied Craftwork Oxide direction for flush monospace divisions. Apply exhibition-site pacing through changes in scale and whitespace. Draw everything locally. No copied screenshots, stock dashboard assets, generic icon packs, emoji, glass, decorative gradients, floating badges, WebGL or cinematic loaders.

## Implementation map

All paths below are relative to `site/src/`. Keep existing named exports and props `{ reducedMotion, onExitToDesktop }`. Each world owns its entire main landmark, navigation, heading, instrument arrangement, explanation and ledger. Remove shell imports and chapter callbacks only in these three entries. No shared visual wrapper or inherited `.editorial`, `ed-*` or `folio` classes. Replace editorial FigureShell/RangeField markup locally with semantic figures and labeled native inputs. Keep measurement hooks.

| Existing entry and root | Existing instruments to recompose | New files |
|---|---|---|
| `worlds/BeyondTheSurveyWorld.tsx` · `main.br-world` | `worlds/instruments/sprint2/SupportExplorer.tsx` | `styles/sprint2-braun.css`, `worlds/instruments/sprint2/BraunIcons.tsx`, `worlds/instruments/sprint2/SpecSheet.tsx` |
| `worlds/LivingCommonsWorld.tsx` · `main.at-world` | `worlds/instruments/sprint3/CommonsGrid.tsx`, `worlds/instruments/sprint3/InfluenceDiagnostic.tsx` | `styles/sprint3-atlas.css`, `worlds/instruments/sprint3/AtlasIcons.tsx`, `worlds/instruments/sprint3/FieldNotes.tsx` |
| `worlds/TrialworksWorld.tsx` · `main.ft-world` | `worlds/instruments/sprint4/RegretMaze.tsx`, `worlds/instruments/sprint4/AuditTrace.tsx` | `styles/sprint4-flight-test.css`, `worlds/instruments/sprint4/FlightIcons.tsx`, `worlds/instruments/sprint4/TelemetryLedger.tsx` |

Import each stylesheet from its owner. Scope every selector, custom property, animation and SVG resource ID with `br-`, `at-` or `ft-`. Use React useId for repeated SVG defs. Set each root to relative, isolated, z-index 30, min-height 100svh, border-box throughout. Explicitly set inherited type, ink, background and native control font. Document scroll only. All tracks shrink with min-width:0. No overflow masking to pass mobile checks.

### Nonvisual contract

Add `worlds/shared/useInstrumentWorld.ts` for 02–04 only. Use the existing exports of `worlds/shared/sprintSlotValidation.ts` and record types from `data/sprints/types.ts`. For N = 2, 3, 4 import the corresponding `data/sprints/sprintN-run.json` in the entry and call the hook with the literal route ID and SprintNRunRecord generic. Mirror this logic inside the hook.

```ts
const meta = EDITORIAL_SPRINT_META[id]
const validated = validateSprintRunSlot<TRun>(rawSlot, id)
const provenance = getSandboxBadgeText(meta.sprint, validated)
```

Return metadata, validation result, provenance, heading ref and effective reduced motion. Keep metadata first-action guidance, research question, model limitations and explanatory content beside the relevant interaction. Use registry labels where needed. Show provenance in plain text directly beside every sandbox, including the audit. On entry scroll to top, focus the sole h1 (tabIndex -1, preventScroll), set the existing sprint document title and restore on cleanup. Combine prop with live prefers-reduced-motion changes. Remove listeners and timers on unmount. Escape invokes onExitToDesktop once unless prevented, composing or editing a form field. Explicit exit uses the same callback. Native anchors in registry sprint order use `?world=${id}#world/${id}`, accessible names `Sprint ${padded}: ${navTopic}`, aria-current=page on one link. Keep a focus-visible skip link to the instrument.

### Fonts

`site/index.html` currently loads the app through /src/main.tsx with no Google Fonts link. Keep it intact. Install only the active world's stylesheet link in head on mount, remove on cleanup, reuse an existing matching link without taking ownership. URLs in sprint order:

```text
https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500&display=swap
https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;600&display=swap
https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=JetBrains+Mono:wght@400;500&display=swap
```

Fallbacks in order by role are Arial/system-ui/sans-serif, Georgia/serif and ui-monospace/monospace. Use tabular-nums for data, font-synthesis:none. Recheck canvas after fonts.ready. Font failure must leave every label accessible.

## 02 · Beyond Support — Offline RL vs DPO

**Surface.** Concrete #E4E1DC surrounds a single flush #F2F1ED chassis. Use #191919 ink, 2px perimeter and 1px internal rules. #5C5C5C secondary copy, #9E9D98 hardware divisions and dim ticks. #191919 wells with #F2F1ED labels. Reserve #E84E1B exclusively for powered LED, engaged rocker detent and live OOD divergence marker. Simulate the lit LED with a solid core and concentric ink ring. No shadows. Radius 0 except 2px on keys and circular marks. A 120×24px strip on the nameplate uses radial-gradient(circle,#191919 1px,transparent 1.1px) 0 0/6px 6px. Keep it clear of type.

**Composition at 1440×900.** Outer inset 32px horizontal, 24px top. Within 1376px border-box place a 64px nameplate reading “SRL-02 · SUPPORT ANALYZER”, LED, grille, 01 / 02 / 03 / 04 and Desktop. Follow with a 112px ruled identification row. Set “Beyond Support” in IBM Plex Sans 500 60/62px with −.035em tracking, comparison subtitle and first action in the adjacent track. Use a contiguous grid of 304px minmax(0,1fr) minmax(0,1fr), no gaps, 20px cell padding. The left rack sticks at 16px within the instrument only. Right tracks hold aligned dark meters above a shared breakdown. Begin the full-width engineering sheet immediately after the instrument. Avoid hero whitespace. Body Plex Sans 400 16/24, emphasis 500, explicitly cap headings and strong at 500. Plex Mono 400 13/19 for scales and tables, 500 24/30 for values.

**Signal path.** Keep b, shiftOod, selectedPairId and memoized buildSupportSnapshot in the entry. Leave `worlds/instruments/sprint2/supportModel.ts` untouched. In .br-rack order OOD SHIFT OFF / ON, β, pair matrix, Reset. One role=switch with aria-checked, moving black paddle and a labeled active end. Native range 0.1–2.0 step 0.1 with 20 etched ticks, 16×28 rectangular thumb, 44px hit track and one-decimal output. Use two labeled radio rows ID and OOD, columns −2 through +2. Clicking either plot selects the same radio and updates both plots. Reset restores 1.0, off, ood:0.

.br-meters uses the existing measured SVG widths and 216px plot height. Left shows z on 0–8, ticks every 2, ID circles and OOD diamonds. Right shows raw Q hollow square, capped Q solid square and independent utility cross on −3…4, ticks every 1. Join raw and safe marks with a thin rule. Outline selection twice. Orange marks only the shifted selected OOD divergence, with a labeled bracket and white keyline. Keep all ten marks per series selectable via the matrix. Provide accessible selected values and textual equivalents. Below, align chosen/rejected policy and reference log terms, mPi, mRef, z, sigmoidZ, loss, qCap, qRaw, qSafe, utility and gamingGap by decimal point. Read PairMetrics directly, round only for display. Distinguish the toy value model from DPO, which has no learned Q surface. Explain why clipping and preference margins can disagree.

```css
.br-rocker { position:relative; min-height:48px; padding:0 16px; border:2px solid #191919; border-radius:2px; background:#F2F1ED; color:#191919; transition:background-color 90ms linear }
.br-rocker::after { content:""; position:absolute; bottom:4px; left:8%; width:34%; height:3px; background:#191919; transition:transform 90ms linear }
.br-rocker[aria-checked=true]::after { transform:translateX(147%); background:#E84E1B }
.br-rocker:active > span, .br-reset:active > span { transform:translateY(1px) }
```

Reset is a square outlined key with inset printed baseline. Hover reverses ink and panel on reset, underlines the target end on rocker. No spring motion.

## 03 · Shared Ground — Multi-Agent Social Influence

**Surface.** #E7ECE7 mineral linen, #0F241E forest ink and header, #EEF2EC chalk lettering. #516B62 secondary legends. #1D3B32 rules with 10px registration crosses centered on opposing corners. Set this decorative inline SVG behind the spread, absolute inset 0, width/height 100%, pointer-events none, aria-hidden. Opaque map and reading surfaces protect legibility.

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" opacity=".09">
 <defs><pattern id="at-contours" width="360" height="240" patternUnits="userSpaceOnUse">
  <g stroke="#516B62" fill="none" stroke-width=".85">
   <path d="M0 80C90 80 65 12 160 12S270 80 360 80M0 100C95 100 80 32 160 32S265 100 360 100M0 120C105 120 96 52 160 52S255 120 360 120"/>
   <path d="M36 182C36 112 194 101 225 161S36 252 36 182ZM59 180C59 130 180 126 201 164S59 230 59 180Z"/>
  </g>
 </pattern></defs><rect width="100%" height="100%" fill="url(#at-contours)"/>
</svg>
```

**Composition at 1440×900.** Full-height 88px left rail with sticky index I · II · III · IV stacked, “PLATE 03 · SHARED GROUND” set writing-mode:vertical-rl and rotated 180deg, return at foot. Rotate text only. Remaining 1352px starts with a 152px forest plate, 40px inline inset. Cormorant Garamond 600 100/100px title on left, contextual question in chalk on right. Below use 40px inline margins, 28px top, 32px gutter, 7fr 5fr columns (approximately 723/517px). Align map neatline and diagnostic sheet tops. Center a 500px square basin inside a 552px indexed frame, with the mode key above and legend/transport immediately below. Right has 24px padding and a 500 38/40 serif specimen heading. Plus Jakarta Sans 400 16/25 body, 600 13/18 legends. JetBrains Mono 400 12/18 coordinates, 500 16/22 KL readouts. Field notes span both columns below.

**Map truth.** Keep `worlds/instruments/sprint3/commonsModel.ts` unchanged. GRID_SIZE is 10. Draw A–F and 1–6 as six equal survey sectors on the outer collar only, centered at (i+.5)/6, with short boundary ticks. Label “Survey sectors · 10×10 simulation”. Inner grid and hit testing always use ten cells per axis and existing device-pixel scaling. Report model x,y separately. Keep compass watermark in the collar. Use double indigo river lines at RIVER_ROW in Cleanup, terracotta diagonal waste hatching and outlined berry clusters for apples. Mark A/B/C with letters and distinct circle/square/diamond outlines. Keep canvas selection synchronized with accessible agent buttons and renderTextBoard equivalent.

**Intervention.** Preserve LivingCommonsWorld state, Harvest/Cleanup switching, λ 0–2 step .05 default .50, selected A, paused start, 250ms playback, visibility pause, step and reset. Group botanical mode keys above the map, ruler slider and play/pause, single tick, reset below. Keep tick, resources and returns visible. Inspecting an agent updates directed edges and legal alternative actions. Show edge.miNats in nats with arrowheads, width normalized against maxMi with zero guard. Distinguish expected influence from an individual intervention's KL. Retain existing caveat and three-tick paused inset. Show factual baseline #1F3B5C solid, cooperative influence #227C6B double stroke, counterfactual #C4573A dashed. Give lighter marks dark outlines. Ghost preview never commits state. Keep overlay control and alternative-action behavior during playback consistent with current guards.

```css
.at-key { position:relative; isolation:isolate; min-height:44px; padding:8px 14px; border:1px solid #1D3B32; background:#E7ECE7; color:#0F241E; border-radius:0 }
.at-key::before { content:""; position:absolute; inset:0; z-index:-1; background:#0F241E; transform:scaleX(0); transform-origin:left; transition:transform 160ms linear }
.at-key:is(:hover,[aria-pressed=true])::before { transform:scaleX(1) }
.at-key:is(:hover,[aria-pressed=true]) { color:#EEF2EC }
.at-key::after { content:""; position:absolute; inset:-3px; pointer-events:none; background:linear-gradient(#1D3B32 0 0) left top/7px 1px,linear-gradient(#1D3B32 0 0) left top/1px 7px,linear-gradient(#1D3B32 0 0) right bottom/7px 1px,linear-gradient(#1D3B32 0 0) right bottom/1px 7px; background-repeat:no-repeat }
```

Keep labels legible throughout wipe via an identically aligned chalk copy clipped to the advancing fill (aria-hidden) over a permanent ink label. Apply hover only on hover-capable devices. Selected keys also carry an engraved underline.

## 04 · Solvable Traps — PAIRED & Automated Red-Teaming

**Surface.** #0B0D10 edge to edge. Layer horizontal and vertical 1px linear-gradient grid lines rgba(232,236,244,.055) every 24px. #11151C bays, rgba(232,236,244,.14) hairlines, 12px diagonal cuts at top-right and bottom-left. #ECEFF4 primary, #7F8EA3 secondary. Use #F2A93B for protagonist, active objective and regret frontier, #E5484D for adversarial trap edits and explicitly high severity, #3DD68C for verified solvable paths. Use white text on dark with colored rules. No bloom. Bright traces use a crisp 4px dark casing with 2px colored core.

**Composition at 1440×900.** Sticky 64px opaque strip at top, z-index 4, reading “TEST BAY 04 // PAIRED ARENA”, steady outlined beacon “STATUS: SANDBOX”, [SPACE] Step [R] Reset [ESC] Exit, bay links 01 02 03 04, Exit console. Deck margins 24px, gap 16px, tracks minmax(0,1fr) 384px. Title band 96px with Barlow Condensed 700 uppercase 76/76px −.02em tracking and a right-aligned hypothesis. Deck starts at y=160. Center a 540px square maze in a 620px-high drafting frame with 16px L brackets, row and column indices 0–8 and 4px minor ticks every 6px, major every 24px. These are screen divisions, never physical measurements. Side headings Barlow Condensed 600 26/28. JetBrains Mono 400 14/21 body, 12/18 coordinates, 500 22/26 telemetry. Full-width audit terminal follows with 16px separation.

**Drafting.** Preserve `worlds/instruments/sprint4/mazeModel.ts` unchanged. RegretMaze retains layout, history, focused cell, player position, candidate pool and objective. Keep all 81 buttons with roving focus and arrow navigation. Default Wall retains existing wall toggle, add Clear as remove-only using commitLayout on changed walls only. Protect endpoints. Keep Start, Goal, Play, directional controls and Undo. Switchboard order is objective PAIRED REGRET / MINIMAX, Propose, Apply/Discard preview, tools, telemetry, Step/Reset maze. Use selectBestProposal on the current pool. Label preview explicitly, distinguish proposed edits by crimson crosshatch and removals by dashed open outlines. Discard restores committed readings. Keep no-candidate feedback.

Show evaluateMaze(displayedLayout) outputs. Plot protagonist solid amber and antagonist dashed mint with offset where coincident. Show blocked state when shortestPath is null, never a fictitious distance. Three two-state gauges rAnt, rPro and regret use exact returned 0 or 1 with numeric text. Explain regret as rAnt − rPro. Step advances a local path cursor one position on each existing trace, clamped independently. Disable at both ends reached. Reset cursor on layout, preview or objective change. No new rollouts. Preserve complete path text and manual play. Space steps and R resets maze only when focus is on deck background or heading, never on controls, grid cells, terminal or editable content. Ignore repeat, modifiers and prevented events. Scope single-key shortcuts to a focusable deck with visible hint, aria-keyshortcuts and focus ring. Escape follows world contract.

**Terminal.** Keep AuditTrace's Seed Prompt → Adversarial Mutator → Target Policy → Judge Audit → Frontier Archive order. Left numbered step list, center active record with monospaced diff, right local archive. Maintain visited gating, Back/Next, Restart, Clear archive and branch changes. Exact trimmed “oak” passes. “oak, a tree” highlights surplus suffix and follows existing deduplication and human-review path. Label as scripted. Severity filter buttons All / Unrated / High filter archive only, with aria-pressed. No severity field exists, so every current entry is Unrated. High shows “No rated high-severity entries”. Never infer severity from mismatch. Keep archive separate from run data.

```css
.ft-key { --ft-cut:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px)); position:relative; isolation:isolate; clip-path:var(--ft-cut); background:#7F8EA3; color:#ECEFF4; border:0; padding:10px 16px; min-height:44px; text-transform:uppercase }
.ft-key::before { content:""; position:absolute; inset:1px; background:#11151C; clip-path:var(--ft-cut); z-index:-1 }
.ft-key[aria-pressed=true]::after { content:""; position:absolute; inset:6px auto 10px 3px; width:3px; background:#F2A93B }
.ft-key:is(:hover,:focus-visible) { background:#ECEFF4 }
.ft-key:focus-visible::before { inset:3px }
.ft-key:active > span { display:inline-block; transform:translateY(1px) }
```

Use the same nested polygons for bay outlines with 12px cuts. Active keys include printed ON or a check notch. No blur, shadows or pulsing.

## Inline SVG production masters

Each row is the complete child markup for one inline React SVG. Use this exact wrapper for Braun. For Atlas change strokeWidth to 1.25 and strokeLinejoin to round. For Flight-Test retain 1.5 and miter. Set width and height to 24 for Atlas, 20 elsewhere, 64 for the compass watermark. All icons accompany text or a named button. Decorative SVGs never own input events. Power uses the orange fill only while on, otherwise fill none.

```tsx
<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false">{children}</svg>
```

### BraunIcons.tsx

```tsx
// Power LED
<g><circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="4" stroke="none" fill="#E84E1B"/></g>
// Boundary clamp
<path d="M7 3H3V17H7M13 3H17V17H13M10 5V15M6 10H14"/>
// OOD shift
<g><path d="M2 5H18V15H2ZM10 5V15"/><path d="M13 8H15V12H13Z" fill="currentColor"/></g>
// Oscilloscope
<path d="M2 10H5L8 3L12 17L15 10H18"/>
// Reset detent
<path d="M4 8A6.5 6.5 0 1 1 5 15M4 3V8H9M10 9V12"/>
// Return to desktop
<path d="M8 5L3 10L8 15M3 10H17V4"/>
```

### AtlasIcons.tsx

```tsx
// Compass rose
<g><circle cx="10" cy="10" r="6.5"/><path d="M10 1L12 8L19 10L12 12L10 19L8 12L1 10L8 8Z"/><path d="M10 1V10L8 8Z" fill="currentColor"/></g>
// Causal fork
<g><circle cx="4" cy="10" r="2"/><circle cx="16" cy="4" r="2"/><circle cx="16" cy="16" r="2"/><path d="M6 10H9L13 4H14M9 10L13 16H14"/></g>
// Play
<path d="M6 3L16 10L6 17Z" fill="currentColor"/>
// Pause
<path d="M5 4H8V16H5ZM12 4H15V16H12Z" fill="currentColor"/>
// Step
<path d="M4 4L13 10L4 16ZM16 4V16"/>
// Harvest berry
<g><circle cx="7" cy="13" r="3.5"/><circle cx="14" cy="12" r="3"/><path d="M7 9.5Q8 5 13 3M10 7Q4 8 3 3Q9 2 10 7ZM10 7L14 9"/></g>
// Cleanup river
<path d="M2 7Q6 3 10 7T18 7M2 12Q6 8 10 12T18 12M2 16Q6 12 10 16T18 16"/>
// Return to specimen index
<path d="M8 3H17V17H8M11 7H15M11 13H15M6 6L2 10L6 14M2 10H12"/>
```

### FlightIcons.tsx

```tsx
// Reticle
<g><circle cx="10" cy="10" r="6"/><path d="M10 1V6M10 14V19M1 10H6M14 10H19M9 10H11"/></g>
// Wall pen
<path d="M3 14L14 3L17 6L6 17H3ZM11 6L14 9M10 17H18"/>
// Adversary radar shield
<path d="M10 2L17 5V10L14 15L10 18L6 15L3 10V5ZM6 10A4 4 0 0 1 14 10M10 11L14 7"/>
// Regret delta
<path d="M10 3L18 17H2ZM8 13H12"/>
// Terminal trace
<path d="M3 5L8 10L3 15M10 15H17"/>
// Chamfered power exit
<path d="M6 3H4L2 5V15L4 17H16L18 15V5L16 3H14M10 2V10M6 8V12L8 14H12L14 12V8"/>
```

## Reserved figures and failure behavior

Expose a named “Reserved figures” region with data-slot-status equal to the validated status. Render exactly one data-figure-id per validated specification, in source order, including title, axes, description and explicit “Awaiting run”. Print slot model, sprint and raw status once per region. Keep all `site/src/data/sprints/sprint{1..4}-run.json` at `"status": "awaiting_run"`, `"runs": []`. No estimated checkpoints, example scores, empty result charts, progress percentages, artificial timestamps or sandbox-to-ledger writes.

| Owner | Source IDs in order | Presentation |
|---|---|---|
| SpecSheet | method-comparison, kl-support-diagnostics, q-value-distributions, eval-gaming-delta | .br-spec full-width table, 2px top rule, mono column heads, 8/28/24/27/13% number/title/axes/description/state widths |
| FieldNotes | collective-return, inequality-returns, resource-dynamics, influence-matrices | .at-notes captioned table, serif row headers, mono plate numbers 03.1–03.4, separate axis annotations, ruled observations and forest-stamped text state |
| TelemetryLedger | regret-returns, solvability-complexity, redteam-funnel, evaluator-agreement | .ft-ledger wrapping mono record viewer. Print validated status and empty runs array as JSON. Group first two under Maze and last two under Red-team. Serialize each reserved spec with JSON.stringify(spec,null,2) inside its own pre with white-space:pre-wrap and overflow-wrap:anywhere |

Invalid validation result takes priority. Set data-slot-status="invalid", show “Run data unavailable” and validated.reason as escaped text. Omit raw records and all figure rows, leave sandbox usable. Never conflate invalid with awaiting. If a future valid nonempty complete slot appears, display its true status and suppress awaiting labels. Do not invent a results renderer. Sprint 1 continues through its existing validator and ledger.

## Responsive contracts

Widths in CSS pixels, border-box, tested at 100% zoom. Desktop rules above apply from 1200px. Heights are targets for the specified reference sizes. Let content expand vertically for wrapping, translation or zoom. Never scale down the entire world.

| Width | Braun | Atlas | Flight-Test |
|---|---|---|---|
| 960–1199 | 20px outer inset, 252px rack and two equal meters, 12px cell padding, grille hidden | 64px rail, 24px margins, 20px gap, 55fr 45fr, basin min(440px,100% − 48px) | 16px margins, 12px gap, 324px board of switches, maze min(504px,100% − 48px), hints move below strip |
| 768–959 | 224px rack left, two meters stacked right, breakdown spans both columns | 56px rail, 20px margins, plate then diagnostic, 480px basin maximum | 12px margins, maze and 280px switches, 12px gap, terminal steps above record and archive |
| 480–767 | 16px inset, static horizontal rack with two control columns, stacked wells | 52px horizontal rail, 20px margins, one column, 448px basin maximum | static two-row strip, 16px margins, stacked deck, 432px maze maximum, switch groups in pairs |
| 320–479 | Follow phone recipe below | Follow phone recipe below | Follow phone recipe below |

**390×844 Braun.** 12px horizontal and top inset, 366px chassis. 96px two-row nameplate, first row model/LED/exit, second row links. Hide grille. 38/40px h1, 12px internal padding. Static rack with rocker and reset on one row, β full-width, then two rows of five 44px keys plus stub. First dark meter starts within the first viewport. Stack plots, keep 216px height and remeasure widths. Breakdown wraps as term/value pairs. Below 360px move row labels above keys. At <768px both light-world tables use stacked records with visible field labels and associated row headings, retaining table semantics or equivalent definition lists.

**390×844 Atlas.** Rail becomes a 52px horizontal index with upright numerals and return. Move colophon onto a 132px forest title plate, 52/54px title. 16px margins leave 358px plate with 24px collar per side and 310px basin. Mode keys, entire basin and transport appear before first fold. Stack λ, returns, specimen sheet, notes. Position agent selector before graph, alternative and inset. No sticky overlays.

**390×844 Flight-Test.** Static 104px strip in two rows, sandbox and exit above bay links. Move shortcuts into visible deck help. 12px margins, 44/44px heading. 366px frame with 21px collars and 324px maze (36px cells). Objective and Wall/Clear immediately below maze, then proposal and remaining tools, gauges and step/reset. Single-column terminal with wrapping numbered steps and records. Use floor((available frame width − 42px)/9) for cell size. Keep individual cells ≥24px and provide 44px directional/play controls.

**All sizes.** Targets outside dense grids at least 44×44px. Focus outline 3px with 3px offset, ink on light and chalk on dark, inset on clipped controls. No focus clipping under sticky elements, use scroll-margin-top. Body contrast ≥4.5:1, large type and meaningful graphics ≥3:1. Reinforce thin low-contrast divisions with labels and high-contrast outlines. Use text, shape and pattern for every state. Under either reduced-motion signal disable transitions, wipes, path drawing and smooth scroll, retain immediate state changes and user-controlled simulation. Keep live announcements polite for discrete actions only.

## Playwright release gate

Future implementation tests belong in `site/tests/sprint-identities.spec.ts`. Establish pre-change Sprint 1 baselines first. Run `npm run build` in site, serve with `npm run preview -- --host 127.0.0.1 --port 4173`. Use a Playwright harness against that origin. Run Chromium and WebKit at 1440×900 and 390×844, deviceScaleFactor 1, plus touch at 390×844 DPR 3. Pin browser, OS and fonts per snapshot. Wait for the routed main, matching font stylesheet, document.fonts.ready and two animation frames. Confirm actual faces loaded via document.fonts.load returning nonempty arrays. Capture viewport and full-page images with animations disabled and simulations paused. No arbitrary sleep.

1. **Isolation.** Visit all four direct URLs fresh and via nav. Assert one main, one h1, correct active link, initial h1 focus and working Desktop/Exit and Escape. Verify 01 still matches pre-change screenshots with maxDiffPixels 0 in the same environment, including after returning from each new world. For 02–04 require exactly one corresponding root, zero .editorial descendants or ancestors, computed background rgb(228,225,220), rgb(231,236,231), rgb(11,13,16) respectively. Verify h1 family and weight, no pageerror, console error or horizontal document scroll.
2. **Geometry.** At desktop compare bounding boxes within 2px of specified widths. Rack left of both aligned wells, rail left of plate left of sheet, maze left of switches above terminal. At phone assert vertical order, 310px basin and 324px maze, first meter top <844, transport bottom ≤844 and Wall visible before scroll. Repeat overflow and keyboard reachability at 320, 479, 480, 767, 768, 959, 960, 1199 and 1200px. Check long JSON strings and font-blocked fallback separately. Approve new visual baselines manually against thumbnail silhouettes, then enforce maxDiffPixelRatio .001 per new screenshot.
3. **Support.** Assert switch off, β 1.0 and ood:0 selected. ArrowRight gives 1.1. Flip shift, select ID and OOD via matrix and plot, compare visible rounded values against buildSupportSnapshot for the same arguments. Check 10 radio choices, both endpoints and reset. Confirm orange never indicates generic navigation.
4. **Atlas.** Assert Harvest paused at initial board. Step once and compare text board with stepBoard output. Use Playwright clock installed before navigation to advance 500ms while playing and verify two ticks, then pause and advance another 500ms with no change. Exercise Cleanup, λ endpoints, agents B and C, legal alternative, overlay and reset. Compare graph values to computeAgentDecision and trail to computeCounterfactualPreview. Verify no preview mutation and center-hit selection at DPR 3.
5. **Flight.** Count 81 cells. Toggle an open non-endpoint, Clear twice, Undo and verify history. Test Start/Goal protection, Play movement, arrow focus, both objectives, preview/discard/apply, disconnected goal and reset. Compare gauges and distance against evaluateMaze. Space on deck advances a trace only, Space on a focused key activates that key once. R leaves archive intact. Visit all five audit steps with both response choices, repeat mismatch to verify deduplication, filter Unrated/High, clear archive.
6. **Truth.** Read all four JSON fixtures directly and assert exact status and deep-equal empty arrays. Compare each rendered ledger against its four source specs, including 01 via existing markup. Repeat after sandbox actions. In an isolated test build substitute a wrong-world module fixture in memory before bundling. Assert invalid state, zero rows and functional sandbox. Static JSON imports cannot be reliably replaced by intercepting a runtime fetch.
7. **Accessibility and cleanup.** Repeat keyboard traversal, zoom/reflow and media-reduced and app-reduced runs independently. Check accessible names, visible focus, no duplicate IDs, no color-only encoding, no unexpected canvas resizing or focus loss. Navigate away during playback and verify no stale callbacks or shortcut effects on desktop. Review screenshots with fonts blocked. Fail release on changed protected files or data, leaked styles, missing controls, or a sandbox value presented as empirical evidence.
