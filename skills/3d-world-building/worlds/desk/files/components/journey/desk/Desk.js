"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { smooth } from "../path"
import { ABOUT_COPY, HOME_COPY } from "../routes/copy"
import { getRide, stirScene } from "../store"
import { buildAhead } from "../world/once"
import { PICTURE } from "../world/Picture"
import { createMaterial, SECONDS } from "../world/style"
import { BOUNCE } from "../world/bounce"
import { SCREEN_PANEL, SPINES } from "../world/world"
import { write } from "./script"
import { BOOK, EARLIER, LETTER_WORDS, SENTENCE, TITLE, WET, nibAt, sentence } from "./page"
import { BLOTTER, BULB, CUP, LAMP, LAPTOP, LETTER, PEN, SCREEN, SPECS, TOP, WELL, onLetter } from "./plan"
import { layInk } from "./ink"
import { gilding, legends, pageWords } from "./letters"
import { drawBeads, drawTown, paneShape, rainMaterial } from "./rain"
import { blotterShape, capShape, giltShape, leaves, lensShape, letterShape, lidShape, nibShape, penShape, shadeShapes, specsShape, TEMPLES, topShape, wellShape } from "./shapes"
import { RAISE, ROOM, dressed, drawGrit, drawHide, drawPores, drawWalnut, ready } from "./stuff"

// What the desk needs a material of its own for: the walnut's figure, the tooled leather, the paper
// with its ink, the green glass, the pen, the rain, and the laptop's screen, which shows the page it
// is on. All of it is made once, before the first picture; after that only the pen, the lid and the
// ink's few numbers move.

// Two sheets of writing long dry on one picture: the notebook's left page and the letter, and the
// heading of the right page on a strip under them (metres: left, top, wide, high).
const DRY = [-1.5, -1.05, 3, 2.35]
const TAIL = 5 // metres of writing behind the nib that are still wet

// The pen's shadow, worked out from where it stands: as sharp as its point where that touches the
// paper, and softer the higher the part of the pen that throws it. (A shadow map loses the point.)
const PEN_SHADOW = /* glsl */ `
  uniform vec3 uNib;
  uniform vec3 uUp; // the way the pen stands
  float penShadow(vec3 at) {
    vec3 way = normalize(${`vec3(${BULB.map((value) => value.toFixed(4)).join(", ")})`} - at), off = at - uNib;
    float ww = dot(way, uUp), wo = dot(way, off), uo = dot(uUp, off);
    float s = clamp((uo - ww * wo) / max(1.0 - ww * ww, 1e-4), 0.0, ${PEN.long.toFixed(3)});
    float far = max(dot(uNib + uUp * s - at, way), 0.0);
    float off2 = distance(at + way * far, uNib + uUp * s);
    float wide = 0.002 + 0.058 * pow(sin(min(1.0, s / 0.2) * 1.5708), 1.35) + 0.028 * smoothstep(0.5, 0.75, s) - 0.016 * smoothstep(1.0, 1.4, s);
    wide = mix(wide, 0.0, smoothstep(${(PEN.long - 0.09).toFixed(3)}, ${PEN.long.toFixed(3)}, s));
    float soft = 0.0016 + 0.034 * far;
    return 1.0 - smoothstep(-soft, soft, off2 - wide);
  }
`
const PEN_SHADED = "outgoingLight -= 0.94 * penShadow(journeyAt) * (reflectedLight.directDiffuse + reflectedLight.directSpecular);\n"

const PAPER = /* glsl */ `
  uniform sampler2D uDry;
  uniform sampler2D uWet;
  uniform sampler2D uGrit;
  uniform vec4 uDrySheet;
  uniform vec4 uWetSheet;
  uniform vec4 uPen; // how much is written, where the wet begins, how long the wet runs, whether it is the notebook
  varying vec2 vPage;
  ${RAISE}
  ${ROOM}
`
const paperAt = (place) => /* glsl */ `
  // Laid paper: broad unevenness, fibre, and what a hand has left at its edges.
  vec2 at = ${place};
  float shines = 0.0, inky;
  vec4 slow = texture2D(uGrit, at * 0.37), quick = texture2D(uGrit, at * vec2(2.9, 3.7) + 0.3);
  float pulp = 0.93 + 0.08 * slow.r + 0.07 * (quick.b - 0.5) + 0.05 * (quick.g - 0.5);
  vec3 sheet = vec3(0.85, 0.828, 0.757) * pulp;
  float px = length(fwidth(at));
  bool book = uPen.w > 0.5;
  if (book) {
    // Ruled faintly in blue, with a margin.
    float rule = abs(fract((at.y + 0.7) / 0.1 + 0.5) - 0.5) * 0.1;
    float lined = (1.0 - smoothstep(0.0011, 0.0011 + px, rule)) * min(1.0, 0.0022 / px) * step(-0.72, at.y) * step(at.y, 0.93);
    sheet = mix(sheet, vec3(0.42, 0.56, 0.68), 0.5 * lined);
  }
  // It goes down into the fold, and there it is dark.
  if (book) sheet *= 0.22 + 0.78 * smoothstep(-0.01, 0.06, abs(at.x));
  sheet *= 1.0 - 0.12 * smoothstep(0.5, 0.95, quick.a) * smoothstep(0.55, 0.8, slow.g);
  normal = raised(normal, (quick.b * 0.6 + quick.g) * 0.0011 * (1.0 - smoothstep(0.003, 0.012, px)));
  diffuseColor.rgb = sheet;
  roughnessFactor = 0.94;

  // What was written before, sunk in and dry.
  vec2 there = book ? at : at + vec2(0.75, 0.0);
  vec2 dryAt = (there - uDrySheet.xy) / uDrySheet.zw;
  if (book && at.x > 0.0) dryAt = (vec2(at.x - 1.5, at.y + 1.85) - uDrySheet.xy) / uDrySheet.zw * step(at.y, -0.5);
  float old = smoothstep(0.1, 0.75, texture2D(uDry, vec2(dryAt.x, 1.0 - dryAt.y), -0.6).r) * step(0.001, dryAt.y);
  vec3 dried = mix(vec3(0.011, 0.018, 0.056), vec3(0.024, 0.036, 0.088), clamp(quick.b * 1.4 - 0.3, 0.0, 1.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, dried, old * 0.95);
  inky = old;

  if (book && at.x > 0.0) {
    vec2 on = (at - uWetSheet.xy) / uWetSheet.zw;
    if (all(greaterThan(on, vec2(0.0))) && all(lessThan(on, vec2(1.0)))) {
      on.y = 1.0 - on.y;
      vec4 line = texture2D(uWet, on, -0.4), when = textureLod(uWet, on, 0.0);
      float laid = smoothstep(0.06, 0.8, line.r) * smoothstep(-0.0006, 0.0006, uPen.x - (1.0 - when.g));
      // Wet from the nib back to where it has sunk in: standing on the paper, and shining.
      float wet = laid * smoothstep(uPen.y, uPen.y + uPen.z, min(when.b, uPen.x)) * step(when.b, uPen.x + 0.003);
      vec3 sunk = mix(vec3(0.01, 0.017, 0.056), vec3(0.022, 0.035, 0.09), clamp(quick.b * 1.5 - 0.35 + 0.35 * (1.0 - line.a), 0.0, 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(sunk, vec3(0.006, 0.009, 0.026), wet), laid * 0.97);
      roughnessFactor = mix(mix(roughnessFactor, 0.72, laid), 0.05, smoothstep(0.15, 0.7, wet));
      // How the bead of it slopes is read off the picture: the screen's own differences come in
      // twos, and would sparkle.
      vec2 near = max(1.0 / vec2(textureSize(uWet, 0)), 0.4 * fwidth(on));
      vec2 slope = vec2(texture2D(uWet, on + vec2(near.x, 0.0)).a - texture2D(uWet, on - vec2(near.x, 0.0)).a, texture2D(uWet, on - vec2(0.0, near.y)).a - texture2D(uWet, on + vec2(0.0, near.y)).a);
      slope *= 0.5 * 0.007 * wet / (near * uWetSheet.zw);
      normal = normalize(normal - (viewMatrix * vec4(slope.x * ${`vec3(${Math.cos(BOOK.turn).toFixed(4)}, 0.0, ${(-Math.sin(BOOK.turn)).toFixed(4)})`} + slope.y * ${`vec3(${Math.sin(BOOK.turn).toFixed(4)}, 0.0, ${Math.cos(BOOK.turn).toFixed(4)})`}, 0.0)).xyz);
      // (It shines on its shoulders. All over, it would look like a gap in the line.)
      shines = smoothstep(0.2, 0.8, wet) * smoothstep(0.2, 0.6, line.a) * mix(0.3, 1.0, smoothstep(0.12, 0.5, length(slope)));
      inky = max(inky, laid);
    }
  }
`
// Ink that has sunk in has no shine at all.
const SUNK = "outgoingLight -= 0.9 * inky * (1.0 - shines) * reflectedLight.directSpecular;"
// What is still wet stands up from the paper and gives back the lamp and the window. (More than ink
// does: at a tenth of this size the eye would be that much nearer to it.)
const PAGE_AFTER = /* glsl */ `
  ${PEN_SHADED}
  ${SUNK}
  if (shines > 0.0) {
    vec3 back = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
    // The lamp in it is a line finer than the screen can draw: wider, then, and as much fainter.
    float soft = 0.17, wider = soft + 0.7 * length(fwidth(back));
    float gleam = tubeSeen(journeyAt, back, wider);
    outgoingLight += shines * (vec3(1.0, 0.95, 0.84) * 7.5 * gleam * gleam * soft / wider + 0.07 * room(journeyAt, back, 1.0));
  }
`

