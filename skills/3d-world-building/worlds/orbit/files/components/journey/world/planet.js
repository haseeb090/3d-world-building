import * as THREE from "three"
import { drawOnce } from "./once.js" // (its extension, so that its test can load it)

const VERTEX = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`
// How much of the planet is drawn, in radians: along the track, and across it.
const WIDE = 1.6
const HIGH = 0.8
const RADIUS = 6.371

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 outColor;
uniform int uOne; // 1: a bound the compiler cannot see through, so that it leaves the loops as loops (seconds saved)
#define TAU 6.2831853
#define SPAN vec2(${(WIDE * RADIUS).toFixed(4)}, ${(HIGH * RADIUS).toFixed(4)})
uvec2 pcg(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}
vec2 hash(vec2 cell, float seed) { return vec2(pcg(uvec2(ivec2(cell) + ivec2(seed * 131.0, seed * 57.0) + 90000))) / 4294967295.0; }
vec2 lean(vec2 cell, float s) { float a = hash(cell, s).x * TAU; return vec2(cos(a), sin(a)); }
// Noise from -1 to 1, and its slope.
vec3 gd(vec2 p, float s) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 a = lean(i, s), b = lean(i + vec2(1, 0), s), c = lean(i + vec2(0, 1), s), d = lean(i + vec2(1), s);
  float va = dot(a, f), vb = dot(b, f - vec2(1, 0)), vc = dot(c, f - vec2(0, 1)), vd = dot(d, f - vec2(1));
  return 1.5 * vec3(va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * (va - vb - vc + vd),
    a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d) + du * (u.yx * (va - vb - vc + vd) + vec2(vb, vc) - va));
}
float gn(vec2 p, float s) { return gd(p, s).x; }
const mat2 ROLL = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p, int octaves, float gain, float s) {
  float sum = 0.0, amp = 0.5;
  for (int o = 0; o < octaves * uOne; o++) { sum += amp * gn(p, s + float(o)); p = ROLL * p * 2.03; amp *= gain; }
  return sum;
}
float ridged(vec2 p, int octaves, float s) {
  float sum = 0.0, amp = 0.5, last = 1.0;
  for (int o = 0; o < octaves * uOne; o++) { float n = 1.0 - abs(gn(p, s + float(o))); n *= n; sum += amp * n * last; last = clamp(n * 1.6, 0.0, 1.0); p = ROLL * p * 2.07; amp *= 0.5; }
  return sum;
}
vec4 cells(vec2 p, float loose, float s) {
  vec2 i = floor(p), f = p - i;
  float one = 9.0, two = 9.0;
  vec2 own = vec2(0);
  for (int y = -1; y <= uOne; y++) for (int x = -1; x <= uOne; x++) {
    vec2 o = vec2(x, y);
    float d = length(o + 0.5 + (hash(i + o, s) - 0.5) * loose - f);
    if (d < one) { two = one; one = d; own = hash(i + o, s + 9.0); } else if (d < two) two = d;
  }
  return vec4(one, two, own);
}
float bump(vec2 p, vec2 at, vec2 size) { vec2 d = (p - at) / size; return exp(-dot(d, d)); }
`

// Where the air turns: x, y, how fast, how wide. (Thousands of km along the track and to its right.)
const TURNS = [
  [8.1, -0.35, 2.7, 0.24], [4.0, -1.35, 1.7, 0.5], [2.2, 1.5, 1.3, 0.5], [5.9, 0.9, 1.5, 0.55], [0.6, -0.8, 1.2, 0.45], [9.9, 1.6, 1.4, 0.55], [6.9, -2.1, 1.3, 0.45], [3.3, 0.2, -0.7, 0.5],
]
const FLOW = /* glsl */ `
${HEAD}
const vec4 TURNS[${TURNS.length}] = vec4[](${TURNS.map((t) => `vec4(${t.map((n) => n.toFixed(3)).join(", ")})`).join(", ")});
vec2 wind(vec2 p) {
  vec2 v = vec2(0.0);
  for (int i = 0; i < ${TURNS.length} * uOne; i++) {
    vec2 d = p - TURNS[i].xy;
    float r2 = dot(d, d), a2 = TURNS[i].w * TURNS[i].w;
    float s = TURNS[i].z / (1.0 + r2 / a2) * exp(-r2 / (a2 * 14.0));
    v += s * vec2(-d.y, d.x) - 0.16 * abs(s) * d;
  }
  vec3 a = gd(p * 1.1, 31.0), b = gd(p * 2.7 + 3.0, 32.0);
  v += 0.10 * vec2(a.z, -a.y) + 0.035 * vec2(b.z, -b.y);
  v.x += 0.2 * sin(p.y * 1.7 + 0.5 * sin(p.x * 0.9));
  return v;
}
void main() {
  vec2 p = (vUv - vec2(0.0, 0.5)) * SPAN, q = p, early = p;
  for (int i = 0; i < 64 * uOne; i++) {
    vec2 mid = q - wind(q) * 0.02;
    q -= wind(mid) * 0.04;
    if (i == 15) early = q;
  }
  outColor = vec4(q - p, early - p);
}
`

