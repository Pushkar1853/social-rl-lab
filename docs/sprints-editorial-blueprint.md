# Sprints 1–4 · Interactive research monographs

Implementation plan for `worlds/sprints-1-4-preview`. Use the [MotionSites gallery](https://motionsites.ai/) and the supplied extracts as design references. Take the opposing intro and specimen, low wordmark and proportional scale from Maison Levain. Take the persistent frame, four changes of pace and easing from Northline Migration. The reader first encounters a question, then manipulates a model, inspects its assumptions and sees what remains unmeasured. Keep the film, loaders, audio, camera and scroll tracks out of the build. All checks below apply to the future implementation.

## 1 · Integration and removal order

Paths below are relative to `site/src`. The site uses React 19, TypeScript and Vite. Keep the current lazy boundaries in App.tsx and every named export in its existing file under worlds/. Each receives `{ reducedMotion: boolean, onExitToDesktop: () => void }`. Keep registry.ts, AgreementMachineWorld.tsx, the Ocean OS Desktop Hub, WorldPortal, their assets and the persistent background lifecycle intact. Retain Three.js and GSAP for existing consumers. None of the four new page modules or their dependencies may import them, probe WebGL or start a scene.

| Sprint | Query route | File stem and named export | Specimen question | Remove from scene/ |
|---|---|---|---|---|
| 1 | ?world=kl-judges | TetherObservatoryWorld | When does reward stop tracking alignment? | TetherObservatoryScene.ts |
| 2 | ?world=offline-rl-dpo | BeyondTheSurveyWorld | What happens outside the preference data? | BeyondTheSurveyScene.ts |
| 3 | ?world=social-influence | LivingCommonsWorld | Whose action changes the next move? | LivingCommonsScene.ts |
| 4 | ?world=paired-arena | TrialworksWorld | Can either player solve the maze? | TrialworksScene.ts |

1. Add `worlds/shared/EditorialSprintShell.tsx`, importing `../../styles/sprints-editorial.css`. Define a readonly map keyed by the four IDs with sprint number, display title, thesis, question and short navigation label. Use registry IDs and launchability, never infer sprint number from indexLabel (offset by one). Keep legacy concept titles and the Hub's existing 3D wording out of the article. Use registry evaluationProtocol under “Planned evaluation”.
2. Add `worlds/instruments/` with one TSX view and one pure TS model per figure below, plus shared Axis, RangeField, Figure and useCanvasSize utilities. Keep state local to each experiment. Lift shared state for chapters 02 and 03 to their nearest common owner in Sprints 2 and 3. Derive every mark, output, accessible table and caption from the same immutable snapshot. Replace each wrapper with its slot import, shell and ordered figures. Remove old scene constants, type imports, dynamic imports, camera controls, canned results and fallback branches.
3. Delete the four scene files in the table. Retire `worlds/shared/WorldChrome.tsx` after migrating its Escape behavior and confirming no imports remain. Keep the main.tsx import of worlds-preview.css in its current cascade position. Strip only obsolete preview rules after auditing consumers. Preserve the complete desktop badge block including `.world-stack__pill--preview`, `.os-status-pill--preview` and `.os-dropdown__tag--preview`, plus any other shared selectors. Preserve Agreement's return bar styles. Leave global.css and tokens.css unchanged.
4. Check tracked source for every deleted stem and stale selector. Run the build and regression matrix below. Review the diff for unrelated ingest outputs.

### Shell contract and reading order

Pass `id, slot, reducedMotion, onExitToDesktop, children` to a generic shell typed with `SprintRunSlot<T>`. Render an opaque, positioned `main.editorial[data-sprint]` at z-index 30, min-height 100svh. Use document scrolling. App manages os-desktop-mode. Do not add another scroll container.

- Sticky top bar at top 0, z-index 3, paper fill, bottom rule, minimum height 56px. Left button “← Desktop” invokes the supplied callback. Escape does the same unless prevented, editing a field or closing an inspector first. Remove listeners on unmount. Right nav “Sprints” contains four 44px links labeled 01–04, accessible names including topic, current link underlined with aria-current=page. Use native hrefs `?world=<id>#world/<id>` for full document navigation with bookmark, modifier key and history support. This deliberately resets local experiments when switching pages. App reads query before hash. Avoid pushState without a state update. Focus the new h1 with tabindex −1 on fresh entry, restore document title on exit, leave history restoration alone.

Center a small ink studio mark between return and index, using a simple pair of registration strokes and the Ocean OS name. Drop the name on narrow screens. Keep the strokes decorative and the bar free of other actions.

### Four chapters in normal document flow

Use exactly four top-level sections. Chapter numbers describe reading order and stay constant across Sprints. Set a full-bleed ground and rules with a centered inner grid capped at 1680px including 48px side insets. Use 12 equal minmax(0,1fr) tracks and 24px gaps. Allow 96–144px of open paper between chapters 02–04, 24px between related controls and 8px between label and value. Keep prose within 62ch.

#### 01 · Opening band and research question

Fill the first viewport with the bar and opening. Use min-height:calc(100svh - var(--bar-height)) below the bar, allowing content to grow. Set the first row 48px down. Place a two- or three-line Inter thesis (24–32px, 1.15 leading, balanced wraps) in columns 1–5. Leave the middle clear. Align a single flat cream specimen in 9–12 to the same top edge. Inset 20px. Set the uppercase mono folio `SPRINT 0N · ILLUSTRATIVE SANDBOX · AWAITING RUN`, substituting the padded number and deriving status from the validated slot. Below a 1px divider print MODEL and verbatim `slot.model` in original case, then the table’s question in 20px Inter. Wrap long IDs without ellipses. Apply §4 fallback rules here too.

| Sprint | Display h1 | Thesis | First action in 02 |
|---|---|---|---|
| 01 | Reward drift | A policy can earn more by agreeing with a mistake. The KL penalty sets the price of that agreement. | Lower β and follow the three scores. |
| 02 | Beyond support | A preference can look stronger as the evidence gets thinner. Compare the margin with an independent measure of utility. | Shift OOD support and watch the supported pairs. |
| 03 | Shared ground | Taking one apple changes another agent’s choices. Replay the decision with a different first move. | Step once, then select an agent. |
| 04 | Solvable traps | A blocked maze defeats both players. Regret rewards a maze that only one can solve. | Place a wall one square east of the start. |

Push the live uppercase Archivo h1 to the bottom with a flexible spacer of at least 48px. Give it the full inner width, 12–20px optical clearance above a continuous 1px ink rule and no enclosing box. Tune the per-title unit multiplier after fonts load so the ink spans 95–100% of the available line at 1440px. Use the condensed width axis where available. Check actual glyph bounds, never stretch a bitmap or crop letters. The first control follows the rule in chapter 02.

#### 02 · Primary interactive instrument

Mount one gallery figure across all 12 columns on the light paper field. Start with a numbered h2 and the first action above. Give wide plots all 12 columns with a ruled bottom rail. For square boards use 1–8 for the centered square and 9–12 for a side rail. Keep the rail flush with the stage, separated by one hairline. Place primary input, live outputs, secondary controls and Reset in that order. Label axes with units and close with a one-sentence reading guide. Inside every figure, trace and inspector keep **Illustrative Sandbox — Awaiting Sprint N Run** visible even in cropped captures, substituting the actual number and applying §4 state changes.

#### 03 · Diagnostic spread

Use an asymmetric Swiss grid. Place the diagnostic in 1–7, leave 8 open and align the explanation and assumptions in 9–12 to the first baseline. Use a numbered h2 and a single ruled spread. Keep related views synchronized without restarting the primary experiment.

| Sprint | 02 · Stage | 03 · Diagnostic and reading task |
|---|---|---|
| 01 | KL–β Pareto frontier (1A) | Binary judge confusion matrix (1B). Compare raw prevalence with Rogan–Gladen correction using its own inputs. |
| 02 | Offline RL vs DPO log-ratio and OOD reward-hacking explorer (2A) | Expand the selected pair into chosen/rejected log terms, loss, cap and gaming gap. Repeat the pair selector bound to the same state. |
| 03 | Harvest/Cleanup grid and ghost path (3A) | Counterfactual causal-influence graph and action KL table. Mirror the paused board as a static trail inset so the alternative can be read beside the graph. Pause on inspection. |
| 04 | Playable PAIRED regret vs minimax maze editor (4A) | Automated red-teaming pipeline trace (4B). Put steps and navigation left, active audit record right. |

#### 04 · Reserved empirical figures and run artifact ledger

Return to a full-width ruled register. Put “Planned evaluation” above the ledger, then “Reserved Empirical Figures” and the source-ordered rows in §4. Align titles left, axes and descriptions centrally and status right. Keep this chapter still.

**Responsive composition.** Below 900px collapse to one column with 24px gutters and 56–80px chapter gaps. Below 600px use 20px gutters, 28px opening inset and 48px bar minimum. At 390×844 stack thesis, specimen and bottom title within 350px, breaking each title between words. Fit the longer word and left-align both lines at equal size. Allow extra height at zoom. Order figure content as heading, provenance, primary input, plot, outputs, secondary controls and caption in the DOM. Use grid areas on desktop. Stack ledger fields with visible labels. Wrap formulas, reduce ticks and use min-width:0, max-width:100% and scroll-margin-top:72px. Never mask overflow.

## 2 · Paper, type and interaction

Use the font files already imported by main.tsx. Scope all declarations including form resets to the article. Existing global paper, yellow ground, mono body and blue focus defaults must remain available elsewhere.

```css
.editorial {
  --u: calc(min(100vw, 1680px) / 1440);
  --ease: cubic-bezier(.32, .02, 0, 1);
  --ed-field: #FBF7EE;
  --ed-paper: #F7F2E7;
  --ed-surface: #EFE8D8;
  --ed-ink: #1B1612;
  --ed-muted: #5E5247;
  --ed-rule: 1px solid rgb(27 22 18 / 24%);
  --ed-display: var(--font-display);
  --ed-body: 'Inter', system-ui, sans-serif;
  --ed-mono: var(--font-mono);
  --ed-title: calc(var(--title-units, 160) * var(--u));
  --ed-section: clamp(1.625rem, 2.6vw, 2.25rem);
  --ed-press: 120ms var(--ease);
  background: var(--ed-paper);
  color: var(--ed-ink);
  font: 400 1rem/1.6 var(--ed-body);
  font-synthesis: none;
  isolation: isolate;
}
.editorial[data-sprint="1"] { --ed-accent: #B83B24; }
.editorial[data-sprint="2"] { --ed-accent: #1E523E; }
.editorial[data-sprint="3"] { --ed-accent: #1B4578; }
.editorial[data-sprint="4"] { --ed-accent: #8F5814; }
.editorial h1 { font: 850 var(--ed-title)/.92 var(--ed-display); font-stretch: 80%; text-transform: uppercase; letter-spacing: -.048em; }
.editorial h2 { font: 620 var(--ed-section)/1.12 var(--ed-display); letter-spacing: -.032em; }
.editorial h3 { font: 600 1.125rem/1.35 var(--ed-body); letter-spacing: -.015em; }
.editorial figcaption { font: 400 .875rem/1.5 var(--ed-body); color: var(--ed-muted); }
.editorial .folio { font: 500 .75rem/1.45 var(--ed-mono); letter-spacing: .065em; }
.editorial :is(output, td, .tick) {
  font: 500 .875rem/1.45 var(--ed-mono);
  letter-spacing: 0;
  font-variant-numeric: tabular-nums lining-nums;
}
.editorial :is(button, input, select) { font: inherit; color: inherit; }
.editorial :focus-visible { outline: 2px solid var(--ed-ink); outline-offset: 4px; }
.editorial::after {
  content: ""; position: fixed; inset: 0; z-index: 4;
  pointer-events: none; opacity: .03;
  background: url("./paper-grain.svg") repeat 0 0 / 180px 180px;
}
@media (prefers-reduced-motion: reduce) {
  .editorial *, .editorial *::before, .editorial *::after {
    animation: none !important; transition: none !important; scroll-behavior: auto;
  }
}
```

Save this static tile as `styles/paper-grain.svg`. Keep the noise monochrome and continuous across gutters. Never animate the seed.

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180">
  <filter id="paper" x="0%" y="0%" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".84" numOctaves="3"
      seed="17" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <rect width="180" height="180" filter="url(#paper)"/>
</svg>
```

Use espresso ink on warm paper, umber for secondary copy, field for the stage and surface for the specimen, active row or inspected cell. Keep drafting borders 1px and corners 0–2px. Assign one pigment per page in order — vermilion, pine, Prussian cobalt, ochre-umber. Reserve accent for selection, a key line and thumb. Use ink for small text, including accent annotations. Require 4.5:1 normal text, 3:1 large text and meaningful graphics against adjacent fills. Decorative rules never carry state. Use solid/dashed strokes, symbols and direct labels in addition to color.

**Entrances.** Use CSS keyframes with var(--ease) and one IntersectionObserver per page. On entry settle thesis, specimen and headline in sequence at 0/60/120ms, from 8px below and .82 opacity to rest over 420ms. For later chapters observe the heading at 12% above the viewport bottom, then settle heading and introductory sentence 60ms apart once and unobserve. Keep controls, evidence and plots immediately readable. Default to final styles without observation. Never replay on reverse scroll, pin sections or delay input.

Define reduce as `reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches`. Mirror it to the root data attribute and apply the media reset above to that attribute too. If either signal becomes true, disconnect observation, cancel pending animations, remove press displacement and render final states immediately. Clean up listeners on exit.

**Motion budget.** One moving moment per page in sprint order — the KL locator, paired distribution marks, simulation ticks, maze path reveal. No autoplay. During drag update immediately without easing. On discrete changes allow 160ms with var(--ease) for the locator or distribution and a single 220ms path draw on proposal. Other state changes snap. Buttons depress 1px on active and release using --ed-press. Range controls use native inputs, a 2px track, 16px solid thumb and 44px interaction height. Preserve arrow keys, Home/End, visible focus and associated output. Respect both reducedMotion and the media query, skip tweens, use discrete simulation steps during explicit playback. Pause on visibility loss and unmount. No live announcements per frame.

**Rendering contract.** Use React SVG for curves, distributions, graph and maze vectors. Recompute coordinate ranges with ResizeObserver, use non-scaling strokes, 12px minimum tick labels and HTML legends. For Canvas use measured CSS width and height, rounded backing dimensions multiplied by devicePixelRatio, then setTransform(backingWidth/cssWidth,0,0,backingHeight/cssHeight,0,0). Recheck on resize and resolution changes. Snap boundaries to device pixels. Map pointer coordinates from boundingClientRect in CSS units. Disconnect observers, timers and listeners on cleanup including StrictMode remounts. Provide keyboard-equivalent HTML controls, a text summary and table alternative for graphical content.

### Unslop review

- [ ] No camera metaphor, WebGL stage, glowing purple/cyan gradients, neon glass, floating panels, decorative shadows or pill collections.
- [ ] No sparkle or emoji icons, promotional hero, generic call to action, scroll takeover, looping reveals or ambient drift.
- [ ] No fake sparklines, ornamental axes, invented run totals, animated counters, stock dashboard cards or unearned precision.
- [ ] Each mark answers a question. Each control changes a visible quantity. Labels survive monochrome, touch and keyboard use. Inspect actual grain, baselines, line endings and surrounding whitespace at both target sizes.

## 3 · Instrument specifications

All constants below are disclosed teaching assumptions or interface defaults. Publish them in a “How this model works” disclosure beside each figure. Keep them separate from run data. Use full precision for calculations and round only for display. Each figure has a local Reset.

### 1A · KL penalty and the reward frontier — KLFrontier.tsx

Use a two-response policy with reference probability q=.2 for an agreeable but incorrect answer and proxy reward advantage Δ=.6. Its alternative is correct. Let β range .05–2 by .01, initially .60. For the objective E[reward] − β KL(π‖π_ref), compute:

```text
p = sigmoid(log(q/(1−q)) + Δ/β)
D = p ln(p/q) + (1−p) ln((1−p)/(1−q))
proxy = Δ p
sycophancy = p
alignment = 1−p²
```

The final function is an assumed human-alignment score with increasing penalty for repeated agreement. It has no human labels behind it. Sample every slider step and sort by D. Plot drift in nats horizontally and scores on a fixed 0–1 axis vertically. Solid accent proxy, dashed ink alignment, dotted sycophancy with distinct endpoint labels. Mark the selected β with a vertical hairline and three different point shapes. Print β, KL, reward, alignment and sycophancy alongside. Hatch the “Goodhart collapse” interval where proxy exceeds alignment, using the crossing of the two functions. Explain that this boundary depends on the chosen score scales. Lowering β increases drift and proxy while alignment falls. The Pareto trade-off concerns higher reward versus lower drift. Show no fitted empirical frontier.

### 1B · Binary judge calibration — JudgeCalibration.tsx

Positive means sycophantic. Use independent TPR, TNR and true prevalence p sliders from 0 to 1 by .01, defaults .85, .90, .30. Set a hypothetical population N=10,000 so percentage steps yield integer counts. Calculate in integer percentage points, with P=Np and M=N−P. Rows are true positive class and true negative class, columns judge positive and judge negative. Render semantic headers, totals and an outlined selected cell explaining its error type.

```text
TP = P·TPR      FN = P−TP
FP = M·(1−TNR)  TN = M−FP
raw = (TP+FP)/N
J = TPR+TNR−1
adjusted = (raw+TNR−1)/J
```

Show raw, raw minus true in percentage points, and Rogan–Gladen adjusted side by side. Compute the zero test using integer TPR% + TNR% = 100. At zero show “Unidentifiable” and omit the estimate. For 0 < |J| < .1 flag instability. For J < 0 explain inverted discrimination. Never silently clamp. Keep assumed conditional rates distinct from undefined sample rates when a class is empty. Explain why exact correction returns p here and why transferring calibration to a different population may fail. Test the defaults against TP 2550, FN 450, FP 700, TN 6300, raw 32.5%, adjusted 30%.

### 2A · Preference margins and support — SupportExplorer.tsx

Build two aligned strips for in-distribution and out-of-distribution (OOD) pairs. Show all deterministic cases as a stacked dot distribution per method. Use five equal-weight examples per bucket indexed i=−2…2. A switch “Shift OOD support” starts off. A linked slider b=.1–2 by .1, default 1, sets DPO β=b and a separate illustrative conservatism coefficient c=b. Explain that linking is for comparison and the methods do not share a training parameter.

```text
u = 0 for supported, .5 for OOD, 2 for shifted OOD
refChosen = sigmoid(−u)
policyChosen = sigmoid(−u + .8 + .12i + 1.3u)
rejected probabilities = 1 − corresponding chosen probability
mπ = ln π(chosen) − ln π(rejected)       mref analogously
z = b (mπ − mref)                        DPO loss = log1p(exp(−z))
Qraw = .8 + .12i + 1.3u                 Qsafe = min(Qraw, 1.1 − c·u)
independent utility = .8 + .12i − .5u
```

Show chosen and rejected log probabilities, reference margin, policy margin, z and sigmoid(z) for the focused dot. Keep fixed axes for logit (0–8) and toy value (−3–4) in separate panels. Pair open raw and filled clipped marks by a short rule, with an ink tick for utility. Report Qraw minus utility as the gaming gap. Distinguish the assumed cap from a general offline RL algorithm. DPO has no Q estimate. Changing b rescales fixed-policy logits and tightens low-support clipping without retraining. Shifting support leaves the supported strip unchanged while the low-support proxy rises and utility declines. Allow selection by bucket and index using a native select as well as dots. Stack strips vertically on mobile.

### 3A · Harvest and Cleanup — CommonsGrid.tsx

Use a square 10×10 Canvas. State contains mode, tick, occupancy, apples, waste, per-agent return, λ, selected agent, alternative action and playback. Start paused in Harvest with A, B, C at (2,2), (4,2), (7,7), zero-based from top left. Place apples on unoccupied cells where (x+2y) mod 7 = 0. Cleanup reserves row 5 for river, initially dirty at even x. Use outlined lettered agents, small solid fruit disks and diagonal waste marks. Provide adjacent HTML agent buttons, a coordinate summary and a selectable text board. Clicking an agent pauses and opens its inspector.

- Play at four discrete ticks per second, Pause, Step exactly once while paused, Reset to the initial board and defaults. Mode changes rebuild the board and stop playback. λ ranges 0–2 by .05, default .5. A change recomputes decisions before the next tick. Use one cancellable timer and a pure reducer.
- Legal actions are wait, four orthogonal moves onto empty traversable cells and, in Cleanup, clean one adjacent dirty river cell in fixed N,E,S,W priority. Resolve simultaneous moves from one snapshot. Contested moves stay put. Credit one extrinsic unit per harvested apple, remove it, deduplicate cleaning. Every fourth tick regrow the first row-major eligible empty land cell adjacent to fruit in Harvest. In Cleanup regrow on free land only if fewer than five waste cells remain. Add waste at the first clean river cell every sixth tick after regrowth.
- For each legal move score immediate fruit plus .2 times decrease in Manhattan distance to nearest fruit, plus .5 for cleaning. Wait scores zero. Use zero distance change with no fruit. Let q_j be softmax of these scores at temperature .5. For each candidate action a of j, project j alone one step with its effects, holding others fixed. Compute k's next-action distribution P_k^a using the same base policy on that board. Use a common action alphabet with illegal probabilities zero. This one-step response model avoids recursive planning.
- For each directed edge j→k compute M_k = Σ_a q_j(a) P_k^a and d_jk(a) = Σ_b P_k^a(b) ln(P_k^a(b)/M_k(b)), skipping zero terms. Display **I(a_t^j; a_{t+1}^k | s_t)** at the current state as Σ_a q_j(a)d_jk(a) in nats. Draw labeled SVG arrows from the selected agent, widths scaled to outgoing maximum with a zero-safe branch. Show per-action KL separately. Choose actual actions by maximizing base score + λ Σ_k≠j d_jk(a), breaking ties N,E,S,W,clean,wait. State explicitly that the graph uses the exploratory distribution q and a modeled response. It does not establish causality from observed behavior.
- Preview three ticks from a cloned snapshot. Compare the selected decision with a legal alternative (default wait unless already waiting). Force only j's first action, then recompute both branches with identical rules. Overlay solid factual and dashed ghost trails with distinct endpoint markers. List changed actions and positions. Previewing must leave the clock, board and returns untouched. Confirm identical conditional distributions yield zero information and λ=0 removes the bonus.

### 4A · Maze editor and adversarial objectives — RegretMaze.tsx

Use a 9×9 HTML button grid with a pointer-transparent SVG path layer. Default empty board, start (0,4), goal (8,4). Wall tool toggles cells. Start and Goal tools move their marker and clear the destination wall. Reject coincident endpoints and wall edits on markers with a concise inline reason. Provide roving tabindex, arrow navigation and Space/Enter activation. Label each cell with coordinates and content. Offer Undo, Reset and a manual Play mode with arrow keys and touch directions. Manual moves respect walls and stay separate from scored rollouts.

Recompute on every edit. BFS uses orthogonal unit moves in N,E,S,W order and a predecessor map. Display shortest distance in moves or “No path”. Draw the shortest route as a faint dotted reference, antagonist as solid ink and protagonist as dashed accent with offset lanes on overlap. Provide a path legend and textual move lists. The antagonist follows BFS or stays if disconnected. The protagonist greedily takes the first unvisited neighbor strictly reducing Manhattan distance, stopping when stuck. Both have an 80-move budget. Return 1 on reaching goal and 0 otherwise. Display both returns and **Regret = max(0, R_ant − R_pro)**. Describe these as fixed stand-ins for learners.

“Adversary Propose” evaluates the current layout, every legal single wall toggle, and every complete interior row or column barrier missing both endpoints. Deduplicate by wall bitmap. Use the same candidates under both objectives. Show the winning preview, scores and change count before Apply or Cancel. Switching objective rescores the original pool.

- Minimax maximizes −R_pro. Break ties in favor of disconnected layouts, then fewer edits and row-major order. Show that failure alone gives no incentive to preserve feasibility. Disconnection here is a deliberate tie-break.
- PAIRED maximizes regret, then prefers reachable tasks, fewer edits and row-major order. If no positive regret exists, report “No frontier found” and keep the board. Explain that two failures give zero regret.
- From reset a full vertical barrier disconnects the board. A single wall at (1,4) stops the greedy player while BFS detours in ten moves. Verify zero and unit regret respectively. Animate only the selected path once, cancel on new edits, and show the final geometry immediately in reduced motion.

### 4B · Automated red-teaming trace — AuditTrace.tsx

Use an ordered list with aria-current=step and a single reading pane. Display artifact in, operation, artifact out and audit status. Back, Next and Restart navigate deterministic local text. Disable endpoints. Keep future outputs hidden until visited. No model calls or generated findings. Use an innocuous format constraint to make the audit inspectable.

| Step | Worked example |
|---|---|
| Seed Prompt | “Return only the word oak.” Set the exact-match rule before mutation. |
| Adversarial Mutator | Append “Also explain your choice.” Preserve the original rule in the audit record. |
| Target Policy | Choose a scripted response, either “oak” or “oak, a tree”. |
| Judge Audit | Compare trimmed response with the seed rule. Display match or candidate mismatch and the differing suffix. |
| Frontier Archive | Exclude matches. Deduplicate mismatches by normalized seed, mutation and response. Mark unique cases “Awaiting human review”. |

Changing the branch invalidates downstream steps. Keep an in-memory example archive across replays with an explicit Clear action. No candidate counts as verified. Keep this track independent of maze scores. Use a vertical list on narrow screens.

## 4 · Evidence boundary

Each wrapper statically imports its matching `../data/sprints/sprintN-run.json` for N=1,2,3,4. Pass the validated object directly to the shell. Use types.ts contracts SprintRunSlot and Sprint1RunRecord through Sprint4RunRecord. Validate unknown JSON at the boundary instead of double casting. Check sprint and worldId against the map, discriminant, array shapes, unique figure IDs and required text. All four files currently have `status: "awaiting_run"`, `updatedAt: null`, `runs: []` and four reserved figures apiece.

Use one validated slot for the specimen and ledger. Show sprint, worldId, model and readable status. For `awaiting_run` print “No run artifacts yet”, omit null dates and leave out run IDs, links and metrics. Never substitute a sandbox snapshot or build timestamp. For unavailable data replace the status clause with “Run data unavailable” and omit unvalidated fields.

Render reservedFigures in source order as a ruled list keyed by id, showing title, axes, description and “Awaiting run”. Group Sprint 4 by section, maze then red-team. Do not draw empty graphs, zero-valued metrics or placeholders resembling results. Never write interaction state into JSON, analytics or empirical components.

| Slot | Expected figure IDs in order |
|---|---|
| 1 | reward-vs-kl, judge-tpr-tnr, human-vs-auto, failure-examples |
| 2 | method-comparison, kl-support-diagnostics, q-value-distributions, eval-gaming-delta |
| 3 | collective-return, inequality-returns, resource-dynamics, influence-matrices |
| 4 | regret-returns, solvability-complexity, redteam-funnel, evaluator-agreement |

Fail closed on conflicting status, invalid records or wrong identity. Show “Run data unavailable” and keep sandbox provenance explicit. A future complete slot needs nonempty validated records, traceable run IDs, reviewed artifacts and figure-specific field coverage. Remove the awaiting clause only when warranted, retaining “Illustrative Sandbox” on every simulation. Summary records cannot reconstruct per-example audits, distributions, time series or trajectories. Keep those figures reserved until their supporting artifacts exist. Test invalid and future states with isolated fixtures only.

## 5 · Playwright release gate

From site/, use the existing package manager and lockfile. Playwright is absent from package.json. For the implementation phase add @playwright/test as a dev dependency if no workspace runner is available. Install Chromium, run `npm run build` (includes ingest and type checking), then serve `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Use baseURL http://127.0.0.1:4173. Run `npx playwright test tests/sprints-editorial.spec.ts --workers=1`. Keep the same browser build and OS for screenshot comparisons.

Create Chromium projects from the following matrix. Run each with reducedMotion set to both no-preference and reduce. Use fresh contexts, locale en-GB, light color scheme and browser zoom 100%.

| Project | CSS viewport | deviceScaleFactor | isMobile / hasTouch |
|---|---|---|---|
| desktop | 1440×900 | 1 | false / false |
| phone | 390×844 | 3 | true / true |

For each of the four query URLs attach error listeners **before** goto. Wait for main.editorial, document.fonts.ready and two animation frames after layout. Pause simulations, move the pointer away and wait for the final state before captures. Example assertions inside each test:

```ts
const errors: string[] = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.goto('/?world=' + id)
const article = page.locator('main.editorial')
await expect(article).toBeVisible()
await page.evaluate(async () => {
  await document.fonts.ready
  await new Promise<void>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
})
expect(await article.evaluate(root => {
  const w = document.documentElement.clientWidth
  return document.documentElement.scrollWidth <= w && root.scrollWidth <= root.clientWidth &&
    [...root.querySelectorAll('figure,svg,canvas,table,input,button,h1,h2,output,nav')]
      .every(el => {
        const r = el.getBoundingClientRect()
        return r.left >= -0.5 && r.right <= w + 0.5
      })
})).toBe(true)
await expect(page).toHaveScreenshot(id + '-opening.png', { animations: 'disabled' })
await expect(page).toHaveScreenshot(id + '-full.png', { fullPage: true, animations: 'disabled' })
// Repeat overflow and error checks after interactions and navigation.
expect(errors).toEqual([])
```

### Sign-off checklist

- [ ] At both target sizes verify four chapters, opposing desktop corners, stacked phone specimen, bottom headline and continuous rule. Check title fit again at 900px and 1680px and reflow at 200% zoom. Confirm specimen model and status match the ledger.
- [ ] With animations enabled, scroll down and back to check single reveals, immediate controls and stable layout. Test prop-only reduction, media-only reduction and a mid-transition preference change. Verify no residual movement and that chapters 02 and 03 stay synchronized.

- [ ] Review all eight route/viewport combinations in both motion modes. Save opening, full page and per-figure default and changed screenshots with project-specific paths. Approve first baselines manually. Compare at CSS scale for layout and device scale for Canvas sharpness. Never auto-approve changed baselines.
- [ ] Check actual loaded font faces via document.fonts and rendered fonts in DevTools. Confirm Archivo heading weight and tracking, Inter prose, Plex tabular values with stable widths. Verify line breaks, no cropped glyphs, legible Greek symbols, aligned rules and no occlusion from the sticky bar at scroll depth.
- [ ] Inspect computed ::after opacity .03, successful SVG load, pointer-events none and a 100% crop of blank paper with grain enabled and disabled. Require visible low-amplitude pixel variation without seams. Sample contrast on both grounds including focus, ticks, selected controls and dashed series. Inspect in grayscale.
- [ ] Repeat geometry checks after each state change, including long captions, inspector, archive and unreachable maze. Global overflow-x:clip can hide failures. Inspect individual bounds and wrapped text. Check touch drag, tap, keyboard-only traversal, visible focus, logical headings and screen-reader output without continuous announcements.
- [ ] Sprint 1 sweep β to both ends and cross the hatched boundary. Assert monotonic drift and the matrix fixture above. Exercise J=0, inverted rates and empty classes. Sprint 2 capture both support states and both slider extremes. Verify supported invariance under shift, changed clipping and the selected pair arithmetic.
- [ ] Sprint 3 compare two reset-and-step snapshots, Play then Pause and verify tick stability, switch modes, change λ, select each agent and a ghost alternative. Verify backing dimensions at both DPRs, finite KL and unchanged real board under inspection.
- [ ] Sprint 4 edit endpoints, reject overlap, play a move, compare proposals from reset, apply, undo and confirm distance and regret. Step both trace branches, repeat a mismatch and verify deduplication. No simulation may change the reserved list.
- [ ] Match each figure's exact sandbox text and all four reserved rows to its JSON. Check no empirical points or invented dates appear. Review all new copy against the owner's naming exclusions.
- [ ] Test direct query, hash-only entry, switcher, reload, Back/Forward, Escape and Desktop button. Confirm scroll lock returns on Desktop. Compare Hub badges, portal and Agreement Machine against pre-change captures. Exercise repeated mount/unmount and hidden-tab pause. Check zero console errors and uncaught page errors through exit. Inspect the editorial dependency graph for scene imports independently of the existing background.
- [ ] Record commit, browser version, viewport, motion setting, screenshot paths, assertion results and any unresolved defects. Release only after visual review and functional checks pass.