// ---- the spectacles. Each lens is drawn as the paper that is seen through it: the way the eye looks
// is bent as a thin strong lens bends it, and followed down to the letter. On the paper round them
// the same two lenses gather the lamp's light.
const EYES = /* glsl */ `
  uniform vec4 uEyes[2]; // the middle of each lens, and how wide it is
  uniform vec3 uAxis; // which way both face
  uniform vec3 uTemples[4]; // the two wires crossed under them, end to end
  const float POWER = 1.55, SQUEEZE = 0.66;
  // How much of the lamp's light comes to a place on the paper, by way of the lenses.
  float gathered(vec3 at, float rims) {
    vec3 to = ${`vec3(${BULB.map((value) => value.toFixed(4)).join(", ")})`} - at;
    float light = 1.0;
    for (int i = 0; i < 2; i++) {
      vec3 c = uEyes[i].xyz - at;
      vec3 on = to * (dot(c, uAxis) / dot(to, uAxis)) - c;
      float r = length(on) / uEyes[i].w;
      float in2 = 1.0 - smoothstep(0.9, 0.98, r);
      float pool = 1.0 - smoothstep(SQUEEZE - 0.06, SQUEEZE + 0.05, r);
      float ring = exp(-pow((r - SQUEEZE + 0.02) / 0.05, 2.0));
      light = mix(light, 0.36 + 1.15 * pool + 0.75 * ring, in2);
      light *= 1.0 - rims * 0.72 * (1.0 - smoothstep(0.035, 0.1, abs(r - 1.0)));
    }
    if (rims > 0.0) for (int i = 0; i < 2; i++) {
      float along, off = passes(at, normalize(to), uTemples[i * 2], uTemples[i * 2 + 1], along);
      light *= 1.0 - 0.66 * (1.0 - smoothstep(0.007, 0.022, off));
    }
    return light;
  }
`
const LENS_OWN = /* glsl */ `
  vec3 look = normalize(journeyAt - cameraPosition), face = journeyFacing;
  vec4 eye = distance(journeyAt, uEyes[0].xyz) < uEyes[0].w * 1.1 ? uEyes[0] : uEyes[1];
  vec3 off2 = journeyAt - eye.xyz;
  off2 -= uAxis * dot(off2, uAxis);
  float out2 = length(off2) / eye.w;
  vec3 bent = normalize(look / max(-dot(look, uAxis), 0.08) - off2 * POWER * (1.0 + 0.5 * out2 * out2));
  vec3 falls = journeyAt + bent * ((journeyAt.y - uFlat.y) / max(-bent.y, 0.05));
  vec2 from = falls.xz - uFlat.xz;
  vec2 fallen = vec2(from.x * uTurn.x - from.y * uTurn.y, from.x * uTurn.y + from.y * uTurn.x);
  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
`
const LENS_AFTER = /* glsl */ `
  outgoingLight *= gathered(falls, 1.0) * vec3(0.965, 0.985, 0.97);
  // Off the letter's edge there is walnut.
  vec2 over = abs(fallen) - uSize;
  outgoingLight = mix(outgoingLight, vec3(0.05, 0.026, 0.014), smoothstep(-0.002, 0.002, max(over.x, over.y)));
  for (int i = 0; i < 2; i++) {
    float along, wire = passes(journeyAt, bent, uTemples[i * 2], uTemples[i * 2 + 1], along);
    float edge = fwidth(wire) + 0.0004;
    vec3 gold = mix(vec3(0.1, 0.055, 0.012), vec3(0.62, 0.44, 0.17), pow(max(1.0 - wire / 0.009, 0.0), 2.2));
    outgoingLight = mix(outgoingLight, gold, (1.0 - smoothstep(0.0092 - edge, 0.0092 + edge, wire)) * step(0.0, along));
  }
  outgoingLight *= 1.0 - 0.5 * smoothstep(0.86, 1.0, out2);
  float glance = 0.045 + 0.955 * pow(1.0 - clamp(-dot(look, face), 0.0, 1.0), 5.0);
  outgoingLight += room(journeyAt, reflect(look, face), 1.0) * glance * 1.7;
`

