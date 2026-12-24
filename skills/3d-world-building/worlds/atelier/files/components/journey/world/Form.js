"use client"

import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { NOISE, added } from "./added"
import { CUT } from "./cut.data"
import { createMaterial } from "./style"
import { whole } from "./surfaces"
import { facing, finer } from "./tailoring"
import { BODY, FORM } from "./world"

// The form the coat is made on: linen over a padded body, cut in eight panels with a cord in each
// seam. It is drawn here and not with the room, since it has to know about the coat: how much of the
// room each place on it sees with the cloth closed round it, and with it thrown open, was worked out
// along with the coat (cut.data.js).
const [DOWN, ROUND] = [61, 97] // points, from the neck down and round from the middle of the back
const SEAMS = [0, 11, 24, 37, 48, 59, 72, 85, 96]
const LINEN = "#d4cdb7"
const CORD = "#8a7650"

const VERTEX = /* glsl */ `
  attribute vec3 aLinen;
  attribute vec2 aSees;
`
const PASS = /* glsl */ `
  varying vec3 vLinen; // on its panel: across from the middle, down, and half its width here
  varying vec2 vSees; // of the room: with the coat closed, and thrown open
`
const WEAVE = /* glsl */ `
  {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    float dot1 = max(length(px), length(py)); // metres to a dot of the screen
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    float area = dot(px, qx);
    area = abs(area) < 1e-12 ? 1e-12 : area;
    vec3 u = (qx * dFdx(vLinen.x) + qy * dFdy(vLinen.x)) / area, v = (qx * dFdx(vLinen.y) + qy * dFdy(vLinen.y)) / area;
    u /= max(length(u), 0.7);
    v /= max(length(v), 0.7);
    // A plain weave of flax, no two threads alike, and each thicker here and thinner there.
    const float THREAD = 0.00115;
    vec2 p = vLinen.xy + 3.0, q = p / THREAD;
    vec2 cell = floor(q), turn = 6.2831853 * q;
    float seen = 1.0 - smoothstep(0.14, 0.36, dot1 / THREAD), wide = 1.0 - smoothstep(0.0012, 0.004, dot1);
    float down = coatNoise(vec2(cell.x * 5.3, p.y * 38.0)) * 0.6 + coatHash(vec2(cell.x, 7.0)) * 0.4;
    float across = coatNoise(vec2(p.x * 38.0 + 60.0, cell.y * 5.3)) * 0.6 + coatHash(vec2(cell.y, 9.0)) * 0.4;
    float over = 0.5 + 0.5 * clamp(1.8 * cos(0.5 * turn.x) * cos(0.5 * turn.y), -1.0, 1.0);
    vec2 bump = sin(turn) * mix(vec2(0.3, 1.0), vec2(1.0, 0.3), over);
    vec2 beside = 0.5 + 0.5 * cos(turn);
    float gap = max(beside.x * beside.x, beside.y * beside.y);
    float thread = mix(across, down, over);
    float slubs = coatNoise(vec2(p.x * 460.0, p.y * 16.0)) + coatNoise(vec2(p.x * 16.0, p.y * 460.0));
    diffuseColor.rgb *= 1.0 + seen * (0.34 * (thread - 0.5) - 0.3 * gap + 0.15) + wide * 0.13 * (slubs - 1.0) + 0.05 * (coatNoise(p * 21.0) - 0.5);
    normal = normalize(normal + (u * bump.x + v * bump.y) * 0.2 * seen);
    // The seam, and its cord.
    float side = sign(vLinen.x), off = vLinen.z - abs(vLinen.x);
    float cord = off / 0.0017, soft = max(dot1 / 0.0034, 0.05);
    float on = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, cord);
    float drawn = max(off - 0.0017, 0.0);
    normal = normalize(normal + u * side * (0.32 * exp(-drawn * drawn / 0.000028) * (1.0 - on) - 0.95 * min(cord, 1.0) * on));
    diffuseColor.rgb *= 1.0 - 0.42 * exp(-drawn / 0.0014) * (1.0 - on);
    diffuseColor.rgb = mix(diffuseColor.rgb, uCordage * (1.0 + 0.16 * cos(6.2831853 * (vLinen.y + off * 0.8) / 0.0016) * seen), on);
  }
`
const LIGHT = /* glsl */ `
  {
    float sees = mix(mix(1.0, vSees.x, uShut), vSees.y, uOpen);
    // What light there is in there has come off the wool, or off the silk.
    vec3 off = mix(vec3(1.0), mix(vec3(0.7, 0.95, 0.82), vec3(1.2, 0.95, 0.55), uOpen), 1.0 - sees);
    reflectedLight.indirectDiffuse *= sees * off;
    reflectedLight.indirectSpecular *= sees * off;
  }
`

