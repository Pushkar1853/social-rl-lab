# s³ Swarms — Battle Room Graphics & Interaction Engineering Blueprint

**Implementation owner:** Devin  
**Branch:** `worlds/s3-swarms`  
**Project root:** `site/`  
**Rendering stack:** Three.js r174, WebGL2, React, TypeScript, GSAP ScrollTrigger  
**Target:** Cinematic industrial zero-gravity research environment, 288+ independently simulated metallic micro-drones, 60 FPS desktop target, crisp scientific editorial interface.

---

## 0. Art direction and implementation constraints

### 0.1 Visual direction

The Battle Room should feel like a physically constructed orbital training chamber photographed through a calibrated scientific observation window.

The visual references are the architectural scale and spatial freedom of an Ender's Game-inspired zero-gravity arena, combined with the intricate mechanical articulation of Matrix-inspired sentinel machines. Develop original architectural and drone designs from these references.

Every visible structural element should have a plausible construction purpose, material response, thickness, and relationship to surrounding components.

| Element | Target appearance |
|---|---|
| Chamber | Massive, enclosed, weathered orbital steel infrastructure |
| Structural ribs | Load-bearing octagonal steel trusses with recessed mechanical joints |
| Cover stars | Floating chamfered blue-steel tactical obstacles |
| Agents | Sculpted satin titanium micro-machines with recessed optical sensors |
| Communications | Directional packets of concentrated cyan energy |
| Atmosphere | Cold particulate haze with restrained volumetric illumination |
| HUD | Scientific instrumentation and high-quality research typography |
| Research sections | Clear, trustworthy editorial presentation of the existing evidence |

### 0.2 Visual hierarchy

Maintain the following order of visual importance throughout the experience.

1. Selected agents and their telemetry.
2. Active communicating cohort.
3. Travelling communication packets.
4. Individual drone silhouettes and material detail.
5. Tactical cover stars.
6. Structural chamber architecture.
7. Atmospheric particles and light shafts.

The background architecture must remain sufficiently visible to establish industrial scale without competing with the swarm.

### 0.3 Existing implementation audit

The current implementation already contains several useful foundations. Extend them directly.

| Existing implementation | Required change |
|---|---|
| `ACESFilmicToneMapping` and `SRGBColorSpace` | Retain and calibrate against real HDR lighting |
| Two directional lights and strong ambient illumination | Introduce environment lighting, restrained fill and localized industrial lights |
| `LineSegments` chamber ribs and rails | Replace with textured, solid structural geometry |
| Flat-shaded `IcosahedronGeometry` obstacles | Replace with chamfered, mechanically detailed cover stars |
| Elongated `OctahedronGeometry` agents | Replace with multi-part instanced metallic drone assemblies |
| Central basic-material octahedron | Replace with an exposed, recessed optical sensor |
| Additive halo billboards | Restrict to purposeful selection, cohort and communication indicators |
| Existing instanced quadratic Bézier ribbons | Upgrade screen-space width, animated pulse profile, event tracking and HDR output |
| Single-agent selection | Extend to multi-selection while preserving individual inspection |
| Existing pointer repulsion and wake | Extend to explicit attraction, repulsion and selection modes |
| Fixed-step simulation and spatial hash | Preserve |
| Existing five camera beats | Preserve and refine composition |
| WebGL2 SVG fallback | Preserve |
| Adaptive quality and visibility handling | Extend to post-processing and atmospheric effects |
| Existing research figures and sandboxes | Preserve independently from the cinematic simulation |

### 0.4 Non-negotiable constraints

- No visible primitive-only drone bodies.
- No wireframe-only architecture.
- No full-screen cyan wash.
- No unconditional bloom over the entire scene.
- No independent WebGL renderer per drone, inspector or effect.
- No React state updates inside the animation loop.
- No per-agent lights, shadow maps or independent draw calls.
- No network-hosted runtime textures.
- No changes to paper results, reported metrics, chart data or citations.
- No coupling between cinematic swarm controls and the two research sandboxes.
- No prohibited personal or dissertation references in source, rendered copy, accessibility labels, metadata or documentation.

---

# 1. File-by-file implementation map

## 1.1 Modify existing files

| File | Responsibility |
|---|---|
| `site/src/scene/s3/SwarmScene.ts` | Renderer lifecycle, HDRI, lighting, selective bloom, camera, pointer interaction and selection |
| `site/src/scene/s3/BattleRoom.ts` | Industrial chamber construction, cover stars, tactical lights and atmospheric geometry |
| `site/src/scene/s3/AgentInstances.ts` | Instanced multi-part drone assemblies, orientation, state visualization and picking |
| `site/src/scene/s3/MessageTrails.ts` | Dynamic communication ribbons, moving endpoints, packet lifecycle and visibility |
| `site/src/scene/s3/shaders.ts` | HDR packet shaders, optical sensor shaders, depth-aware shafts, particulate and selection shaders |
| `site/src/worlds/s3/simulation/swarmPhysics.ts` | Multi-selection, explicit field modes, formation steering, communication gating and telemetry |
| `site/src/worlds/S3SwarmsWorld.tsx` | React-owned controls, selection state, controller lifecycle and narrative integration |
| `site/src/worlds/s3/SwarmHero.tsx` | Scientific control deck and interaction affordances |
| `site/src/worlds/s3/AgentInspector.tsx` | Individual and multi-agent telemetry |
| `site/src/styles/s3.css` | Editorial hierarchy, control feedback, marquee, responsive inspector and readability |

## 1.2 Create supporting files

```text
site/src/scene/s3/
├── SwarmAssets.ts
├── SwarmPostProcessing.ts
├── DroneGeometry.ts
├── ChamberGeometry.ts
└── renderConfig.ts

site/src/worlds/s3/
├── SwarmControls.tsx
├── SelectionMarquee.tsx
└── simulation/
    ├── swarmTypes.ts
    └── selectionMetrics.ts
```

Separate geometry generation, GPU resource ownership, post-processing and simulation metrics so `SwarmScene.ts` remains an orchestrator.

## 1.3 Preserve existing research components

Keep the behavior and underlying data of these files intact.

```text
site/src/worlds/s3/
├── AggregationSandbox.tsx
├── ExplorationSandbox.tsx
├── ResearchResults.tsx
├── TrainingMethod.tsx
├── PaperFooter.tsx
├── SwarmNarrative.tsx
└── data/
    ├── narrative.ts
    └── paperResults.ts
```

Allow narrowly scoped integration changes where necessary, such as displaying the actual rendered population on mobile.

---

# 2. Shared rendering configuration

## `site/src/scene/s3/renderConfig.ts`

Centralize visual calibration. Avoid distributing material and exposure constants across constructors.

```ts
export const S3_RENDER = {
  background: 0x02060b,
  fogColor: 0x07131f,
  fogDensity: 0.0105,

  exposure: 1.08,
  environmentIntensity: 0.72,

  desktopAgents: 288,
  mobileAgents: 120,

  desktopDpr: 1.75,
  mobileDpr: 1.25,

  bloom: {
    strength: 0.58,
    radius: 0.32,
    threshold: 1.05,
    resolutionScale: 0.5,
  },

  optics: {
    idle: 2.2,
    cohort: 3.6,
    communicating: 5.2,
    selected: 4.6,
  },

  atmosphere: {
    desktopDust: 1800,
    mobileDust: 450,
    desktopShafts: 4,
    mobileShafts: 2,
  },
} as const;
```

These are initial calibration values. Final acceptance depends on production screenshots, HDR buffer inspection and frame-time measurements.

### Color palette

| Purpose | Color |
|---|---|
| Deep chamber void | `#02060B` |
| Distant atmospheric haze | `#07131F` |
| Gunmetal | `#263744` |
| Slate titanium | `#526B7B` |
| Cold steel highlight | `#B5CEDC` |
| Primary optical cyan | `#39DEFF` |
| Ice-blue sensor center | `#CBF7FF` |
| Successful information exchange | `#75E7BC` |
| Contention or exceptional events | `#FFAD68` |
| Primary editorial text | `#EDF5FA` |
| Secondary editorial text | `#A5BAC8` |

Apply color primarily through lighting, material responses and functional indicators. Avoid saturating the entire drone body with its current knowledge-state color.

---

# 3. PBR assets and environment loading

## `site/src/scene/s3/SwarmAssets.ts`

### 3.1 Asset manifest

Use the existing committed files.

```ts
const ASSET_ROOT =
  `${import.meta.env.BASE_URL}textures/s3-swarms/`;

export const SWARM_ASSETS = {
  steel: {
    map: `${ASSET_ROOT}metal_plate_diff.webp`,
    normal: `${ASSET_ROOT}metal_plate_nor_gl.webp`,
    roughness: `${ASSET_ROOT}metal_plate_rough.webp`,
  },

  blueSteel: {
    map: `${ASSET_ROOT}blue_metal_plate_diff.webp`,
    normal: `${ASSET_ROOT}blue_metal_plate_nor_gl.webp`,
    roughness: `${ASSET_ROOT}blue_metal_plate_rough.webp`,
  },

  environment:
    `${ASSET_ROOT}blue_photo_studio_1k.hdr`,
} as const;
```

Never hardcode `/textures/`. GitHub Pages deployments must resolve correctly beneath the configured Vite base path.

Retain the existing `public/textures/s3-swarms/ATTRIBUTION.md`.

### 3.2 Texture configuration

Represent each PBR set explicitly.

```ts
export interface SwarmPbrMaps {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}
```

Configure texture sampling consistently.

```ts
function configureTexture(
  texture: THREE.Texture,
  colorTexture: boolean,
  anisotropy: number
): THREE.Texture {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  texture.colorSpace = colorTexture
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;

  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return texture;
}
```

| Map | Color space | Interpretation |
|---|---|---|
| `*_diff.webp` | `SRGBColorSpace` | Base reflectance |
| `*_nor_gl.webp` | `NoColorSpace` | OpenGL tangent-space normal |
| `*_rough.webp` | `NoColorSpace` | Linear surface roughness |
| HDR environment | Linear HDR | PMREM lighting radiance |

Use the normal maps in their supplied OpenGL convention. Do not invert the green channel.

```ts
const anisotropy = Math.min(
  renderer.capabilities.getMaxAnisotropy(),
  isMobile ? 4 : 8
);
```

### 3.3 UV density

Maintain consistent physical texture scale across generated geometry.

| Surface | Initial texture density |
|---|---|
| Chamber wall panels | One tile every 6–8 world units |
| Large structural beams | One tile every 4–5 world units along length |
| Truss braces | One tile every 3–4 world units |
| Cover-star faces | Approximately 1–2 tiles per major face |
| Drone carapace | Approximately one tile across the assembled shell |

Generate scaled UVs directly on geometry whenever practical.

A shared texture's `repeat` property affects every material using that texture. Avoid overwriting shared texture transforms from different constructors. Use geometry UVs or explicitly owned texture variants.

### 3.4 Loading behavior

- Construct the scene with calibrated fallback metallic materials immediately.
- Load the two PBR sets and HDRI asynchronously.
- Apply maps to existing shared materials when ready.
- Set `material.needsUpdate = true` when introducing previously absent maps.
- Render a fresh frame after each completed asset group in reduced-motion mode.
- Keep the chamber operational if an individual map fails.
- Track partial failures in development diagnostics.
- Dispose resources that complete after their scene has already unmounted.

A failed HDRI request must leave a usable directionally lit chamber. A failed roughness map must leave the configured scalar roughness active.

---

# 4. Lighting, HDRI and post-processing

## `site/src/scene/s3/SwarmScene.ts`

### 4.1 Renderer initialization

The existing implementation already enables ACES and sRGB. Preserve those settings and route all final rendering through the post-processing pipeline.

```ts
this.renderer = new THREE.WebGLRenderer({
  canvas: this.canvas,
  alpha: false,
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false,
  depth: true,
});

this.renderer.setClearColor(0x02060b, 1);
this.renderer.outputColorSpace = THREE.SRGBColorSpace;
this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
this.renderer.toneMappingExposure = 1.08;
this.renderer.shadowMap.enabled = false;
```

Default framebuffer antialiasing does not resolve edges inside the composer's offscreen render targets. Handle antialiasing at the render-target or post-processing level.

Keep the existing camera as the starting point.

```ts
new THREE.PerspectiveCamera(48, 1, 0.1, 280);
```

Retain camera depth precision by avoiding unnecessary increases to the far plane.

### 4.2 HDR environment

Use Three.js addon imports compatible with the repository's installed r174 dependency.

```ts
import { RGBELoader } from
  'three/addons/loaders/RGBELoader.js';
```

Create a PMREM generator once per scene initialization.

```ts
const pmrem = new THREE.PMREMGenerator(this.renderer);
pmrem.compileEquirectangularShader();

const hdr = await new RGBELoader().loadAsync(
  `${import.meta.env.BASE_URL}textures/s3-swarms/blue_photo_studio_1k.hdr`
);

if (this.disposed) {
  hdr.dispose();
  pmrem.dispose();
  return;
}

hdr.mapping = THREE.EquirectangularReflectionMapping;

const environmentTarget =
  pmrem.fromEquirectangular(hdr);

this.environmentTarget = environmentTarget;
this.scene.environment = environmentTarget.texture;
this.scene.environmentIntensity = 0.72;

hdr.dispose();
pmrem.dispose();
```

Wrap loading and PMREM generation with error handling and `finally` cleanup. Retain the generated render target for the lifetime of the scene.

```ts
this.scene.background = new THREE.Color(0x02060b);

this.scene.fog = new THREE.FogExp2(
  0x07131f,
  0.0105
);
```

Keep the HDR studio image exclusively in `scene.environment`. The generated chamber provides the visible background.

Rotate the environment around the vertical axis during calibration to produce a continuous highlight across the upper carapace and chamfered obstacle edges.

Start with:

```ts
this.scene.environmentRotation.set(0, 0.65, 0);
```

### 4.3 Lighting rig

Replace the existing high-intensity blue ambient light with a controlled three-point industrial rig.

| Light | Color | Intensity | Position | Purpose |
|---|---|---:|---|---|
| Directional key | `#D5ECFF` | 2.1 | `(28, 42, 34)` | Reveal metal forms and scratches |
| Directional rim | `#559CFF` | 1.65 | `(-34, 16, -42)` | Separate drone silhouettes from the chamber |
| Directional lower bounce | `#5B78A5` | 0.38 | `(8, -28, 12)` | Preserve underside details |
| Ambient fill | `#A6C5DF` | 0.10 | Global | Maintain shadow readability |
| Left industrial bay | `#51CBFF` | 110 | `(-28, 18, -14)` | Local cyan reflections |
| Rear service bay | `#647EFF` | 150 | `(22, 12, -42)` | Cold indigo depth cue |