// How thick the cloud is (as a field that a threshold turns into cloud, so that finer noise added to it later frays
// its edges), the high veil, how many small puffs, and how high the tops stand.
const CLOUD = /* glsl */ `
${HEAD}
uniform sampler2D uFlow;
void main() {
  vec2 p = (vUv - vec2(0.0, 0.5)) * SPAN;
  // Where the wind draws a front out its edge comes out ruled. The one the second page opens on is frayed again, as by
  // cloud grown there since. (Everywhere, it would crimp the storms' arms.)
  vec2 grown = 0.05 * vec2(gn(p * 5.0, 141.0), gn(p * 5.0, 142.0)) + 0.026 * vec2(gn(p * 13.0, 143.0), gn(p * 13.0, 144.0)) + 0.013 * vec2(gn(p * 34.0, 145.0), gn(p * 34.0, 146.0));
  p += grown * bump(p, vec2(4.85, -1.08), vec2(0.62, 0.2));
  vec4 flow = texture(uFlow, p / SPAN + vec2(0.0, 0.5));
  vec2 far = p + flow.xy, near = p + flow.zw;
  float wet = fbm(far * vec2(0.85, 1.15) + 7.0, 5, 0.5, 40.0);
  float weave = fbm(near * 4.6, 6, 0.74, 50.0);
  float fibre = fbm(far * 9.0, 4, 0.6, 60.0);
  float heaps = ridged(near * 7.0 + 0.4 * weave, 5, 64.0);
  // (Sheets that lie calm here and are torn there.)
  float torn = 0.4 + 0.7 * smoothstep(-0.3, 0.35, fbm(far * 1.9 + 50.0, 3, 0.55, 90.0));
  float mass = 1.5 * wet + (0.62 * weave + 0.30 * fibre) * torn + 0.20 * (heaps - 0.5) - 0.05;
  // The great storm: a wall round an eye, thinning outward.
  vec2 d = p - vec2(${TURNS[0][0].toFixed(2)}, ${TURNS[0][1].toFixed(2)});
  float r = length(d);
  mass += 0.62 * (1.0 - smoothstep(0.06, 0.42, r)) + 0.18 * (1.0 - smoothstep(0.3, 1.0, r)) - 1.3 * (1.0 - smoothstep(0.012, 0.034, r + 0.012 * weave + 0.010 * fibre));
  // Clear air where the page needs to see the ground.
  mass -= 0.42 * bump(p, vec2(4.1, 0.5), vec2(0.8, 0.8)) + 0.3 * bump(p, vec2(2.6, -0.5), vec2(0.6, 0.6)) + 0.35 * bump(p, vec2(5.6, -0.3), vec2(1.0, 1.0)) + 0.45 * bump(p, vec2(3.62, -1.3), vec2(0.17, 0.75));
  // Sheets of low cloud over cold water, broken into cells.
  float deck = smoothstep(0.02, 0.3, fbm(p * 0.8 + 20.0, 5, 0.55, 70.0) + 0.1 * weave) * smoothstep(-0.7, -0.1, mass) * (1.0 - bump(p, vec2(4.1, 0.5), vec2(0.9)));
  vec2 bent = near + 0.012 * vec2(gn(near * 21.0, 71.0), gn(near * 21.0, 72.0)) + 0.05 * vec2(gn(near * 4.0, 74.0), gn(near * 4.0, 75.0));
  vec4 c = cells(bent * 19.0, 0.95, 73.0), e = cells(bent * 41.0, 0.95, 76.0);
  float tuft = smoothstep(0.0, 0.55, c.y - c.x) * 0.6 + 0.4 * smoothstep(0.0, 0.6, e.y - e.x) + 0.5 * fbm(near * 60.0, 2, 0.6, 77.0);
  float field = mix(mass, max(mass, -0.30 + 0.62 * tuft + 0.2 * weave), deck);
  float veil = 0.95 * wet + 0.95 * fbm(far * vec2(4.0, 7.0) + 3.0, 5, 0.58, 61.0) + 0.12;
  // Fair-weather puffs, in rows along the wind, in patches.
  float rows = 0.5 + 0.7 * gn(vec2(near.x * 4.0, near.y * 30.0) + 0.6 * gn(near * 7.0, 81.0), 82.0);
  float puffs = smoothstep(-0.2, 0.35, fbm(p * 1.6 + 40.0, 6, 0.6, 80.0)) * mix(0.3, 1.0, clamp(rows, 0.0, 1.0)) * (0.6 + 0.8 * fbm(p * 13.0, 4, 0.6, 83.0));
  float top = 0.3 + 0.5 * mass + 0.42 * fbm(near * 14.0, 4, 0.78, 85.0) + 0.25 * (heaps - 0.5) + 0.3 * fibre;
  outColor = clamp(vec4(field * 0.5 + 0.4, veil, puffs, top), 0.0, 1.0);
}
`

