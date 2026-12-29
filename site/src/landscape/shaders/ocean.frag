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

const float PI = 3.14159265359;
const float G_ACCEL = 9.81;

// Hash & smooth value noise for clouds and micro-ripples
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
  out vec3 waterSubsurface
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

  vec3 nightWater = vec3(0.025, 0.055, 0.115);
  vec3 dayWater = vec3(0.11, 0.23, 0.34);
  vec3 dawnWater = vec3(0.19, 0.20, 0.30);
  waterSubsurface = mix(nightWater, dayWater, dayFactor);
  waterSubsurface = mix(waterSubsurface, dawnWater, goldenFactor * dawnBias * 0.55);
}

vec3 evalSky(vec3 rd, vec3 sunDir, bool includeClouds) {
  vec3 zenithCol, horizonCol, sunCol, waterSub;
  getAtmospherePalette(zenithCol, horizonCol, sunCol, waterSub);

  float y = max(rd.y, 0.0);
  // Analytic Rayleigh vertical gradient + pale horizon scattering
  float rayleigh = pow(1.0 - y, 2.65);
  vec3 sky = mix(zenithCol, horizonCol, rayleigh);

  // Mie forward-scattering lobe (g = 0.76)
  float cosTheta = max(dot(rd, sunDir), 0.0);
  float mie = hgPhase(cosTheta, 0.76);
  float sunVis = smoothstep(-0.14, 0.04, sunDir.y);
  sky += sunCol * mie * 0.22 * (0.45 + 0.55 * sunVis);

  // Warm solar bloom + crisp soft disc
  float bloom = pow(cosTheta, 18.0) * 0.42 + pow(cosTheta, 140.0) * 0.75;
  float disc = smoothstep(0.99935, 0.99982, cosTheta) * 2.4;
  sky += sunCol * (bloom + disc) * sunVis;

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

// 5 Directional Gerstner waves: wavelengths 18, 9, 4.5, 2.1, 0.8 m
// Deep-water dispersion: omega = sqrt(9.81 * k)
void evalGerstner(vec2 pos, float t, out float height, out vec2 slope) {
  height = 0.0;
  slope = vec2(0.0);

  // Wave 1: 18m swell
  {
    float k = 2.0 * PI / 18.0;
    float w = sqrt(G_ACCEL * k);
    vec2 dir = normalize(vec2(0.32, 0.95));
    float amp = 0.14;
    float ph = k * dot(dir, pos) - w * t;
    height += amp * sin(ph);
    slope += dir * (amp * k * cos(ph));
  }
  // Wave 2: 9m cross-swell
  {
    float k = 2.0 * PI / 9.0;
    float w = sqrt(G_ACCEL * k);
    vec2 dir = normalize(vec2(-0.46, 0.89));
    float amp = 0.085;
    float ph = k * dot(dir, pos) - w * t;
    height += amp * sin(ph);
    slope += dir * (amp * k * cos(ph));
  }
  // Wave 3: 4.5m wind chop
  {
    float k = 2.0 * PI / 4.5;
    float w = sqrt(G_ACCEL * k);
    vec2 dir = normalize(vec2(0.68, 0.73));
    float amp = 0.042;
    float ph = k * dot(dir, pos) - w * t;
    height += amp * sin(ph);
    slope += dir * (amp * k * cos(ph));
  }
  // Wave 4: 2.1m ripples
  {
    float k = 2.0 * PI / 2.1;
    float w = sqrt(G_ACCEL * k);
    vec2 dir = normalize(vec2(-0.78, 0.62));
    float amp = 0.019;
    float ph = k * dot(dir, pos) - w * t;
    height += amp * sin(ph);
    slope += dir * (amp * k * cos(ph));
  }
  // Wave 5: 0.8m fine capillary chop
  {
    float k = 2.0 * PI / 0.8;
    float w = sqrt(G_ACCEL * k);
    vec2 dir = normalize(vec2(0.18, -0.98));
    float amp = 0.0075;
    float ph = k * dot(dir, pos) - w * t;
    height += amp * sin(ph);
    slope += dir * (amp * k * cos(ph));
  }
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

  // Horizon positioned at ~74% down from top => ~0.26 in bottom-up gl_FragCoord UV
  float horizonUvY = 0.265;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - horizonUvY);
  vec3 rd = normalize(vec3(p.x, p.y, 1.38));

  // Sun near ~22% viewport width (controlled by uSunAzimuth) and art-directed altitude
  vec3 sunDir = normalize(vec3(
    sin(uSunAzimuth) * cos(uSunAltitude),
    sin(uSunAltitude),
    cos(uSunAzimuth) * cos(uSunAltitude)
  ));

  vec3 col;

  if (rd.y >= 0.0) {
    col = evalSky(rd, sunDir, true);
  } else {
    // Ray-ocean plane intersection with two iterative Gerstner height corrections
    float camH = 3.2;
    float tHit = -camH / min(rd.y, -0.0005);
    vec2 hitPos = rd.xz * tHit;

    float waveH = 0.0;
    vec2 slope = vec2(0.0);
    for (int iter = 0; iter < 2; iter++) {
      evalGerstner(hitPos, uTime, waveH, slope);
      tHit = (waveH - camH) / min(rd.y, -0.0005);
      hitPos = rd.xz * tHit;
    }
    evalGerstner(hitPos, uTime, waveH, slope);

    // Distance + fwidth anti-aliasing attenuation for micro-ripples
    float dist = length(vec3(hitPos.x, camH - waveH, hitPos.y));
    float fw = length(fwidth(hitPos));
    float microAtten = exp(-dist * 0.016) * (1.0 / (1.0 + fw * 2.4));

    // 3 octaves of animated FBM micro-ripples
    vec2 rUv = hitPos * 0.85 + vec2(uTime * 0.16, -uTime * 0.11);
    float eps = 0.06;
    float r0 = fbm3(rUv);
    float rx = fbm3(rUv + vec2(eps, 0.0));
    float rz = fbm3(rUv + vec2(0.0, eps));
    vec2 microSlope = vec2(rx - r0, rz - r0) / eps * 0.095 * microAtten;

    vec2 totalSlope = slope * exp(-dist * 0.0035) + microSlope;
    vec3 N = normalize(vec3(-totalSlope.x, 1.0, -totalSlope.y));

    vec3 V = -rd;
    float NdotV = max(dot(N, V), 0.001);

    // Schlick Fresnel
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

    // Sky reflection along reflect(rd, N)
    vec3 R = reflect(rd, N);
    R.y = max(R.y, 0.006);
    vec3 reflCol = evalSky(R, sunDir, true);

    vec3 zenithCol, horizonCol, sunCol, waterSub;
    getAtmospherePalette(zenithCol, horizonCol, sunCol, waterSub);

    vec3 waterCol = mix(waterSub, reflCol, clamp(fresnel * 1.12, 0.0, 1.0));

    // Narrow GGX solar highlight + broader shimmering sun path
    vec3 H = normalize(sunDir + V);
    float NdotH = max(dot(N, H), 0.0);
    float NdotL = max(dot(N, sunDir), 0.0);
    float rough = mix(0.048, 0.16, clamp(dist * 0.008, 0.0, 1.0));
    float a2 = rough * rough;
    float denom = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
    float D = a2 / (PI * denom * denom + 0.0001);

    float sunVis = smoothstep(-0.14, 0.04, sunDir.y);
    float broadGlow = pow(NdotH, 34.0) * 0.42;
    waterCol += sunCol * (D * 0.16 * (0.25 + 0.75 * NdotL) + broadGlow) * sunVis;

    // Fade distant water into luminous atmospheric haze
    float fogT = 1.0 - exp(-dist * mix(0.0042, 0.011, uMist));
    col = mix(waterCol, horizonCol, clamp(fogT, 0.0, 0.96));
  }

  // Filmic tone mapping + single sRGB conversion
  col = acesFilm(col);
  col = pow(col, vec3(1.0 / 2.2));
  gl_FragColor = vec4(col, 1.0);
}
