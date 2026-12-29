export const LIGHT_SHAFT_VERT = /* glsl */ `
  varying vec3 vViewPosition;
  varying vec3 vViewNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec4 viewPosition = viewMatrix * worldPos;
    vWorldPos = worldPos.xyz;
    vViewPosition = viewPosition.xyz;
    vViewNormal = normalize(normalMatrix * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

export const LIGHT_SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uMotionScale;

  varying vec3 vViewPosition;
  varying vec3 vViewNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 V = normalize(-vViewPosition);
    vec3 N = normalize(vViewNormal);

    float incidence = abs(dot(N, V));
    float fresnel = pow(1.0 - clamp(incidence, 0.0, 1.0), 2.0);
    float angular = mix(0.22, 1.0, incidence) * (1.0 - 0.78 * fresnel);

    // Cylinder UV.y goes from 0 (bottom/terminal) to 1 (top/source)
    float sourceSoft = 1.0 - smoothstep(0.88, 1.0, vUv.y);
    float terminalFade = smoothstep(0.0, 0.42, vUv.y);
    float axial = sourceSoft * terminalFade * (0.35 + 0.65 * vUv.y);

    float t = uTime * uMotionScale;
    float n = noise(vec2(vWorldPos.x * 0.055 + t * 0.03, vWorldPos.y * 0.045 - t * 0.04));
    float drift = 0.86 + 0.14 * n;

    float depth = -vViewPosition.z;
    float cameraFade = smoothstep(4.0, 14.0, depth);
    float distanceFade = 1.0 - smoothstep(75.0, 185.0, depth);

    float alpha = uOpacity * angular * axial * drift * cameraFade * distanceFade;
    if (alpha < 0.0005) discard;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

export const ION_DUST_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMotionScale;

  attribute float aSeed;
  attribute float aSize;
  attribute vec3 aDrift;
  attribute float aBrightness;

  varying float vDepth;
  varying float vBrightness;

  void main() {
    vec3 p = position;
    float t = uTime * uMotionScale;
    p += aDrift * sin(t * 0.12 + aSeed * 6.2831853);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    vBrightness = aBrightness;

    gl_PointSize = clamp(
      aSize * uPixelRatio * 34.0 / max(vDepth, 1.0),
      0.75,
      2.8
    );
    gl_Position = projectionMatrix * mv;
  }
`;

export const ION_DUST_FRAG = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uBrightColor;

  varying float vDepth;
  varying float vBrightness;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    if (r > 0.5) discard;

    float radial = 1.0 - smoothstep(0.08, 0.5, r);
    float cameraFade = smoothstep(3.0, 12.0, vDepth);
    float distanceFade = 1.0 - smoothstep(45.0, 125.0, vDepth);

    vec3 col = mix(uBaseColor, uBrightColor, vBrightness);
    float alpha = radial * cameraFade * distanceFade * (0.18 + 0.16 * vBrightness);
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export const DRONE_OPTICS_VERT = /* glsl */ `
  attribute float aEmission;
  attribute float aKnowledge;
  attribute float aPulseAge;
  attribute float aSelected;
  attribute float aCohort;

  varying vec2 vUv;
  varying float vEmission;
  varying float vKnowledge;
  varying float vPulseAge;
  varying float vSelected;
  varying float vCohort;

  void main() {
    vUv = uv;
    vEmission = aEmission;
    vKnowledge = aKnowledge;
    vPulseAge = aPulseAge;
    vSelected = aSelected;
    vCohort = aCohort;

    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const DRONE_OPTICS_FRAG = /* glsl */ `
  uniform vec3 uSensorColor;
  uniform vec3 uSensorCenter;
  uniform vec3 uMintColor;
  uniform vec3 uAmberColor;

  varying vec2 vUv;
  varying float vEmission;
  varying float vKnowledge;
  varying float vPulseAge;
  varying float vSelected;
  varying float vCohort;

  void main() {
    float radius = length(vUv - 0.5) * 2.0;
    float center = 1.0 - smoothstep(0.0, 0.85, radius);

    vec3 baseCol = uSensorColor;
    // Shared completion shifts optical center toward mint
    baseCol = mix(baseCol, uMintColor, smoothstep(0.84, 0.98, vKnowledge) * 0.7);

    // Brief sending/receiving flash brightens toward ice-white
    float flash = (vPulseAge >= 0.0 && vPulseAge < 0.45)
      ? (1.0 - vPulseAge / 0.45)
      : 0.0;

    vec3 radiance = mix(baseCol, uSensorCenter, clamp(center * 0.68 + flash * 0.35 + vSelected * 0.2, 0.0, 1.0));
    float edgeFalloff = 0.62 + 0.38 * center;

    gl_FragColor = vec4(radiance * vEmission * edgeFalloff, 1.0);
  }
