"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { createBuilder } from "./build"
import { buildAhead } from "./once"
import { PANELS, REST, SHADE, SHEET, TAB, createPaper } from "./pleats"
import { poseTrack } from "./pose"
import { createMaterial } from "./style"
import { SURFACES } from "./surface"
import { whole } from "./surfaces"
import { BULB, HOLDER, PAPER, PLACES, RING, ROOM, ROUND, WINDOW } from "./world"

// The sheet, and the light that comes out of it. pleats.js says where every panel is; here it is
// drawn as paper and lit as a lampshade is. It stands where the page's journey says (`poses.sheet`:
// pleats.js REST has the names), with one number more, `lamp`: how far the bulb is turned up.
//
// Four things a plain material would not give, all worked out at each point of the paper:
//   the stock    its long fibres, which catch a little light and stop a little when it is lit;
//   the creases  pressed lines while it lies flat, and rounded, bright edges once it is folded;
//   the folds    a panel stands in the shadow of the one across the fold, and is lit by it;
//   the lamp     light through one thickness of paper, stronger where the panel faces the bulb,
//                warmer in the folds, weaker where the ends overlap and where the ring stands.
//
// What the bulb throws on the room is one sum (LET_OUT): how much light gets out of the shade each
// way it can go, over the rim, under it and through its pleats, which are the rays in it. The wall
// and the ceiling work it out for themselves; for the table and what stands on it, it is a picture
// in front of a lamp. Once lit, the shade swings very slowly on its ring in the warm air, and the
// rays go round with it.

const { wide, high, crease, corner, lean } = SHEET
const APART = (wide * high) / crease // from one crease to the next, straight across
const number = (value) => Number(value).toFixed(5)