// Height above the sea, and where water has cut: -1 in a valley, 1 on the crest between two.
const LAND = /* glsl */ `
${HEAD}
float mainland(vec2 p) {
  vec2 w = p + 0.16 * vec2(gn(p * 1.1, 1.0), gn(p * 1.1 + 5.0, 2.0)) + 0.04 * vec2(gn(p * 4.0, 3.0), gn(p * 4.0, 4.0));
  float lie = -0.17 + 0.62 * bump(p, vec2(5.2, 0.45), vec2(1.45, 1.5)) + 0.4 * bump(p, vec2(9.9, 1.9), vec2(1.2, 0.9)) + 0.32 * bump(p, vec2(0.9, 1.9), vec2(1.0, 0.8)) + 0.34 * bump(p, vec2(3.4, 1.7), vec2(0.8, 0.8)) - 0.3 * bump(p, vec2(2.6, -0.6), vec2(1.0, 1.3)) - 0.3 * bump(p, vec2(7.9, -0.3), vec2(1.1, 1.4));
  return lie + 0.55 * fbm(w * 0.9, 6, 0.5, 10.0);
}
// Stripes that run downhill, blended from cell to cell.
vec3 runnels(vec2 p, vec2 across, float s) {
  vec2 i = floor(p), f = p - i;
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int y = -1; y <= 1 + uOne; y++) for (int x = -1; x <= 1 + uOne; x++) {
    vec2 o = vec2(x, y), d = f - o - 0.6 * (hash(i + o, s) - 0.5);
    float w = exp(-2.2 * dot(d, d)), a = dot(d, across) * TAU;
    sum += vec3(cos(a), -sin(a) * across) * w;
    all += w;
  }
  return sum / all;
}
void main() {
  vec2 p = (vUv - vec2(0.0, 0.5)) * SPAN;
  float e = 0.03, main0 = mainland(p);
  vec2 slope = vec2(mainland(p + vec2(e, 0.0)) - main0, mainland(p + vec2(0.0, e)) - main0) / e;
  vec3 hill = gd(p * 2.3, 14.0) * 0.30 * vec3(1.0, 2.3, 2.3) + gd(p * 5.1, 15.0) * 0.12 * vec3(1.0, 5.1, 5.1);
  slope = slope * 0.8 + hill.yz * 0.6;
  slope /= length(slope) + 0.05;
  float cutting = 0.0, amp = 0.5, f = 6.0;
  for (int o = 0; o < 6 * uOne; o++) {
    vec2 across = vec2(-slope.y, slope.x) / (length(slope) + 0.02);
    vec3 r = runnels(p * f, across, 100.0 + float(o));
    cutting += amp * r.x;
    slope += 0.85 * r.yz;
    amp *= 0.62;
    f *= 1.93;
  }
  float rough = smoothstep(-0.3, 0.5, gn(p * 0.9, 9.0) + 0.4 * gn(p * 2.3, 8.0));
  float inland = smoothstep(-0.02, 0.2, main0);
  float belt = (1.0 - smoothstep(0.02, 0.42, abs(gn(p * 0.7 + 11.0 + 0.15 * vec2(gn(p * 2.0, 22.0), gn(p * 2.0, 23.0)), 21.0) + 0.04))) * inland;
  float height = 0.36 * main0 / (0.36 + max(main0, 0.0)) + 0.030 * fbm(p * 9.0, 5, mix(0.5, 0.66, rough), 17.0) * (1.0 - 0.6 * inland) + 0.05 * hill.x * inland;
  height += (belt * (0.16 + 0.17 * cutting) + (0.008 + 0.020 * rough) * cutting) * smoothstep(-0.01, 0.12, main0);
  outColor = vec4(height, cutting, belt, 1.0);
}
`

// What the ground is made of (as square roots, for the dark end), and in the last place how far above the sea it is.
const GROUND = /* glsl */ `
${HEAD}
uniform sampler2D uLand;
void main() {
  vec2 p = (vUv - vec2(0.0, 0.5)) * SPAN;
  vec2 land = texture(uLand, vUv).xy;
  float height = land.x, cutting = land.y;
  float wet = 0.47 + 0.85 * fbm(p * 1.0 + 3.0, 6, 0.55, 90.0);
  float fine = fbm(p * 30.0, 3, 0.7, 95.0), mid = fbm(p * 7.0, 5, 0.6, 96.0);
  float streak = fbm(vec2(p.x * 9.0 + p.y * 16.0, p.y * 60.0 - p.x * 34.0) + 0.7 * mid, 2, 0.6, 98.0);
  vec3 sand = vec3(0.385, 0.325, 0.200), pale = vec3(0.48, 0.425, 0.30), stone = vec3(0.172, 0.150, 0.094), dark = vec3(0.100, 0.085, 0.064);
  vec3 scrub = vec3(0.185, 0.165, 0.078), grass = vec3(0.098, 0.112, 0.040), wood = vec3(0.030, 0.050, 0.020), deep = vec3(0.016, 0.031, 0.014);
  // Dry land: sand lies low, rock stands out of it and is cut by its valleys.
  float bare = smoothstep(-0.25, 0.3, mid + 0.35 * cutting + 0.2 * fine);
  vec3 colour = mix(mix(sand, pale, smoothstep(0.0, 0.5, streak - 0.3 * mid)), mix(stone, dark, smoothstep(0.0, 0.5, mid + 0.4 * fine)), bare * 0.85);
  float w = wet + 0.10 * fine + 0.12 * mid - 0.085 * cutting;
  colour = mix(colour, scrub * (1.0 + 0.5 * fine), smoothstep(0.34, 0.46, w));
  colour = mix(colour, grass * (1.0 + 0.6 * fine), smoothstep(0.45, 0.56, w));
  colour = mix(colour, mix(wood, deep, smoothstep(-0.2, 0.4, mid)), smoothstep(0.54, 0.66, w));
  // Rivers and their green banks.
  float river = (1.0 - smoothstep(-0.92, -0.62, cutting)) * smoothstep(0.30, 0.42, wet) * (1.0 - smoothstep(0.1, 0.25, height));
  colour = mix(colour, vec3(0.035, 0.050, 0.028), 0.65 * river);
  colour = mix(colour, stone * 0.8, smoothstep(0.26, 0.38, height + 0.05 * fine) * 0.85);
  colour = mix(colour, vec3(0.80, 0.84, 0.88), smoothstep(0.42, 0.47, height + 0.05 * cutting + 0.03 * fine));
  // Water: deep blue, paler over a shelf, stained where rivers come out, and slow swirls of green.
  float shelf = smoothstep(-0.055, 0.0, height + 0.02 * mid);
  vec3 sea = mix(vec3(0.0032, 0.0135, 0.034), vec3(0.005, 0.026, 0.045), clamp(0.5 + 1.2 * fbm(p * 1.7 + 0.35 * vec2(gn(p * 3.0, 86.0), gn(p * 3.0, 87.0)), 6, 0.6, 88.0), 0.0, 1.0));
  sea = mix(sea, vec3(0.012, 0.075, 0.095), shelf * shelf * 0.85);
  sea = mix(sea, vec3(0.085, 0.105, 0.075), smoothstep(-0.012, 0.0, height) * smoothstep(0.42, 0.6, wet) * 0.6);
  outColor = vec4(sqrt(mix(sea, colour, smoothstep(-0.002, 0.002, height))), clamp(0.5 + height * 5.0, 0.0, 1.0));
}
`

