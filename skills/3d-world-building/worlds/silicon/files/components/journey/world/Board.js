"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { seeded } from "./build"
import { ribbons } from "./circuit"
import { createDie, dieGeometry } from "./die"
import { lensOn, read } from "./focus"
import { buildAhead } from "./once"
import { createMaterial } from "./style"
import { whole } from "./surfaces"
import { BOARD, DIE, EDGE, LIGHTS, PADS, ROUTES } from "./world"

// What the pages bring into the scene: the board's mask with the copper under it, its traces, the
// light that runs along them, and the die under the lid. All of it follows tracks of the journey's
// own (`board`), each a list of [t, value] stops,
//   busy   0 to 1, how much of the traffic is on its way
//   home   0 to 1, how much of what leads to the processor is lit, all at once
//   lit    0 to 1, how far every trace glows by itself: the board as a map
//   open   0 to 1, how much light gets out from under the lid
//   beside metres along the trace the camera follows (`route`, its group), of the pulse that goes with it
// or a function of t.
//
// Light on a trace lights what it passes. The pulses are drawn a second time, broad and soft and seen
// from straight above, into a small picture as wide as the board (SPILL); and everything that stands
// on the board reads there how much light there is at its foot, on the side it faces.
const REST = { busy: 0.4, home: 0.2, lit: 0, open: 0, beside: -9 }
const SEE = [BOARD.w + 1, BOARD.d + 2]
// How far the light of a trace reaches round it, in metres.
const REACH = 0.62
const blank = new THREE.Color("#ffffff")
const size = new THREE.Vector2()

const RUN = {
  uBoardRun: { value: 0 },
  uBoardBusy: { value: 0.4 },
  uBoardHome: { value: 0.2 },
  uBoardLit: { value: 0 },
  uBoardOpen: { value: 0 },
  uBoardBeside: { value: new THREE.Vector2(-9, 0) },
}
const SPILL = { uBoardSpill: { value: null }, uBoardSee: { value: new THREE.Vector2(...SEE) } }

// Where the light is. vRoute: metres along the trace, its length (below 0 where it runs the other
// way), the bundle it is in and how far out of step it is there, its tone and whether it leads home.
const PULSES = /* glsl */ `
  uniform float uBoardRun;
  uniform float uBoardBusy;
  uniform float uBoardHome;
  uniform float uBoardLit;
  uniform vec2 uBoardBeside;
  varying vec4 vRoute;
  varying float vAcross;
  float boardHash(float slot, float lane) {
    uvec2 v = uvec2(uint(int(slot) + 65536), uint(lane * 977.0));
    v = v * 1664525u + 1013904223u;
    v.x += v.y * 1664525u;
    v.y += v.x * 1664525u;
    v ^= v >> 16u;
    v.x += v.y * 1664525u;
    return float((v.x >> 8u) & 65535u) / 65535.0;
  }
  vec3 boardTone() {
    return mix(vec3(1.0, 0.41, 0.03), vec3(0.16, 0.5, 1.0), step(0.5, mod(floor(vRoute.w + 0.5), 2.0)));
  }
  // Light on its way: a head, and a tail that dies away behind it.
  float boardPulse(float tail, float nose) {
    float group = floor(vRoute.z);
    float step1 = fract(vRoute.z);
    float gap = 4.2 + 2.4 * fract(group * 0.618);
    float along = vRoute.y < 0.0 ? -vRoute.y - vRoute.x : vRoute.x;
    float x = (uBoardRun * (0.85 + 0.3 * fract(group * 0.381)) - along) / gap + fract(group * 0.754) + step1;
    float slot = floor(x);
    float behind = (x - slot) * gap;
    float due = mix(uBoardBusy, max(uBoardBusy, uBoardHome * 1.2), step(1.5, vRoute.w));
    float light = smoothstep(0.0, 0.12, due - boardHash(slot, vRoute.z)) * exp(-behind / tail) * smoothstep(0.0, nose, behind);
    // The one the camera goes beside.
    float mine = uBoardBeside.x - vRoute.x;
    if (abs(vRoute.z - uBoardBeside.y) < 0.0005 && mine > 0.0) light = max(light, 1.05 * exp(-mine / (tail * 1.7)) * smoothstep(0.0, nose, mine));
    return light;
  }
`
const ROUTE_VERTEX = /* glsl */ `
  attribute vec4 aRoute;
  attribute float aAcross;
  varying vec4 vRoute;
  varying float vAcross;
`

