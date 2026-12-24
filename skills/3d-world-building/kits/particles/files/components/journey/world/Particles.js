"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js"
import { asset } from "../asset"
import { getRide, holdAsset, watchJourney } from "../store"
import { HAND_GLSL, handUniforms } from "./hand"
import { inTurn, kinOf, makerOf } from "./making"
import { poseTrack } from "./pose"
import { THREAD, finish, formShape, heaped, pictureShape, pieces, seeded, threadShape } from "./grains"

// Clouds of grains that take shapes: a brand's word becomes a turning galaxy, the galaxy winds
// itself up into a helix, the helix becomes the product, the product a photograph made of its own
// dust. Each cloud is one draw call of points; every shape it takes is made once into textures, the
// first two under the loader and the rest between the pictures after it (making.js), and where each
// grain is, is worked out on the GPU from the ride, so the CPU never moves one. The world file lists
// them:
//
//   PARTICLES = [{
//     id: "swarm",                what a journey's `poses` call it
//     count: 40000,               grains. Beads: 20,000 reads as a cloud, 60,000 as a surface.
//                                 Glow wants many more and far smaller: 200,000 to 350,000. Two
//                                 fifths of them in the lighter picture, and half of what there
//                                 is on a machine found slow; a glow's then give more light each
//     at: [x, y, z], turn, scale, where the cloud's middle stands, its turn about the vertical
//     look: "bead",               "bead": each grain a small lit ball, solid, in the hour's light
//                                 (the default: reads as made of something); "glow":
//                                 light of its own, added together where grains crowd, many
//                                 faint and a few brilliant, each in or out of focus by itself
//                                 (night and space); "dust": soft and fine, lit by nothing (a
//                                 haze that takes shape)
//     size: 0.04,                 metres across a grain; a glow, 0.01 to 0.02
//     color: "#e9e4d8",           its colour where a shape has none of its own
//     shapes: [ ... ],            what it can be, in order: below
//     sweep: [1, 0, 0],           the way a change crosses the cloud: grains further along it
//                                 go later, so a change runs across as a wave
//     stagger: 0.45,              how much of a change the wave takes (0: all go at once)
//     flight: 0.6,                how wide the threads swing round one another on their way:
//                                 0 goes straight across
//     drift: 0.012,               metres they stir by while the scene is moving (0: still)
//     shy: 0.06,                  they part round the pointer and scatter from a click
//                                 (world/hand.js): how far, for each metre from the eye
//     maxPx: 14,                  the most CSS pixels across a grain is drawn; nearer, it fades.
//                                 A glow out of focus is a disc, and may be 60
//     loose: 0.02,                glow: the share of grains that belong to no shape and hang in
//     room: [30, 16, 24],         the air round the cloud, in a box of these metres
//   }]
//
// A shape is one of these, each with any of `at`, `turn`, `scale` (where it stands in the
// cloud), `color`, or `colors` for a form (a ramp of two or more, from its middle to its rim), and
// `round` (0 to 1: how much each grain is shaded as a ball in the bead look; 1, but 0.3 for a
// photograph, which is already lit and reads as itself when its grains are nearly flat), and `spin`
// (radians a second it turns by itself about the cloud's upright middle line, while the scene is
// moving). A glow is tuned shape by shape, with
//   light: 1                    how bright it is
//   even: 0                     0: a few brilliant grains among many faint, as stars are; 1: all
//                               alike. What is drawn in lines, and a photograph: 0.4 to 0.7
//   fine: 1                     how large its grains are, against the cloud's `size`
//   gas: 0.1                    the share of them drawn wide, and so faint that they show only
//                               where they crowd, as a glow about the rest
//   dim: 0                      how much fainter it is for each metre further off, in halvings
//   seenFrom: [0, 5, 9]         where in the cloud it is mostly looked at from: what is hidden
//                               from there is dimmed, so it reads as solid (a flower)
// The shapes:
//   { text: "NORTHWIND", width: 9, depth: 0.3, font: "700 200px serif" }
//                               a word, `width` metres across, its grains `depth` deep. The font
//                               is the page's own unless given (`var(--display)` in it is the
//                               page's display face); it is loaded before it is used. With
//                               `threads` it is written in fine lines that run along its strokes,
//                               and that share of them has come loose (0.1; also for an image)
//   { image: "/brand/mark.svg", width: 4, depth: 0.2, keep: "alpha" }
//                               a logo or a picture: its pixels where it is not clear ("alpha"),
//                               light ("light") or dark ("dark"), in its own colours unless
//                               `color` is given
//   { photo: "/depth/lake.webp", depth: "/depth/lake-depth.png", width: 10, deep: 3 }
//                               a photograph as dust, every grain a pixel of it in its own
//                               colour, set out by its depth map `deep` metres front to back. In
//                               the glow look the light parts have the grains and the dark none
//   { model: "/models/bottle.glb" }   a model's surface, in its own paint
//   { geometry }                a built thing's surface (world/build.js), in its own paint
//   { form: "galaxy", radius: 6 }     a form worked out from numbers: sphere, scatter, galaxy,
//                               torus, ring, helix, flower, globe, wave, cube, grid
//                               (world/grains.js says what each takes). A globe's `map` is a
//                               picture of the whole world: red its land, green the currents of
//                               its sea, blue its lit towns, the brighter the more grains
//
// A shape is come to by currents: threads of grains leave in turn, curl round one another and lay
// themselves down along what they become. Or say how with `by`:
//   by: "wind"                  a galaxy's, winding itself up: from a `galaxy` to a `helix`
//   by: "open"                  each grain swings out about the foot of the shape: from a flower's
//                               bud (`open: 0`) to the flower, petal by petal
//   by: "dust"                  the grains come loose one by one, hang about as a turning cloud and
//                               are drawn together late: where streams would show as long threads
//
// The journey's `poses.<id>` move it along the ride (world/pose.js):
//   shape    which shape, by its place in `shapes`; between two numbers it is on its way (1.5
//            is half way from the second to the third). Ease it over a beat or more.
//   scatter  0 to 1: blown apart into a loose cloud, wherever it is
//   turn, at, scale   the whole cloud; `turn` about the vertical, or [x, y, z] to lean it too
//   show     0 to 1: how much it shows (a `bead` is there from 0.5 up, or not at all)
//   blur     glow: how wide the lens is open, in metres: 0 all sharp, 0.1 a disc near and far
//   focus    what it is sharp at: metres beyond the cloud's middle (below 0: in front of it)
//
// Reduced motion: each stop shows its shape at rest. Nothing stirs or spins, and grains that are
// touched stand parted there without having moved.
const NONE = []
const WIDE = 1024 // texels across a shape's textures
const REST = { shape: 0, scatter: 0, show: 1, turn: 0, at: [0, 0, 0], scale: 1, blur: 0, focus: 0 }
const LOOKS = { bead: 0, glow: 1, dust: 2 }
const BY = { wind: 1, open: 2, dust: 3 }

