export const LIGHT_SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const LIGHT_SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vDepth;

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
    float edgeFade = sin(vUv.x * 3.14159265);
    edgeFade = pow(max(edgeFade, 0.0), 1.8);
    float verticalFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
    float n = noise(vec2(vUv.x * 3.5 + uTime * 0.04, vUv.y * 2.4 - uTime * 0.06));
    float depthAtten = clamp(1.0 - vDepth / 185.0, 0.15, 1.0);
    float alpha = edgeFade * verticalFade * (0.65 + 0.35 * n) * depthAtten * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export const AGENT_HALO_VERT = /* glsl */ `
  attribute vec3 aOffset;
  attribute float aIntensity;
  attribute float aKnowledge;
  attribute float aPulseAge;
  attribute float aSelected;

  varying vec2 vUv;
  varying float vIntensity;
  varying float vKnowledge;
  varying float vPulseAge;
  varying float vSelected;

  void main() {
    vUv = uv;
    vIntensity = aIntensity;
    vKnowledge = aKnowledge;
    vPulseAge = aPulseAge;
    vSelected = aSelected;

    float pulseScale = aPulseAge >= 0.0 && aPulseAge < 1.2 ? (1.0 + aPulseAge * 1.65) : 1.0;
    float baseSize = (1.65 + aKnowledge * 1.05 + aSelected * 1.35) * pulseScale;

    // Camera-facing billboard
    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 worldPos = aOffset + (camRight * position.x + camUp * position.y) * baseSize;

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

export const AGENT_HALO_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vIntensity;
  varying float vKnowledge;
  varying float vPulseAge;
  varying float vSelected;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Radial halo falloff
    float core = exp(-r * r * 9.5);
    float glow = exp(-r * r * 2.8) * 0.45;

    vec3 dimBlue = vec3(0.129, 0.545, 1.0);     // #218BFF
    vec3 signalCyan = vec3(0.224, 0.871, 1.0);  // #39DEFF
    vec3 mintWhite = vec3(0.459, 0.906, 0.737); // #75E7BC
    vec3 coreWhite = vec3(0.835, 0.980, 1.0);   // #D5FAFF

    vec3 col = mix(dimBlue, signalCyan, smoothstep(0.15, 0.75, vKnowledge));
    col = mix(col, mintWhite, smoothstep(0.78, 1.0, vKnowledge));
    col = mix(col, coreWhite, core * 0.75);

    float alpha = (core * 0.85 + glow) * (0.38 + 0.62 * vIntensity);

    // Expanding broadcast ring when recently sending
    if (vPulseAge >= 0.0 && vPulseAge < 1.15) {
      float ringR = 0.25 + vPulseAge * 0.62;
      float ring = exp(-pow((r - ringR) * 14.0, 2.0)) * (1.0 - vPulseAge / 1.15);
      col = mix(col, signalCyan, clamp(ring, 0.0, 1.0));
      alpha += ring * 0.65;
    }

    // Selected thin white targeting brackets + persistent ring
    if (vSelected > 0.5) {
      float outerRing = exp(-pow((r - 0.78) * 28.0, 2.0));
      float bracket = (abs(p.x) > 0.35 && abs(p.y) > 0.35) ? 1.0 : 0.28;
      col = mix(col, vec3(0.95, 0.98, 1.0), outerRing * 0.95);
      alpha += outerRing * bracket * 0.92;
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

export const MESSAGE_RIBBON_VERT = /* glsl */ `
  uniform float uTime;

  attribute vec3 aStart;
  attribute vec3 aEnd;
  attribute vec3 aBend;
  attribute float aStartTime;
  attribute float aDuration;
  attribute float aColorType;

  varying float vT;
  varying float vProgress;
  varying float vColorType;
  varying float vActive;

  void main() {
    // uv.x is longitudinal t in [0,1], uv.y is ribbon cross-section in [-0.5, 0.5]
    float t = uv.x;
    float side = uv.y - 0.5;
    float age = uTime - aStartTime;
    float prog = aDuration > 0.001 ? age / aDuration : 2.0;

    vT = t;
    vProgress = prog;
    vColorType = aColorType;
    vActive = (prog >= 0.0 && prog <= 1.25) ? 1.0 : 0.0;

    if (vActive < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec3 mid = (aStart + aEnd) * 0.5 + aBend;
    float u = 1.0 - t;
    vec3 pos = u * u * aStart + 2.0 * u * t * mid + t * t * aEnd;
    vec3 tangent = normalize(2.0 * u * (mid - aStart) + 2.0 * t * (aEnd - mid) + vec3(0.0001));

    vec3 toCam = normalize(cameraPosition - pos);
    vec3 binormal = normalize(cross(tangent, toCam) + vec3(0.0, 0.0001, 0.0));

    // Taper width near endpoints, ~1.5-2.5 CSS px apparent width
    float width = 0.14 * sin(t * 3.14159265);
    vec3 worldPos = pos + binormal * (side * width);

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

export const MESSAGE_RIBBON_FRAG = /* glsl */ `
  varying float vT;
  varying float vProgress;
  varying float vColorType;
  varying float vActive;

  void main() {
    if (vActive < 0.5) discard;

    // Bright travelling packet with fading tail
    float head = vProgress;
    float distBehind = head - vT;
    if (distBehind < -0.06 || distBehind > 0.52) discard;

    float headGlow = exp(-pow(distBehind * 18.0, 2.0));
    float tail = smoothstep(0.52, 0.0, distBehind) * smoothstep(-0.04, 0.01, distBehind);
    float endFade = 1.0 - smoothstep(0.88, 1.25, vProgress);

    vec3 cyan = vec3(0.224, 0.871, 1.0);  // #39DEFF
    vec3 mint = vec3(0.459, 0.906, 0.737); // #75E7BC
    vec3 amber = vec3(1.0, 0.675, 0.396);  // #FFAC65

    vec3 baseCol = vColorType < 0.5 ? cyan : (vColorType < 1.5 ? mint : amber);
    vec3 col = mix(baseCol, vec3(0.88, 0.99, 1.0), headGlow * 0.75);

    float alpha = (headGlow * 0.95 + tail * 0.42) * endFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;