const routed = (options) => {
  const { position, normal, route, across, corners } = ribbons(ROUTES, options)
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  built.setAttribute("aRoute", new THREE.Float32BufferAttribute(route, 4))
  built.setAttribute("aAcross", new THREE.Float32BufferAttribute(across, 1))
  built.setIndex(corners)
  return built
}
const coloured = (geometry, hex) => {
  const colour = new THREE.Color(hex)
  const count = geometry.attributes.position.count
  const colours = new Float32Array(count * 3)
  for (let index = 0; index < count; index++) colour.toArray(colours, index * 3)
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3))
  return whole(geometry)
}

// Something of ours put into a material the engine made, after what the engine puts in.
function withMore(material, name, uniforms, vertex, fragment) {
  const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey]
  material.onBeforeCompile = (shader, gl) => {
    compile.call(material, shader, gl)
    Object.assign(shader.uniforms, uniforms)
    for (const [mark, code] of vertex) shader.vertexShader = shader.vertexShader.replace(`#include <${mark}>`, `#include <${mark}>\n${code}`)
    for (const [mark, code] of fragment) shader.fragmentShader = shader.fragmentShader.replace(`#include <${mark}>`, `#include <${mark}>\n${code}`)
  }
  material.customProgramCacheKey = () => `${key.call(material)}-${name}`
  material.needsUpdate = true
  return material
}

const SPILL_HEAD = /* glsl */ `
  uniform sampler2D uBoardSpill;
  uniform vec2 uBoardSee;
  vec3 boardSpill(vec2 at) {
    vec3 light = texture2D(uBoardSpill, vec2(at.x, -at.y) / uBoardSee + 0.5).rgb;
    // Where amber lies over blue the stronger of them has the say.
    float warm = light.r - light.b;
    light = mix(light, warm > 0.0 ? vec3(light.r, light.r * 0.45, light.r * 0.06) : vec3(light.b * 0.16, light.b * 0.52, light.b), smoothstep(0.0, 0.5, abs(warm) / max(light.r + light.b, 0.0001)) * 0.7);
    // (As strong as one another they are white, not pink.)
    light.g = max(light.g, min(light.r, light.b));
    return light;
  }
`
// What stands on the board is lit from its foot, on the side that faces the light.
const lightFoot = (material) => withMore(material, "foot", SPILL, [], [
  ["common", SPILL_HEAD],
  ["aomap_fragment", /* glsl */ `
    float boardHigh = max(journeyAt.y, 0.0);
    float boardFoot = 1.0 / (1.0 + boardHigh * boardHigh * 24.0) * (1.0 - smoothstep(0.2, 0.95, journeyFacing.y));
    vec3 boardLight = boardSpill(journeyAt.xz + journeyFacing.xz * (0.06 + boardHigh * 0.7));
    totalEmissiveRadiance += boardLight * boardFoot * (diffuseColor.rgb * 1.5 + 0.02);
  `],
])

const createTraces = () => withMore(createMaterial("matte", { roughness: 0.36 }), "traces", { ...RUN, ...SPILL },
  [["common", ROUTE_VERTEX], ["begin_vertex", "vRoute = aRoute;\n  vAcross = aAcross;"]],
  [
    ["common", `${PULSES}\n${SPILL_HEAD}`],
    ["emissivemap_fragment", /* glsl */ `
      float boardLight = boardPulse(0.6, 0.03);
      vec3 boardColour = boardTone();
      // (Held to its edge: read for a pixel that only half lies on it, it would run past, and below nothing.)
      float boardFlat = 1.0 - 0.45 * min(1.0, vAcross * vAcross);
      // Thinner than a pixel, a bright line would only sparkle.
      float boardThin = clamp(0.8 / max(fwidth(vAcross), 0.001), 0.12, 1.0);
      // Its head is hotter: amber turns to gold there, and blue to ice.
      totalEmissiveRadiance += (boardColour * boardLight * 1.45 + (boardColour + vec3(0.0, 0.36, 0.0)) * pow(boardLight, 4.0) * 0.75) * boardFlat * boardThin;
      totalEmissiveRadiance += boardColour * uBoardLit * 0.34 * boardFlat;
      totalEmissiveRadiance += boardSpill(journeyAt.xz) * 0.11;
    `],
  ]
)