const VERTEX = /* glsl */ `
  attribute vec4 aSheet;
  attribute vec3 aLeft;
  attribute vec3 aRight;
  attribute vec3 aOther;
  varying vec4 vSheet;
  varying vec3 vPanel;
  varying vec3 vLeft;
  varying vec3 vRight;
  varying vec3 vOther;
  uniform vec3 uSunWay;
`
const HEAD = (lite) => /* glsl */ `
  varying vec4 vSheet; // across its panel, up it, which panel, which side
  varying vec3 vPanel; // the way this panel faces, and those it is joined to
  varying vec3 vLeft;
  varying vec3 vRight;
  varying vec3 vOther;
  uniform vec3 uBulb;
  uniform vec3 uLamp;
  float fibre; // how much of a fibre lies here
  float foldDip; // how far into a crease that folds in, and
  float foldTop; // onto one that stands up
  float foldShut; // how much of what can be seen from here is the panel across the fold
  float foldSun; // how much of the sun gets past that panel
  float foldLit; // and how much of the sun comes back off it
  // How near a crease: 1 on it and 0 at its edge, and how much of it shows from here.
  vec2 foldNear(float off, float reach, float px) {
    float seen = max(reach, px * 1.4);
    return vec2(1.0 - clamp(off / seen, 0.0, 1.0), reach / seen);
  }
  // How much of what is seen from x across a panel is the first part, to y, of the one that meets
  // it at a fold; c is the cosine between them.
  float foldSees(float x, float c, float y) {
    return 0.5 + 0.5 * (y * c - x) / sqrt(max(x * x + y * y - 2.0 * x * y * c, 0.0004));
  }
  // Long fibres, strewn: a few in every square of the sheet, each a little bent. (The dice are whole
  // numbers, as surfaces.js throws them, so they fall the same on every machine.)
  uvec3 fibreDice(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  float fibres(vec2 at, float px) {
    float sum = 0.0;
    for (int one = 0; one < ${lite ? 9 : 27}; one++) {
      float size = 0.26 - 0.07 * float(one / 9);
      vec2 p = at / size + 17.3 * float(one / 9);
      vec2 home = floor(p) + vec2(one % 3, one / 3 % 3) - 1.0;
      uvec3 dice = fibreDice(uvec3(ivec3(home, one / 9) + 6100));
      vec3 seed = vec3(dice >> 16u) / 65535.0;
      vec3 kind = vec3(dice & 65535u) / 65535.0; // how it bends, how long it is, how much it shows
      vec2 to = p - home - seed.xy;
      float turn = seed.z * 6.2832;
      to = vec2(cos(turn) * to.x + sin(turn) * to.y, cos(turn) * to.y - sin(turn) * to.x);
      float off = abs(to.y - (kind.x - 0.5) * to.x * to.x - (seed.x - 0.5) * 0.5 * to.x * to.x * to.x * 4.0) * size;
      float tip = 0.22 + 0.45 * kind.y;
      float thin = 0.0009 + 0.0011 * kind.z;
      sum += (0.25 + 0.75 * kind.z * kind.z) * (1.0 - smoothstep(tip * 0.5, tip, abs(to.x))) * (1.0 - smoothstep(thin, thin + px, off)) * min(1.0, 2.0 * thin / px);
    }
    return min(sum, 1.0);
  }
`
const NORMAL = /* glsl */ `
  vec2 paperAt = vec2((floor(vSheet.z + 0.5) + vSheet.x) * ${number(wide)} + vSheet.y * ${number(lean)}, vSheet.y * ${number(high)});
  float paperPx = max(length(dFdx(paperAt)), length(dFdy(paperAt)));
  vec2 slope = vec2(dFdx(vSheet.x), dFdy(vSheet.x)), slopeV = vec2(dFdx(vSheet.y), dFdy(vSheet.y));
  vec3 paperX = dFdx(-vViewPosition), paperY = dFdy(-vViewPosition);
  fibre = foldDip = foldTop = foldShut = foldLit = 0.0;
  foldSun = 1.0;
  vec3 facing = normalize(vPanel);
  if (abs(vSheet.w) > 0.5) {
    fibre = fibres(paperAt, paperPx);
    diffuseColor.rgb *= 1.0 - fibre * vec3(0.1, 0.12, 0.16);
    bool foldIn = (mod(floor(vSheet.z + 2.5), 2.0) < 0.5) == (vSheet.w > 0.0); // the crease on its left folds in
    vec3 paperU = cross(paperY, normal), paperV = cross(normal, paperX);
    vec3 across = normalize(paperU * slope.x + paperV * slope.y);
    vec3 slant = normalize(paperU * (slope.x - slopeV.x) + paperV * (slope.y - slopeV.y));
    float px = (abs(slope.x) + abs(slope.y)) * ${number(APART)};
    vec3 flat0 = normal;
    float into = foldIn ? 1.0 : -1.0;
    vec2 near = foldNear(vSheet.x * ${number(APART)}, 0.016, px);
    float bend = pow(near.x, 0.75) * near.y;
    normal = mix(normal, normalize(flat0 + normalize((viewMatrix * vec4(vLeft, 0.0)).xyz)), bend);
    normal -= across * into * 0.9 * near.x * (1.0 - near.x) * near.y;
    foldDip += foldIn ? bend : 0.0;
    foldTop += foldIn ? 0.0 : bend;
    // (Where the sheet simply ends there is no crease.)
    near = foldNear((1.0 - vSheet.x) * ${number(APART)}, 0.016, px) * step(dot(vPanel, vRight), 0.99995);
    bend = pow(near.x, 0.75) * near.y;
    normal = mix(normal, normalize(flat0 + normalize((viewMatrix * vec4(vRight, 0.0)).xyz)), bend);
    normal -= across * into * 0.9 * near.x * (1.0 - near.x) * near.y;
    foldDip += foldIn ? 0.0 : bend;
    foldTop += foldIn ? bend : 0.0;
    // Corner to corner: a softer line, standing up on the side that ends outside.
    float off = (vSheet.x - vSheet.y) * ${number((wide * high) / corner)};
    near = foldNear(abs(off), 0.009, px);
    bend = near.x * near.y;
    normal = mix(normal, normalize(flat0 + normalize((viewMatrix * vec4(vOther, 0.0)).xyz)), bend);
    normal += slant * sign(off) * vSheet.w * 0.5 * near.x * (1.0 - near.x) * near.y;
    foldTop += vSheet.w > 0.0 ? bend * 0.6 : 0.0;
    foldDip += vSheet.w > 0.0 ? 0.0 : bend * 0.6;
    normal = normalize(normal);

    // The panel across the fold, and what it does to the light. All of it is worked out here and not
    // read from the shadow map, so that every edge is as clean as the paper's own.
    vec3 facingWall = normalize(foldIn ? vLeft : vRight);
    vec3 fold = foldIn ? cross(facingWall, facing) : cross(facing, facingWall);
    if (dot(fold, fold) > 0.0004) {
      float foldX = foldIn ? vSheet.x : 1.0 - vSheet.x; // from the fold, across this panel
      fold = -normalize(fold) * vSheet.w; // from the foot of the crease to its head
      vec3 here = cross(facing, fold), there = cross(facingWall, fold);
      here *= sign(dot(here, facingWall));
      there *= sign(dot(there, facing));
      float c = dot(here, there), front = dot(facing, uSunWay), behind = -dot(facingWall, uSunWay);
      foldShut = foldSees(foldX, c, 1.0);
      // The sun on that panel, down to where this one's edge keeps it off; and off this one, there and back.
      float reach = c - dot(there, facing) * dot(here, uSunWay) / min(front, -0.0001);
      float dark = front < 0.0 ? 1.0 / max(reach, 1.0) : 0.0;
      foldLit = (foldShut - foldSees(foldX, c, dark)) * max(-behind, 0.0) + 0.4 * foldShut * max(front, 0.0);
      if (behind > 0.0) {
        // Toward the sun from here, until it comes to that panel: how far across it, and how far up.
        float far = foldX * ${number(APART)} * dot(facingWall, here) / behind;
        vec3 met = here * foldX * ${number(APART)} + far * uSunWay;
        float over = dot(met, there) * ${number(1 / APART)};
        float up = (vSheet.y * ${number(crease)} + into * foldX * ${number((wide * lean) / crease)} + dot(met, fold) + into * over * ${number((wide * lean) / crease)}) * ${number(1 / crease)};
        float ends = foldIn && vSheet.z < 0.5 ? ${number(TAB)} : 1.0;
        float blur = 0.012 + far * 0.09;
        vec2 edge = vec2(blur + fwidth(over), blur * 0.12 + fwidth(up));
        foldSun = 1.0 - smoothstep(-edge.x, edge.x, ends - over) * smoothstep(-edge.y, edge.y, up) * smoothstep(-edge.y, edge.y, 1.0 - up);
      }
    }
  }
`
const LIGHT = /* glsl */ `
  {
    // (White in a blue room goes mauve in its shadows. A photographer takes that out.)
    reflectedLight.indirectDiffuse *= vec3(0.88, 1.0, 0.95) * (1.0 - foldShut) / (1.0 - 0.7 * foldShut) * (1.0 - 0.3 * foldDip);
    // Warm off a sunlit panel, and cool where it has gone there and back.
    reflectedLight.indirectDiffuse += 0.75 * foldLit * mix(vec3(1.0, 0.97, 0.9), vec3(0.92, 0.98, 1.0), smoothstep(-0.1, 0.1, dot(facing, uSunWay))) * uSunColour * diffuseColor.rgb * RECIPROCAL_PI;
    reflectedLight.directDiffuse *= 1.0 - 0.18 * foldDip + 1.6 * foldTop;
    if (uLamp.r > 0.0001) {
      vec3 to = uBulb - journeyAt;
      float far = length(to);
      to /= far;
      float straight = dot(facing, to) / (far * far + 0.05);
      float cloud = textureLod(uSurfaces, vec3(vSurfUv * 0.55, floor(vSurf.x - 0.5)), 1.0).z;
      // The ring's shadow: sharp where the paper rests on it, soft where a pleat stands off.
      float off = length(journeyAt.xz - uBulb.xz);
      float ringAt = uBulb.y + (journeyAt.y - uBulb.y) * ${number(ROUND)} / max(off, 0.1);
      float soft = 0.02 + max(off - 0.6, 0.0) * 0.55;
      float ring = 1.0 - 0.5 * (0.02 / (0.006 + soft)) * exp(-pow((ringAt - ${number(RING)}) / soft, 2.0));
      // Where the ends overlap: how far in from the edge of the tab, whose corners are cut away.
      float under = vSheet.z < ${number(PANELS - 1.5)} ? 0.0 : min((vSheet.x - ${number(1 - TAB)}) * ${number(APART)}, (min(vSheet.y, 1.0 - vSheet.y) - 0.5 * (1.0 - vSheet.x)) * 0.2);
      // Straight from the bulb, and what has gone round inside: white paper sends most of it back,
      // so the far ends of the shade are lit less by the bulb than by the rest of it.
      if (vSheet.w > 0.5 || (vSheet.w > -0.5 && vSheet.z > -0.5)) {
        under = smoothstep(0.0, 0.004, under);
        float glow = (abs(straight) + 0.38) * (0.88 + 0.24 * cloud) * (1.0 + 0.25 * foldShut) * mix(1.0, 0.5, under) * ring * (1.0 - 0.4 * foldDip) * (1.0 - 0.12 * foldTop);
        glow /= 1.0 + 0.22 * glow;
        // Warmer where it is weaker, and where one panel lights another.
        float warm = clamp(0.86 - 0.52 * glow + 0.7 * foldShut + 0.35 * foldDip + 0.3 * under, 0.0, 1.0);
        totalEmissiveRadiance += uLamp * mix(vec3(1.0, 0.84, 0.58), vec3(1.0, 0.57, 0.21), warm) * (1.0 - fibre * vec3(0.2, 0.29, 0.4)) * glow * 0.05;
      } else {
        // (Behind the tab it is dark, but for what finds its way in under the edge.)
        float lit = (max(straight, 0.0) + 0.5) * ring * (1.0 - 0.25 * foldDip) * mix(1.0, 0.015, smoothstep(0.0, 0.05, under));
        float warm = clamp(1.0 - 0.75 * lit + 0.6 * foldShut, 0.0, 1.0);
        totalEmissiveRadiance += uLamp * mix(vec3(1.0, 0.89, 0.7), vec3(1.0, 0.69, 0.36), warm) * (1.0 - fibre * vec3(0.06, 0.1, 0.16)) * diffuseColor.rgb * lit * 0.13;
      }
    }
  }
`

