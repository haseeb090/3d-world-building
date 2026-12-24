// A little clear water over ribbed sand, and the light that comes through it.
//   ripples   how the face of the water leans at every place, drawn once a picture into a square that
//             repeats (TILE metres)
//   net       the bright net on the sand: a fine sheet of light is sent down through those ripples
//             and is as bright, where it lands, as it has been drawn together (after Evan Wallace)
//   sand      its ribs and their slopes, and its grains one by one, drawn once as the scene loads
import { MIRROR_HEAD } from "../world/mirror"
import { BED } from "./shore.js"

export const TILE = 12
export const GRAINS = 0.8 // metres across the square of grains
export const RINGS = 11

const n = (value) => Number(value).toFixed(5)
const TAU = Math.PI * 2
let state = 5
const random = () => {
  state = (state * 48271) % 2147483647
  return state / 2147483647
}
// Waves from every side, each a whole number of times across the square, so that it repeats.
const WAVES = Array.from({ length: 24 }, (_, index) => {
  const long = 0.24 * 6 ** (random() ** 1.1) // metres from crest to crest
  const turn = (index * 0.618 + random() * 0.08) * TAU
  const [x, z] = [Math.round((Math.cos(turn) * TILE) / long), Math.round((Math.sin(turn) * TILE) / long)]
  const far = Math.hypot(x, z) * (TAU / TILE)
  return { x: (x * TAU) / TILE, z: (z * TAU) / TILE, lean: (0.5 + 0.5 * random()) * (6 / far) ** 0.55, pace: 0.42 * Math.sqrt(far), from: random() * TAU }
})
// Ribs of sand: many waves nearly alike, whose sum runs true for a way and then splits or joins, as
// ribs on a beach do.
const RIBS = Array.from({ length: 15 }, () => {
  const swing = () => (random() + random() + random()) / 1.5 - 1
  return { x: (Math.round(swing() * 6) * TAU) / TILE, z: (Math.round(24 + swing() * 4) * TAU) / TILE, from: random() * TAU }
})

export const FLAT_VERTEX = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`
export const FLAT = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 outColor;
uint stir(uint a) { a = (a ^ 61u) ^ (a >> 16); a *= 9u; a ^= a >> 4; a *= 0x27d4eb2du; return a ^ (a >> 15); }
float dot1(ivec2 c, int every) { c = ((c % every) + every) % every; return float(stir(uint(c.x) + stir(uint(c.y) + uint(every) * 131u)) & 65535u) / 65535.0; }
`

export const RIPPLES = /* glsl */ `
${FLAT}
uniform float uSeconds;
void main() {
  vec2 at = vUv * ${n(TILE)}, lean = vec2(0.0);
  ${WAVES.map(({ x, z, lean, pace, from }) => `lean += vec2(${n(x)}, ${n(z)}) * ${n(lean / Math.hypot(x, z))} * cos(dot(at, vec2(${n(x)}, ${n(z)})) + uSeconds * ${n(pace)} + ${n(from)});`).join("\n  ")}
  outColor = vec4(lean * 0.026, 0.0, 1.0);
}
`

export const SAND = /* glsl */ `
${FLAT}
float cloud(vec2 at, int every) {
  vec2 p = at * float(every); ivec2 c = ivec2(floor(p)); vec2 u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(dot1(c, every), dot1(c + ivec2(1, 0), every), u.x), mix(dot1(c + ivec2(0, 1), every), dot1(c + ivec2(1, 1), every), u.x), u.y);
}
float height(vec2 uv) {
  vec2 at = uv * ${n(TILE)}, sum = vec2(0.0);
  float turn;
  ${RIBS.map(({ x, z, from }) => `turn = dot(at, vec2(${n(x)}, ${n(z)})) + ${n(from)}; sum += vec2(cos(turn), sin(turn));`).join("\n  ")}
  float held = smoothstep(0.4, 2.6, length(sum));
  turn = atan(sum.y, sum.x);
  // Each rib leans over a little, with a round trough and a finer crest.
  float rib = 0.5 + 0.5 * cos(turn + 0.55 * sin(turn));
  rib = mix(0.35, pow(rib, 1.35), held);
  return rib * 0.052 + 0.03 * cloud(uv, 9) + 0.014 * cloud(uv, 41) + 0.004 * cloud(uv, 160);
}
void main() {
  float e = 1.0 / 1024.0;
  vec2 lean = vec2(height(vUv + vec2(e, 0.0)) - height(vUv - vec2(e, 0.0)), height(vUv + vec2(0.0, e)) - height(vUv - vec2(0.0, e))) / (2.0 * e * ${n(TILE)});
  outColor = vec4(lean, height(vUv) / 0.095, 0.55 * cloud(vUv, 23) + 0.45 * cloud(vUv + 0.31, 67));
}
`