Configure point lights with physical distance attenuation.

```ts
const bayLight = new THREE.PointLight(
  0x51cbff,
  110,
  32,
  2
);
```

Rules:

- Align local point lights with actual modeled light housings.
- Limit active point lights to two on desktop and one on mobile.
- Keep dynamic shadows disabled initially.
- Use inset geometry, darker joint materials and baked vertex shading for contact definition.
- Avoid animated intensity flicker across the entire chamber.
- Keep exposure stable during narrative transitions.

### 4.4 Exposure calibration

Calibrate in this order.

1. Disable bloom.
2. Load HDRI and all six PBR textures.
3. Inspect the roughness and normal response at close camera distances.
4. Adjust HDR environment rotation.
5. Adjust key and rim strengths.
6. Set exposure between approximately `0.95` and `1.15`.
7. Enable the selective bloom pipeline.
8. Adjust optical and communication emission independently.

Do not raise global exposure to compensate for dim optical sensors.

---

## `site/src/scene/s3/SwarmPostProcessing.ts`

### 4.5 Selective bloom architecture

A single luminance-threshold bloom pass over the beauty image will also bloom bright metallic reflections. Use a dedicated emission mask.

```text
                     THREE.Scene
                          │
            ┌─────────────┴─────────────┐
            │                           │
       Beauty render             Emission mask
            │                           │
      HDR base color            Black occluders +
      and scene depth           allowed emitters
            │                           │
            │                    UnrealBloomPass
            │                           │
            └─────────────┬─────────────┘
                          │
                   Linear HDR combine
                          │
                       OutputPass
                          │
                   Displayed canvas
                          │
                  HTML/CSS HUD overlay
```

Use:

```ts
import { EffectComposer } from
  'three/addons/postprocessing/EffectComposer.js';

import { RenderPass } from
  'three/addons/postprocessing/RenderPass.js';

import { UnrealBloomPass } from
  'three/addons/postprocessing/UnrealBloomPass.js';

import { ShaderPass } from
  'three/addons/postprocessing/ShaderPass.js';

import { OutputPass } from
  'three/addons/postprocessing/OutputPass.js';
```

### 4.6 Explicit bloom eligibility

Define a dedicated layer or centralized emitter registry.

```ts
export const BLOOM_LAYER = 1;
```

| Renderable | Beauty | Bloom mask |
|---|---:|---:|
| Drone carapace | Yes | Black depth occluder |
| Fins and articulated tails | Yes | Black depth occluder |
| Recessed optical sensor | Yes | Yes |
| Communication packets | Yes | Yes |
| Tactical light strips | Yes | Yes |
| Chamber steel | Yes | Black depth occluder |
| Cover stars | Yes | Black depth occluder |
| Dust | Yes | No |
| Light shafts | Yes | No |
| Selection brackets | Yes | No |
| Picking proxies | No | No |
| Editorial HUD | DOM | No |

Enable the bloom layer in addition to the default layer.

```ts
opticsMesh.layers.enable(BLOOM_LAYER);
trails.mesh.layers.enable(BLOOM_LAYER);
trimMesh.layers.enable(BLOOM_LAYER);
```

### 4.7 Preserve occlusion

Rendering only the bloom layer with a camera layer switch allows hidden emitters to glow through obstacles.

For the first implementation, use a dark-material mask pass.

1. Cache opaque non-emitting mesh references during scene construction.
2. Temporarily assign a shared opaque black `MeshBasicMaterial`.
3. Preserve depth writes and depth tests for those meshes.
4. Temporarily hide non-emitting transparent effects, including dust, shafts and brackets.
5. Set the mask background to black and disable scene fog for the mask.
6. Render the emission composer.
7. Restore the original materials, visibility, background and fog inside `finally`.
8. Render the beauty composer.

Avoid allocating a material map or traversing the full scene graph every frame. Register renderables when constructing their respective systems.

Preserve each occluder's relevant face-culling behavior. Use separate black materials for front-sided and double-sided geometry where necessary.

The mask pass must maintain the same camera transforms and instanced positions as the beauty pass.

### 4.8 Render targets and pass configuration

Use linear HDR intermediate targets.

```ts
const target = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType,
  format: THREE.RGBAFormat,
  depthBuffer: true,
  stencilBuffer: false,
});

target.texture.colorSpace = THREE.NoColorSpace;
```

Check framebuffer support before enabling the HDR pipeline. Provide a direct-render fallback when the required floating-point attachments are unavailable.

Start with the following bloom configuration.

```ts
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(1, 1),
  0.58,
  0.32,
  1.05
);
```

| Parameter | Desktop | Mobile |
|---|---:|---:|
| Strength | `0.58` | `0.40` |
| Radius | `0.32` | `0.22` |
| Threshold | `1.05` | `1.05` |
| Composer resolution | 50% | 40% |
| Mask multisampling | 0 | 0 |

Set `bloomComposer.renderToScreen = false`.

The beauty composer contains:

```text
RenderPass
→ HDR additive bloom combine
→ OutputPass
```

Perform the composite before ACES tone mapping and sRGB conversion.

```glsl
uniform sampler2D tDiffuse;
uniform sampler2D tBloom;
uniform float uBloomGain;

varying vec2 vUv;

void main() {
  vec4 base = texture2D(tDiffuse, vUv);
  vec3 bloom = texture2D(tBloom, vUv).rgb;

  gl_FragColor = vec4(
    base.rgb + bloom * uBloomGain,
    base.a
  );
}
```

`UnrealBloomPass` composites its blurred result onto its input. Account for that when consuming the emission composer's output.

Use either:

- A separate retained emission-mask texture and subtract it from the bloom composer output before adding the remaining glow to the beauty image.
- A dedicated pass that exposes the blurred bloom contribution alone.

Avoid doubling the unblurred optical cores in the final composite.

Read the composer's current output buffer after rendering. Do not assume a hardcoded `renderTarget1` or `renderTarget2` will always contain the result.

### 4.9 Shader color management

All custom shaders involved in HDR rendering must output linear radiance.

```glsl
vec3 opticalRadiance = uOpticalColor * emissionStrength;
gl_FragColor = vec4(opticalRadiance, 1.0);
```

- Pass color uniforms through `THREE.Color` for correct sRGB-to-linear conversion.
- Avoid applying manual gamma correction inside intermediate shaders.
- Avoid clamping HDR radiance to `1.0`.
- Apply ACES and output conversion once through `OutputPass`.
- Include the appropriate output shader chunks for any direct-render fallback shader that bypasses the composer.

### 4.10 Crisp edges and DPR

Update `SwarmScene.resize()` to resize the renderer, post-processing targets, camera and shader resolution uniforms together.

```ts
const maxDpr = this.isMobile
  ? 1.25
  : this.qualityTier >= 2
    ? 1.0
    : 1.75;

const dpr = Math.min(
  window.devicePixelRatio || 1,
  maxDpr
);

this.renderer.setPixelRatio(dpr);
this.renderer.setSize(width, height, false);

this.camera.aspect = width / height;
this.camera.updateProjectionMatrix();

this.post.resize(width, height, dpr);
```

Within the post-processing subsystem:

```ts
beautyComposer.setPixelRatio(dpr);
beautyComposer.setSize(width, height);

bloomComposer.setPixelRatio(dpr * 0.5);
bloomComposer.setSize(width, height);
```

Do not multiply logical width and height by DPR and then call `setPixelRatio(dpr)` again.

For desktop:

- Start with two-sample MSAA on the beauty render target when supported and affordable.
- Profile four-sample MSAA before enabling it.
- Prefer a lightweight antialiasing pass if multisampled HDR targets exceed budget.
- Ensure the depth texture used by atmospheric effects is properly resolved.

Use a `ResizeObserver` on the stage canvas container alongside existing window resize handling. Handle DPR changes when moving between displays or changing browser zoom.

### 4.11 Centralize rendering

Replace both existing direct render calls in `renderOnce()` and `loop()` with one rendering path.

```ts
private renderFrame(): void {
  if (this.disposed || !this.visible) return;

  this.camera.updateMatrixWorld();
  this.scene.updateMatrixWorld();

  if (this.post) {
    this.post.render();
  } else {
    this.renderer.render(this.scene, this.camera);
  }
}
```

Reduced motion, initial asset completion, user-triggered updates, resize and normal animation must all use this path.

---

# 5. Industrial zero-gravity Battle Room

## `site/src/scene/s3/BattleRoom.ts`

## `site/src/scene/s3/ChamberGeometry.ts`

### 5.1 Retain the existing spatial envelope

The current chamber establishes a useful coordinate system.

```ts
const RX = 55;
const RY = 38;

const RING_Z = [
  -72, -48, -24, 0, 24, 48, 72,
];
```

Retain the octagonal profile.

```ts
const perimeter = [
  [ 0.42 * RX,  RY],
  [ RX,         0.42 * RY],
  [ RX,        -0.42 * RY],
  [ 0.42 * RX, -RY],
  [-0.42 * RX, -RY],
  [-RX,        -0.42 * RY],
  [-RX,         0.42 * RY],
  [-0.42 * RX,  RY],
] as const;
```

Preserve the shared seeded obstacle source.

```ts
const obstacles = createChamberObstacles(1337);
```

Pass precisely the same records to physics and rendering.

### 5.2 Replace line-only architecture

Remove the visible geometry generated by the existing:

```ts
buildPerimeterRibs()
buildLongitudinalRails()
```

Replace with:

```ts
buildHullPanels()
buildStructuralRings()
buildLongitudinalTrusses()
buildBulkheadCollars()
buildLightingBays()
buildCoverStars()
buildLightShafts()
buildDust()
```

### 5.3 Structural material library

Define shared physical materials.

| Material | Base tint | Metalness | Roughness | Normal scale |
|---|---|---:|---:|---:|
| Main structural steel | `#B2BEC7` | `0.82` | `0.76` | `0.65` |
| Recessed hull panel | `#718392` | `0.74` | `0.85` | `0.48` |
| Truss and braces | `#899BA8` | `0.84` | `0.68` | `0.58` |
| Bulkhead collar | `#A1B1BD` | `0.88` | `0.60` | `0.55` |
| Dark mechanical inset | `#253643` | `0.72` | `0.82` | `0.35` |
| Cover-star armor | `#A6BACB` | `0.87` | `0.60` | `0.55` |
| Cover-star bevel | `#AFC5D4` | `0.90` | `0.38` | `0.20` |

Use `MeshStandardMaterial` for most chamber surfaces.

```ts
const steel = new THREE.MeshStandardMaterial({
  color: 0xb2bec7,
  map: maps.steel.map,
  normalMap: maps.steel.normalMap,
  roughnessMap: maps.steel.roughnessMap,
  normalScale: new THREE.Vector2(0.65, 0.65),
  metalness: 0.82,
  roughness: 0.76,
});
```

Three.js multiplies scalar roughness by the roughness map. Verify the effective result against the actual maps. Prevent unintentionally mirror-like structural panels by adjusting the scalar or introducing a controlled roughness floor.

### 5.4 Hull panel construction

Create a continuous industrial interior behind the structural ribs.

For every adjacent pair of octagonal perimeter vertices and consecutive ring stations:

1. Build one rectangular wall section aligned with the octagon edge and Z axis.
2. Offset the wall outward by approximately `1.4` world units from the inner rib centerline.
3. Subdivide the panel into three or four large plate sections.
4. Leave narrow `0.08–0.16` world-unit recessed seams between plates.
5. Place a slightly deeper dark backing surface behind seams.
6. Generate inward-facing normals.
7. Generate UVs from local physical dimensions.
8. Add restrained variation in tint and roughness using seeded vertex colors.

Avoid completely uniform repeated paneling. Alternate service panels, blank sections and reinforced panels using deterministic seeded placement.

Use an inward-facing physical surface or properly oriented front faces. Avoid turning all hull materials into double-sided materials simply to correct winding errors.

### 5.5 Structural ring construction

At every `RING_Z` position, build eight connected structural segments.

Each segment consists of:

| Component | Approximate dimensions |
|---|---|
| Primary structural web | `0.65 × 1.6 × segmentLength` |
| Inner flange | `1.25 × 0.20 × segmentLength` |
| Outer flange | `1.25 × 0.20 × segmentLength` |
| Joint plate | `1.8 × 2.2 × 0.35` |
| Secondary recessed seam | `0.10–0.15` wide |

Create a reusable beam-generation utility.

```ts
function createBeamTransform(
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
  thickness: number
): THREE.Matrix4
```

Implementation:

```ts
direction.subVectors(end, start);
const length = direction.length();
direction.normalize();

midpoint.addVectors(start, end).multiplyScalar(0.5);

rotation.setFromUnitVectors(
  localForward,
  direction
);

scale.set(width, thickness, length);

matrix.compose(midpoint, rotation, scale);
```

For I-beam flange alignment, construct a full basis from the segment tangent and chamber radial direction. A simple direction quaternion alone does not control segment roll consistently around the octagon.

Use solid chamfered profiles or a small bevel at exposed edges. Broad, perfectly sharp steel edges produce unrealistic highlights.

### 5.6 Cross-braced longitudinal trusses

Create eight continuous longitudinal corner assemblies joining the seven octagonal rings.

For every interval:

- Add two main rails separated by approximately `1.2` world units.
- Install diagonal braces in alternating directions.
- Build X-bracing across selected service bays.
- Add a thicker mechanical joint at ring intersections.
- Interrupt selected braces around recessed light housings and access panels.

Suggested dimensions:

```ts
const MAIN_RAIL_WIDTH = 0.60;
const SECONDARY_RAIL_WIDTH = 0.35;
const BRACE_WIDTH = 0.22;
const JOINT_DEPTH = 0.45;
```

Keep the central flight volume clear.

Generate these components as shared instanced geometry or merge static geometry by material using:

```ts
import { mergeGeometries } from
  'three/addons/utils/BufferGeometryUtils.js';
```

Target fewer than ten draw calls for the main structural architecture per scene render.

### 5.7 Bulkhead collars and terminal dome

The visible far end currently consists primarily of an aperture outline. Replace it with a layered octagonal terminal assembly.

| Ring | Z position | Relative radius |
|---|---:|---:|
| Outer structural collar | `-74` | `1.00` |
| Secondary armored ring | `-78` | `0.83` |
| Transition collar | `-82` | `0.65` |
| Inner mechanical ring | `-85` | `0.46` |
| Recessed pressure door | `-87` | `0.32` |