// Where people live: on low ground, by the sea, where enough rain falls.
const PEOPLE = /* glsl */ `
${HEAD}
uniform sampler2D uLand;
void main() {
  vec2 p = (vUv - vec2(0.0, 0.5)) * SPAN;
  float h = max(textureLod(uLand, vUv, 0.0).x, 0.0), wet = 0.47 + 0.85 * fbm(p * 1.0 + 3.0, 3, 0.55, 90.0);
  outColor = vec4((exp(-h * 16.0) + 0.1) * smoothstep(0.2, 0.5, wet) * smoothstep(-0.5, 0.35, gn(p * 1.3, 120.0) + 0.3), 0.0, 0.0, 1.0);
}
`

// Which way the ground leans, the lights people leave on, and how rough the wind makes the sea.
const RELIEF = /* glsl */ `
${HEAD}
uniform sampler2D uLand;
uniform sampler2D uPeople;
vec2 landAt(vec2 p) { return textureLod(uLand, p / SPAN + vec2(0.0, 0.5), 0.0).xy; }
float dwell(vec2 p) { return smoothstep(0.0, 0.004, landAt(p).x) * textureLod(uPeople, p / SPAN + vec2(0.0, 0.5), 0.0).x; }
vec3 town(vec2 cell, float per, float s) { vec2 at = (cell + 0.5 + 0.8 * (hash(cell, s) - 0.5)) / per; float size = hash(cell, s + 3.0).x; return vec3(at, size * size * size * dwell(at)); }
float along(vec2 p, vec2 a, vec2 b) { vec2 ab = b - a, ap = p - a; return length(ap - ab * clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0)); }
float towns(vec2 p, float per, float s, float roads) {
  vec2 i = floor(p * per);
  float sum = 0.0;
  // A road shows where there are villages on it: as beads, and hardly between them.
  roads *= 0.3 + 1.5 * smoothstep(-0.05, 0.45, gn(p * 55.0, s + 7.0) + 0.5 * gn(p * 130.0, s + 8.0));
  for (int y = -1; y <= uOne; y++) for (int x = -1; x <= uOne; x++) {
    vec3 a = town(i + vec2(x, y), per, s), b = town(i + vec2(x + 1, y), per, s), c = town(i + vec2(x, y + 1), per, s);
    float r = (0.018 + 0.085 * sqrt(a.z)) / per, d = length(p - a.xy);
    sum += a.z * (exp(-d * d / (r * r)) + 0.3 * exp(-d / (r * 1.3)));
    float width = 0.0019;
    vec2 built = step(0.42, hash(i + vec2(x, y), s + 5.0));
    sum += roads * built.x * sqrt(a.z * b.z) * (1.0 - smoothstep(width * 0.4, width * 1.8, along(p, a.xy, b.xy))) + roads * built.y * sqrt(a.z * c.z) * (1.0 - smoothstep(width * 0.4, width * 1.8, along(p, a.xy, c.xy)));
  }
  return sum;
}
void main() {
  vec2 p = (vUv - vec2(0.0, 0.5)) * SPAN;
  ivec2 at = ivec2(gl_FragCoord.xy), most = textureSize(uLand, 0) - 1;
  float l = texelFetch(uLand, max(at - ivec2(1, 0), ivec2(0)), 0).x, r = texelFetch(uLand, min(at + ivec2(1, 0), most), 0).x;
  float d = texelFetch(uLand, max(at - ivec2(0, 1), ivec2(0)), 0).x, u = texelFetch(uLand, min(at + ivec2(0, 1), most), 0).x;
  vec2 slope = vec2(max(r, 0.0) - max(l, 0.0), max(u, 0.0) - max(d, 0.0)) * vec2(textureSize(uLand, 0)) / SPAN * 0.5;
  slope *= 0.13;
  vec2 w = p + 0.012 * vec2(gn(p * 14.0, 121.0), gn(p * 14.0, 122.0)) + 0.004 * vec2(gn(p * 50.0, 123.0), gn(p * 50.0, 124.0));
  vec2 land = landAt(p);
  float shore = smoothstep(0.0, 0.002, land.x) * (1.0 - smoothstep(0.002, 0.012, land.x)), bank = (1.0 - smoothstep(-0.9, -0.55, land.y)) * smoothstep(0.0, 0.002, land.x);
  float lights = towns(w, 3.2, 130.0, 0.2) * 2.4 + towns(w, 8.0, 140.0, 0.2) * 1.6 + towns(w, 21.0, 150.0, 0.15) * 1.1 + towns(w, 55.0, 160.0, 0.07) * 0.9;
  lights += dwell(p) * (0.35 * shore + 0.12 * bank) * smoothstep(-0.1, 0.5, fbm(p * 26.0, 4, 0.6, 125.0));
  lights *= smoothstep(-0.001, 0.002, land.x) * (0.75 + 0.9 * fbm(p * 90.0, 2, 0.7, 126.0));
  float breeze = 0.5 + 0.9 * fbm(p * vec2(2.2, 3.0) + 0.3 * vec2(gn(p * 4.0, 127.0), gn(p * 4.0, 128.0)), 6, 0.62, 129.0);
  outColor = vec4(slope / sqrt(1.0 + dot(slope, slope)) * 0.5 + 0.5, sqrt(clamp(lights, 0.0, 1.0)), clamp(breeze, 0.0, 1.0));
}
`