const LEATHER = /* glsl */ `
  uniform sampler2D uGrit;
  uniform sampler2D uHide;
  uniform vec4 uPad; // its middle, and half its sides
  ${RAISE}
  float petal(vec2 p, float turn, float from, float to, float wide) {
    p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
    float u = (p.x - from) / (to - from);
    float half2 = wide * sqrt(max(0.0, u * (1.0 - u))) * 2.0 * (0.55 + 0.45 * u);
    return u > 0.0 && u < 1.0 ? half2 - abs(p.y) : -0.02;
  }
`
const LEATHER_OWN = /* glsl */ `
  vec2 q = journeyAt.xz - uPad.xy;
  vec2 in2 = uPad.zw - abs(q);
  float edge = min(in2.x, in2.y);
  float px = max(length(dFdx(journeyAt)), length(dFdy(journeyAt)));
  vec4 broad = texture2D(uGrit, q * 0.21 + 0.1), mid = texture2D(uGrit, q * 0.83), fine = texture2D(uGrit, q * 3.1);
  // Years of sleeves and books: paler and smoother along the front and at the corners.
  float corner = length(max(vec2(0.55) - in2, 0.0)) / 0.55;
  float worn = clamp(smoothstep(0.35, 1.05, corner + 0.5 * (mid.g - 0.5)) * 0.9 + (1.0 - smoothstep(0.0, 0.09, edge)) * 0.8 + 0.5 * smoothstep(0.56, 0.75, broad.r) * smoothstep(0.4, 0.7, mid.r), 0.0, 1.0);
  float scuff = smoothstep(0.35, 0.85, worn + 0.6 * (fine.b - 0.5) + 0.35 * fine.a * corner);
  // Its grain: rounder and deeper where no hand has been.
  vec4 grain = texture2D(uHide, q * 1.13);
  vec2 tilt = (grain.rg - 0.5) * (1.5 - 0.7 * worn) * (0.7 + 0.6 * broad.g);
  normal = normalize(normal - (viewMatrix * vec4(tilt.x, 0.0, tilt.y, 0.0)).xyz);
  diffuseColor.rgb *= mix(0.6, 1.1, grain.b);
  roughnessFactor += 0.22 * (1.0 - grain.b) + 0.1 * smoothstep(0.004, 0.02, px);
  diffuseColor.rgb *= 0.8 + 0.4 * broad.r;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.135, 0.062, 0.034), 0.6 * scuff);
  roughnessFactor = mix(roughnessFactor, 0.66, scuff * 0.7);

  // The tooling: two lines, a chain between them, and a leaf in each corner.
  float s = in2.x < in2.y ? q.y : q.x;
  float far = in2.x < in2.y ? uPad.w : uPad.z;
  float gold = 0.0;
  float soft = px * 0.75;
  #define LINE(at, half2) (1.0 - smoothstep(half2 - soft, half2 + soft, abs(edge - at))) * min(1.0, half2 / soft)
  gold = max(gold, LINE(0.17, 0.0085));
  gold = max(gold, LINE(0.198, 0.0028));
  gold = max(gold, LINE(0.322, 0.0028));
  float inner = step(0.2, edge) * step(edge, 0.32) * step(abs(s), far - 0.33);
  float link = s * 3.14159 / 0.092;
  float wave = 0.034 * sin(link);
  float chain = min(abs(edge - 0.26 - wave), abs(edge - 0.26 + wave)) / sqrt(1.0 + pow(1.16 * cos(link), 2.0));
  gold = max(gold, inner * (1.0 - smoothstep(0.0033 - soft, 0.0033 + soft, chain)) * min(1.0, 0.0033 / soft));
  vec2 eye = vec2((fract(s / 0.092) - 0.5) * 0.092, edge - 0.26);
  gold = max(gold, inner * (1.0 - smoothstep(0.0085 - soft, 0.0085 + soft, length(eye))));
  vec2 c = in2 - 0.345;
  if (max(c.x, c.y) < 0.62 && min(c.x, c.y) > -0.02) {
    vec2 d = vec2(c.x + c.y, c.y - c.x) * 0.70711;
    float leaf = petal(d, 0.0, 0.05, 0.5, 0.052);
    leaf = max(leaf, petal(d, 0.42, 0.05, 0.42, 0.04));
    leaf = max(leaf, petal(d, -0.42, 0.05, 0.42, 0.04));
    leaf = max(leaf, petal(d, 0.76, 0.04, 0.33, 0.03));
    leaf = max(leaf, petal(d, -0.76, 0.04, 0.33, 0.03));
    leaf = max(leaf, 0.017 - length(d - vec2(0.03, 0.0)));
    leaf = max(leaf, 0.011 - length(d - vec2(0.545, 0.0)));
    float vein = min(abs(d.y), min(abs(d.y * 0.913 + d.x * 0.408), abs(d.y * 0.913 - d.x * 0.408)));
    gold = max(gold, smoothstep(-soft, soft, leaf) * smoothstep(0.0015, 0.0045, vein + step(0.42, d.x)));
  }
  float pressed = gold;
  gold *= (1.0 - smoothstep(0.52, 0.86, worn + 0.75 * (fine.b - 0.5) + 0.5 * (mid.b - 0.5)));
  gold *= 0.72 + 0.28 * fine.g;
  normal = raised(normal, -0.004 * pressed);
  diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.25 * pressed), vec3(0.86, 0.62, 0.25), gold);
  metalnessFactor = max(metalnessFactor, gold);
  roughnessFactor = mix(roughnessFactor, 0.3, gold);
`
// What shines on waxed leather has some of its colour: white light alone would leave it pink.
const LEATHER_AFTER = /* glsl */ `
  vec3 hide = 1.0 - (1.0 - gold) * vec3(0.45, 0.83, 0.86);
  outgoingLight -= (1.0 - hide) * (reflectedLight.directSpecular + reflectedLight.indirectSpecular);
  outgoingLight -= 0.94 * penShadow(journeyAt) * (reflectedLight.directDiffuse + hide * reflectedLight.directSpecular);
  // Right under the lamp the leaf is still gold, and not white.
  outgoingLight /= 1.0 + 0.5 * gold * max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)) - 0.4, 0.0);
`

const WALNUT = /* glsl */ `
  uniform sampler2D uFigure;
  uniform sampler2D uPores;
  uniform sampler2D uGrit;
  uniform vec4 uTop; // its middle and its size
`
const WALNUT_OWN = /* glsl */ `
  vec2 q = journeyAt.xz - uTop.xy;
  vec2 in2 = uTop.zw * 0.5 - abs(q);
  // The top is a sheet of veneer. The moulding round it is a length of the solid, its grain along it.
  float in1 = min(in2.x, in2.y), round2 = clamp(0.5 - (in1 - 0.15) / max(fwidth(in1), 1e-5), 0.0, 1.0);
  bool solid = in1 < 0.15;
  vec2 length2 = vec2(journeyAt.y, in2.x < in2.y ? q.y : q.x);
  vec4 wood = texture2D(uFigure, (solid ? length2 / uTop.z - vec2(0.19, 0.0) : q / uTop.zw) + 0.5);
  bool band = in1 < ${TOP.border.toFixed(3)};
  vec2 along = solid ? length2 : band && in2.x < in2.y ? q.yx : band ? q.xy : q;
  vec4 pores = texture2D(uPores, along * vec2(0.71, 0.55));
  // The ripple in the figure is the wood's fibres rising and falling: it turns light and dark as
  // the eye moves past.
  vec3 eye = normalize(cameraPosition - journeyAt);
  float ripple = (wood.b - 0.5) * (0.65 + 0.8 * eye.z - 0.5 * eye.x);
  float tone = clamp(wood.r + 0.34 * ripple + 0.1 * (pores.g - 0.5), 0.0, 1.0);
  vec3 deep = vec3(0.022, 0.0125, 0.0085), mid = vec3(0.098, 0.05, 0.0275), pale = vec3(0.245, 0.142, 0.08);
  vec3 col = tone < 0.5 ? mix(deep, mid, tone * 2.0) : mix(mid, pale, tone * 2.0 - 1.0);
  col = mix(col, col * vec3(1.14, 0.93, 0.8), wood.g * 0.7);
  col *= 1.0 - 0.6 * pores.r;
  col = mix(col, vec3(0.42, 0.29, 0.15), wood.a);
  diffuseColor.rgb = col;
  // French polish, rubbed down to a satin: the pores show in it, and the odd ring and rub.
  float rubbed = texture2D(uGrit, q * 0.16).g;
  roughnessFactor = 0.27 + 0.12 * rubbed + 0.1 * pores.r + 0.2 * round2;
`

