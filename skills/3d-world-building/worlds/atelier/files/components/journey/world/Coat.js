"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { getReady, getRide, stirScene } from "../store"
import { NOISE, added } from "./added"
import { createBuilder } from "./build"
import { CUT } from "./cut.data"
import { SECONDS, createMaterial } from "./style"
import { whole } from "./surfaces"
import Bench from "./Bench"
import Form from "./Form"
import { EVERYTHING_ON, PIECES, PINS, buttonAt, chalked, looseness, needleAt, pinAt, poseOf, sew } from "./tailoring"
import { FORM } from "./world"

// The coat on the page: tailoring.js says how it is cut and where every piece is at each moment of
// the ride; here it is drawn as cloth. One geometry holds all of its pieces, and the graphics card
// puts each where it belongs, so the whole coat is one draw call however many pieces are in the air.
//
// What a plain material would not give is worked out at each point of the cloth:
//   the seams      where two pieces meet the cloth dips to the thread that draws them together;
//   the stitches   saffron, drawn once the needle has gone by, lying in the cloth they pull down;
//   the chalk      the line it was cut to, on the flat pieces, brushed off as the coat closes;
//   the needles    each is a point of light, and lights the cloth it runs over;
//   the inside     silk with a small figure, faced with the wool down the front and round a pocket;
//   the shade      how much of the room each point can see once the coat is closed round it.

const WOOL = { color: "#0f3226", rough: 0.96, sheen: 0.55 }
const SILK = { color: "#a67614", rough: 0.43, metal: 0.8 }
const THREAD = "#eaa91c"
const CORD = "#efe3c8" // the linen cord between the wool and the silk, inside
// The inside pocket, on a front as it was cut: its middle, half its length, and how it leans.
const POCKET = { at: [0.05, 0.072], half: 0.054, lean: -0.07 }
const LIT = 8 // needles that light the cloth at once
const pieces = PIECES.length
// The arrow chalked on each large piece: how far to the right it stands, and from where to where.
const GRAIN = { back: [-0.055, -0.48, 0.02], backside: [0, -0.42, -0.02], frontside: [0, -0.42, -0.1], front: [0.045, -0.47, -0.13], top: [-0.025, -0.2, 0.08], under: [0.052, -0.19, 0] }
const fronts = ["frontR", "frontL"].map((name) => PIECES.indexOf(name))
const loops = PIECES.map((piece) => piece.startsWith("loop"))
const number = (value) => Number(value).toFixed(5)