Connect adjacent octagons with trapezoidal steel panels. Add radial reinforcing ribs aligned with the main chamber corners.

The terminal should read as a shallow industrial dome with substantial depth.

Add:

- Eight recessed mechanical locks.
- Four short cyan status strips.
- An inset pressure-door seam.
- A restrained central access panel.
- Dark maintenance recesses between selected collar layers.

Construct a simpler rear bulkhead behind the positive-Z camera positions so wide and overhead camera angles remain enclosed.

### 5.8 Recessed lighting bays

Build modelled fixtures instead of floating luminous lines.

Each bay contains:

```text
Outer steel housing
└── Dark mechanical recess
    ├── Cyan diffuser strip
    ├── Narrow retaining frame
    └── Optional protective grille
```

Suggested dimensions:

```ts
const housingLength = 6.5;
const housingWidth = 0.9;
const housingDepth = 0.42;

const diffuserLength = 5.6;
const diffuserWidth = 0.14;
const diffuserDepth = 0.06;
```

Use a dedicated emissive material for the optical diffuser.

```ts
const stripMaterial = new THREE.MeshStandardMaterial({
  color: 0x183544,
  emissive: 0x39deff,
  emissiveIntensity: 2.2,
  roughness: 0.32,
  metalness: 0.18,
});
```

Register only the diffuser as bloom eligible.

Place light strips in alternating structural bays. Avoid illuminating every octagonal edge.

---

# 6. Floating metallic cover stars

## `site/src/scene/s3/BattleRoom.ts`

### 6.1 Replace the current obstacle geometry

Remove the visible combination of:

```ts
new THREE.IcosahedronGeometry(1, 0);
new THREE.EdgesGeometry(...);
```

Replace it with an original modular armored obstacle built around a chamfered central mass.

### 6.2 Primary geometry recipe

Create a clipped-square cross-section.

```ts
const shape = new THREE.Shape();

shape.moveTo(-0.72, -1.0);
shape.lineTo( 0.72, -1.0);
shape.lineTo( 1.0,  -0.72);
shape.lineTo( 1.0,   0.72);
shape.lineTo( 0.72,  1.0);
shape.lineTo(-0.72,  1.0);
shape.lineTo(-1.0,   0.72);
shape.lineTo(-1.0,  -0.72);
shape.closePath();
```

Extrude:

```ts
const armorGeometry = new THREE.ExtrudeGeometry(
  shape,
  {
    depth: 1.7,
    bevelEnabled: true,
    bevelThickness: 0.10,
    bevelSize: 0.11,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 1,
  }
);

armorGeometry.center();
```

Normalize the complete assembly using its bounding sphere before scaling to each seeded obstacle radius.

### 6.3 Mechanical layers

Each star should contain three to five visually distinct components.

1. **Central armored mass**  
   Chamfered blue-steel extrusion with the supplied PBR maps.

2. **Raised face armor**  
   Slightly inset clipped-square plates on selected faces.

3. **Recessed seams**  
   Dark mechanical channels between armor layers.

4. **Edge bevels**  
   Lower-roughness steel that catches the directional key.

5. **Tactical trim**  
   Short cyan corner strips positioned inside selected channels.

Optional variants:

- Compact armored block.
- Offset paired armor plates.
- Cross-braced service obstacle.

Use seeded variation with two or three shared geometry templates. Avoid generating a completely unrelated object for every obstacle.

### 6.4 Cover-star materials

```ts
const armorMaterial = new THREE.MeshStandardMaterial({
  color: 0xa6bacb,
  map: maps.blueSteel.map,
  normalMap: maps.blueSteel.normalMap,
  roughnessMap: maps.blueSteel.roughnessMap,

  normalScale: new THREE.Vector2(0.55, 0.55),

  metalness: 0.87,
  roughness: 0.60,
});
```

```ts
const bevelMaterial = new THREE.MeshStandardMaterial({
  color: 0x93adbc,
  metalness: 0.90,
  roughness: 0.38,
});
```

```ts
const trimMaterial = new THREE.MeshStandardMaterial({
  color: 0x102c38,
  emissive: 0x39deff,
  emissiveIntensity: 1.85,
  metalness: 0.25,
  roughness: 0.40,
});
```

Keep trim coverage below approximately 5% of each obstacle's visible surface.

### 6.5 Physics alignment

The existing obstacle renderer randomly stretches visual geometry beyond its simulation radius.

Correct this during the redesign.

```ts
holder.position.set(ob.x, ob.y, ob.z);
holder.scale.setScalar(ob.radius / templateRadius);
```

- Keep the entire collision-relevant armor inside the simulation's obstacle sphere.
- Preserve the seeded center coordinates.
- Allow a seeded initial orientation.
- Avoid arbitrary visual translation or large rotational animation that contradicts the collision model.
- If adding slow rotation, keep the complete rotated assembly within the same bounding sphere.

The zero-gravity effect should primarily come from floating placement, varied orientation, camera parallax and drone movement.

---

# 7. Cold volumetric shafts and ion dust

## `site/src/scene/s3/BattleRoom.ts`

## `site/src/scene/s3/shaders.ts`

### 7.1 Light-shaft construction

The existing implementation already uses open-ended tapered cylinders and custom shaders. Retain that economical geometry and improve its physical relationship to the chamber.

Build each shaft from an actual ceiling or side-wall lighting bay.

```ts
const shaftGeometry = new THREE.CylinderGeometry(
  1.4,
  9.5,
  54,
  24,
  1,
  true
);
```

Orient the local cylinder axis toward a chosen interior target.

```ts
const direction = end.clone().sub(start).normalize();

mesh.quaternion.setFromUnitVectors(
  new THREE.Vector3(0, -1, 0),
  direction
);

mesh.position.copy(start).lerp(end, 0.5);
```

### 7.2 Shaft calibration

| Property | Value |
|---|---|
| Shaft count | 4 desktop, 2 mobile |
| Source radius | `1.2–2.2` |
| Terminal radius | `7–11` |
| Length | `38–60` |
| Cyan | `#54CFFF` |
| Indigo | `#506FDE` |
| Maximum source opacity | `0.035–0.065` |
| Blending | `AdditiveBlending` |
| Depth testing | Enabled |
| Depth writes | Disabled |
| Bloom eligibility | Disabled |

### 7.3 Vertex shader

Pass view-space position, normal, axial position and projected coordinates.

```glsl
varying vec3 vViewPosition;
varying vec3 vViewNormal;
varying vec2 vUv;

void main() {
  vec4 viewPosition =
    modelViewMatrix * vec4(position, 1.0);

  vViewPosition = viewPosition.xyz;
  vViewNormal = normalize(normalMatrix * normal);
  vUv = uv;

  gl_Position = projectionMatrix * viewPosition;
}
```

### 7.4 Fragment shader

Use a restrained angular Fresnel term and axial attenuation.

```glsl
vec3 V = normalize(-vViewPosition);
vec3 N = normalize(vViewNormal);

float incidence = abs(dot(N, V));

float fresnel = pow(
  1.0 - clamp(incidence, 0.0, 1.0),
  2.0
);

float angular = mix(0.25, 1.0, incidence)
              * (1.0 - 0.75 * fresnel);

float axial =
  smoothstep(0.0, 0.12, vUv.y) *
  (1.0 - smoothstep(0.86, 1.0, vUv.y));

float opacity =
  uOpacity * angular * axial;
```

Use the actual cylinder UV orientation to attenuate correctly away from the source. Avoid hard caps and bright cylindrical silhouettes.

### 7.5 Depth-cued intersection fading

Depth testing alone creates hard cuts wherever a translucent shaft intersects armor.

Provide an opaque-scene depth texture.

```ts
const depthTexture = new THREE.DepthTexture(
  width,
  height,
  THREE.UnsignedIntType
);

depthTexture.format = THREE.DepthFormat;
```

Render opaque geometry into a target with the depth attachment, then sample that depth from a separate atmospheric composition pass.

Do not sample a depth texture while it remains attached to the framebuffer currently being written.

Linearize depth.

```glsl
float linearDepth(
  float depth,
  float nearPlane,
  float farPlane
) {
  return (
    nearPlane * farPlane
  ) / (
    farPlane - depth * (farPlane - nearPlane)
  );
}
```

Calculate the fade.

```glsl
vec2 screenUv = gl_FragCoord.xy / uResolution;

float sceneDepth = linearDepth(
  texture2D(tSceneDepth, screenUv).x,
  uNear,
  uFar
);

float fragmentDepth = -vViewPosition.z;

float intersectionFade = smoothstep(
  0.0,
  2.5,
  sceneDepth - fragmentDepth
);

opacity *= intersectionFade;
```

If the target configuration makes a separate depth-aware atmospheric pass too expensive, retain ordinary depth testing on reduced quality tiers and disable soft intersections.

### 7.6 Atmospheric motion

Introduce subtle variation through low-frequency procedural noise.

```glsl
float drift = 0.96 + 0.04 * sin(
  vViewPosition.y * 0.22 +
  uTime * 0.18
);
```

Use world-space procedural coordinates for production noise so illumination remains anchored during camera motion.

Avoid obvious animated scanlines or cycling opacity.

### 7.7 Ion dust

Replace the existing uniformly sized `PointsMaterial` with a single shader-driven `THREE.Points` buffer.

Per-particle attributes:

```ts
aPosition: vec3
aSeed: float
aSize: float
aDrift: vec3
```

Generate using the existing seeded RNG.

```ts
const dustCount = isMobile ? 450 : 1800;
```

Vertex behavior:

```glsl
vec3 p = position;

p += aDrift * sin(
  uTime * 0.12 + aSeed * 6.28318
);

vec4 mv = modelViewMatrix * vec4(p, 1.0);

gl_PointSize = clamp(
  aSize * uPixelRatio * 32.0 / max(-mv.z, 1.0),
  0.7,
  2.6
);

gl_Position = projectionMatrix * mv;
```

Fragment behavior:

```glsl
vec2 p = gl_PointCoord - 0.5;

float radial =
  1.0 - smoothstep(0.08, 0.50, length(p));

float cameraFade =
  smoothstep(3.0, 12.0, vDepth);

float distanceFade =
  1.0 - smoothstep(45.0, 120.0, vDepth);

float alpha =
  radial * cameraFade * distanceFade * 0.22;
```

- Use muted blue-gray particle colors.
- Make a small minority slightly brighter.
- Prevent dust from entering the bloom mask.
- Keep the existing `setDustScale()` draw-range optimization.
- Disable drift for reduced motion.

---

# 8. Sculpted metallic micro-drones

## `site/src/scene/s3/DroneGeometry.ts`

## `site/src/scene/s3/AgentInstances.ts`

### 8.1 Drone design

Each machine should read at a distance as a compact mechanical predator with a directional optical sensor, armored shoulders and swept trailing elements.

```text
                    FRONT

              ╱────────────╲
         ╱───╱   ARMOR      ╲───╲
        │    │   ┌──────┐   │    │
        │    │   │ CORE │   │    │
         ╲───╲   └──────┘  ╱───╱
              ╲───────────╱
                 ╲     ╱
                  ╲   ╱
                  TAILS
```

Adopt local `+Z` as forward and local `+Y` as up. This matches the current `Object3D.lookAt()` convention for ordinary mesh objects.

### 8.2 Geometry budget

| Component | Target triangles per drone |
|---|---:|
| Faceted central carapace | 80–140 |
| Raised shoulder armor | 30–60 |
| Swept stabilizer fins | 24–48 |
| Optical bezel and recess | 32–64 |
| Optical lens | 12–24 |
| Articulated tails | 36–72 |
| Total | Approximately 214–408 |

At 288 agents, this yields approximately 62,000–118,000 drone triangles per full geometry render.

Keep total drone draw calls approximately constant as population increases.

### 8.3 Faceted carapace construction

Create the body by lofting a series of octagonal cross-sections along the local Z axis.

| Local Z | Half-width X | Half-height Y | Purpose |
|---:|---:|---:|---|
| `-0.72` | `0.17` | `0.13` | Rear mechanical coupling |
| `-0.42` | `0.32` | `0.21` | Rear armor |
| `-0.06` | `0.46` | `0.31` | Broad shoulder |
| `0.32` | `0.39` | `0.26` | Forward carapace |
| `0.54` | `0.28` | `0.19` | Sensor housing |
| `0.62` | `0.22` | `0.15` | Recessed face rim |

Cross-section profile:

```ts
const section = [
  [-0.65,  1.00],
  [ 0.65,  1.00],
  [ 1.00,  0.45],
  [ 1.00, -0.45],
  [ 0.65, -1.00],
  [-0.65, -1.00],
  [-1.00, -0.45],
  [-1.00,  0.45],
];
```

For each station:

1. Scale the cross-section by the specified width and height.
2. Place it at the station's Z coordinate.
3. Connect consecutive stations with indexed triangles.
4. Generate UVs from perimeter distance and longitudinal distance.
5. Duplicate vertices at intentional panel boundaries.
6. Preserve hard normals at major armor transitions.
7. Add narrow intermediate rings where a chamfer should catch light.
8. Leave the frontal sensor aperture open.

Avoid averaging normals across every armor facet. The broad planes should remain visually legible under moving reflections.

### 8.4 Raised shoulder armor

Build two mirrored armor plates that sit slightly above the primary shell.

Suggested outer bounds:

```text
X     ±0.28 to ±0.51
Y      0.06 to 0.26
Z     -0.38 to 0.30
```

Construct each plate as a shallow tapered extrusion with a small chamfer.

Leave an approximately `0.025` world-unit recessed dark seam between the shoulder and shell.

Merge the shoulder pieces with the primary carapace when they share material parameters.

### 8.5 Carapace material

Use the committed blue-steel normal and roughness maps.

```ts
const bodyMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x607584,

  normalMap: maps.blueSteel.normalMap,
  roughnessMap: maps.blueSteel.roughnessMap,

  normalScale: new THREE.Vector2(0.32, 0.32),

  metalness: 0.85,
  roughness: 0.25,

  clearcoat: 0.4,
  clearcoatRoughness: 0.18,

  envMapIntensity: 1.0,
});
```

These physical properties are the baseline for the desktop drone chassis.

The supplied roughness map multiplies the scalar roughness. Inspect the resulting reflections at multiple angles. If necessary, remap the sampled roughness into a narrower satin range while retaining the requested base material parameters.

Use a restrained diffuse texture contribution where useful. Avoid repeating large industrial plate seams across tiny drones.