// (The moulding faces the pale room behind the visitor: polished like the top it would look like lead.)
const WALNUT_AFTER = "outgoingLight -= 0.9 * round2 * (reflectedLight.directSpecular + reflectedLight.indirectSpecular);"

// The shade: green glass laid over white, blown thick. The tube lights the white from inside, and the
// green takes from that what is not green: more of it where the glass is seen through slantwise.
const SHADE_HEAD = /* glsl */ `
  uniform sampler2D uGrit;
  uniform vec3 uTube; // the tube's middle, and half its length
  uniform float uSide; // 0 the outside, 1 the white within, 2 the edge
  varying vec3 vOwn;
`
const SHADE_OWN = /* glsl */ `
  vec3 near = vec3(clamp(vOwn.x, -uTube.z, uTube.z), uTube.x, uTube.y);
  float gap = distance(vOwn, near);
  float lit = 1.0 / (0.16 + 1.55 * gap * gap);
  float slant = clamp(dot(normal, normalize(vViewPosition)), 0.05, 1.0);
  vec4 cloud = texture2D(uGrit, vec2(vOwn.x * 0.21, vOwn.y * 0.5 + vOwn.z * 0.3));
  if (uSide < 0.5) {
    // Brightest where the tube is near, deep at the ends and over the crown.
    float along2 = vOwn.x / 1.36, up = clamp(vOwn.y / 0.82, 0.0, 1.0);
    float heart = exp(-pow(along2 / 0.62, 2.0) * 1.15) * mix(1.0, 0.34, smoothstep(0.3, 0.95, up)) * smoothstep(-0.35, 0.3, up);
    float path = (1.12 - 0.62 * heart + 0.24 * (cloud.r - 0.5)) / pow(max(slant, 0.3), 0.8);
    vec3 through = exp(-vec3(3.7, 0.8, 1.72) * path * 1.25);
    diffuseColor.rgb = vec3(0.003, 0.03, 0.015);
    roughnessFactor = 0.9; // (what it gives back is drawn below)
    totalEmissiveRadiance = through * (0.24 + 1.15 * heart);
  } else if (uSide < 1.5) {
    // (Lit by the tube it holds, so what the scene's lamps would add is left out.)
    diffuseColor.rgb = vec3(0.0);
    roughnessFactor = 0.9;
    totalEmissiveRadiance = vec3(1.0, 0.925, 0.77) * (0.3 + 0.86 * (1.0 - exp(-0.55 * lit)));
  } else {
    diffuseColor.rgb = vec3(0.0);
    roughnessFactor = 0.9;
    totalEmissiveRadiance = vec3(0.022, 0.44, 0.2) * (0.16 + 0.62 * lit);
  }
`

// What the polished green gives back: a tall window somewhere behind the visitor, bars and all.
const SHADE_AFTER = /* glsl */ `
  if (uSide < 0.5) {
    vec3 look = normalize(journeyAt - cameraPosition), back = reflect(look, journeyFacing);
    vec2 at = (journeyAt + back * ((14.0 - journeyAt.z) / max(back.z, 0.04))).xy - vec2(-8.0, 14.5);
    float blur = 0.1 + 2.0 * max(fwidth(at.x), 0.02);
    float seen = step(0.04, back.z) * (1.0 - smoothstep(3.0 - blur, 3.0, abs(at.x))) * (1.0 - smoothstep(4.6 - blur, 4.6, abs(at.y)));
    seen *= smoothstep(0.1, 0.1 + blur, abs(at.x)) * smoothstep(0.1, 0.1 + blur, abs(abs(at.y) - 1.55));
    float glance = 0.045 + 0.955 * pow(1.0 - clamp(-dot(look, journeyFacing), 0.0, 1.0), 5.0);
    outgoingLight += vec3(0.7, 0.88, 1.0) * 5.5 * glance * seen;
  }
`

const NIB_HEAD = /* glsl */ `
  uniform sampler2D uGrit;
  varying vec3 vOwn;
  ${RAISE}
`
const NIB_OWN = /* glsl */ `
  // Gold, with a silver heart; a slit from the point to the hole it breathes by; a line cut round it.
  float s = vOwn.y / 0.33;
  float half2 = 0.0035 + 0.0585 * pow(sin(min(1.0, s / 0.6) * 1.5708), 1.35) * (1.0 - 0.24 * smoothstep(0.62, 1.0, s));
  float px = max(length(dFdx(vOwn)), length(dFdy(vOwn)));
  float side = half2 - abs(vOwn.x);
  float slit = (1.0 - smoothstep(0.0009, 0.0009 + px, abs(vOwn.x))) * step(0.0, vOwn.y) * (1.0 - step(0.146, vOwn.y));
  float hole = 1.0 - smoothstep(0.0098 - px, 0.0098 + px, distance(vOwn.xy, vec2(0.0, 0.152)));
  float cut2 = 1.0 - smoothstep(0.0009, 0.0009 + px, abs(side - 0.0105));
  cut2 *= smoothstep(0.045, 0.07, vOwn.y);
  float heart = smoothstep(-px, px, min(side - 0.017, vOwn.y - 0.09 - 0.35 * abs(vOwn.x)));
  // Three arches cut one in another over the hole.
  float arch = length(vec2(vOwn.x * 1.25, vOwn.y - 0.178));
  float engraved = heart * step(0.178, vOwn.y) * step(arch, 0.056) * (1.0 - smoothstep(0.0011, 0.0011 + px, abs(mod(arch, 0.0125) - 0.00625)));
  diffuseColor.rgb = mix(vec3(0.92, 0.66, 0.27), vec3(0.8, 0.79, 0.74), heart);
  roughnessFactor = 0.17 + 0.1 * texture2D(uGrit, vOwn.xy * 9.0).g + 0.1 * heart;
  metalnessFactor = 1.0;
  float dark = max(max(slit, hole), max(cut2, engraved) * 0.6);
  // Ink clings along the slit and at the point.
  float inked = (1.0 - smoothstep(0.004, 0.0075, abs(vOwn.x) + vOwn.y * 0.05)) * (1.0 - smoothstep(0.02, 0.075, vOwn.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.009, 0.025), max(dark, inked));
  metalnessFactor *= 1.0 - max(dark, inked);
  roughnessFactor = mix(roughnessFactor, 0.08, inked);
`

