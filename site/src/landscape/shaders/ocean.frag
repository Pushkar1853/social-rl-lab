precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform vec2 uResolution;
uniform float uSunAltitude;
uniform float uSunAzimuth;
uniform float uCloudDensity;
uniform float uTimeOfDay;
uniform float uMist;
uniform float uDetailLevel;
uniform vec2 uPointer;
uniform float uPointerEnergy;

const float PI = 3.14159265359;
const float G_ACCEL = 9.81;

// Hash & smooth value noise for clouds and capillary ripples
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Analytical value noise + partial derivatives (val, d/dx, d/dy)
vec3 noise2DGrad(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);

  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));

  float k0 = a;
  float k1 = b - a;
  float k2 = c - a;
  float k3 = a - b - c + d;

  float val = k0 + k1 * u.x + k2 * u.y + k3 * u.x * u.y;
  vec2 grad = du * vec2(k1 + k3 * u.y, k2 + k3 * u.x);
  return vec3(val, grad);
}

float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  v += a * noise2D(p); p = rot * p * 2.03 + 17.1; a *= 0.5;
  v += a * noise2D(p); p = rot * p * 2.02 + 31.7; a *= 0.5;
  v += a * noise2D(p); p = rot * p * 2.01 + 47.3; a *= 0.5;
  if (uDetailLevel > 0.5) {
    v += a * noise2D(p);
  }
  return v;
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.82, -0.57, 0.57, 0.82);
  v += a * noise2D(p); p = rot * p * 2.11 + 11.4; a *= 0.5;
  v += a * noise2D(p); p = rot * p * 2.07 + 23.8; a *= 0.5;
  if (uDetailLevel > 0.5) {
    v += a * noise2D(p);
  }
  return v;
}