// Fine stuff that repeats, for what is smaller than a texel of the maps: heaped cloud, small fair-weather
// puffs, the grain of a town at night, the grain of land.
const TILE = /* glsl */ `
${HEAD}
vec2 th(vec2 cell, float per, float s) { return hash(mod(cell, per), s); }
float tn(vec2 p, float per, float s) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 a = vec2(th(i, per, s).x, th(i + vec2(1, 0), per, s).x) * TAU, b = vec2(th(i + vec2(0, 1), per, s).x, th(i + vec2(1), per, s).x) * TAU;
  return 1.5 * mix(mix(dot(vec2(cos(a.x), sin(a.x)), f), dot(vec2(cos(a.y), sin(a.y)), f - vec2(1, 0)), u.x), mix(dot(vec2(cos(b.x), sin(b.x)), f - vec2(0, 1)), dot(vec2(cos(b.y), sin(b.y)), f - vec2(1)), u.x), u.y);
}
float heap(vec2 p, float per, float s) {
  vec2 i = floor(p), f = p - i;
  float near = 9.0;
  for (int y = -1; y <= uOne; y++) for (int x = -1; x <= uOne; x++) { vec2 o = vec2(x, y); vec2 d = o + 0.5 + (th(i + o, per, s) - 0.5) - f; near = min(near, dot(d, d)); }
  return 1.0 - min(1.0, sqrt(near));
}
vec2 gap(vec2 p, float per, float s) {
  vec2 i = floor(p), f = p - i;
  float one = 9.0, two = 9.0;
  for (int y = -1; y <= uOne; y++) for (int x = -1; x <= uOne; x++) { vec2 o = vec2(x, y); float d = length(o + 0.5 + (th(i + o, per, s) - 0.5) * 0.95 - f); if (d < one) { two = one; one = d; } else two = min(two, d); }
  return vec2(one, two);
}
void main() {
  vec2 p = vUv;
  vec2 bent = p + 0.02 * vec2(tn(p * 8.0, 8.0, 1.0), tn(p * 8.0, 8.0, 2.0)) + 0.006 * vec2(tn(p * 32.0, 32.0, 3.0), tn(p * 32.0, 32.0, 4.0));
  float billow = 0.0, amp = 0.5, per = 10.0;
  for (int o = 0; o < 5 * uOne; o++) { billow += amp * heap(bent * per, per, 10.0 + float(o)); per *= 2.0; amp *= 0.55; }
  billow = clamp((billow - 0.45) * 1.9 + 0.35, 0.0, 1.0);
  // Puffs: each has its own size; few are large.
  float crowd = 0.0;
  per = 6.0; amp = 0.5;
  for (int o = 0; o < 5 * uOne; o++) { crowd += amp * tn(p * per, per, 20.0 + float(o)); per *= 2.0; amp *= 0.62; }
  float puff = heap(bent * 56.0, 56.0, 30.0) * 0.52 + heap(bent * 117.0, 117.0, 31.0) * 0.34 + heap(bent * 240.0, 240.0, 32.0) * 0.2 + crowd * 0.55;
  puff = clamp((puff - 0.4) * 1.9, 0.0, 1.0);
  // Cells of a low sheet: thick in the middle, thin where they meet.
  vec2 a = gap(bent * 17.0 + 0.25 * vec2(tn(p * 60.0, 60.0, 5.0), tn(p * 60.0, 60.0, 6.0)), 17.0, 50.0), b = gap(bent * 43.0, 43.0, 51.0);
  float cell = smoothstep(0.0, 0.42, a.y - a.x) * 0.7 + 0.3 * smoothstep(0.0, 0.5, b.y - b.x);
  float grain = 0.0;
  per = 11.0; amp = 0.5;
  for (int o = 0; o < 6 * uOne; o++) { grain += amp * tn(p * per, per, 40.0 + float(o)); per *= 2.0; amp *= 0.74; }
  outColor = vec4(billow, puff, cell, clamp(0.5 + grain * 0.8, 0.0, 1.0));
}
`

