/** GLSL for the organism (points) and the atmosphere behind it. */

export const VERT = /* glsl */ `
attribute vec3 aTo;
attribute vec3 aFromV;
attribute vec3 aToV;
attribute vec4 aRand;

uniform float uTime;
uniform float uFlowT;
uniform float uMix;
uniform float uStagger;
uniform float uTurb;
uniform float uEntropy;
uniform float uSize;
uniform float uPx;
uniform float uMaxPx;
uniform float uFocus;
uniform float uAperture;
uniform float uAlpha;
uniform float uForce;
uniform float uPulseT;
uniform vec3 uRayO;
uniform vec3 uRayD;
uniform vec3 uPulseO;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;

varying vec3 vColor;
varying float vAlpha;
varying float vBlur;

vec3 field(vec3 p, float t) {
  return 0.5 * vec3(
    sin(p.y * 1.7 + t) + sin(p.z * 2.3 - t * 0.7),
    sin(p.z * 1.9 + t * 1.1) + sin(p.x * 2.1 + t * 0.6),
    sin(p.x * 1.6 - t * 0.9) + sin(p.y * 2.5 + t * 0.8)
  );
}

void main() {
  // staggered morph: every particle leaves and arrives on its own schedule
  float m = clamp(uMix * (1.0 + uStagger) - aRand.x * uStagger, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 p = mix(position, aTo, m);
  vec3 v = mix(aFromV, aToV, m);

  // stream along the filament, fading in and out at each end
  float f = fract(uFlowT * (0.55 + 0.9 * aRand.w) + aRand.y);
  p += v * (f - 0.5);
  float life = sin(f * 3.14159265);

  // turbulence: a breath at rest, a storm in transition
  vec3 n = field(p * 0.9, uTime * 0.35) + 0.45 * field(p * 2.6 + 3.1, uTime * 0.6);
  float amp = 0.012 + uTurb * (0.2 + 0.9 * aRand.z) + uEntropy * (0.12 + 0.88 * aRand.x);
  p += n * amp;

  // attention: the cursor's ray parts and twists the structure around it
  vec3 rel = p - uRayO;
  vec3 perp = rel - uRayD * dot(rel, uRayD);
  float d = length(perp);
  float infl = exp(-d * d * 5.5) * uForce;
  p += (perp / (d + 0.0001)) * infl * 0.2 + cross(uRayD, perp) * infl * 1.1;

  // impulse: a shockwave travelling outward from a click
  float pd = length(p - uPulseO);
  float w = exp(-pow(pd - uPulseT * 1.9, 2.0) * 14.0) * exp(-uPulseT * 1.2);
  p += normalize(p - uPulseO + 0.0001) * w * 0.3;

  float energy = clamp(infl * 1.2 + w * 1.6, 0.0, 1.5);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = max(-mv.z, 0.001);

  // thin-lens depth of field
  float coc = abs(depth - uFocus) * uAperture;
  float base = uSize * (0.55 + 0.9 * aRand.z) * (1.0 + energy * 0.8);
  float sizeW = base + coc;
  float px = sizeW * uPx / depth;
  gl_PointSize = clamp(px, 1.0, uMaxPx);

  float areaComp = (base * base) / (sizeW * sizeW);
  float sub = min(px, 1.0);
  vAlpha = uAlpha
    * mix(1.0, life, 0.88)
    * mix(areaComp, 1.0, 0.1)
    * sub * sub
    * (0.55 + energy)
    * smoothstep(0.3, 1.6, depth);
  vBlur = clamp(coc / base * 0.4, 0.0, 1.0);

  float cm = smoothstep(0.5, 0.96, aRand.z + energy * 0.35);
  vColor = mix(uColA, uColB, cm) + uColC * energy * 0.55;
  vColor *= mix(1.0, 0.5, smoothstep(uFocus + 0.5, uFocus + 5.0, depth));
}
`;

export const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vBlur;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float core = exp(-d * d * 3.4);
  float disc = smoothstep(1.0, 0.8, d) * (0.62 + 0.55 * smoothstep(0.4, 0.95, d));
  float a = mix(core, disc, vBlur);
  gl_FragColor = vec4(vColor, a * vAlpha);
}
`;

export const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const BG_FRAG = /* glsl */ `
varying vec2 vUv;
uniform vec2 uCenter;
uniform vec3 uTint;
uniform float uTime;
uniform float uAspect;
uniform float uGlow;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return s;
}

void main() {
  vec2 q = vUv - uCenter;
  q.x *= uAspect;
  float r = length(q);
  float n = fbm(q * 1.7 + vec2(uTime * 0.02, -uTime * 0.014));
  float glow = exp(-r * r * 2.6) * (0.35 + 1.1 * n);

  vec3 col = vec3(0.027, 0.027, 0.031);
  col += uTint * glow * uGlow * 0.13;

  // a faint counter-light of smoke on the opposite side
  vec2 q2 = vUv - (1.0 - uCenter);
  q2.x *= uAspect;
  col += vec3(0.42, 0.36, 0.5) * exp(-dot(q2, q2) * 1.8) * 0.03 * (0.4 + 1.2 * fbm(q2 * 2.1 + 7.0 + uTime * 0.01));

  vec2 vv = (vUv - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - 0.4 * smoothstep(0.35, 1.25, length(vv));

  // film grain doubles as dither, so the dark gradients never band
  col += (hash(gl_FragCoord.xy + fract(uTime * 0.37) * 91.0) - 0.5) * 0.022;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;