const PLACE = /* glsl */ `
  attribute vec3 aFlat;
  attribute vec4 aFlatN;
  attribute vec3 aOne;
  attribute vec3 aTwo;
  attribute vec4 aMidN;
  attribute vec3 aHalf; // thrown open, half way and all the way: how far from where it is worn
  attribute vec4 aHalfN;
  attribute vec3 aOpen;
  attribute vec4 aOpenN;
  attribute vec4 aEdge;
  attribute vec4 aSeam;
  attribute vec4 aTag;
  uniform vec4 uTurn[${pieces}]; // each piece's turn,
  uniform vec4 uTo[${pieces}]; // where its middle is and how far it is bent,
  uniform vec4 uState[${pieces}]; // how loose it is still, how far lifted, how far its lapel has turned, and a number of its own (below 0 when it lies face down)
  uniform vec4 uRollAt[2]; // the roll line of each lapel, and how far it turns about it
  uniform vec3 uRollWay[2];
  uniform vec3 uForm;
  uniform float uAir;
  uniform float uOpen; // how far the coat is thrown open,
  uniform float uThrown[${pieces}]; // and how far each piece has gone with it
  uniform vec4 uGrain[${pieces}]; // the way of its cloth (x, from y to z), and how large a piece it is
  vec3 coatAt;
  vec3 coatFacing;
  float coatBent;
  vec3 coatTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec3 coatAbout(vec3 v, vec3 way, float angle) { return v * cos(angle) + cross(way, v) * sin(angle) + way * dot(way, v) * (1.0 - cos(angle)); }
  // The skirt stirs in the air from the window: most at the hem, and not at all above the hip.
  vec3 coatSway(vec3 at) {
    vec3 from = at - uForm;
    float low = clamp((0.92 - from.y) / 0.6, 0.0, 1.0);
    float round = atan(from.x, from.z);
    float push = 0.6 * sin(uAir * 0.8 + round * 2.0) + 0.4 * sin(uAir * 0.47 - round * 3.0 + 1.3);
    return vec3(from.x, 0.0, from.z) / max(length(from.xz), 0.05) * push * low * low * 0.009;
  }
  void coatPlace() {
    int piece = int(aTag.x + 0.5);
    vec4 state = uState[piece];
    float bend = uTo[piece].w;
    // It bends from its middle out.
    float s = max(0.0, min(bend * 1.35 - 0.35 * aTag.y, max(bend, 1.0)));
    coatBent = min(s, 1.0);
    vec3 worn = position, wornN = normal;
    float gone = uThrown[piece];
    if (gone > 0.0) {
      worn += 4.0 * gone * (1.0 - gone) * aHalf + gone * (2.0 * gone - 1.0) * aOpen;
      wornN = gone < 0.5 ? mix(wornN, aHalfN.xyz, 2.0 * gone) : mix(aHalfN.xyz, aOpenN.xyz, 2.0 * gone - 1.0);
    }
    if (aTag.z > 7.5) {
      int one = piece == ${fronts[0]} ? 0 : 1;
      float angle = uRollAt[one].w * (1.0 - state.z);
      worn = uRollAt[one].xyz + coatAbout(worn - uRollAt[one].xyz, uRollWay[one], angle);
      wornN = coatAbout(wornN, uRollWay[one], angle);
    }
    float a = s - 0.33333333, b = s - 0.66666667, c = s - 1.0;
    vec4 w = vec4(-4.5 * a * b * c, 13.5 * s * b * c, -13.5 * s * a * c, 4.5 * s * a * b);
    // Laid on a table, cloth is never quite flat.
    vec3 lying = aFlat;
    float over = sign(state.w), phase = abs(state.w);
    vec2 wave = vec2(over * aFlat.x * 8.0 + phase * 7.0, aFlat.y * 6.0 + phase * 3.0);
    lying.z += over * (0.0022 * (1.0 + sin(wave.x) * sin(wave.y)) + 0.0028 * aTag.y * aTag.y * aTag.y);
    vec2 leans = 0.006 * vec2(over * 8.0 * cos(wave.x) * sin(wave.y), 6.0 * sin(wave.x) * cos(wave.y)) * w.x;
    vec3 local = w.x * lying + w.y * aOne + w.z * aTwo + w.w * worn;
    vec3 facing = normalize(w.x * (aFlatN.xyz - vec3(leans, 0.0) * abs(aFlatN.z)) + (w.y + w.z) * aMidN.xyz + w.w * wornN);
    // In the air it moves as cloth does: a long slow wave and a short one, deepest at its edges, and
    // the way they turn its face.
    float free = state.x * state.y * uGrain[piece].w * (0.3 + 0.7 * aTag.y);
    float p1 = aFlat.x * 4.0 + aFlat.y * 5.2 + phase * 20.0 + uAir * 0.55, p2 = aFlat.x * 12.0 - aFlat.y * 7.5 + phase * 31.0 - uAir * 0.42;
    local.z += free * (0.026 * sin(p1) + 0.014 * sin(p2));
    vec2 tips = free * (0.026 * cos(p1) * vec2(4.0, 5.2) + 0.014 * cos(p2) * vec2(12.0, -7.5));
    vec3 alongX = vec3(1.0, 0.0, 0.0) - facing * facing.x, alongY = vec3(0.0, 1.0, 0.0) - facing * facing.y;
    facing = normalize(facing - (alongX * tips.x + alongY * tips.y) * facing.z);
    coatAt = coatTurn(uTurn[piece], local) + uTo[piece].xyz;
    coatFacing = coatTurn(uTurn[piece], facing);
    coatAt += coatSway(coatAt) * (1.0 - state.x);
  }
`
const PASS = /* glsl */ `
  varying vec4 vEdge;
  varying vec4 vSeam;
  varying vec4 vCoat; // which face of the cloth, how much of the room it sees, how flat it lies, how loose it is
  varying vec3 vCut;
`
const HEAD = /* glsl */ `
  ${PASS}
  uniform float uSew;
  uniform vec3 uThread;
  uniform vec3 uChalk;
  uniform vec4 uNeedle[${LIT}];
  uniform vec4 uGrain[${pieces}];
  uniform vec4 uMark[${pieces}]; // the waist across a piece (how high, how it slopes), whether it has buttons (1) or a pocket (2), and its hand
  uniform vec2 uCross[6];
  uniform vec4 uPocket;
  uniform float uBelt; // how near the belt is to being on
  uniform vec4 uStuffColour[3];
  uniform vec3 uCord;
  float coatThread;
  float coatPress;
  float coatHot;
${NOISE}
  // Heavy wool, brushed: a diagonal twill of thick yarn, under a nap of fibres that lie every way and are
  // not all of one green. What is finer than a dot of the screen goes to its average, so nothing glitters.
  // Gives how the colour is multiplied; slope is which way the cloth tips here.
  vec3 coatWool(vec2 p, float px, out vec2 slope) {
    float cloud = coatNoise(p * 19.0) + coatNoise(p * 61.0 + 5.0);
    float fine = 1.0 - smoothstep(0.0007, 0.0024, px), finer = 1.0 - smoothstep(0.00022, 0.0008, px), finest = 1.0 - smoothstep(0.00008, 0.0003, px);
    // The nap, in tufts a few millimetres across, brushed down the cloth.
    vec3 tuft = coatRise(p * vec2(430.0, 250.0)), small = coatRise(mat2(0.8, 0.6, -0.6, 0.8) * p * 900.0);
    slope = (tuft.yz * vec2(1.0, 0.58) * 0.085 * fine + small.yz * 0.1 * finer);
    float brushed = coatNoise(p * vec2(190.0, 44.0)) + coatNoise(p * vec2(95.0, 130.0) + 3.0);
    float tone = 1.0 + 0.1 * (cloud - 1.0) + 0.13 * (brushed - 1.0) * (1.0 - smoothstep(0.002, 0.006, px)) + 0.14 * (tuft.x - 0.5) * fine + 0.12 * (small.x - 0.5) * finer;
    // The twill beneath it, which the nap hides more in one place than in another.
    const float RIB = 0.0019;
    float shown = finer * mix(1.0, 0.4, smoothstep(0.3, 0.75, 0.6 * coatNoise(p * vec2(210.0, 130.0)) + 0.4 * coatNoise(p * vec2(520.0, 330.0))));
    vec2 across = vec2(0.809, 0.588), along = vec2(-0.588, 0.809);
    float rib = dot(p, across) / RIB + 0.22 * (small.x - 0.5);
    float yarn = dot(p, along) / 0.0026 + 0.5 * floor(rib);
    float r = 6.2831853 * rib, y = 6.2831853 * yarn;
    float high = 0.5 + 0.5 * cos(r);
    slope += (-0.3 * sin(r) * across - 0.15 * sin(y) * along * high) * shown;
    tone *= 1.0 + (0.32 * (high - 0.55) + 0.08 * cos(y)) * shown;
    // Lint, and fibres.
    float close = 1.0 - smoothstep(0.00016, 0.00042, px);
    if (close > 0.0) {
      vec3 lint = coatRise(p * vec2(2100.0, 1700.0) + 11.0), more = coatRise(mat2(0.6, 0.8, -0.8, 0.6) * p * vec2(1300.0, 3300.0));
      slope += (lint.yz * 0.1 + mat2(0.6, -0.8, 0.8, 0.6) * more.yz * vec2(0.05, 0.1)) * close;
      tone *= 1.0 + 0.32 * (lint.x + more.x - 1.0) * close;
    }
    float hair = coatNoise(mat2(0.94, 0.34, -0.34, 0.94) * p * vec2(900.0, 5200.0)) + coatNoise(mat2(0.5, -0.87, 0.87, 0.5) * p * vec2(1100.0, 6100.0));
    vec3 lot = mix(vec3(1.0), mix(vec3(0.72, 0.8, 0.86), vec3(1.55, 1.36, 1.16), smoothstep(0.55, 1.5, hair)), finest * 0.7);
    return tone * lot;
  }
  // Silk: smooth, with the faintest rib, and small puckers where it is caught.
  vec3 coatSilk(vec2 p, float px, out vec2 slope) {
    float finer = 1.0 - smoothstep(0.0001, 0.0004, px);
    vec3 crease = coatRise(p * vec2(34.0, 9.0)), more = coatRise(mat2(0.7, 0.71, -0.71, 0.7) * p * vec2(80.0, 30.0));
    slope = crease.yz * vec2(1.0, 0.3) * 0.2 + more.yz * 0.05;
    float rib = 6.2831853 * dot(p, vec2(0.6, 0.8)) / 0.0007;
    slope += -0.1 * sin(rib) * vec2(0.6, 0.8) * finer;
    return vec3(0.92 + 0.16 * crease.x) * (1.0 + 0.1 * cos(rib) * finer);
  }
  // The inside of a front: how far in from the edge of its wool a place is (below 0 on the silk). It is
  // faced down its edge, and the facing runs out in a tongue round the pocket.
  const vec2 POCKET_ALONG = vec2(${number(Math.cos(POCKET.lean))}, ${number(Math.sin(POCKET.lean))});
  vec2 coatPocket(vec2 at) {
    at -= vec2(${POCKET.at.map(number)});
    return vec2(dot(at, POCKET_ALONG), dot(at, vec2(-POCKET_ALONG.y, POCKET_ALONG.x)));
  }
  float coatFaced(vec2 at) {
    float line = at.x - 0.095 + 0.0686 * max(0.0, 0.1 - at.y) + 0.42 * max(0.0, at.y - 0.17);
    vec2 past = abs(coatPocket(at)) - vec2(${number(POCKET.half + 0.003)}, 0.007);
    float tongue = 0.013 - length(max(past, 0.0)) - min(max(past.x, past.y), 0.0);
    float near = max(0.03 - abs(line - tongue), 0.0) / 0.03;
    return max(line, tongue) + near * near * 0.0075;
  }
  // What is seen inside the coat, over the silk. at: where on the piece; hem: how far up from its foot.
  // Gives which way the cloth tips; the colour, and how rough it is, go straight to the material.
  vec2 coatInside(vec2 at, float hem, vec4 mark, float px, inout vec3 colour, inout float rough, inout float metal) {
    float soft = max(px, 0.00015);
    vec2 tip = vec2(0.0);
    // The figure: small leaves, four together, woven the other way from the ground round them.
    vec2 cell = at / 0.0165;
    cell.x += 0.5 * mod(floor(cell.y), 2.0);
    vec2 leaf = (fract(cell) - 0.5) * 0.0165;
    float turn = atan(leaf.y, leaf.x);
    float figure = (1.0 - smoothstep(-soft * 0.6, soft * 0.6, length(leaf) - 0.0038 * (0.42 + 0.58 * abs(cos(2.0 * turn))))) * (1.0 - smoothstep(0.0015, 0.004, px));
    tip += (figure - 0.12) * vec2(0.05, 0.13);
    colour *= 1.0 + 0.16 * (figure - 0.12);
    // The wool: how far into it, and which way that is.
    float into = 0.04 - hem;
    vec2 way = vec2(0.0, -1.0);
    bool faced = false;
    if (mark.z == 1.0) {
      float there = coatFaced(at);
      if (there > into) {
        way = normalize(vec2(coatFaced(at + vec2(0.0005, 0.0)) - there, coatFaced(at + vec2(0.0, 0.0005)) - there));
        into = there;
        faced = true;
      }
    }
    float wool = smoothstep(-soft * 0.5, soft * 0.5, into);
    if (wool > 0.0) {
      vec2 weave;
      vec3 lot = coatWool(at, px, weave);
      // The silk is felled to it, and lies a little over its edge.
      colour = mix(colour, uStuffColour[0].rgb * lot * (1.0 - 0.5 * exp(-max(into, 0.0) / 0.0016)), wool);
      rough = mix(rough, 0.96, wool);
      metal *= 1.0 - wool;
      tip = mix(tip, weave, wool);
    }
    float full = 1.0 - smoothstep(-0.004, 0.0, into);
    colour *= mix(1.0, 0.8 + 0.2 * full, 1.0 - wool);
    if (faced) {
      float cord = into / 0.0011;
      float on = 1.0 - smoothstep(1.0 - soft / 0.0022, 1.0 + soft / 0.0022, abs(cord));
      colour = mix(colour, uCord * (0.72 + 0.28 * sqrt(max(0.0, 1.0 - cord * cord))) * (0.93 + 0.07 * cos(6.2831853 * (dot(at, vec2(-way.y, way.x)) + into) / 0.0011) * (1.0 - smoothstep(0.0002, 0.0006, px))), on);
      tip = mix(tip, way * clamp(cord, -1.0, 1.0) * 0.8, on);
      rough = mix(rough, 0.7, on);
      metal *= 1.0 - on;
      // Small stitches by hand along it.
      float run = (fract((abs(way.x) > abs(way.y) ? at.y : at.x) / 0.0072) - 0.5) * 0.0072;
      float far = length(vec2(max(abs(run) - 0.0011, 0.0), into - 0.0046));
      float wide = max(0.00042, px * 0.55);
      float pick = (1.0 - smoothstep(wide - px * 0.5, wide + px * 0.5, far)) * 0.00042 / wide;
      colour *= 1.0 - 0.45 * exp(-far * far / 0.0000014) * (1.0 - pick) * (1.0 - smoothstep(0.0006, 0.002, px));
      colour = mix(colour, uThread, pick);
      rough = mix(rough, 0.55, pick);
    }
    if (mark.z == 1.0) {
      // The pocket: two lips of silk that meet at its mouth, and a bar of thread at each end.
      vec2 p = coatPocket(at);
      float box = max(abs(p.x) - ${number(POCKET.half)}, abs(p.y) - 0.0052);
      float lips = 1.0 - smoothstep(-soft * 0.5, soft * 0.5, box);
      vec2 rise = vec2(-POCKET_ALONG.y, POCKET_ALONG.x);
      float lip = clamp(abs(p.y) / 0.0026 - 1.0, -1.0, 1.0);
      float shut = exp(-p.y * p.y / (0.0000004 + px * px * 0.3)) * min(1.0, 0.0011 / px);
      colour *= 1.0 - 0.55 * exp(-max(box, 0.0) / 0.0016) * (1.0 - lips);
      colour = mix(colour, uStuffColour[1].rgb * (1.0 - 0.35 * lip * lip) * (1.0 - 0.93 * shut), lips);
      tip = mix(tip, rise * sign(p.y) * lip * 0.75, lips);
      rough = mix(rough, 0.4, lips);
      metal = mix(metal, 0.4, lips);
      vec2 bar = vec2(abs(abs(p.x) - ${number(POCKET.half)}), abs(p.y));
      float tack = 1.0 - smoothstep(-soft * 0.5, soft * 0.5, max(bar.x - 0.0011, bar.y - 0.0064));
      colour = mix(colour, uThread * (0.8 + 0.2 * cos(6.2831853 * p.y / 0.0008) * (1.0 - smoothstep(0.0002, 0.0005, px))), tack);
      rough = mix(rough, 0.55, tack);
      metal *= 1.0 - tack;
    }
    return tip;
  }
  // The holes for the buttons by the edge: cut, bound in thread and rounded at the end that bears the pull.
  void coatHoles(vec2 at, float px, inout vec3 colour, inout float rough, inout vec2 tip) {
    for (int one = 1; one < 6; one += 2) {
      vec2 off = at - uCross[one];
      if (abs(off.y) > 0.006 || off.x < -0.028 || off.x > 0.009) continue;
      vec2 from = off - vec2(clamp(off.x, -0.021, 0.0028), 0.0);
      float far = length(from), cut = far - 0.0003 - 0.0011 * smoothstep(-0.001, 0.0028, off.x);
      float soft = max(px, 0.00015);
      float bound = 1.0 - smoothstep(-soft * 0.5, soft * 0.5, cut - 0.0017);
      float ribs = cos(6.2831853 * (off.x + 0.0018 * atan(from.y, from.x) * step(0.0001, abs(off.x - clamp(off.x, -0.021, 0.0028)))) / 0.00072) * (1.0 - smoothstep(0.00018, 0.0005, px));
      float round = clamp(cut / 0.00085 - 1.0, -1.0, 1.0);
      colour *= 1.0 - 0.4 * exp(-max(cut - 0.0017, 0.0) / 0.0012) * (1.0 - bound);
      colour = mix(colour, uThread * (0.78 + 0.16 * ribs) * (1.0 - 0.3 * round * round), bound);
      colour = mix(colour, vec3(0.004), 1.0 - smoothstep(-soft * 0.5, soft * 0.5, cut));
      tip = mix(tip, from / max(far, 0.0001) * round * 0.6, bound);
      rough = mix(rough, 0.55, bound);
    }
  }
  // A line of stitches: how much of what is seen is thread (x), how far across the thread (y), how
  // near the cloth is to one (z).
  vec4 coatStitch(float off, float run, float when, float px) {
    if (uSew < when || abs(off) > 0.006 + px) return vec4(0.0);
    const float PITCH = 0.0062, HALF = 0.0021, WIDE = 0.00056;
    float along = (fract(run / PITCH) - 0.5) * PITCH;
    off += along * 0.16;
    float wide = max(WIDE, px * 0.62);
    float past = max(abs(along) - HALF + WIDE, 0.0);
    float gap = smoothstep(0.35, 1.0, px / PITCH);
    float far = length(vec2(past * (1.0 - gap), off));
    float thread = (1.0 - smoothstep(wide - px * 0.5, wide + px * 0.5, far)) * WIDE / wide * mix(1.0, 0.72, gap);
    // (w: how lately the needle was here. The thread behind it is still bright.)
    return vec4(thread, clamp(off / WIDE, -1.0, 1.0), exp(-far * far / 0.0000022) * (1.0 - smoothstep(0.0006, 0.002, px)), exp((when - uSew) / 0.03) * step(0.5, when));
  }
`
const NORMAL = /* glsl */ `
  coatThread = 0.0;
  coatPress = 0.0;
  coatHot = 0.0;
  {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    float dot1 = max(length(px), length(py)); // metres to a dot of the screen
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    float area = dot(px, qx);
    area = abs(area) < 1e-12 ? 1e-12 : area;
    float across = min(vEdge.x, vEdge.y), up = min(vEdge.z, vEdge.w);
    vec3 toAcross = (qx * dFdx(across) + qy * dFdy(across)) / area, toUp = (qx * dFdx(up) + qy * dFdy(up)) / area;
    toAcross /= max(length(toAcross), 0.5);
    toUp /= max(length(toUp), 0.5);
    float face = faceDirection;
    float closed = 1.0 - vCoat.w;
    // What it is woven of, over the flat piece as it was cut.
    vec2 weave;
    vec2 cut = vCut.xy + vCut.z * 0.37;
    vec3 u = (qx * dFdx(vCut.x) + qy * dFdy(vCut.x)) / area, v = (qx * dFdx(vCut.y) + qy * dFdy(vCut.y)) / area;
    u /= max(length(u), 0.7);
    v /= max(length(v), 0.7);
    bool silk = vCoat.x > 0.5 && vCoat.x < 1.5;
    vec3 lot = silk ? coatSilk(cut, dot1, weave) : coatWool(cut, dot1, weave);
    // (Round a turned edge the ribs are seen from their ends.)
    if (vCoat.x > 1.5) { weave *= 0.25; lot = mix(vec3(1.0), lot, 0.3); }
    diffuseColor.rgb *= lot;
    vec4 mark = uMark[int(vCut.z + 0.5)];
    vec2 there = vec2(vCut.x * mark.w, vCut.y);
    vec2 tip = weave * vec2(mark.w, 1.0);
    if (silk && mark.z > 0.5) tip += coatInside(there, vEdge.z, mark, dot1, diffuseColor.rgb, roughnessFactor, metalnessFactor);
    if (mark.z == 1.0 && mark.w > 0.0 && vCoat.x < 1.5 && uSew > 2.4) coatHoles(there, dot1, diffuseColor.rgb, roughnessFactor, tip);
    weave = tip * vec2(mark.w, 1.0);
    // Cloth that has been handled keeps a little of it.
    vec3 fold = coatRise(cut * vec2(13.0, 6.0)), less = coatRise(cut.yx * vec2(17.0, 31.0) + 7.0);
    weave += fold.yz * vec2(1.0, 0.5) * 0.045 + less.zy * vec2(1.0, 0.6) * 0.03;
    normal = normalize(normal - (u * weave.x + v * weave.y) * face);
    if (vCoat.x < 0.5) {
      // A seam draws up a little along its length: small puckers, dying out a finger's breadth from it.
      vec3 alongUp = (qx * dFdx(vSeam.x) + qy * dFdy(vSeam.x)) / area, alongAcross = (qx * dFdx(vSeam.y) + qy * dFdy(vSeam.y)) / area;
      float pucker = closed * (1.0 - smoothstep(0.003, 0.007, dot1)) * 0.13;
      vec2 beside = vec2(across, up) / 0.013;
      beside = exp(-beside * beside) * pucker;
      normal = normalize(normal - (alongUp / max(length(alongUp), 0.5) * coatRise(vec2(vSeam.x * 62.0, across * 30.0 + vCut.z * 9.0)).y * beside.x
        + alongAcross / max(length(alongAcross), 0.5) * coatRise(vec2(vSeam.y * 62.0, up * 30.0 + vCut.z * 9.0)).y * beside.y) * face);
      // Seams draw the cloth down.
      float deep = 0.5 * closed;
      vec2 near = vec2(across, up) / 0.0026;
      vec2 dip = near * exp(-near * near) * deep * min(1.0, 0.0026 / dot1);
      normal = normalize(normal - (toAcross * dip.x + toUp * dip.y) * face);
      coatPress = max(exp(-near.x * near.x), exp(-near.y * near.y)) * closed;
      vec2 edge = step(vSeam.zw, vec2(-5.0)); // 1 for a line along a free edge, which lies further in
      vec2 when = mix(vSeam.zw, -vSeam.zw - 10.0, edge);
      vec4 one = coatStitch(across - mix(${number(0.0052)}, ${number(0.0075)}, edge.x), vSeam.x, when.x, dot1);
      vec4 two = coatStitch(up - mix(${number(0.0052)}, ${number(0.0075)}, edge.y), vSeam.y, when.y, dot1);
      // (Two lines along free edges meet at a corner, and go no further.)
      one *= step(edge.x * ${number(0.0069)}, up);
      two *= step(edge.y * ${number(0.0069)}, across);
      vec4 seen = one.x > two.x ? one : two;
      vec3 side = one.x > two.x ? toAcross : toUp;
      coatThread = seen.x;
      coatHot = seen.x * seen.w;
      coatPress = max(coatPress, max(one.z, two.z) * 0.8);
      vec3 round = normalize(normal * sqrt(max(0.05, 1.0 - seen.y * seen.y)) + side * seen.y);
      normal = normalize(mix(normal, round, coatThread));
      // The chalk it was cut to, and the way of the cloth.
      if (vCoat.w > 0.01) {
        float grit = coatNoise(vCut.xy * 900.0) * 0.6 + coatNoise(vCut.xy * 260.0) * 0.6;
        float line = 1.0 - smoothstep(0.0007, 0.0007 + max(dot1, 0.0007), abs(min(across, up) - 0.0125));
        vec4 grain = uGrain[int(vCut.z + 0.5)];
        vec2 at = vec2(vCut.x - grain.x, vCut.y);
        float arrow = 1.0 - smoothstep(0.0007, 0.0007 + max(dot1, 0.0007), abs(at.x));
        float head = min(abs(at.y - grain.y), abs(at.y - grain.z));
        float inside = step(grain.y, at.y) * step(at.y, grain.z);
        arrow = max(arrow, (1.0 - smoothstep(0.0009, 0.0009 + max(dot1, 0.0007), abs(abs(at.x) - head * 0.5))) * step(head, 0.032)) * inside;
        // Where the waist is, and the buttons and the pocket will be.
        float soft = max(dot1, 0.0007);
        float waist = (1.0 - smoothstep(0.0006, 0.0006 + soft, abs(vCut.y - mark.x - mark.y * vCut.x))) * step(0.42, fract(vCut.x / 0.026)) * step(0.016, min(across, up));
        arrow = max(arrow, waist);
        if (mark.z == 1.0) {
          for (int one = 0; one < 6; one++) {
            vec2 off = abs(there - uCross[one]);
            arrow = max(arrow, (1.0 - smoothstep(0.0007, 0.0007 + soft, min(off.x, off.y))) * step(max(off.x, off.y), 0.0105));
          }
        } else if (mark.z == 2.0) {
          vec2 way = uPocket.zw - uPocket.xy;
          float long_ = length(way);
          way /= long_;
          vec2 off = there - uPocket.xy;
          float run = dot(off, way), beside = abs(dot(off, vec2(-way.y, way.x)));
          float end = min(abs(run), abs(run - long_));
          arrow = max(arrow, (1.0 - smoothstep(0.0007, 0.0007 + soft, beside)) * step(0.0, run) * step(run, long_));
          arrow = max(arrow, (1.0 - smoothstep(0.0007, 0.0007 + soft, end)) * step(beside, 0.0085));
        }
        float chalk = max(line, arrow) * smoothstep(0.42, 0.78, grit) * smoothstep(0.0, 0.35, vCoat.w) * 0.8;
        chalk *= min(1.0, 0.0022 / max(dot1, 0.0011));
        diffuseColor.rgb = mix(diffuseColor.rgb, uChalk, chalk);
      }
    }
    diffuseColor.rgb *= 1.0 - 0.4 * coatPress * (1.0 - coatThread);
    if (coatThread > 0.0) {
      diffuseColor.rgb = mix(diffuseColor.rgb, uThread, coatThread);
      roughnessFactor = mix(roughnessFactor, 0.55, coatThread);
    }
  }
`
const LIGHT = /* glsl */ `
  {
    float seesRoom = mix(1.0, max(vCoat.y, 0.14), 1.0 - vCoat.w);
    // Under the belt, and just beside it, less of the room is seen.
    float band = (journeyAt.y - 1.03) / 0.037;
    seesRoom *= 1.0 - 0.55 * uBelt * step(0.9, uGrain[int(vCut.z + 0.5)].w) * exp(-band * band * band * band);
    // Most of the light in the room is the window's, and comes from its side.
    seesRoom *= mix(${number(0.5)}, ${number(1.2)}, smoothstep(-0.7, 0.9, dot(journeyFacing, vec3(0.88, 0.34, 0.33))));
    reflectedLight.indirectDiffuse *= seesRoom;
    reflectedLight.indirectSpecular *= seesRoom;
    vec3 needles = vec3(0.0);
    for (int one = 0; one < ${LIT}; one++) {
      vec3 to = uNeedle[one].xyz - journeyAt;
      float far = dot(to, to) + 0.00012;
      needles += uNeedle[one].w * (0.25 + max(dot(journeyFacing, to), 0.0) / sqrt(far)) / far * step(far, 0.09) * (1.0 - far / 0.09);
    }
    // Inside, the light that only grazes the silk is let go: the shadows are too coarse for it.
    if (vCoat.x > 0.5 && vCoat.x < 1.5) {
      float glance = smoothstep(0.1, 0.46, dot(normal, directionalLights[0].direction)) * smoothstep(0.1, 0.45, vCoat.y);
      reflectedLight.directDiffuse *= glance * vec3(0.94, 1.0, 1.0);
      reflectedLight.directSpecular *= glance * vec3(0.8, 0.94, 0.46); // (saffron all the way to its brightest)
    } else {
      // Brushed wool has next to no gloss: looked at toward the window it stays green.
      reflectedLight.directSpecular *= mix(0.3, 1.0, coatThread);
      reflectedLight.indirectSpecular *= mix(0.7, 1.0, coatThread);
    }
    // (The tips of the nap catch it, so it stays gold on green cloth.)
    reflectedLight.directDiffuse += needles * vec3(1.0, 0.66, 0.24) * (diffuseColor.rgb * 0.5 + 0.05) * RECIPROCAL_PI;
    totalEmissiveRadiance += coatHot * vec3(3.2, 1.7, 0.42);
  }
`