export function bakePlanet(gl, { lite }) {
  const [w, h] = lite ? [2048, 1024] : [4096, 2048]
  const float = gl.extensions.has("EXT_color_buffer_float") && gl.extensions.has("OES_texture_float_linear") ? THREE.FloatType : THREE.HalfFloatType
  const square = new THREE.PlaneGeometry(2, 2)
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const targets = []
  // One after the other, in the order they are asked for: a later one may read an earlier.
  const draw = (fragmentShader, uniforms, wide, high, options) => {
    const target = new THREE.WebGLRenderTarget(wide, high, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...options })
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader, uniforms: { uOne: { value: 1 }, ...uniforms }, depthTest: false, depthWrite: false })
    const sheet = new THREE.Mesh(square, material)
    sheet.frustumCulled = false
    scene.add(sheet)
    targets.push(target)
    return target
  }
  const kept = { generateMipmaps: true, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(lite ? 4 : 16, gl.capabilities.getMaxAnisotropy()) }
  const flow = draw(FLOW, {}, w / 4, h / 4, { type: float })
  const cloud = draw(CLOUD, { uFlow: { value: flow.texture } }, w, h, kept)
  const land = draw(LAND, {}, w, h, { type: float, format: THREE.RGFormat })
  const ground = draw(GROUND, { uLand: { value: land.texture } }, w, h, kept)
  const people = draw(PEOPLE, { uLand: { value: land.texture } }, 512, 256)
  const relief = draw(RELIEF, { uLand: { value: land.texture }, uPeople: { value: people.texture } }, w, h, kept)
  const tile = draw(TILE, {}, 1024, 1024, { ...kept, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })
  drawOnce(gl, scene, () => scene.children.forEach((sheet, index) => {
    gl.setRenderTarget(targets[index])
    gl.render(sheet, camera)
  }), cloud).then(() => [square, flow, people, land, ...scene.children.map(({ material }) => material)].forEach((thing) => thing.dispose()))
  return { cloud: cloud.texture, ground: ground.texture, relief: relief.texture, tile: tile.texture, dispose: () => targets.forEach((target) => target.dispose()) }
}

const AIR = 8 / 6371, DUST = 1.7 / 6371, DISC = 0.0052, HAZE = 0.022, LOST = [0.041, 0.098, 0.3]
function column(r, scale, mu) {
  const x = r / scale, c = Math.sqrt(x) * 1.2533141, here = Math.exp((1 - r) / scale)
  if (mu >= 0) return (c / (c * mu + 1)) * here
  const x0 = Math.sqrt(1 - mu * mu) * x
  return 2 * Math.sqrt(x0) * 1.2533141 * Math.exp(Math.min(1 / scale - x0, 12)) - (c / (1 - c * mu)) * here
}
// What is left, in red, green and blue, of the sun's light for an eye this high (in km) when the middle of the sun
// stands at this angle to the level (in radians): nothing behind the planet, red while it is low in the air, then white.
export function sunLeft(high, angle, out = [0, 0, 0]) {
  const r = 1 + high / 6371, parts = 16
  out[0] = out[1] = out[2] = 0
  for (let i = 0; i < parts; i++) {
    const y = ((i + 0.5) / parts) * 2 - 1, mu = Math.sin(angle + y * DISC)
    if (mu < 0 && r * Math.sqrt(1 - mu * mu) < 1) continue
    const share = (Math.sqrt(1 - y * y) * 4) / Math.PI / parts, air = column(r, AIR, mu), dust = column(r, DUST, mu)
    for (let c = 0; c < 3; c++) out[c] += share * Math.exp(-(LOST[c] * air + HAZE * dust))
  }
  return out
}

const SKY_VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0)).xyww;
  }