The drone body remains dark satin titanium. Communicating agents express their state through optics, markings and subtle reflected color.

### 8.6 Stabilizer fins

Build two swept lateral fins using custom wedge geometry.

Approximate right-fin vertices:

```ts
[
  [0.30,  0.10,  0.10],
  [0.48,  0.08, -0.15],
  [0.66, -0.02, -0.65],
  [0.36, -0.08, -0.44],
]
```

- Mirror across local X for the left fin.
- Give the fin approximately `0.045` thickness.
- Add a small bevel along the leading edge.
- Use a darker metallic material with `metalness: 0.88` and `roughness: 0.36`.
- Merge static mirrored fins into one geometry.
- Allow a small velocity-dependent deployment angle if the frame budget permits.

### 8.7 Articulated sentinel tails

Create two short segmented mechanical tails trailing from the rear coupling.

Each side comprises three tapered segments.

| Segment | Length | Radius |
|---|---:|---:|
| Root | `0.24` | `0.055` |
| Middle | `0.22` | `0.043` |
| Tip | `0.19` | `0.026` |

Use a six-sided tapered prism for each link with clear mechanical breaks between segments.

Preferred implementation:

- Build a single paired-tail template.
- Add a longitudinal weight attribute `aTailWeight`.
- Add per-instance phase and lateral acceleration attributes.
- Bend vertices procedurally in the vertex shader.
- Apply matching deformation to normals.
- Use a low-amplitude trailing wave and stronger response during turns.

```glsl
float phase = uTime * 2.6 + aPhase;

float lateralBend =
  sin(phase - aTailWeight * 2.8) *
  0.055 * aTailWeight;

transformed.x += lateralBend;

transformed.y +=
  cos(phase * 0.72 - aTailWeight * 2.0) *
  0.035 * aTailWeight;
```

The distal links should visibly lag changes in heading.

An alternative CPU implementation may use three instanced segment batches, with each batch containing both mirrored links. Avoid allocating a mesh hierarchy for every drone.

### 8.8 Recessed optical sensor

The existing emissive core sits at the body center and risks being hidden by opaque geometry. Move the sensor into an actual frontal aperture.

Construct:

1. A dark octagonal mechanical socket.
2. A raised machined-metal bezel.
3. A recessed luminous polygonal lens.
4. A narrower ice-blue central aperture.

Suggested positions:

```ts
const bezelZ = 0.63;
const lensZ = 0.605;

const bezelRadius = 0.185;
const lensRadius = 0.132;
```

The shell and bezel must have a genuine visible opening.

Use a beveled eight- or twelve-sided lens rather than a visible sphere.

For a dedicated shader:

```glsl
vec3 coldCyan = uSensorColor;
vec3 iceWhite = uSensorCenter;

float radius = length(vUv - 0.5) * 2.0;

float center =
  1.0 - smoothstep(0.0, 0.85, radius);

vec3 radiance = mix(
  coldCyan,
  iceWhite,
  center * 0.65
);

gl_FragColor = vec4(
  radiance * vEmission,
  1.0
);
```

Use a separate instanced HDR emission attribute for each agent.

```ts
aEmission: Float32Array
aKnowledge: Float32Array
aPulseAge: Float32Array
aSelected: Float32Array
aCohort: Float32Array
```

A standard material's instance color affects its base color. It does not automatically supply independent per-instance emissive intensity. Use the optical shader or explicitly inject the emission attribute into the material shader.

### 8.9 Optical state hierarchy

| Agent state | Sensor intensity | Additional visual cue |
|---|---:|---|
| Ordinary | `2.2` | Small cyan aperture |
| Active cohort | `3.6` | Fine cyan shoulder identifier |
| Sending or receiving | `5.2` peak | Brief expanding signal accent |
| Selected | `4.6` | White targeting brackets |
| Shared completion | `3.8` | Mint sensor center |
| Contention | `4.0` | Brief amber packet accent |

Keep selection brackets visible independently of sensor direction.

When viewing the back of a drone, the frontal optical sensor should correctly disappear behind its armor. An optional narrow, low-intensity rear identification strip can preserve cohort legibility.

### 8.10 Instancing architecture

Replace the existing body/core-only layout with shared instanced assemblies.

```ts
class AgentInstances {
  readonly group = new THREE.Group();

  readonly hitProxyMesh: THREE.InstancedMesh;

  private readonly chassis: THREE.InstancedMesh;
  private readonly fins: THREE.InstancedMesh;
  private readonly tails: THREE.InstancedMesh;
  private readonly bezel: THREE.InstancedMesh;
  private readonly optics: THREE.InstancedMesh;

  private readonly indicators: THREE.Mesh;

  private readonly orientations: Float32Array;
  private readonly previousVelocity: Float32Array;
  private readonly renderedPositions: Float32Array;
}
```

Target:

| Batch | Draw calls |
|---|---:|
| Chassis and shoulder armor | 1 |
| Stabilizers | 1 |
| Paired tails | 1 |
| Optical mechanical housing | 1 |
| Emissive optics | 1 |
| Cohort identification | 1 |
| Selection indicators | 1 |
| Invisible picking proxy | 0 |

Share root instance matrices across compatible static parts where practical.

```ts
mesh.instanceMatrix.setUsage(
  THREE.DynamicDrawUsage
);
```

For parts with fixed local transforms, bake local placement directly into geometry. This permits chassis, bezel and optics to reuse the same instance transform.

Preserve agent ID alignment across every batch.

---

# 9. Smooth quaternion orientation and banking

## `site/src/scene/s3/AgentInstances.ts`

### 9.1 Replace instantaneous orientation

The current implementation calls `lookAt()` directly for each agent and resets rotation to zero when velocity becomes negligible.

Introduce persistent per-agent orientation.

```ts
private readonly orientations =
  new Float32Array(count * 4);

private readonly previousVelocity =
  new Float32Array(count * 3);

private readonly bankAngles =
  new Float32Array(count);
```

Initialize quaternions to identity or directly to the initial velocity direction.

### 9.2 Stable orientation basis

For every agent:

```ts
forward.set(vx, vy, vz);

if (forward.lengthSq() > 1e-6) {
  forward.normalize();

  right.crossVectors(referenceUp, forward);

  if (right.lengthSq() < 1e-5) {
    right.copy(previousRight);
  }

  right.normalize();

  correctedUp
    .crossVectors(forward, right)
    .normalize();

  basis.makeBasis(
    right,
    correctedUp,
    forward
  );

  targetQuaternion.setFromRotationMatrix(basis);
}
```

Prefer the previous orientation's up or right vector when approaching vertical flight. This prevents sudden roll flips.

At negligible velocity, retain the prior orientation.

### 9.3 Banking

Estimate lateral acceleration.

```ts
acceleration
  .subVectors(currentVelocity, previousVelocity)
  .multiplyScalar(1 / Math.max(dt, 1 / 120));

const lateralAcceleration =
  acceleration.dot(right);

const targetBank = THREE.MathUtils.clamp(
  -lateralAcceleration * 0.035,
  -0.48,
  0.48
);
```

Smooth bank independently.

```ts
const bankAlpha = 1 - Math.exp(-dt / 0.16);

bankAngles[i] +=
  (targetBank - bankAngles[i]) * bankAlpha;
```

Apply around the drone's local forward axis.

```ts
rollQuaternion.setFromAxisAngle(
  localForward,
  bankAngles[i]
);

targetQuaternion.multiply(rollQuaternion);
```

Smoothly approach the resulting orientation.

```ts
const orientationAlpha =
  1 - Math.exp(-dt / 0.12);

currentQuaternion.slerp(
  targetQuaternion,
  orientationAlpha
);
```

### 9.4 Idle micro-hover

Add restrained, deterministic render-only motion.

```ts
const phase = agentPhase[i];

const hoverY =
  0.045 * Math.sin(simTime * 1.15 + phase);

const hoverX =
  0.025 * Math.cos(simTime * 0.82 + phase);
```

Apply the same render-space offset to:

- Drone body.
- Sensor.
- Fins and tails.
- Selection brackets.
- Picking proxy.
- Communication endpoints.

Do not feed the hover offset back into the simulation positions.

Disable hover and autonomous tail animation during reduced motion.

### 9.5 Selection scale

Reduce the existing `1.55` selected scale to preserve physical realism.

```ts
const scale =
  isSelected ? 1.14 :
  isCohort ? 1.08 :
  1.0;
```

Use targeting brackets and telemetry as the primary indication of selection.

### 9.6 Picking

The existing invisible sphere proxy is acceptable as an interaction aid. It must remain invisible in every render pass.

- Retain a simplified invisible picking volume.
- Adjust its size relative to the new drone dimensions.
- Ensure moving instanced proxies have valid bounding volumes for raycasting.
- Recompute the aggregate bounding sphere when required or assign a conservative static chamber bound.
- Prefer the nearest visible drone when multiple proxies overlap.
- Compare proxy hits against opaque cover-star intersections so hidden agents cannot be selected through armor.

For touch input, use a minimum apparent target radius of roughly 12–16 CSS pixels where practical.

---

# 10. Dynamic communication-pulse arcs

## `site/src/scene/s3/MessageTrails.ts`

## `site/src/scene/s3/shaders.ts`

### 10.1 Preserve the existing pooled renderer

The current message renderer already provides:

- A shared subdivided plane.
- Instanced attributes.
- Quadratic Bézier paths.
- Pooled message reuse.
- Start times and durations.
- Cyan, mint and amber categories.

Extend this renderer. Avoid constructing new `TubeGeometry`, `Curve`, `Mesh` or `Material` objects per message.

### 10.2 Message event contract

Update `MessageEmission` inside the simulation module.

```ts
export interface MessageEmission {
  fromId: number;
  toId: number;

  fromX: number;
  fromY: number;
  fromZ: number;

  toX: number;
  toY: number;
  toZ: number;

  duration: number;

  colorType: 0 | 1 | 2;

  kind: 'direct' | 'broadcast' | 'coordinate';

  strength: number;
}
```

Populate the new fields at every emission site, including:

- Manual broadcast.
- Coordinate trigger.
- Chapter-driven autonomous communications.

Use agent IDs to update active arc endpoints as the drones move.

### 10.3 Active packet storage

Add typed arrays to the renderer.

```ts
private readonly fromIds: Int32Array;
private readonly toIds: Int32Array;
private readonly strengths: Float32Array;
private readonly kinds: Uint8Array;
private readonly active: Uint8Array;
```

Keep a stable message slot until expiry.

```ts
const expired =
  simTime > startTime + duration * 1.15;
```

Preserve explicit simulation events independently from the renderer's visual capacity.

### 10.4 Fix adaptive visibility behavior

The existing `setVisibleLimit()` changes `instGeo.instanceCount`, while `emit()` continues cycling across `maxRibbons`.

This can silently place newly emitted messages outside the visible range.

Maintain a separate active capacity.

```ts
this.visibleCapacity = nextCapacity;

this.cursor =
  this.cursor % this.visibleCapacity;

this.instGeo.instanceCount =
  this.visibleCapacity;
```

When reducing capacity, compact or prioritize surviving active packets.

Give triggered and selected-agent packets precedence over routine background traffic.

Recommended capacities:

| Quality | Desktop | Mobile |
|---|---:|---:|
| Full | 160 | 48 |
| Reduced | 96 | 32 |
| Minimum | 48 | 20 |

### 10.5 Curved arc construction

Use the current parametric quadratic Bézier formulation.

```glsl
vec3 bezier(
  vec3 a,
  vec3 b,
  vec3 c,
  float t
) {
  float u = 1.0 - t;

  return
    u * u * a +
    2.0 * u * t * b +
    t * t * c;
}
```

Calculate a stable control-point offset from endpoint direction.

```ts
direction.subVectors(end, start);

const distance = direction.length();

direction.normalize();

perpendicular.crossVectors(
  direction,
  referenceAxis
);

if (perpendicular.lengthSq() < 0.0001) {
  perpendicular.crossVectors(
    direction,
    alternateAxis
  );
}

perpendicular.normalize();

const bendHeight = THREE.MathUtils.clamp(
  distance * 0.18,
  0.55,
  5.5
);
```

Seed curve polarity from sender and receiver IDs rather than the recycled buffer index. The same communication pair should maintain a recognizable path.

Use approximately:

- 24 longitudinal subdivisions on desktop.
- 12–16 subdivisions on mobile.

### 10.6 Screen-space ribbon width

The current shader uses a width expressed in world units. This produces inconsistent perceived line widths as the camera changes.

Project the curve point and a nearby sample into clip space.

```glsl
vec4 clip = projectionMatrix *
  viewMatrix * vec4(curvePoint, 1.0);

vec4 nextClip = projectionMatrix *
  viewMatrix * vec4(nextPoint, 1.0);

vec2 ndc = clip.xy / clip.w;
vec2 nextNdc = nextClip.xy / nextClip.w;

vec2 delta =
  (nextNdc - ndc) * uResolution;

vec2 tangent = delta /
  max(length(delta), 0.0001);

vec2 perpendicular =
  vec2(-tangent.y, tangent.x);

vec2 offset =
  perpendicular *
  (uv.y - 0.5) *
  uWidthPixels *
  2.0 / uResolution;

clip.xy += offset * clip.w;

gl_Position = clip;
```

Handle final-vertex tangent sampling with a backward sample or analytic derivative. Reject near-plane-invalid segments to prevent enormous stretched triangles.

When `uResolution` contains physical pixels, convert requested CSS-pixel widths using the relevant pass DPR.

| State | Apparent beam width |
|---|---:|
| Routine exchange | `1.2–1.6px` |
| Cohort exchange | `1.6–2.0px` |
| Broadcast | `2.0–2.6px` |
| Selected sender | `2.2–2.8px` |

### 10.7 Pulse shader

Add a cross-section coordinate.

```glsl
varying float vAcross;
varying float vProgress;
varying float vStrength;
varying float vT;
```

Build the packet from a bright head, short directional tail and faint transient carrier.

```glsl
float behind = vProgress - vT;

float head = exp(
  -pow(behind * 24.0, 2.0)
);

float tail =
  (1.0 - smoothstep(0.0, 0.38, behind)) *
  smoothstep(-0.025, 0.015, behind);

float crossSection =
  1.0 - smoothstep(
    0.08,
    0.50,
    abs(vAcross)
  );

float packetFade =
  1.0 - smoothstep(
    0.94,
    1.15,
    vProgress
  );

float radiance =
  (head * 4.8 + tail * 1.35 + 0.08) *
  vStrength *
  packetFade *
  crossSection *
  uCommunicationVisibility;

gl_FragColor = vec4(
  vColor * radiance,
  1.0
);
```