// Grains, each a small dome of its own size and shade: fine ones side by side, and coarser ones lying
// on them. Which way the dome leans here (red, green), its shade (blue), and how open it lies (alpha:
// dark in the gaps and along a foot).
export const GRAIN = /* glsl */ `
${FLAT}
vec2 lies(ivec2 c, int every) { return vec2(dot1(c, every), dot1(c + 1000, every)); }
void main() {
  int every = 132;
  vec2 p = vUv * float(every), f = fract(p), near = vec2(9.0), to = vec2(0.0);
  ivec2 c = ivec2(floor(p)), whose = c;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 there = c + ivec2(x, y);
    vec2 off = vec2(x, y) + lies(there, every) - f;
    float far = length(off) - 0.3 * dot1(there + 500, every);
    if (far < near.x) { near.y = near.x; near.x = far; to = off; whose = there; } else near.y = min(near.y, far);
  }
  vec4 grain = vec4(-to * 0.8, dot1(whose + 77, every), smoothstep(0.0, 0.34, near.y - near.x));
  every = 58;
  p = vUv * float(every); f = fract(p); c = ivec2(floor(p));
  float top = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 there = c + ivec2(x, y);
    vec2 off = vec2(x, y) + lies(there, every) - f;
    float turn = 6.2832 * dot1(there + 300, every), wide = mix(0.16, 0.46, pow(dot1(there + 700, every), 1.6));
    off = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * off * vec2(1.0, 1.35);
    float high = wide * wide - dot(off, off);
    if (high > top) { top = high; high /= wide * wide; grain = vec4(-(off * vec2(1.0, 1.35) * mat2(cos(turn), sin(turn), -sin(turn), cos(turn))) / wide * 0.85, dot1(there + 77, every), smoothstep(0.0, 0.42, high)); }
  }
  outColor = vec4(clamp(grain.xy * 0.5 + 0.5, 0.0, 1.0), grain.zw);
}
`

// ---------------------------------------------------------------- what the sand and the water both read
export const SHORE = /* glsl */ `
uniform sampler2D uRipples;
uniform vec4 uRing[${RINGS}]; // what stands in the water: where, how wide, and how much it stirs it
uniform float uStirred;
uniform vec4 uFoot; // the bottle's: where it stands, and how it is turned (cos, sin)
uniform vec3 uSunTo;
${BED}
// Rings go out from what stands in it.
vec2 rings(vec2 at) {
  vec2 sum = vec2(0.0);
  for (int i = 0; i < ${RINGS}; i++) {
    vec2 to = at - uRing[i].xy;
    float far = length(to), off = far - uRing[i].z;
    sum += to / max(far, 0.001) * uRing[i].w * cos(off * 14.0 - uStirred * 1.4) * exp(-max(off, 0.0) * 1.5) * smoothstep(-0.05, 0.12, off) * (1.0 - smoothstep(1.4, 2.6, off));
  }
  return sum;
}
// How far off the bottle's foot a place is, and which way out.
float footOff(vec2 at, out vec2 way) {
  mat2 turn = mat2(uFoot.z, uFoot.w, -uFoot.w, uFoot.z);
  vec2 near = turn * (at - uFoot.xy), side = abs(near);
  float x = side.x - 0.605, z = side.y - 0.425, cut = (side.x + side.y) * 0.70711 - 0.6095;
  way = cut > max(x, z) ? vec2(0.70711) * sign(near) : x > z ? vec2(sign(near.x), 0.0) : vec2(0.0, sign(near.y));
  way = way * turn;
  return max(cut, max(x, z));
}
`