const clothMaterial = (uniforms) => added(createMaterial("matte"), uniforms, "atelier-cloth", (shader) => {
  // What it is made of is read from the three stuffs, by which face of the cloth a point is on.
  const face = "int(mod(aTag.z, 8.0) + 0.5)"
  shader.vertexShader = shader.vertexShader
    .replace("attribute vec4 aSurf;", `uniform vec4 uStuffColour[3];\n  uniform vec4 uStuffSurf[3];\n  uniform vec4 uStuffTone[3];\n  uniform vec4 uStuffWith[3];\n  #define aSurf uStuffSurf[${face}]`)
    .replace("attribute vec4 aTone;", `#define aTone uStuffTone[${face}]`)
    .replace("attribute vec4 aWith;", `#define aWith uStuffWith[${face}]`)
    .replace("attribute vec2 aUv;", "#define aUv aFlat.xy")
    .replace("attribute float aGlow;", "#define aGlow 0.0")
    .replace("#include <color_vertex>", `vColor.rgb = uStuffColour[${face}].rgb;`)
    .replace("#include <common>", `#include <common>\n${PLACE}\n${PASS}`)
    .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n  coatPlace();\n  objectNormal = coatFacing;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>
  transformed = coatAt;
  vEdge = aEdge;
  vSeam = aSeam;
  vCoat = vec4(mod(aTag.z, 8.0), mix(aTag.w, aOpenN.w, uOpen), 1.0 - coatBent, uState[int(aTag.x + 0.5)].x);
  vCut = vec3(aFlat.xy, aTag.x);`)
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${HEAD}`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${NORMAL}`)
    .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${LIGHT}`)
})
const shadowMaterial = (uniforms) => added(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), uniforms, "atelier-shadow", (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n#ifndef USE_DISPLACEMENTMAP\n#endif\n${PLACE}`)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n  coatPlace();\n  transformed = coatAt;")
})