Use additive blending, depth testing and disabled depth writes.

The original ribbon shader uses a reversed `smoothstep()` edge order for its fading tail. Replace it with an explicitly inverted ascending `smoothstep()` to avoid undefined GLSL behavior.

### 10.8 Event timing

| Event | Duration | Strength | Color |
|---|---:|---:|---|
| Sparse direct message | `0.65–0.95s` | `1.0` | Cyan |
| Broadcast wave | `0.40–0.70s` | `1.35` | Ice cyan |
| Coordination | `0.55–0.85s` | `1.15` | Mint |
| Contention | `0.55–0.75s` | `1.0` | Amber |

Stagger broadcast emissions by approximately `15–35ms` where needed to preserve individual packet readability.

Avoid a persistent fully connected neon web.

### 10.9 Communication toggle

Add:

```ts
setCommunicationEnabled(enabled: boolean): void
```

When disabled:

1. Stop new physical communication emissions.
2. Stop corresponding inbox and knowledge transfers.
3. Fade existing arc radiance to zero over approximately `180ms`.
4. Decay or clear communication-only sensor accents.
5. Clear visual packet slots after the fade.
6. Report zero active communication links.

When re-enabled:

- Resume communication from the current simulation time.
- Reset scheduling baselines.
- Avoid replaying expired packets or an accumulated message backlog.
- Preserve the existing agent selection and formation.

---

# 11. Physics and interaction architecture

## `site/src/worlds/s3/simulation/swarmTypes.ts`

Define explicit state contracts.

```ts
export type PointerMode =
  | 'inspect'
  | 'attract'
  | 'repel'
  | 'select';

export type FormationMode =
  | 'free'
  | 'ring'
  | 'sphere'
  | 'grid';

export type SwarmTriggerEvent =
  | 'broadcast'
  | 'coordinate'
  | 'scatter';

export interface SwarmControlState {
  pointerMode: PointerMode;
  formation: FormationMode;
  communicationEnabled: boolean;
}
```

Keep the existing trigger event values compatible with current UI integrations.

---

## `site/src/worlds/s3/simulation/swarmPhysics.ts`

### 11.1 Preserve the simulation foundation

Retain:

- Seeded initialization.
- Existing typed-array data layout.
- Spatial-grid neighbor search.
- Fixed `1/60s` integration.
- Existing speed limits.
- Obstacle avoidance.
- Chapter-driven cohort progression.
- The existing `selectedArr`, `cohortMask`, `knowledge`, `pulseTime` and `intensity` arrays.

Keep visual orientation and micro-hover separate from simulation integration.

### 11.2 Multi-agent selection

Replace the single-selection-only mutation with a generalized implementation.

```ts
setSelectedAgents(ids: readonly number[]): void {
  this.selectedArr.fill(0);

  for (const id of ids) {
    if (
      Number.isInteger(id) &&
      id >= 0 &&
      id < this.count
    ) {
      this.selectedArr[id] = 1;
    }
  }
}
```

Retain a compatibility wrapper.

```ts
setSelectedAgent(id: number | null): void {
  this.setSelectedAgents(id === null ? [] : [id]);
}
```

Keep selected membership independent of cohort membership. Selecting a drone must never change the research narrative's active cohort size.

### 11.3 Cursor gravity and repulsion

The existing pointer interaction maps the cursor onto a fixed `z = 0` plane and uses mouse-down repulsion or a fast-motion wake.

Replace this with a camera-aware interaction plane.

In `SwarmScene.ts`:

```ts
this.camera.getWorldDirection(
  this.cameraForward
);

this.pointerPlane.setFromNormalAndCoplanarPoint(
  this.cameraForward,
  this.interactionFocus
);
```

Choose `interactionFocus` in priority order:

1. Selected swarm centroid.
2. Active cohort centroid.
3. Current interpolated camera look target.

Convert canvas-relative pointer coordinates to NDC and intersect the ray with the plane.

```ts
this.raycaster.setFromCamera(
  this.pointerNdc,
  this.camera
);

this.raycaster.ray.intersectPlane(
  this.pointerPlane,
  this.pointerWorld
);
```

Refresh the intersection while the camera moves, even if the pointer remains stationary.

Pass the resulting field into physics.

```ts
export interface PointerField {
  enabled: boolean;
  mode: 'attract' | 'repel';
  x: number;
  y: number;
  z: number;
  radius: number;
  strength: number;
}
```

Inside the existing acceleration pass:

```ts
const dx = field.x - px;
const dy = field.y - py;
const dz = field.z - pz;

const d2 = dx * dx + dy * dy + dz * dz;
const distance = Math.sqrt(d2);

if (distance < field.radius) {
  const t = 1 - distance / field.radius;

  const falloff = t * t * (3 - 2 * t);

  const direction =
    field.mode === 'attract' ? 1 : -1;

  const magnitude =
    direction *
    field.strength *
    falloff /
    Math.max(distance, 0.6);

  ax += dx * magnitude;
  ay += dy * magnitude;
  az += dz * magnitude;
}
```

Initial field values:

| Parameter | Attraction | Repulsion |
|---|---:|---:|
| Radius | `13` | `11` |
| Maximum acceleration | `5.5` | `8.0` |
| Activation smoothing | `120ms` | `90ms` |
| Release smoothing | `180ms` | `180ms` |

Maintain steering limits and obstacle avoidance priority.

Attraction should gently gather nearby drones. Repulsion should produce a localized wake without ejecting agents across the entire chamber.

### 11.4 Formation steering

Implement four formation modes.

| Mode | Behavior |
|---|---|
| Free | Existing autonomous flock behavior |
| Ring | Agents organize around a circular orbital plane |
| Sphere | Agents distribute across a spherical shell |
| Grid | Agents organize into a centered three-dimensional lattice |

Apply the formation to selected agents when selection is nonempty. Otherwise apply it to the current cohort.

Make the affected population explicit in the control deck.

#### Ring

```ts
const theta = 2 * Math.PI * index / count;

target.set(
  center.x + radius * Math.cos(theta),
  center.y,
  center.z + radius * Math.sin(theta)
);
```

#### Sphere

Use a Fibonacci sphere.

```ts
const goldenAngle =
  Math.PI * (3 - Math.sqrt(5));

const y =
  1 - 2 * ((index + 0.5) / count);

const r = Math.sqrt(1 - y * y);
const theta = index * goldenAngle;

target.set(
  center.x + radius * r * Math.cos(theta),
  center.y + radius * y,
  center.z + radius * r * Math.sin(theta)
);
```

#### Grid

Assign stable agent IDs to centered grid coordinates using a lattice width of approximately `ceil(cuberoot(count))`.

Keep a minimum spacing of `2.5–3.5` world units.

#### Steering

Use damped spring steering.

```ts
formationAcceleration =
  (targetPosition - currentPosition) * stiffness
  - currentVelocity * damping;
```

Initial values:

```ts
const stiffness = 0.90;
const damping = 1.25;
const maxFormationAcceleration = 6.0;
```

- Blend formation influence over `0.6–1.0s`.
- Preserve separation and obstacle avoidance.
- Keep assignment stable between frames.
- Use an anchored or slowly moving formation center.
- Avoid direct position teleportation.
- Reduce the existing minimum-speed limit near settled formation targets so drones can maintain formation without oscillating.
- Make `Scatter` release active formation steering.

### 11.5 Communication semantics

Introduce:

```ts
private communicationEnabled = true;
```

Gate every message-producing code path.

The existing implementation modifies inbox, knowledge, pulse timestamps and tool state in several locations. A visual-only communication toggle would leave misleading telemetry.

When communication is disabled:

- Suppress broadcasts.
- Suppress automatic message generation.
- Suppress coordination-generated message transfers.
- Prevent communication-dependent knowledge increases.
- Prevent new inbox arrivals.
- Preserve existing locally held knowledge.
- Continue local movement and obstacle avoidance.
- Allow formation and scatter to remain functional.

Review the existing chapter-driven `targetKnowledge` interpolation. It must not continue producing apparent shared knowledge solely because the scroll position advances while communication is disabled.

Keep the visual scale narrative available through cohort membership and camera framing.

### 11.6 Neighbor selection for message routing

The current automatic sender-to-receiver logic primarily uses sequential cohort IDs.

For more spatially legible communication:

- Select nearby eligible cohort recipients using distance or the existing spatial hash.
- Preserve deterministic tie-breaking by agent ID.
- Keep direct messages sparse in Discovery.
- Preserve the broadcast-first visual sequence in the third beat.
- Preserve the mint shared-completion sequence in the fourth beat.
- Permit denser exchanges and contention in Scale.
- Keep message routing illustrative and separate from paper-data calculations.

For the maximum 16-member cohort, a small bounded nearest-neighbor search is inexpensive.

---

# 12. Marquee selection and interaction handling

## `site/src/scene/s3/SwarmScene.ts`

### 12.1 Extend the controller contract

```ts
export interface SwarmSceneController {
  readonly agentCount: number;

  resize(): void;
  setVisible(visible: boolean): void;
  setProgress(progress: number): void;

  setPointerMode(mode: PointerMode): void;
  setFormation(mode: FormationMode): void;
  setCommunicationEnabled(enabled: boolean): void;

  selectAgent(id: number | null): void;
  selectAgents(ids: readonly number[]): void;

  getAgentSnapshot(id: number): AgentSnapshot;
  getSelectionSnapshot(): SelectionSnapshot;

  trigger(event: SwarmTriggerEvent): void;

  cancelInteraction(): boolean;
  dispose(): void;
}
```

Extend constructor options.

```ts
export interface SwarmSceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;

  onSelectionChange: (
    ids: readonly number[],
    primaryId: number | null
  ) => void;

  onMarqueeChange: (
    rect: MarqueeRect | null
  ) => void;

  onContextStateChange?: (
    available: boolean
  ) => void;
}
```

### 12.2 Interaction mapping

| Input | Action |
|---|---|
| Click agent | Select individual agent |
| Click empty space | Clear selection |
| Shift+drag | Marquee selection |
| Select mode + drag | Marquee selection without modifier |
| Ctrl/Cmd+click | Toggle individual membership |
| Ctrl/Cmd+marquee | Add agents to existing selection |
| Attract mode | Apply localized gravity |
| Repel mode | Apply localized repulsion |
| Escape during drag | Cancel marquee |
| Escape with selection | Clear selection and close inspector |
| Escape without selection | Return to desktop |
| Touch tap | Inspect agent |
| Normal vertical touch drag | Scroll narrative |
| Explicit touch-select mode | Draw marquee |

### 12.3 Pointer gesture state machine

Replace the current loose `pointerDown` boolean with a tracked gesture.

```ts
type PointerGesture =
  | { type: 'idle' }
  | {
      type: 'pending';
      pointerId: number;
      startX: number;
      startY: number;
    }
  | {
      type: 'marquee';
      pointerId: number;
      startX: number;
      startY: number;
      currentX: number;
      currentY: number;
      additive: boolean;
    }
  | {
      type: 'field';
      pointerId: number;
    };
```

Rules:

- Accept the primary pointer only.
- Ignore secondary mouse buttons.
- Start dragging after `5–7` CSS pixels of movement.
- Capture the active pointer during explicit drag operations.
- Release capture on completion.
- Handle `pointercancel`, `lostpointercapture`, window blur and component disposal.
- Disable pointer-driven camera parallax and force fields while selecting.
- Prevent a completed drag from also triggering a click selection.

The current `pointerup` handler should verify that the matching pointer actually initiated a gesture on the canvas.

### 12.4 Marquee projection

At pointer release, project every rendered agent center through the actual camera.

```ts
this.camera.updateMatrixWorld();

for (let i = 0; i < this.agentCount; i++) {
  const index = i * 3;

  point.set(
    renderedPositions[index],
    renderedPositions[index + 1],
    renderedPositions[index + 2]
  );

  viewPoint
    .copy(point)
    .applyMatrix4(this.camera.matrixWorldInverse);

  if (viewPoint.z >= -this.camera.near) {
    continue;
  }

  projected.copy(point).project(this.camera);

  if (projected.z < -1 || projected.z > 1) {
    continue;
  }

  const x =
    (projected.x * 0.5 + 0.5) * rect.width;

  const y =
    (-projected.y * 0.5 + 0.5) * rect.height;

  if (
    x >= minX &&
    x <= maxX &&
    y >= minY &&
    y <= maxY
  ) {
    selectedIds.push(i);
  }
}
```

The marquee rectangle and projected coordinates must both use CSS pixels relative to the canvas.

Use the rendered drone positions, including micro-hover offsets.

For candidate agents inside the rectangle, perform an optional bounded occlusion check against cover-star collision volumes or actual star meshes. Exclude clearly hidden agents.

At 288 agents, a single linear projection pass on gesture completion is appropriate.

### 12.5 Marquee visualization

## `site/src/worlds/s3/SelectionMarquee.tsx`

Render a DOM overlay inside `.s3-stage-sticky`.

```tsx
<div
  className="s3-selection-marquee"
  aria-hidden="true"
  ref={marqueeRef}
/>
```

Use a ref-driven style update or animation-frame-coalesced callback during dragging.

```css
.s3-world .s3-selection-marquee {
  position: absolute;
  z-index: 4;
  pointer-events: none;

  border: 1px solid rgba(116, 228, 255, 0.95);
  background: rgba(57, 222, 255, 0.075);

  box-shadow:
    inset 0 0 0 1px rgba(3, 12, 20, 0.7);
}
```

Add four small mechanical corner ticks and a compact count label.

Avoid rerendering the entire research world on every pointer movement.

---

# 13. Selection telemetry

## `site/src/worlds/s3/simulation/selectionMetrics.ts`

### 13.1 Snapshot contract

```ts
export interface SelectionSnapshot {
  ids: readonly number[];
  count: number;
  primaryId: number | null;

  centroid: readonly [number, number, number];

  meanVelocity: readonly [
    number,
    number,
    number
  ];

  meanSpeed: number;
  cohesion: number;

  activeLinks: number;
  activeCohortMembers: number;

  communicationEnabled: boolean;
}
```

### 13.2 Mean velocity

For selected population \(S\), with \(n = |S|\):

\[
\bar{\mathbf v}
=
\frac{1}{n}
\sum_{i\in S}\mathbf v_i
\]

Also compute mean scalar speed:

\[
\bar{s}
=
\frac{1}{n}
\sum_{i\in S}\|\mathbf v_i\|
\]

