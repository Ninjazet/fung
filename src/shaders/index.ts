/**
 * LIVING SKETCHBOOK — SHADER LIBRARY
 * All shaders live here as tagged template literals for easy import.
 * Each shader is self-contained with inline noise functions.
 */

// ─────────────────────────────────────────────
// NOISE UTILS (injected into every shader)
// ─────────────────────────────────────────────
const NOISE_GLSL = /* glsl */ `
  // Hash functions
  float hash(float n) { return fract(sin(n) * 43758.5453123); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  // 2D Value noise
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f); // Smoothstep
    return mix(
      mix(hash(i + vec2(0,0)), hash(i + vec2(1,0)), u.x),
      mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x),
      u.y
    );
  }

  // Fractal Brownian Motion — the core of organic movement
  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 6; i++) {
      value += amplitude * noise(p * frequency);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p; // rotate domain
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return value;
  }

  // Domain-warped FBM for more chaotic organic shapes
  float warpedFbm(vec2 p, float time) {
    vec2 q = vec2(fbm(p + vec2(0.0, 0.0) + time * 0.08),
                  fbm(p + vec2(5.2, 1.3) + time * 0.06));
    vec2 r = vec2(fbm(p + 4.0 * q + vec2(1.7, 9.2) + time * 0.04),
                  fbm(p + 4.0 * q + vec2(8.3, 2.8) + time * 0.03));
    return fbm(p + 4.0 * r);
  }

  // Curl noise approximation for flow fields
  vec2 curlNoise(vec2 p, float eps) {
    float nx = noise(p + vec2(0.0, eps));
    float px = noise(p - vec2(0.0, eps));
    float ny = noise(p + vec2(eps, 0.0));
    float py = noise(p - vec2(eps, 0.0));
    return vec2((nx - px) / (2.0 * eps), -(ny - py) / (2.0 * eps));
  }
`;