// What a stuff is, in the numbers a part from the builder carries.
const stuffOf = (options) => {
  const b = createBuilder()
  b.box(1, 1, 1, { ...options, edge: 0 })
  return b.geometry().attributes
}

// Wool outside and along the edges, silk within: said once, and not at every point.
const STUFFS = [WOOL, SILK, WOOL]
const stuffUniforms = () => {
  const made = STUFFS.map(stuffOf)
  const read = (name, share = 1) => ({ value: made.map((of) => new THREE.Vector4(...[...of[name].array.subarray(0, of[name].itemSize), 0].slice(0, 4)).multiplyScalar(share)) })
  return { uStuffColour: read("color"), uStuffSurf: read("aSurf"), uStuffTone: read("aTone"), uStuffWith: read("aWith", 1 / 255) }
}

function clothGeometry(coat) {
  const geometry = new THREE.BufferGeometry()
  for (const [name, size] of [["position", 3], ["aFlat", 3], ["aOne", 3], ["aTwo", 3], ["aHalf", 3], ["aOpen", 3], ["aEdge", 4], ["aSeam", 4], ["aTag", 4]]) geometry.setAttribute(name, new THREE.BufferAttribute(coat[name], size))
  for (const name of ["normal", "aFlatN", "aMidN", "aHalfN", "aOpenN"]) geometry.setAttribute(name, new THREE.BufferAttribute(coat[name], 4, true))
  geometry.setIndex(coat.index)
  // Its shadow is worked out from fewer points, and from its outside alone.
  const shadow = new THREE.BufferGeometry()
  for (const [name, attribute] of Object.entries(geometry.attributes)) shadow.setAttribute(name, attribute)
  shadow.setIndex(coat.shadow)
  return { geometry, shadow }
}