export const NET_VERTEX = /* glsl */ `
precision highp float;
precision highp int;
in vec3 position;
uniform vec4 uNetAt;
out float vTurned;
${SHORE}
// The ripples draw the light together more strongly than ones so low would, for the sake of the net.
vec2 lands(vec2 at) {
  vec2 lean = textureLod(uRipples, at / ${n(TILE)}, 0.0).xy + rings(at) * 0.55;
  vec3 way = refract(-uSunTo, vec3(0.0, 1.0, 0.0), 1.0 / 1.33);
  return at + (way.xz / -way.y - lean * 7.0) * bedAt(at);
}
void main() {
  vec2 at = uNetAt.xy + position.xy * uNetAt.z * 1.12;
  vec2 to = lands(at);
  float e = 0.02;
  vec2 x = lands(at + vec2(e, 0.0)) - lands(at - vec2(e, 0.0)), z = lands(at + vec2(0.0, e)) - lands(at - vec2(0.0, e));
  vTurned = (x.x * z.y - x.y * z.x) / (4.0 * e * e);
  gl_Position = vec4((to - uNetAt.xy) / (uNetAt.z * 0.5), 0.0, 1.0);
}
`
export const NET_FRAGMENT = /* glsl */ `
precision highp float;
in float vTurned;
out vec4 outColor;
void main() { outColor = vec4(1.0 / max(abs(vTurned), 0.1), 0.0, 0.0, 1.0); }
`

// ---------------------------------------------------------------- the sun, as it comes down here
export const SUNLIT = /* glsl */ `
uniform sampler2D uThrown; // what the bottle takes from the sun and what it throws (glass.js)
uniform vec4 uThrownAt;
uniform vec4 uThrownSet;
uniform float uThrownShare;
uniform float uDry;
vec3 pastBottle(vec2 at) {
  vec2 to = at - uThrownAt.xy;
  vec2 uv = vec2((dot(to, uThrownAt.zw) - uThrownSet.x) / uThrownSet.y, dot(to, vec2(-uThrownAt.w, uThrownAt.z)) / uThrownSet.z + 0.5);
  vec4 there = texture2D(uThrown, uv) * uThrownShare;
  vec2 edge = min(uv, 1.0 - uv);
  return mix(vec3(1.0), max(1.0 - there.a, 0.0) + there.rgb * 2.1, smoothstep(0.0, 0.02, min(edge.x, edge.y)));
}
`

// The sand is drawn with the world's own material, and these are put into it.
export const BEACH = {
  head: /* glsl */ `
varying vec3 vPlace;
uniform sampler2D uSand;
uniform sampler2D uGrain;
uniform sampler2D uNet;
uniform vec4 uNetAt;
uniform vec3 uHaze1;
uniform vec3 uClear;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
${SHORE}
${SUNLIT}
`,
  colour: /* glsl */ `
  // The line of sight bends as it goes in, so what is seen is a little off what lies straight ahead.
  vec3 shoreLook = normalize(vPlace - cameraPosition);
  vec3 shoreIn = cameraPosition + shoreLook * (cameraPosition.y / max(-shoreLook.y, 0.001));
  vec2 shoreLean = texture2D(uRipples, shoreIn.xz / ${n(TILE)}).xy + rings(shoreIn.xz);
  shoreLean *= 1.0 - smoothstep(10.0, 30.0, length(shoreIn - cameraPosition));
  vec3 shoreWay = refract(shoreLook, normalize(vec3(-shoreLean.x, 1.0, -shoreLean.y)), 1.0 / 1.33);
  float shoreDeep = bedAt(shoreIn.xz);
  vec2 shoreAt = shoreIn.xz + shoreWay.xz * (shoreDeep / max(-shoreWay.y, 0.05));
  shoreDeep = bedAt(shoreAt);
  vec4 shoreSand = texture2D(uSand, shoreAt / ${n(TILE)});
  // Turned, so that its rows never run with the window.
  vec4 shoreGrain = texture2D(uGrain, mat2(0.829, 0.559, -0.559, 0.829) * shoreAt / ${n(GRAINS)});
  // Pale quartz, here and there a grain of glass-green, amber or black.
  vec3 shoreStone = mix(vec3(0.68, 0.68, 0.60), vec3(0.92, 0.91, 0.84), smoothstep(0.10, 0.55, shoreGrain.b));
  shoreStone = mix(shoreStone, vec3(0.80, 0.74, 0.50), smoothstep(0.80, 0.84, shoreGrain.b));
  shoreStone = mix(shoreStone, vec3(0.42, 0.48, 0.43), smoothstep(0.93, 0.95, shoreGrain.b));
  shoreStone *= 0.62 + 0.44 * shoreGrain.a;
  diffuseColor.rgb = shoreStone * mix(vec3(0.70, 0.74, 0.66), vec3(1.06, 1.05, 1.0), smoothstep(0.08, 0.8, shoreSand.b)) * (0.86 + 0.28 * shoreSand.a);
  // The sun, bent down as it goes in too.
  vec3 shoreSun = -refract(-uSunTo, vec3(0.0, 1.0, 0.0), 1.0 / 1.33);
  vec2 shoreFrom = shoreAt + shoreSun.xz * (shoreDeep / shoreSun.y);
  vec2 shoreNet = (shoreAt - uNetAt.xy) / uNetAt.z;
  float shoreHere = 1.0 - smoothstep(0.30, 0.49, max(abs(shoreNet.x), abs(shoreNet.y)));
  vec2 shoreSplit = shoreSun.xz * 0.0035 / uNetAt.z;
  // Split as water splits it: aqua to one side and lemon to the other.
  vec3 shoreLines = vec3(texture2D(uNet, shoreNet + 0.5 - shoreSplit * 0.25).r, texture2D(uNet, shoreNet + 0.5).r, texture2D(uNet, shoreNet + 0.5 + shoreSplit).r);
  shoreLines = mix(vec3(1.0), 4.2 * shoreLines / (3.2 + shoreLines), shoreHere);
  vec3 shorePast = pastBottle(uDry > 0.0 ? shoreFrom + uSunTo.xz * (uDry / uSunTo.y) : shoreAt);
  // Half as bright again as it would be: the picture is exposed for the sand.
  vec3 shoreLit = shoreLines * shorePast * (uSunTo.y / shoreSun.y) * 1.7;
  vec2 shoreOut;
  float shoreShut = 1.0 - 0.62 * exp(-max(footOff(shoreAt, shoreOut), 0.0) / 0.10);
  float shoreFar = shoreDeep / shoreSun.y + shoreDeep / max(-shoreWay.y, 0.05);
  `,
  normal: /* glsl */ `
  vec2 shoreTip = shoreSand.xy + (shoreGrain.xy * 2.0 - 1.0) * 0.36;
  normal = normalize((viewMatrix * vec4(normalize(vec3(-shoreTip.x, 1.0, -shoreTip.y)), 0.0)).xyz);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    vec4 shoreShade = directionalShadowMatrix[0] * vec4(shoreFrom.x, 0.0, shoreFrom.y, 1.0);
  #endif
  `,
  sun: /* glsl */ `
  directLight.direction = normalize((viewMatrix * vec4(shoreSun, 0.0)).xyz);
  directLight.color *= shoreLit;
  `,
  // What the water takes out of the light on its way down and back, and the little it throws back.
  after: /* glsl */ `
  outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse * vec3(0.92, 1.0, 1.08) * shoreShut) * exp(-uClear * shoreFar);
  outgoingLight += uHaze1 * (1.0 - exp(-0.13 * shoreFar));
  `,
}

