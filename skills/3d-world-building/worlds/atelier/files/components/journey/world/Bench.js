"use client"

import { useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import Sketch from "./Sketch"
import { added } from "./added"
import { createMaterial } from "./style"
import { whole } from "./surfaces"
import { BOARDS, TABLE, TOOLS } from "./world"

// The tailor's table and what lies loose on it: the shears, the chalk and the tape, put down where the
// page's words are not (TOOLS in world.js), which on a phone is another place.
//
// Oak: the floor, and the top of the table, which fills the first picture. A pattern that
// repeats would show on either, so every board (world.js lists them) is cut from a log of its own.
// Its rings are the log's, met by the saw at a slant, so they run straight at the edges of a board and
// in long arches where it passed near the heart; oak's pores lie along the early wood of each ring.
// Then what years of work leave: cuts, the dust of chalk, and a polish where the cloth is drawn across.

const PASS = "varying vec3 vBoard;\n  varying vec2 vBench;"
const HEAD = /* glsl */ `
  ${PASS}
  uint benchMix(uint n) { n = (n ^ (n >> 15u)) * 2246822519u; n = (n ^ (n >> 13u)) * 3266489917u; return n ^ (n >> 16u); }
  uint benchCell(vec2 cell, uint salt) { uvec2 u = uvec2(ivec2(cell) + 65536); return benchMix(u.x * 1597334677u ^ u.y * 3812015801u ^ salt * 2798796415u); }
  float benchHash(vec2 cell, uint salt) { return float(benchCell(cell, salt) & 65535u) / 65535.0; }
  vec4 benchFour(vec2 cell, uint salt) { uint n = benchCell(cell, salt); uint m = benchMix(n + 77u); return vec4(n & 65535u, n >> 16u, m & 65535u, m >> 16u) / 65535.0; }
  float benchNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(benchHash(i, 1u), benchHash(i + vec2(1, 0), 1u), f.x), mix(benchHash(i + vec2(0, 1), 1u), benchHash(i + vec2(1), 1u), f.x), f.y);
  }
  // Cuts, scattered: one to a square of the table, some long and some short.
  float benchCuts(vec2 at, float size, uint salt, float wide, float many, float px) {
    vec2 here = floor(at / size);
    float most = 0.0;
    for (int i = 0; i < 9; i++) {
      vec2 cell = here + vec2(i % 3 - 1, i / 3 - 1);
      vec4 own = benchFour(cell, salt);
      vec4 more = benchFour(cell, salt + 7u);
      if (more.x > many) continue;
      float angle = own.z * 6.2831853;
      vec2 way = vec2(cos(angle), sin(angle));
      vec2 off = at - (cell + own.xy) * size;
      float along = abs(dot(off, way)), across = abs(dot(off, vec2(-way.y, way.x)) + 0.02 * dot(off, way) * dot(off, way) / size);
      float reach = size * (0.2 + 0.75 * own.w * own.w);
      float w = wide * (0.5 + more.y);
      most = max(most, (1.0 - smoothstep(w, w + px, across)) * (1.0 - smoothstep(reach * 0.75, reach, along)) * min(1.0, 2.0 * w / px) * (0.35 + 0.65 * more.z));
    }
    return most;
  }
`
const OAK = /* glsl */ `
  {
    float px = max(length(dFdx(vBoard.xy)), length(dFdy(vBoard.xy)));
    float board = floor(vBoard.z + 0.5); // (carried across the board it is never quite whole)
    vec4 log1 = benchFour(vec2(board, 3.0), 11u), log2 = benchFour(vec2(board, 5.0), 12u);
    vec2 p = vec2(vBoard.x + log1.x * 9.0, vBoard.y);
    float bend = (benchNoise(vec2(p.x * 1.1, p.y * 4.0) + log1.yz * 40.0) - 0.5) * 0.05 + (benchNoise(vec2(p.x * 4.2, p.y * 17.0) + log1.zy * 40.0) - 0.5) * 0.008;
    float under = 0.012 + 0.07 * log2.x + (benchNoise(vec2(p.x * 0.85, log1.w * 50.0)) - 0.5) * 0.09 + (p.x - 4.0) * 0.012 * (log2.y - 0.5);
    float from = p.y - (log2.z - 0.5) * 0.24 + bend;
    float rings = length(vec2(from, under)) / 0.0062;
    float ring = fract(rings);
    float steep = length(vec2(dFdx(rings), dFdy(rings))); // rings to a dot
    float seen = 1.0 - smoothstep(0.3, 0.75, steep);
    float early = smoothstep(0.0, 0.1, ring) * (1.0 - smoothstep(0.16, 0.62, ring));
    early = mix(0.3, early, seen);
    float own = mix(0.5, benchHash(vec2(floor(rings), board), 21u), seen); // no two years alike
    // Pores: short dark lines, crowded in the early wood.
    vec2 cell = vec2(p.x / 0.0065, p.y / 0.0007);
    cell.x += benchHash(vec2(floor(cell.y), board), 31u) * 9.0;
    float pore = step(mix(0.93, 0.34, early), benchHash(floor(cell), 32u)) * smoothstep(0.0, 0.25, fract(cell.x)) * (1.0 - smoothstep(0.6, 1.0, fract(cell.x)));
    pore = mix(pore, 0.12 + 0.3 * early, smoothstep(0.0003, 0.0009, px));
    float fibre = mix(benchNoise(vec2(p.x * 9.0, p.y * 420.0)), 0.5, smoothstep(0.0004, 0.0012, px)) * 0.5 + mix(benchNoise(vec2(p.x * 7.0, p.y * 150.0)), 0.5, smoothstep(0.0016, 0.0036, px)) * 0.5;
    float broad = benchNoise(vec2(p.x * 1.7, p.y * 8.0) + 9.0);
    float ground = step(100.0, board); // the floor is scrubbed, and paler
    vec3 pale = mix(vec3(0.45, 0.288, 0.116), vec3(0.43, 0.318, 0.185), ground), dark = mix(vec3(0.165, 0.082, 0.027), vec3(0.215, 0.139, 0.068), ground);
    vec3 oak = mix(pale, dark, clamp(0.62 * early * (0.55 + 0.9 * own) + 0.24 * (broad - 0.5) + 0.2 * (0.5 - fibre) + 0.5 * pore * (1.0 - 0.5 * early), 0.0, 1.0));
    oak *= mix(0.78, 1.14, log2.w) * mix(vec3(1.0, 0.97, 0.9), vec3(1.0, 1.02, 1.08), log1.w);
    // What it has been through.
    float cuts = benchCuts(vBench, 0.19, 41u, 0.00032, 0.75, px), nicks = benchCuts(vBench, 0.06, 43u, 0.00024, 0.45, px);
    float stain = smoothstep(0.55, 0.85, benchNoise(vBench * 2.1 + 3.0) * 0.6 + benchNoise(vBench * 7.0) * 0.4);
    oak *= 1.0 - 0.14 * stain;
    oak = mix(oak, dark * 0.62, max(cuts, 0.7 * nicks) * 0.55);
    float worn = exp(-dot(vBench - vec2(${(TABLE.lay[0] - TABLE.at[0]).toFixed(3)}, 0.0), (vBench - vec2(${(TABLE.lay[0] - TABLE.at[0]).toFixed(3)}, 0.0)) * vec2(0.8, 2.2)));
    worn *= 1.0 - ground;
    oak = mix(oak, oak * 1.06 + 0.02, worn);
    float dust = smoothstep(0.5, 0.9, benchNoise(vBench * 4.3 + 21.0) * 0.5 + benchNoise(vBench * 11.0 + 7.0) * 0.32 + benchNoise(vBench * 31.0) * 0.18);
    oak = mix(oak, vec3(0.74, 0.7, 0.62), dust * mix(0.07, 0.08, ground));
    diffuseColor.rgb = oak;
    roughnessFactor = clamp(mix(0.56, 0.42, worn) + 0.14 * early + 0.2 * dust + 0.12 * cuts, 0.05, 1.0);
  }
`

function topGeometry() {
  const [points, boards, corners] = [[], [], []]
  BOARDS.forEach(({ at: [x, y, z], size: [wide, deep], turned, floor }, board) => {
    const first = points.length / 3
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      points.push(x + (i * wide) / 2, y, z + (j * deep) / 2)
      boards.push(...(turned ? [(j * deep) / 2, (i * wide) / 2] : [(i * wide) / 2, (j * deep) / 2]), board % 97 + (floor ? 100 : 0))
    }
    corners.push(first, first + 2, first + 1, first, first + 3, first + 2)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(points.map(() => 1), 3))
  geometry.setAttribute("aBoard", new THREE.Float32BufferAttribute(boards, 3))
  geometry.setIndex(corners)
  return whole(geometry)
}

const topMaterial = () => added(createMaterial("matte"), {}, "atelier-bench", (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\nattribute vec3 aBoard;\n${PASS}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n  vBoard = aBoard;\n  vBench = position.xz - vec2(${TABLE.at[0].toFixed(3)}, ${TABLE.at[2].toFixed(3)});`)
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${HEAD}`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${OAK}`)
    // (Oiled long ago: looked at toward the window it keeps its colour under a soft shine.)
    .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n  reflectedLight.directSpecular *= 0.4;")
})

export default function Bench() {
  const phone = useThree(({ size }) => size.width <= size.height)
  const [geometry, oak, plain] = useMemo(() => {
    for (const { geometry } of TOOLS) whole(geometry)
    return [topGeometry(), topMaterial(), createMaterial("matte")]
  }, [])
  useEffect(() => () => [geometry, oak, plain].forEach((thing) => thing.dispose()), [geometry, oak, plain])
  return (
    <>
      <mesh geometry={geometry} material={oak} receiveShadow />
      {TOOLS.map(({ geometry, at, tall }, index) => {
        const [x, z] = phone ? tall : at
        return <mesh key={index} geometry={geometry} material={plain} position={[TABLE.lay[0] + x, TABLE.top, TABLE.lay[1] + z]} castShadow receiveShadow />
      })}
      <Sketch phone={phone} />
    </>
  )
}