// A button of dark horn: a rim, a dish, four holes and the thread through them. It faces +y and is
// one metre across, to be drawn at its own size.
function buttonGeometry() {
  const b = createBuilder()
  const horn = { color: "#1d120b", rough: 0.2, is: "marble", with: "#5b3a1c", size: 1.6 }
  b.lathe([[0.0001, -0.09], [0.36, -0.09], [0.48, -0.03], [0.5, 0.05], [0.47, 0.11], [0.41, 0.125], [0.35, 0.09], [0.24, 0.055], [0.0001, 0.045]], { sides: 48, edge: 0.012, ...horn })
  for (let hole = 0; hole < 4; hole++) {
    const a = ((hole + 0.5) / 4) * Math.PI * 2
    b.lathe([[0.0001, 0.05], [0.062, 0.05], [0.075, 0.062]], { at: [Math.cos(a) * 0.135, 0, Math.sin(a) * 0.135], sides: 20, color: "#0c0805", rough: 0.8 })
  }
  for (const side of [-1, 1]) b.tube([[-0.1, 0.04, side * 0.095], [-0.06, 0.085, side * 0.095], [0.06, 0.085, side * 0.095], [0.1, 0.04, side * 0.095]], 0.03, { steps: 12, sides: 8, color: THREAD, rough: 0.6 })
  return whole(b.geometry())
}
// A dressmaker's pin, lying along z with its head toward the visitor: the steel, and the glass.
function pinGeometry() {
  const [steel, glass] = [createBuilder(), createBuilder()]
  steel.tube([[0, 0, 0.02], [0, 0, 0.004], [0, 0, -0.022]], (u) => 0.00052 - 0.0004 * u ** 6, { steps: 8, sides: 7, color: "#dcdcd6", metal: 1, rough: 0.2 })
  glass.ball(0.0031, { at: [0, -0.0031, 0.021], detail: 3, color: "#ffffff", rough: 0.12 })
  return [steel, glass].map((b) => whole(b.geometry()))
}
const HEADS = ["#f3eee0", "#d99a1f", "#2f5f86", "#f3eee0", "#b8412a"].map((color) => new THREE.Color(color))
// A needle, running along +z over cloth that faces +y, its thread behind it.
function needleGeometry() {
  const b = createBuilder()
  b.group({ at: [0, 0.0012, 0.004], turn: [-Math.PI / 2 + 0.42, 0, 0] }, () => {
    b.lathe([[0.0001, -0.012], [0.0002, -0.01], [0.00052, 0.002], [0.00055, 0.024], [0.0007, 0.028], [0.0006, 0.0315], [0.0001, 0.032]], { sides: 14, color: "#e8e6e0", metal: 1, rough: 0.16 })
  })
  b.tube([[0, 0.0136, -0.0235], [0.0012, 0.0158, -0.031], [0.002, 0.0135, -0.041], [0.0016, 0.0066, -0.043], [0.0006, 0.002, -0.032], [0, 0.0009, -0.018], [0, 0.0006, -0.004]], 0.00052, { steps: 60, sides: 7, color: THREAD, rough: 0.6 })
  return whole(b.geometry())
}

