"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { getRide } from "../store"
import { createBuilder } from "./build"
import { poseTrack } from "./pose"
import { FLAT, createSheet } from "./sheet"
import { inWorld } from "./style"
import { usedSurfaces } from "./surface"
import { whole } from "./surfaces"
import { DISC, HEAD, HIGH, LINES, RULES, SHEET, SMALL, cut, letterSolid } from "./type"
import { FACE, HUNG, LAMPS, PANES, ROLLER, SLAB } from "./world"

// What the press does: the ink on the letters, and the sheet that takes it. The journey says when
// (its `press`, below); type.js says what is printed, and the ink is laid on the same letters that
// are cut in the wood.
//
//   press: {
//     ink: [[t, { far: x, near: x, wet: 0..1 }]]   how far across the bed each pass of the brayer has
//                                                come, over the half away from the reader and the
//                                                near one
//     sheet: [[t, { ...a pose of sheet.js, at, printed, shown }]]
//     pressed: [[t, { z }]]                       how far the cylinder has come, the same way
//     light: [[t, { key }]]                       how bright the window is, 1 as world.js has it
//   }
const INK = "#bf2200"
const BLUE = "#0b48f0"
const COTTON = "#f1ece0"
// The dozen on the drying line, [type, disc]: each pair makes a third where they cross.
const PAIRS = [
  ["#0d6a46", "#ee4a14"], ["#23201d", "#e0310c"], ["#ee6a0c", "#0b7486"], ["#0f3fc0", "#f07c12"], ["#0b7486", "#e0310c"], ["#8a2c10", "#e0a010"], ["#e0310c", "#12a08e"], ["#0d6a46", "#f4c21c"], ["#0f3fc0", "#f4b414"],
  ["#bf2200", "#0b48f0"], ["#e8a40e", "#0b48f0"], ["#0b78b8", "#f6b90f"],
]

const patched = (material, name, patch) => {
  material.onBeforeCompile = patch
  material.customProgramCacheKey = () => name
  return inWorld(material, { reveal: false })
}
const into = (source, marks) => Object.entries(marks).reduce((text, [mark, code]) => text.replace(`#include <${mark}>`, `${code}\n#include <${mark}>`), source)

// ---------------------------------------------------------------- the ink on the type
function inkGeometry() {
  const b = createBuilder()
  const look = { is: "leather", size: 1.5, bump: 0.26, vary: 0, dark: 1, light: 1, rough: 0.3, color: INK }
  for (const { letters } of LINES) for (const placed of letters) if (placed.d) b.add(letterSolid(placed, 0.004, 0.0035, 14), { ...look, ...cut(HIGH - 0.001) })
  for (const placed of SMALL.flat()) if (placed.d) b.add(letterSolid(placed, 0.002, 0.0007, 4), { ...look, ...cut(HIGH - 0.001) })
  for (const [x, y, w, h] of RULES) b.box(w, 0.004, h, { ...look, at: [x, HIGH - 0.001, HEAD + y], edge: 0.002 })
  // And the film on the slab it comes from: straight where the roller's ends ran, ragged where it
  // was lifted off.
  const [across, along] = [SLAB.wide * 0.37, ROLLER.wide / 2 - 0.02]
  const end = (side) => Array.from({ length: 90 }, (_, k) => [side * (across + 0.035 * Math.sin(k * 0.31 + side) + 0.02 * Math.sin(k * 1.9) * Math.sin(k * 0.7 + side) + 0.012 * Math.sin(k * 4.7)), side * along * (k / 44.5 - 1)])
  b.extrude([...end(1), ...end(-1)], 0.004, { ...look, color: "#8f1a00", at: SLAB.at, edge: 0.001 })
  return b.geometry()
}
const inkMaterial = (uniforms) => patched(new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.09 }), "press-ink", (shader) => {
  Object.assign(shader.uniforms, uniforms)
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\n  varying vec2 vInkAt;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vInkAt = position.xz;")
  shader.fragmentShader = into(shader.fragmentShader, {
    common: "  varying vec2 vInkAt;\n  uniform vec3 uInk; // how far each pass has come, and how wet it lies",
    clipping_planes_fragment: "  if (vInkAt.x > (vInkAt.y < 0.5 ? uInk.x : uInk.y)) discard;",
    metalnessmap_fragment: "  roughnessFactor = mix(0.62, roughnessFactor, uInk.z);",
    // The film is not a mirror: the roller leaves it standing in fine points, and they catch the light.
    emissivemap_fragment: "  clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.75));",
  })
})