// ─────────────────────────────────────────────
// ORGANIC SKETCH — VERTEX SHADER
// Handles breathing, displacement, mouse warp
// ─────────────────────────────────────────────
export const ORGANIC_VERTEX = /* glsl */ `
  ${NOISE_GLSL}

  uniform float uTime;
  uniform float uBreathScale;
  uniform float uBreathSpeed;
  uniform vec2  uMouse;
  uniform sampler2D uEdgeTexture;

  varying vec2  vUv;
  varying float vEdge;
  varying vec3  vPosition;
  varying float vNoise;

  void main() {
    vUv = uv;
    vPosition = position;

    // Sample edge data at this UV for vertex displacement
    float edge = texture2D(uEdgeTexture, uv).r;
    vEdge = edge;

    // Organic breathing — low-freq FBM displacement
    float breathCycle = sin(uTime * uBreathSpeed * 0.4) * 0.5 + 0.5;
    float organicNoise = fbm(uv * 3.0 + uTime * 0.05);
    vNoise = organicNoise;

    vec3 displaced = position;

    // Subtle Z displacement — makes flat plane feel alive
    float zDisplace = organicNoise * 0.04 * uBreathScale * breathCycle;
    displaced.z += zDisplace;

    // Edge vertices breathe more (they're the "living" lines)
    displaced.z += edge * 0.03 * sin(uTime * 0.7 + organicNoise * 6.28);

    // Mouse proximity warps surface
    vec2 toMouse = uMouse - uv * 2.0 + 1.0;
    float mouseDist = length(toMouse);
    float mouseInfluence = smoothstep(0.6, 0.0, mouseDist) * 0.05;
    displaced.xy += normalize(toMouse) * mouseInfluence * breathCycle;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

// ─────────────────────────────────────────────
// ORGANIC SKETCH — FRAGMENT SHADER
// v2: proper color grading, sketch mode,
// dark organic palette, no white blowout
// ─────────────────────────────────────────────
export const ORGANIC_FRAGMENT = /* glsl */ `
  ${NOISE_GLSL}

  uniform sampler2D uTexture;
  uniform sampler2D uEdgeTexture;
  uniform float     uTime;
  uniform vec2      uMouse;
  uniform vec2      uResolution;
  uniform float     uGlitchIntensity;
  uniform float     uMyceliumDensity;
  uniform float     uAberrationStrength;
  uniform vec3      uGlowColor;
  uniform float     uBreathScale;
  uniform float     uSketchMode;
  uniform float     uDarkenBg;

  varying vec2  vUv;
  varying float vEdge;
  varying vec3  vPosition;
  varying float vNoise;

  vec3 COL_BG       = vec3(0.010, 0.028, 0.016);
  vec3 COL_LINE     = vec3(0.720, 0.820, 0.680);
  vec3 COL_GLOW     = vec3(0.180, 0.700, 0.340);
  vec3 COL_MYCELIUM = vec3(0.100, 0.420, 0.200);

  float sCurve(float x, float s) {
    float sm = x * x * (3.0 - 2.0 * x);
    return mix(x, sm, s);
  }

  vec3 colorGrade(vec3 raw, float sketchMode, float darkenBg) {
    float lum = dot(raw, vec3(0.2126, 0.7152, 0.0722));
    float lineMask = mix(sCurve(lum, 0.6), sCurve(1.0 - lum, 0.8), sketchMode);
    float bgSuppress = mix(1.0, smoothstep(0.95, 0.4, lum), darkenBg * sketchMode);
    lineMask *= bgSuppress;
    vec3 graded = mix(COL_BG, COL_LINE, lineMask);
    float tintWarp = fbm(vUv * 3.0 + uTime * 0.02) * 0.5 + 0.5;
    graded *= mix(vec3(0.95, 0.90, 0.80), vec3(0.80, 0.95, 0.88), tintWarp * 0.3 + 0.35);
    return graded;
  }

  float myceliumPattern(vec2 uv, float time) {
    float m = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 p = uv * (8.0 + fi * 3.0) + vec2(fi * 1.73, fi * 2.31) + time * 0.015 * (fi * 0.3 + 0.1);
      vec2 ip = floor(p); vec2 fp = fract(p);
      float minDist = 1.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 nb = vec2(float(x), float(y));
          vec2 pt = 0.5 + 0.5 * sin(time * 0.18 + 6.28 * hash2(ip + nb));
          minDist = min(minDist, length(nb + pt - fp));
        }
      }
      m += smoothstep(0.04, 0.0,  minDist) * (0.5  / (fi + 1.0));
      m += smoothstep(0.22, 0.14, minDist) * (0.04 / (fi + 1.0));
    }
    return clamp(m, 0.0, 1.0);
  }

  float glitchScan(vec2 uv, float time, float intensity) {
    float sl = floor(uv.y * 80.0) / 80.0;
    float gh = hash(vec2(sl, floor(time * 6.0)));
    return step(0.97, gh) * gh * intensity * 0.025;
  }

  vec3 chromaticAberration(sampler2D tex, vec2 uv, float strength) {
    vec2 dir = (uv - 0.5) * strength * 0.006;
    return vec3(
      texture2D(tex, uv + dir).r,
      texture2D(tex, uv).g,
      texture2D(tex, uv - dir).b
    );
  }

  void main() {
    vec2 uv = vUv;

    float glitchX   = glitchScan(uv, uTime, uGlitchIntensity);
    float warpNoise = fbm(uv * 4.0 + uTime * 0.025) * 0.006;
    vec2 finalUv    = uv + vec2(glitchX + warpNoise, warpNoise * 0.5);

    vec3 rawCol = chromaticAberration(uTexture, finalUv, uAberrationStrength);
    vec3 col    = colorGrade(rawCol, uSketchMode, uDarkenBg);

    float edge         = texture2D(uEdgeTexture, uv).r;
    float breathPulse  = 0.5 + 0.5 * sin(uTime * 0.55 + vNoise * 6.28);
    float colLum       = dot(col, vec3(0.299, 0.587, 0.114));
    float glowGuard    = 1.0 - smoothstep(0.4, 0.9, colLum);
    col += COL_GLOW * edge * breathPulse * 0.35 * glowGuard;

    float mycelium = myceliumPattern(uv, uTime) * uMyceliumDensity;
    mycelium *= smoothstep(0.05, 0.4, edge + 0.15);
    col = mix(col, col + COL_MYCELIUM, mycelium * 0.55);

    float warp = warpedFbm(uv * 1.8, uTime);
    col += COL_GLOW * 0.025 * warp * (1.0 - colLum);

    float grain = hash(uv + fract(uTime * 0.007)) * 2.0 - 1.0;
    col += grain * 0.018;

    vec2 vig = uv - 0.5;
    float vignette = smoothstep(0.0, 1.0, 1.0 - dot(vig, vig) * 2.8);
    col *= vignette;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;


// ─────────────────────────────────────────────
// PARTICLE SYSTEM — VERTEX SHADER
// GPU particles flow along edge lines
// ─────────────────────────────────────────────
export const PARTICLE_VERTEX = /* glsl */ `
  ${NOISE_GLSL}

  uniform float     uTime;
  uniform sampler2D uEdgeTexture;
  uniform vec2      uMouse;
  uniform float     uMouseVelocity;
  uniform float     uParticleSize;
  uniform float     uFlowSpeed;

  attribute float   aSpeed;
  attribute vec2    aUvOrigin;
  attribute float   aPhase;

  varying float vAlpha;
  varying float vEdge;
  varying vec3  vColor;

  void main() {
    // Sample edge strength at this particle's UV origin
    float edge = texture2D(uEdgeTexture, aUvOrigin).r;
    vEdge = edge;

    // Curl-noise flow field
    float t = uTime * uFlowSpeed * aSpeed + aPhase;
    vec2 flow = curlNoise(aUvOrigin * 3.0 + t * 0.1, 0.01);
    vec2 slowDrift = flow * 0.015 * edge;

    // Lifecycle: particles drift then reset
    float cycle = fract(t * 0.1 + aPhase);
    float fadeIn  = smoothstep(0.0, 0.1, cycle);
    float fadeOut = smoothstep(1.0, 0.85, cycle);
    vAlpha = fadeIn * fadeOut * edge;

    // Position
    vec3 pos = position;
    pos.xy += slowDrift;

    // Mouse repulsion
    vec2 toMouse = uMouse * 0.5 - pos.xy;
    float mouseDist = length(toMouse);
    float repulsion = smoothstep(0.3, 0.0, mouseDist) * uMouseVelocity * 0.1;
    pos.xy -= normalize(toMouse + 0.001) * repulsion;

    // Breathing Z
    pos.z += sin(uTime * 0.5 + aPhase * 6.28) * 0.02;

    // Color: pale bone-white to green based on edge strength
    float greenTint = edge * 0.5 + noise(aUvOrigin * 10.0 + uTime * 0.1) * 0.3;
    vColor = mix(
      vec3(0.85, 0.88, 0.80),  // bone white
      vec3(0.30, 0.75, 0.40),  // mycelium green
      greenTint
    );

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    // Size varies with edge strength and depth.
    // NOTE: previous constant (300.0) produced 600px+ circles that
    // blew out the whole frame on overlap. 14.0 keeps dots in a sane
    // pixel range at our camera distance (~2.2 units); the clamp is
    // a hard safety net regardless of slider extremes.
    float rawSize = uParticleSize * (edge * 1.6 + 0.4) * (14.0 / -mvPosition.z);
    gl_PointSize = clamp(rawSize, 1.0, 32.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// ─────────────────────────────────────────────
// PARTICLE SYSTEM — FRAGMENT SHADER
// Soft glowing dots
// ─────────────────────────────────────────────
export const PARTICLE_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vEdge;
  varying vec3  vColor;

  void main() {
    // Soft circular particle
    vec2 coord = gl_PointCoord - 0.5;
    float dist = length(coord);

    // Inner bright core + soft halo
    float core = smoothstep(0.15, 0.0, dist);
    float halo = smoothstep(0.5, 0.0, dist) * 0.3;
    float alpha = (core + halo) * vAlpha;

    if (alpha < 0.01) discard;

    // Slight color shift at center
    vec3 col = mix(vColor * 1.5, vColor * 0.8, dist * 2.0);

    gl_FragColor = vec4(col, alpha);
  }
`;

// ─────────────────────────────────────────────
// MYCELIUM LINES — VERTEX
// Thin procedural growth lines
// ─────────────────────────────────────────────
export const MYCELIUM_VERTEX = /* glsl */ `
  ${NOISE_GLSL}

  uniform float uTime;
  uniform float uGrowth;

  attribute float aProgress;
  attribute float aSpeed;
  attribute float aThickness;

  varying float vProgress;
  varying float vAlpha;

  void main() {
    vProgress = aProgress;

    // Lines "grow" in — reveal via progress
    float reveal = step(aProgress, uGrowth + noise(position.xy * 5.0) * 0.1);
    vAlpha = reveal * (0.3 + 0.7 * (1.0 - aProgress));

    vec3 pos = position;
    // Slight organic wiggle
    pos.xy += vec2(
      fbm(pos.xy * 8.0 + uTime * 0.05) * 0.005,
      fbm(pos.yx * 8.0 + uTime * 0.04) * 0.005
    );

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// ─────────────────────────────────────────────
// MYCELIUM LINES — FRAGMENT
// ─────────────────────────────────────────────
export const MYCELIUM_FRAGMENT = /* glsl */ `
  uniform vec3  uColor;
  uniform float uTime;

  varying float vProgress;
  varying float vAlpha;

  void main() {
    float pulse = 0.6 + 0.4 * sin(uTime * 1.5 - vProgress * 15.0);
    gl_FragColor = vec4(uColor * pulse, vAlpha * 0.6);
  }
`;

// ─────────────────────────────────────────────
// POST-PROCESS: FILM GRAIN + SCANLINES (custom effect pass)
// ─────────────────────────────────────────────
export const GRAIN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const GRAIN_FRAGMENT = /* glsl */ `
  ${NOISE_GLSL}

  uniform sampler2D tDiffuse;
  uniform float     uTime;
  uniform float     uGrainAmount;
  uniform float     uScanlineIntensity;
  uniform bool      uScanlines;
  uniform vec2      uResolution;

  varying vec2 vUv;

  void main() {
    vec4 col = texture2D(tDiffuse, vUv);

    // Film grain
    float grain = hash(vUv + fract(uTime * 0.001)) * 2.0 - 1.0;
    col.rgb += grain * uGrainAmount;

    // Scanlines
    if (uScanlines) {
      float scanY = floor(vUv.y * uResolution.y / 2.0);
      float scan = mod(scanY, 2.0) < 1.0 ? 1.0 : (1.0 - uScanlineIntensity * 0.15);
      col.rgb *= scan;
    }

    // Subtle warm-to-cold vignette (dark green at edges)
    vec2 vig = vUv - 0.5;
    float v = 1.0 - dot(vig, vig) * 2.5;
    v = clamp(v, 0.0, 1.0);
    col.rgb *= mix(vec3(0.05, 0.12, 0.08), vec3(1.0), v);

    gl_FragColor = clamp(col, 0.0, 1.0);
  }
`;