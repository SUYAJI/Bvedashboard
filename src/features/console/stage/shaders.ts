// The programs the stage is drawn with. Everything is light on dark, so most of it is added up.

const HEAD = `#version 300 es
precision highp float;
`;

const CAMERA = `uniform mat4 viewMatrix, projectionMatrix;
`;

/** The Portland map. Its streets sleep in blue, and wake to gold around the pods that are busy. */
export const CITY = {
  vertex: `${HEAD}${CAMERA}in vec3 position; in vec2 uv; out vec2 vUv; out vec3 vAt;
void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragment: `${HEAD}in vec2 vUv; in vec3 vAt; out vec4 o;
uniform sampler2D tStreets, tLand; uniform vec3 uPods[12]; uniform float uAlpha, uTime; uniform vec2 uHeart;
void main() {
  float lamps = pow(texture(tStreets, vUv).r, 1.18);
  float land = texture(tLand, vUv).r;
  float wake = 0.;
  for (int i = 0; i < 12; i++) { vec2 d = vAt.xz - uPods[i].xy; wake += uPods[i].z * exp(-dot(d, d) * 3.4); }
  wake = min(wake, 1.25);
  float lit = smoothstep(.02, .85, wake);
  vec3 asleep = vec3(.13, .20, 1.) * .62, awake = vec3(1., .69, .34) * 1.28;
  vec3 colour = mix(asleep, awake, lit) * lamps;
  colour += vec3(.030, .058, .20) * land * (1. - lit * .35) + vec3(.16, .075, .02) * land * lit * .55;
  float far = length((vAt.xz - uHeart) * vec2(1., 1.2));
  vec2 e = smoothstep(vec2(0.), vec2(.09, .16), vUv) * smoothstep(vec2(0.), vec2(.09, .16), 1. - vUv);
  o = vec4(colour * smoothstep(5.1, 1.9, far) * e.x * e.y * uAlpha, 1.);
}`,
};

/** One floor of the system: the heart of the city on a sheet of glass, in one colour. */
export const FLOOR = {
  vertex: `${HEAD}${CAMERA}in vec3 position; in vec2 uv, side; uniform float uY; out vec2 vUv, vSide;
void main() { vUv = uv; vSide = side; gl_Position = projectionMatrix * viewMatrix * vec4(position.x, uY, position.z, 1.); }`,
  fragment: `${HEAD}in vec2 vUv, vSide; out vec4 o;
uniform sampler2D tStreets, tLand; uniform vec3 uTint; uniform float uAlpha, uLit; uniform vec2 uSize;
void main() {
  vec2 q = abs(vSide) * uSize - uSize + .22;
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .22;
  float w = fwidth(edge);
  float inside = smoothstep(w, -w, edge);
  float rim = smoothstep(w * 2.2, 0., abs(edge + w * 1.2));
  float lamps = texture(tStreets, vUv).r;
  float land = texture(tLand, vUv).r;
  vec3 colour = uTint * (lamps * mix(.32, .95, uLit) + land * .10 + .035) + vec3(.02, .03, .09);
  colour += uTint * rim * mix(.5, 1.1, uLit);
  float solid = inside * mix(.5, .74, uLit);
  o = vec4(colour * inside, solid) * uAlpha;
}`,
};

/** The country at night, seen once the camera is far enough up. */
export const COUNTRY = {
  vertex: CITY.vertex,
  fragment: `${HEAD}in vec2 vUv; in vec3 vAt; out vec4 o; uniform sampler2D tLights; uniform float uAlpha;
void main() {
  vec2 e = smoothstep(vec2(0.), vec2(.07, .1), vUv) * smoothstep(vec2(0.), vec2(.07, .1), 1. - vUv);
  o = vec4(texture(tLights, vUv).rgb * 1.45 * e.x * e.y * uAlpha, 1.);
}`,
};

/** Things given: an arc from one pod to another on the day it happened, with a light travelling along it. */
export const ARCS = {
  vertex: `${HEAD}${CAMERA}in vec2 along; in vec3 a, b; in vec4 info; in vec3 tint;
uniform float uDay, uTrail, uRise, uWidth, uLoop, uTime; uniform vec2 uScreen;
out float vT, vAge, vSide; out vec3 vTint;
vec4 at(float t) {
  vec3 p = mix(a, b, t); float len = length(b - a);
  p.y += (len * .34 + .06) * uRise * (4. * t * (1. - t)) * (.8 + .4 * info.z);
  return projectionMatrix * viewMatrix * vec4(p, 1.);
}
void main() {
  float age = mix(uDay - info.x, fract(uTime * .11 + info.z) * uTrail, uLoop);
  vT = along.x; vSide = along.y; vAge = age / uTrail; vTint = tint;
  vec4 here = at(along.x), next = at(along.x + .02);
  vec2 dir = normalize((next.xy / next.w - here.xy / here.w) * uScreen + vec2(1e-5, 0.));
  float w = uWidth * (.7 + .6 * info.y);
  here.xy += vec2(-dir.y, dir.x) * along.y * w / uScreen * here.w * 2.;
  gl_Position = (age < 0. || age > uTrail) ? vec4(2., 2., 2., 1.) : here;
}`,
  fragment: `${HEAD}in float vT, vAge, vSide; in vec3 vTint; out vec4 o; uniform float uAlpha, uRest;
void main() {
  float head = vAge * 4.2;
  float tail = head - vT;
  float light = tail > 0. ? exp(-tail * 5.) : 0.;
  float spark = exp(-pow(tail * 26., 2.));
  float rest = step(vT, head) * uRest * (1. - vAge);
  float soft = 1. - vSide * vSide;
  o = vec4(vTint * (light * .85 + rest) + vec3(1.) * spark * .9, 1.) * soft * uAlpha;
  o.a = 0.;
}`,
};

/** The 144 people. Each is a point that stands wherever the area being looked at puts them. */
export const PEOPLE = {
  vertex: `${HEAD}${CAMERA}in vec3 position; in vec4 tint; uniform float uSize, uDpr; out vec4 vTint;
void main() {
  vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
  vTint = tint; gl_PointSize = clamp(uSize * (.55 + tint.a) / -p.z, 5., 80.) * uDpr;
}`,
  fragment: `${HEAD}in vec4 vTint; out vec4 o; uniform float uAlpha;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float core = smoothstep(.36, .2, d), halo = pow(max(0., 1. - d), 2.2);
  o = vec4((vTint.rgb * halo * .62 + mix(vTint.rgb, vec3(1.), .55) * core) * uAlpha, 0.);
}`,
};

/** Rings lying flat: a place, with its ring closed as far as it is built, or a step of the Academy. */
export const RINGS = {
  vertex: `${HEAD}${CAMERA}in vec2 corner; in vec4 at; in vec4 state; in vec3 tint; uniform float uLift;
