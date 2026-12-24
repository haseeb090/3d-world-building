// What the bar has that the world's one geometry cannot be: stone with a grain finer than any
// triangle, woven cane, gold letters, what was baked. Each is made as Bar.js mounts and says how to
// let go of itself.
import * as THREE from "three"
import { inWorld } from "../world/style"
import { whole } from "../world/surfaces"
import { GLOBES, MARBLED } from "../world/world"
import { WOVEN } from "./furnish"
import { dome } from "./glass"
import { canele, croissant, tart } from "./pastry"
import { throughCup } from "./pour"
import { polished } from "./reflect"
import { ROOM, SERVED, STANDS, TABLES, WINDOWS } from "./room"
import { marble, terrazzo } from "./stone"

const { west, east, back, front } = ROOM

function merged(list) {
  const built = new THREE.BufferGeometry()
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
    const all = new Float32Array(list.reduce((sum, one) => sum + one.attributes[name].array.length, 0))
    let from = 0
    for (const one of list) {
      all.set(one.attributes[name].array, from)
      from += one.attributes[name].array.length
    }
    built.setAttribute(name, new THREE.BufferAttribute(all, size))
  }
  return built
}

// The street, across the road from the windows. (It is laid out from the back wall and turned over
// there, so that the mirror behind the bar has its own.)
export function streetOf() {
  const picture = new THREE.Texture()
  picture.colorSpace = THREE.SRGBColorSpace
  picture.wrapS = THREE.MirroredRepeatWrapping
  const [long, high] = [34, 11.4]
  const geometry = new THREE.PlaneGeometry(long * 2, high).rotateY(Math.PI / 2).translate(west - 7.5, high / 2 - 2.6, back)
  const uv = geometry.attributes.uv
  for (let index = 0; index < uv.count; index++) uv.setX(index, (geometry.attributes.position.getZ(index) - back) / long)
  const material = new THREE.MeshBasicMaterial({ map: picture, color: new THREE.Color(2.3, 2.25, 2.1), fog: false })
  return { picture, geometry, material, dispose: () => [picture, geometry, material].forEach((thing) => thing.dispose()) }
}

const smoothest = (gl) => Math.min(8, gl.capabilities.getMaxAnisotropy())