const SPARK_VERTEX = /* glsl */ `
  attribute float aPower;
  varying float vPower;
  varying vec2 vAcross;
  void main() {
    vPower = aPower;
    vAcross = position.xy;
    // A little off the cloth, toward the visitor. It is not seen through the coat from behind.
    vec4 at = modelViewMatrix * vec4(instanceMatrix[3].xyz + normalize(instanceMatrix[1].xyz) * 0.006, 1.0);
    vPower *= smoothstep(-0.1, 0.25, dot(normalize((modelViewMatrix * vec4(instanceMatrix[1].xyz, 0.0)).xyz), normalize(-at.xyz)));
    at.xyz += vec3(position.xy * 0.034, 0.012);
    gl_Position = projectionMatrix * at;
  }
`
const SPARK_FRAGMENT = /* glsl */ `
  varying float vPower;
  varying vec2 vAcross;
  void main() {
    float far = length(vAcross);
    float core = 1.0 - smoothstep(0.03, 0.09, far);
    float soft = pow(max(0.0, 1.0 - far), 3.0);
    vec2 thin = abs(vAcross);
    float rays = pow(max(0.0, 1.0 - max(thin.x, thin.y)), 3.0) * exp(-60.0 * min(thin.x, thin.y) * min(thin.x, thin.y) * 18.0);
    // It adds its light to what is behind it, and over a pale wall keeps some of the wall back, or
    // it would not be seen there.
    float halo = soft * soft * 0.9 + rays * 0.6;
    gl_FragColor = vec4((vec3(1.0, 0.86, 0.56) * core * 5.0 + vec3(1.0, 0.58, 0.12) * halo) * vPower, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.a = min(1.0, core + halo * 0.7) * vPower;
  }
`

