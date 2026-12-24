// Draws the surfaces a world is made of (surface.js lists them): each one's grain, bumps and shine,
// worked out once on the graphics card into a layer of one texture. A layer holds, for every
// point of one repeat of the pattern: which way its bumps tip the light (red, green), how light
// or dark it is (blue) and how rough (alpha). Every pattern repeats without a seam.
//
// To add one: a line in surface.js, and here a few lines of GLSL under the same name that set
//   h  its height, 0 to 1      t  its tone, 0 dark to 1 light      r  its roughness, 0 to 1
// for the point p (0 to 1 each way; the grain of a thing with a grain runs along x). `RELIEF` is how
// tall h stands against one repeat. two(w, t) is for a pattern of two colours: w is 1 where the
// part's own colour shows and 0 where its second one does.
import * as THREE from "three"
import { drawOnce } from "./once.js"
import { SURFACES, usedSurfaces } from "./surface.js"

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 outColor;
#define TAU 6.2831853
uvec2 pcg(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}
vec2 hash(vec2 cell, float seed) { return vec2(pcg(uvec2(ivec2(cell) + ivec2(seed * 131.0, seed * 57.0) + 7000))) / 4294967295.0; }
// Noise that repeats every \`per\` cells: values 0 to 1, and slopes -1 to 1.
float sq(float x) { return x * x; }
float vn(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(mod(i, per), s).x, hash(mod(i + vec2(1, 0), per), s).x, f.x), mix(hash(mod(i + vec2(0, 1), per), s).x, hash(mod(i + vec2(1, 1), per), s).x, f.x), f.y);
}
float slopeAt(vec2 i, vec2 f, vec2 o, vec2 per, float s) {
  float a = hash(mod(i + o, per), s).x * TAU;
  return dot(vec2(cos(a), sin(a)), f - o);
}
float gn(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 1.5 * mix(mix(slopeAt(i, f, vec2(0), per, s), slopeAt(i, f, vec2(1, 0), per, s), u.x), mix(slopeAt(i, f, vec2(0, 1), per, s), slopeAt(i, f, vec2(1), per, s), u.x), u.y);
}
float fbm(vec2 p, vec2 per, int octaves, float s) {
  float sum = 0.0, amp = 0.5;
  for (int o = 0; o < octaves; o++) { sum += amp * gn(p, per, s + float(o)); p *= 2.0; per *= 2.0; amp *= 0.5; }
  return 0.5 + 0.62 * sum;
}
float ridged(vec2 p, vec2 per, int octaves, float s) {
  float sum = 0.0, amp = 0.55;
  for (int o = 0; o < octaves; o++) { float n = 1.0 - abs(gn(p, per, s + float(o))); sum += amp * n * n; p *= 2.0; per *= 2.0; amp *= 0.5; }
  return sum;
}
// Cells round scattered points: how far to the nearest and the next, and two numbers of its own.
vec4 cells(vec2 p, vec2 per, float loose, float s) {
  vec2 i = floor(p), f = fract(p);
  float one = 9.0, two = 9.0;
  vec2 own = vec2(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y);
    vec2 at = hash(mod(i + o, per), s);
    float d = length(o + 0.5 + (at - 0.5) * loose - f);
    if (d < one) { two = one; one = d; own = hash(mod(i + o, per), s + 9.0); } else if (d < two) two = d;
  }
  return vec4(one, two, own);
}
// Split stone: each cell a flat face lying at its own height and tipped its own way, worn where
// two meet. Its height, how far to the next face, and a number of its own.
vec3 faces(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  float one = 9.0, two = 9.0;
  vec3 sum = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = mod(i + vec2(x, y), per), d = vec2(x, y) + hash(c, s) - f, own = hash(c, s + 9.0);
    float far = length(d);
    if (far < one) { two = one; one = far; } else if (far < two) two = far;
    sum += exp(-15.0 * far) * vec3(0.5 + 0.7 * (own.x - 0.5) + 1.7 * dot(d, own - 0.5), own.y, 1.0);
  }
  return vec3(sum.x / sum.z, two - one, sum.y / sum.z);
}
float two(float w, float t) { return mix(clamp(t, 0.0, 1.0) * 0.2, 0.3 + 0.7 * clamp(t, 0.0, 1.0), w); }
// The grain of a board, q.x along it and q.y across: a trunk's rings, cut through lengthwise. Off to
// the sides of its heart they run straight, and over it they close in long arches. Every year is
// pale and ends in a dark line; some are marked and some hardly show.
vec3 grain(vec2 q, vec2 per, float rings, float s) {
  float bend = gn(q * vec2(2.0, 3.0), per * vec2(2.0, 3.0), s) * 0.035 + gn(q * vec2(5.0, 16.0), per * vec2(5.0, 16.0), s + 1.0) * 0.006;
  float heart = 0.5 - abs(fract(q.y + bend) - 0.5), cut = 0.02 + 0.16 * vn(vec2(q.x * 2.0, 0.5), vec2(per.x * 2.0, 4.0), s + 6.0);
  heart = 0.5 - sqrt((0.5 - heart) * (0.5 - heart) + 0.0006);
  float age = rings * (sqrt(heart * heart + cut * cut) + 0.3 * bend);
  age += 1.4 * (vn(vec2(age * 0.31, 0.5), vec2(999.0), s + 7.0) - 0.5);
  float ring = fract(age), late = smoothstep(0.2, 0.92, ring) * (1.0 - smoothstep(0.92, 1.0, ring)) * (0.3 + hash(vec2(floor(age), 1.0), s + 8.0).x);
  float fibre = vn(q * vec2(5.0, 190.0), per * vec2(5.0, 190.0), s + 2.0) * 0.55 + vn(q * vec2(11.0, 340.0), per * vec2(11.0, 340.0), s + 3.0) * 0.45;
  float pore = smoothstep(0.74, 0.92, vn(q * vec2(34.0, 360.0), per * vec2(34.0, 360.0), s + 4.0)) * (0.4 + 0.6 * late);
  float broad = fbm(q * vec2(1.0, 4.0), per * vec2(1.0, 4.0), 4, s + 5.0);
  return vec3(0.5 + 0.3 * (fibre - 0.5) - 0.5 * pore - 0.18 * late, 0.7 - 0.42 * late + 0.24 * (fibre - 0.5) + 0.5 * (broad - 0.5) - 0.3 * pore, 0.42 + 0.3 * late - 0.2 * (fibre - 0.5) + 0.3 * pore);
}
`

const TAIL = /* glsl */ `
void main() {
  float h, t, r;
  stuff(vUv, h, t, r);
  outColor = vec4(h, t, r, 1.0);
}
`
// Which way its bumps tip the light: from how high it stands on either side. A drawing of its own, and
// not the pattern worked out five times in one: a browser takes seconds to build a shader that long.
const SLOPE = /* glsl */ `
precision highp float;
precision highp int;
out vec4 outColor;
uniform highp sampler2D uMap;
uniform float uTall;
float high(ivec2 at) {
  ivec2 size = textureSize(uMap, 0);
  return texelFetch(uMap, (at + size) % size, 0).r;
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec3 here = texelFetch(uMap, at, 0).rgb;
  vec2 slope = vec2(high(at + ivec2(1, 0)) - high(at - ivec2(1, 0)), high(at + ivec2(0, 1)) - high(at - ivec2(0, 1))) * 0.5 * float(textureSize(uMap, 0).x) * uTall;
  outColor = vec4(-slope / sqrt(1.0 + dot(slope, slope)) * 0.5 + 0.5, clamp(here.g, 0.0, 1.0), clamp(here.b, 0.0, 1.0));
}
`

// [how tall it stands against one repeat, its lines]
export const STUFF = {
  wood: [0.0022, `vec3 g = grain(p, vec2(1), 80.0, 1.0); h = g.x; t = g.y; r = g.z;`],
  planks: [0.004, `
    float rows = 8.0, row = floor(p.y * rows), y = fract(p.y * rows);
    vec2 own = hash(vec2(row, 3), 5.0);
    float x = fract(p.x + own.x), joint = 0.5 + 0.24 * (own.y - 0.5), side = step(joint, x);
    vec2 board = hash(vec2(row, side), 8.0);
    float edge = min(min(y, 1.0 - y) * 0.125, min(abs(x - joint), min(x, 1.0 - x)));
    float gap = smoothstep(0.0006, 0.0032, edge);
    vec3 g = grain(vec2(p.x + board.x, y * 0.32 + board.y * 7.0), vec2(1, 64), 48.0, 2.0);
    h = mix(0.0, 0.62 + 0.3 * (g.x - 0.5) + 0.12 * board.x, gap); t = (g.y + 0.34 * (board.y - 0.5)) * mix(0.25, 1.0, gap); r = mix(0.9, g.z, gap);`],
  bark: [0.05, `
    vec2 q = p + vec2(0.03 * gn(p * vec2(4, 9), vec2(4, 9), 3.0), 0.024 * gn(p * vec2(3, 7), vec2(3, 7), 2.0) + 0.006 * gn(p * vec2(12, 26), vec2(12, 26), 7.0));
    vec4 c = cells(q * vec2(5, 17), vec2(5, 17), 1.0, 1.0), k = cells(q * vec2(17, 34), vec2(17, 34), 1.0, 6.0); float plate = smoothstep(0.02, 0.4, c.y - c.x), chip = smoothstep(0.0, 0.14, k.y - k.x);
    float fibre = fbm(p * vec2(12, 88), vec2(12, 88), 3, 4.0), broad = fbm(p * vec2(3, 6), vec2(3, 6), 4, 9.0);
    h = plate * (0.52 + 0.22 * c.z + 0.16 * chip) + 0.26 * (fibre - 0.5); t = 0.1 + 0.52 * plate * (0.72 + 0.5 * c.w) + 0.12 * chip * plate + 0.42 * (fibre - 0.5) + 0.5 * (broad - 0.5); r = 0.75 - 0.25 * plate;`],
  brushed: [0.0006, `
    float line = vn(p * vec2(3, 380), vec2(3, 380), 1.0) * 0.6 + vn(p * vec2(7, 250), vec2(7, 250), 2.0) * 0.4;
    float broad = fbm(p * vec2(2, 5), vec2(2, 5), 3, 3.0); h = line; t = 0.5 + 0.8 * (line - 0.5) + 0.3 * (broad - 0.5); r = 0.5 + 0.5 * (line - 0.5) + 0.7 * (broad - 0.5);`],
  polished: [0.0004, `
    float broad = fbm(p * 3.0, vec2(3), 5, 1.0); float hair = smoothstep(0.86, 0.98, vn(p * vec2(4, 340), vec2(4, 340), 3.0));
    h = 0.5 - 0.2 * hair; t = 0.5 + 0.4 * (broad - 0.5); r = 0.36 + 0.9 * (broad - 0.42) + 0.2 * hair;`],
  cast: [0.004, `
    float grit = fbm(p * 60.0, vec2(60), 3, 1.0); vec4 c = cells(p * 22.0, vec2(22), 1.0, 2.0);
    float pit = (1.0 - smoothstep(0.08, 0.22, c.x)) * step(0.8, c.z); h = grit - 0.7 * pit; t = 0.55 + 0.6 * (grit - 0.5) - 0.4 * pit; r = 0.5 + 0.6 * (grit - 0.5) + 0.3 * pit;`],
  hammered: [0.022, `
    vec4 c = cells(p * 9.0, vec2(9), 0.9, 1.0); h = c.x * c.x * 1.3; t = 0.35 + 0.8 * h; r = 0.4 + 0.3 * (vn(p * 90.0, vec2(90), 2.0) - 0.5) + 0.3 * h;`],
  patina: [0.004, `
    float m = fbm(p * 3.0 + 0.9 * vec2(gn(p * 4.0, vec2(4), 7.0), gn(p * 4.0, vec2(4), 8.0)), vec2(3), 6, 1.0); float fine = fbm(p * 40.0, vec2(40), 3, 4.0);
    float w = smoothstep(0.44, 0.56, m + 0.12 * (fine - 0.5)); h = 0.3 * fine + 0.35 * (1.0 - w); t = two(w, 0.5 + 0.9 * (fine - 0.5) + 0.8 * (m - 0.5)); r = mix(0.86, 0.32, w) + 0.3 * (fine - 0.5);`],
  painted: [0.0016, `float peel = gn(p * 46.0, vec2(46), 1.0) * 0.6 + gn(p * 90.0, vec2(90), 2.0) * 0.4; h = 0.5 + 0.5 * peel; float broad = fbm(p * 3.0, vec2(3), 4, 3.0); t = broad; r = 0.5 + 1.0 * (broad - 0.5);`],
  knurl: [0.045, `vec2 q = vec2(p.x + p.y, p.x - p.y) * 10.0; vec2 f = 1.0 - abs(fract(q) * 2.0 - 1.0); h = min(1.0, min(f.x, f.y) * 1.5); t = 0.1 + 0.85 * h; r = 0.7 - 0.4 * h;`],
  marble: [0.0004, `
    vec2 q = p + 0.12 * vec2(gn(p * 3.0, vec2(3), 1.0), gn(p * 3.0, vec2(3), 2.0)) + 0.045 * vec2(gn(p * 9.0, vec2(9), 3.0), gn(p * 9.0, vec2(9), 4.0));
    float broad = fbm(q * 2.0, vec2(2), 5, 5.0); float strong = abs(gn(q * vec2(2, 3), vec2(2, 3), 6.0)); float thin = abs(gn(q * vec2(5, 4), vec2(5, 4), 7.0));
    float vein = (1.0 - smoothstep(0.0, 0.10 + 0.10 * broad, strong)) * (0.35 + 0.65 * smoothstep(0.35, 0.65, broad)) + 0.5 * (1.0 - smoothstep(0.0, 0.05, thin)) * smoothstep(0.5, 0.75, fbm(p * 3.0, vec2(3), 3, 9.0));
    h = 0.5; t = clamp(0.98 - 0.85 * vein - 0.35 * (0.5 - broad), 0.0, 1.0); r = 0.5 + 0.6 * (fbm(p * 5.0, vec2(5), 4, 11.0) - 0.5);`],
  terrazzo: [0.0006, `
    vec4 a = cells(p * 13.0, vec2(13), 1.0, 1.0), b = cells(p * 31.0, vec2(31), 1.0, 2.0), c = cells(p * 70.0, vec2(70), 1.0, 3.0);
    float big = smoothstep(0.06, 0.09, a.y - a.x) * step(0.5, a.z), mid = smoothstep(0.08, 0.13, b.y - b.x) * step(0.55, b.z), small = smoothstep(0.1, 0.2, c.y - c.x) * step(0.62, c.z);
    float w = max(big, max(mid, small)); float own = big > 0.5 ? a.w : mid > 0.5 ? b.w : c.w; h = 0.5; t = two(w, own); r = 0.45 + 0.2 * (own - 0.5) + 0.5 * (fbm(p * 4.0, vec2(4), 4, 8.0) - 0.5);`],
  concrete: [0.0022, `
    float blot = fbm(p * 2.0 + 0.3 * vec2(gn(p * 3.0, vec2(3), 11.0)), vec2(2), 6, 1.0), fine = fbm(p * 70.0, vec2(70), 3, 4.0); vec4 c = cells(p * 30.0, vec2(30), 1.0, 5.0), k = cells(p * 11.0, vec2(11), 1.0, 6.0);
    float pit = (1.0 - smoothstep(0.05, 0.16, c.x)) * step(0.78, c.z) + (1.0 - smoothstep(0.03, 0.08, k.x)) * step(0.6, k.z);
    h = 0.6 + 0.22 * (fine - 0.5) + 0.2 * (blot - 0.5) - 0.6 * min(pit, 1.0); t = 0.58 + 1.0 * (blot - 0.5) + 0.22 * (fine - 0.5) - 0.42 * min(pit, 1.0); r = 0.55 - 0.9 * (blot - 0.5) + 0.3 * (fine - 0.5);`],
  shuttered: [0.0042, `
    float rows = 12.0, row = floor(p.y * rows), y = fract(p.y * rows); vec2 own = hash(vec2(row, 1), 3.0); float x = fract(p.x + own.x);
    vec3 g = grain(vec2(p.x + own.x, y * 0.3 + own.y * 5.0), vec2(1, 64), 36.0, 4.0); float edge = min(min(y, 1.0 - y) / rows, min(x, 1.0 - x) * 0.7); float seam = 1.0 - smoothstep(0.0, 0.0028, edge);
    float blot = fbm(p * 2.0, vec2(2), 5, 1.0); vec4 c = cells(p * 24.0, vec2(24), 1.0, 6.0); float pit = (1.0 - smoothstep(0.05, 0.13, c.x)) * step(0.84, c.z);
    h = 0.42 + 0.16 * own.y + 0.3 * (g.x - 0.5) + 0.42 * seam - 0.5 * pit; t = 0.52 + 0.8 * (blot - 0.5) + 0.36 * (own.y - 0.5) + 0.24 * (g.y - 0.6) - 0.3 * pit - 0.12 * seam; r = 0.5 + 0.4 * (g.z - 0.5) - 0.5 * (blot - 0.5);`],
  rock: [0.05, `
    vec2 q = p + 0.04 * vec2(gn(p * 5.0, vec2(5), 1.0), gn(p * 5.0, vec2(5), 2.0)) + 0.01 * vec2(gn(p * 19.0, vec2(19), 3.0), gn(p * 19.0, vec2(19), 4.0));
    vec3 a = faces(q * vec2(4, 6), vec2(4, 6), 5.0), b = faces(q * vec2(11, 17), vec2(11, 17), 6.0), c = faces(q * vec2(31, 43), vec2(31, 43), 7.0); float big = fbm(q * vec2(2, 3), vec2(2, 3), 6, 12.0), fine = fbm(p * 34.0, vec2(34), 5, 9.0), beds = fbm(vec2(q.x * 3.0, q.y * 34.0), vec2(3, 34), 3, 16.0);
    float split = (1.0 - smoothstep(0.0, 0.07, a.y)) * smoothstep(0.42, 0.62, fbm(p * 4.0, vec2(4), 3, 15.0)), face = 0.55 * a.x + 0.3 * b.x + 0.12 * c.x;
    h = face + 0.3 * big + 0.12 * (fine - 0.5) + 0.07 * (beds - 0.5) - 0.12 * split; t = 0.5 + 0.55 * (face - 0.48) + 0.7 * (big - 0.5) + 0.36 * (fine - 0.5) + 0.26 * (beds - 0.5) + 0.2 * (a.z - 0.5) + 0.16 * (b.z - 0.5) - 0.3 * split; r = 0.5 + 0.4 * (fine - 0.5) - 0.2 * (a.z - 0.5);`],
  paving: [0.006, `
    vec2 q = p * vec2(3, 4); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = mod(floor(q), vec2(3, 4)), f = fract(q); vec2 own = hash(id, 2.0);
    vec2 m = min(f, 1.0 - f) / vec2(3, 4); float wob = 0.0012 * gn(p * 30.0, vec2(30), 7.0); float w = smoothstep(0.0028, 0.006, min(m.x, m.y) + wob);
    float fine = fbm(p * 26.0, vec2(26), 5, 3.0), broad = fbm(p * 4.0 + own * 3.0, vec2(4), 3, 5.0); h = mix(0.05, 0.7 + 0.25 * (fine - 0.5) + 0.2 * (own.x - 0.5) + 0.12 * dot(f - 0.5, own - 0.5), w); t = two(w, 0.5 + 0.55 * (own.y - 0.5) + 0.7 * (broad - 0.5) + 0.4 * (fine - 0.5)); r = mix(0.95, 0.5 + 0.8 * (broad - 0.5), w);`],
  cobble: [0.045, `
    vec4 c = cells(p * 9.0, vec2(9), 0.62, 1.0); float w = smoothstep(0.05, 0.16, c.y - c.x), fine = fbm(p * 40.0, vec2(40), 4, 3.0); float dome = 1.0 - smoothstep(0.0, 0.75, c.x);
    h = mix(0.0, 0.35 + 0.6 * sqrt(max(dome, 0.0)) + 0.1 * (fine - 0.5), w); t = two(w, 0.35 + 0.5 * c.z + 0.4 * (fine - 0.5)); r = mix(0.95, 0.35 + 0.5 * c.w, w);`],
  brick: [0.0085, `
    vec2 q = p * vec2(8, 24); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = mod(floor(q), vec2(8, 24)), f = fract(q); vec2 own = hash(id, 2.0);
    vec2 m = min(f, 1.0 - f) / vec2(8, 24); float wob = 0.0011 * gn(p * 60.0, vec2(60), 7.0) + 0.0007 * gn(p * 130.0, vec2(130), 8.0); float w = smoothstep(0.0022, 0.0042, min(m.x, m.y) + wob);
    float fine = fbm(p * 90.0, vec2(90), 3, 3.0), broad = fbm(p * vec2(9, 20), vec2(9, 20), 3, 5.0); h = mix(0.18 + 0.2 * fine, 0.72 + 0.3 * (fine - 0.5) + 0.16 * (own.x - 0.5), w); t = two(w, 0.46 + 0.95 * (own.y - 0.5) + 0.5 * (broad - 0.5) + 0.5 * (fine - 0.5)); r = 0.6 + 0.4 * (fine - 0.5);`],
  tiles: [0.005, `
    vec2 q = p * 6.0; vec2 id = mod(floor(q), vec2(6)), f = fract(q), own = hash(id, 2.0); vec2 m = min(f, 1.0 - f); float e = min(m.x, m.y); float w = smoothstep(0.012, 0.024, e);
    float wave = gn(p * 14.0, vec2(14), 4.0) * 0.5 + gn(p * 30.0, vec2(30), 5.0) * 0.2; h = mix(0.1, 0.62 + 0.3 * smoothstep(0.02, 0.09, e) + 0.03 * wave + 0.16 * dot(f - 0.5, own - 0.5), w); t = two(w, 0.5 + 0.6 * (own.x - 0.5) + 0.25 * wave); r = mix(1.0, 0.36 + 0.3 * own.y, w);`],
  asphalt: [0.012, `
    vec4 a = cells(p * 80.0, vec2(80), 1.0, 1.0), b = cells(p * 42.0, vec2(42), 1.0, 2.0); float broad = fbm(p * 3.0, vec2(3), 5, 3.0); h = 0.6 * (1.0 - a.x) + 0.5 * (1.0 - b.x) * step(0.5, b.z); t = 0.24 + 0.4 * a.z * (1.0 - a.x) + 0.3 * step(0.86, b.z) * (1.0 - b.x) + 0.5 * (broad - 0.5); r = 0.5 + 0.3 * (a.w - 0.5);`],
  wet: [0.0052, `
    vec4 a = cells(p * 170.0, vec2(170), 1.0, 1.0), b = cells(p * 90.0, vec2(90), 1.0, 2.0); float broad = fbm(p * 2.0 + 0.4 * vec2(gn(p * 5.0, vec2(5), 6.0), gn(p * 5.0, vec2(5), 7.0)), vec2(2), 6, 3.0);
    float pool = smoothstep(0.5, 0.6, broad); float stone = 0.6 * (1.0 - a.x) + 0.45 * (1.0 - b.x) * step(0.5, b.z); h = mix(stone, 0.9, pool); t = mix(0.3 + 0.36 * a.z * (1.0 - a.x), 0.12, pool); r = mix(0.62 + 0.26 * (a.w - 0.5) - 0.7 * smoothstep(0.36, 0.52, broad) * 0.5, 0.0, pool);`],
  plaster: [0.005, `
    vec2 q = p + 0.08 * vec2(gn(p * 3.0, vec2(3), 1.0), gn(p * 3.0, vec2(3), 2.0)); float stroke = fbm(q * vec2(5, 9), vec2(5, 9), 5, 3.0), fine = fbm(p * 80.0, vec2(80), 3, 6.0); h = 0.7 * stroke + 0.12 * fine; t = 0.5 + 0.9 * (stroke - 0.5) + 0.12 * (fine - 0.5); r = 0.5 + 0.7 * (0.5 - stroke);`],
  clay: [0.0035, `
    float turn = vn(p * vec2(2, 70), vec2(2, 70), 1.0) * 0.6 + vn(p * vec2(3, 150), vec2(3, 150), 2.0) * 0.4, broad = fbm(p * 4.0, vec2(4), 5, 3.0), grit = fbm(p * 110.0, vec2(110), 2, 5.0); vec4 c = cells(p * 60.0, vec2(60), 1.0, 6.0); float speck = (1.0 - smoothstep(0.05, 0.2, c.x)) * step(0.88, c.z);
    h = 0.5 + 0.45 * (turn - 0.5) + 0.3 * (grit - 0.5); t = 0.55 + 0.4 * (turn - 0.5) + 0.8 * (broad - 0.5) - 0.5 * speck; r = 0.5 + 0.6 * (grit - 0.5);`],
  linen: [0.0075, `
    vec2 q = p * 48.0; vec2 slub = vec2(vn(vec2(p.x * 9.0, floor(q.y)), vec2(9, 48), 1.0), vn(vec2(floor(q.x), p.y * 9.0), vec2(48, 9), 2.0)); vec2 f = fract(q); float over = mod(floor(q.x) + floor(q.y), 2.0);
    float along = sqrt(max(0.0, 1.0 - sq((f.y * 2.0 - 1.0) / (0.72 + 0.4 * slub.x)))) * (0.45 + 0.55 * sin(3.14159 * f.x)), down = sqrt(max(0.0, 1.0 - sq((f.x * 2.0 - 1.0) / (0.72 + 0.4 * slub.y)))) * (0.45 + 0.55 * sin(3.14159 * f.y));
    h = over > 0.5 ? max(along, 0.3 * down) : max(down, 0.3 * along); t = 0.1 + 0.6 * h + 0.42 * ((over > 0.5 ? slub.x : slub.y) - 0.25); r = 0.5 + 0.3 * (1.0 - h);`],
  twill: [0.007, `
    vec2 q = p * 48.0; vec2 f = fract(q); float k = mod(floor(q.x) + floor(q.y), 3.0); float own = hash(mod(floor(vec2(q.x, 0.0)), vec2(48)), 2.0).x, fuzz = vn(p * 260.0, vec2(260), 4.0);
    float w = step(k, 1.5); float across = f.x * 2.0 - 1.0, run = (k + f.y) / 2.0; h = w > 0.5 ? sqrt(max(0.0, 1.0 - across * across)) * (0.5 + 0.5 * sin(3.14159 * clamp(run, 0.0, 1.0))) : 0.35 * sqrt(max(0.0, 1.0 - sq(f.y * 2.0 - 1.0)));
    t = two(w, 0.25 + 0.5 * h + 0.4 * (own - 0.5) + 0.3 * (fuzz - 0.5)); r = 0.5;`],
  knit: [0.03, `
    vec2 q = p * vec2(18, 24); float x = abs(fract(q.x) * 2.0 - 1.0), y = fract(q.y + x * 0.62), fuzz = vn(p * vec2(300, 200), vec2(300, 200), 2.0); float d = abs(y * 2.0 - 1.0); float yarn = sqrt(max(0.0, 1.0 - d * d * 1.25)) * smoothstep(0.0, 0.22, x) * (1.0 - smoothstep(0.86, 1.02, x));
    h = yarn + 0.08 * fuzz; t = 0.08 + 0.8 * yarn + 0.24 * (fuzz - 0.5); r = 0.5;`],
  velvet: [0.003, `
    vec2 q = p + 0.14 * vec2(gn(p * 2.0, vec2(2), 1.0), gn(p * 3.0, vec2(3), 2.0)); float crush = fbm(q * 3.0, vec2(3), 4, 3.0), pile = vn(p * 420.0, vec2(420), 5.0); h = 0.25 * pile + 0.7 * crush; t = 0.5 + 1.3 * (crush - 0.5) + 0.25 * (pile - 0.5); r = 0.5;`],
  carpet: [0.02, `vec4 c = cells(p * 42.0, vec2(42), 0.7, 1.0); float fuzz = vn(p * 400.0, vec2(400), 2.0); h = 0.85 * (1.0 - c.x) + 0.15 * fuzz; t = 0.05 + 0.75 * (1.0 - c.x) + 0.25 * (c.z - 0.5) + 0.2 * (fuzz - 0.5); r = 0.5;`],
  leather: [0.0075, `
    vec2 q = p + 0.012 * vec2(gn(p * 14.0, vec2(14), 5.0), gn(p * 14.0, vec2(14), 6.0)); vec4 c = cells(q * 40.0, vec2(40), 1.0, 1.0), k = cells(q * 15.0, vec2(15), 1.0, 2.0); float crease = smoothstep(0.02, 0.2, c.y - c.x), fold = smoothstep(0.0, 0.1, k.y - k.x), broad = fbm(p * 3.0, vec2(3), 4, 3.0);
    h = 0.62 * crease * (0.75 + 0.25 * (1.0 - c.x)) + 0.3 * fold; t = 0.12 + 0.5 * crease + 0.2 * fold + 0.55 * (broad - 0.4); r = 0.72 - 0.35 * crease + 0.5 * (broad - 0.5);`],
  paper: [0.0016, `float a = fbm(p * 40.0, vec2(40), 4, 1.0), b = vn(p * vec2(30, 160), vec2(30, 160), 3.0), c = vn(p * vec2(160, 30), vec2(160, 30), 4.0); h = 0.5 * a + 0.25 * (b + c); t = 0.5 + 0.7 * (a - 0.5) + 0.25 * (b * c - 0.25); r = 0.5 + 0.3 * (a - 0.5);`],
  card: [0.0018, `float flute = 0.5 + 0.5 * sin(p.y * TAU * 56.0), a = fbm(p * 46.0, vec2(46), 3, 1.0), b = smoothstep(0.7, 0.9, vn(p * vec2(60, 150), vec2(60, 150), 3.0)); h = 0.3 * flute + 0.35 * a; t = 0.55 + 0.6 * (a - 0.5) - 0.3 * b + 0.08 * flute; r = 0.5;`],
  turf: [0.014, `
    float top = 0.0, own1 = 0.5;
    for (int k = 0; k < 9; k++) {
      vec2 per = vec2(24.0 + 4.0 * float(k)), q = p * per, i = floor(q), f = fract(q); float s = 3.0 + 11.0 * float(k);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(x, y), root = hash(mod(i + o, per), s), own = hash(mod(i + o, per), s + 5.0), d = f - o - root; float turn = own.x * TAU; vec2 way = vec2(cos(turn), sin(turn));
        float far = dot(d, way) / (0.75 + 0.25 * own.y), side = dot(d, vec2(-way.y, way.x)) - 0.3 * (own.y - 0.5) * far * far, wide = 0.1 * sqrt(clamp(1.0 - far, 0.0, 1.0)) * smoothstep(-0.05, 0.1, far);
        float stands = (0.2 + 0.4 * own.y + 0.45 * clamp(far, 0.0, 1.0)) * smoothstep(0.0, 0.8, 1.0 - abs(side) / max(wide, 0.001));
        if (stands > top) { top = stands; own1 = own.y; }
      }
    }
    float broad = fbm(p * 4.0, vec2(4), 5, 7.0); h = 0.8 * top + 0.2 * broad; t = -0.02 + 0.68 * top + 0.2 * (own1 - 0.5) + 0.85 * (broad - 0.5); r = 0.5;`],
  soil: [0.035, `
    vec4 c = cells(p * 26.0, vec2(26), 1.0, 1.0); float a = fbm(p * 9.0, vec2(9), 6, 2.0), clod = (1.0 - c.x) * step(0.55, c.z); h = 0.75 * a + 0.35 * clod; t = 0.2 + 0.9 * (a - 0.25) + 0.2 * clod; r = 0.5 + 0.4 * (a - 0.5);`],
  gravel: [0.03, `
    vec4 a = cells(p * 22.0, vec2(22), 0.95, 1.0), b = cells(p * 46.0, vec2(46), 1.0, 2.0); float da = 1.0 - smoothstep(0.1, 0.62, a.x), db = 0.55 * (1.0 - smoothstep(0.1, 0.6, b.x)); float big = step(0.42, a.z) * da; h = max(big, db); float own = big > db ? a.w : b.w; t = h * (0.35 + 0.75 * own) + 0.12 * fbm(p * 60.0, vec2(60), 2, 5.0); r = 0.35 + 0.4 * own;`],
  sand: [0.009, `
    vec2 q = p; q.y += 0.03 * gn(p * vec2(3, 4), vec2(3, 4), 1.0) + 0.012 * gn(p * vec2(7, 9), vec2(7, 9), 2.0); float wave = fract(q.y * 15.0); wave = smoothstep(0.0, 0.7, wave) * (1.0 - smoothstep(0.7, 1.0, wave)); float strength = 0.35 + 0.65 * fbm(p * 2.0, vec2(2), 3, 6.0), grit = vn(p * 380.0, vec2(380), 3.0), broad = fbm(p * 4.0, vec2(4), 4, 7.0);
    h = 0.75 * wave * strength + 0.07 * grit; t = 0.42 + 0.4 * wave * strength + 0.3 * (grit - 0.5) + 0.5 * (broad - 0.5); r = 0.5;`],
  snow: [0.01, `float a = fbm(p * 5.0, vec2(5), 5, 1.0), g = hash(floor(p * 500.0), 3.0).x; h = 0.85 * a + 0.05 * g; t = 0.6 + 0.7 * (a - 0.5); r = 0.75 - 0.75 * step(0.994, g);`],
  moss: [0.035, `
    vec2 q = p * 44.0 + 0.7 * vec2(gn(p * 13.0, vec2(13), 5.0), gn(p * 13.0, vec2(13), 6.0)), i = floor(q), f = fract(q); float top = 0.0, own1 = 0.5;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y), own = hash(mod(i + o, vec2(44)), 3.0), d = f - o - own; float far = length(d);
      float leaves = 0.5 + 0.5 * cos(atan(d.y, d.x) * (6.0 + floor(own.y * 4.0)) + own.x * TAU);
      float stands = (1.0 - smoothstep(0.0, 1.05, far)) * (0.6 + 0.4 * own.x) * mix(1.0, 0.45 + 0.55 * leaves, smoothstep(0.04, 0.35, far));
      if (stands > top) { top = stands; own1 = own.y; }
    }
    vec4 k = cells(p * 6.0 + 0.4 * vec2(gn(p * 7.0, vec2(7), 8.0), gn(p * 7.0, vec2(7), 9.0)), vec2(6), 1.0, 2.0); float pad = 1.0 - smoothstep(0.0, 0.85, k.x), broad = fbm(p * 5.0, vec2(5), 4, 7.0);
    h = 0.5 * sqrt(pad) + 0.42 * top; t = 0.02 + 0.62 * top + 0.22 * pad + 0.55 * (broad - 0.35) + 0.16 * (own1 - 0.5); r = 0.5;`],
  plastic: [0.0011, `float a = vn(p * 230.0, vec2(230), 1.0), b = vn(p * 130.0, vec2(130), 2.0); h = 0.5 * (a + b); t = 0.5; r = 0.5 + 0.5 * (fbm(p * 4.0, vec2(4), 3, 3.0) - 0.5);`],
  rubber: [0.003, `float a = fbm(p * 90.0, vec2(90), 3, 1.0), b = fbm(p * 5.0, vec2(5), 4, 2.0); h = a; t = 0.5 + 0.5 * (b - 0.5) + 0.3 * (a - 0.5); r = 0.5 + 0.7 * (b - 0.5);`],
  carbon: [0.004, `
    vec2 q = p * 8.0; float k = mod(floor(q.x) + floor(q.y), 4.0); vec2 f = fract(q); float w = step(k, 1.5); float across = w > 0.5 ? f.x : f.y, run = w > 0.5 ? (k + f.y) / 2.0 : (k - 2.0 + 1.0 - f.x) / 2.0; float strand = vn(vec2(across * 26.0 + 40.0 * w, run), vec2(512, 4), 2.0); h = sin(3.14159 * clamp(run, 0.0, 1.0)) * 0.7 + 0.12 * strand; t = mix(0.12, 0.62, w) + 0.3 * h + 0.2 * (strand - 0.5); r = mix(0.35, 0.65, w);`],
  ripple: [0.055, `
    float sum = 0.0, weigh = 0.0;
    for (int i = 0; i < 22; i++) {
      vec2 own = hash(vec2(i, 3), 4.0), more = hash(vec2(i, 8), 6.0);
      float size = 1.0 + floor(pow(own.x, 1.5) * 13.0), turn = own.y * TAU;
      vec2 way = floor(vec2(cos(turn), sin(turn)) * size + 0.5);
      if (dot(way, way) < 0.5) way = vec2(1.0, 0.0);
      float amp = 1.0 / pow(length(way), 1.15);
      // Crests sharper than troughs, as water's are.
      float wave = 1.0 - abs(sin(3.14159265 * dot(way, p) + more.x * 3.14159265 + 0.0));
      sum += amp * pow(wave, 1.6); weigh += amp;
    }
    h = sum / weigh * 1.4; t = clamp(h * 1.05, 0.0, 1.0); r = 0.5;`],
  frost: [0.006, `
    float a = ridged(p * 6.0, vec2(6), 5, 1.0), b = fbm(p * 60.0, vec2(60), 3, 8.0); h = 0.6 * a + 0.3 * b; t = 0.4 + 0.5 * a; r = 0.4 + 0.5 * (b - 0.5) + 0.25 * a;`],
}

const VERTEX = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

// The texture every material reads. Until it has been drawn, and where nothing is to be spent on it, one
// that is even: flat, of each thing's own colour and as rough as it says.
export const SURFACE_MAP = { value: null }
export function evenSurface() {
  const texture = new THREE.DataArrayTexture(new Uint8Array([128, 128, 170, 128]), 1, 1, 1)
  texture.needsUpdate = true
  return (SURFACE_MAP.value = texture)
}

// Draws every surface named so far. Called by the scene once its world is loaded, and again when a
// page has brought a new one; nothing is drawn, and nothing made, where no part names one. They come
// once their shaders are built (once.js), or, given `now`, before this returns: the scene is on show.
export function drawSurfaces(gl, size = 1024, now = false) {
  const names = [...usedSurfaces()]
  if (!names.length) return null
  const target = new THREE.WebGLArrayRenderTarget(size, size, names.length, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) })
  const type = gl.extensions.has("EXT_color_buffer_float") ? THREE.FloatType : THREE.HalfFloatType
  const heights = new THREE.WebGLRenderTarget(size, size, { type, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const geometry = new THREE.PlaneGeometry(2, 2)
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const sheet = (fragmentShader, uniforms = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false }))
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  const slope = sheet(SLOPE, { uMap: { value: heights.texture }, uTall: { value: 0 } })
  const patterns = names.map((name) => sheet(`${HEAD}\nvoid stuff(vec2 p, out float h, out float t, out float r) {${STUFF[name][1]}}\n${TAIL}`))
  const show = (one, onto, layer) => {
    for (const mesh of scene.children) mesh.visible = mesh === one
    gl.setRenderTarget(onto, layer)
    gl.render(scene, camera)
  }
  const draw = () => {
    gl.initRenderTarget(target)
    patterns.forEach((pattern, layer) => {
      show(pattern, heights, 0)
      slope.material.uniforms.uTall.value = STUFF[names[layer]][0] * SURFACES[names[layer]].bump
      // Its smaller copies are made once, after the last layer.
      target.texture.mipmapsAutoUpdate = layer === names.length - 1
      show(slope, target, layer)
    })
    SURFACE_MAP.value = target.texture
  }
  const done = () => {
    for (const { material } of scene.children) material.dispose()
    geometry.dispose()
    heights.dispose()
  }
  if (now) {
    const before = gl.getRenderTarget()
    draw()
    gl.setRenderTarget(before)
    done()
  } else {
    evenSurface()
    drawOnce(gl, scene, draw, target).then(done)
  }
  return target
}

// What a material that shows surfaces is given: in the vertex shader the numbers a part carries
// (build.js writes them as bytes), in the fragment shader the reading of them (style.js puts each
// in its place).
export const SURFACE_VERTEX = /* glsl */ `
  attribute vec2 aUv;
  attribute vec4 aSurf;
  attribute vec4 aTone;
  attribute vec4 aWith;
  varying vec2 vSurfUv;
  flat varying vec4 vSurf;
  flat varying vec4 vTone;
  flat varying vec4 vWith;