// The steel, once the lamp is lit: inside the shade it has bright paper on every side but the open
// foot and head, and below it the lit mouth above.
const STEEL = /* glsl */ `
  if (uLamp.r > 0.0001) {
    vec3 seen = reflect(normalize(journeyAt - cameraPosition), inverseTransformDirection(normal, viewMatrix));
    float within = smoothstep(${number(PLACES.stands[1] - 0.05)}, ${number(PLACES.stands[1] + 0.25)}, journeyAt.y);
    float paper = mix(smoothstep(0.25, 0.95, seen.y) + 0.6 * exp(2.6 * min(journeyAt.y - ${number(PLACES.stands[1])}, 0.0)), 1.0 - smoothstep(0.35, 0.9, abs(seen.y)), within);
    totalEmissiveRadiance += uLamp * vec3(1.0, 0.76, 0.46) * diffuseColor.rgb * (0.006 + 0.034 * paper);
  }
`

// The shadow map is asked a little nearer the sun, past the next fold: it is for what stands
// further off (the window, the far side of the ring), and the folds see to themselves.
const SHADOWS = THREE.ShaderChunk.shadowmap_vertex.replace("shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias", "uSunWay * 0.36")

// How much of the bulb's light gets out of the shade one way: over the rim and under it, all of it;
// through the paper, a little, and less at every inner fold.
const LET_OUT = /* glsl */ `
  vec3 letOut(vec3 way, float turned) {
    float level = max(length(way.xz), 0.0001);
    float rise = way.y / level;
    float round = atan(way.x, way.z) - turned;
    float v = 0.5, near = 0.5, fold = 0.0;
    for (int i = 0; i < 5; i++) {
      float on = clamp(v, -0.1, 1.1);
      float lean = atan((2.0 * on - 1.0) * ${number(Math.tan(SHADE.twist / 2))});
      float waist = sqrt(max(0.1, 1.0 - 4.0 * on * (1.0 - on) * ${number(Math.sin(SHADE.twist / 2) ** 2)}));
      fold = fract((round - lean) * ${number(SHADE.pleats / (Math.PI * 2))});
      near = 1.0 - abs(fold * 2.0 - 1.0); // 0 at an inner crease, 1 at an outer one
      v = (${number(BULB[1] - PLACES.stands[1])} + rise * mix(${number(SHADE.inner)}, ${number(SHADE.outer)}, near) * waist) * ${number(1 / SHADE.height)};
    }
    // The bulb is as wide as a hand, so no edge of this is sharp.
    float open = clamp(smoothstep(0.965, 1.045, v) + 1.0 - smoothstep(-0.045, 0.035, v), 0.0, 1.0);
    float ray = mix(0.3, 1.0, smoothstep(0.0, 0.5, near)) * (0.98 - 0.12 * sin(fold * 6.28319));
    vec3 light = mix(vec3(1.0, 0.82, 0.68) * 0.6 * ray, vec3(1.0, 0.9, 0.82), open);
    // Straight down stands what holds the bulb.
    return light * mix(0.3, 1.0, smoothstep(0.03, 0.2, way.y < 0.0 ? -level / way.y : 1.0));
  }
`
// On the wall, the ceiling and the floor, at every point of them. (Under the table it is dark.)
const RAYS = /* glsl */ `
  if (uLamp.r > 0.0001 && journeyAt.y > -0.2) {
    vec3 from = journeyAt - uBulb;
    float far = dot(from, from);
    from *= inversesqrt(far);
    reflectedLight.directDiffuse += uLamp * 1.2 * letOut(from, uTurn) * max(-dot(from, inverseTransformDirection(normal, viewMatrix)), 0.0) / far * diffuseColor.rgb * RECIPROCAL_PI;
  }
`
// The window is a long way from the wall, and the shade not near it: shadows are softest there.
const FAR_SHADOW = /* glsl */ `
  float farShadow(sampler2DShadow map, vec2 size, float strength, float bias, float radius, vec4 at) {
    at.xyz /= at.w;
    vec2 edge = min(at.xy, 1.0 - at.xy);
    if (min(edge.x, edge.y) <= 0.0 || at.z + bias > 1.0) return 1.0;
    float sum = 0.0;
    ${Array.from({ length: 25 }, (_, one) => [(one % 5) - 2, Math.floor(one / 5) - 2]).map(([x, y]) => `sum += ${number((3 - Math.abs(x)) * (3 - Math.abs(y)))} * textureLod(map, vec3(at.xy + vec2(${number(x)}, ${number(y)}) * 1.4 / size, at.z + bias), 0.0);`).join("\n    ")}
    return mix(1.0, sum / 81.0, strength * smoothstep(0.0, 0.06, min(edge.x, edge.y)));
  }
`