These quantities answer different questions. Agents moving rapidly in opposite directions may have high mean speed and nearly zero mean velocity.

Show both when space permits.

```text
Mean velocity       +1.2  −0.4  +2.6 u/s
Mean speed                      3.8 u/s
```

### 13.3 Cluster cohesion

Calculate the selection centroid.

\[
\mathbf c =
\frac{1}{n}
\sum_{i\in S}\mathbf p_i
\]

Calculate root-mean-square spread.

\[
r_{\mathrm{rms}} =
\sqrt{
\frac{1}{n}
\sum_{i\in S}
\|\mathbf p_i-\mathbf c\|^2
}
\]

Convert to a bounded visual cohesion indicator using a documented reference radius.

\[
C =
\frac{1}{1+(r_{\mathrm{rms}}/12)^2}
\]

Display:

```ts
const cohesionPercent =
  Math.round(cohesion * 100);
```

Expose a tooltip explaining that this is an illustrative spatial compactness metric calculated from the current visualization.

For a single selected agent, display cohesion as `—`. A one-agent cluster provides no meaningful group compactness comparison.

### 13.4 Active communication links

Maintain a simulation-side registry of active directed communication pairs.

```ts
const key = fromId * agentCount + toId;
```

For each successful message event:

```ts
activeLinks.set(
  key,
  simulationTime + message.duration
);
```

Expire entries using simulation time.

Define the inspector metric as the number of unique active directed links with both endpoints in the selected group.

For a single inspected drone, display incident incoming and outgoing links.

Do not derive telemetry from visible ribbon count. Adaptive graphics quality may cull visual ribbons without altering the underlying communication events.

### 13.5 Update frequency

The existing inspector polls every `160ms`.

Retain approximately 6 Hz for scientific telemetry.

Move polling into the inspector or a dedicated telemetry hook so the entire `S3SwarmsWorld` and its research chart tree do not rerender on every snapshot.

Stop polling when:

- The selection is empty.
- The document is hidden.
- The stage is outside the active viewport.
- The scene is disposed.

---

# 14. Scientific editorial HUD

## `site/src/worlds/S3SwarmsWorld.tsx`

### 14.1 React-owned state

Replace single-selection state as the only selection model.

```ts
const [selectedIds, setSelectedIds] =
  useState<readonly number[]>([]);

const [primaryAgentId, setPrimaryAgentId] =
  useState<number | null>(null);

const [pointerMode, setPointerMode] =
  useState<PointerMode>('inspect');

const [formation, setFormation] =
  useState<FormationMode>('free');

const [
  communicationEnabled,
  setCommunicationEnabled,
] = useState(true);
```

Preserve:

- Dynamic scene import.
- React StrictMode-safe cleanup.
- `IntersectionObserver`.
- Document visibility handling.
- World-owned GSAP cleanup.
- Five-beat narrative progression.
- Desktop return behavior.
- Skip-to-results navigation.

### 14.2 Controller synchronization

Maintain current progress and control values in refs so they can be reapplied after asynchronous scene creation or context restoration.

```ts
progressRef.current = self.progress;

sceneRef.current?.setProgress(
  progressRef.current
);
```

After scene initialization:

```ts
instance.setProgress(progressRef.current);
instance.setPointerMode(pointerModeRef.current);
instance.setFormation(formationRef.current);

instance.setCommunicationEnabled(
  communicationRef.current
);

instance.selectAgents(selectionRef.current);
```

Avoid reconstructing the WebGL scene whenever a toggle changes.

### 14.3 Context loss and restoration

The existing implementation stops the scene on `webglcontextlost` but provides no corresponding restoration path.

Add:

```ts
canvas.addEventListener(
  'webglcontextrestored',
  handleContextRestored
);
```

On loss:

- Prevent default context-loss behavior.
- Stop rendering.
- Cancel active pointer gestures.
- Show a restrained recovery or fallback state.
- Preserve React-owned selection and controls.

On restoration:

- Recreate renderer-dependent targets, environment resources and composer passes.
- Reapply current state.
- Resume only when the stage is visible.
- Ensure exactly one RAF loop remains active.

If reconstruction fails, retain the SVG fallback and research experience.

### 14.4 Prevent inspector obstruction

The current inspector is rendered outside the narrative section and styled as a high-z-index overlay.

Hide or dock it when the immersive stage leaves the viewport.

The inspector must never obscure:

- Information Aggregation controls.
- Maze Exploration controls.
- Research charts.
- Training equations.
- Citation footer.

Selection may persist when scrolling away, with the inspector restored on return.

---

## `site/src/worlds/s3/SwarmHero.tsx`

## `site/src/worlds/s3/SwarmControls.tsx`

### 14.5 Hero composition

Keep the original research identity and question.

```text
ILLUSTRATIVE INTERACTIVE SIMULATION

s³

Simple Scaling of Swarms
via Cooperative Multi-Agent RL

How do independent agents
learn to think together?
```

The opening composition should reserve the left editorial column for typography and the center-right volume for the most legible drones.

Avoid permanently stacking the full hero copy over all five scroll chapters.

- Opening beat displays the complete hero.
- Transition out the large title as the first narrative cards enter.
- Retain the compact simulation toolbar and telemetry rail.
- Keep the active chapter legible without overlapping the title block.
- Use `inert` or appropriate visibility and focus handling for hidden hero controls.

### 14.6 Persistent control deck

Replace the current row of independent action buttons with a compact instrumentation layout.

```text
SWARM CONTROL                          SIMULATION

FORMATION       Free    Ring    Sphere    Grid

TRIGGER         Broadcast    Coordinate    Scatter

COMMUNICATION   ● ON

POINTER         Inspect    Attract    Repel    Select

288 AGENTS      N = 4 COHORT      0 SELECTED
```

Keep controls available throughout the immersive stage.

Use native buttons, button groups and accessible toggle semantics.

#### Formation

```tsx
<button
  type="button"
  aria-pressed={formation === 'ring'}
  onClick={() => onFormationChange('ring')}
>
  Ring
</button>
```

#### Communication

```tsx
<button
  type="button"
  role="switch"
  aria-checked={communicationEnabled}
  onClick={() =>
    onCommunicationChange(!communicationEnabled)
  }
>
  Communication
  <span>
    {communicationEnabled ? 'On' : 'Off'}
  </span>
</button>
```

#### Trigger controls

- Broadcast produces an immediate coordinated optical wave.
- Coordinate enhances synchronization and emits the existing cohort exchanges when communication is enabled.
- Scatter produces the existing mechanical dispersion impulse and releases formation steering.
- Disable Broadcast while communication is off.
- If Coordinate remains available while communication is off, label its remaining movement-only behavior unambiguously.

### 14.7 Tactile feedback

Every control should support:

- Visible resting boundary.
- Hover highlight.
- `:active` depression.
- Clear persistent selected state.
- Distinct disabled state.
- High-contrast `:focus-visible` outline.
- An immediate event acknowledgment.

Example acknowledgments:

```text
Broadcast initiated
Ring formation · 12 agents
Communication disabled
8 agents selected
```

Use a compact, polite `aria-live` status region for user-triggered changes. Avoid announcing continuously changing telemetry.

### 14.8 Pointer-mode feedback

| Mode | Cursor | HUD affordance |
|---|---|---|
| Inspect | Crosshair | Click to inspect |
| Attract | Custom inward ring | Gravity field |
| Repel | Custom outward ring | Repulsion field |
| Select | Crosshair | Drag to select |

Render a small pointer-field reticle projected from the interaction plane. Keep it outside the bloom mask.

Use a thin ring with fading radial ticks. Avoid a large opaque force-field sphere.

---

## `site/src/worlds/s3/AgentInspector.tsx`

### 14.9 Individual-agent inspector

Preserve all existing single-agent data.

```text
AGENT / 004                         ×
ACTIVE COHORT

Illustrative live simulation

Private value                     62
Knowledge                       3 / 4
Inbox                              2
Last tool          message(to, text)
Speed                       3.82 u/s
Local neighbors                    7
Active links                       2

Previous                    Next
```

The existing inspector labels scalar speed as velocity. Rename that field to `Speed` or supply actual vector components.

Keep previous and next agent navigation accessible.

### 14.10 Multi-agent inspector

Switch layout when `selectedIds.length > 1`.

```text
SELECTION / 012                      ×
LIVE SWARM TELEMETRY

Illustrative live simulation

Selected agents                     12
Active cohort members                4

Mean velocity
X                            +1.24 u/s
Y                            −0.38 u/s
Z                            +2.61 u/s

Mean speed                    3.82 u/s

Cluster cohesion                  78%
████████████████░░░░

Active internal links                9
Communication                       ON

[Inspect primary]    [Clear selection]
```

Requirements:

- Preserve selected IDs when inspecting a primary member.
- Keep cohort membership visible.
- Use tabular numerals for stable live values.
- Distinguish zero values from unavailable values.
- Avoid fake historical charts or fabricated time series.
- Make the cohesion formula discoverable through a tooltip or accessible description.

### 14.11 Fallback behavior

Retain the current keyboard-accessible fallback SVG.

Improve the fallback presentation:

- Label the projection as illustrative.
- Keep individual fallback-node inspection.
- Clearly indicate unavailable live physics or group telemetry.
- Disable unsupported 3D field and marquee controls.
- Avoid presenting procedurally fabricated fallback metrics as live measurements.
- Display consistent one-based agent identifiers in the fallback and inspector.

---

# 15. CSS and responsive editorial design

## `site/src/styles/s3.css`

### 15.1 Extend existing scoped tokens

Keep all new styling scoped under `.s3-world`.

```css
.s3-world {
  --s3-void: #02060b;
  --s3-panel: #07111b;

  --s3-text: #edf5fa;
  --s3-secondary: #a5bac8;

  --s3-cyan: #39deff;
  --s3-mint: #75e7bc;
  --s3-amber: #ffad68;

  --s3-hairline: rgba(155, 195, 218, 0.22);
  --s3-active-line: rgba(57, 222, 255, 0.75);

  --s3-panel-fill: rgba(5, 14, 23, 0.93);
  --s3-control-height: 38px;
}
```

### 15.2 Typography

| Element | Size | Treatment |
|---|---|---|
| Hero mark | `clamp(96px, 12vw, 188px)` | Strong, restrained tracking |
| Hero title | `clamp(24px, 3vw, 42px)` | Editorial sans-serif |
| Hero research question | `18–23px` | Comfortable line height |
| Instrument label | `10–11px` | Uppercase, spaced monospace |
| Live metric | `13–15px` | Tabular monospace |
| Control | `12–14px` | Medium weight |
| Body research copy | Existing readable scale | Preserve |

Use existing site typography and fonts. Avoid introducing an external font dependency.

### 15.3 Hero scrim

Replace any uniform dark overlay with a directional readability gradient.

```css
.s3-world .s3-hero__scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;

  background:
    linear-gradient(
      90deg,
      rgba(2, 6, 11, 0.94) 0%,
      rgba(2, 6, 11, 0.76) 23%,
      rgba(2, 6, 11, 0.30) 46%,
      transparent 72%
    ),
    linear-gradient(
      0deg,
      rgba(2, 6, 11, 0.50),
      transparent 24%
    );
}
```

Reduce the scrim when the large hero typography disappears. Preserve enough contrast behind narrative cards.

### 15.4 Instrument panels

```css
.s3-world .s3-control-deck,
.s3-world .s3-inspector {
  background: var(--s3-panel-fill);

  border: 1px solid var(--s3-hairline);
  border-radius: 5px;

  box-shadow:
    0 12px 36px rgba(0, 0, 0, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.035);

  font-variant-numeric: tabular-nums;
}
```

Avoid heavy backdrop blur, oversized rounded cards, glowing text and ornamental gradients.

Small machining-inspired details are appropriate:

- Hairline separators.
- Short registration marks.
- Compact coordinate labels.
- Solid status squares.
- Restrained selected-state highlights.

### 15.5 Control feedback

```css
.s3-world .s3-control {
  min-height: var(--s3-control-height);
  padding: 0 12px;

  border: 1px solid var(--s3-hairline);
  border-radius: 3px;

  color: var(--s3-text);
  background: rgba(111, 161, 190, 0.06);

  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    color 140ms ease,
    transform 90ms ease;
}

.s3-world .s3-control:hover:not(:disabled) {
  border-color: rgba(116, 228, 255, 0.60);
  background: rgba(57, 222, 255, 0.10);
}

.s3-world .s3-control:active:not(:disabled) {
  transform: translateY(1px);
  background: rgba(57, 222, 255, 0.18);
}

.s3-world .s3-control[aria-pressed="true"],
.s3-world .s3-control[aria-checked="true"] {
  border-color: var(--s3-active-line);
  color: #d3f8ff;
  background: rgba(57, 222, 255, 0.15);
}

.s3-world .s3-control:focus-visible {
  outline: 2px solid #a6f0ff;
  outline-offset: 3px;
}

.s3-world .s3-control:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
```

### 15.6 Pointer-event routing

The current `.s3-hero__content` and `.s3-hero__footer` use `pointer-events: auto`, which can prevent interaction with large regions of the canvas.

Restrict pointer interception to interactive elements.

```css
.s3-world .s3-hero,
.s3-world .s3-hero__content,
.s3-world .s3-hero__footer,
.s3-world .s3-hero__scrim {
  pointer-events: none;
}

.s3-world .s3-hero button,
.s3-world .s3-hero a,
.s3-world .s3-control-deck,
.s3-world .s3-inspector,
.s3-world .s3-hero__fallback-node {
  pointer-events: auto;
}
```

Preserve intentional interaction with narrative cards and step navigation.

### 15.7 Desktop layout

At approximately 1440 × 900:

```text
┌───────────────────────────────────────────────────────────┐
│ ← Desktop     Aggregation   Exploration   Results   Method│
├───────────────────────────────────────────────────────────┤
│                                                           │
│  Research identity                 Structural chamber     │
│                                                           │
│  s³                                 Active drone cohort   │
│                                                           │
│  Simple Scaling                     Moving packets        │
│  of Swarms                                                │
│                                     Agent inspector       │
│  Research question                   when selected        │
│                                                           │
│  Compact control deck                                     │
│                                                           │
│  ↓ Explore the research           Live swarm telemetry    │
└───────────────────────────────────────────────────────────┘
```

Keep the central and center-right flight volume available for interaction.

### 15.8 Mobile layout

Below the existing mobile breakpoint:

- Retain the current 120-agent baseline unless measured hardware permits more.
- Keep the research title above the primary flight volume.
- Collapse formation and pointer settings into a compact accessible control tray.
- Keep communication and broadcast immediately reachable.
- Maintain at least `44px` touch targets.
- Use the existing inspector bottom-sheet structure.
- Limit sheet height to approximately `45svh`.
- Add scrolling inside the inspector when necessary.
- Respect `env(safe-area-inset-bottom)`.
- Keep ordinary canvas touch behavior at `touch-action: pan-y`.

Only explicit marquee-selection mode should change canvas touch behavior.

```css
.s3-world .s3-stage-canvas {
  touch-action: pan-y;
}

.s3-world .s3-stage-canvas[data-mode="select"] {
  touch-action: none;
}
```

Restore normal scrolling when selection mode is exited. Provide a visible Done or Exit Selection control.

---

# 16. Preserve all five narrative beats

## `site/src/scene/s3/SwarmScene.ts`

## `site/src/worlds/S3SwarmsWorld.tsx`

Preserve the existing `CAMERA_BEATS`, `NARRATIVE_BEATS` and scroll-driven architecture.

The current camera path provides a suitable initial composition.

| Beat | Existing camera position | Existing look target |
|---|---|---|
| 01 | `(0, 4, 58)` | `(4, 0, -12)` |
| 02 | `(10, 3, 39)` | `(8, 0, -6)` |
| 03 | `(-9, 7, 30)` | `(8, 1, -4)` |
| 04 | `(0, 24, 26)` | `(8, 0, -2)` |
| 05 | `(0, 8, 62)` | `(4, 0, -8)` |

Reframe only after inspecting the newly solid architecture at every scroll position.

### 16.1 Beat 01 — Alone

**Progress:** `0.00–0.20`  
**Active cohort:** `N = 4`

- Establish the industrial chamber and its terminal dome.
- Make all four cohort agents discoverable in the foreground or midground.
- Keep autonomous communications inactive.
- Show subtle individual cyan optics.
- Preserve the introductory research question.
- Favor restrained lateral camera parallax.

### 16.2 Beat 02 — Discovery

**Progress:** `0.20–0.40`  
**Active cohort:** `N = 4`

- Move closer to the active cohort.
- Introduce sparse, directional cyan messages.
- Synchronize sending optical flashes with packet departure.
- Synchronize receiving accents with packet arrival.
- Keep individual exchanges visually traceable.

### 16.3 Beat 03 — A language emerges

**Progress:** `0.40–0.60`  
**Active cohort:** `N = 4`

- Use the closer oblique camera angle.
- Emphasize broadcast-first waves.
- Stagger packets enough to reveal sender and recipient relationships.
- Preserve existing research callouts exactly.
- Maintain a clear distinction between the animated illustration and the cited finding.

### 16.4 Beat 04 — Shared success

**Progress:** `0.60–0.80`  
**Active cohort:** `N = 4`

- Use the elevated camera to reveal spatial organization.
- Introduce the existing mint completion state.
- Emphasize synchronized exchanges.
- Allow the physical materials and structural parallax to remain visible during the success treatment.
- Avoid celebratory full-screen effects.

### 16.5 Beat 05 — Scale

**Progress:** `0.80–1.00`  
**Active cohort:** `N = 4 → 6 → 8 → 12 → 16`

- Preserve the existing cohort progression in `SwarmPhysics.setProgress()`.
- Pull back to reveal the greater chamber volume.
- Introduce denser traffic and restrained amber contention accents.
- Maintain individual drone silhouettes.
- Preserve the existing divergence table and its exact values.
- Keep the full ambient population distinct from the highlighted experimental cohort.

### 16.6 Narrative integration rules

- Preserve `500svh` as the current narrative-height baseline.
- Keep `ScrollTrigger` responsible for normalized progression.
- Keep the existing fixed-step physics separate from scroll interpolation.
- Derive visible cohort telemetry from the actual active physics cohort.
- Check that camera keyframes and chapter boundaries produce intentional compositions across all five beats.
- Avoid hard-resetting selection, formation or communication preference as the user scrolls.
- Display communication overrides explicitly so an off-state remains understandable during communication-focused chapters.
- Replace any hardcoded desktop population in introductory copy with the actual rendered count where appropriate.

---

# 17. Research integrity and sandbox preservation

## 17.1 Information Aggregation sandbox

### `site/src/worlds/s3/AggregationSandbox.tsx`

Preserve the existing interactive Sorted-List Information Aggregation experience.

Verify:

- Private agent values remain visible.
- Message and read behavior remains functional.
- Sorted-list reconstruction remains functional.
- Existing reset and progression controls remain intact.
- The sandbox's local state remains independent of cinematic swarm controls.
- Illustrative output remains clearly labeled.

Do not connect chamber formation metrics or visual communication intensity to reported paper accuracy.

## 17.2 Maze Exploration sandbox

### `site/src/worlds/s3/ExplorationSandbox.tsx`

Preserve the existing Maze Exploration communication-toggle experience.

Verify:

- Enabling communication changes the sandbox's own behavior as before.
- Disabling communication changes the sandbox's own behavior as before.
- Map exploration and agent movement remain interactive.
- Reset and replay remain functional.
- The chamber's communication switch cannot silently change maze behavior.

Use distinct accessible labels for the two communication controls.

```text
Battle Room communication
Maze Exploration communication
```

## 17.3 Actual research evidence

### `site/src/worlds/s3/ResearchResults.tsx`

### `site/src/worlds/s3/data/paperResults.ts`

Preserve all five existing native SVG figures.

Protect:

- Original datasets.
- Numerical values.
- Error bars and uncertainties.
- Axis labels.
- Legends.
- Figure captions.
- Experimental conditions.
- Paper and project links.
- Source attribution.
- Existing research-method descriptions.