`
export const SURFACE_PASS = /* glsl */ `
  vSurfUv = aUv;
  vSurf = aSurf;
  vTone = aTone;
  vWith = aWith;
`
export const SURFACE_HEAD = /* glsl */ `
  uniform mediump sampler2DArray uSurfaces;
  varying vec2 vSurfUv;
  flat varying vec4 vSurf;
  flat varying vec4 vTone;
  flat varying vec4 vWith;
  vec4 surfaceHere;
`
// The colour: from its darkest to its lightest, and the second colour where there is one. A slow
// second reading of the same pattern, many times larger, keeps the repeat from showing.
export const SURFACE_COLOUR = /* glsl */ `
  surfaceHere = vec4(0.5);
  float journeyRough = vSurf.y / 255.0;
  float journeyMetal = vSurf.z < 127.5 ? vSurf.z / 127.0 : 0.0;
  float journeySheen = vSurf.z > 127.5 ? (vSurf.z - 128.0) / 127.0 : 0.0;
  float journeyColours = mod(vTone.z, 4.0);
  float journeyThrough = floor(vTone.z / 4.0) / 60.0;
  if (vSurf.x > 0.5) {
    float layer = floor(vSurf.x - 0.5);
    surfaceHere = texture(uSurfaces, vec3(vSurfUv, layer));
    float wide = textureLod(uSurfaces, vec3(vSurfUv * 0.137 + 0.31, layer), 3.0).z;
    float tone = surfaceHere.z;
    vec3 second = vWith.rgb * vWith.rgb;
    float dark = vTone.x / 100.0;
    float light = vTone.y / 100.0;
    if (journeyColours > 1.5) {
      // Veined: the second colour runs through the first.
      diffuseColor.rgb = mix(second, diffuseColor.rgb, tone);
    } else if (journeyColours > 0.5) {
      // Two colours, told apart in the one number (two() above).
      vec3 first = diffuseColor.rgb * mix(dark, light, clamp((tone - 0.3) / 0.7, 0.0, 1.0));
      diffuseColor.rgb = mix(second * (0.75 + 2.5 * min(tone, 0.2)), first, smoothstep(0.2, 0.3, tone)) * mix(0.9, 1.1, wide);
    } else {
      diffuseColor.rgb *= mix(dark, light, tone) * mix(0.94, 1.06, wide);
    }
    #ifdef JOURNEY_GROUND
      // Land: what is trodden bare, and then what is steep, each coming through the last by its own
      // bumps. (Written out, and told how the pattern runs: read inside a loop, Direct3D takes the
      // largest copy of a texture at any distance, and far hills glitter.)
      float groundTone = mix(dark, light, tone);
      vec2 groundX = dFdx(vSurfUv), groundY = dFdy(vSurfUv);
      vec4 groundOver;
      float groundBare;
      groundOver = uGround[0].x > 0.5 ? textureGrad(uSurfaces, vec3(vSurfUv * uGround[0].y, floor(uGround[0].x - 0.5)), groundX * uGround[0].y, groundY * uGround[0].y) : surfaceHere;
      groundBare = uGround[0].x > 0.5 ? smoothstep(0.3, 0.7, vGround.x + (groundOver.z - surfaceHere.z) * 0.5 * step(0.01, vGround.x)) : 0.0;
      groundTone = mix(groundTone, mix(uGround[0].z, uGround[0].w, groundOver.z), groundBare);
      surfaceHere = mix(surfaceHere, groundOver, groundBare);
      // What is steep has larger faces the further off it is seen, as a mountain has: its pattern is
      // read at the size that still shows there, and never as one small tile over and over.
      float steepSize = uGround[1].y, steepFar = max(0.0, log2(min(length(groundX), length(groundY)) * steepSize * float(textureSize(uSurfaces, 0).x)) - 0.5);
      steepSize *= exp2(-floor(steepFar));
      groundOver = uGround[1].x > 0.5 ? mix(
        textureGrad(uSurfaces, vec3(vSurfUv * steepSize, floor(uGround[1].x - 0.5)), groundX * steepSize, groundY * steepSize),
        textureGrad(uSurfaces, vec3(vSurfUv * steepSize * 0.5, floor(uGround[1].x - 0.5)), groundX * steepSize * 0.5, groundY * steepSize * 0.5), fract(steepFar)) : surfaceHere;
      groundBare = uGround[1].x > 0.5 ? smoothstep(0.3, 0.7, vGround.y + (groundOver.z - surfaceHere.z) * 0.5 * step(0.01, vGround.y)) : 0.0;
      groundTone = mix(groundTone, mix(uGround[1].z, uGround[1].w, groundOver.z), groundBare);
      surfaceHere = mix(surfaceHere, groundOver, groundBare);
      diffuseColor.rgb *= groundTone / max(mix(dark, light, tone), 0.05);
    #endif
  }