// The world's own material, with something added to its shader.
function material(uniforms, name, change) {
  const own = createMaterial("matte")
  const [compile, key] = [own.onBeforeCompile, own.customProgramCacheKey]
  own.onBeforeCompile = (shader, gl) => {
    compile(shader, gl)
    Object.assign(shader.uniforms, uniforms)
    change(shader)
  }
  own.customProgramCacheKey = () => `${key()}-${name}`
  return own
}
const steelMaterial = (uniforms) => material(uniforms, "fold-steel", (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform vec3 uLamp;")
    .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${STEEL}`)
})
const roomMaterial = (uniforms) => {
  const own = material(uniforms, "fold-room", (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec3 uBulb;\nuniform vec3 uLamp;\nuniform float uTurn;\n${LET_OUT}${FAR_SHADOW}`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${RAYS}`)
      .replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n    directLight.color *= smoothstep(-0.5, -0.1, journeyAt.y);")
      .replace("getShadow( directionalShadowMap", "farShadow( directionalShadowMap")
      .replace("#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )", "#if 0")
  })
  // What the table gives back of the wall's foot is its inside.
  own.side = THREE.DoubleSide
  return own
}
const paperMaterial = (uniforms, lite) => Object.assign(material(uniforms, "fold", (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${VERTEX}`)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vSheet = aSheet;\n  vPanel = mat3(modelMatrix) * normal;\n  vLeft = mat3(modelMatrix) * aLeft;\n  vRight = mat3(modelMatrix) * aRight;\n  vOther = mat3(modelMatrix) * aOther;")
    .replace("#include <shadowmap_vertex>", SHADOWS)
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${HEAD(lite)}`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${NORMAL}`)
    .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${LIGHT}`)
    .replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n    directLight.color *= foldSun;")
    // The bulb's light on the paper is worked out above, and not by the lamps that light the room.
    .replace("#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )", "#if 0")
    .replace("#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )", "#if 0")
  // A panel seen exactly from its edge is thinner than a point of the screen, and a card can only
  // guess how far off it is: put back by its own slope, its bright inside stays behind the paper.
}), { polygonOffset: true, polygonOffsetFactor: 0.2 })

function paperGeometry(paper) {
  const geometry = new THREE.BufferGeometry()
  for (const [name, array] of Object.entries({ position: paper.position, normal: paper.normal, aLeft: paper.left, aRight: paper.right, aOther: paper.other })) {
    geometry.setAttribute(name, new THREE.BufferAttribute(array, 3).setUsage(THREE.DynamicDrawUsage))
  }
  geometry.setAttribute("aSheet", new THREE.BufferAttribute(paper.sheet, 4))
  // What it is made of, in the numbers a part from the builder carries.
  const b = createBuilder()
  b.box(1, 1, 1, { ...PAPER, edge: 0 })
  const sample = b.geometry().attributes
  for (const name of ["color", "aSurf", "aTone", "aWith"]) {
    const { array, itemSize, normalized } = sample[name]
    const list = new array.constructor(paper.count * itemSize)
    for (let at = 0; at < paper.count; at++) list.set(array.subarray(0, itemSize), at * itemSize)
    geometry.setAttribute(name, new THREE.BufferAttribute(list, itemSize, normalized))
  }
  const span = SURFACES.paper.span * PAPER.size
  geometry.setAttribute("aUv", new THREE.BufferAttribute(paper.flat.map((metres) => metres / span), 2))
  return whole(geometry)
}

// ---------------------------------------------------------------- the lamp over the table
// A lamp at the bulb that lights straight down, behind a picture of what the shade lets out.
function lampDown(gl, uniforms, lite) {
  const lamp = new THREE.SpotLight("#ffffff", 0, 0, 1.36, 0.05, 2)
  lamp.position.set(...BULB)
  lamp.target.position.set(BULB[0], 0, BULB[2])
  lamp.updateMatrixWorld()
  lamp.target.updateMatrixWorld()
  lamp.castShadow = !lite
  lamp.shadow.mapSize.set(600, 600) // (so few, its shadows are soft)
  // From outside the bulb itself. What is in its light never moves: its shadows are drawn once.
  lamp.shadow.camera.near = 0.3
  lamp.shadow.camera.far = 40
  lamp.shadow.bias = -0.0006
  lamp.shadow.normalBias = 0.03
  lamp.shadow.autoUpdate = false
  lamp.shadow.needsUpdate = true
  lamp.shadow.updateMatrices(lamp)
  const { camera } = lamp.shadow
  const fine = gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float")
  const size = lite ? 256 : 640
  const target = new THREE.WebGLRenderTarget(size, size, { type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false })
  lamp.map = target.texture
  const picture = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    vertexShader: "in vec3 position;\nout vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      precision highp float;
      in vec2 vUv;
      out vec4 outColor;
      uniform mat4 uBack;
      uniform float uTurn;
      ${LET_OUT}
      void main() {
        vec4 seen = uBack * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
        outColor = vec4(letOut(normalize(seen.xyz / seen.w), uTurn), 1.0);
      }
    `,
    // The way out from the bulb for each point of the picture: the lamp's own camera, turned but not moved.
    uniforms: { uTurn: uniforms.uTurn, uBack: { value: new THREE.Matrix4().makeRotationFromQuaternion(camera.getWorldQuaternion(new THREE.Quaternion())).multiply(camera.projectionMatrixInverse) } },
  })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), picture)
  sheet.frustumCulled = false
  const [scene, eye] = [new THREE.Scene().add(sheet), new THREE.Camera()]
  return {
    lamp,
    scene,
    draw() {
      const before = gl.getRenderTarget()
      gl.setRenderTarget(target)
      gl.render(scene, eye)
      gl.setRenderTarget(before)
    },
    dispose() {
      for (const thing of [target, lamp, picture, sheet.geometry]) thing.dispose()
    },
  }
}