const createSpillLight = () => new THREE.ShaderMaterial({
  uniforms: RUN,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  vertexShader: `${ROUTE_VERTEX}\nvoid main() { vRoute = aRoute; vAcross = aAcross; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    ${PULSES}
    void main() {
      // How far from the trace: to its side, and past its ends.
      float past = max(0.0, max(-vRoute.x, vRoute.x - abs(vRoute.y))) / ${REACH.toFixed(2)};
      float far = vAcross * vAcross + past * past;
      float fall = max(0.0, 1.0 / (1.0 + far * 22.0) - 0.0435);
      gl_FragColor = vec4(boardTone() * (boardPulse(0.7, 0.22) * 2.6 + uBoardLit * 0.05) * fall, 1.0);
    }
  `,
})
const createLampLight = () => new THREE.ShaderMaterial({
  uniforms: RUN,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: "attribute vec4 aLamp; varying vec2 vAt; varying vec4 vLamp; void main() { vAt = uv * 2.0 - 1.0; vLamp = aLamp; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
    uniform float uBoardOpen;
    varying vec2 vAt;
    varying vec4 vLamp;
    void main() {
      float far = dot(vAt, vAt);
      float fall = max(0.0, 1.0 / (1.0 + far * 26.0) - 0.037);
      gl_FragColor = vec4(vLamp.rgb * fall * mix(1.0, uBoardOpen, vLamp.a), 1.0);
    }
  `,
})
// A round light for each lamp on the board, and one for what gets out from under the lid.
function lampSheets() {
  const sheets = [...LIGHTS.map(([x, z, tone]) => [x, z, 0.8, tone ? [0.3, 0.8, 1.3, 0] : [1.4, 0.66, 0.08, 0]]), [0, 0, 5.2, [0.5, 0.62, 0.6, 1]]]
  const [position, uv, lamp, corners] = [[], [], [], []]
  for (const [x, z, reach, light] of sheets) {
    const from = position.length / 3
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      position.push(x + (u * 2 - 1) * reach, 0, z - (v * 2 - 1) * reach)
      uv.push(u, v)
      lamp.push(...light)
    }
    corners.push(from, from + 1, from + 2, from, from + 2, from + 3)
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  built.setAttribute("aLamp", new THREE.Float32BufferAttribute(lamp, 4))
  built.setIndex(corners)
  return built
}

// ---------------------------------------------------------------- the mask, and the copper under it
// Between the traces the board is filled with copper too, which keeps its distance from them. How far
// every place is from the nearest trace or pad is drawn once, as strips that fade to their edges.
const FAR = 0.11
const createClearance = () => new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendEquation: THREE.MaxEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  // aEdge: metres from the middle each way, and metres each way that are solid (a strip has only the one).
  vertexShader: "attribute vec4 aEdge; varying vec4 vEdge; void main() { vEdge = aEdge; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec4 vEdge; void main() { float far = length(max(abs(vEdge.xy) - vEdge.zw, 0.0)); gl_FragColor = vec4(1.0 - clamp(far / ${FAR.toFixed(3)}, 0.0, 1.0)); }`,
})
function clearanceGeometry() {
  const [position, edge, corners] = [[], [], []]
  const reach = 0.014 + FAR
  const strips = ribbons(ROUTES, { spread: reach })
  for (let index = 0; index < strips.across.length; index++) edge.push(strips.across[index] * reach, 0, 0.014, 1)
  position.push(...strips.position)
  corners.push(...strips.corners)
  for (const [x, z, w, d, r] of PADS) {
    const from = position.length / 3
    const [across, down] = [w / 2 + r + FAR, d / 2 + r + FAR]
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(x + u * across, 0, z + v * down)
      edge.push(u * across, v * down, w / 2 + r * 0.7, d / 2 + r * 0.7)
    }
    corners.push(from, from + 1, from + 2, from, from + 2, from + 3)
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  built.setAttribute("aEdge", new THREE.Float32BufferAttribute(edge, 4))
  built.setIndex(corners)
  return built
}