const STEAM = {
  vertex: /* glsl */ `
    varying vec2 vUp;
    void main() {
      vUp = uv;
      // It stands up from the cup and turns to face whoever looks.
      vec3 middle = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - middle));
      gl_Position = projectionMatrix * viewMatrix * vec4(middle + side * position.x + vec3(0.0, position.y, 0.0), 1.0);
    }`,
  fragment: /* glsl */ `
    uniform sampler2D uGrit;
    uniform float uSeconds;
    varying vec2 vUp;
    void main() {
      float y = vUp.y, t = uSeconds, all = 0.0;
      // Two thin sheets of it, folding as slow air carries them up: each is brightest where a fold
      // is seen edge on, and thins as it climbs.
      for (int i = 0; i < 2; i++) {
        float f = float(i);
        float drift = (texture2D(uGrit, vec2(0.13 + 0.41 * f, y * 0.2 - t * 0.016)).r - 0.5) * (0.1 + 0.9 * y);
        float x = vUp.x - 0.5 - drift + (f - 0.5) * 0.12;
        vec2 p = vec2(x * 0.62 + f * 0.37, y * 0.34 - t * (0.034 + 0.008 * f));
        float curl = texture2D(uGrit, p * 0.8 + 0.21).r - 0.5;
        float n = texture2D(uGrit, p + vec2(0.5, 0.16) * curl).r - 0.5;
        float edge = exp(-pow(n * 34.0, 2.0)) + 0.5 * exp(-pow((n - 0.075) * 26.0, 2.0));
        float veil = smoothstep(-0.12, 0.16, n);
        float body = exp(-pow(x / (0.085 + 0.15 * y), 2.0));
        all += body * (0.16 * veil + 0.62 * edge * (0.35 + 0.65 * veil));
      }
      all *= smoothstep(0.0, 0.1, y) * pow(max(1.0 - y, 0.0), 1.35);
      gl_FragColor = vec4(vec3(0.62, 0.63, 0.6) * all * 0.42, 1.0);
      #include <tonemapping_fragment>
      gl_FragColor.rgb = max(gl_FragColor.rgb, 0.0);
      #include <colorspace_fragment>
      gl_FragColor.a = 0.0;
    }`,
}

