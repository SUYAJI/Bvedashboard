// Two passes. The first draws a small, soft map of where the ground is alive and where the mist
// lies. The second lays that map over the photograph at full size, so the detail stays sharp and
// the expensive noise is only worked out for a fraction of the pixels.

export const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vAt;
void main() {
  vAt = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

/** The most places on one piece of ground that can come to life on their own. */
export const MAX_SPOTS = 20;

/** r: how alive the ground is, g: how thick the mist, b: the edge where one gives way to the other. */
export const MAP = `#version 300 es
precision highp float;
in vec2 vAt;
out vec4 color;
uniform float uAspect;
uniform float uTime;
uniform int uCount;
uniform vec4 uSpots[${MAX_SPOTS}];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1;
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec2 p = vec2(vAt.x * uAspect, vAt.y);
  // The edge of what is alive is ragged, the way growth is, and never quite still.
  float ragged = fbm(p * 5.0 + uTime * 0.02) - 0.5;
  float alive = 0.0;
  for (int i = 0; i < uCount; i++) {
    vec4 s = uSpots[i];
    if (s.w < 0.004) continue;
    float reach = s.z * mix(0.35, 1.0, s.w);
    float d = length(p - vec2(s.x * uAspect, s.y)) / reach + ragged * 0.85;
    float here = smoothstep(1.05, 0.45, d) * smoothstep(0.0, 0.5, s.w);
    alive += here - alive * here;
  }
  vec2 drift = vec2(uTime * 0.012, uTime * 0.004);
  float bank = fbm(p * 1.5 + drift + fbm(p * 2.2 - drift * 1.4));
  float mist = smoothstep(0.18, 0.78, bank);
  color = vec4(alive, mist, 4.0 * alive * (1.0 - alive), 1.0);
}`;

export const GROUND = `#version 300 es
precision highp float;
in vec2 vAt;
out vec4 color;
uniform sampler2D uPhoto;
uniform sampler2D uMap;
/** Which part of the photograph fills the stage: offset, then size. */
uniform vec4 uCover;
uniform float uMist;
/** Light added to each colour, for a photograph taken dark or cold. */
uniform vec3 uGain;
uniform float uRich;

void main() {
  vec3 photo = texture(uPhoto, uCover.xy + vec2(vAt.x, 1.0 - vAt.y) * uCover.zw).rgb;
  vec3 map = texture(uMap, vAt).rgb;
  float light = dot(photo, vec3(0.299, 0.587, 0.114));

  // Asleep: most of the colour gone, and what is left leaning cold.
  vec3 cold = mix(vec3(light), photo, 0.2) * vec3(0.92, 0.99, 1.07);
  cold = 0.15 + cold * 0.84;

  // Awake: the photograph as it was taken, a little richer.
  vec3 warm = photo * uGain;
  float warmth = dot(warm, vec3(0.299, 0.587, 0.114));
  warm = mix(vec3(warmth), warm, uRich);

  // Mist settles into the dark low places and leaves the tops standing out of it.
  float veil = uMist * (0.36 + 0.56 * map.g) * (1.08 - 0.42 * light) * (1.0 - map.r);
  vec3 seen = mix(mix(cold, warm, map.r), vec3(0.945, 0.942, 0.925), clamp(veil, 0.0, 0.93));
  seen += vec3(1.0, 0.8, 0.52) * map.b * 0.09;
  color = vec4(seen, 1.0);
}`;