out vec2 vP; out vec4 vState; out vec3 vTint;
void main() { vP = corner; vState = state; vTint = tint;
  gl_Position = projectionMatrix * viewMatrix * vec4(at.x + corner.x * at.w, at.y + uLift, at.z + corner.y * at.w, 1.); }`,
  fragment: `${HEAD}in vec2 vP; in vec4 vState; in vec3 vTint; out vec4 o; uniform float uAlpha, uTime;
void main() {
  float r = length(vP), w = fwidth(r);
  float turn = fract(atan(vP.x, vP.y) / 6.28318 + 1.);
  float line = smoothstep(w * 1.6 + vState.z, vState.z, abs(r - .8));
  float drawn = step(turn, vState.x);
  float breath = .75 + .25 * sin(uTime * 1.6 + vState.w * 6.28);
  float fill = (1. - smoothstep(0., .8, r)) * vState.y * breath;
  float light = line * mix(.16, 1., drawn) + fill * .75 + smoothstep(1., .8, r) * step(.8, r) * vState.y * .22;
  o = vec4(vTint * light * uAlpha, 0.);
}`,
};

/** A column of light over each pod, as tall as what its people have given so far. */
export const BEAMS = {
  vertex: `${HEAD}${CAMERA}in vec2 corner; in vec4 at; in vec3 tint; uniform float uWide; out vec2 vP; out vec3 vTint;
void main() { vP = corner; vTint = tint;
  vec3 right = vec3(viewMatrix[0][0], 0., viewMatrix[2][0]);
  vec3 p = at.xyz + right * corner.x * uWide + vec3(0., corner.y * at.w, 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragment: `${HEAD}in vec2 vP; in vec3 vTint; out vec4 o; uniform float uAlpha;
void main() {
  float across = exp(-vP.x * vP.x * 9.), core = exp(-vP.x * vP.x * 160.);
  float up = pow(1. - vP.y, 1.5) * .8 + .12 * (1. - vP.y);
  o = vec4((vTint * across * .62 + mix(vTint, vec3(1.), .5) * core * 1.1) * up * uAlpha, 0.);
}`,
};

/** Each pod's ninety days as a ridge, one behind another, dark below its line so the nearer hides the further. */
export const RIDGES = {
  vertex: `${HEAD}${CAMERA}in vec3 position; in vec3 info; out float vUnder, vDay, vHigh, vPod;
void main() { vUnder = (1. - info.x) * position.y; vHigh = info.y; vDay = info.z; vPod = position.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position.x, position.y * info.x, position.z, 1.); }`,
  fragment: `${HEAD}in float vUnder, vDay, vHigh, vPod; out vec4 o; uniform float uAlpha, uDay, uToday;
void main() {
  float w = fwidth(vUnder);
  float line = 1. - smoothstep(w * 1.1, w * 3., vUnder);
  float gone = smoothstep(.6, -.6, vDay - uDay);
  float now = exp(-pow((vDay - uDay) * .9, 2.));
  vec3 cold = vec3(.20, .30, 1.), warm = vec3(1., .72, .38);
  vec3 c = mix(cold, warm, smoothstep(.06, .62, vHigh));
  float dash = vDay > uToday ? step(.38, fract(vDay * .5)) : 1.;
  float lit = mix(.26 * dash, 1., gone);
  vec3 body = vec3(.012, .02, .066) + c * exp(-vUnder * 5.) * .16 * gone;
  o = vec4(mix(body, c * 1.15, line * lit) + vec3(1.) * now * line * .7, 1.) * uAlpha;
}`,
};