// ---------------------------------------------------------------- what stands in it
// A stone, a lime, a stalk: the part of it under the water. It is seen where the light from it comes up
// through the face, which is well above where it lies (`vertex`), it stands in the same broken sun as
// the sand, and as much water lies before it.
export const WADES = {
  vertex: /* glsl */ `
  if (vPlace.y < 0.0 && cameraPosition.y > 0.0) {
    vec2 wadeOff = vPlace.xz - cameraPosition.xz;
    float wadeFar = length(wadeOff), wadeIn = wadeFar;
    for (int i = 0; i < 6; i++) {
      float s = wadeIn / length(vec2(wadeIn, cameraPosition.y)) / 1.33;
      wadeIn = wadeFar + vPlace.y * s / sqrt(1.0 - s * s);
    }
    vec3 wadeUp = vec3(cameraPosition.x + wadeOff.x * wadeIn / wadeFar, 0.0, cameraPosition.z + wadeOff.y * wadeIn / wadeFar);
    vec3 wadeLook = normalize(wadeUp - cameraPosition);
    mvPosition = viewMatrix * vec4(wadeUp + wadeLook * 0.9 * vPlace.y / min(wadeLook.y, -0.02), 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`,
  head: /* glsl */ `
uniform sampler2D uNet;
uniform vec4 uNetAt;
uniform vec3 uHaze1;
uniform vec3 uClear;
${BED}
`,
  colour: /* glsl */ `
  float wadeDeep = -vPlace.y, wadeBed = bedAt(vPlace.xz);
  bool wading = wadeDeep > 0.0;
  // It ends at the sand, and softly (alphaToCoverage).
  float wadeOver = wadeBed + 0.01 - wadeDeep;
  diffuseColor.a = clamp(wadeOver / fwidth(wadeOver) + 0.5, 0.0, 1.0);
  if (diffuseColor.a == 0.0) discard;
  vec3 wadeSun = -refract(-uSunTo, vec3(0.0, 1.0, 0.0), 1.0 / 1.33);
  // The light that falls here would have made its net on the sand a little further on.
  vec2 wadeNet = (vPlace.xz - wadeSun.xz * ((wadeBed - wadeDeep) / wadeSun.y) - uNetAt.xy) / uNetAt.z;
  float wadeLine = texture2D(uNet, wadeNet + 0.5, 2.5 * (1.0 - wadeDeep / wadeBed)).r;
  wadeLine = mix(1.0, 4.2 * wadeLine / (3.2 + wadeLine), smoothstep(0.0, 0.10, wadeDeep) * (1.0 - smoothstep(0.30, 0.49, max(abs(wadeNet.x), abs(wadeNet.y)))));
`,
  sun: /* glsl */ `
  if (wading) {
    directLight.direction = normalize((viewMatrix * vec4(wadeSun, 0.0)).xyz);
    directLight.color *= wadeLine * uSunTo.y / wadeSun.y * 1.7;
  }
`,
  after: /* glsl */ `
  if (wading) {
    vec3 wadeLook = refract(normalize(vPlace - cameraPosition), vec3(0.0, 1.0, 0.0), 1.0 / 1.33);
    float wadeFar = wadeDeep / wadeSun.y + wadeDeep / max(-wadeLook.y, 0.05);
    // The net comes up off the sand on to its shaded side too.
    outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse * vec3(0.78, 1.08, 1.0) * (0.25 + 0.85 * wadeLine) + totalEmissiveRadiance) * exp(-uClear * wadeFar);
    outgoingLight += uHaze1 * (1.0 - exp(-0.22 * wadeFar));
  }
`,
}