// The inkwell: a block of glass with a round well cut down into it. What is seen through it is worked
// out. The way the eye looks is bent as it goes in and followed to the ink, across the empty part of the
// well, or out by another side; and whatever it meets too flatly to get through sends it back.
const WELL_GLASS = {
  vertex: /* glsl */ `
    varying vec3 vAt; varying vec3 vOut;
    void main() {
      vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      vOut = mat3(modelMatrix) * normal;
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    }`,
  fragment: /* glsl */ `
    varying vec3 vAt; varying vec3 vOut;
    uniform sampler2D uFigure;
    uniform vec4 uTop;
    ${ROOM}
    const vec3 MIDDLE = ${`vec3(${WELL.at.map((value) => value.toFixed(3)).join(", ")})`};
    const float SIDE = ${(WELL.wide / 2).toFixed(3)}, BORE = 0.222, FOOT = 0.09, LEVEL = ${WELL.ink.toFixed(3)}, TOP = 0.4, NEVER = 99.0;
    const vec3 INK = vec3(0.003, 0.005, 0.015), UP = vec3(0.0, 1.0, 0.0);
    // The desk beside it, as it looks under the lamp.
    vec3 desk(vec2 at) {
      float tone = texture2D(uFigure, (at + MIDDLE.xz - uTop.xy) / uTop.zw + 0.5).r;
      return mix(vec3(0.022, 0.0125, 0.0085), vec3(0.245, 0.142, 0.08), tone);
    }
    vec3 outside(vec3 at, vec3 way) {
      return way.y < -0.02 ? desk(at.xz + way.xz * at.y / -way.y) * 0.8 : min(room(at + MIDDLE, way, 1.0), vec3(1.4)) * 0.5 + vec3(0.01, 0.018, 0.017);
    }
    vec3 stillInk(vec3 on, vec3 way) {
      vec3 back = reflect(way, UP);
      return INK + (room(on + MIDDLE, back, 1.0) * vec3(0.55, 0.7, 0.9) + vec3(0.02, 0.035, 0.05)) * (0.03 + 0.97 * pow(1.0 - max(-way.y, 0.0), 5.0));
    }
    void main() {
      vec3 look = normalize(vAt - cameraPosition), face = normalize(vOut), at = vAt - MIDDLE;
      float slant = 1.0 - clamp(-dot(look, face), 0.0, 1.0), glance = 0.04 + 0.96 * pow(slant, 5.0);
      vec3 seen = vec3(0.0), clear = vec3(1.0);
      if (at.y > 0.47 && face.y > 0.9) {
        // Down the neck: on to the ink, or the far wall of the well over it.
        float a = dot(look.xz, look.xz), b = dot(at.xz, look.xz);
        float over = at.y - LEVEL + look.y * (sqrt(max(b * b - a * (dot(at.xz, at.xz) - BORE * BORE), 0.0)) - b) / a;
        seen = over < 0.0 ? stillInk(at + look * (at.y - LEVEL) / -look.y, look) : mix(INK, vec3(0.05, 0.062, 0.058), over / 0.18) + vec3(0.12, 0.16, 0.18) * exp(-pow(over / 0.005, 2.0));
        glance = 0.0;
      } else {
        vec3 way = refract(look, face, 0.6667) + 1e-5;
        for (int i = 0; i < 6; i++) {
          // The nearest of what lies ahead: the well, the foot of the block or its shoulders, a side.
          float a = dot(way.xz, way.xz), b = dot(at.xz, way.xz), d = b * b - a * (dot(at.xz, at.xz) - BORE * BORE);
          float well = d > 0.0 ? (-b - sqrt(d)) / a : NEVER;
          if (well < 0.0005 || at.y + way.y * well < FOOT) well = NEVER;
          float ends = max(((way.y < 0.0 ? 0.0 : TOP) - at.y) / way.y, 0.0);
          vec2 sides = max((sign(way.xz) * SIDE - at.xz) / way.xz, 0.0);
          float go = min(well, min(ends, min(sides.x, sides.y)));
          at += way * go;
          clear *= exp(-go * vec3(0.72, 0.2, 0.4));
          if (go == well) {
            vec3 out2 = vec3(at.x, 0.0, at.z) / BORE;
            if (at.y < LEVEL) {
              // Ink: blue where a little light comes through its edge, and a bright line where it climbs the glass.
              float thin = 1.0 + dot(normalize(vec3(way.x, 0.0, way.z)), out2);
              seen += clear * (INK + vec3(0.008, 0.028, 0.11) * thin * thin * thin + vec3(0.2, 0.27, 0.31) * exp(-pow((LEVEL - at.y) / 0.007, 2.0)));
              break;
            }
            vec3 air = refract(way, out2, 1.5);
            if (dot(air, air) < 0.5) { way = reflect(way, out2); continue; }
            float fall = air.y < 0.0 ? (LEVEL - at.y) / air.y : NEVER, across = -2.0 * dot(at.xz, air.xz) / dot(air.xz, air.xz);
            if (fall < across) { seen += clear * stillInk(at + air * fall, air); break; }
            at += air * across;
            if (at.y > 0.48) { seen += clear * vec3(0.2, 0.13, 0.045); break; } // the brass of the neck
            way = refract(air, -vec3(at.x, 0.0, at.z) / BORE, 0.6667);
          } else if (go == ends) {
            if (way.y > 0.0) { seen += clear * outside(at, normalize(way * vec3(1.5, 1.0, 1.5))); break; }
            // The desk under it, brightest away from the lamp, where the glass has gathered its light;
            // and, seen flatly, a little of what is over that.
            seen += clear * desk(at.xz) * (0.8 + 1.7 * smoothstep(-0.1, 0.42, at.x));
            if (way.y < -0.745) break;
            clear *= 0.18;
            way.y = -way.y;
          } else {
            vec3 out2 = sides.x < sides.y ? vec3(sign(way.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(way.z));
            vec3 air = refract(way, -out2, 1.5);
            if (dot(air, air) > 0.5) { seen += clear * outside(at, air); break; }
            way = reflect(way, out2);
          }
        }
      }
      vec3 all = seen * (1.0 - glance) + room(vAt, reflect(look, face), 1.0) * glance * 1.8;
      // Its own faint green along the edges, most where the light comes down into it.
      all += vec3(0.05, 0.135, 0.1) * pow(slant, 4.0) * (0.1 + 0.5 * smoothstep(0.02, 0.4, vAt.y));
      gl_FragColor = vec4(all, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}
const ADDED = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }

// The laptop's own picture of the page: the last finished one, with its words over it.
const COPY = `precision highp float; uniform sampler2D uFrom; in vec2 vAt; out vec4 outColor; uniform float uExposure;
  void main() { vec2 px = 0.35 / vec2(800.0, 500.0); vec3 sum = texture(uFrom, vAt + px * vec2(-1.0, -1.0)).rgb + texture(uFrom, vAt + px * vec2(1.0, -1.0)).rgb + texture(uFrom, vAt + px).rgb + texture(uFrom, vAt + px * vec2(-1.0, 1.0)).rgb; outColor = vec4(min(sum * 0.25 * uExposure, vec3(4.0)), 1.0); }`

const Y = new THREE.Vector3()
const Z = new THREE.Vector3()
const X = new THREE.Vector3()
const BASIS = new THREE.Matrix4()

// How the pen stands in the hand: up along `rise` and `way`, the nib's face turned to the light.
function stand(object, rise, way) {
  Y.set(Math.cos(rise) * Math.cos(way), Math.sin(rise), Math.cos(rise) * Math.sin(way))
  Z.set(0, 1, 0).addScaledVector(Y, -Y.y).normalize()
  X.crossVectors(Y, Z)
  object.quaternion.setFromRotationMatrix(BASIS.makeBasis(X, Y, Z))
}

// How much is written, and how far the lid is up, at a moment of the home page.
const FIRST = 0.052 // "This", as the page begins to move
const writtenAt = (t) => FIRST * smooth(0.06, 0.8, t) + (1 - FIRST) * Math.min(1, Math.max(0, (t - 2.1) / 0.8))
const liftedAt = (t) => smooth(2.95, 3.42, t)

function makeDesk(gl, lite) {
  const group = new THREE.Group()
  const kept = []
  const keep = (thing) => (kept.push(thing), thing)
  const put = (geometry, material, more = {}) => {
    const mesh = new THREE.Mesh(keep(geometry), keep(material))
    mesh.castShadow = more.casts ?? true
    mesh.receiveShadow = true
    mesh.frustumCulled = more.culled ?? true
    ;(more.into || group).add(mesh)
    return mesh
  }
  const grit = keep(drawGrit(gl)).texture
  const plain = keep(createMaterial("matte"))

  // ---- the walnut and the leather
  const figure = keep(drawWalnut(gl, [TOP.wide, TOP.deep])).texture
  const pores = keep(drawPores(gl)).texture
  const plank = new THREE.Vector4(TOP.at[0], TOP.at[2], TOP.wide, TOP.deep)
  put(topShape(), dressed("walnut", {}, { head: WALNUT, own: WALNUT_OWN, after: WALNUT_AFTER, uniforms: { uFigure: { value: figure }, uPores: { value: pores }, uGrit: { value: grit }, uTop: { value: plank } } }), { casts: false })
  const stands = { uNib: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3(0, 1, 0) } }
  put(blotterShape(), dressed("leather", {}, { head: LEATHER + PEN_SHADOW, own: LEATHER_OWN, after: LEATHER_AFTER, uniforms: { ...stands, uGrit: { value: grit }, uHide: { value: keep(drawHide(gl)).texture }, uPad: { value: new THREE.Vector4(BLOTTER.at[0], BLOTTER.at[2], BLOTTER.wide / 2, BLOTTER.deep / 2) } } }), { casts: false })

  // ---- the paper and what is written on it
  const old = [EARLIER, LETTER_WORDS, TITLE].map((one) => ({ strokes: write(one.lines, one.set).strokes, at: one.at }))
  old[1].at = [LETTER_WORDS.at[0] + 0.75, LETTER_WORDS.at[1]]
  old[2].at = [TITLE.at[0] - 1.5, TITLE.at[1] + 1.85]
  const dry = keep(layInk(gl, old, DRY, lite ? [1536, 1204] : [3072, 2406], false)).texture
  const { strokes, long } = sentence()
  const wet = keep(layInk(gl, [{ strokes, at: SENTENCE.at, long }], WET, lite ? [1024, 512] : [2048, 1024], true)).texture
  const pen4 = { value: new THREE.Vector4(0, 0, TAIL / long, 1) }
  const marks = { uDry: { value: dry }, uWet: { value: wet }, uGrit: { value: grit }, uDrySheet: { value: new THREE.Vector4(...DRY) }, uWetSheet: { value: new THREE.Vector4(...WET) } }
  const onPaper = { vertexHead: "varying vec2 vPage;", vertex: "vPage = uv;" }
  const page = dressed("page", { side: THREE.DoubleSide }, { ...onPaper, head: PAPER + PEN_SHADOW, own: paperAt("vPage"), after: PAGE_AFTER, uniforms: { ...marks, ...stands, uPen: pen4 } })
  for (const leaf of leaves()) put(leaf, page)

  // ---- the spectacles, on the letter
  const specs = new THREE.Group()
  specs.position.set(...onLetter(...SPECS.at, SPECS.over))
  specs.rotation.set(SPECS.tip, LETTER.turn + SPECS.turn, 0.02, "YXZ")
  specs.updateMatrixWorld()
  group.add(specs)
  put(specsShape(), plain, { into: specs })
  const inWorldAt = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(specs.matrixWorld)
  const eyes = {
    ...marks, uPen: { value: new THREE.Vector4(1, 1, 1, 0) },
    uEyes: { value: [-1, 1].map((side) => new THREE.Vector4(...inWorldAt((side * SPECS.apart) / 2, 0, 0), SPECS.lens)) },
    uAxis: { value: new THREE.Vector3(0, 1, 0).transformDirection(specs.matrixWorld) },
    uTemples: { value: TEMPLES.flat().map((at) => inWorldAt(...at)) },
  }
  const letter = put(letterShape(), dressed("letter", { side: THREE.DoubleSide }, { ...onPaper, head: PAPER + EYES, own: paperAt("vPage"), after: `outgoingLight *= gathered(journeyAt, 0.0); ${SUNK}`, uniforms: eyes }))
  letter.position.set(...LETTER.at)
  letter.rotation.y = LETTER.turn
  const lens = dressed("lens", {}, {
    head: `${PAPER}${EYES}\nuniform vec3 uFlat;\nuniform vec2 uTurn;\nuniform vec2 uSize;`, own: LENS_OWN + paperAt("fallen"), after: LENS_AFTER, vertexHead: "varying vec2 vPage;", vertex: "vPage = vec2(0.0);",
    uniforms: { ...eyes, uFlat: { value: new THREE.Vector3(LETTER.at[0], onLetter(...SPECS.at)[1], LETTER.at[2]) }, uTurn: { value: new THREE.Vector2(Math.cos(LETTER.turn), Math.sin(LETTER.turn)) }, uSize: { value: new THREE.Vector2(LETTER.wide / 2, LETTER.high / 2) } },
  })
  for (const side of [-1, 1]) put(lensShape(), lens, { into: specs, casts: false }).position.x = side * (SPECS.apart / 2)

  // ---- the lamp's glass
  const shade = new THREE.Group()
  shade.position.set(...LAMP.shade)
  shade.rotation.x = LAMP.tilt
  group.add(shade)
  const glass = shadeShapes()
  const green = (side, more = {}) => dressed("shade", { ...more }, { head: SHADE_HEAD, own: SHADE_OWN, after: SHADE_AFTER, vertexHead: "varying vec3 vOwn;", vertex: "vOwn = position;", uniforms: { uGrit: { value: grit }, uTube: { value: new THREE.Vector3(BULB[1] - LAMP.shade[1], 0, 0.5) }, uSide: { value: side } } })
  put(glass.out, green(0), { into: shade, casts: false })
  put(glass.in2, green(1), { into: shade, casts: false })
  put(glass.rim, green(2, { side: THREE.DoubleSide }), { into: shade, casts: false })
  const tube = put(glass.tube, createMaterial("matte", { emissive: "#fff0d2", emissiveIntensity: 5 }), { into: shade, casts: false })
  tube.position.y = BULB[1] - LAMP.shade[1]

  // ---- the pen, and its cap
  const pen = new THREE.Group()
  group.add(pen)
  put(penShape(), plain, { into: pen, casts: false })
  put(nibShape(), dressed("nib", { side: THREE.DoubleSide }, { head: NIB_HEAD, own: NIB_OWN, vertexHead: "varying vec3 vOwn;", vertex: "vOwn = position;", uniforms: { uGrit: { value: grit } } }), { into: pen, casts: false })
  const cap = put(capShape(), plain)
  cap.position.set(-1.05, BLOTTER.high + 0.102, -0.42)
  cap.rotation.set(-0.5, 0.2, 0, "YXZ")

  // ---- the inkwell's block, the coffee and its steam
  put(wellShape(), new THREE.ShaderMaterial({ uniforms: { uFigure: { value: figure }, uTop: { value: plank } }, vertexShader: WELL_GLASS.vertex, fragmentShader: WELL_GLASS.fragment }), { casts: false }).receiveShadow = false
  const coffee = new THREE.CircleGeometry(CUP.radius * 0.93, 64).rotateX(-Math.PI / 2)
  const brew = put(ready(coffee), dressed("coffee", {}, {
    head: `varying vec3 vOwn;\nuniform sampler2D uGrit;\n${ROOM}`, vertexHead: "varying vec3 vOwn;", vertex: "vOwn = position;", uniforms: { uGrit: { value: grit } },
    own: `float r = length(vOwn.xz) / ${(CUP.radius * 0.93).toFixed(3)}; vec4 foam = texture2D(uGrit, vOwn.xz * 0.9), froth = texture2D(uGrit, vOwn.xz * 1.7 + 0.4);
      // Nearly black, amber where it thins against the cup, and a few bubbles gone to one side.
      diffuseColor.rgb = mix(vec3(0.016, 0.0065, 0.003), vec3(0.25, 0.098, 0.026), smoothstep(0.84, 1.0, r + 0.12 * (foam.g - 0.5)));
      float bubbles = froth.a * smoothstep(0.62, 0.95, r + 0.2 * dot(normalize(vOwn.xz + 1e-4), vec2(-0.7, 0.7)) - 0.1);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.25, 0.12), 0.8 * bubbles);
      roughnessFactor = 0.95;`,
    after: "vec3 look = normalize(journeyAt - cameraPosition); outgoingLight += room(journeyAt, reflect(look, normalize(vec3(0.03 * (foam.r - 0.5), 1.0, 0.03 * (foam.g - 0.5)))), 0.18) * (0.03 + 0.97 * pow(1.0 - clamp(-look.y, 0.0, 1.0), 5.0));",
  }), { casts: false })
  brew.position.set(CUP.at[0], CUP.at[1] + CUP.coffee, CUP.at[2])
  const steam = put(new THREE.PlaneGeometry(1.5, 2.3).translate(0, 1.15, 0), new THREE.ShaderMaterial({ uniforms: { uGrit: { value: grit }, uSeconds: SECONDS }, vertexShader: STEAM.vertex, fragmentShader: STEAM.fragment, side: THREE.DoubleSide, ...ADDED }), { casts: false, culled: false })
  steam.receiveShadow = false
  steam.position.set(CUP.at[0], CUP.at[1] + CUP.coffee + 0.04, CUP.at[2])
  steam.layers.set(lite ? 0 : 1)

  // ---- gold on the books
  const titled = SPINES.filter(({ name }) => name.title)
  const gilt = gilding(titled, stirScene)
  kept.push(gilt)
  put(giltShape(SPINES, titled.length), dressed("gilt", { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }, {
    head: "uniform sampler2D uGilt;\nuniform sampler2D uGrit;\nvarying vec2 vPage;", vertexHead: "varying vec2 vPage;", vertex: "vPage = uv;", uniforms: { uGilt: { value: gilt }, uGrit: { value: grit } },
    own: "vec4 rub = texture2D(uGrit, vPage * vec2(3.0, 1.6)); diffuseColor.a = texture2D(uGilt, vPage).a * (1.0 - smoothstep(0.5, 0.86, rub.g * 0.6 + rub.b * 0.5)) * (0.75 + 0.25 * rub.r);",
  }), { casts: false })

  // ---- the window
  const town = keep(drawTown(gl)).texture
  const [beads, mist] = [false, true].map((fine) => keep(drawBeads(gl, fine)).texture)
  put(paneShape(), rainMaterial(town, beads, mist, grit), { casts: false }).receiveShadow = false

  // ---- the laptop's lid, with the page on its screen
  const machine = new THREE.Group()
  machine.position.set(...LAPTOP.at)
  machine.rotation.y = LAPTOP.turn
  group.add(machine)
  const lid = new THREE.Group()
  lid.position.set(0, LAPTOP.high + 0.004, -LAPTOP.deep / 2)
  machine.add(lid)
  put(lidShape(), plain, { into: lid })
  const seen = keep(new THREE.WebGLRenderTarget(800, 500, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }))
  const words = pageWords(stirScene)
  kept.push(words.texture)
  const [glow, over] = [{ value: 0 }, { value: 0 }]
  const screen = put(new THREE.PlaneGeometry(SCREEN.wide, SCREEN.high), new THREE.ShaderMaterial({
    uniforms: { uSeen: { value: seen.texture }, uWords: { value: words.texture }, uGlow: glow, uOver: over },
    vertexShader: "varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uSeen; uniform sampler2D uWords; uniform float uGlow; uniform float uOver; varying vec2 vAt;
      void main() {
        vec3 page = texture2D(uSeen, vAt).rgb;
        page = page / (1.0 + 0.35 * page) * 1.25;
        // (The head of the page stays; only this beat's words come and go.)
        vec4 over = texture2D(uWords, vAt);
        page = mix(page, over.rgb * 1.05, over.a * (vAt.y > 0.88 ? 1.0 : uOver));
        vec2 in2 = min(vAt, 1.0 - vAt) * vec2(${SCREEN.wide.toFixed(2)}, ${SCREEN.high.toFixed(2)});
        page = page * uGlow * smoothstep(0.0, 0.006, min(in2.x, in2.y)) + vec3(0.004);
        gl_FragColor = vec4(page, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), { into: lid, casts: false })
  screen.receiveShadow = false
  screen.rotation.x = Math.PI / 2
  screen.position.set(0, -0.0015, SCREEN.up)
  const keys = legends()
  kept.push(keys)
  const caps = put(new THREE.PlaneGeometry(2.66, 1.08).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: keys, color: "#8f9aa0", transparent: true, depthWrite: false }), { into: machine, casts: false })
  caps.position.set(0, LAPTOP.high - 0.0025, -0.33)
  caps.receiveShadow = false

  // What copies the finished picture for the screen.
  const copier = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "in vec3 position; out vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: COPY, uniforms: { uFrom: { value: null }, uExposure: { value: 1.08 } }, depthTest: false, depthWrite: false }))
  copier.frustumCulled = false
  keep(copier.geometry)
  keep(copier.material)
  const copyScene = new THREE.Scene().add(copier)
  const eye = new THREE.Camera()

  return {
    group, pen, stands, lid, glow, over, pen4, words, copyScene,
    copy(renderer, from) {
      copier.material.uniforms.uFrom.value = from.texture
      const before = renderer.getRenderTarget()
      const shadows = renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate = false
      renderer.setRenderTarget(seen)
      renderer.render(copyScene, eye)
      renderer.setRenderTarget(before)
      renderer.shadowMap.needsUpdate = shadows
    },
    dispose() {
      for (const thing of kept) thing.dispose()
    },
  }
}

export default function Desk({ lite }) {
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)
  const [desk, setDesk] = useState(null)
  // In an effect and not in a memo: strict mode makes a memo twice, and its pictures are drawn once.
  useLayoutEffect(() => {
    const next = makeDesk(gl, lite)
    setDesk(next)
    return () => next.dispose()
  }, [gl, lite])
  useEffect(() => {
    // Glass and steam are left out of what the walnut gives back: only the visitor's own eye sees them.
    camera.layers.enable(1)
  }, [camera])
  const scene = useThree((state) => state.scene)
  useEffect(() => {
    // The lamp's light is wide, so its shadows are drawn finer than the scene's own.
    scene.traverse((thing) => {
      if (!thing.isSpotLight || !thing.castShadow) return
      thing.shadow.mapSize.set(2360, 2360)
      thing.shadow.map?.dispose()
      thing.shadow.map = null
    })
  }, [scene])
  useEffect(() => {
    if (!desk) return undefined
    const after = (state) => PICTURE.target && desk.copy(state.gl, PICTURE.target)
    PICTURE.after = after
    const built = buildAhead(desk.copyScene)
    return () => {
      if (PICTURE.after === after) PICTURE.after = null
      built()
    }
  }, [desk])

  useFrame((state, delta) => {
    if (!desk) return
    const ride = getRide()
    const home = ride.journey?.id !== "about"
    const share = home ? writtenAt(ride.t) : 1
    const { long } = sentence()
    // The wet runs back from the nib, and when the pen stands still it goes on drying.
    const wet = desk.pen4.value
    const least = share - (TAIL * 0.3) / long
    wet.x = share
    wet.y = Math.min(least, Math.max(wet.y, share - TAIL / long) + (ride.still ? 0 : Math.min(delta, 0.1) * 0.0016))
    wet.z = Math.max(0.0001, (share - wet.y) * 0.55)
    // Done, the pen is lifted off the paper and held there.
    const up = home ? smooth(2.92, 3.1, ride.t) : 1
    const [x, y, z] = nibAt(share)
    desk.pen.position.set(x + 0.05 * up, y + 0.002 + 0.16 * up, z - 0.03 * up)
    stand(desk.pen, PEN.rise + 0.1 * up + 0.03 * Math.sin(share * 40), PEN.way + 0.05 * Math.sin(share * 23))
    desk.stands.uNib.value.copy(desk.pen.position)
    desk.stands.uUp.value.copy(Y)
    const open = home ? liftedAt(ride.t) : 1
    desk.lid.rotation.x = -LAPTOP.open * open
    desk.glow.value = smooth(0.25, 0.8, open)
    BOUNCE.panel.colour.value[SCREEN_PANEL]?.set(0.62, 0.8, 0.92).multiplyScalar(0.9 * desk.glow.value)
    const key = ride.journey?.beats?.[Math.min(ride.journey.beats.length - 1, Math.floor(ride.t))]?.key
    const copy = (home ? HOME_COPY : ABOUT_COPY)[key]
    // Its words come and go on the screen as they do on the page.
    const shown = document.querySelector(`[data-journey-beat="${key}"]`)?.dataset.words === "up" ? 1 : 0
    desk.over.value += (shown - desk.over.value) * (ride.still ? 1 : 1 - Math.exp(-6 * Math.min(delta, 0.1)))
    // Held still, the scene is drawn twice a second, and a screen in a screen in a screen would be
    // seconds in filling: after a cut the next few pictures are asked for at once.
    if (desk.last !== key + shown) [desk.last, desk.owed] = [key + shown, 8]
    if (ride.still && desk.owed-- > 0) ride.t += 1e-7
    if (copy) desk.words.show(Array.isArray(copy) ? { title: copy[0], words: copy[1] } : { title: copy.title, words: copy.lede, first: true })
  }, -3)

  return desk && <primitive object={desk.group} />
}