function formGeometry(told) {
  const rings = BODY.flatMap(([half, y, front, yFront, rear, yRear]) => Array.from({ length: ROUND }, (_, col) => {
    const a = (col / (ROUND - 1) - 0.5) * Math.PI * 2
    const [s, c] = [Math.sin(a), Math.cos(a)]
    return [half * s, y + ((c > 0 ? yFront : yRear) - y) * c * c, (c > 0 ? front : rear) * c]
  }))
  const sheet = [0, 1, 2].map((axis) => finer(Float32Array.from(rings, (point) => point[axis]), BODY.length, ROUND, DOWN, ROUND))
  const normals = facing(sheet, DOWN, ROUND, -1)
  const [shut, open] = told.map((list) => finer(list, ...CUT.form, DOWN, ROUND))
  const step = (a, b) => Math.hypot(sheet[0][a] - sheet[0][b], sheet[1][a] - sheet[1][b], sheet[2][a] - sheet[2][b])
  const [points, faces, linen, sees, index] = [[], [], [], [], []]
  SEAMS.slice(1).forEach((to, panel) => {
    const from = SEAMS[panel]
    const middle = Math.round((from + to) / 2)
    const wide = to - from + 1
    const first = points.length / 3
    let down = 0
    for (let row = 0; row < DOWN; row++) {
      if (row) down += step(row * ROUND + middle, (row - 1) * ROUND + middle)
      const run = [0]
      for (let col = from + 1; col <= to; col++) run.push(run.at(-1) + step(row * ROUND + col, row * ROUND + col - 1))
      const half = run.at(-1) / 2
      run.forEach((along, i) => {
        const at = row * ROUND + from + i
        points.push(sheet[0][at], sheet[1][at], sheet[2][at])
        faces.push(normals[at * 3], normals[at * 3 + 1], normals[at * 3 + 2])
        linen.push(along - half, down, half)
        sees.push(Math.min(1, Math.max(0, shut[at])), Math.min(1, Math.max(0, open[at])))
        const [a, b] = [first + row * wide + i, first + (row - 1) * wide + i]
        if (row && i) index.push(a, b, b - 1, a, b - 1, a - 1)
      })
    }
  })
  const geometry = new THREE.BufferGeometry()
  for (const [name, list, size] of [["position", points, 3], ["normal", faces, 3], ["color", points.map(() => 1), 3], ["aLinen", linen, 3], ["aSees", sees, 2]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size))
  geometry.setIndex(index)
  return whole(geometry)
}

const formMaterial = (uniforms) => {
  const own = createMaterial("matte")
  own.color.set(LINEN)
  return added(own, { uShut: uniforms.uShut, uOpen: uniforms.uOpen, uCordage: { value: new THREE.Color(CORD) } }, "atelier-form", (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX}\n${PASS}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLinen = aLinen;\n  vSees = aSees;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${PASS}\n  uniform float uShut;\n  uniform float uOpen;\n  uniform vec3 uCordage;\n${NOISE}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${WEAVE}`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${LIGHT}`)
  })
}

// sees: the two lists of it; uniforms: uShut and uOpen, how far the coat is closed, and how far open.
export default function Form({ sees, uniforms }) {
  const [geometry, material] = useMemo(() => [formGeometry(sees), formMaterial(uniforms)], [sees, uniforms])
  useEffect(() => () => [geometry, material].forEach((thing) => thing.dispose()), [geometry, material])
  return <mesh geometry={geometry} material={material} position={FORM.at} rotation-y={FORM.turn} castShadow receiveShadow />
}