const createMask = (uniforms) => withMore(createMaterial("matte", { roughness: 0.42 }), "mask", { ...RUN, ...SPILL, ...uniforms },
  [["common", "varying vec2 vBoard;"], ["begin_vertex", "vBoard = position.xz;"]],
  [
    ["common", /* glsl */ `
      uniform sampler2D uBoardClear;
      uniform float uBoardOpen;
      varying vec2 vBoard;
      ${SPILL_HEAD}
      float boardFar(vec2 at) { return (1.0 - texture2D(uBoardClear, vec2(at.x, -at.y) / uBoardSee + 0.5).r) * ${FAR.toFixed(3)}; }
      // How much copper lies under the mask here: the ground, up to its distance from everything.
      float boardGround(vec2 at) {
        float far = boardFar(at);
        return smoothstep(0.05 - 0.006, 0.05 + 0.006, far);
      }
      float boardWeave(vec2 at) {
        vec2 p = at / 0.055;
        float wide = max(fwidth(p.x), fwidth(p.y));
        vec2 over = 0.5 + 0.5 * cos(p * 6.2832);
        float turn = step(0.5, fract((floor(p.x) + floor(p.y)) * 0.5));
        return mix(mix(over.x, over.y, turn), 0.5, smoothstep(0.2, 0.55, wide));
      }
    `],
    ["color_fragment", /* glsl */ `
      float boardCopper = boardGround(vBoard);
      float boardCloth = boardWeave(vBoard);
      diffuseColor.rgb = mix(vec3(0.0042, 0.0105, 0.0078) * (0.72 + 0.56 * boardCloth), vec3(0.0145, 0.0295, 0.0195), boardCopper);
    `],
    ["roughnessmap_fragment", "roughnessFactor = mix(0.46, 0.37, boardCopper);"],
    ["normal_fragment_maps", /* glsl */ `
      {
        // The mask dips where the copper under it stops.
        float e = 0.007;
        vec2 slope = vec2(boardGround(vBoard + vec2(e, 0.0)) - boardGround(vBoard - vec2(e, 0.0)), boardGround(vBoard + vec2(0.0, e)) - boardGround(vBoard - vec2(0.0, e)));
        float close = 1.0 - smoothstep(0.004, 0.02, max(fwidth(vBoard.x), fwidth(vBoard.y)));
        vec3 up = normalize(vec3(-slope.x * 0.22 * close, 1.0, -slope.y * 0.22 * close));
        normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);
      }
    `],
    // (The mask is green, but it lets the light keep its own colour.)
    ["emissivemap_fragment", "totalEmissiveRadiance += boardSpill(vBoard) * mix(0.035, 0.085, boardCopper);"],
    // The key light lies low, and a satin board gives it back in one broad glare: enough of it to see the
    // copper by, and no more.
    ["aomap_fragment", "reflectedLight.directSpecular *= 0.3;"],
  ]
)