const matrix = new THREE.Matrix4()
const NONE = new THREE.Matrix4().makeScale(0, 0, 0)

export default function Coat({ lite }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const made = useMemo(() => {
    const coat = sew({ fine: lite ? 1 : 2 })
    const four = (count) => Array.from({ length: count }, () => new THREE.Vector4())
    const uniforms = {
      uTurn: { value: four(pieces) }, uTo: { value: four(pieces) }, uState: { value: four(pieces) }, uGrain: { value: four(pieces) },
      uRollAt: { value: four(2) }, uRollWay: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uForm: { value: new THREE.Vector3(...FORM.at) }, uAir: { value: 0 }, uShut: { value: 0 }, uOpen: { value: 0 }, uThrown: { value: PIECES.map(() => 0) }, uSew: { value: 0 },
      ...stuffUniforms(), uBelt: { value: 0 }, uMark: { value: four(pieces) }, uCross: { value: [] }, uPocket: { value: new THREE.Vector4() },
      uThread: { value: new THREE.Color(THREAD) }, uChalk: { value: new THREE.Color("#e9e6da") }, uCord: { value: new THREE.Color(CORD) }, uNeedle: { value: four(LIT) },
    }
    // The lapels' roll lines, in the frame of the piece each is part of.
    fronts.forEach((piece, side) => {
      const { turn, to, roll } = CUT.pieces[PIECES[piece]]
      const back = new THREE.Quaternion(...turn).invert()
      const point = new THREE.Vector3(...roll.slice(0, 3)).sub(new THREE.Vector3(...to)).applyQuaternion(back)
      uniforms.uRollAt.value[side].set(point.x, point.y, point.z, roll[6])
      uniforms.uRollWay.value[side].set(...roll.slice(3, 6)).applyQuaternion(back)
    })
    // The way of the cloth: an arrow down the middle of each large piece, where nothing else is marked.
    PIECES.forEach((piece, index) => {
      const [x, from, to] = GRAIN[piece.replace(/[LR]$/, "")] || [0, 9, 8]
      uniforms.uGrain.value[index].set((piece.endsWith("L") ? -1 : 1) * x, from, to, /^(front|back)/.test(piece) ? 1 : /^(top|under)/.test(piece) ? 0.6 : piece === "belt" ? 0 : 0.15)
    })
    const { waists, buttons, pocket } = chalked(coat)
    PIECES.forEach((piece, index) => {
      const kind = piece.replace(/[LR]$/, "")
      const hand = piece.endsWith("L") ? -1 : 1
      const [high, slope] = waists[kind] || [9, 0]
      uniforms.uMark.value[index].set(high, slope * hand, { front: 1, frontside: 2, backside: 3, back: 3 }[kind] || 0, hand)
    })
    uniforms.uCross.value = buttons.map((at) => new THREE.Vector2(...at))
    uniforms.uPocket.value.set(...pocket[0], ...pocket[1])
    const { geometry, shadow } = clothGeometry(coat)
    const needles = coat.lines.filter((line) => line.needle)
    const button = new THREE.InstancedMesh(buttonGeometry(), createMaterial("matte"), CUT.buttons.length)
    const needle = new THREE.InstancedMesh(needleGeometry(), createMaterial("matte"), needles.length)
    const pins = pinGeometry().map((shape) => new THREE.InstancedMesh(shape, createMaterial("matte"), PINS.length))
    PINS.forEach((_, index) => pins[1].setColorAt(index, HEADS[index % HEADS.length]))
    const sheet = new THREE.PlaneGeometry(2, 2)
    sheet.setAttribute("aPower", new THREE.InstancedBufferAttribute(new Float32Array(needles.length), 1))
    const spark = new THREE.InstancedMesh(sheet, new THREE.ShaderMaterial({ vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), needles.length)
    for (const thing of [button, needle, spark, ...pins]) thing.frustumCulled = false
    for (const thing of [button, needle, ...pins]) thing.castShadow = thing.receiveShadow = true
    return { coat, uniforms, geometry, shadow, needles, button, needle, spark, pins, cloth: clothMaterial(uniforms), dark: shadowMaterial(uniforms), pose: poseOf(PIECES[0], 0), was: "" }
  }, [lite])
  useEffect(() => () => {
    for (const thing of [made.geometry, made.shadow, made.cloth, made.dark]) thing.dispose()
    for (const thing of [made.button, made.needle, made.spark, ...made.pins]) (thing.geometry.dispose(), thing.material.dispose(), thing.dispose())
  }, [made])

  // The sun's shadows take in the whole room (world.js), so that the light the windows throw on the walls
  // lies still while the page moves. The lighter picture's map is too coarse for that.
  useEffect(() => {
    scene.traverse((thing) => {
      if (!thing.isDirectionalLight || !thing.castShadow || thing.shadow.mapSize.x >= 2048) return
      thing.shadow.mapSize.setScalar(2048)
      thing.shadow.map?.dispose()
      thing.shadow.map = null
      gl.shadowMap.needsUpdate = true
    })
  }, [gl, scene, lite])

  useFrame((_, delta) => {
    const ride = getRide()
    const { journey } = ride
    if (!journey) return
    const t = journey.coat ? journey.coat(ride.t) : ride.t
    const { uniforms, pose } = made
    uniforms.uAir.value = ride.still ? 0 : SECONDS.value
    if (!ride.still) stirScene()
    // A page may have the coat thrown open (`open` in its journey): it opens as the page is come to.
    if (made.on !== journey) [made.on, made.since] = [journey, 0]
    if (getReady()) made.since += Math.min(delta, 0.1)
    const open = journey.open ? journey.open(ride.t) * (ride.still ? 1 : THREE.MathUtils.smootherstep(made.since, 0.3, 3)) : 0
    uniforms.uOpen.value = open
    const now = `${journey.id} ${t.toFixed(5)} ${open.toFixed(4)}`
    if (now === made.was) return
    made.was = now
    uniforms.uSew.value = t
    uniforms.uShut.value = THREE.MathUtils.smoothstep(t, 1.56, 1.98)
    uniforms.uBelt.value = THREE.MathUtils.smoothstep(t, EVERYTHING_ON - 0.12, EVERYTHING_ON)
    // (With no belt through it a loop lies down on the coat: that is half its way.)
    const down = (1 - THREE.MathUtils.smoothstep(t, 3, 3.2)) / 2
    loops.forEach((loop, index) => { uniforms.uThrown.value[index] = loop ? down + open / 2 : open })
    PIECES.forEach((piece, index) => {
      poseOf(piece, t, pose)
      uniforms.uTurn.value[index].copy(pose.turn)
      uniforms.uTo.value[index].set(pose.at.x, pose.at.y, pose.at.z, pose.bend)
      uniforms.uState.value[index].set(pose.loose, pose.lifted, pose.roll, pose.over * looseness(piece))
    })
    CUT.buttons.forEach((_, index) => made.button.setMatrixAt(index, buttonAt(index, t, matrix, open)))
    made.button.instanceMatrix.needsUpdate = true
    PINS.forEach((_, index) => {
      pinAt(index, t, matrix)
      for (const part of made.pins) part.setMatrixAt(index, matrix)
    })
    for (const part of made.pins) part.instanceMatrix.needsUpdate = true
    const lights = uniforms.uNeedle.value
    for (const light of lights) light.w = 0
    let lit = 0
    made.needles.forEach((line, index) => {
      const power = needleAt(line, t, matrix)
      made.needle.setMatrixAt(index, power > 0 ? matrix : NONE)
      made.spark.setMatrixAt(index, power > 0 ? matrix : NONE)
      made.spark.geometry.attributes.aPower.setX(index, power)
      if (power > 0 && lit < LIT) {
        const { elements } = matrix
        lights[lit++].set(elements[12] + elements[4] * 0.012, elements[13] + elements[5] * 0.012, elements[14] + elements[6] * 0.012, power * 0.007)
      }
    })
    made.needle.instanceMatrix.needsUpdate = made.spark.instanceMatrix.needsUpdate = made.spark.geometry.attributes.aPower.needsUpdate = true
    gl.shadowMap.needsUpdate = true
  }, -4)

  return (
    <>
      <Bench />
      <Form sees={made.coat.form} uniforms={made.uniforms} />
      <mesh geometry={made.geometry} material={made.cloth} receiveShadow frustumCulled={false} />
      <mesh geometry={made.shadow} customDepthMaterial={made.dark} castShadow frustumCulled={false}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <primitive object={made.button} />
      <primitive object={made.needle} />
      {made.pins.map((part) => <primitive key={part.uuid} object={part} />)}
      <primitive object={made.spark} />
    </>
  )
}
