# s³ · One bird in a moving sky

Implementation brief for Devin · World 06 · `/#world=s3-swarms`

## The first thirty seconds

Open on a flock already banking over a pale strip of water. A low, uneven ribbon rises from left to right, loosens into two folds and leaves a pocket of sky around one ochre bird. The visitor can move immediately. No loader, introductory modal, autonomous call or scroll prerequisite.

1. Set **s³** beside the light two-line title **Simple Scaling of Swarms / via Cooperative Multi-Agent RL**. Below it place “Guide one bird. Send a heading. Watch who hears it.” Keep “Illustrative simulation” visible beside the live figures.
2. Start at **128**, **Comms On**, **Follow Off**, focal ID **001**. The dashed circle answers “Who can hear me now?” Moving the pointer bends one flight path. Clicking a different silhouette transfers the circle.
3. On **Send signal**, hold the transmitted direction fixed. The first few backs catch warm light. A second group turns beyond the circle, then a third. Let the color settle into silver-blue. The eye should be able to follow one handoff across the gap.
4. Prompt once after the first wave, “Turn Comms off and send again.” The same local ring now dissolves in empty air. Keep the reached count honest even if the flock splits. In Follow, a bird can see only a fraction of the whole.
5. **Explore research** lands at the first sandbox. Bridge with “A heading fits in one call. What if each agent holds a different piece of the answer?” Then distinguish the mechanisms explicitly. The birds use hand-authored local rules. The [paper](https://arxiv.org/abs/2611.08615) studies language agents trained with cooperative rewards and message tools. Link the [project](https://scalingswarms.com/) again in the footer. No trained policy runs in this sky.

The key observation is that information can travel farther than any one participant can see. A turn can spread without everyone receiving the message. Preserve that distinction in the motion, counters and prose.

## Art direction and page geometry

Use the supplied Northline Migration HTML (`40e82a8c…99f3d.html`) as the visual source. Its root neutrals, gradient domes, fog, thin frame, magnifier, offset wing phases and soft grain carry over. Translate the magnifier into a local radius and the moving camera into optional Follow. Omit the multi-thousand-viewport scroll track, asset loader and postprocessing stack. Keep the sky local to one hero in normal document flow.

### Color contract

Use these declarations in `site/src/styles/s3.css`. The first group reproduces reference root values, the second samples its lighting and scene colors. The horizon blend, accent and settled state are design additions. Read resolved custom properties once per theme change for Canvas. Use the same variables directly in inline SVG.

```css
.s3-world {
  --ink:#eeeff2;
  --silver:#d3d5db;
  --cool:#9a9ba7;
  --warm:#5d585b;
  --dark:#1f1d1f;
  --ease:cubic-bezier(.32,.02,0,1);
  --night:#1d1b1d;
  --twilight:#201e22;
  --slate:#3a373d;
  --fog:#55525a;
  --dusk:#5f5b60;
  --light:#f2efe9;
  --mist:#d8c9b9;
  --ochre:#e2b574;
  --ochre-lit:#f0cb91;
  --settled:#afc3d0;
  --line:rgba(238,239,242,.22);
  --glass:rgba(31,29,31,.78);
  --hair:linear-gradient(90deg,rgba(238,239,242,0),rgba(238,239,242,.35) 12%,rgba(238,239,242,.35) 88%,rgba(238,239,242,0));
  --sky:linear-gradient(180deg,var(--twilight) 0%,var(--slate) 21%,var(--dusk) 40%,var(--cool) 55%,var(--mist) 69%,var(--warm) 73%,var(--slate) 87%,var(--night) 100%);
  background:var(--night);
  color:var(--ink);
  font-family:"Exo 2",system-ui,-apple-system,"Segoe UI",sans-serif;
}
```

Ochre and its lighter tint are one accent. Reserve them for agency, a live call and the principal research series. Use silver-blue for received and settled information, silver for ordinary controls and cool slate for subordinate marks. Remove inherited electric glows, colored success/error fills, grids, crosshairs around every bird and permanent connecting lines. Use words, shape and line pattern to carry meaning in grayscale.

**Build the sky back to front.**

- Paint the gradient on the stage. At 67% x, 68% y overlay a radial ellipse 48% × 20% from light at .34 opacity to transparent. Place two blurred wedge-shaped shafts behind the birds, bases at 52–61% and 65–78% x on the horizon, narrowing toward 72% x at 25% y. Use 18px blur on a static layer, peak alpha .065. Soften the horizon with two overlapping mist ellipses at 65% and 71% y, widths 85% and 120%, heights 8% and 5%. Translate the layers ±3vw over 38s and 57s alternating. No rotating spotlight.
- Suggest distance with two low irregular headlands entering from opposite edges at 70–73% y, fog at .32 and slate at .42. Leave the central third open. Add six broken horizontal reflections 1px high at .06–.13 opacity below the gap. Cache paths on resize. Darken the top and bottom behind type. Keep the middle luminous.
- Tile a static 160px inline SVG over the scenery only. Use `<filter id="s3-grain"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="3" seed="17" stitchTiles="stitch"/></filter>` on a full-size rect, desaturate, soft-light at .09 opacity. Encode # as %23 in a CSS data URL. Never regenerate noise each frame. Set all scenic layers to pointer-events none and hide them from assistive technology.
- Transparent Canvas above the sky, DOM above Canvas. One 1px horizontal rule using var(--hair) stretches between the upper left hub link and upper right motion control. Use isolation on the stage. Clip only the scenery. Leave focus outlines clear.

### Type and layout

In `site/index.html` add the reference links once in head. Keep all existing global fonts. Scope typography, smoothing, inherited button fonts and resets to .s3-world. Rendering must start with fallback metrics even when all external requests fail.

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Exo+2:wght@300;400;500&amp;display=swap">
```

Reference landing size 5rem, chapter size 4.4rem, weight 300, line height 1.08, tracking −.012em. Use a local unit `--u:clamp(12px,.6944vw,16px)` instead of changing html. Set the s³ mark to 5 units, title to clamp(28px,3.5vw,4.4 × unit) using calc for multiplication, section titles to clamp(30px,4vw,4.4 × unit). Keep s³ together. Use 500 uppercase 11–12px labels with .32em tracking, .26em wordmark, .14em navigation, .22em mobile eyebrows. Body 400 17px/1.6, 62ch max. Numbers 500 14px/1.3 with tabular-nums lining-nums and fixed-width slots. Use 180ms var(--ease) for control changes.

|Region|1440 × 900|390 × 844|
|---|---|---|
|Stage|100svh minimum, 40px side inset, top row y 24–68|16px inset plus safe areas, top row 44px high|
|Title|left aligned at x 48 y 94, mark and title side by side, max width 78%|compact inline mark, title wraps naturally at 28px, hint underneath|
|Flight|initial occupied band x 13–88%, y 36–64%, focal near 53%,49%|x 7–93%, y 34–63%, more vertical folds|
|Readout|lower left above rail on dark water, five columns|two short rows directly above controls|
|Rail|centered, bottom 32px, max width 1060px|two rows, bottom max(16px, safe-area-inset-bottom), 8px gaps|

Measure header and lower stack via ResizeObserver. Define the usable flight rectangle between them with 16px clearance. Grow the stage naturally when text zoom or landscape leaves under 260px of flight space. Keep normal page scroll and a visible route to research. Never float the rail over the figures. Below the fold use a centered 1160px column, 24–64px gutters, 88–128px chapter gaps, a single fading rule per chapter and quiet slate surfaces. Collapse paired figures below 800px. Keep body contrast ≥4.5:1 and essential graphical edges ≥3:1. Test actual composited colors.

## Interaction surface

Use a single toolbar visually split across the upper frame and lower rail. Ordinary native buttons in labeled groups suffice. Avoid ARIA toolbar semantics unless implementing its full keyboard model. Top left **Back to hub** calls onExitToDesktop. Top right **Pause motion / Resume motion**. Lower rail in order:

|Control|Behavior and appearance|
|---|---|
|Comms On / Off|Broadcast icon and text, pill with 1px silver outline, solid inner mark when on. Stable accessible name “Comms”, aria-pressed. Off leaves perception and collision avoidance active.|
|Send signal · Space|Ripple icon, ochre 1px border and text, 8% ochre wash. Small outlined Space keycap hidden on coarse pointers. On press invert to dark ink on ochre for 160ms.|
|Follow On / Off|Wing inside four open corners. Pressed state uses silver-blue underline and explicit On text. Camera only.|
|Flock size|Native radio group with visible legend and 4 / 8 / 16 / 128. Shared hairline enclosure, 1px separators, selected silver fill and dark number. Label 128 “Illustrative” in description.|
|Explore research|Downward stem and arrow. Call scrollIntoView on s3-experiment-a and focus s3-exp-a-heading with tabindex −1 and preventScroll. Preserve the world hash.|

Rail background var(--glass), backdrop-filter blur(10px), 1px var(--line), 28px radius, 7px padding, 8px gap. Opaque twilight fallback without blur. Each target at least 44 × 44 CSS px, radius 22px, horizontal padding 14px. Hover increases border alpha to .65. Focus-visible 2px ink outline with 3px offset and dark outer backing. Mobile row one Comms / Send signal / Follow, row two size / Explore research. At narrow widths move the legend above the segments, hide decorative icons before shortening labels to “Signal” and “Research”, allow a third row. Keep accessible names complete.

### Original inline marks

Implement FlightIcon as one SVG wrapper per instance, viewBox 0 0 24 24, width and height 20, fill none, stroke currentColor, strokeWidth 1.35, round joins and caps, aria-hidden true, focusable false. Each row supplies one path d. Use numerals alone inside size segments.

|Name|d|
|---|---|
|hub|M21 12H3 M10 5L3 12L10 19|
|comms|M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2 M8 8Q4 12 8 16 M16 8Q20 12 16 16 M5 5Q-1 12 5 19 M19 5Q25 12 19 19|
|signal|M12 13V4 M9 7L12 4L15 7 M8 11C2 14 8 17 12 17S22 14 16 11 M5 9C-2 13 2 21 12 21S26 13 19 9|
|follow|M3 8V3H8 M16 3H21V8 M21 16V21H16 M8 21H3V16 M5 10Q10 10 12 15Q14 10 19 9Q14 12 12 17Q10 13 5 10Z|
|research|M12 3V20 M5 13L12 20L19 13|
|pause|M9 5V19 M15 5V19|
|resume|M7 4L19 12L7 20Z|

### Five live readings

Use a DOM dl labeled “Illustrative simulation”. Update at 5Hz and immediately on discrete actions. Example **Focal 001 · Neighbors 07 · Reached 36/128 · Hops 03 · Alignment 72%**. Neighbors excludes self and counts all birds within R. Reached counts unique recipients including origin in the current call. Hops is the deepest delivered edge count with origin at zero. Before a call show em dashes for both. Alignment is round(100 × magnitude of mean unit velocity), over all birds. Opposing equal groups yield zero. Never label this percentage as accuracy. Keep a separate polite status for focus changes, toggles and wave completion only. Preserve last reach until reset or next call.

## Engine contract

Keep React responsible for the page, preferences and accessible controls. A single imperative controller owns the authoritative bird buffers, input state, projection, signal queue, clock and drawing. Use a ref and one mount effect with idempotent cleanup. No React state writes per frame. The following are public contracts, with internal arrays reusable and snapshots immutable.

```ts
type Size = 4 | 8 | 16 | 128
type Depth = 0 | 1 | 2
interface Vec { x: number; y: number }
interface Bird {
  id: number; p: Vec; v: Vec; depth: Depth; phase: number
  omega: number; roll: number; seen: number; receivedAt: number
  hop: number; parent: number | null
}
interface Call { id: number; source: number; heading: Vec; start: number }
interface Delivery {
  callId: number; from: number; to: number; tick: number; hop: number
  origin: Vec; destination: Vec
}
interface Settings {
  size: Size; comms: boolean; follow: boolean; paused: boolean; reducedMotion: boolean
}
interface Readout {
  focalId: number; neighbors: number; reached: number | null
  maxHop: number | null; alignment: number
}
interface FlightController {
  configure(next: Settings): void
  select(id: number): void
  cycle(delta: -1 | 1): void
  emit(): void
  destroy(): void
}
interface FlightOptions {
  canvas: HTMLCanvasElement; stage: HTMLElement; seed: number
  initial: Settings; report(value: Readonly<Readout>): void
  announce(text: string): void
}
type MountFlight = (options: FlightOptions) => FlightController
```

### Space, clock and budgets

1. Use CSS pixels for simulation coordinates in the usable rectangle at zoom 1. Keep its origin separate from canvas top left. Resize by normalized positions, normalize velocities back to cruising speed, recompute R and clear stale projected picks. Resize the backing store only on size or DPR change. For CSS W,H use d = min(devicePixelRatio || 1, 2, sqrt(6000000/(W H))). Round backing dimensions and setTransform(actualWidth/W,0,0,actualHeight/H,0,0). Skip zero dimensions. Observe monitor changes with a rearmed resolution media query. Never multiply input coordinates by DPR.
2. Use getContext('2d') with alpha. Draw the seeded first frame synchronously. One requestAnimationFrame loop, 1/60 s fixed steps, clamp elapsed to 80ms, at most four steps per frame, discard excess backlog, interpolate previous/current positions. Use simulation ticks for pulses and flaps. Pause on hidden document or zero intersection, reset timestamps on return. Cancel frame, observers, media queries, capture and listeners on teardown. Verify StrictMode mount/unmount. If context is unavailable keep the CSS landscape, show an explanatory status, disable flight-only controls and retain hub and research navigation.
3. At 128 agents scan 8,128 unordered pairs once per tick using squared distances and reused accumulators. Store adjacent pairs for diffusion. No all-pairs DOM, allocations in inner loops, per-bird gradients, shadowBlur or pixel readback. Cache the sole halo sprite. Draw far to near, then focal. Batch arcs by opacity. Target 60fps on a 60Hz display, simulation <3ms and draw <7ms p95 on the recorded reference machine. Frame rate depends on hardware and browser scheduling. Measure headless separately. If consistently over budget drop streaks, then cap DPR at 1.5. Preserve bird count, articulation, physics and message timing.
4. Initialize with the existing seeded random helper, seed 8615. Place an ordered chain along a shallow sine curve across the initial band, jitter perpendicular to the curve, with thicker central folds. For sparse groups use a shorter chain centered in the band. Choose the central sample as 001. Set R = clamp(64, .145 × min(stageWidth,stageHeight), 150) CSS px. Keep successive initial distances ≤.78R, verify connectedness on spawn and avoid complete graphs at 4 by spacing a bent chain .7R apart. Seed initial headings within ±22° of rightward flight, independent wing phases and depth. Initial placement is the only choreography. Never reposition a split group to manufacture delivery.

### Drawing one bird

Use a dorsal oblique view. Local +x is forward and ±y spans the wings. Rotate the canvas by atan2(vy,vx), then scale by desired full span / 40. Use filled contours. M, L, Q and C below map directly to Canvas path operations. Draw both wings under the same body. The small cut in the tail and asymmetric primary tips must survive at near size.

```text
body
M 13 0 L 10 -0.8
C 9 -2.5 6 -2.4 5 -1.6
C 2 -1.9 -2 -2.7 -7 -0.95
L -12 -2.6 L -10.6 0 L -12 2.6 L -7 0.95
C -2 2.7 2 1.9 5 1.6
C 6 2.4 9 2.5 10 0.8 Z

wing template for each side s = -1, +1
M 4 0.8
C 5 4 4 8 1 11
Q -1 15 T 20
L (T+0.4) 17.3 L (T-1.1) 18.1 L (T+0.1) 15.2
Q -5 (11+Crown) -4 8
C -3 5 -5 3 -6 0.7 Z
```

Here T is a numeric tip x coordinate in the quadratic endpoint, never an SVG smooth command. Set phase φ = (φ + 2π f dt) mod 2π, f = 1.7–2.35 Hz seeded per bird. Let a ease between 1 and .12 during staggered 1–2s glides every 5–9s. Set T = −6 + 2.4a cosφ and Crown = 1.6a sin(φ−.45). For every wing point (x,y) use u = y/20 and transform to (x − 1.2a u² sinφ, s y (1 − .34a sin²φ)(1 + .24s sin roll) + 3a u^1.5 sinφ). Keep the body rigid. Compute signed turn rate from atan2(cross(oldV,newV),dot(oldV,newV))/dt. Ease roll toward clamp(−.65,.28 × rate,.65) with factor 1−exp(−dt/.16). This foreshortens the inside wing without spinning the bird sideways.

|Depth share|Span at 128|Opacity and pigment|Relative camera displacement|
|---|---|---|---|
|Far 30%|11–15px|.48 slate|.96|
|Middle 55%|18–25px|.82 twilight|1|
|Near 15%|29–39px|.96 night|1.04|

For 4/8/16 increase spans 25%. On narrow screens scale ordinary spans by .8 with an 11px floor. Use a pale leading edge over dark cloud. Keep focal span 38–46px, dark underwing, ochre mantle and lighter leading edge, 1px dark contour against mist. Cache a radial ochre halo of radius 34px, center alpha .21 fading to zero. Render one dashed [3,6] 1px radius ring at .65 opacity behind it. Add a short heading tick at the rim. Give settled birds a silver-blue shoulder stroke over their dark silhouette. No extra decorative birds outside the selected N.

### Local flight model

Read one frozen state and integrate into a second buffer. All steering terms are local. Never use global alignment, centroid, focal position or the camera as a flock target. Start with cruise speed V = clamp(34, .065 × stageWidth, 78) px/s. For each bird use collision radius D = min(.32R, .65 × sqrt(flightArea/N), 28). Within R weight neighbors by (1−d/R)². Use zero for missing terms. Define unit(0) as zero and break exact overlaps with opposite seeded pair directions.

- Separation S sums unit(pᵢ−pⱼ)(1−d/D)² inside D. Limit magnitude to 1. Alignment A is weighted mean neighbor velocity minus own, divided by V. Cohesion C is weighted mean offset divided by R. Compute acceleration V × (4.8S + 1.65A + 1.2C + wind + return + input + message), in px/s² with coefficients per second.
- Wind = (.16 sin(y/95+t/4), .21 cos(x/130−t/5)) plus a seeded .10 amplitude slow heading perturbation. Within min(80px, one quarter of short flight dimension) of each edge, add inward normal × 5 × squared penetration fraction. Limit outward steering in that margin. As a numerical guard clamp excursions and remove outward velocity. No wraparound.
- Comms Off leaves S, wind and boundaries intact. Use .35A and .55C within .6R and increase seeded drift to .48. Ease weights over 1.2s. Birds retain local clusters while headings diverge. Explain that this authored comparison changes steering gains too. It cannot estimate the paper’s communication effect.
- Cap acceleration at 5V, integrate velocity then position, limit turn to 2.4 rad/s (3.6 while guided), relax speed toward V with .8s time constant, clamp to [.65V,1.45V]. Prioritize collision and edge return over guidance. Use the prior heading if velocity vanishes. Tune against 60s captures for edge sticking, overcompression and synchronized flapping.

### A message has a route

Use a monotonically increasing call ID. Space or the button snapshots the focal unit velocity and position. Mark the source seen at hop zero. Draw a warm 1.25px circle expanding linearly from 0 to R over 24 ticks, fading to zero. Even with Comms Off the origin can call. Off schedules **zero deliveries**, so reach stays 1/N.

With Comms On, apply this exact order each tick:

1. For each newly broadcasting sender snapshot neighbors at transmission within R using physical coordinates. Store endpoints and queue arrival at current tick + max(1,ceil(24d/R)). A packet already in transit follows this snapshot rule. No remote lookup or global fill.
2. Process due events ordered by tick, hop, sender ID then target ID. Reject obsolete call IDs, disabled comms and targets already seen for this ID. First arrival wins. Record parent, time, hop and shared heading. Draw a quadratic arc from the stored sender to receiver, midpoint offset along its normal by min(10,.09d) px. Fade the 1px stroke over 240ms. Flash the shoulder ochre for 180ms, then settle to silver-blue over 450ms.
3. After six ticks each new recipient broadcasts once with the original payload. Use a low-alpha local ripple for relays, at most six visible simultaneously and 18 arcs, prioritizing first arrivals in different regions. Visual caps never suppress logical messages. Process new broadcasts after all due receipts. Cycles terminate after at most N broadcasts.
4. For a recipient add message = 3.2 × (payload − unit(v)) for 1.6s then decay exponentially with .9s time constant. Remove after 5s. No force on unseen birds. End the wave when no deliveries or broadcasts remain. Keep reach and hop values. Report “Reached 11 of 16” for a disconnected flock. A shared payload does not imply identical motion.
5. A fresh call replaces pending work, marks and steering memory. Turning Comms off cancels queued events and message forces immediately, clears prior readout and eases visual residue out over 200ms. Turning on waits for an explicit call. Transfer changes only current agency, leaving a call already sent attached to its original source. Size changes cancel the wave, preserve settings and focal identity, keep survivors by stable ID and seed additions near existing birds within R. Never treat an ID as an array index. Clear stale controls and picks atomically.

### Steering and viewpoint

- Pointer coordinates derive from client position minus current bounding rect, corrected for CSS scaling. Map to the focal plane by inverse projection each tick. Fine-pointer hover steers gently, captured primary drag more strongly. Input = gain × (desired unit heading − current unit heading), gain 1.7 hover, 3.4 drag, zero inside a 12px dead zone with smooth ramp to full at 80px. Ease out over 250ms on leave. Ignore overlay controls.
- On pointerdown cache the nearest visible projected bird within max(12px,half span + 4px), minimum 22px touch. Resolve ties by foreground then ID. Suppress hover while deciding. On release within 6px movement and 350ms transfer to that cached ID. Empty tap sets a temporary 1s steering target. A drag never selects. Use pointer capture, clear on cancel/lost capture/blur. Use touch-action pan-y pinch-zoom for normal page scrolling, offer a visible “Steer by touch” mode with touch-action none on Canvas only, set before a gesture, and a DOM exit button. Return to normal on Escape or leaving the stage.
- Focusable Canvas with visible instructions via aria-describedby. While focused only, WASD or arrows set normalized screen heading at gain 4 and boost cruise to 1.35V while held. Keyboard wins until pointer moves again. Space fires once per nonrepeat keydown. Brackets cycle focus among birds, with previous/next buttons in the accessible instructions. Escape releases steering. Prevent defaults only for consumed keys. Leave Space on buttons and arrows on radios native. Clear held keys on blur and visibility loss.
- Wide maps world coordinates directly into the flight rectangle. Follow eases zoom to 1.65 and center to focal position using 1−exp(−dt/.38). Let O be rectangle center, P the wide bird point, F the smoothed focal point and b the eased follow fraction. Project as O + zoom × (P−O−b(F−O)) plus a depth offset proportional to (1−depthFactor)b(F−O), capped to 6px and faded to zero within R of the focal bird. Keep ring radius zoom × R. Hit test the final drawn points. Invert the focal mapping without depth offset. Keep world boundaries unchanged. Pan mist by 6% and shafts by 2% of camera delta. Add up to 12 short silver wind strokes at .09 alpha opposite travel only in Follow. Reverse smoothly on exit.
- Respect reducedMotion from the world and live preference changes. Start paused with static wings, no mist motion, streaks, easing or smooth scrolling. Allow deliberate Resume. While paused support selection, size changes and instantaneous Follow. Direction input rotates the focal heading in place. Signal runs the same queue to completion against frozen positions and displays a static parent tree with hop labels in the readout. No continuous frame loop. Redraw on input and resize. Explain this mode in the instructions. Manual pause freezes an in-flight wave until resumed or replaced.

## Research preservation contract

Retain the present component order and independent state. Do not feed flight size, alignment, focus or Comms into either sandbox or any chart. The immutable numeric source is `site/src/worlds/s3/data/paperResults.ts`. These are repository regression anchors, not a fresh extraction from the publication. Preserve all series, citations, rounding functions, standard errors, nulls and configuration rows. If future primary-source review finds a discrepancy, flag it separately before changing data.

|Reported success, mean ± SE in percentage points|Values to check|
|---|---|
|Information aggregation, N=4|s³ 93.23 ± 2.04, Online SFT 34.90 ± 3.17, Individual Reward 12.50 ± 1.80|
|Aggregation, N=8|s³ 54.69 ± 3.59, Online SFT 2.08 ± 1.04, Individual Reward 0 with unavailable SE|
|Aggregation, N=16|s³ 1.04 ± .66, both baselines 0 with unavailable SE|
|Exploration, N=4|s³ 89.58 ± 1.55, Individual Reward 90.62 ± 1.40, Solo Best-of-4 80.21 ± 2.08, No Communication 70.31 ± 2.39|
|Exploration, N=8|s³ 97.92 ± .66, Solo 97.40 ± 1.25, No Communication 81.77 ± 1.88|
|Exploration, N=16|s³ 100 ± 0, Solo 100 ± 0, No Communication 95.31 ± 1.34|

Keep the scientific tension visible. Training used four agents. Zero-shot evaluation spans 1, 2, 4, 6, 8, 12 and 16. Exploration reaches 100% at 16 alongside Solo. Aggregation deteriorates sharply past four. Avoid universal scaling claims, significance claims from error bars and any empirical extrapolation to 128.

- **AggregationSandbox** at s3-experiment-a and **ExplorationSandbox** at s3-experiment-b retain every option, seed, step, playback, reset and explanation. Keep shared versus individual reward, message traces, tree navigation, zoom and communication controls. Label both “Illustrative simulation” beside the heading. Preserve their existing algorithms and inputs.
- **ResearchResults** at s3-evidence retains five SVG figures, two four-agent bar comparisons, two scaling plots and training dynamics. Label “Reported results” and retain uncertainty descriptions. Keep original axes, legends, tooltips, accessible equivalents and reduced-motion behavior. Show all seven team sizes at truthful x positions. Preserve the four-agent training marker, 200-step samples and nine-step moving average without re-smoothing. Null SE omits the whisker and ± text. Numeric zero SE remains explicit.
- **BarChart**, **ScalingChart**, **TrainingChart** share mappings by series ID. s³ solid ochre with circles, Online SFT and Solo silver dashed 6 4 with squares, Individual Reward cool slate dotted 2 3 with diamonds, No Communication silver-blue dash-dot 7 3 2 3 with hollow circles. Use 2px series strokes, 1px whiskers, subdued rules, direct textual labels and focusable data inspection. Use corresponding patterns or outlined bars for overlapping tones. Keep labels at least 12px after responsive layout. Provide a scrollable figure region with accessible table if necessary. No document-wide overflow.
- **TrainingMethod** at s3-method retains MathML, length ratio interaction, complete equations and reported configuration including λ = .25, eight teams per problem, asynchronous chunks ≤1,024 tokens, FP8, correction, lag and masking. Keep equations locally scrollable. **PaperFooter** retains citation, both external links, exit and return-to-flock callbacks. Return scrolls to top and restores canvas focus without resetting the flock.

## Change manifest and delivery order

Paths below are relative to site/ unless prefixed otherwise. Keep the change confined to this world apart from the font links and test tooling.

1. **Capture baseline.** Save existing research screenshots and serialized numerical exports before changing colors. Inspect the import graph, including dynamic imports, and record initial build sizes. Leave src/App.tsx, src/worlds/registry.ts (LIVE, launchable, index 06), src/worlds/WorldPortal.tsx and desktop routing intact. Verify the existing lazy world accepts reducedMotion and onExitToDesktop.
2. **Create** under src/worlds/s3/flight/ the files types.ts (contracts), physics.ts (seed, resize, buffers, step), signals.ts (queue and counters), camera.ts (projection and picking), birds.ts (paths and articulation), render.ts (Canvas pass, halo and marks), input.ts (pointer and keyboard bindings), controller.ts (mount, clock, observers and teardown). Reuse ../simulation/seededRandom.ts. Keep physics and signals free of browser imports so tests can step exact ticks.
3. **Create** src/worlds/s3/FlightIcon.tsx and FlightReadout.tsx. **Rewrite** SwarmHero.tsx for header, sky, canvas, instructions and motion preference, SwarmControls.tsx for the rail. **Edit** src/worlds/S3SwarmsWorld.tsx to replace WebGL detection, scene imports, marquee state, formations, multiselection, pinned timeline and scroll triggers with the new hero followed by research main. Retain scroll-to-top, accessible page heading and footer callbacks. **Edit** SwarmNarrative.tsx and data/narrative.ts into a short unpinned bridge, keeping all unique research explanations and attribution. Remove progress helpers and scroll-driven cohort changes after callers are gone.
4. **Edit** index.html and src/styles/s3.css. Delete obsolete stage rules and replace old tokens throughout including media queries, hover, shadows and focus. Audit inline styles and SVG paint in src/worlds/s3/{AggregationSandbox,ExplorationSandbox,ResearchResults,TrainingMethod,PaperFooter}.tsx and charts/{BarChart,ScalingChart,TrainingChart}.tsx. Edit presentation only where needed. Replace literal color fields in data/paperResults.ts with CSS variable strings only, or map by ID in the chart if color parsing requires resolved values. Diff numeric exports excluding color. Leave simulation/{aggregation,exploration,tree,seededRandom}.ts and mathml.d.ts intact.
5. **Remove after reference checks** src/worlds/s3/{AgentInspector,SelectionMarquee}.tsx and simulation/{selectionMetrics,swarmPhysics,swarmTypes}.ts under that directory. Remove the old src/scene/s3/ group together if no outside consumers remain, including AgentInstances.ts, BattleRoom.ts, ChamberGeometry.ts, DroneGeometry.ts, MessageTrails.ts, SwarmAssets.ts, SwarmPostProcessing.ts, SwarmScene.ts, renderConfig.ts and shaders.ts. Inspect public/textures/s3-swarms/ and remove only exclusively owned unused assets. Check vite.config.ts for obsolete explicit chunk references. Preserve shared dependencies and unrelated worlds. Confirm the old scene chunk disappears from dist and that entering this route adds no 3D renderer request. Compare incremental transfer from hub, since shared chunks may already be present.
6. **Create** playwright.config.ts, tests/s3-flight.spec.ts, tests/s3-research.spec.ts and tests/s3-physics.spec.ts. **Edit** package.json and package-lock.json via npm for @playwright/test as dev dependency. Use Playwright Test for pure TS cases too. Configure projects chromium, firefox and webkit with baseURL http://127.0.0.1:4173 and webServer command npm run preview -- --host 127.0.0.1 --port 4173 --strictPort. Use seeded initial state and paused screenshots. For exact live positions exercise controller functions in pure tests or a Vite dev-only harness. Never ship a debug global or replace the actual Canvas in browser tests.

## Acceptance gates

Run from repository root. First install the new test dependency once and commit the lockfile. Subsequent runs start at npm ci.

```bash
cd site
npm install --save-dev @playwright/test
npm ci
npm run build
npx playwright install chromium firefox webkit
npx playwright test tests/s3-physics.spec.ts --project=chromium
npx playwright test tests/s3-flight.spec.ts tests/s3-research.spec.ts
git grep -nE 'SwarmScene|AgentInstances|selectionMetrics|swarmPhysics|textures/s3-swarms' -- src public
git grep -niE '39deff|57, *222, *255|218bff|75e7bc|ffac65' -- src/worlds/s3 src/styles/s3.css
git diff --check
```

The two grep audits should have no stale hits. Exit 1 for zero matches is expected. Build already runs ingest, tsc --noEmit and vite build. Confirm the baseline ingestion still reports 15 records, 8/15 and −0.6823. Use npm run dev for tuning. The supplied build recorded 75.01 kB world JS, 114.58 kB separate scene JS and 521.54 kB shared renderer JS before gzip. Report actual before/after compressed route totals and requests with cache state. Avoid claiming shared bytes saved unless the network trace supports it.

### Deterministic tests

- [ ] Four stationary birds in a line at 0, .75R, 1.5R and 2.25R, source at one end. Tick 17 reaches only source, tick 18 reaches two, tick 42 three, tick 66 four. Parents form a chain. Off stays at one with no parent edges. Move the last bird beyond R from all others and assert three reached. Test exact R inclusion, a diamond with equal arrivals, a cycle, cancellation before delivery and repeated calls.
- [ ] Verify alignment 100% for equal headings and 0% for opposing pairs. Swap iteration order and compare next states within tolerance. No force from an out-of-range focal bird. Run each size for 3,600 steps, assert finite coordinates, bounded speeds, unique IDs and one valid focal. Test shrinking after selecting ID 127, then growing. Confirm disabled communication cannot leak queued messages.
- [ ] Projection round trip at zoom 1 and 1.65, DPR 1 and 2, offset canvas and after resizing. Assert equal physics snapshots for Follow on and off. Pause freezes ticks. Destroy twice is safe.

### Browser matrix and visual review

Run every scenario at **1440 × 900 desktop** and **390 × 844 touch**, with DPR 1 and 2 respectively. Include Chromium headless with GPU acceleration disabled, Firefox and WebKit. Repeat reduced-motion and blocked-font cases. Also spot-check 320px width, landscape and 200% text zoom.

- [ ] Direct hash load, hub launch, refresh, exit and re-entry work. No uncaught error, stale route, broken asset or empty stage. Assert nontransparent Canvas pixels and actual wing changes across frames. In paused captures inspect a near bird at 200% for a beak, tail notch, tapered primaries and clean curves. Exactly one halo and dashed ring. No persistent mesh of arcs.
- [ ] Hover bends only the selected bird directly. Drag across another bird leaves selection intact. Tap a visible bird, confirm ID and halo transfer. Try both camera modes. Check pointer cancellation, touch steering exit, normal vertical scroll and pinch zoom. Keyboard diagonals, boost, release, brackets and Space work. Button Space fires once. Sandbox controls retain native keys.
- [ ] Test all four sizes, connected and isolated calls, midwave Off, repeated sends and focus change during transmission. Capture onset, second hop, settled and Off states. Reached never exceeds N. A settled flock can drift apart. Follow centers within 8 CSS px after easing with a stationary target and returns to wide without changing world coordinates.
- [ ] Pause, resume, tab hide, scroll out and back, resize and navigate away three times. One active loop maximum. No background tick accumulation. Reduced motion starts still, sends a static result, skips smooth scroll and permits manual resume. With fonts blocked the fallback title still fits. With missing context the research remains reachable.
- [ ] Check controls and readout bounding boxes for collisions, no horizontal page scroll, intact safe areas, readable numbers against mist, visible keyboard focus and restrained announcements. Save full hero and evidence captures on both sizes after document.fonts.ready. Freeze simulation and atmospheric CSS for stable comparisons. Review motion separately.
- [ ] Exercise both sandboxes through completion, replay same seed, change seed, compare modes and zoom the tree. Verify all five figures, seven sizes, exact anchors above, null versus zero uncertainty, training samples, equation interaction, footer links and return focus. Changing the sky cannot mutate a sandbox.
- [ ] Record 30s at 128 with repeated calls and Follow after 5s warmup. Attach median fps, p95 frame interval, simulation and draw times, browser/device/DPR and renderer mode. Investigate sustained misses of 16.7ms on the target desktop. Report headless scheduling limits separately. Record bundle diff, traces, screenshots and any remaining accessibility or performance exceptions in the handoff.

Ship when a first-time visitor can point to the bird they control, identify a recipient beyond its circle, explain what changed with Comms off, and find the measured result that complicates the visual intuition.