const POWER = 30 // candela, turned all the way up
const WARM = "#ffd9a8"
const AXIS = new THREE.Vector3(PLACES.stands[0], 0, PLACES.stands[2])
const UP = new THREE.Vector3(0, 1, 0)

function make(gl, lite) {
  const paper = createPaper()
  const uniforms = { uBulb: { value: new THREE.Vector3(...BULB) }, uLamp: { value: new THREE.Vector3() }, uTurn: { value: 0 } }
  const down = lampDown(gl, uniforms, lite)
  // The shade is a lamp itself, as large as it is: its near side lights what stands in front of it,
  // and its left side the foot and the cord.
  const front = new THREE.PointLight(WARM, 0, 0, 2)
  front.position.set(AXIS.x + 0.35, 1.9, AXIS.z + 1.15)
  const side = new THREE.PointLight(WARM, 0, 3, 2)
  side.position.set(AXIS.x - 1, 1.3, AXIS.z + 0.75)
  return {
    paper, uniforms, down, front, side, tracks: new WeakMap(), pose: {}, was: "", turned: null,
    geometry: paperGeometry(paper), holder: whole(HOLDER), room: whole(ROOM),
    material: paperMaterial(uniforms, lite), steel: steelMaterial(uniforms), walls: roomMaterial(uniforms),
  }
}
const unmake = (made) => [made.geometry, made.material, made.steel, made.walls, made.down].forEach((thing) => thing.dispose())