const VERTEX = /* glsl */ `
uniform sampler2D uFrom; // the shape it leaves: where its grains are, and their colours
uniform sampler2D uWas;
uniform sampler2D uTo;   // the shape it comes to, the same
uniform sampler2D uWill;
uniform int uCount;
uniform float uGone;   // how far it is between them
uniform int uBy;       // 0 by currents, 1 wound, 2 opening, 3 as dust
uniform vec2 uTurned;  // how far each of the two has spun
uniform vec2 uBall;    // the radius of each, where it is a globe with a far side
uniform vec2 uRope;    // the rope a galaxy winds into: half its length, its pitch
uniform vec3 uSweep;   // the way a change crosses the cloud
uniform float uStagger;
uniform float uFlight;
uniform float uScatter;
uniform float uDrift;
uniform float uClock;
uniform float uSize;
uniform float uScale;
uniform float uMaxPx;
uniform float uShy;
uniform float uOpacity;
uniform vec2 uLens;    // how far off it is sharp, how wide it is open
uniform vec4 uRoom;    // the air round the cloud, and the share of grains loose in it
uniform vec4 uMake;    // how alike the grains of each shape are, and the share of them that is gas
uniform vec4 uFine;    // how small the grains of each are, and how much fainter for each metre further off
varying vec4 vColor;
varying float vFade;
${HAND_GLSL}
const float PI = 3.14159265;
uint stir(uint n) {
  n = (n ^ 61u) ^ (n >> 16);
  n *= 9u;
  n ^= n >> 4;
  n *= 0x27d4eb2du;
  return n ^ (n >> 15);
}
vec2 pairOf(uint n) { return vec2(n & 0xffffu, n >> 16) / 65535.0; }
ivec2 texel(int slot) { return ivec2(slot % ${WIDE}, slot / ${WIDE}); }
vec3 spun(vec3 p, float turn) {
  float c = cos(turn);
  float s = sin(turn);
  return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
}
// Which way a current sets where it passes p, wandering a little from the way it is told.
vec3 current(vec3 p, vec3 way) {
  return normalize(way + vec3(sin(p.y * 1.1 + p.z * 0.5), sin(p.z * 0.7 + p.x * 0.6 + 1.3), sin(p.x * 0.8 - p.y * 0.7 + 2.1)) * 0.55 + 1e-3);
}
float ease(float x) { return x * x * (3.0 - 2.0 * x); }

void main() {
  int id = gl_VertexID;
  uint h = stir(uint(id));
  vec2 seed = pairOf(h);
  vec2 more = pairOf(stir(h));
  ivec2 own1 = texel(id);
  vec4 from = texelFetch(uFrom, own1, 0);
  vec4 to = texelFetch(uTo, own1, 0);
  vec4 was = texelFetch(uWas, own1, 0);
  vec4 will = texelFetch(uWill, own1, 0);
  vec3 a = spun(from.xyz, uTurned.x);
  vec3 b = spun(to.xyz, uTurned.y);
  vec3 p = a;
  float k = 0.0;
  float aloft = 0.0;
  float trail = 1.0; // on its way a thread is brightest at its head, and some are far brighter than others
  float when = 0.0;  // and takes its new colour at a moment of its own
  if (uGone > 0.0) {
    if (uBy == 1) {
      // Wound up: a grain goes when the strand has grown to where it belongs, first round and in,
      // faster as it nears the middle, then up (or down) the rope along its own strand.
      float far = abs(to.y) / uRope.x;
      float due = 0.06 + 0.66 * min(far, 1.0);
      float into = clamp(uGone / due, 0.0, 1.0);
      float left = pow(1.0 - into, 0.72);
      float r0 = length(from.xz);
      float r = mix(length(to.xz), r0, left);
      float swirl = log(1.0 / (0.1 + 0.9 * left)) / log(10.0);
      float climb = ease(clamp((uGone - due * 0.86) / (1.0 - due * 0.86) * 1.35, 0.0, 1.0));
      float y = mix(from.y * left, to.y, climb);
      float angle = atan(from.z, from.x) + from.w * swirl + climb * to.y * uRope.y;
      p = spun(vec3(cos(angle) * r, y, sin(angle) * r), uTurned.x);
      k = clamp(into * 0.5 + climb * 0.5, 0.0, 1.0);
    } else if (uBy == 2) {
      // Opening: each grain swings about the foot of the shape, the first petals first.
      k = ease(clamp((uGone - uStagger * from.w) / (1.0 - uStagger), 0.0, 1.0));
      float ra = length(a);
      float rb = length(b);
      vec3 da = a / max(ra, 1e-4);
      vec3 db = b / max(rb, 1e-4);
      float swing = acos(clamp(dot(da, db), -0.9999, 0.9999));
      p = (sin((1.0 - k) * swing) * da + sin(k * swing) * db) / max(sin(swing), 1e-3) * mix(ra, rb, k);
    } else if (uBy == 3) {
      // As dust: each grain comes loose by itself and is carried out sideways, some a hand's breadth
      // and some far. What is loose turns as one, the inner faster, so what was a strand is a sheet
      // of its own colour, winding in; only late does a grain make for its own place. What is inmost
      // takes the new colour first.
      float far = pow(more.x, 1.7);
      float wait = uStagger * clamp(0.5 * from.w + 0.5 * seed.x, 0.0, 1.0);
      float x = clamp((uGone - wait) / (1.0 - uStagger), 0.0, 1.0);
      float loose = smoothstep(0.0, 0.35, x);
      k = ease(clamp((x - 0.25) / 0.75, 0.0, 1.0));
      aloft = loose * (1.0 - smoothstep(0.5, 1.0, x));
      when = 0.5 * (far - 0.4);
      trail = 1.0 + 0.8 * aloft;
      float r = mix(length(from.xz), length(to.xz), k) + aloft * uFlight * (0.12 + 2.1 * far);
      float first = atan(from.z, from.x);
      float last = atan(to.z, to.x) - first;
      last -= 2.0 * PI * ceil(last / (2.0 * PI));
      float angle = first - uTurned.x + mix(-3.5 * loose * uGone / (0.5 + r), last + uTurned.x - uTurned.y, k * k * k);
      p = vec3(cos(angle) * r, mix(from.y, to.y, k), sin(angle) * r);
      p += aloft * uFlight * (0.45 * sin(p.yzx * vec3(1.9, 1.5, 1.7) + sin(p.zxy * 2.3 + uGone * 3.0) + vec3(0.0, 2.0, 4.0)) + 0.4 * (vec3(seed, fract(more.x * 57.0)) - 0.5));
    } else {
      // By currents. The grains of a thread follow its middle one, close about it on the way.
      int half1 = (uCount + 1) / 2;
      int place = id < half1 ? id * 2 : (id - half1) * 2 + 1;
      int thread = place / ${THREAD};
      float along = float(place - thread * ${THREAD}) / ${THREAD}.0;
      int guide = min(thread * ${THREAD / 2} + ${THREAD / 4}, half1 - 1);
      vec4 g0 = texelFetch(uFrom, texel(guide), 0);
      vec3 ga = spun(g0.xyz, uTurned.x);
      vec3 gb = spun(texelFetch(uTo, texel(guide), 0).xyz, uTurned.y);
      vec2 own = pairOf(stir(uint(thread) + 977u));
      vec2 own2 = own - 0.5;
      float wait = uStagger * clamp(0.74 * mix(g0.w, own.x, 0.25) + 0.24 * along + 0.02 * seed.x, 0.0, 1.0);
      float x = clamp((uGone - wait) / (1.0 - uStagger), 0.0, 1.0);
      k = ease(x);
      float m = 1.0 - k;
      float reach = uFlight * (0.6 + 0.35 * min(length(gb - ga), 6.0));
      // Away from those that are still to go, and home round the upright middle line, as it turns.
      vec3 c1 = ga + current(ga, uSweep * -1.2) * reach;
      vec3 c2 = gb - current(gb, normalize(vec3(gb.z, 0.0, -gb.x) + 1e-3) * 1.4) * reach;
      vec3 line = ga * m * m * m + c1 * 3.0 * k * m * m + c2 * 3.0 * k * k * m + gb * k * k * k;
      float mid = sin(PI * k);
      aloft = mid;
      when = 0.4 * (fract(own.x * 13.0 + own.y * 7.0) - 0.5);
      float rank = fract(own.x * 5.0 + own.y * 17.0);
      trail = mix(1.0, (0.2 + 2.8 * exp(-along * 3.6)) * mix(0.4, 3.4, rank * rank * rank * rank), smoothstep(0.0, 0.6, mid));
      // Round one another: each thread coils about the current it is in, near enough in step with
      // the ones beside it, so they go as ribbons and not as a tangle.
      vec3 ahead = normalize(gb - ga + 1e-3);
      vec3 side = normalize(cross(ahead, vec3(0.13, 1.0, 0.21)));
      vec3 above = cross(side, ahead);
      float coil = 2.0 * PI * (k * 1.25 + dot(ga, vec3(0.09, 0.21, 0.13))) + own2.y * 1.1;
      line += (side * cos(coil) + above * sin(coil)) * mid * uFlight * (0.2 + 0.2 * own2.x);
      float close = uFlight > 0.0 ? 1.0 - 0.93 * smoothstep(0.0, 0.55, mid) : 1.0;
      // The brilliant ones keep to the line, and the faint ones stray round it.
      p = line + mix(a - ga, b - gb, k) * close + (vec3(seed, more.x) - 0.5) * mid * uFlight * 0.24 * more.y * more.y * more.y;
    }
  }
  // It stirs: all of it together, as weed does in a slow sea, and each grain a little by itself.
  p += uDrift * (sin(p.yzx * 1.3 + uClock * vec3(0.31, 0.23, 0.27)) + 0.45 * sin(seed.xyx * 6.28 * vec3(1.0, 1.0, 3.0) + uClock * mix(0.2, 0.6, more.x)));
  if (uScatter > 0.0) {
    // Scattered: thrown out from the middle, each its own way and distance.
    vec3 out3 = normalize(vec3(seed, more.x) - 0.5 + 1e-4);
    p += out3 * uScatter * (1.5 + 5.0 * more.y) + sin(vec3(seed * 40.0, more.x * 23.0) + uClock * 0.3) * uScatter * 0.6;
  }
  vec4 color = mix(was, will, k);
  // What an open flower hides of itself is hidden only when the petals over it are down.
  if (uBy == 2) color.a = mix(was.a, will.a, uGone * uGone * uGone);
#ifdef GLOW
  // How bright: many faint and a few brilliant, the same few in every shape; or all more alike.
  float bright = mix(0.26 * pow(more.y + 0.0016, -0.72), 0.78, mix(uMake.x, uMake.y, k));
  // And some are gas: wide, and so faint that only where they crowd do they show.
  bool astray = fract(seed.x * 61.0 + seed.y) < uRoom.w;
  bool gas = !astray && seed.y < mix(uMake.z, uMake.w, k);
  if (gas) bright = 3.0 * (1.0 - aloft * (uBy == 3 ? 0.65 : 1.0));
  float dark = mix(was.a < 0.002 ? 1.0 : 0.0, will.a < 0.002 ? 1.0 : 0.0, k);
  // From one colour to the next it goes in a flash, as a thing does that is heated: two colours
  // mixed half and half would be grey.
  float turn1 = uBy == 1 ? smoothstep(0.5, 0.72, k) : uBy == 2 ? k : smoothstep(-0.1, 0.1, k - 0.5 - when);
  color.rgb = mix(was.rgb, will.rgb, turn1);
  // Thinned out on the way it loses most of the white in its colour, and gold what makes it
  // yellow: faint, the one is grey and the other olive.
  float deep = smoothstep(0.0, 0.4, aloft);
  float most = max(max(color.r, color.g), max(color.b, 1e-3));
  float pale = min(min(color.r, color.g), color.b) * 0.8 * deep;
  color.rgb = (color.rgb - pale) * most / (most - pale);
  if (color.r > color.b) color.g = mix(color.g, color.g * color.g / most, 0.45 * deep);
  float hot = uGone > 0.0 && uBy != 2 ? 4.0 * turn1 * (1.0 - turn1) : 0.0;
  if (uBy == 3) {
    // Dust is heated longer, and is gold well before it gets there: a veil of green over red is grey.
    hot = max(hot, smoothstep(-0.3, -0.1, k - 0.5 - when) * (1.0 - turn1));
    color.rgb = mix(color.rgb, vec3(1.0, 0.4, 0.05), hot * 0.95);
  } else {
    color.rgb = mix(color.rgb, vec3(1.0, 0.86, 0.5), hot * 0.75);
    color.g = mix(color.g, max(color.g, 0.53 * (color.r + color.b)), min(1.0, hot * 4.0)); // and never through violet
  }
  float light = 4.0 * color.a * color.a * (1.0 + hot * 0.6) * trail;
  if (uBy == 1) {
    // While a rope that is being wound is short, all of it is in one small place: less of each. And
    // blue goes toward sky blue as it is drawn in, or the red among it would turn it violet.
    light *= mix(1.0, mix(0.3, 1.0, uGone), k);
    if (color.b > color.r) color.g = mix(color.g, max(color.g, 0.36 * color.b), min(1.0, k * 2.0));
  }
  if (gas) light *= min(light, 1.2);
  // Light runs out through it from the middle, slowly, as if it had a pulse.
  light *= 0.82 + 0.75 * pow(0.5 + 0.5 * sin(length(p) * 1.25 - uClock * 0.7), 5.0);
  if (astray) {
    // Loose in the air, there whatever the cloud is, in the colour the cloud has.
    p = (vec3(seed, more.x) - 0.5) * uRoom.xyz + sin(uClock * 0.11 + more.y * 40.0 + vec3(0.0, 2.0, 4.0)) * 0.35;
    light = bright > 1.6 ? 1.0 : 0.0;
    dark = 0.0;
  }
#endif
  vec4 world = modelMatrix * vec4(p, 1.0);
#ifdef GLOW
  if (max(uBall.x, uBall.y) > 0.0 && !astray) {
    // A globe: how high above it the grain belongs, and how much of a globe it is by now.
    bool next = uBall.y > 0.0;
    vec3 rest = next ? to.xyz : from.xyz;
    float ball = next ? uBall.y : uBall.x;
    float high = length(rest) / ball;
    float whole = uBall.x > 0.0 && next ? 1.0 : next ? k : 1.0 - k;
    ball *= length(modelMatrix[0].xyz);
    vec3 middle = modelMatrix[3].xyz - cameraPosition;
    float shown;
    if (high > 1.002 && high < 1.0235) {
      // Its air is seen only edge on, so all of it is laid along the edge, wherever that is seen
      // from: a thin line, the brighter toward the sun.
      float away1 = length(middle);
      vec3 to1 = middle / away1;
      vec3 side1 = normalize(cross(to1, vec3(0.0, 1.0, 0.0)));
      float round1 = atan(rest.z, rest.x);
      vec3 rim = side1 * cos(round1) + cross(side1, to1) * sin(round1);
      float low = ball * high / away1;
      world.xyz = mix(world.xyz, modelMatrix[3].xyz + ball * high * (rim * sqrt(max(0.0, 1.0 - low * low)) - to1 * low), whole);
      float sun = pow(0.5 + 0.5 * dot(rim, normalize(vec3(-0.8, 0.6, 0.0))), 5.0);
      shown = 0.08 + 3.0 * sun;
      color.rgb = mix(color.rgb, vec3(1.0, 0.97, 0.9), sun * sun * 0.85 * whole);
    } else {
      // It hides what is behind it.
      vec3 to1 = normalize(world.xyz - cameraPosition);
      float facing = -dot(normalize(world.xyz - modelMatrix[3].xyz), to1);
      shown = high < 1.002 ? smoothstep(-0.02, 0.3, facing)
        : facing > 0.0 ? 1.0 : smoothstep(0.995, 1.005, length(middle - to1 * dot(middle, to1)) / ball);
    }
    light *= mix(1.0, shown, whole);
  }
#endif
  // The hand parts them: most give way, some hardly, nowhere quite as far as beside it, and they go
  // round it as they do, so it is a stir and not a hole.
  float ragged = 1.0 + 0.45 * sin(dot(world.xyz, vec3(2.9, 2.1, 1.7)) + uClock * 0.5) * sin(dot(world.xyz, vec3(-1.9, 2.6, 2.3)) - uClock * 0.4);
  vec3 push = handPush(world.xyz, uShy * ragged, seed.x) * (1.0 - 0.92 * more.y * more.y);
  world.xyz += push + cross(push, uHandLive > 0.001 ? uHandWay : uKnockWay) * 0.9;
  vec4 view = viewMatrix * world;
  float depth = max(-view.z, 0.001);
  gl_Position = projectionMatrix * view;
  float px = uSize * uScale / depth;
#ifdef GLOW
  if (!astray) light *= exp2(clamp((uLens.x - depth) * mix(uFine.z, uFine.w, k), -2.0, 1.0));
  // Drawn as a soft spot never smaller than the screen can hold still, wider and as much fainter
  // the further it is out of focus. What would be too faint to see is left out, and those that
  // stay are the brighter for it: the light is the same and there is far less to draw.
  float least = 2.6;
  float wide = gas ? min(uScale * mix(0.04, 0.14, more.x) / depth, uMaxPx * 0.6) : px * mix(uFine.x, uFine.y, k) * (0.75 + 0.3 * log2(1.0 + bright));
  if (astray) wide = px * 2.6;
  float disc = uScale * uLens.y * abs(depth - uLens.x) / (depth * uLens.x);
  if (astray) light *= 1.0 - smoothstep(3.0, 9.0, disc); // one close to the lens would be a blot
  float across = sqrt(wide * wide + least * least + disc * disc);
  float peak = light * bright * uOpacity * px * px / (across * across);
  float keep = 0.012;
  float stays = peak / keep;
  float chance = fract(seed.y * 7.0 + more.x);
  if (dark > 0.5) {
    peak = 0.0;
    across = max(px * 5.0, least);
    stays = 1.0;
  } else if (stays < 1.0) peak = keep * smoothstep(0.0, 0.12, stays - chance);
  peak *= 1.0 - smoothstep(uMaxPx * 0.8, uMaxPx * 1.6, across);
  if ((peak <= 0.0 && dark < 0.5) || view.z > -0.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  // Dust in front of stars is not black: what light comes through it is brown.
  // And a grain of light hides a little of what is behind it, the more the deeper its colour is:
  // where many crowd, white burns on, and a red or a blue stays what it is and does not wash out.
  vColor = dark > 0.5 ? vec4(0.0022, 0.0007, 0.0002, 0.08) * uOpacity * smoothstep(0.5, 1.0, dark) : vec4(color.rgb * peak, min(mix(0.5, 0.1, min(1.0, color.g * 1.2)) + 0.5 * max(0.0, color.r - color.g - color.b), 1.0) * min(peak, 0.9));
  vFade = smoothstep(5.0, 14.0, disc);
  gl_PointSize = min(across, uMaxPx * 1.6);
#else
  // Too close to the lens a grain would be a blot across the view: it fades as it nears.
  vColor = color;
  vFade = 1.0 - smoothstep(uMaxPx * 0.7, uMaxPx * 1.4, px);
  gl_PointSize = clamp(px, 1.0, uMaxPx * 1.4);
#endif
}
`