`
export const SURFACE_ROUGH = /* glsl */ `
  if (journeyRough > 0.0) roughnessFactor = clamp(journeyRough + (surfaceHere.w * 2.0 - 1.0) * vTone.w / 200.0 * step(0.5, vSurf.x), 0.03, 1.0);
`
export const SURFACE_METAL = /* glsl */ `
  metalnessFactor = max(metalnessFactor, journeyMetal);
`
// The bumps: the pattern's own axes are found from how it runs across the screen here. Past the
// distance where they would be finer than a pixel the texture's smaller copies have flattened
// them, and what they did to the light is carried by the roughness instead.
export const SURFACE_NORMAL = /* glsl */ `
  if (vSurf.x > 0.5 && vSurf.w > 0.0) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 sx = dFdx(vSurfUv), sy = dFdy(vSurfUv);
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    vec3 along = qx * sx.x + qy * sy.x, up = qx * sx.y + qy * sy.y;
    float most = max(dot(along, along), dot(up, up));
    if (most > 0.0) {
      vec2 tip = (surfaceHere.xy * 2.0 - 1.0) * vSurf.w / 64.0;
      normal = normalize(normal + (along * tip.x + up * tip.y) * inversesqrt(most) * faceDirection);
    }
  }
`

// Geometry that names no surface (land, a shape made by hand) is given the numbers for none, so
// that one material draws everything.
export function whole(geometry) {
  const count = geometry.attributes.position.count
  const fill = (name, size, Type) => {
    if (!geometry.attributes[name]) geometry.setAttribute(name, new THREE.BufferAttribute(new Type(count * size), size))
  }
  fill("aGlow", 1, Float32Array)
  fill("aUv", 2, Float32Array)
  for (const name of ["aSurf", "aTone", "aWith"]) fill(name, 4, Uint8Array)
  return geometry
}