export default function Paper({ lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  // In an effect and not in a memo, as the scene does it: what is drawn once and kept (the picture
  // before the lamp, its shadows) must be drawn into what stays.
  useLayoutEffect(() => {
    const next = make(gl, lite)
    const drop = buildAhead(next.down.scene)
    setMade(next)
    return () => {
      drop()
      unmake(next)
    }
  }, [gl, lite])
  return made && <Drawn made={made} />
}

function Drawn({ made }) {
  const gl = useThree((state) => state.gl)
  const mesh = useRef()

  useFrame((state) => {
    const ride = getRide()
    const { journey } = ride
    if (!journey) return
    if (!made.tracks.has(journey)) made.tracks.set(journey, poseTrack(journey.poses?.sheet, { ...REST, lamp: 0 }))
    const pose = made.tracks.get(journey)(ride.t, made.pose)
    const seconds = state.clock.elapsedTime
    made.uniforms.uLamp.value.setScalar(POWER * pose.lamp)
    made.down.lamp.intensity = 1.5 * POWER * pose.lamp
    made.front.intensity = 9 * pose.lamp
    made.side.intensity = 1.4 * pose.lamp

    // The warm air swings the whole shade on its ring, slowly, one way and the other.
    const swing = ride.still ? 0 : 0.6 * Math.sin((seconds * Math.PI) / 36) * pose.lamp
    mesh.current.rotation.y = swing
    mesh.current.position.copy(AXIS).applyAxisAngle(UP, swing).negate().add(AXIS)
    const turned = pose.turn + swing
    if (pose.lamp > 0 && turned !== made.turned) {
      made.turned = made.uniforms.uTurn.value = turned
      made.down.draw()
    }

    // The free corner stirs a little, as if someone had just gone by.
    const sway = pose.curl > 0.001 && !ride.still ? 0.07 * Math.sin(seconds * 0.8) + 0.045 * Math.sin(seconds * 1.37 + 1) : 0
    const now = `${journey.id} ${ride.t.toFixed(5)} ${sway.toFixed(4)}`
    if (now === made.was) return
    made.was = now
    made.paper.set(pose, PLACES, sway)
    for (const name of ["position", "normal", "aLeft", "aRight", "aOther"]) made.geometry.attributes[name].needsUpdate = true
    gl.shadowMap.needsUpdate = true
  }, -4)

  // The sun sees the paper and what it hangs on; the lamps inside look straight through both.
  const hide = (renderer, object, camera, shadowCamera, geometry) => geometry.setDrawRange(0, shadowCamera.isPerspectiveCamera ? 0 : Infinity)
  const show = (renderer, object, camera, shadowCamera, geometry) => geometry.setDrawRange(0, Infinity)

  return (
    <>
      <mesh ref={mesh} geometry={made.geometry} material={made.material} castShadow receiveShadow frustumCulled={false} onBeforeShadow={hide} onAfterShadow={show} />
      <mesh geometry={made.holder} material={made.steel} castShadow receiveShadow onBeforeShadow={hide} onAfterShadow={show} />
      <mesh geometry={made.room} material={made.walls} receiveShadow />
      <mesh geometry={WINDOW} castShadow frustumCulled={false} onBeforeShadow={hide} onAfterShadow={show}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <primitive object={made.down.lamp} />
      <primitive object={made.front} />
      <primitive object={made.side} />
    </>
  )
}