`
const fragment = ({ steps }) => /* glsl */ `
  varying vec3 vWay;
  uniform sampler2D uGround, uRelief, uCloud, uTile;
  uniform vec3 uSun, uSunlight, uSun0, uUp, uFore, uSide; // uSun0: what of the sun's light reaches the eye
  uniform float uTrack, uHigh, uPixel, uLamps;
  #define SPAN vec2(${(WIDE * RADIUS).toFixed(4)}, ${(HIGH * RADIUS).toFixed(4)})
  #define STEPS ${steps}
  const float AIR = ${AIR}, DUST = ${DUST}, TOP = 1.0 + 90.0 / 6371.0, DISC = ${DISC};
  const vec3 BLUE = vec3(0.040, 0.094, 0.245);  // what a column of air scatters
  const vec3 LOST = vec3(${LOST});  // what it takes from the sun's light (ozone takes a little green)
  const float HAZE = ${HAZE};
  const mat2 ROLL = mat2(0.8, 0.6, -0.6, 0.8);

  // How much air lies between a height and the sun, in columns of it.
  float column(float r, float scale, float mu) {
    float x = r / scale, c = sqrt(x) * 1.2533141, here = exp((1.0 - r) / scale);
    if (mu >= 0.0) return c / (c * mu + 1.0) * here;
    float x0 = sqrt(max(0.0, 1.0 - mu * mu)) * x;
    return 2.0 * sqrt(x0) * 1.2533141 * exp(min(1.0 / scale - x0, 12.0)) - c / (1.0 - c * mu) * here;
  }
  vec3 sunAt(float r, float mu) {
    float shut = mu >= 0.0 ? 1.0 : smoothstep(-0.0009, 0.0009, r * sqrt(1.0 - mu * mu) - 1.0);
    return shut * exp(-(LOST * column(r, AIR, mu) + HAZE * column(r, DUST, mu)));
  }

  vec2 gx, gy; // the ground a pixel covers, in thousands of km
  float fine; // 1 where a pixel is finer than the small stuff
  vec4 tile(vec2 p, float per) { return textureGrad(uTile, p * per, gx * per, gy * per); }
  // Cloud over a place: how much of the light it stops, the high veil, how high it stands, how dense it is.
  vec4 cloudAt(vec2 p) {
    vec4 map = textureGrad(uCloud, p / SPAN + vec2(0.0, 0.5), gx / SPAN, gy / SPAN);
    vec4 heap = tile(ROLL * p + 0.37, 4.3);
    float weave = heap.a - 0.5;
    float cover = map.b * 0.72;
    float field = map.r + (weave * 0.09 + (heap.r - 0.62) * 0.26 * smoothstep(0.1, 0.7, map.b)) * smoothstep(0.14, 0.34, map.r);
    float low = smoothstep(0.37, 0.80, field);
    low = low * (1.6 - 0.6 * low);
    float puff = mix(cover * 0.35, smoothstep(1.02 - cover, 1.9 - cover, heap.g * 0.75 + heap.r * 0.3 + weave * 0.3), fine) * 0.62 * (1.0 - smoothstep(0.36, 0.5, map.r));
    return vec4(max(low, puff), map.g, map.a + weave * 0.3, field);
  }

  void main() {
    vec3 way = normalize(vWay);
    float eye = 1.0 + uHigh, b = dot(way, uUp);
    float low2 = eye * eye * (1.0 - b * b), low = sqrt(low2);
    bool hit = b < 0.0 && low < 1.0;
    float from = eye * b, to = hit ? -sqrt(1.0 - low2) : 0.0;
    vec3 q = normalize(uUp * eye + way * (to - from));
    float fore = dot(q, uFore), side = dot(q, uSide), up = dot(q, uUp);
    vec2 p = vec2(uTrack + atan(fore, up), atanh(clamp(side, -0.98, 0.98))) * ${RADIUS.toFixed(4)};
    gx = dFdx(p);
    gy = dFdy(p);
    vec3 colour = vec3(0.0);
    float toward = dot(way, uSun);
    vec3 through = vec3(1.0);

    float airs = 0.0, dusts = 0.0;
    if (b < 0.0 && low < TOP) {
      // The air, in steps along the line of sight.
      float reach = sqrt(TOP * TOP - low2), airOver = 0.0;
      vec3 air = vec3(0.0), dust = vec3(0.0), over = vec3(0.0);
      float lift = dot(uUp, uSun) * eye;
      for (int i = 0; i < STEPS; i++) {
        float u = (float(i) + 0.5) / float(STEPS), s, ds;
        if (hit) { float v = 1.0 - u; s = to - (reach + to) * v * v; ds = (reach + to) * 2.0 * v / float(STEPS); }
        else { float v = u * 2.0 - 1.0; s = reach * v * abs(v); ds = reach * 4.0 * abs(v) / float(STEPS); }
        float r = sqrt(low2 + s * s);
        float da = exp((1.0 - r) / AIR) * ds / AIR, dd = exp((1.0 - r) / DUST) * ds / DUST;
        vec3 light = sunAt(r, (lift + toward * (s - from)) / r) * exp(-0.7 * (BLUE * (airs + da * 0.5) + HAZE * (dusts + dd * 0.5)));
        // (What lies over the cloud tops is kept apart: they stand above most of the haze.)
        float above = smoothstep(4.0 / 6371.0, 12.0 / 6371.0, r - 1.0);
        air += light * da;
        over += light * da * above;
        airOver += da * above;
        dust += light * dd;
        airs += da;
        dusts += dd;
      }
      through = exp(-0.7 * (BLUE * airs + HAZE * dusts)); // (half of what is scattered goes on forward)
      float g = 0.74;
      vec3 scatter = uSunlight * BLUE * (0.0597 * (1.0 + toward * toward) + vec3(0.010, 0.018, 0.034));
      vec3 veilOver = over * scatter, throughOver = exp(-0.7 * BLUE * airOver);
      colour += air * scatter + uSunlight * dust * HAZE * (0.0796 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * toward, 1.5) + 0.02);

      if (hit) {
        vec3 east = normalize(uFore * up - uUp * fore), north = normalize(uSide - q * side);
        float mu = dot(q, uSun), facing = max(-dot(way, q), 0.02);
        vec2 sunward = vec2(dot(uSun, east), dot(uSun, north));
        float size = sqrt(length(gx) * length(gy)) * 1000.0;
        fine = 1.0 - smoothstep(1.2, 5.0, size);
        vec2 uv = p / SPAN + vec2(0.0, 0.5);
        vec4 ground = textureGrad(uGround, uv, gx / SPAN, gy / SPAN);
        vec4 relief = textureGrad(uRelief, uv, gx / SPAN, gy / SPAN);
        vec4 grain = tile(p, 8.3);
        vec2 slope = relief.xy * 2.0 - 1.0;
        vec3 n = normalize(q - east * slope.x - north * slope.y);
        vec3 paint = ground.rgb * ground.rgb;
        float level = (ground.a - 0.5) * 0.2 + (grain.a - 0.5) * 0.006 * fine;
        float dry = smoothstep(-0.0015, 0.0015, level);
        // (The last of it is moonlight.)
        vec3 lit = uSunlight * sunAt(1.0, mu), skylight = uSunlight * (vec3(0.045, 0.075, 0.13) * smoothstep(-0.12, 0.35, mu) + vec3(0.0036, 0.0052, 0.0085));

        // The cloud's shadow falls away from the sun, longer the lower it stands.
        vec2 fall = sunward / max(mu, 0.14);
        float shade = (1.0 - 0.7 * cloudAt(p + fall * 0.0025).x) * (1.0 - 0.6 * cloudAt(p + fall * 0.0085).x);

        vec3 land = paint * mix(0.7, 1.3, grain.a) * (lit * max(dot(n, uSun), 0.0) * shade + skylight) * 0.3183;
        // Water: its own dark blue, and the sun on the waves.
        vec3 halfway = normalize(uSun - way);
        float nh = max(dot(q, halfway), 0.0), rough = mix(0.005, 0.034, clamp(relief.a + (grain.a - 0.5) * 0.5 * fine, 0.0, 1.0)), d2 = nh * nh * (rough - 1.0) + 1.0;
        float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(halfway, -way), 0.0), 5.0);
        float glint = rough / (3.14159 * d2 * d2) * fresnel / (4.0 * max(facing, 0.12));
        vec3 sea = paint * (lit * max(mu, 0.0) * mix(1.0, shade, 0.6) + skylight) * 0.3183 + lit * vec3(0.90, 1.0, 1.12) * glint * shade * smoothstep(0.0, 0.1, mu);
        vec3 below = mix(sea, land, dry);
        float town = relief.b * relief.b;
        below += uLamps * dry * (1.0 - smoothstep(-0.10, 0.02, mu)) * mix(vec3(1.0, 0.60, 0.24), vec3(1.0, 0.84, 0.58), smoothstep(0.1, 0.7, town)) * town * (0.4 + 1.6 * grain.g * fine + 0.6 * (1.0 - fine)) * 1.6;

        vec4 cloud = cloudAt(p);
        float near = cloudAt(p + sunward * 0.0045).z, further = cloudAt(p + sunward * 0.016).z;
        float rise = (cloud.z - near) * 1.7 + (cloud.z - further) * 1.0;
        float day = smoothstep(-0.04, 0.12, mu);
        float bright = clamp(0.10 * day + 0.74 * max(mu, 0.0) + rise * (0.2 + 0.8 * length(sunward)) * day, 0.05 * day, 1.0);
        vec3 white = (uSunlight * sunAt(1.0 + 9.0 / 6371.0, mu + 0.02) * bright + skylight * 1.4) * 0.3183 * 0.82;
        float slant = 1.0 / max(facing, 0.3);
        float thick = 1.0 - pow(1.0 - 0.97 * cloud.x, slant), veil = 1.0 - pow(1.0 - 0.45 * smoothstep(0.15, 1.0, cloud.y), slant);
        float edge = smoothstep(0.02, 0.10, -dot(way, q)); // the last of the ground is lost in the air
        vec3 seen = colour + below * through * edge;
        float shut = (1.0 - (1.0 - thick) * (1.0 - veil)) * edge;
        colour = mix(seen, veilOver + white * throughOver, shut);
      }
    }
    // High in the air, a thin layer goes on glowing all night.
    if (b < 0.0) {
      float off = (low - 1.0 - 94.0 / 6371.0) * 6371.0;
      colour += uSunlight * vec3(0.0085, 0.0135, 0.0062) * (exp(-off * off / 26.0) + 0.09 * exp(-abs(off) / 18.0)) * (1.0 - smoothstep(-0.3, -0.08, dot(q, uSun)));
    }
    // The sun itself, reddened by the air it is seen through; and the glare of it, which no planet can hide.
    float off = acos(min(toward, 1.0));
    colour += uSunlight * exp(-(LOST * airs + HAZE * dusts)) * 14.0 * (1.0 - smoothstep(DISC - uPixel, DISC + uPixel, off)) * (1.0 - smoothstep(-uPixel, uPixel, b < 0.0 ? 1.0 - low : -1.0));
    colour += uSun0 * vec3(1.0, 0.80, 0.50) * 0.000092 * pow(off * off + 0.00001, -0.9) * exp(-off * 9.0);
    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function planetMaterial({ maps, lite }) {
  return new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: fragment({ steps: lite ? 7 : 12 }),
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uGround: { value: maps.ground }, uRelief: { value: maps.relief }, uCloud: { value: maps.cloud }, uTile: { value: maps.tile },
      uSun: { value: new THREE.Vector3() }, uSunlight: { value: new THREE.Color() }, uSun0: { value: new THREE.Color() },
      uUp: { value: new THREE.Vector3(0, 1, 0) }, uFore: { value: new THREE.Vector3(0, 0, -1) }, uSide: { value: new THREE.Vector3(1, 0, 0) },
      uTrack: { value: 0 }, uHigh: { value: 800 / 6371 }, uPixel: { value: 0.0007 }, uLamps: { value: 1 },
    },
  })
}
// Where the planet stands to the station, for this frame. `sun` is the way to the sun, `light` its strength, `track`
// how far round the station has come (radians), `high` its height in km; `tilt` rolls the planet about the line ahead and
// `nose` lifts the rim ahead by so much, which is the station's own attitude.
const AHEAD = new THREE.Vector3(1, 0, 0), ROUND = new THREE.Vector3(0, 0, 1)
const attitude = (vector, nose, tilt) => vector.applyAxisAngle(AHEAD, nose).applyAxisAngle(ROUND, tilt)
export function setPlanet(material, { sun, light, track, tilt = 0, nose = 0, high = 900, lamps = 1 }, camera, height) {
  const u = material.uniforms
  u.uSun.value.copy(sun)
  u.uSunlight.value.setRGB(1, 0.98, 0.95).multiplyScalar(light)
  attitude(u.uUp.value.set(0, 1, 0), nose, tilt)
  attitude(u.uFore.value.set(0, 0, -1), nose, tilt)
  attitude(u.uSide.value.set(1, 0, 0), nose, tilt)
  u.uTrack.value = track
  u.uHigh.value = high / 6371
  u.uPixel.value = (camera.fov * Math.PI) / 180 / height
  u.uLamps.value = lamps
  const [r, g, b] = sunLeft(high, Math.asin(THREE.MathUtils.clamp(u.uUp.value.dot(sun), -1, 1)), LEFT)
  u.uSun0.value.setRGB(r, g, b).multiply(u.uSunlight.value)
}
const LEFT = [0, 0, 0]