// The floor: terrazzo, set in squares a stride and a half wide with a strip of brass between them.
export function floorOf(gl, lite) {
  const chips = terrazzo(lite ? 1024 : 2048, smoothest(gl))
  chips.draw(gl)
  const geometry = whole(new THREE.PlaneGeometry(east - west, front - back).rotateX(-Math.PI / 2).translate((east + west) / 2, 0, (front + back) / 2))
  const uv = geometry.attributes.uv
  for (let index = 0; index < uv.count; index++) uv.setXY(index, geometry.attributes.position.getX(index) / 1.5, geometry.attributes.position.getZ(index) / 1.5)
  const material = new THREE.MeshStandardMaterial({ map: chips.texture, roughness: 0.17, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", `
        vec4 chipped = texture2D(map, vMapUv);
        vec2 strip = abs(fract(vMapUv + 0.5) - 0.5) * 1.5;
        vec2 fine = fwidth(vMapUv) * 1.5;
        vec2 on = (1.0 - smoothstep(vec2(0.0022), 0.0022 + fine, strip)) * min(vec2(1.0), 0.0044 / fine);
        float brass = max(on.x, on.y);
        diffuseColor.rgb *= mix(chipped.rgb * chipped.rgb, vec3(0.72, 0.5, 0.2), brass);`)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  metalnessFactor = brass * 0.9;")
  }
  material.customProgramCacheKey = () => "bar-floor"
  return { geometry, material: inWorld(material), dispose: () => [chips, geometry, material].forEach((thing) => thing.dispose()) }
}

// The counter's top, the tables' and the plates of the stands, all of one veined marble, polished
// until the room shows in it. The slab is three metres long; where a piece is cut from it is told
// by where it stands, and its edges go on with the same veins.
const SLAB = 3
export function marbleOf(gl, lite, sun) {
  const veins = marble(lite ? 1024 : 2048, smoothest(gl))
  veins.draw(gl)
  const geometry = whole(MARBLED)
  const { position } = geometry.attributes
  const uv = new Float32Array(position.count * 2)
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index)
    uv[index * 2] = (position.getX(index) + y * 0.9) / SLAB
    uv[index * 2 + 1] = (position.getZ(index) + y * 0.7) / SLAB
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  const material = new THREE.MeshStandardMaterial({ map: veins.texture, roughness: 0.15, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "vec4 veined = texture2D(map, vMapUv);\n  diffuseColor.rgb *= vec3(0.85, 0.87, 0.90) * veined.rgb * veined.rgb;")
  }
  material.customProgramCacheKey = () => "bar-marble"
  return { geometry, material: throughCup(polished(inWorld(material)), SERVED, sun), dispose: () => [veins, material].forEach((thing) => thing.dispose()) }
}

// Cane, woven as chair seats are: strands both ways in pairs and both ways aslant. The holes are
// holes, for the light to come through.
function caneOf() {
  const [side, cells] = [512, 4]
  const canvas = Object.assign(document.createElement("canvas"), { width: side, height: side })
  const pen = canvas.getContext("2d")
  const cell = side / cells
  const strand = (x0, y0, x1, y1, wide, tone) => {
    const draw = (w, colour) => {
      pen.strokeStyle = colour
      pen.lineWidth = w
      pen.beginPath()
      pen.moveTo(x0, y0)
      pen.lineTo(x1, y1)
      pen.stroke()
    }
    draw(wide, "#8a6a35")
    draw(wide * 0.74, tone)
    draw(wide * 0.26, "#f3e2b0")
  }
  for (let k = -cells; k <= cells * 2; k++) {
    strand(k * cell, 0, k * cell + side, side, cell * 0.17, "#cda961")
    strand(k * cell, side, k * cell + side, 0, cell * 0.17, "#d6b46c")
  }
  for (let k = 0; k < cells; k++) {
    for (const by of [0.36, 0.64]) {
      strand((k + by) * cell, 0, (k + by) * cell, side, cell * 0.13, "#dcbc78")
      strand(0, (k + by) * cell, side, (k + by) * cell, cell * 0.13, "#e2c482")
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 8
  return map
}
export function wovenOf() {
  const { seat, back: rest } = WOVEN
  const one = []
  const laid = (geometry, across, up) => {
    const uv = geometry.attributes.uv
    for (let index = 0; index < uv.count; index++) uv.setXY(index, across(index) / 0.056, up(index) / 0.056)
    return geometry
  }
  const disc = new THREE.CircleGeometry(seat.r, 48).rotateX(-Math.PI / 2).translate(0, seat.y, 0)
  one.push(laid(disc, (k) => disc.attributes.position.getX(k), (k) => disc.attributes.position.getZ(k)))
  const [middle, tall] = [(rest.low + rest.high) / 2, (rest.high - rest.low) / 2]
  const oval = new THREE.CircleGeometry(1, 48).scale(rest.wide, tall, 1)
  laid(oval, (k) => oval.attributes.position.getX(k), (k) => oval.attributes.position.getY(k))
  const at = oval.attributes.position
  for (let index = 0; index < at.count; index++) at.setZ(index, rest.z - at.getY(index) * rest.lean)
  oval.translate(0, middle, 0).computeVertexNormals()
  one.push(oval)
  const all = []
  for (const { chairs } of TABLES) for (const [x, z, turn] of chairs) for (const part of one) all.push(part.clone().rotateY(turn).translate(x, 0, z).toNonIndexed())
  const geometry = whole(merged(all))
  const map = caneOf()
  const material = inWorld(new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide }))
  return { geometry, material, dispose: () => [geometry, material, map].forEach((thing) => thing.dispose()) }
}

// The name on the windows, in gold: three letters to a pane. Every letter of it is its own mirror
// image and so is the whole of it, so it reads the same from the street and from the tables.
const NAME = "OTTIMITTO"
const GILT = { wide: 1.69, high: 0.3, y: 1.6 }
export function giltOf() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 2048, height: Math.round((2048 * GILT.high) / GILT.wide) })
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.premultiplyAlpha = true
  map.anisotropy = 8
  const one = new THREE.PlaneGeometry(GILT.wide, GILT.high).rotateY(Math.PI / 2)
  const geometry = whole(merged(WINDOWS.at.map((z) => one.clone().translate(west - WINDOWS.thick * 0.62 + 0.006, GILT.y, z).toNonIndexed())))
  const material = inWorld(new THREE.MeshStandardMaterial({ map, transparent: true, premultipliedAlpha: true, depthWrite: false, roughness: 0.34, metalness: 0.5, side: THREE.DoubleSide }))
  const draw = async () => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--display").trim() || "serif"
    const tall = canvas.height * 0.8
    const face = `400 ${tall}px ${family}`
    await document.fonts.load(face, NAME).catch(() => {})
    const pen = canvas.getContext("2d")
    pen.font = face
    pen.textAlign = "center"
    pen.textBaseline = "alphabetic"
    const pane = canvas.width / 3
    const letter = pane * 0.285
    ;[...NAME].forEach((sign, index) => {
      const x = pane * (Math.floor(index / 3) + 0.5) + (index % 3 - 1) * letter
      const gold = pen.createLinearGradient(0, 0, 0, canvas.height)
      ;[[0.1, "#f3d58a"], [0.45, "#c9983c"], [0.55, "#a87426"], [0.95, "#e2b860"]].forEach(([at, tone]) => gold.addColorStop(at, tone))
      pen.lineJoin = "round"
      pen.lineWidth = tall * 0.07
      pen.strokeStyle = "#0b2a1d"
      pen.strokeText(sign, x, canvas.height * 0.82)
      pen.fillStyle = gold
      pen.fillText(sign, x, canvas.height * 0.82)
    })
    map.needsUpdate = true
  }
  return { geometry, material, draw, dispose: () => [geometry, material, map].forEach((thing) => thing.dispose()) }
}

// Where each pastry lies on its stand: [across, up, out, turn, lean, size].
const LAID = {
  croissants: [[-0.062, 0.0235, 0.03, 0.35, 0, 1], [0.062, 0.0235, 0.038, -0.35, 0, 1.02], [0.004, 0.0235, -0.074, 2.9, 0, 0.98], [-0.004, 0.066, 0.008, 0.1, 0.1, 1]],
  caneles: [[-0.032, 0, 0.034, 0, 0, 1], [0.03, 0, 0.036, 1, 0, 1.02], [0.055, 0, -0.018, 2, 0, 0.98], [0.002, 0, -0.022, 3, 0, 1.02], [-0.055, 0, -0.02, 4, 0, 0.99], [0.0, 0.0485, 0.012, 1.7, 0.03, 0.98]],
  tarts: [[-0.045, 0, 0.055, 0.2, 0, 1], [0.045, 0, 0.056, 1.4, 0, 1], [-0.088, 0, -0.02, 2.2, 0, 1], [0.0, 0, -0.018, 3, 0, 1], [0.088, 0, -0.018, 4.3, 0, 1], [-0.044, 0, -0.092, 5, 0, 1], [0.046, 0, -0.092, 0.7, 0, 1]],
}

// Crust, looked at closely: fine layers drawn out along the lips, browner in blotches, paler where
// the top one has flaked away, and glossy where the egg took. The colour of each point says how far
// it is baked (pastry.js).
const CRUST = /* glsl */ `
  float crustHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float crustNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(crustHash(i), crustHash(i + vec2(1, 0)), f.x), mix(crustHash(i + vec2(0, 1)), crustHash(i + vec2(1, 1)), f.x), f.y);
  }
  float crustLayer(vec2 uv) {
    vec2 grown = uv * CRUST_GRAIN;
    float skin = crustNoise(grown) * 0.5 + crustNoise(grown * vec2(2.7, 2.5) + 7.0) * 0.32 + crustNoise(grown * vec2(6.1, 5.7) + 3.0) * 0.18;
    // Toward the lip of each turn (its number is whole there) the layers of the dough show their ends.
    float lip = smoothstep(0.60, 0.95, fract(uv.x)) * CRUST_LIPS;
    return mix(skin, 0.5 + 0.5 * sin(uv.x * 82.0 + 4.0 * crustNoise(uv * vec2(3.0, 9.0))), lip);
  }
`
function crustOf(name, { gloss, grain, deep, flakes, lips = 0 }) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: gloss, metalness: 0 })
  material.defines = { USE_UV: "" }
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n#define CRUST_GRAIN vec2(${grain.map((many) => many.toFixed(1)).join(", ")})\n#define CRUST_LIPS ${lips.toFixed(2)}\n${CRUST}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float layer = crustLayer(vUv);
        float blotch = crustNoise(vUv * vec2(3.1, 7.0) + 2.0) * 0.6 + crustNoise(vUv * vec2(8.0, 17.0)) * 0.4;
        float flake = smoothstep(0.66, 0.70, crustNoise(vUv * vec2(9.0, 21.0) + 5.0) * 0.7 + crustNoise(vUv * vec2(31.0, 40.0)) * 0.3) * ${flakes.toFixed(2)};
        diffuseColor.rgb *= mix(vec3(0.84, 0.80, 0.75), vec3(1.10, 1.12, 1.15), layer) * mix(vec3(1.14), vec3(0.70, 0.62, 0.54), smoothstep(0.40, 0.80, blotch));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.6 + vec3(0.20, 0.115, 0.045), flake);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor *= mix(0.75, 1.45, layer) + flake * 0.6;")
      // (Asked for at this point and at the next ones over: the slope of what is drawn, not of the
      // squares of four that a graphics card draws in.)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec3 crustX = dFdx(-vViewPosition), crustY = dFdy(-vViewPosition);
        vec3 crustA = cross(crustY, normal), crustB = cross(normal, crustX);
        float crustTurn = dot(crustX, crustA);
        vec2 rise = (vec2(crustLayer(vUv + dFdx(vUv)), crustLayer(vUv + dFdy(vUv))) - layer) * ${deep.toFixed(5)};
        normal = normalize(abs(crustTurn) * normal - sign(crustTurn) * (rise.x * crustA + rise.y * crustB));`)
  }
  material.customProgramCacheKey = () => `bar-crust-${name}`
  return inWorld(material)
}
export function bakedOf() {
  const kinds = {
    croissants: [croissant({ seed: 2 }), crustOf("layers", { gloss: 0.34, grain: [7, 17], deep: 0.0005, flakes: 0.8, lips: 0.5 }), [0.168, 0.1]],
    caneles: [canele(), crustOf("glaze", { gloss: 0.19, grain: [14, 6], deep: 0.00025, flakes: 0 }), [0.074, 0.074]],
    tarts: [tart(), inWorld(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 })), [0.09, 0.09]],
  }
  const spot = new THREE.Object3D()
  // The dark where each rests on its plate, which is finer than the world's own shade.
  const resting = Object.keys(kinds).flatMap((kind) => LAID[kind].filter(([, y]) => y < 0.03).map((one) => ({ kind, one })))
  const rests = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vOn;\nvoid main() { vOn = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vOn;\nvoid main() { float far = length(vOn); gl_FragColor = vec4(0.025, 0.014, 0.006, 0.74 * (1.0 - smoothstep(0.35, 1.0, far))); }",
    transparent: true,
    depthWrite: false,
  }), resting.length)
  resting.forEach(({ kind, one: [x, , z, turn] }, index) => {
    const { at, high } = STANDS[kind]
    const [long, wide] = kinds[kind][2]
    spot.position.set(at[0] + x, at[1] + high + 0.0006, at[2] + z)
    spot.rotation.set(0, turn, 0)
    spot.scale.set(long, 1, wide)
    spot.updateMatrix()
    rests.setMatrixAt(index, spot.matrix)
  })
  rests.frustumCulled = false
  rests.renderOrder = -1
  const meshes = Object.entries(kinds).map(([kind, [geometry, material]]) => {
    const { at, high } = STANDS[kind]
    const mesh = new THREE.InstancedMesh(whole(geometry), material, LAID[kind].length)
    LAID[kind].forEach(([x, y, z, turn, lean, size], index) => {
      spot.position.set(at[0] + x, at[1] + high + y, at[2] + z)
      spot.rotation.set(lean, turn, 0, "YXZ")
      spot.scale.setScalar(size)
      spot.updateMatrix()
      mesh.setMatrixAt(index, spot.matrix)
    })
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    return mesh
  })
  meshes.push(rests)
  return { meshes, dispose: () => meshes.forEach((mesh) => [mesh, mesh.geometry, mesh.material].forEach((thing) => thing.dispose())) }
}

// What is of clear glass, or has a skin of it: the domes over the pastries, and the gloss of the
// opal globes, which their own light would hide.
export const domesOf = () => Object.values(STANDS).map(({ at, high, dome: size }) => dome(...size).translate(at[0], at[1] + high, at[2]))
export const opalOf = () => {
  const one = new THREE.SphereGeometry(0.151, 40, 28).toNonIndexed()
  return merged(GLOBES.map((at) => one.clone().translate(...at)))
}