`;

export const AGENT_INDICATOR_VERT = /* glsl */ `
  attribute vec3 aOffset;
  attribute float aPulseAge;
  attribute float aSelected;
  attribute float aCohort;
  attribute float aKnowledge;

  varying vec2 vUv;
  varying float vPulseAge;
  varying float vSelected;
  varying float vCohort;
  varying float vKnowledge;

  void main() {
    vUv = uv;
    vPulseAge = aPulseAge;
    vSelected = aSelected;
    vCohort = aCohort;
    vKnowledge = aKnowledge;

    float hasPulse = (aPulseAge >= 0.0 && aPulseAge < 0.95) ? 1.0 : 0.0;
    float activeWeight = max(aSelected, max(hasPulse, aCohort * 0.45));
    if (activeWeight < 0.05) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    float pulseScale = hasPulse > 0.5 ? (1.0 + aPulseAge * 1.15) : 1.0;
    float baseSize = aSelected > 0.5
      ? 2.45
      : hasPulse > 0.5
      ? 1.95 * pulseScale
      : 1.55;

    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 worldPos = aOffset + (camRight * position.x + camUp * position.y) * baseSize;

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

export const AGENT_INDICATOR_FRAG = /* glsl */ `
  uniform vec3 uCyanColor;
  uniform vec3 uMintColor;
  uniform vec3 uBracketColor;

  varying vec2 vUv;
  varying float vPulseAge;
  varying float vSelected;
  varying float vCohort;
  varying float vKnowledge;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    vec3 col = vec3(0.0);
    float alpha = 0.0;

    // Subtle expanding signal ring on send/receive
    if (vPulseAge >= 0.0 && vPulseAge < 0.95) {
      float ringR = 0.28 + vPulseAge * 0.58;
      float ring = exp(-pow((r - ringR) * 18.0, 2.0)) * (1.0 - vPulseAge / 0.95);
      vec3 ringCol = mix(uCyanColor, uMintColor, smoothstep(0.82, 0.98, vKnowledge));
      col += ringCol * ring * 0.85;
      alpha += ring * 0.52;
    }

    // Restrained cohort reticle tick
    if (vCohort > 0.5 && vSelected < 0.5) {
      float cohortRing = exp(-pow((r - 0.72) * 32.0, 2.0));
      float ticks = (abs(p.x) > 0.48 && abs(p.y) > 0.48) ? 1.0 : 0.0;
      vec3 cCol = mix(uCyanColor, uMintColor, smoothstep(0.82, 0.98, vKnowledge));
      col += cCol * cohortRing * ticks * 0.7;
      alpha += cohortRing * ticks * 0.48;
    }

    // Crisp mechanical white targeting brackets for selected drones
    if (vSelected > 0.5) {
      float boxX = abs(p.x);
      float boxY = abs(p.y);
      float onEdgeX = step(0.68, boxX) * step(boxX, 0.76) * step(0.36, boxY) * step(boxY, 0.76);
      float onEdgeY = step(0.68, boxY) * step(boxY, 0.76) * step(0.36, boxX) * step(boxX, 0.76);
      float bracket = max(onEdgeX, onEdgeY);
      float faintRing = exp(-pow((r - 0.82) * 34.0, 2.0)) * 0.22;
      col = mix(col, uBracketColor, clamp(bracket + faintRing, 0.0, 1.0));
      alpha = max(alpha, clamp(bracket * 0.92 + faintRing, 0.0, 0.95));
    }

    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const MESSAGE_RIBBON_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uDpr;

  attribute vec3 aStart;
  attribute vec3 aEnd;
  attribute vec3 aBend;
  attribute float aStartTime;
  attribute float aDuration;
  attribute float aColorType;
  attribute float aStrength;
  attribute float aWidthPx;

  varying float vT;
  varying float vAcross;
  varying float vProgress;
  varying float vColorType;
  varying float vStrength;
  varying float vActive;

  vec3 evalBezier(vec3 a, vec3 b, vec3 c, float t) {
    float u = 1.0 - t;
    return u * u * a + 2.0 * u * t * b + t * t * c;
  }

  void main() {
    float t = uv.x;
    float across = uv.y - 0.5;
    float age = uTime - aStartTime;
    float prog = aDuration > 0.001 ? age / aDuration : 2.0;

    vT = t;
    vAcross = across;
    vProgress = prog;
    vColorType = aColorType;
    vStrength = aStrength;
    vActive = (prog >= 0.0 && prog <= 1.18) ? 1.0 : 0.0;

    if (vActive < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec3 mid = (aStart + aEnd) * 0.5 + aBend;
    vec3 curvePoint = evalBezier(aStart, mid, aEnd, t);

    float dt = 0.025;
    float tNext = t < 0.97 ? t + dt : t - dt;
    vec3 otherPoint = evalBezier(aStart, mid, aEnd, tNext);
    float dirSign = t < 0.97 ? 1.0 : -1.0;

    vec4 clip = projectionMatrix * viewMatrix * vec4(curvePoint, 1.0);
    vec4 nextClip = projectionMatrix * viewMatrix * vec4(otherPoint, 1.0);

    // Reject near-plane invalid segments
    if (clip.w <= 0.15 || nextClip.w <= 0.15) {
      vActive = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec2 ndc = clip.xy / clip.w;
    vec2 nextNdc = nextClip.xy / nextClip.w;

    vec2 delta = (nextNdc - ndc) * dirSign * uResolution;
    float deltaLen = length(delta);
    vec2 tangent = deltaLen > 0.0001 ? delta / deltaLen : vec2(1.0, 0.0);
    vec2 perp = vec2(-tangent.y, tangent.x);

    // Subtle taper at endpoints
    float endTaper = 0.45 + 0.55 * sin(t * 3.14159265);
    float widthPx = aWidthPx * uDpr * endTaper;
    vec2 offset = perp * across * widthPx * 2.0 / max(uResolution, vec2(1.0));

    clip.xy += offset * clip.w;
    gl_Position = clip;
  }
`;

export const MESSAGE_RIBBON_FRAG = /* glsl */ `
  uniform float uCommunicationVisibility;
  uniform vec3 uCyanColor;
  uniform vec3 uMintColor;
  uniform vec3 uAmberColor;
  uniform vec3 uHeadCoreColor;

  varying float vT;
  varying float vAcross;
  varying float vProgress;
  varying float vColorType;
  varying float vStrength;
  varying float vActive;

  void main() {
    if (vActive < 0.5 || uCommunicationVisibility <= 0.001) discard;

    float behind = vProgress - vT;
    if (behind < -0.06 || behind > 0.46) {
      // Faint transient carrier line along the arc while packet is in flight
      float carrierCross = 1.0 - smoothstep(0.05, 0.48, abs(vAcross));
      float carrierFade = (1.0 - smoothstep(0.92, 1.15, vProgress)) * smoothstep(0.0, 0.08, vProgress);
      float carrierAlpha = 0.075 * carrierCross * carrierFade * vStrength * uCommunicationVisibility;
      if (carrierAlpha < 0.002) discard;
      vec3 baseCarrier = vColorType < 0.5 ? uCyanColor : (vColorType < 1.5 ? uMintColor : uAmberColor);
      gl_FragColor = vec4(baseCarrier * carrierAlpha, carrierAlpha);
      return;
    }

    float head = exp(-pow(behind * 24.0, 2.0));
    float tail = (1.0 - smoothstep(0.0, 0.38, behind)) * smoothstep(-0.025, 0.015, behind);
    float crossSection = 1.0 - smoothstep(0.08, 0.50, abs(vAcross));
    float packetFade = 1.0 - smoothstep(0.94, 1.15, vProgress);

    vec3 baseCol = vColorType < 0.5 ? uCyanColor : (vColorType < 1.5 ? uMintColor : uAmberColor);
    vec3 col = mix(baseCol, uHeadCoreColor, clamp(head * 0.72, 0.0, 1.0));

    float radiance =
      (head * 4.8 + tail * 1.35 + 0.08) *
      vStrength *
      packetFade *
      crossSection *
      uCommunicationVisibility;

    if (radiance < 0.003) discard;
    gl_FragColor = vec4(col * radiance, clamp(radiance, 0.0, 1.0));
  }
`;