// ---------------------------------------------------------------- what lies past the board
// The rest of the city: a glow low down, streets of lights far off and towers with a few windows lit.
// They are points, brighter than a screen can show, and the lens makes the discs of them; where no lens
// is drawn they are small lamps.
function farLights() {
  const random = seeded(31)
  const [position, light] = [[], []]
  const lamp = (turn, far, high, tone, power) => {
    position.push(Math.sin(turn) * far, high, -Math.cos(turn) * far)
    light.push(...[[1, 0.52, 0.07], [0.22, 0.6, 1], [0.72, 0.92, 1]][tone].map((share) => share * power))
  }
  const toneOf = () => (random() < 0.62 ? 0 : random() < 0.72 ? 1 : 2)
  for (let street = 0; street < 90; street++) {
    const [turn, far, high, tone] = [random() * Math.PI * 2, 40 + 90 * random(), -3.4 + 2.2 * random(), toneOf()]
    const [across, away] = [0.03 + 0.03 * random(), 5 * (random() - 0.5)]
    for (let index = 0; index < 7; index++) if (random() < 0.62) lamp(turn + across * (index + 0.5 * random()), far + away * index, high, tone, 0.1 + 0.9 * random() ** 3)
  }
  for (let tower = 0; tower < 58; tower++) {
    const [turn, far, tone] = [random() * Math.PI * 2, 46 + 60 * random(), toneOf()]
    const [floors, rooms] = [2 + Math.floor(7 * random() ** 1.6), 1 + Math.floor(3 * random())]
    for (let floor = 0; floor < floors; floor++) for (let room = 0; room < rooms; room++) if (random() < 0.5) lamp(turn + (room * 1.9) / far, far, floor * 1.7 - 1, random() < 0.8 ? tone : toneOf(), 0.08 + 0.6 * random() ** 2)
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  built.setAttribute("aLight", new THREE.Float32BufferAttribute(light, 3))
  return built
}
const createFar = () => new THREE.ShaderMaterial({
  uniforms: { uBoardHigh: { value: 900 }, uBoardPower: { value: 1 } },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    uniform float uBoardHigh;
    attribute vec3 aLight;
    varying vec3 vLight;
    void main() {
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      gl_PointSize = uBoardHigh * 0.0135;
      vLight = aLight;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uBoardPower;
    varying vec3 vLight;
    void main() {
      float far = length(gl_PointCoord - 0.5) * 2.0;
      gl_FragColor = vec4(vLight * uBoardPower * (1.0 - smoothstep(0.7, 1.0, far)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})
const createNight = () => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: "varying vec3 vWay; void main() { vWay = position; gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0)).xyww; }",
  fragmentShader: /* glsl */ `
    varying vec3 vWay;
    void main() {
      vec3 way = normalize(vWay);
      float up = abs(way.y + 0.03);
      float round1 = 0.5 + 0.5 * dot(normalize(way.xz), normalize(vec2(0.62, -0.78)));
      vec3 night = vec3(0.0006, 0.0014, 0.0014) + vec3(0.0022, 0.0105, 0.0112) * exp(-up * 7.0) + vec3(0.014, 0.0062, 0.0006) * exp(-up * 34.0) * round1 * round1;
      gl_FragColor = vec4(night, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// Out of focus, an amber disc over a blue one meets it in pale gold: as they are, they would meet in peach.
// (Starter: darkroom.js, FOCUS.)
const GOLD = `vec4 soft = texture(uSoft, vUv);
  if (own > 0.4) {
    float met = min(soft.r, soft.b) / max(max(soft.r, soft.b), 0.0001);
    soft.g = max(soft.g, mix(soft.r, soft.b, 0.4) * smoothstep(0.05, 0.25, met));
  }`
function goldLens(material) {
  const plain = "vec4 soft = texture(uSoft, vUv);"
  if (!material.fragmentShader?.includes(plain)) return
  material.fragmentShader = material.fragmentShader.replace(plain, GOLD)
  material.needsUpdate = true
}

// Drawn from straight above: x across, the front of the board at the foot.
function make(gl, lite) {
  const above = new THREE.OrthographicCamera(-SEE[0] / 2, SEE[0] / 2, SEE[1] / 2, -SEE[1] / 2, 0.1, 10)
  above.position.y = 5
  above.up.set(0, 0, -1)
  above.lookAt(0, 0, 0)
  above.updateMatrixWorld()
  const plain = { depthBuffer: false, generateMipmaps: false }
  const wide = lite ? 2048 : Math.min(4096, gl.capabilities.maxTextureSize)
  const clear = new THREE.WebGLRenderTarget(wide, Math.round((wide * SEE[1]) / SEE[0]), { ...plain, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 })
  const spill = new THREE.WebGLRenderTarget(960, Math.round((960 * SEE[1]) / SEE[0]), { ...plain, type: THREE.HalfFloatType })
  SPILL.uBoardSpill.value = spill.texture
  const strips = new THREE.Mesh(clearanceGeometry(), createClearance())
  const lights = new THREE.Mesh(routed({ spread: REACH, glow: true }), createSpillLight())
  const lamps = new THREE.Mesh(lampSheets(), createLampLight())
  for (const mesh of [strips, lights, lamps]) mesh.frustumCulled = false
  const board = new THREE.Shape(EDGE.map(([x, z]) => new THREE.Vector2(x, -z)))
  return {
    above, clear, spill, strips, lights, lamps,
    ground: new THREE.Scene().add(strips),
    light: new THREE.Scene().add(lights, lamps),
    drawn: false,
    mask: { geometry: coloured(new THREE.ShapeGeometry(board).rotateX(-Math.PI / 2), blank), material: createMask({ uBoardClear: { value: clear.texture } }) },
    traces: { geometry: coloured(routed(), "#64693a"), material: createTraces() },
    die: { geometry: dieGeometry(DIE), material: createDie(RUN) },
    night: { geometry: new THREE.SphereGeometry(1, 32, 20), material: createNight() },
    far: { geometry: farLights(), material: createFar() },
  }
}
function unmake(made) {
  for (const { geometry, material } of [made.strips, made.lights, made.lamps, made.mask, made.traces, made.die, made.night, made.far]) {
    geometry.dispose()
    material.dispose()
  }
  made.clear.dispose()
  made.spill.dispose()
}

export default function Board({ lite }) {
  const { gl, scene, camera } = useThree()
  const die = useRef()
  const inner = useRef([])
  const sun = useRef()
  const [made, setMade] = useState(null)
  // In an effect and not in a memo, which React's strict mode runs twice (Scene.js does the same).
  useLayoutEffect(() => {
    const next = make(gl, lite)
    setMade(next)
    const built = [next.ground, next.light].map((scene) => buildAhead(scene))
    return () => {
      built.forEach((drop) => drop())
      unmake(next)
    }
  }, [gl, lite])

  // The engine drew what stands on the board: its materials are taught to read the light here.
  useLayoutEffect(() => {
    if (!made) return
    scene.traverse((object) => {
      if (object.isDirectionalLight) sun.current = object
      const { material } = object
      if (material) goldLens(material)
      if (!material?.isMeshStandardMaterial || material.userData.foot || material === made.mask.material || material === made.traces.material) return
      material.userData.foot = true
      lightFoot(material)
    })
  }, [scene, made])

  useFrame((_, delta) => {
    if (!made) return
    const ride = getRide()
    const board = ride.journey?.board || {}
    const value = (name) => (typeof board[name] === "function" ? board[name](ride.t) : read(board[name], ride.t, (a, b, u) => a + (b - a) * u)) ?? REST[name]
    // It runs by the clock, and faster while the page is on the move.
    if (!ride.still) RUN.uBoardRun.value += Math.min(delta, 0.1) * (1.15 + Math.min(3.2, Math.abs(ride.speed) * 5))
    RUN.uBoardBusy.value = value("busy")
    RUN.uBoardHome.value = value("home")
    RUN.uBoardLit.value = value("lit")
    const open = (RUN.uBoardOpen.value = value("open"))
    RUN.uBoardBeside.value.set(value("beside"), board.route ?? -1)
    if (die.current) die.current.visible = open > 0.001
    // The two lamps rise with the lid and never above it, as strong on the die from near as from far.
    for (const light of inner.current) {
      if (!light) continue
      light.position.y = 0.22 + 0.73 * open
      light.intensity = open ** 2 * (1.1 - 0.6 * RUN.uBoardHome.value) * light.userData.power
    }

    // The higher the camera, the more ground the sun's shadows are drawn over and the coarser they are:
    // what is flat stands further off its own, or is striped by it. (Starter: Scene.js, one bias for all.)
    const { shadow } = sun.current
    shadow.normalBias = (3.5 * shadow.camera.right) / shadow.mapSize.x

    made.far.material.uniforms.uBoardHigh.value = gl.getDrawingBufferSize(size).y
    // From straight above there is no far off to see.
    made.far.material.uniforms.uBoardPower.value = camera.position.y > 9 ? 0 : lensOn(1, { lite, light: ride.light, still: ride.still }) ? 13 : 1

    const [target, shadows, auto] = [gl.getRenderTarget(), gl.shadowMap.needsUpdate, gl.autoClear]
    gl.shadowMap.needsUpdate = false
    gl.autoClear = true
    const draw = (what, to) => {
      gl.setRenderTarget(to)
      gl.render(what, made.above)
    }
    if (!made.drawn) draw(made.ground, made.clear)
    made.drawn = true
    draw(made.light, made.spill)
    gl.setRenderTarget(target)
    gl.shadowMap.needsUpdate = shadows
    gl.autoClear = auto
  }, -4)

  return made && (
    <>
      <mesh geometry={made.night.geometry} material={made.night.material} renderOrder={1001} frustumCulled={false} />
      <points geometry={made.far.geometry} material={made.far.material} frustumCulled={false} />
      <mesh geometry={made.mask.geometry} material={made.mask.material} receiveShadow />
      <mesh geometry={made.traces.geometry} material={made.traces.material} receiveShadow frustumCulled={false} />
      <mesh ref={die} position={DIE.at} geometry={made.die.geometry} material={made.die.material} />
      <pointLight position={[-9, 7, 17]} color="#9fc9d4" intensity={0.34} decay={0} />
      <pointLight ref={(light) => (inner.current[0] = light)} position={[-0.7, 0.95, 0.5]} color="#ffa52e" intensity={0} distance={4.6} decay={2} userData={{ power: 3.6 }} />
      <pointLight ref={(light) => (inner.current[1] = light)} position={[0.8, 0.95, -0.3]} color="#7fcfff" intensity={0} distance={4.6} decay={2} userData={{ power: 3.4 }} />
    </>
  )
}