// ---------------------------------------------------------------- the window
// Sunlight as its panes cut it: how much gets through, each way out of the lamp (world.js, PANES).
function windowLight(panes, soft = 0.012) {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const past = (edge, at) => THREE.MathUtils.smoothstep(at, edge - soft, edge + soft)
  for (let at = 0; at < size * size; at++) {
    const [x, y] = [((at % size) + 0.5) / size, (Math.floor(at / size) + 0.5) / size]
    const open = Math.max(...panes.map(([x0, y0, x1, y1]) => past(x0, x) * (1 - past(x1, x)) * past(y0, y) * (1 - past(y1, y))))
    data.fill(open * 255, at * 4, at * 4 + 4)
  }
  const map = new THREE.DataTexture(data, size, size)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// ---------------------------------------------------------------- the paper
// What the sheet is printed with, drawn once from the letters' own outlines: red is the type, green
// the disc.
function drawPlate(lite) {
  const by = lite ? 300 : 480 // dots a metre
  const canvas = document.createElement("canvas")
  canvas.width = SHEET.wide * by
  canvas.height = Math.round(SHEET.high * by)
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = "lighter"
  const from = [canvas.width / 2, canvas.height / 2]
  ctx.fillStyle = "#f00"
  for (const { d, x, y, across, up } of [...LINES.flatMap((line) => line.letters), ...SMALL.flat()]) {
    if (!d) continue
    ctx.setTransform(across * by, 0, 0, -up * by, from[0] + x * by, from[1] - y * by)
    ctx.fill(new Path2D(d))
  }
  ctx.setTransform(by, 0, 0, -by, from[0], from[1])
  for (const [x, y, w, h] of RULES) ctx.fillRect(x - w / 2, y - h / 2, w, h)
  ctx.fillStyle = "#0f0"
  ctx.beginPath()
  ctx.arc(DISC.x, DISC.y, DISC.radius, 0, Math.PI * 2)
  ctx.fill()
  const plate = new THREE.CanvasTexture(canvas)
  plate.anisotropy = 8
  return plate
}

const PRINT_HEAD = /* glsl */ `
  uniform sampler2D uPlate;
  uniform vec3 uPress; // how much of the type is printed, where the cylinder has come to, wood's place among the surfaces
  uniform vec2 uDots;
  varying vec3 vPrint;
  varying vec3 vInk;
  varying vec3 vDisc;
  vec2 printed; // how much of each ink lies here
  float pressedIn(vec2 at, float lod) {
    vec4 plate = textureLod(uPlate, at, lod);
    return max(plate.r * (abs(vPrint.z) > 1.5 ? 1.0 : uPress.x), plate.g * 0.55);
  }
`
const PRINT_COLOUR = /* glsl */ `
  {
    vec2 at = vPrint.xy / vec2(${SHEET.wide.toFixed(3)}, ${SHEET.high.toFixed(3)}) + 0.5;
    // Handmade paper ends where the pulp thinned out at the deckle, not on a line: each side of each
    // sheet is a walk of its own through the grain of wood, slow, quick and fine.
    vec2 rim = 0.5 * vec2(${SHEET.wide.toFixed(3)}, ${SHEET.high.toFixed(3)}) - abs(vPrint.xy);
    bool side = rim.x < rim.y;
    float run = side ? vPrint.y : vPrint.x;
    float own = abs(vPrint.z) * 0.137 + (side ? 0.31 : 0.0) + 0.17 * sign(side ? vPrint.x : vPrint.y);
    float torn = min(rim.x, rim.y) - 0.034 * textureLod(uSurfaces, vec3(own, run * 0.13, uPress.z), 3.0).z - 0.02 * textureLod(uSurfaces, vec3(own * 3.0, run * 0.61, uPress.z), 2.0).z;
    diffuseColor.a = clamp(torn / max(fwidth(torn), 0.0001) + 0.5, 0.0, 1.0);
    if (diffuseColor.a <= 0.0) discard;
    vec4 plate = texture(uPlate, at);
    float front = step(0.5, vPrint.z);
    float type = vPrint.z > 1.5 ? 1.0 : uPress.x; // (those on the line, from 2 up, have been through the press)
    // Wood prints its own grain where the ink is thin, and rough paper leaves a little of itself bare.
    float grain = texture(uSurfaces, vec3(vPrint.x * 0.3 + 0.2, vPrint.y * 2.1 + vPrint.x * 0.12, uPress.z)).z;
    float worn = texture(uSurfaces, vec3(vPrint.xy * 0.23, uPress.z)).z;
    float fine = surfaceHere.z;
    printed = front * vec2(plate.r * type, plate.g) * vec2(mix(0.965, 1.0, smoothstep(0.1, 0.45, fine)), mix(mix(0.8, 0.97, worn), 1.0, smoothstep(0.05, 0.5, grain)) * mix(0.96, 1.0, fine));
    vec3 under = mix(vec3(1.0), vDisc, printed.y);
    vec3 over = mix(vec3(1.0), vInk, printed.x);
    diffuseColor.rgb *= max(under * over, 0.05 * (vInk + vDisc) * printed.x * printed.y);
  }
`
const PRINT_NORMAL = /* glsl */ `
  if (abs(vPrint.z) > 0.5) {
    vec2 at = vPrint.xy / vec2(${SHEET.wide.toFixed(3)}, ${SHEET.high.toFixed(3)}) + 0.5;
    vec2 wide = fwidth(at) * uDots;
    float lod = max(1.6, log2(max(max(wide.x, wide.y), 0.001)) + 0.6);
    vec2 off = exp2(lod) * 0.75 / uDots;
    vec2 slope = vec2(pressedIn(at + vec2(off.x, 0.0), lod) - pressedIn(at - vec2(off.x, 0.0), lod), pressedIn(at + vec2(0.0, off.y), lod) - pressedIn(at - vec2(0.0, off.y), lod));
    slope *= (vPrint.z > 0.0 ? 0.62 : 1.0) * (abs(vPrint.z) > 1.5 ? 1.0 : smoothstep(-0.12, 0.05, vPrint.y - uPress.y));
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 sx = dFdx(vPrint.xy), sy = dFdy(vPrint.xy);
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    vec3 along = qx * sx.x + qy * sy.x, up = qx * sx.y + qy * sy.y;
    float most = max(dot(along, along), dot(up, up));
    if (most > 0.0) normal = normalize(normal + (along * slope.x + up * slope.y) * inversesqrt(most) * sign(vPrint.z));
  }
`
// Paper is never quite still: the free end of a sheet stirs, the top of the one that is peeled and
// the foot of those that hang.
const PRINT_STIR = /* glsl */ `
  vPrint = aPrint;
  vInk = aInk;
  vDisc = aDisc;
  if (abs(aPrint.z) > 1.5) {
    float free = pow(0.5 - aPrint.y / ${SHEET.high.toFixed(3)}, 2.0);
    float beat = uStir * 0.7 + abs(aPrint.z) * 1.7;
    transformed += vec3(${Math.sin(FACE).toFixed(4)}, 0.0, ${Math.cos(FACE).toFixed(4)}) * free * (0.026 * sin(beat) + 0.016 * sin(beat * 1.37 + aPrint.x * 0.8));
  } else {
    transformed.z += 0.0018 * position.y * position.y * sin(uStir * 0.8 + position.x * 0.5);
  }
`
const paperMaterial = (uniforms) => patched(new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 0, alphaToCoverage: true }), "press-paper", (shader) => {
  Object.assign(shader.uniforms, uniforms)
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\n  uniform float uStir;\n  attribute vec3 aPrint;\n  attribute vec3 aInk;\n  attribute vec3 aDisc;\n  varying vec3 vPrint;\n  varying vec3 vInk;\n  varying vec3 vDisc;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${PRINT_STIR}`)
  shader.fragmentShader = into(shader.fragmentShader, {
    common: PRINT_HEAD,
    alphamap_fragment: PRINT_COLOUR,
    metalnessmap_fragment: "  roughnessFactor = mix(roughnessFactor, 0.5, max(printed.x, printed.y) * 0.8);",
    normal_fragment_maps: PRINT_NORMAL,
  })
})

// The numbers a part of the world carries for what it is made of, on a geometry made by hand.
function asPaper(geometry, count, print, { ink = INK, disc = BLUE, through = 0.3 } = {}) {
  const b = createBuilder()
  b.box(1, 1, 1, { is: "paper", size: 2.4, color: COTTON, through, bump: 0.55 })
  const sample = b.geometry().attributes
  for (const name of ["color", "aSurf", "aTone", "aWith"]) {
    const { array, itemSize, normalized } = sample[name]
    const list = new array.constructor(count * itemSize)
    for (let at = 0; at < count; at++) list.set(array.subarray(0, itemSize), at * itemSize)
    geometry.setAttribute(name, new THREE.BufferAttribute(list, itemSize, normalized))
  }
  const uv = new Float32Array(count * 2)
  for (let at = 0; at < count; at++) uv.set([print[at * 3] / 0.72, print[at * 3 + 1] / 0.72], at * 2)
  geometry.setAttribute("aUv", new THREE.BufferAttribute(uv, 2))
  geometry.setAttribute("aPrint", new THREE.BufferAttribute(print, 3))
  for (const [name, colour] of [["aInk", ink], ["aDisc", disc]]) {
    const { r, g, b: blue } = new THREE.Color(colour)
    const list = new Float32Array(count * 3)
    for (let at = 0; at < count; at++) list.set([r, g, blue], at * 3)
    geometry.setAttribute(name, new THREE.BufferAttribute(list, 3))
  }
  return whole(geometry)
}

// Prints on the line: pegged at the top, each curling its own way as it dries.
function hungPrints() {
  const { wide, high, thick } = SHEET
  const [across, along] = [28, 36]
  const row = across + 1
  const points = row * (along + 1)
  return mergeGeometries(HUNG.map(({ at, turn, curl, swing }, k) => {
    const middle = new THREE.PlaneGeometry(wide, high, across, along)
    const { position } = middle.attributes
    const print = new Float32Array(points * 6)
    const thin = []
    for (let p = 0; p < points; p++) {
      const [x, y] = [position.getX(p), position.getY(p)]
      const down = 0.5 - y / high // 0 at the pegs, 1 at the foot
      const bend = curl * (0.12 + 0.88 * THREE.MathUtils.smoothstep(down, 0, 0.45))
      const foot = Math.max(0, down - 0.7) ** 2 * (1.6 + Math.sin(k * 2.4 + x * 0.9))
      position.setXYZ(p, Math.sin(x * bend) / bend, y - high / 2, (1 - Math.cos(x * bend)) / bend + swing * down * high + foot)
      print.set([x, y, 2 + k], p * 3)
      print.set([x, y, -2 - k], (points + p) * 3)
      thin.push(Math.abs(x) > wide / 2 - 0.001 || Math.abs(y) > high / 2 - 0.001 ? 0.06 : 1)
    }
    middle.computeVertexNormals()
    const { normal } = middle.attributes
    const both = new THREE.BufferGeometry()
    const [place, facing] = [new Float32Array(points * 6), new Float32Array(points * 6)]
    for (let p = 0; p < points; p++) {
      const n = [normal.getX(p), normal.getY(p), normal.getZ(p)]
      for (const [side, start] of [[1, p], [-1, points + p]]) {
        place.set([position.getX(p), position.getY(p), position.getZ(p)].map((value, axis) => value + (n[axis] * side * thick * thin[p]) / 2), start * 3)
        facing.set(n.map((value) => value * side), start * 3)
      }
    }
    const face = [...middle.index.array]
    both.setAttribute("position", new THREE.BufferAttribute(place, 3))
    both.setAttribute("normal", new THREE.BufferAttribute(facing, 3))
    both.setIndex([...face, ...face.map((_, n) => points + face[n - (n % 3) + 2 - (n % 3)])])
    asPaper(both, points * 2, print, { ink: PAIRS[k][0], disc: PAIRS[k][1] })
    return both.applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(...at))
  }))
}

const REST = { ...FLAT, at: [0, 0, 0], printed: 0, shown: 0 }

function make(lite) {
  const plate = drawPlate(lite)
  const uniforms = {
    uInk: { value: new THREE.Vector3(9, 9, 1) },
    uPlate: { value: plate },
    uDots: { value: new THREE.Vector2(plate.image.width, plate.image.height) },
    uPress: { value: new THREE.Vector3(0, 9, Math.max(0, usedSurfaces().indexOf("wood"))) },
    uStir: { value: 0 },
  }
  const paper = createSheet({ ...SHEET, ...(lite ? { across: 40, along: 54 } : {}) })
  const sheet = new THREE.BufferGeometry()
  for (const name of ["position", "normal"]) sheet.setAttribute(name, new THREE.BufferAttribute(paper[name], 3).setUsage(THREE.DynamicDrawUsage))
  sheet.setIndex(paper.index)
  asPaper(sheet, paper.count, paper.print)
  return { uniforms, paper, sheet, ink: whole(inkGeometry()), hung: hungPrints(), wet: inkMaterial(uniforms), cotton: paperMaterial(uniforms), panes: PANES.map((panes) => windowLight(panes)), plate }
}
const unmake = ({ sheet, ink, hung, wet, cotton, panes, plate }) => [sheet, ink, hung, wet, cotton, plate, ...panes].forEach((thing) => thing.dispose())

export default function Press({ lite }) {
  // Made in an effect: strict mode makes a memo twice, and would throw away the one in use.
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    const next = make(lite)
    setMade(next)
    return () => unmake(next)
  }, [lite])
  return made && <Drawn made={made} lite={lite} />
}

function Drawn({ made, lite }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const sheet = useRef()
  const key = useRef()
  const tracks = useRef(new WeakMap())
  const pose = useRef({})
  const was = useRef("")
  // The engine's lamps have no panes to them, and none casts a shadow on a phone. The letters are
  // nothing without theirs: both are seen to here, before the first picture.
  useLayoutEffect(() => {
    const lamps = scene.getObjectsByProperty("isSpotLight", true)
    lamps.forEach((lamp, index) => {
      lamp.map = made.panes[index] || null
      lamp.castShadow = Boolean(LAMPS[index]?.shadow)
      lamp.shadow.mapSize.setScalar(lite ? 1024 : 2048)
    })
    key.current = lamps[0]
  }, [scene, made, lite])

  useFrame(({ clock }) => {
    const { journey, t, still } = getRide()
    if (!journey) return
    if (!still) made.uniforms.uStir.value = clock.elapsedTime
    if (!tracks.current.has(journey)) {
      const { ink, sheet: paper, pressed, light } = journey.press || {}
      tracks.current.set(journey, [poseTrack(ink, { far: 9, near: 9, wet: 1 }), poseTrack(paper, REST), poseTrack(pressed, { z: -9 }), poseTrack(light, { key: 1 })])
    }
    const now = `${journey.id} ${t.toFixed(5)}`
    if (now === was.current) return
    was.current = now
    const p = pose.current
    for (const read of tracks.current.get(journey)) read(t, p)
    made.uniforms.uInk.value.set(p.far, p.near, p.wet)
    made.wet.clearcoat = 0.02 + 0.6 * p.wet
    key.current.intensity = LAMPS[0].power * p.key
    made.uniforms.uPress.value.x = p.printed
    made.uniforms.uPress.value.y = p.z - HEAD
    const { current } = sheet
    current.position.set(p.at[0], HIGH + p.at[1], HEAD + p.at[2])
    current.visible = p.shown > 0.5
    if (!current.visible) return
    made.paper.set(p)
    made.sheet.attributes.position.needsUpdate = made.sheet.attributes.normal.needsUpdate = true
    gl.shadowMap.needsUpdate = true
  }, -4)

  return (
    <>
      <mesh geometry={made.ink} material={made.wet} receiveShadow />
      <mesh geometry={made.hung} material={made.cotton} castShadow receiveShadow />
      <mesh ref={sheet} geometry={made.sheet} material={made.cotton} castShadow receiveShadow frustumCulled={false} />
    </>
  )
}