const FRAGMENT = /* glsl */ `
uniform float uLook;
uniform vec3 uKey;
uniform float uLight;
uniform float uAmbient;
uniform float uOpacity;
varying vec4 vColor;
varying float vFade;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  c.y = -c.y;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
#ifdef GLOW
  // In focus a soft spot, out of it a flat disc with a slightly brighter edge.
  float spot = exp(-r2 * 4.6) - 0.01 * r2;
  float disc = 0.34 * (0.8 + 0.4 * r2) * (1.0 - smoothstep(0.7, 1.0, r2));
  float a = mix(spot, disc, vFade);
  gl_FragColor = vec4(vColor.rgb * a, vColor.a * (1.0 - r2));
  #ifdef TONE_MAPPING
  // Straight to the screen, where light laid over light has no room to add up: less of each.
  gl_FragColor.rgb *= 0.45;
  #endif
#else
  vec4 color;
  if (uLook < 0.5) {
    // A bead: a small ball lit from the upper left and the front, with a point of shine.
    if (vFade * uOpacity < 0.5) discard;
    vec3 n = vec3(c, sqrt(1.0 - r2));
    vec3 l = normalize(vec3(-0.45, 0.6, 0.66));
    float lit = max(dot(n, l), 0.0);
    float shine = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
    vec3 light = mix(vec3(1.0), uAmbient + uKey * uLight * lit, vColor.a);
    color = vec4(vColor.rgb * light + uKey * shine * 0.3 * uLight * vColor.a, 1.0);
  } else {
    float a = (1.0 - smoothstep(0.15, 1.0, sqrt(r2))) * vFade * uOpacity;
    color = vec4(vColor.rgb, a);
  }
  if (color.a < 0.01) discard;
  gl_FragColor = color;
#endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

// The page's own faces, by the names the page gives them: canvas text knows no var().
const pageFont = (font) => {
  const style = getComputedStyle(document.body)
  return font.replace(/var\((--[\w-]+)\)/g, (_, name) => style.getPropertyValue(name).trim() || style.fontFamily || "sans-serif")
}

// A canvas to read back from.
function canvasOf(width, height) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas.getContext("2d", { willReadFrequently: true })
}

function* pixelsOf(draw) {
  const { width, height } = draw.canvas
  const pixels = new Uint8ClampedArray(width * height * 4)
  yield* pieces(height, (top, end) => pixels.set(draw.getImageData(0, top, width, end - top).data, top * width * 4), 128)
  return { pixels, width, height }
}

// Loaded and unpacked, so that drawing it holds nothing up.
async function loadImage(url) {
  const image = new Image()
  image.crossOrigin = "anonymous"
  image.src = asset(url)
  await image.decode().catch(() => {
    throw new Error(`could not load ${url}`)
  })
  return image
}

// A picture drawn no wider than `most` px, as pixels.
function* drawn(image, most = 1024) {
  const scale = Math.min(1, most / Math.max(image.naturalWidth || image.width, 1))
  const draw = canvasOf(Math.max(1, Math.round((image.naturalWidth || image.width) * scale)), Math.max(1, Math.round((image.naturalHeight || image.height) * scale)))
  draw.drawImage(image, 0, 0, draw.canvas.width, draw.canvas.height)
  yield
  return yield* pixelsOf(draw)
}

const bright = (r, g, b) => (r * 0.299 + g * 0.587 + b * 0.114) / 255
const KEEP = {
  alpha: (r, g, b, a) => a > 127,
  light: (r, g, b, a) => a > 127 && bright(r, g, b) > 0.55,
  dark: (r, g, b, a) => a > 127 && bright(r, g, b) < 0.43,
}
// A photograph as light: how bright a spot is, is how many grains it has (kept as its alpha), and
// each of them has the spot's colour in full. It thins out toward its edges, so it ends in dust
// and not in a frame.
function* inLight({ pixels, width, height }) {
  yield* pieces(height, (top, end) => {
    for (let index = top * width; index < end * width; index++) {
      const at = index * 4
      const x = (index % width) / width
      const y = Math.floor(index / width) / height
      const edge = Math.min(1, Math.min(x, 1 - x) * 9) * Math.min(1, Math.min(y, 1 - y) * 7)
      const most = Math.max(pixels[at], pixels[at + 1], pixels[at + 2], 1)
      pixels[at + 3] = 255 * (most / 255) ** 1.5 * edge * edge * (3 - 2 * edge)
      for (let k = 0; k < 3; k++) pixels[at + k] *= 255 / most
    }
  }, 16)
}

// Points over the surface of some meshes, as many on each as its share of the whole area.
function* surfaceOf(meshes, count, random) {
  const areas = []
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  for (const mesh of meshes) {
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    const at = geometry.attributes.position
    let area = 0
    yield* pieces(Math.floor(at.count / 3), (from, to) => {
      for (let i = from * 3; i < to * 3; i += 3) {
        a.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld)
        b.fromBufferAttribute(at, i + 1).applyMatrix4(mesh.matrixWorld)
        c.fromBufferAttribute(at, i + 2).applyMatrix4(mesh.matrixWorld)
        area += b.sub(a).cross(c.sub(a)).length() / 2
      }
    })
    areas.push(area)
  }
  const total = areas.reduce((sum, area) => sum + area, 0) || 1
  // The last grain of each mesh, counted through them all.
  const ends = []
  let so = 0
  for (const area of areas) ends.push(Math.round((count * (so += area)) / total))
  ends[ends.length - 1] = count
  const color = new THREE.Color()
  let index = -1
  let sampler = null
  let paint = null
  return yield* heaped(count, (grain) => {
    while (index < 0 || grain >= ends[index]) {
      const mesh = meshes[++index]
      sampler = grain < ends[index] && new MeshSurfaceSampler(mesh).setRandomGenerator(random).build()
      paint = mesh.geometry.attributes.color
      color.set(mesh.material?.color ?? "#ffffff")
    }
    sampler.sample(a, undefined, paint ? color : undefined)
    a.applyMatrix4(meshes[index].matrixWorld)
    return [a.x, a.y, a.z, 0, 1, -1, color.getHex()]
  })
}

// What a shape has to have before it can be made: a font, a picture, a model. The others wait for
// nothing.
const WAITS = ["text", "image", "photo", "model", "map"]
async function load(shape) {
  if (shape.text !== undefined) {
    const font = pageFont(shape.font || "700 220px var(--body)")
    await document.fonts?.load(font).catch(() => {})
    return font
  }
  if (shape.photo) return Promise.all([loadImage(shape.photo), shape.depth && loadImage(shape.depth)])
  if (shape.model) {
    const gltf = await new GLTFLoader().loadAsync(asset(shape.model))
    gltf.scene.updateMatrixWorld(true)
    const meshes = []
    gltf.scene.traverse((part) => part.isMesh && meshes.push(part))
    if (!meshes.length) throw new Error(`${shape.model} has no meshes`)
    return meshes
  }
  return loadImage(shape.image || shape.map)
}

// One shape as finished grains, made in pieces; `ready` is what `load` gave.
function* grainsOf(cloud, index, count, ready) {
  const shape = cloud.shapes[index]
  const sweep = cloud.sweep ?? [1, 0, 0]
  const glow = cloud.look === "glow"
  const own = { color: cloud.color, ...shape, glow }
  const write = shape.threads === undefined ? pictureShape : threadShape
  if (shape.form) return yield* formShape(shape.map ? { ...own, picture: yield* drawn(ready, 4096) } : own, count, sweep, 101)
  if (shape.text !== undefined) {
    const probe = canvasOf(8, 8)
    probe.font = ready
    const box = probe.measureText(shape.text)
    const high = Math.ceil((box.actualBoundingBoxAscent || 180) + (box.actualBoundingBoxDescent || 40)) + 20
    const draw = canvasOf(Math.ceil(box.width) + 40, high)
    draw.font = ready
    draw.fillStyle = "#fff"
    draw.textBaseline = "alphabetic"
    draw.fillText(shape.text, 20, high - 10 - (box.actualBoundingBoxDescent || 40))
    return yield* write(yield* pixelsOf(draw), count, { width: 9, ...own }, sweep, { keep: KEEP.alpha, own: false, seed: 11 + index })
  }
  if (shape.image) {
    const picture = yield* drawn(ready)
    let keep = KEEP[shape.keep]
    if (!keep) {
      let clear = false
      for (let at = 3; at < picture.pixels.length; at += 4) if (picture.pixels[at] < 250) (clear = true), (at = picture.pixels.length)
      keep = clear ? KEEP.alpha : KEEP.dark
    }
    return yield* write(picture, count, { width: 4, ...own }, sweep, { keep, own: !shape.color, seed: 13 + index })
  }
  if (shape.photo) {
    const picture = yield* drawn(ready[0])
    const depth = ready[1] && (yield* drawn(ready[1]))
    const near = depth ? (u, v) => depth.pixels[(Math.min(depth.height - 1, Math.floor(v * depth.height)) * depth.width + Math.min(depth.width - 1, Math.floor(u * depth.width))) * 4] / 255 : null
    if (glow) yield* inLight(picture)
    return yield* pictureShape(picture, count, { width: 10, round: 0.3, ...own, depth: shape.deep ?? 3 }, sweep, { keep: glow ? (r, g, b, a) => a : () => true, near, seed: 17 + index })
  }
  const random = seeded(19 + index)
  if (shape.geometry) {
    const mesh = new THREE.Mesh(shape.geometry, new THREE.MeshBasicMaterial({ color: shape.color || cloud.color || "#ffffff" }))
    mesh.updateMatrixWorld()
    return yield* finish(yield* surfaceOf([mesh], count, random), count, own, sweep)
  }
  if (shape.model) return yield* finish(yield* surfaceOf(ready, count, random), count, own, sweep)
  throw new Error("a shape is a text, image, photo, model, geometry or form")
}

// Where the ride has a cloud now: its pose, and the first and the last of its shapes that the page
// takes it to.
function placesOf(cloud) {
  const tracks = new WeakMap()
  const place = { pose: { ...REST }, first: 0, last: 0 }
  return () => {
    const { journey, t } = getRide()
    if (!journey) return place
    if (!tracks.has(journey)) {
      const stops = journey.poses?.[cloud.id] || NONE
      const named = stops.flatMap(([, { shape }]) => shape ?? [])
      tracks.set(journey, { read: poseTrack(stops, REST), first: Math.floor(Math.min(...named)), last: Math.ceil(Math.max(...named)) })
    }
    const { read, first, last } = tracks.get(journey)
    read(t, place.pose)
    place.first = Number.isFinite(first) ? first : 0
    place.last = Number.isFinite(last) ? last : 0
    return place
  }
}

// Till when the making may go on, once the page has had its turn: under the loader a couple of
// pictures long, and after it only as long as the browser has nothing to do before the next picture
// (Safari cannot say: a few ms of each).
const spell = (hurry) => new Promise((go) => {
  if (hurry) setTimeout(() => go(performance.now() + 30))
  else if (window.requestIdleCallback) requestIdleCallback((left) => go(performance.now() + Math.max(2, Math.min(8, left.timeRemaining()))), { timeout: 60 })
  else setTimeout(() => go(performance.now() + 4), 12)
})

const textureOf = (data, type, colorSpace = THREE.NoColorSpace) => {
  const texture = new THREE.DataTexture(data, WIDE, data.length / 4 / WIDE, THREE.RGBAFormat, type)
  texture.minFilter = texture.magFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = colorSpace
  return texture
}

// A cloud's points, and its shapes as they come to be made. `need(at)` gives a shape's textures, and
// makes it there and then if it is wanted before its turn.
function gather(gl, cloud, count, where) {
  const shapes = cloud.shapes || NONE
  const ready = shapes.map((shape) => !WAITS.some((name) => shape[name] !== undefined))
  const loads = []
  const textures = []
  // Handed to the graphics card one by one, and not in the middle of the first picture that shows it.
  const send = (texture) => {
    texture.needsUpdate = true
    gl.initTexture(texture)
  }
  const maker = makerOf(shapes, count, (at) => grainsOf(cloud, at, count, ready[at]), function* (at, { places, colors }) {
    if (!textures[at]) {
      textures[at] = [textureOf(places, THREE.FloatType), textureOf(colors, THREE.UnsignedByteType, THREE.SRGBColorSpace)]
      ready[at] = true // what it was made from can go
      loads[at] = null
      send(textures[at][1])
      yield
    }
    send(textures[at][0])
  })
  const need = (at) => {
    if (!maker.made[at] && ready[at]) maker.finish(at)
    return maker.made[at] && textures[at]
  }
  const start = (at) => {
    if (ready[at] || loads[at]) return
    loads[at] = load(shapes[at]).then((got) => (ready[at] ||= got))
    loads[at].catch(() => {}) // told of when its turn comes
  }

  // The first picture waits for the shape it shows and the one that goes into, and so does each
  // page's own first picture.
  let live = true
  let release = holdAsset()
  const letGo = () => {
    release?.()
    release = null
  }
  const now = () => {
    const { pose, first, last } = where()
    const at = Math.floor(THREE.MathUtils.clamp(pose.shape, 0, shapes.length - 1))
    return { at, first, last, there: maker.made[at] && maker.made[Math.min(at + 1, Math.max(at, last))] }
  }
  const leave = watchJourney(() => {
    if (!now().there) release ??= holdAsset()
  })
  const work = async () => {
    for (let until = await spell(true); live; ) {
      const { at, first, last, there } = now()
      if (there) letGo()
      const left = inTurn(shapes.length, at, first, last).filter((k) => !maker.made[k])
      if (!left.length) return
      for (let k = 0; k < shapes.length; k++) if (there || (k >= first && k <= last)) start(k)
      // One whose font or picture is still on its way is passed over till it has come.
      const next = left.find((k) => ready[k])
      if (next === undefined) await loads[left[0]]
      else maker.step(next)
      if (performance.now() > until) until = await spell(!there)
    }
  }
  work()
    .catch((error) => console.warn(`particles ${cloud.id || ""}: ${error.message}`))
    .finally(() => {
      leave()
      letGo()
    })

  const geometry = new THREE.BufferGeometry()
  // Where each grain is comes from the textures; three still wants a position to count and a
  // size to sort by.
  geometry.setAttribute("position", new THREE.BufferAttribute(new Uint8Array(count), 1))
  geometry.boundingSphere = new THREE.Sphere()
  const kind = LOOKS[cloud.look] ?? 0
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    defines: kind === 1 ? { GLOW: 1 } : {},
    uniforms: {
      uFrom: { value: null },
      uWas: { value: null },
      uTo: { value: null },
      uWill: { value: null },
      uCount: { value: count },
      uGone: { value: 0 },
      uBy: { value: 0 },
      uTurned: { value: new THREE.Vector2() },
      uBall: { value: new THREE.Vector2() },
      uRope: { value: new THREE.Vector2(1, 0) },
      uSweep: { value: new THREE.Vector3(...(cloud.sweep ?? [1, 0, 0])).normalize() },
      uStagger: { value: cloud.stagger ?? 0.45 },
      uFlight: { value: cloud.flight ?? 0.6 },
      uScatter: { value: 0 },
      uDrift: { value: cloud.drift ?? 0.012 },
      uClock: { value: 0 },
      uSize: { value: cloud.size ?? 0.04 },
      uScale: { value: 600 },
      uMaxPx: { value: cloud.maxPx ?? 14 },
      uShy: { value: cloud.shy ?? 0.06 },
      uLens: { value: new THREE.Vector2(10, 0) },
      uMake: { value: new THREE.Vector4() },
      uFine: { value: new THREE.Vector4() },
      uRoom: { value: new THREE.Vector4(...(cloud.room ?? [30, 16, 24]), cloud.loose ?? 0) },
      ...handUniforms(),
      uLook: { value: kind },
      uKey: { value: new THREE.Color("#ffffff") },
      uLight: { value: 1 },
      uAmbient: { value: 0.4 },
      uOpacity: { value: 1 },
    },
    transparent: kind !== 0,
    depthWrite: kind === 0,
    // A glow is added to what is behind it, but for the grains that hide it (their alpha).
    ...(kind === 1 && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
  })
  return {
    geometry,
    material,
    need,
    dispose() {
      live = false
      leave()
      letGo()
      geometry.dispose()
      material.dispose()
      textures.forEach((pair) => pair.forEach((texture) => texture.dispose()))
    },
  }
}

function Cloud({ cloud, look, lite }) {
  const points = useRef()
  const [made, setMade] = useState(null)
  // Whole rows of the textures.
  const count = Math.ceil(((cloud.count ?? 40000) * (lite ? 0.4 : 1)) / WIDE) * WIDE
  const shapes = cloud.shapes || NONE
  const clock = useRef(0)
  // How far each shape has spun.
  const turned = useRef([])
  // In reduced motion nothing moves for the hand: where they are touched they simply stand parted,
  // until they are touched somewhere else or the page is at another stop.
  const touch = useMemo(() => ({ click: null, t: 0, hand: { uHandEye: { value: new THREE.Vector3() }, uHandWay: { value: new THREE.Vector3() }, uHandLive: { value: 0 } } }), [])
  const hand = useMemo(handUniforms, [])
  const kin = useMemo(() => kinOf(shapes), [shapes])
  const where = useMemo(() => placesOf(cloud), [cloud])
  const gl = useThree((state) => state.gl)
  const size = useThree((state) => state.size)

  // Its points are in the scene from the start, unseen, so their shader is compiled while the first
  // shapes are made.
  useLayoutEffect(() => {
    const next = gather(gl, cloud, count, where)
    setMade(next)
    return next.dispose
  }, [gl, cloud, count, where])

  useFrame((state, delta) => {
    const body = points.current
    if (!made || !body) return
    const ride = getRide()
    const { pose: now } = where()
    const u = made.material.uniforms
    // The stir's own clock runs only while pictures are drawn, so after a rest it goes on from
    // where it stopped instead of jumping.
    const passed = ride.still ? 0 : Math.min(delta, 0.1)
    clock.current += passed
    u.uClock.value = clock.current

    const place = THREE.MathUtils.clamp(now.shape, 0, shapes.length - 1)
    const a = Math.floor(place)
    const b = Math.min(a + 1, shapes.length - 1)
    const from = now.show > 0.01 && made.need(a)
    // One whose picture is still on its way over the network cannot be made: until it can, the
    // cloud keeps the shape it has.
    const to = place > a && made.need(b)
    const gone = to ? place - a : 0
    body.visible = Boolean(from)
    if (!from) return
    u.uFrom.value = from[0]
    u.uWas.value = from[1]
    u.uTo.value = (to || from)[0]
    u.uWill.value = (to || from)[1]
    const was = shapes[a]
    const will = shapes[b]
    u.uGone.value = gone
    u.uBy.value = BY[will.by] ?? 0
    u.uMake.value.set(was.even ?? 0, will.even ?? 0, was.gas ?? 0.1, will.gas ?? 0.1)
    u.uFine.value.set(was.fine ?? 1, will.fine ?? 1, was.dim ?? 0, will.dim ?? 0)
    u.uBall.value.set(was.form === "globe" ? was.radius ?? 3 : 0, will.form === "globe" ? will.radius ?? 3 : 0)
    if (will.by === "wind") u.uRope.value.set((will.height ?? 8) / 2, (-(will.turns ?? 3) * Math.PI * 2) / (will.height ?? 8))
    const turns = turned.current
    // A whole turn is as good as none, but on the way to another shape, where it would be a jump.
    if (gone === 0 || kin[a] === kin[b]) turns[kin[a]] = (turns[kin[a]] || 0) % (Math.PI * 2)
    // What does not show yet starts from where its threads were dealt to.
    if (gone === 0 && kin[a] !== kin[b]) turns[kin[b]] = 0
    if (kin[a] === kin[b]) turns[kin[a]] = (turns[kin[a]] || 0) + passed * THREE.MathUtils.lerp(was.spin ?? 0, will.spin ?? 0, gone)
    else {
      turns[kin[a]] = (turns[kin[a]] || 0) + passed * (was.spin ?? 0)
      turns[kin[b]] = (turns[kin[b]] || 0) + passed * (will.spin ?? 0)
    }
    u.uTurned.value.set(turns[kin[a]], turns[kin[b]])

    u.uScatter.value = now.scatter
    // Where fewer grains are drawn, each of a glow gives the light of those left out as well: the
    // picture is as bright on every machine.
    const drawn = ride.light ? Math.ceil(count / 2) : count
    u.uOpacity.value = now.show * (cloud.look === "glow" ? (cloud.count ?? 40000) / drawn : 1)
    u.uFlight.value = ride.still ? 0 : cloud.flight ?? 0.6
    u.uDrift.value = ride.still ? 0 : cloud.drift ?? 0.012
    const camera = state.camera
    Object.assign(u, ride.still ? touch.hand : hand)
    const { uHandEye, uHandWay, uHandLive } = touch.hand
    if (ride.click !== touch.click) {
      touch.click = ride.click
      touch.t = ride.t
      uHandLive.value = ride.click ? 1 : 0
      uHandEye.value.copy(camera.position)
      if (ride.click) uHandWay.value.set(ride.click[0], ride.click[1], 0.5).unproject(camera).sub(camera.position).normalize()
    } else if (!ride.still || ride.t !== touch.t) uHandLive.value = 0
    u.uScale.value = (size.height * state.viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    u.uMaxPx.value = (cloud.maxPx ?? 14) * state.viewport.dpr
    const hour = look.current
    u.uKey.value.copy(hour.key || u.uKey.value)
    u.uLight.value = THREE.MathUtils.clamp(hour.light * 0.55, 0.2, 1.4)
    u.uAmbient.value = THREE.MathUtils.clamp(hour.ambient * 0.4, 0.12, 0.8)
    const base = cloud.at || REST.at
    body.position.set(base[0] + now.at[0], base[1] + now.at[1], base[2] + now.at[2])
    if (Array.isArray(now.turn)) body.rotation.set(now.turn[0], (cloud.turn || 0) + now.turn[1], now.turn[2])
    else body.rotation.set(0, (cloud.turn || 0) + now.turn, 0)
    body.scale.setScalar((cloud.scale ?? 1) * now.scale)
    u.uLens.value.set(Math.max(0.5, camera.position.distanceTo(body.position) + now.focus), now.blur)
    made.geometry.setDrawRange(0, drawn)
  })

  return made && <points ref={points} visible={false} geometry={made.geometry} material={made.material} frustumCulled={false} renderOrder={3} />
}

export default function Particles({ world, look, lite }) {
  const clouds = world.PARTICLES || NONE
  return clouds.map((cloud, index) => <Cloud key={cloud.id || index} cloud={cloud} look={look} lite={lite} />)
}