// ---------------------------------------------------------------- the air
// The sky, as Sky.js draws it, with the light the sun spreads in the haze under it, and low hills
// across the water: for what the water gives back where it has no mirror, and for the far edge of it.
export const HEAVEN = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBloomed;
uniform vec3 uSunLight;
vec3 dawn(vec3 dir) {
  vec2 off = vec2(acos(clamp(dot(normalize(dir.xz), normalize(uSunTo.xz)), -1.0, 1.0)), dir.y - 0.07);
  return uSunLight * 0.32 * (exp(-dot(off * vec2(3.2, 6.0), off * vec2(3.2, 6.0))) + 0.4 * exp(-dot(off * vec2(1.3, 3.2), off * vec2(1.3, 3.2))));
}
vec3 heaven(vec3 dir) {
  vec3 color = mix(uHorizon, uTop, pow(smoothstep(-0.04, 0.7, dir.y), 0.62));
  float toSun = max(dot(dir, uSunTo), 0.0);
  color += uBloomed * exp(-abs(dir.y - uSunTo.y * 0.35) * 7.0) * (0.18 + 0.62 * pow(toSun, 2.5));
  return color + uBloomed * pow(toSun, 24.0) * 0.5 + dawn(dir);
}
`
// Drawn on a wide band far out: the haze the sun lights, and three lines of hills, each paler than
// the one before it, standing in mist.
export const AFAR = /* glsl */ `
varying vec3 vAt;
uniform vec3 uSunTo;
${HEAVEN}
float roll(float a, float seed) { return 0.5 + 0.22 * sin(a * 3.0 + seed) + 0.16 * sin(a * 7.0 + seed * 2.3) + 0.08 * sin(a * 17.0 + seed * 5.1) + 0.03 * sin(a * 41.0 + seed * 3.7); }
void main() {
  vec3 dir = normalize(vAt - cameraPosition);
  float a = atan(dir.x, -dir.z);
  vec4 sum = vec4(dawn(dir), 0.0);
  float edge = max(fwidth(dir.y), 0.0004);
  for (int i = 0; i < 3; i++) {
    float near = float(i) / 2.0;
    // Low where the sun is and higher to either side, as round a bay.
    float top = mix(0.085, 0.045, near) * roll(a * mix(1.0, 1.7, near), float(i) * 2.1 + 0.6) * mix(0.35, 1.0, smoothstep(0.02, 0.4, abs(a + 0.05)));
    float here = (1.0 - smoothstep(-edge, edge, dir.y - top)) * smoothstep(-0.006, mix(0.045, 0.026, near), dir.y) * mix(0.55, 0.75, near);
    vec3 tint = heaven(vec3(dir.x, 0.05, dir.z)) * mix(vec3(0.70, 0.84, 0.92), vec3(0.47, 0.65, 0.68), near);
    sum = vec4(mix(sum.rgb, tint, here), sum.a + here * (1.0 - sum.a));
  }
  gl_FragColor = sum;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export const FACE_VERTEX = /* glsl */ `
varying vec3 vAt;
void main() {
  vAt = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
}
`
// The face of the water: what it gives back, laid over what is seen through it.
export const face = (mirrored) => /* glsl */ `
varying vec3 vAt;
uniform float uWet; // whether the bottle stands in the water
uniform vec3 uDeep; // the colour of deep water
${SHORE}
${HEAVEN}
${mirrored ? `${MIRROR_HEAD}
// What stands over the water, given back. The leaning of the water moves it by more the further off it
// is, and not at all where it goes in, or there would be a gap along its foot.
float standsOff(vec2 uv, vec3 at) {
  vec4 there = uMirrorBack * vec4(vec3(uv, textureLod(uMirrorDepth, uv, 0.0).r) * 2.0 - 1.0, 1.0);
  return min(distance(there.xyz / there.w, at), 60.0);
}
vec3 given(vec3 at, vec2 lean, float far) {
  vec4 place = uMirrorMatrix * vec4(at, 1.0);
  vec2 uv = place.xy / place.w, move = vec2(-lean.x * 0.075, lean.y * 0.19);
  float off = standsOff(uv, at);
  off = min(off, standsOff(uv + move * off / (off + far), at));
  float share = off / (off + far);
  vec3 sum = vec3(0.0);
  for (int i = -2; i <= 2; i++) sum += textureLod(uMirror, clamp(uv + share * (move * (1.0 + 0.2 * float(i)) + vec2(0.0, float(i) * 0.0016)), 0.001, 0.999), 0.0).rgb;
  return sum / 5.0;
}` : ""}
void main() {
  vec3 to = vAt - cameraPosition;
  float far = length(to);
  vec3 look = to / far;
  vec2 lean = texture2D(uRipples, vAt.xz / ${n(TILE)}).xy;
  // A slower wrinkle, turned across the first so that the square is not seen to repeat.
  lean += texture2D(uRipples, vAt.zx * vec2(0.37, -0.37) / ${n(TILE)} + 0.3).yx * 0.3;
  lean = (lean + rings(vAt.xz)) * (1.0 - 0.85 * smoothstep(5.0, 50.0, far));
  // The water climbs a hair up the glass.
  vec2 out1;
  float off = footOff(vAt.xz, out1);
  lean -= out1 * 0.9 * uWet * exp(-max(off, 0.0) / 0.022);
  vec3 up = normalize(vec3(-lean.x, 1.0, -lean.y));
  float give = 0.02 + 0.98 * pow(1.0 - max(dot(-look, up), 0.0), 5.0);
  vec3 back = reflect(look, up);
  back.y = abs(back.y) + 0.004;
  back = normalize(back);
  vec3 seen = heaven(back);
  ${mirrored ? "if (uMirrorSet.y > 0.0) seen = given(vAt, lean, far);" : ""}
  // Far off, the ripples that are seen are the ones that lean this way: they give back less, and of a
  // higher sky, and the water shows its own colour.
  float leant = smoothstep(5.0, 26.0, far);
  seen = mix(seen, heaven(normalize(back + vec3(0.0, 0.34, 0.0))), 0.62 * leant);
  give *= 1.0 - 0.62 * leant;
  // The sand falls away with distance and the water is its own colour there: all of it before the
  // sheet of sand ends, some fifty metres off.
  float low = -look.y / length(look.xz), end = (cameraPosition.y + 1.87) / 50.0;
  float deep = 1.0 - smoothstep(1.2 * end, 3.4 * end, low);
  // The sun on the ripples, as wide as they lean.
  float glint = pow(max(dot(back, uSunTo), 0.0), 420.0) * 3.0 * smoothstep(0.45, 0.8, dot(seen, vec3(0.3333)));
  float haze = 1.0 - exp(-pow(far * 0.0078, 2.1));
  vec3 edge = heaven(normalize(vec3(look.x, 0.012, look.z)));
  float all = 1.0 - (1.0 - give) * (1.0 - deep) * (1.0 - haze);
  vec3 colour = (((seen + uSunLight * glint) * give + uDeep * (1.0 - give) * deep) * (1.0 - haze) + edge * haze) / all;
  gl_FragColor = vec4(colour${mirrored ? " * all" : ""}, all);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