Retain references to [arXiv:2611.08615](https://arxiv.org/abs/2611.08615) and [scalingswarms.com](https://scalingswarms.com/) as currently represented in the repository.

Do not infer additional experimental findings from the visual simulation.

### 17.4 Evidence boundary

Use visibly distinct section labels.

| Section | Label |
|---|---|
| Cinematic chamber | `ILLUSTRATIVE INTERACTIVE SIMULATION` |
| Aggregation sandbox | `ILLUSTRATIVE SANDBOX` |
| Exploration sandbox | `ILLUSTRATIVE SANDBOX` |
| Research figures | `REPORTED PAPER RESULTS` |
| Training method | `RESEARCH METHOD` |

Keep simulated cohesion, velocity, agent counts and active communication links outside the official research-result visualizations.

---

# 18. Performance engineering

## 18.1 Target budgets

These are acceptance targets to measure on representative hardware.

| Metric | Desktop target | Mobile target |
|---|---:|---:|
| Agent count | 288 minimum | 120 baseline |
| Frame rate | 60 FPS | 30–60 FPS |
| Frame budget | `16.67ms` | `16.67–33.33ms` |
| Physics CPU time | `< 3ms` | `< 5ms` |
| Instance synchronization | `< 1.5ms` | `< 2ms` |
| Beauty scene draw calls | `< 45` | `< 35` |
| Total draw calls including post | `< 100` | `< 80` |
| Beauty scene triangles | `< 250k` | `< 140k` |
| Active point lights | 2 | 1 |
| Dynamic shadow maps | 0 | 0 |

Measure complete frames including the selective bloom mask, fullscreen blur passes, final composite and DOM work.

### 18.2 Frame lifecycle

```text
requestAnimationFrame
    │
    ├── Visibility and lifecycle guards
    ├── Frame-time sampling
    ├── Scroll-progress smoothing
    ├── Interaction-plane update
    ├── Fixed-step simulation
    │     ├── Spatial hash
    │     ├── Steering and obstacle avoidance
    │     ├── Pointer field
    │     ├── Formation steering
    │     └── Communication emission
    │
    ├── Camera interpolation
    ├── Agent instance synchronization
    ├── Active packet endpoint synchronization
    ├── Atmospheric uniforms
    ├── Bloom-mask render
    ├── Beauty render and atmospheric composite
    └── Final output
```

Keep the existing maximum of three physics catch-up steps.

Avoid passing the same stale simulation timestamp to multiple emission updates. Where possible, have emitted events carry their actual simulation timestamp.

### 18.3 Eliminate allocation pressure

Avoid the following inside frame-critical loops:

```ts
new THREE.Vector3()
new THREE.Matrix4()
new THREE.Quaternion()
new THREE.Color()
Array.from(...)
array.map(...)
array.filter(...)
```

Preallocate:

- Temporary vector and quaternion objects.
- Orientation buffers.
- Rendered position buffers.
- Previous velocity arrays.
- Communication slot arrays.
- Formation target buffers.
- Selection projection scratch objects.
- Material substitution registries.

The existing spatial hash allocates buckets as cells are populated. Profile it during sustained 288-agent operation and recycle buckets if garbage collection becomes visible.

### 18.4 Adaptive quality

The current quality system reacts only after repeated frames exceeding `36ms`. That threshold allows substantial performance degradation before intervention.

Use a rolling frame-time average with hysteresis.

| Tier | Conditions | Adjustments |
|---|---|---|
| 0 — Full | Stable performance | Full requested effects |
| 1 — Reduced effects | Sustained frame time above `20ms` | 60% dust, fewer shafts, reduced packet capacity |
| 2 — Reduced resolution | Sustained frame time above `25ms` | DPR cap `1.25`, quarter-scale bloom, no MSAA |
| 3 — Minimum | Sustained frame time above `33ms` | DPR `1.0`, simplified shafts, reduced tail animation, optional bloom disable |

Use at least several seconds of stable headroom before increasing quality.

Preserve gameplay and telemetry across all tiers.

- Do not silently change the active cohort.
- Do not silently discard simulation communications.
- Do not remove selection.
- Do not change chart values.
- Avoid reducing the desktop agent population as the first optimization.

### 18.5 Resource memory

The six committed 1024² textures are compressed on disk. Their GPU footprint is substantially larger after decoding and mipmap generation.

A typical RGBA8 1024² texture with mipmaps consumes approximately 5.3 MiB. Six textures therefore represent roughly 32 MiB before HDR environment and render-target allocations.

Budget separately for:

- PMREM environment target.
- Full-resolution HDR beauty buffers.
- Depth textures.
- Bloom composer buffers.
- Bloom mip-chain targets.
- Optional multisample resolve targets.
- Geometry and instance attributes.

Avoid unnecessary full-resolution duplicate HDR targets, particularly on high-DPR mobile devices.

### 18.6 Profiling

Use:

```ts
renderer.info.autoReset = false;
```

Capture the full frame's renderer statistics and reset explicitly after all passes.

Track:

```ts
renderer.info.render.calls
renderer.info.render.triangles
renderer.info.memory.geometries
renderer.info.memory.textures
renderer.info.programs?.length
```

Use Chrome Performance recordings and GPU timings where available. A momentary FPS counter is insufficient for acceptance.

---

# 19. Accessibility and reduced motion

## `site/src/scene/s3/SwarmScene.ts`

## `site/src/worlds/S3SwarmsWorld.tsx`

## `site/src/styles/s3.css`

### 19.1 Reduced motion

Preserve the existing `reducedMotion` pathway.

When enabled:

- Do not run a continuous RAF loop.
- Disable autonomous camera parallax.
- Disable idle drone hover.
- Freeze decorative tail and dust animation.
- Disable continuously changing light-shaft noise.
- Render static communication paths or an explicit event state on demand.
- Render updated selection and formation states immediately.
- Render a fresh frame when asynchronous textures become available.
- Update chapter composition directly on scroll.
- Avoid cinematic transitions and smooth scrolling.

The existing one-step trigger pathway may render only the beginning of a communication packet. Provide a meaningful static packet representation or finite, user-initiated event update for reduced motion.

### 19.2 Keyboard interaction

Ensure keyboard users can:

- Inspect agents.
- Navigate previous and next agents.
- Change formations.
- Trigger supported events.
- Toggle communication.
- Select pointer modes.
- Clear selection.
- Navigate all five narrative beats.
- Skip to research results.
- Return to desktop.

Provide an accessible selection alternative to pointer-only marquee input, such as selecting the active cohort or adding the currently inspected agent to a selection.

### 19.3 Contrast

Target:

- At least `4.5:1` contrast for normal text.
- At least `3:1` for large text and meaningful control boundaries.
- Clear focus indicators independent of hover.
- State distinctions beyond color alone.

Use explicit text, icon shape and bracket treatments for selected, communicating and inactive states.

---

# 20. Resource ownership and disposal

## `site/src/scene/s3/SwarmScene.ts`

### 20.1 Ownership model

| Owner | Resources |
|---|---|
| `SwarmAssets` | Six PBR textures and any owned texture variants |
| `SwarmScene` | Renderer, camera, scene, environment target, listeners and animation loop |
| `SwarmPostProcessing` | Composers, render targets, passes, depth textures and fullscreen materials |
| `BattleRoom` | Structural geometry, chamber materials, obstacle instances and atmospheric buffers |
| `AgentInstances` | Drone geometry, instance meshes, indicators, proxies and optical shaders |
| `MessageTrails` | Ribbon geometry, material and instance attributes |
| `S3SwarmsWorld` | GSAP triggers, observers, React callbacks and visibility listeners |

Shared textures should be disposed exactly once by their owning asset bundle.

### 20.2 Disposal order

```ts
dispose(): void {
  if (this.disposed) return;

  this.disposed = true;
  this.visible = false;

  if (this.rafId !== 0) {
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  this.cancelInteraction();

  this.removeEventListeners();

  this.post?.dispose();

  this.trails.dispose();
  this.agents.dispose();
  this.battleRoom.dispose();

  this.scene.environment = null;

  this.environmentTarget?.dispose();
  this.assets?.dispose();

  this.scene.clear();

  this.renderer.renderLists.dispose();
  this.renderer.dispose();
}
```

Additionally:

- Dispose individual `InstancedMesh` resources.
- Dispose all composer passes that allocate their own materials or framebuffers.
- Dispose custom fullscreen quads.
- Dispose shared black occluder materials.
- Dispose PMREM generators after environment compilation.
- Dispose raw HDR textures after conversion.
- Detach `ResizeObserver` instances.
- Remove context restoration listeners.
- Invalidate pending asynchronous loads.
- Cancel any pending marquee UI animation-frame callbacks.
- Clear inspector polling timers.

Calling `material.dispose()` does not automatically dispose its underlying texture maps.

### 20.3 StrictMode resilience

Repeated React development lifecycle execution must not create:

- Duplicate animation loops.
- Duplicate pointer listeners.
- Stale scene callbacks.
- Orphaned composers.
- Multiple simultaneous HDR loading pipelines retaining GPU targets.
- Disposed textures subsequently assigned by late asynchronous callbacks.

Use a scene generation token or disposed guard for every asynchronous completion.

---

# 21. Recommended implementation sequence

## Phase 1 — Material and renderer foundation

Files:

```text
renderConfig.ts
SwarmAssets.ts
SwarmScene.ts
```

Deliver:

- Central render configuration.
- Base-path-safe texture loading.
- PBR material infrastructure.
- HDR environment and PMREM.
- Calibrated lighting.
- Updated disposal.

**Checkpoint:** Existing geometry shows believable directional metallic reflections with all assets loading successfully.

## Phase 2 — Industrial chamber

Files:

```text
ChamberGeometry.ts
BattleRoom.ts
```

Deliver:

- Solid hull paneling.
- Octagonal structural ribs.
- Cross-braced longitudinal trusses.
- Bulkhead collars.
- Recessed lighting fixtures.
- Chamfered metallic cover stars.

**Checkpoint:** A still frame without agents or bloom reads as a complete industrial zero-gravity arena.

## Phase 3 — Drone redesign

Files:

```text
DroneGeometry.ts
AgentInstances.ts
shaders.ts
```

Deliver:

- Sculpted carapace.
- Swept fins.
- Mechanical segmented tails.
- Optical socket and HDR sensor.
- Quaternion orientation and banking.
- Cohort and selection distinction.

**Checkpoint:** Individual agents retain an unmistakable mechanical silhouette in close-up and remain distinguishable at normal narrative camera distances.

## Phase 4 — Selective bloom and atmosphere

Files:

```text
SwarmPostProcessing.ts
SwarmScene.ts
BattleRoom.ts
shaders.ts
```

Deliver:

- HDR beauty pipeline.
- Occlusion-correct emission mask.
- Calibrated bloom.
- Depth-faded shafts.
- Fine ion dust.
- DPR and adaptive resolution.

**Checkpoint:** Disabling bloom changes the surrounding glow of eligible emitters while leaving structural steel and editorial text substantially unchanged.

## Phase 5 — Communication system

Files:

```text
MessageTrails.ts
shaders.ts
swarmPhysics.ts
```

Deliver:

- Live endpoint tracking.
- Screen-space beam widths.
- Bright directional pulses.
- Trigger-specific intensity.
- Communication gating.
- Simulation-side link tracking.

**Checkpoint:** A user can visually follow a packet from sender to receiver and disable communication without residual simulated exchanges.

## Phase 6 — Interaction and telemetry

Files:

```text
swarmTypes.ts
selectionMetrics.ts
swarmPhysics.ts
SwarmScene.ts
SelectionMarquee.tsx
AgentInspector.tsx
```

Deliver:

- Gravity and repulsion.
- Marquee selection.
- Multi-agent selection.
- Formation steering.
- Accurate group telemetry.
- Keyboard and pointer cancellation.

**Checkpoint:** A user can select a subgroup, organize it into a formation, exchange messages and observe updated telemetry.

## Phase 7 — Editorial integration

Files:

```text
S3SwarmsWorld.tsx
SwarmHero.tsx
SwarmControls.tsx
AgentInspector.tsx
s3.css
```

Deliver:

- Refined scientific typography.
- Compact tactile control deck.
- Responsive inspector.
- Narrative-safe overlays.
- Research and sandbox separation.
- Accessible fallback and reduced-motion states.

**Checkpoint:** All five narrative chapters and both interactive sandboxes remain usable without visual or input obstruction.

## Phase 8 — Production verification

Deliver:

- TypeScript and production build verification.
- Performance measurements.
- Cross-device visual review.
- Deployment-path verification.
- Research-data regression checks.
- Lifecycle and memory tests.

---

# 22. Verification checklist

## 22.1 Repository and production build

```bash
git branch --show-current
git status --short

cd site

npm ci
npx tsc --noEmit
npm run build
npm run preview
```

- [ ] Work is committed on `worlds/s3-swarms`.
- [ ] Existing unrelated changes remain untouched.
- [ ] TypeScript completes without errors.
- [ ] Production build succeeds.
- [ ] No unresolved Three.js addon imports.
- [ ] No GLSL compilation errors or WebGL warnings.
- [ ] No browser console errors during entry, scrolling, interaction or exit.
- [ ] No new dependency is introduced for functionality already available through Three.js addons.

## 22.2 Assets and deployment

- [ ] All six WebP files return successful responses.
- [ ] `blue_photo_studio_1k.hdr` loads successfully.
- [ ] Every asset URL respects `import.meta.env.BASE_URL`.
- [ ] Development preview works.
- [ ] Production preview works under the configured deployment base.
- [ ] GitHub Pages deployment resolves the same assets.
- [ ] Diffuse maps use sRGB.
- [ ] Normal and roughness maps use linear data sampling.
- [ ] UV scale remains consistent across long beams and wall panels.
- [ ] HDRI produces reflections without displaying the studio background.
- [ ] Missing HDR or individual texture requests fail gracefully.

## 22.3 Industrial chamber visual quality

- [ ] Chamber reads as an enclosed physical space.
- [ ] Octagonal structural members have visible thickness.
- [ ] Cross-braced trusses have coherent mechanical connections.
- [ ] Steel scratches and plate details respond to lighting.
- [ ] Beveled edges catch directional highlights.
- [ ] Far bulkhead has visible depth and mechanical layering.
- [ ] Tactical lights appear embedded in physical fixtures.
- [ ] Cover stars have armored layers and clean chamfers.
- [ ] No visible obstacle exceeds its intended collision envelope.
- [ ] No prominent UV stretching or repeated texture discontinuities.
- [ ] No obvious z-fighting.
- [ ] Camera remains clear of newly solid architecture at all scroll positions.

## 22.4 Drone quality

- [ ] At least 288 agents render on the desktop baseline.
- [ ] Every visible agent has a sculpted mechanical body.
- [ ] No visible sphere or octahedron serves as the complete drone chassis.
- [ ] Satin blue-steel normal and roughness detail remains visible.
- [ ] The physical clearcoat catches controlled highlights.
- [ ] Swept fins provide directional silhouette.
- [ ] Articulated tails follow turns naturally.
- [ ] Optical sensors are recessed and physically visible through their openings.
- [ ] Sensor intensity exceeds linear `1.0` where appropriate.
- [ ] Quaternion changes are smooth.
- [ ] No vertical-flight orientation flips.
- [ ] Idle hover is subtle.
- [ ] Selection brackets remain legible.
- [ ] Cohort membership remains distinguishable at `N = 4, 6, 8, 12, 16`.

## 22.5 Bloom and atmospheric effects

- [ ] Optical cores produce restrained localized bloom.
- [ ] Communication heads bloom more strongly than their tails.
- [ ] Tactical rim strips bloom cleanly.
- [ ] Bright steel reflections produce no independent bloom.
- [ ] Dust does not bloom.
- [ ] Light shafts do not bloom.
- [ ] Selection indicators remain sharp.
- [ ] Hidden emitters cannot glow through solid obstacles.
- [ ] HDR compositing occurs before tone mapping.
- [ ] No duplicated optical-core contribution in the composite.
- [ ] No accidental double gamma conversion.
- [ ] Light shafts fade into occluding surfaces.
- [ ] No obvious cylindrical edges or hard cone caps.
- [ ] Dust remains fine and depth-cued.
- [ ] HUD typography remains unaffected by post-processing.

## 22.6 Communication

- [ ] Automatic communication follows the original narrative phases.
- [ ] Packet direction is visually unambiguous.
- [ ] Moving agent endpoints remain connected.
- [ ] Broadcast generates a distinguishable coordinated wave.
- [ ] Coordinate produces the intended synchronization state.
- [ ] Communication-off immediately suppresses new messages.
- [ ] Existing packet visuals fade within approximately `180ms`.
- [ ] Communication-off prevents new inbox arrivals and shared-knowledge gains.
- [ ] Re-enabling communication produces no stale packet burst.
- [ ] Adaptive quality does not hide all newly emitted packets.
- [ ] Telemetry counts simulation links independently of visual ribbon capacity.

## 22.7 Interaction

- [ ] Click selects the correct visible agent.
- [ ] Clicking empty space clears selection.
- [ ] Pointer attraction gathers nearby agents.
- [ ] Pointer repulsion creates a localized wake.
- [ ] Camera movement keeps the field correctly aligned.
- [ ] Shift+drag draws a marquee.
- [ ] Explicit selection mode works without Shift.
- [ ] Marquee works in every drag direction.
- [ ] Ctrl/Cmd additive selection works.
- [ ] Selection functions at DPR `1`, `1.25`, `1.5` and `2`.
- [ ] Selection functions after resize and browser zoom.
- [ ] A completed drag never causes an unintended click.
- [ ] Pointer cancellation never leaves a stuck selection box or force field.
- [ ] Ring, sphere and grid formations converge smoothly.
- [ ] Formation steering respects obstacle avoidance.
- [ ] Scatter releases formation steering.
- [ ] Escape follows the documented cancellation and exit hierarchy.

## 22.8 Scientific telemetry

- [ ] Selected count matches the active selection mask.
- [ ] Mean velocity matches the vector average.
- [ ] Mean speed matches the average scalar speed.
- [ ] Cohesion increases as a group becomes more compact.
- [ ] Cohesion remains between 0% and 100%.
- [ ] Single-agent cohesion displays an unavailable state.
- [ ] Active internal links count unique live directed pairs.
- [ ] Communication-off reports zero active links.
- [ ] Inspector updates at approximately 6 Hz.
- [ ] Inspector polling does not rerender the complete research page.
- [ ] All simulated metrics are clearly identified as illustrative.

## 22.9 Narrative and research regression

- [ ] Beat 01 remains Alone.
- [ ] Beat 02 remains Discovery.
- [ ] Beat 03 remains A language emerges.
- [ ] Beat 04 remains Shared success.
- [ ] Beat 05 remains Scale.
- [ ] Five-beat navigation works in both directions.
- [ ] Scroll progression remains synchronized with camera composition.
- [ ] Sorted-List Information Aggregation remains interactive.
- [ ] Maze Exploration remains interactive.
- [ ] Maze communication state remains independent.
- [ ] All five research figures render.
- [ ] All original chart values and uncertainties remain unchanged.
- [ ] Figure labels and captions remain unchanged.
- [ ] Training method and equations remain accessible.
- [ ] Original paper and project links remain intact.
- [ ] No simulated statistic is presented as a reported paper result.
- [ ] No prohibited references appear anywhere in the shipped experience.

Verify the protected data diff explicitly.

```bash
git diff -- \
  src/worlds/s3/data/paperResults.ts \
  src/worlds/s3/ResearchResults.tsx
```

## 22.10 Responsive and accessibility verification

Test at minimum:

| Viewport | Purpose |
|---|---|
| `1920 × 1080` | Desktop cinematic composition |
| `1440 × 900` | Standard desktop |
| `1280 × 720` | Short desktop viewport |
| `1024 × 768` | Tablet landscape |
| `768 × 1024` | Tablet portrait |
| `390 × 844` | Mobile portrait |
| `360 × 800` | Narrow mobile |
| `844 × 390` | Mobile landscape |

- [ ] No hero or narrative text overlap.
- [ ] Controls remain readable at every size.
- [ ] Mobile vertical scrolling remains functional.
- [ ] Selection mode can be exited on touch devices.
- [ ] Inspector respects mobile safe areas.
- [ ] Keyboard focus remains visible.
- [ ] All controls have accessible names.
- [ ] Reduced motion produces a usable static experience.
- [ ] WebGL2 fallback remains usable.
- [ ] The entire research experience remains available without WebGL.
- [ ] Sticky controls and inspector never obscure research evidence.

## 22.11 Performance and lifecycle

- [ ] Record at least 30 seconds of stable desktop operation.
- [ ] Record a separate high-traffic Scale sequence.
- [ ] Record repeated broadcast and scatter interactions.
- [ ] Measure CPU, GPU and total frame time.
- [ ] Verify the 60 FPS desktop target on documented representative hardware.
- [ ] Verify mobile adaptive performance.
- [ ] Confirm geometry and draw-call counts remain bounded.
- [ ] Confirm the number of material programs stabilizes after initialization.
- [ ] Confirm background tabs suspend rendering.
- [ ] Confirm scrolling beyond the chamber suspends rendering.
- [ ] Enter and exit the world at least ten times.
- [ ] Confirm GPU resource counts stabilize across repeated entry and exit.
- [ ] Confirm no duplicate animation loops under React StrictMode.
- [ ] Confirm context loss and restoration recover correctly.
- [ ] Confirm no asynchronous asset callback mutates a disposed scene.

---

# 23. Required review artifacts

Before requesting visual approval, capture production-build screenshots with the actual committed PBR assets loaded.

| Artifact | Required view |
|---|---|
| `01-battle-room-hero.png` | Opening editorial composition and industrial chamber |
| `02-drone-closeup.png` | Carapace, mechanical fins, articulated tails and optical recess |
| `03-cover-star-detail.png` | Textured chamfered obstacle and tactical lighting |
| `04-discovery.png` | Sparse directional communications |
| `05-broadcast.png` | Broadcast-first communication wave |
| `06-shared-success.png` | Mint synchronization state |
| `07-scale-n16.png` | Dense cohort with readable individual packets |
| `08-marquee-selection.png` | Active drag rectangle across multiple agents |
| `09-group-telemetry.png` | Multi-agent inspector and formation controls |
| `10-communication-off.png` | Silent swarm with communication disabled |
| `11-mobile-hero.png` | Responsive portrait composition |
| `12-research-results.png` | Preserved scientific figures |
| `13-bloom-mask.png` | Isolated emission buffer proving selective bloom |
| `14-bloom-disabled.png` | Material and lighting baseline without bloom |

Include a short performance report covering:

- Browser and GPU.
- Viewport and effective DPR.
- Rendered population.
- Active quality tier.
- Median and 95th-percentile frame time.
- Draw calls and triangle count.
- Texture and geometry counts.
- Known remaining limitations.

---

# 24. Definition of done

The redesign is complete when the Battle Room holds up as a still image with bloom disabled, the drone bodies remain mechanically convincing in close-up, and the full population moves smoothly through a coherent industrial space.

The interactive experience must allow a visitor to attract, repel, select, organize and inspect agents while observing meaningful communication behavior.

The final visual distinction must remain unmistakable between the **illustrative cinematic swarm**, the **two interactive research sandboxes**, and the **reported scientific evidence**.