// Henyey-Greenstein phase function (g = 0.76)
float hgPhase(float cosTheta, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * PI * pow(max(0.001, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
}

// Solar palette interpolation across Dawn (06:00), Midday (13:00), Golden (18:30), Twilight (21:00)
void getAtmospherePalette(
  out vec3 zenithCol,
  out vec3 horizonCol,
  out vec3 sunCol,
  out vec3 waterDeep,
  out vec3 waterScatter
) {
  float altDeg = degrees(uSunAltitude);
  float dayFactor = smoothstep(-6.0, 9.0, altDeg);
  float goldenFactor = smoothstep(-4.0, 3.0, altDeg) * (1.0 - smoothstep(5.0, 11.5, altDeg));
  float dawnBias = 1.0 - smoothstep(6.0, 11.0, uTimeOfDay);

  vec3 nightZenith = vec3(0.035, 0.068, 0.165);
  vec3 dayZenith = vec3(0.24, 0.52, 0.86);
  vec3 dawnZenith = vec3(0.38, 0.50, 0.76);

  vec3 nightHorizon = vec3(0.46, 0.24, 0.17);
  vec3 dayHorizon = vec3(0.84, 0.91, 0.96);
  vec3 goldenHorizon = mix(vec3(0.99, 0.74, 0.50), vec3(0.98, 0.72, 0.60), dawnBias);

  zenithCol = mix(nightZenith, dayZenith, dayFactor);
  zenithCol = mix(zenithCol, dawnZenith, goldenFactor * 0.45);

  horizonCol = mix(nightHorizon, dayHorizon, dayFactor);
  horizonCol = mix(horizonCol, goldenHorizon, goldenFactor * 0.82);

  // Soft mist desaturation
  horizonCol = mix(horizonCol, vec3(0.86, 0.90, 0.93) * max(0.35, dayFactor), uMist * 0.42);

  vec3 daySun = vec3(1.0, 0.98, 0.92);
  vec3 goldSun = vec3(1.0, 0.78, 0.52);
  vec3 twilightSun = vec3(0.96, 0.46, 0.24);
  sunCol = mix(twilightSun, daySun, dayFactor);
  sunCol = mix(sunCol, goldSun, goldenFactor * 0.75);

  // Deep ocean absorption colors (steep viewing angles)
  vec3 nightDeep = vec3(0.010, 0.025, 0.062);
  vec3 dayDeep = vec3(0.018, 0.092, 0.192);
  vec3 dawnDeep = vec3(0.065, 0.095, 0.175);
  waterDeep = mix(nightDeep, dayDeep, dayFactor);
  waterDeep = mix(waterDeep, dawnDeep, goldenFactor * dawnBias * 0.55);

  // Subsurface scattering tint for sunlit wave crests
  vec3 nightScatter = vec3(0.018, 0.050, 0.090);
  vec3 dayScatter = vec3(0.055, 0.255, 0.335);
  vec3 goldScatter = vec3(0.165, 0.220, 0.250);
  waterScatter = mix(nightScatter, dayScatter, dayFactor);
  waterScatter = mix(waterScatter, goldScatter, goldenFactor * 0.52);
}

vec3 evalSky(vec3 rd, vec3 sunDir, bool includeClouds, bool includeSunDisc) {
  vec3 zenithCol, horizonCol, sunCol, waterDeep, waterScatter;
  getAtmospherePalette(zenithCol, horizonCol, sunCol, waterDeep, waterScatter);

  float y = max(rd.y, 0.0);
  // Analytic Rayleigh vertical gradient + pale horizon scattering
  float rayleigh = pow(1.0 - y, 2.65);
  vec3 sky = mix(zenithCol, horizonCol, rayleigh);

  // Mie forward-scattering lobe (g = 0.76)
  float cosTheta = max(dot(rd, sunDir), 0.0);
  float mie = hgPhase(cosTheta, 0.76);
  float sunVis = smoothstep(-0.14, 0.04, sunDir.y);
  float mieScale = includeSunDisc ? 0.22 : 0.10;
  sky += sunCol * mie * mieScale * (0.45 + 0.55 * sunVis);

  // Warm solar bloom + crisp soft disc (sky only; water uses GGX glints instead)
  if (includeSunDisc) {
    float bloom = pow(cosTheta, 18.0) * 0.42 + pow(cosTheta, 140.0) * 0.75;
    float disc = smoothstep(0.99935, 0.99982, cosTheta) * 2.4;
    sky += sunCol * (bloom + disc) * sunVis;
  }

  // Two drifting procedural cloud layers with sun-offset self-shadowing
  if (includeClouds && rd.y > 0.015) {
    float horizonFade = smoothstep(0.015, 0.16, rd.y);

    // Layer 1: lower pearl cumulus drift
    vec2 uv1 = rd.xz / (rd.y + 0.14) * 0.55 + vec2(uTime * 0.0085, uTime * 0.003);
    float d1 = fbm4(uv1);
    float thresh1 = mix(0.62, 0.44, uCloudDensity);
    float c1 = smoothstep(thresh1, thresh1 + 0.24, d1);

    // Second sun-offset sample for self-shadowing
    vec2 sunStep1 = sunDir.xz / max(0.25, sunDir.y + 0.35) * 0.14;
    float d1Shadow = fbm4(uv1 + sunStep1);
    float lit1 = clamp(1.15 - (d1Shadow - d1) * 2.2, 0.32, 1.15);

    vec3 cloudDark = mix(zenithCol * 0.65, horizonCol * 0.72, 0.55);
    vec3 cloudBright = mix(vec3(0.98, 0.99, 1.0), sunCol, 0.32);
    vec3 col1 = mix(cloudDark, cloudBright, lit1) * (0.35 + 0.65 * max(0.25, sunVis));
    // Silver lining near sun
    col1 += sunCol * pow(cosTheta, 9.0) * 0.38 * sunVis;
    sky = mix(sky, col1, c1 * 0.68 * horizonFade);

    // Layer 2: high wispy cirrus
    vec2 uv2 = rd.xz / (rd.y + 0.24) * 1.15 + vec2(-uTime * 0.005, uTime * 0.002);
    float d2 = fbm3(uv2);
    float thresh2 = mix(0.66, 0.50, uCloudDensity);
    float c2 = smoothstep(thresh2, thresh2 + 0.26, d2);
    vec3 col2 = mix(horizonCol, cloudBright, 0.65) * (0.4 + 0.6 * max(0.25, sunVis));
    sky = mix(sky, col2, c2 * 0.34 * horizonFade);
  }

  return sky;
}

// Single trochoidal Gerstner wave contribution with analytical tangent/bitangent derivatives
void addGerstnerWave(
  vec2 pos,
  float t,
  vec2 dir,
  float wavelength,
  float amp,
  float steepness,
  float fw,
  float dist,
  inout vec2 dispXZ,
  inout float height,
  inout vec3 dPdu,
  inout vec3 dPdv
) {
  float k = 2.0 * PI / wavelength;
  float w = sqrt(G_ACCEL * k);

  // Per-wave frequency anti-aliasing by pixel footprint & distance
  float fwTerm = fw * k * 0.42;
  float aa = 1.0 / (1.0 + fwTerm * fwTerm);
  float distAtten = exp(-dist * k * 0.0016);
  float a = amp * aa * distAtten;
  if (a < 0.0001) return;

  float ph = k * dot(dir, pos) - w * t;
  float s = sin(ph);
  float c = cos(ph);

  float qa = steepness * a;
  float ka = k * a;
  float qka = steepness * ka;

  dispXZ += dir * (qa * c);
  height += a * s;

  float qkaS = qka * s;
  float kaC = ka * c;
  dPdu += vec3(-dir.x * dir.x * qkaS, dir.x * kaC, -dir.x * dir.y * qkaS);
  dPdv += vec3(-dir.x * dir.y * qkaS, dir.y * kaC, -dir.y * dir.y * qkaS);
}

// Multi-octave directional Gerstner wave spectrum:
// Band 1: broad rolling swells (28m, 17.5m, 11.4m)
// Band 2: medium cross-chop (6.8m, 4.3m, 2.65m)
// Band 3: short wind chop (1.55m, 0.88m)
void evalGerstnerSurface(
  vec2 pos,
  float t,
  float fw,
  float dist,
  bool includeShortChop,
  out vec2 dispXZ,
  out float height,
  out vec3 dPdu,
  out vec3 dPdv
) {
  dispXZ = vec2(0.0);
  height = 0.0;
  dPdu = vec3(1.0, 0.0, 0.0);
  dPdv = vec3(0.0, 0.0, 1.0);

  // Subtle pointer-reactive wind modulation on shorter waves
  float windBoost = 1.0 + uPointerEnergy * 0.14;
  vec2 windShift = uPointer * 0.28;

  // Band 1: Broad rolling ocean swells
  addGerstnerWave(pos, t, vec2(0.2800, 0.9600), 28.0, 0.27, 0.58, fw, dist, dispXZ, height, dPdu, dPdv);
  addGerstnerWave(pos, t, vec2(-0.3612, 0.9325), 17.5, 0.18, 0.54, fw, dist, dispXZ, height, dPdu, dPdv);
  addGerstnerWave(pos, t, vec2(0.5408, 0.8412), 11.4, 0.115, 0.50, fw, dist, dispXZ, height, dPdu, dPdv);

  // Band 2: Medium directional cross-chop
  addGerstnerWave(pos + windShift * 0.35, t, vec2(-0.6223, 0.7828), 6.8, 0.072, 0.46, fw, dist, dispXZ, height, dPdu, dPdv);
  addGerstnerWave(pos + windShift * 0.55, t, vec2(0.7598, 0.6501), 4.3, 0.044 * windBoost, 0.42, fw, dist, dispXZ, height, dPdu, dPdv);
  addGerstnerWave(pos + windShift * 0.75, t, vec2(-0.8211, 0.5708), 2.65, 0.025 * windBoost, 0.36, fw, dist, dispXZ, height, dPdu, dPdv);

  // Band 3: Fine wind-driven chop
  if (includeShortChop) {
    addGerstnerWave(pos + windShift, t, vec2(0.4191, -0.9079), 1.55, 0.013 * windBoost, 0.28, fw, dist, dispXZ, height, dPdu, dPdv);
    if (uDetailLevel > 0.5) {
      addGerstnerWave(pos + windShift * 1.25, t, vec2(-0.2402, 0.9707), 0.88, 0.0062 * windBoost, 0.22, fw, dist, dispXZ, height, dPdu, dPdv);
    }
  }
}

// Analytical multi-octave directional FBM capillary ripples with per-octave anti-aliasing
void evalCapillaryRipples(
  vec2 pos,
  float t,
  float fw,
  float dist,
  out vec2 capSlope,
  out vec2 glintSlope
) {
  capSlope = vec2(0.0);
  glintSlope = vec2(0.0);

  // Early exit at far horizon where capillary ripples are completely sub-pixel
  if (dist > 340.0) return;

  vec2 windOffset = uPointer * 0.42;
  float energyBoost = 1.0 + uPointerEnergy * 0.24;

  // Anisotropic wind-aligned directional transform
  mat2 rotStep = mat2(0.80, -0.60, 0.60, 0.80);
  mat2 basis1 = mat2(0.92, -0.39, 0.39, 0.92) * mat2(1.25, 0.0, 0.0, 0.78);
  vec2 p1 = basis1 * (pos * 0.68 + windOffset) + vec2(t * 0.24, -t * 0.16);
  mat2 m1 = basis1 * 0.68;

  // Octave 1: medium capillary ripples
  {
    float freq = 0.85;
    float aa = 1.0 / (1.0 + fw * freq * 1.15);
    float dFade = exp(-dist * 0.011);
    float w = 0.068 * aa * dFade * energyBoost;
    vec3 n = noise2DGrad(p1);
    capSlope += (n.yz * m1) * w;
  }

  // Octave 2: cross-wind capillary wavelets
  p1 = rotStep * p1 * 2.08 + vec2(19.3 - t * 0.34, 7.1 + t * 0.22);
  m1 = (rotStep * 2.08) * m1;
  {
    float freq = 1.85;
    float aa = 1.0 / (1.0 + fw * freq * 1.25);
    float dFade = exp(-dist * 0.017);
    float w = 0.046 * aa * dFade * energyBoost;
    vec3 n = noise2DGrad(p1);
    vec2 g = (n.yz * m1) * w;
    capSlope += g;
    glintSlope += g * 1.55;
  }

  // Octave 3: fine glitter-catching capillary facets
  p1 = rotStep * p1 * 2.12 + vec2(37.4 + t * 0.42, -13.8 - t * 0.31);
  m1 = (rotStep * 2.12) * m1;
  {
    float freq = 3.9;
    float aa = 1.0 / (1.0 + fw * freq * 1.35);
    float dFade = exp(-dist * 0.025);
    float w = 0.028 * aa * dFade * energyBoost;
    vec3 n = noise2DGrad(p1);
    vec2 g = (n.yz * m1) * w;
    capSlope += g;
    glintSlope += g * 2.1;
  }

  // Octave 4: cross-advected fine ripple layer (detail-scaled)
  if (uDetailLevel > 0.5) {
    mat2 basis2 = mat2(0.74, 0.67, -0.67, 0.74) * mat2(1.35, 0.0, 0.0, 0.85);
    vec2 p2 = basis2 * (pos * 2.35 - windOffset * 0.65) + vec2(-t * 0.46, t * 0.32);
    mat2 m2 = basis2 * 2.35;
    float freq2 = 3.1;
    float aa2 = 1.0 / (1.0 + fw * freq2 * 1.30);
    float dFade2 = exp(-dist * 0.022);
    float w2 = 0.024 * aa2 * dFade2 * energyBoost;
    vec3 n2 = noise2DGrad(p2);
    vec2 g2 = (n2.yz * m2) * w2;
    capSlope += g2 * 0.78;
    glintSlope += g2 * 1.85;
  }
}

// GGX normal distribution + Smith height-correlated geometry visibility
float ggxDistribution(float NdotH, float rough) {
  float a2 = rough * rough;
  float denom = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * denom * denom, 1e-9);
}

float smithVisibility(float NdotV, float NdotL, float rough) {
  float a2 = rough * rough;
  float visV = NdotL * sqrt(NdotV * NdotV * (1.0 - a2) + a2);
  float visL = NdotV * sqrt(NdotL * NdotL * (1.0 - a2) + a2);
  return 0.5 / max(visV + visL, 0.0001);
}

// ACES Filmic tone mapping
vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  // Horizon positioned at ~73.5% down from top => ~0.265 in bottom-up gl_FragCoord UV
  // Gentle pointer parallax keeps horizon anchored while adding subtle depth
  float horizonUvY = 0.265;
  vec2 p = vec2(
    (uv.x - 0.5) * aspect + uPointer.x * 0.016,
    uv.y - horizonUvY + uPointer.y * 0.005
  );
  vec3 rd = normalize(vec3(p.x, p.y, 1.38));

  // Sun synchronized to solar.ts (uSunAzimuth, uSunAltitude)
  vec3 sunDir = normalize(vec3(
    sin(uSunAzimuth) * cos(uSunAltitude),
    sin(uSunAltitude),
    cos(uSunAzimuth) * cos(uSunAltitude)
  ));

  // Evaluate smooth base-plane pixel footprint outside branches for clean derivatives
  float camH = 3.2;
  float baseT = -camH / min(rd.y, -0.0005);
  vec2 baseHitPos = rd.xz * baseT;
  float fw = max(length(fwidth(baseHitPos)), 0.001);

  vec3 col;

  if (rd.y >= 0.0) {
    col = evalSky(rd, sunDir, true, true);
  } else {
    // Ray-ocean surface intersection with iterative trochoidal Gerstner refinement
    float tHit = baseT;
    vec2 hitPos = baseHitPos;
    float baseDist = length(vec3(baseHitPos.x, camH, baseHitPos.y));

    vec2 dispXZ = vec2(0.0);
    float waveH = 0.0;
    vec3 dPdu = vec3(1.0, 0.0, 0.0);
    vec3 dPdv = vec3(0.0, 0.0, 1.0);

    for (int iter = 0; iter < 2; iter++) {
      evalGerstnerSurface(hitPos - dispXZ * 0.55, uTime, fw, baseDist, false, dispXZ, waveH, dPdu, dPdv);
      tHit = (waveH - camH) / min(rd.y, -0.0005);
      hitPos = rd.xz * tHit;
    }

    float dist = length(vec3(hitPos.x, camH - waveH, hitPos.y));
    evalGerstnerSurface(hitPos - dispXZ * 0.65, uTime, fw, dist, true, dispXZ, waveH, dPdu, dPdv);

    // Analytical Gerstner tangent frame & normal
    vec3 T = normalize(dPdu);
    vec3 B = normalize(dPdv);
    vec3 Ngerstner = normalize(cross(B, T));

    // Analytical multi-octave capillary ripple slopes transformed into Gerstner tangent frame
    vec2 capSlope;
    vec2 glintSlope;
    evalCapillaryRipples(hitPos, uTime, fw, dist, capSlope, glintSlope);

    vec3 N = normalize(Ngerstner - T * capSlope.x - B * capSlope.y);
    vec3 V = -rd;

    // Prevent back-facing wave-crest grazing inversions while preserving crisp normals
    float rawNdotV = dot(N, V);
    if (rawNdotV < 0.02) {
      N = normalize(N + V * (0.02 - rawNdotV) * 1.25 + vec3(0.0, 0.04, 0.0));
    }
    float NdotV = max(dot(N, V), 0.001);

    // Physically plausible Schlick Fresnel for seawater (F0 = 0.02, IOR ~ 1.333)
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

    // Crisp sky & cloud reflection along reflect(rd, N) (omit sun disc to avoid double-counting GGX glints)
    vec3 R = reflect(rd, N);
    R.y = max(R.y, 0.004);
    vec3 reflCol = evalSky(R, sunDir, true, false);

    vec3 zenithCol, horizonCol, sunCol, waterDeep, waterScatter;
    getAtmospherePalette(zenithCol, horizonCol, sunCol, waterDeep, waterScatter);

    float altDeg = degrees(uSunAltitude);
    float dayFactor = smoothstep(-6.0, 9.0, altDeg);
    float sunVis = smoothstep(-0.06, 0.08, sunDir.y);

    // Deep ocean absorption at steep viewing angles + subtle sunlit crest subsurface scatter
    float steepDepth = smoothstep(0.08, 0.55, NdotV);
    vec3 bodyCol = mix(waterDeep * 1.35, waterDeep * 0.72, steepDepth);

    // Backlit crest subsurface scattering (thin water crests catch solar transmission)
    float crestMask = smoothstep(-0.05, 0.36, waveH);
    float sssForward = pow(max(dot(V, -sunDir + N * 0.35), 0.0), 3.0);
    float sssUp = max(dot(N, sunDir), 0.0) * 0.35 + 0.25;
    vec3 sssCol = waterScatter * (crestMask * (0.38 + 0.62 * sssForward) * sssUp) * (0.25 + 0.75 * sunVis) * (0.3 + 0.7 * dayFactor);
    bodyCol += sssCol;

    // Combine refracted ocean body and Fresnel-weighted sky reflection
    vec3 waterCol = mix(bodyCol, reflCol, clamp(fresnel, 0.0, 1.0));

    // Synchronized solar glitter path: subtle broad sheen + fine broken glints on capillary facets
    if (sunVis > 0.001) {
      vec3 H = normalize(sunDir + V);
      float NdotH = max(dot(N, H), 0.0);
      float NdotL = max(dot(N, sunDir), 0.0);
      float VdotH = max(dot(V, H), 0.0);
      float Fsun = 0.02 + 0.98 * pow(1.0 - VdotH, 5.0);

      // Subtle broad solar sheen along the reflection corridor (never washes out foreground waves)
      float roughBroad = clamp(mix(0.085, 0.22, clamp(dist * 0.006, 0.0, 1.0)) + fw * 0.012, 0.08, 0.32);
      float D_broad = ggxDistribution(NdotH, roughBroad);
      float G_broad = smithVisibility(NdotV, max(NdotL, 0.001), roughBroad);
      float specBroad = min(D_broad * G_broad * Fsun * NdotL * 0.032, 0.42);

      // Fine, broken dancing glints on high-frequency capillary facets & wave crests
      vec3 Nglint = normalize(N - T * (glintSlope.x * 1.55) - B * (glintSlope.y * 1.55));
      float NdotH_g = max(dot(Nglint, H), 0.0);
      float NdotL_g = max(dot(Nglint, sunDir), 0.0);
      float roughGlint = clamp(mix(0.0085, 0.032, clamp(dist * 0.0045, 0.0, 1.0)) + fw * 0.005, 0.0085, 0.09);
      float D_glint = ggxDistribution(NdotH_g, roughGlint);
      float glintCrest = 0.35 + 1.05 * smoothstep(-0.02, 0.30, waveH);
      float glintMask = exp(-dist * 0.0024) * (1.0 - uMist * 0.48);
      float specGlint = min(D_glint * Fsun * NdotL_g * glintCrest * 0.0018, 2.2) * glintMask;

      waterCol += sunCol * (specBroad + specGlint) * sunVis;
    }

    // Seamless atmospheric horizon haze matching the exact horizon sky (including solar Mie glow)
    vec3 horizonSky = evalSky(normalize(vec3(rd.x, 0.002, rd.z)), sunDir, false, true);
    float fogDensity = mix(0.0034, 0.0115, uMist);
    float fogT = 1.0 - exp(-dist * fogDensity);
    float horizonBand = 1.0 - smoothstep(0.0, 0.020, -rd.y);
    float hazeAmt = clamp(max(fogT, horizonBand * 0.94), 0.0, 1.0);
    col = mix(waterCol, horizonSky, hazeAmt);
  }

  // Filmic tone mapping + single sRGB conversion
  col = acesFilm(col);
  col = pow(col, vec3(1.0 / 2.2));
  gl_FragColor = vec4(col, 1.0);
}
