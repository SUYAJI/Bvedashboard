// GLSL for Blue's sphere: a wobbling glass ball holding layered sheets of light.

export const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

export const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;     // flow clock, already scaled by state speed
uniform float uClock;    // wall clock, for slow drifts that ignore state
uniform float uAmp;      // how far the sheets fold
uniform float uSpread;   // distance between sheets
uniform float uWobble;   // silhouette deformation
uniform float uGlow;     // centre light
uniform float uBody;     // milkiness of the glass (higher on light grounds)
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uLight;
out vec4 outColor;

const int STEPS = 60;
const int SHEETS = 4;
const float IOR = 1.16;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise1(float x) {
  float i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash21(vec2(i, 7.0)), hash21(vec2(i + 1.0, 7.0)), f);
}

mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

// One sheet: a surface that folds through the ball. Returns (density, ridge, shade).
vec3 sheet(vec3 p, float k) {
  float t = uTime;
  vec3 q = rotZ(0.55 + k * 0.9 + 0.12 * sin(t * 0.21 + k)) * rotY(t * (0.16 + 0.05 * k) + k * 2.1) * rotX(0.5 * sin(t * 0.13 + k * 1.7)) * p;
  float fold = sin(q.x * (2.1 + 0.4 * k) + t * 0.55 + k * 1.9) * cos(q.z * (1.7 + 0.3 * k) - t * 0.4 + k);
  float h = q.y - (k - 1.5) * uSpread - uAmp * fold;
  float width = 0.085 + 0.03 * sin(q.x * 1.8 + k * 2.0 + t * 0.3);
  float body = exp(-h * h / (width * width));
  float ribs = 0.72 + 0.28 * sin(q.x * 13.0 + q.z * 7.0 + k * 4.0);
  float ridge = exp(-h * h / (width * width * 0.035));
  float shade = 0.5 + 0.5 * sin(q.x * 2.3 - q.z * 1.4 + fold * 1.6 + k * 1.3);
  return vec3(body * ribs, ridge, shade);
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y) * 1.16;
  float ang = atan(p.y, p.x);
  float rim = 1.0 + uWobble * (0.55 * sin(2.0 * ang + uClock * 0.9) + 0.35 * sin(3.0 * ang - uClock * 0.63 + 1.3) + 0.2 * sin(5.0 * ang + uClock * 1.31));
  vec2 q = p / rim;
  float r = length(q);
  float aa = 2.4 / min(uRes.x, uRes.y);
  float mask = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
  if (mask <= 0.0) { outColor = vec4(0.0); return; }

  float z = sqrt(max(1.0 - r * r, 0.0));
  vec3 n = vec3(q, z);
  vec3 rd = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / IOR);
  float span = max(-2.0 * dot(n, rd), 0.0);
  float stepLen = span / float(STEPS);
  float jitter = hash21(gl_FragCoord.xy + fract(uClock) * 61.0);

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float overlap = 0.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 pos = n + rd * (float(i) + jitter) * stepLen;
    float inside = smoothstep(1.0, 0.82, length(pos));
    float seen = 0.0;
    for (int s = 0; s < SHEETS; s++) {
      float k = float(s);
      vec3 d = sheet(pos, k);
      float a = clamp(d.x * inside * stepLen * (6.5 + 1.5 * k), 0.0, 1.0);
      vec3 c = mix(uDeep, uMid, smoothstep(0.0, 0.6, d.z));
      c = mix(c, uLight, smoothstep(0.55, 1.0, d.z));
      c += vec3(1.0) * d.y * 0.55;
      col += (1.0 - alpha) * a * c;
      alpha += (1.0 - alpha) * a;
      seen += d.x;
    }
    overlap += max(seen - 1.0, 0.0) * stepLen;
  }

  // Where sheets cross, a little pink and cyan, as light splitting in glass.
  col += overlap * 0.5 * mix(vec3(1.0, 0.55, 0.85), vec3(0.45, 1.0, 0.95), 0.5 + 0.5 * sin(ang * 2.0 + uClock * 0.5));

  // Centre light with slow rays, and drifting specks.
  float rays = noise1(ang * 6.0 + uClock * 0.22) * noise1(ang * 13.0 - uClock * 0.17 + 9.0);
  float star = uGlow * (0.95 * exp(-r * 5.2) + 1.6 * rays * rays * exp(-r * 3.1));
  vec2 cell = floor(q * 15.0 + vec2(uClock * 0.05, -uClock * 0.04));
  vec2 inCell = fract(q * 15.0 + vec2(uClock * 0.05, -uClock * 0.04)) - 0.5;
  float seed = hash21(cell);
  vec2 off = (vec2(hash21(cell + 3.1), hash21(cell + 8.7)) - 0.5) * 0.7;
  float speck = step(0.72, seed) * smoothstep(0.075, 0.0, length(inCell - off)) * (0.5 + 0.5 * sin(uClock * (1.0 + seed * 3.0) + seed * 40.0));
  float light = star + speck * uGlow * 0.9 * exp(-r * 1.4);
  col += vec3(1.0, 0.99, 0.97) * light;
  alpha = clamp(alpha + light * 0.7, 0.0, 1.0);

  // The glass itself: a milky body, a bright rim that shifts cyan to pink, and two highlights.
  float fres = pow(1.0 - z, 2.6);
  vec3 bodyTint = mix(uLight, vec3(1.0), 0.86);
  float bodyA = uBody * (0.35 + 0.65 * z) * (1.0 - alpha);
  col += bodyTint * bodyA;
  alpha += bodyA;
  vec3 rimTint = mix(mix(uLight, vec3(1.0), 0.45), vec3(1.0, 0.72, 0.92), 0.35 + 0.35 * sin(ang * 2.0 - uClock * 0.4));
  col = mix(col, rimTint, fres * 0.62);
  alpha = clamp(alpha + fres * 0.75, 0.0, 1.0);
  vec3 hv = normalize(vec3(-0.42, 0.58, 0.7));
  float spec = pow(max(dot(n, hv), 0.0), 150.0) * 0.6 + pow(max(dot(n, hv), 0.0), 9.0) * 0.1;
  float under = pow(max(dot(n, normalize(vec3(0.5, -0.62, 0.6))), 0.0), 26.0) * 0.28;
  col += vec3(1.0) * (spec + under);
  alpha = clamp(alpha + spec + under, 0.0, 1.0);

  col = min(col, vec3(1.0));
  outColor = vec4(col * mask, alpha * mask);
}`;
