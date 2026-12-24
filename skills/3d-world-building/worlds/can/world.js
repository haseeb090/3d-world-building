// A cold can of sparkling water standing in the drink's own name: chunky set letters in a hand of
// clear water, ice round the can's foot, and what the flavour is made of cut open beside it, under a
// hard summer sun. It is here as an example of a product page, for a made-up drink (Sollund): the can
// is not modelled, it is built by the product kit from the outline of a real 330 ml can and one flat
// picture of its label, wrapped round it (components/journey/world/forms.js).
//
// The whole set is one colour, the flavour's, as a drinks campaign paints it: letters, water, wall.
// Choose another flavour and the set turns to it, the fruit sinks away and the next one's drops in
// (the kit's Set.js: `tones` and `variant`, colours from the theme's `variants`).
//
// Built at ten times life, like the desk: the can stands 1.15 m tall, so the camera, the fog and
// the shadows of the engine suit it as they suit a room. Plain data, with three.js used only for
// geometry, so the tests can load it in Node. Metres of the world, y up, the water at y = 0;
// the visitor looks toward -z.
import * as THREE from "three"
import { ARTWORK } from "./artwork.js"
import { createBuilder, seeded } from "./build.js"
import { leaf } from "./flora.js"
import { write } from "./letters.js"
import { shapeOf } from "./shapes.js"
import { softboxes } from "./studio.js"

const FORM = ARTWORK.form || "can"
const [wide, tall] = shapeOf(FORM).size
// The can: its real height, ten times over. Another form (`--form bottle`) stands as tall as the can
// would, so every view of the journeys still holds it.
export const CAN = { at: [0.05, 0, 0], height: 1.152, radius: (1.152 * wide) / tall / 2 }
// The other two flavours come up out of the water on either side of it.
export const BEHIND = [
  { at: [1.62, 0, -0.75], turn: 0.42 },
  { at: [-1.42, 0, -0.95], turn: -0.3 },
]
export const EVERYTHING = 4
const { sin, cos, PI, max } = Math

// ---------------------------------------------------------------- the set, in the flavour's colour
// A piece of the set is painted in numbers and not in colours: red is its light and shade (1 the
// tone itself), green how far it runs from its first tone to its second.
const FIRST = "#ff0000"
const NAME = "SOLLUND"
// The wall: a wide sheet standing behind, bent toward the visitor at its sides, its foot in the water.
const wall = createBuilder()
wall.skin(Array.from({ length: 9 }, (_, row) => Array.from({ length: 33 }, (_, column) => {
  const across = (column / 32 - 0.5) * 2
  return [across * 15, -0.2 + row * 1.5, -5.6 + 5.4 * Math.abs(across) ** 2.6]
})), { fine: 2, flip: true, paint: (x, y) => (y > 5.2 ? "#ffff00" : FIRST), is: "plaster", size: 3.4, bump: 0.5 })
// The name, as thick as a set builder saws it, each letter standing in the water.
const letters = createBuilder()
write(letters, NAME, { size: 0.8, weight: 0.25, deep: 0.36, edge: 0.045, space: 0.27, at: [0, 0.07, -1.62], color: FIRST })
// The water: the floor's own colour seen through a hand of it, its ripples and what stands over it.
const water = createBuilder()
water.skin([[-16, -6], [16, -6]].map(([, z], row) => Array.from({ length: 2 }, (_, k) => [k ? 16 : -16, 0, row ? 9 : z])), { color: FIRST, is: "ripple", size: 1.5, bump: 0.22, rough: 0.06 })
export const SET = [
  { geometry: wall.geometry(), tones: ["wall", "high"], shadow: false, rough: 0.86 },
  { geometry: letters.geometry(), tones: ["letters"], rough: 0.34 },
  { geometry: water.geometry(), tones: ["water"], shadow: false, rough: 0.05 },
]

// ---------------------------------------------------------------- the ice
// Cubes from a tray, a little melted: no side quite flat, so what is seen through one bends its own
// way, with the few bubbles that froze in it. Heaped round the can's foot, trailing off to either side.
const random = seeded(5)
const between = (low, high) => low + (high - low) * random()
const ICE = []
for (let tries = 0; tries < 900 && ICE.length < 24; tries++) {
  // A crescent, thick behind the can and thin in front.
  const angle = between(-0.35, PI + 0.35)
  const far = between(0.46, 1.25)
  const size = between(0.21, 0.31)
  const [x, z] = [CAN.at[0] + cos(angle) * far * 1.15, CAN.at[2] - sin(angle) * far * 0.72 + 0.1]
  const close = ICE.filter((one) => Math.hypot(one.x - x, one.z - z) < (one.size + size) * 0.56)
  if (close.some((one) => one.high)) continue
  if (close.length > 1 || (close.length && random() < 0.55)) continue
  const high = close.length ? close[0].size * 0.9 : 0
  ICE.push({ x, z, y: high + size * 0.42, size, high, turn: [between(-0.25, 0.25) + (high ? between(-0.4, 0.4) : 0), between(0, PI), between(-0.25, 0.25)] })
}
// A few loose ones out in front, to catch the sun.
ICE.push({ x: 0.92, z: 0.72, y: 0.1, size: 0.25, turn: [0.1, 0.5, 0.05] }, { x: -0.78, z: 0.66, y: 0.11, size: 0.27, turn: [-0.08, 0.9, 0.12] }, { x: 1.32, z: 0.3, y: 0.1, size: 0.22, turn: [0.3, 0.2, 0] })
const ice = createBuilder()
const bubbles = createBuilder()
for (const { x, y, z, size, turn } of ICE) {
  const cube = new THREE.SphereGeometry(1, 36, 24)
  const { position } = cube.attributes
  const half = [size, size * between(0.84, 1), size * between(0.88, 1.05)].map((each) => each / 2)
  const swell = Array.from({ length: 3 }, () => [between(1.4, 2.8), between(1.4, 2.8), between(0, 6)])
  for (let k = 0; k < position.count; k++) {
    const p = [position.getX(k), position.getY(k), position.getZ(k)]
    const melted = 1 - 0.035 * swell.reduce((sum, [u, v, w], axis) => sum + sin(p[axis] * u * 2 + p[(axis + 1) % 3] * v + w), 0)
    position.setXYZ(k, ...p.map((value, axis) => Math.sign(value) * Math.abs(value) ** 0.34 * half[axis] * melted))
  }
  cube.computeVertexNormals()
  ice.add(cube, { at: [x, y, z], turn })
  // They rise as the water freezes, so they stand in a line, the smaller under the larger.
  bubbles.group({ at: [x, y, z], turn }, () => {
    for (let k = 0; k < 9; k++) {
      const up = between(-0.3, 0.34)
      bubbles.ball(size * (0.008 + 0.022 * random() * (up + 0.5)), { detail: 1, at: [size * between(-0.1, 0.1) * (1 - up), size * up, size * between(-0.1, 0.1) * (1 - up)], color: "#ffffff", rough: 0.25 })
    }
  })
}
SET.push({ geometry: ice.geometry(), glass: { color: "#dff4fb", deep: 1.6, thick: 0.17, bend: 1.36, rough: 0.015, clearcoat: 1, clearcoatRoughness: 0.03 }, track: "props" }, { geometry: bubbles.geometry(), shadow: false, track: "props" })

// ---------------------------------------------------------------- what each flavour is made of
// Cut citrus: the shape turned, its faces a picture (public/product, worked out, not photographed).
// A wheel stands on its own middle, its faces to +z and -z.
function wheel(b, { at, turn, radius, thick = 0.09 }) {
  const e = thick * 0.16
  const across = Array.from({ length: 9 }, (_, k) => (radius - e) * (1 - k / 8))
  const face = (side) => across.map((r) => [r, side * (thick / 2 + 0.012 * radius * sin((r / radius) * PI))])
  flat(b, new THREE.LatheGeometry([...face(-1).reverse(), [radius, -thick / 2 + e], [radius, thick / 2 - e], ...face(1)].map(([r, y]) => new THREE.Vector2(max(0, r), y)), 72), radius, { at, turn })
}
// Half a fruit, its cut face to +z: the skin behind, drawn to a point as a lemon's is.
function half(b, { at, turn, radius, point = 0.16 }) {
  const skin = Array.from({ length: 17 }, (_, k) => {
    const u = k / 16
    return [radius * cos((u * PI) / 2) ** 0.8 * (1 - 0.16 * u * u) * (1 + 0.006 * sin(u * 40)), -radius * (0.02 + 1.02 * sin((u * PI) / 2) + point * u ** 9)]
  }).reverse()
  const face = Array.from({ length: 9 }, (_, k) => [radius * 0.985 * (1 - k / 8), 0.012 * radius * sin((1 - k / 8) * PI)])
  flat(b, new THREE.LatheGeometry([...skin, ...face].map(([r, y]) => new THREE.Vector2(max(0, r), y)), 72), radius, { at, turn })
}
// Laid on its axis, and its picture straight on to it: the rim takes the picture's own rim.
function flat(b, geometry, radius, { at, turn }) {
  geometry.rotateX(PI / 2)
  const { position, uv } = geometry.attributes
  for (let k = 0; k < position.count; k++) {
    const [x, y] = [position.getX(k) / radius, position.getY(k) / radius]
    const out = position.getZ(k) < -radius * 0.06 ? 0.985 / max(0.2, Math.hypot(x, y)) : 1
    uv.setXY(k, 0.5 + x * 0.5 * out, 0.5 + y * 0.5 * out)
  }
  b.add(geometry, { at, turn, rough: 0.24, through: 0.5 })
}
const parts = (list) => list.map((make) => {
  const b = createBuilder({ mapped: true })
  make(b)
  return b.geometry()
})
const [cx, , cz] = CAN.at
const lemons = parts([
  (b) => half(b, { at: [cx + 0.68, 0.33, cz + 0.28], turn: [-0.16, -0.42, 0.35], radius: 0.36 }),
  (b) => {
    wheel(b, { at: [cx - 0.6, 0.31, cz + 0.2], turn: [-0.26, 0.4, 0.2], radius: 0.33 })
    wheel(b, { at: [cx - 0.95, 0.28, cz - 0.08], turn: [-0.36, 0.12, 1.1], radius: 0.31 })
  },
])
const limes = parts([
  (b) => half(b, { at: [cx + 1.2, 0.24, cz + 0.02], turn: [-0.42, -0.24, 0], radius: 0.25, point: 0.05 }),
  (b) => {
    wheel(b, { at: [cx - 0.42, 0.05, cz + 0.66], turn: [-PI / 2 + 0.05, 0, 0.4], radius: 0.235, thick: 0.07 })
    wheel(b, { at: [cx + 0.36, 0.19, cz + 0.56], turn: [-0.78, -0.25, 0.7], radius: 0.225, thick: 0.07 })
  },
])
// Mint: a leaf is a sheet of its picture, folded along its rib and curling over; a sprig is pairs of
// them up a stalk, each pair across the last and smaller toward the tip.
function pictureLeaf(b, { at, turn, long, fold = 0.3, curl = 0.4 }) {
  const rows = Array.from({ length: 9 }, (_, i) => Array.from({ length: 7 }, (_, j) => {
    const [t, side] = [i / 8, j / 3 - 1]
    const bend = curl * t
    return [side * long * 0.34, long * (Math.abs(side) ** 1.4 * fold * 0.3 - (1 - cos(bend)) / max(curl, 0.05) + 0.02 * sin(t * 9 + side * 3)), (long * sin(bend)) / max(curl, 0.05)]
  }))
  b.skin(rows, { at, turn, fine: 2, rough: 0.42, through: 0.85 })
}
function sprig(leaves, stalks, { at, turn = 0, tilt = 0, height = 0.72, seed = 1 }) {
  const pick = seeded(seed * 31)
  const place = { at, turn: [tilt, turn, 0] }
  stalks.group(place, () => stalks.tube([[0, -0.05, 0], [0.02, height * 0.4, 0.01], [0, height * 0.94, 0.02]], 0.014, { color: "#6ba55c", rough: 0.55 }))
  leaves.group(place, () => {
    for (let level = 0; level < 7; level++) {
      const t = level / 6
      for (const side of [0, PI]) pictureLeaf(leaves, { at: [0, height * (0.16 + t * 0.82), 0], turn: [-0.3 - t * t * 0.95 + pick() * 0.2, side + level * 1.57 + pick() * 0.3, 0], long: 0.5 * (1 - t ** 1.6 * 0.72) * (0.86 + pick() * 0.26), curl: 1 - t * 0.7, fold: 0.26 + 0.3 * t })
    }
  })
}
const [mintLeaves, mintStalks] = [createBuilder({ mapped: true }), createBuilder()]
for (const [x, z, turn, tilt, height, seed] of [[0.62, 0.12, 0.5, 0.08, 0.5, 2], [0.94, 0.3, 2.1, 0.3, 0.42, 7], [1.3, 0.12, 3.9, -0.1, 0.46, 5], [-0.64, 0.1, 1.2, 0.1, 0.5, 3], [-0.98, 0.3, 2.8, 0.26, 0.4, 11], [-1.34, 0.06, 5.2, 0.05, 0.44, 13]]) sprig(mintLeaves, mintStalks, { at: [cx + x, 0, cz + z], turn, tilt, height, seed })
for (const [x, z, long, turn] of [[-0.4, 0.7, 0.36, 0.6], [1.34, 0.74, 0.32, 2.2], [-1.4, 0.66, 0.34, 4.1], [0.1, 0.94, 0.28, 5.2]]) pictureLeaf(mintLeaves, { at: [cx + x, 0.02, cz + z], turn: [-0.05, turn, 0], long, curl: 0.25, fold: 0.16 })
const mintLime = parts([(b) => wheel(b, { at: [cx + 0.42, 0.19, cz + 0.6], turn: [-0.78, -0.3, 0.7], radius: 0.225, thick: 0.07 })])
// Blueberries: the bloom on the skin, thin where it has been handled, and the star the flower leaves
// round the hollow at the top.
const RINGS = [0, 0.09, 0.17, 0.24, 0.29, 0.33, 0.37, 0.41, 0.46, 0.54, 0.68, 0.88, 1.12, 1.4, 1.7, 2, 2.3, 2.6, 2.88, PI]
const [SKIN, BLOOM, CROWN, tone] = ["#1d2650", "#7288c4", "#2c2b45", "#ffffff"].map((each) => new THREE.Color(each))
function berry(b, { x, y, z, r, turn, ripe }) {
  const at = (angle, round) => {
    const star = 0.4 + 0.6 * cos(round * 2.5) ** 2
    const out = 1 + 0.13 * star * Math.exp(-(((angle - 0.38) / 0.075) ** 2)) - 0.2 * (1 - THREE.MathUtils.smoothstep(angle, 0.1, 0.35))
    return [r * out * sin(angle) * cos(round), r * out * cos(angle) * 0.9, r * out * sin(angle) * sin(round)]
  }
  b.skin(RINGS.map((angle) => Array.from({ length: 30 }, (_, k) => at(angle, (k / 30) * PI * 2))), {
    closed: true, fine: 1, at: [x, y, z], turn, rough: 0.5, is: "plaster", size: 0.12, bump: 0.22,
    paint: (px, py, pz) => {
      const [u, v, w] = [px / r, py / r, pz / r]
      const cloud = 0.5 + 0.28 * sin(u * 3.1 + ripe * 40 + 1.7 * sin(w * 2.3)) + 0.26 * sin(v * 4.3 - w * 2.9 + ripe * 23)
      const near = Math.hypot(u, w) / Math.max(v, 0.01)
      const top = v > 0 ? 1 - THREE.MathUtils.smoothstep(near, 0.36, 0.52) : 0
      return tone.copy(SKIN).lerp(BLOOM, THREE.MathUtils.clamp(cloud, 0.06, 1) * (0.5 + 0.4 * ripe)).lerp(CROWN, top * 0.85)
    },
  })
}
// Tipped out on either side of the can: let fall, pushed off one another and the can, and left where
// they come to rest.
function heap(side, count, seed) {
  const pick = seeded(seed)
  const all = Array.from({ length: count }, (_, k) => {
    const [far, along] = [pick() ** 0.8, pick()]
    return { x: cx + side * (0.46 + 0.95 * far), y: 0.12 + 0.1 * k * (1 - far * 0.6) * 0.32, z: cz + 0.62 - 0.72 * along + 0.1 * far, r: 0.074 + 0.03 * pick(), ripe: pick(), turn: [pick() * 2.2 - 0.7, pick() * 6.3, pick() * 1.6 - 0.8] }
  })
  for (let step = 0; step < 220; step++) {
    for (const one of all) one.y = max(one.r * 0.9, one.y - 0.014)
    for (let i = 0; i < count; i++) {
      const one = all[i]
      const foot = Math.hypot(one.x - cx, one.z - cz) || 1
      const wall = CAN.radius + one.r + 0.01
      if (foot < wall) [one.x, one.z] = [cx + ((one.x - cx) * wall) / foot, cz + ((one.z - cz) * wall) / foot]
      for (let j = 0; j < i; j++) {
        const other = all[j]
        const [dx, dy, dz] = [one.x - other.x, one.y - other.y, one.z - other.z]
        const apart = Math.hypot(dx, dy, dz) || 1e-3
        const push = ((one.r + other.r) * 0.96 - apart) / apart / 2
        if (push <= 0) continue
        for (const [thing, way] of [[one, push], [other, -push]]) Object.assign(thing, { x: thing.x + dx * way, y: max(thing.r * 0.9, thing.y + dy * way), z: thing.z + dz * way })
      }
    }
  }
  return all
}
const berries = [createBuilder(), createBuilder()]
for (const [k, list] of [heap(1, 34, 41), heap(-1, 32, 12)].entries()) for (const one of list) berry(berries[k], one)
// And a few that rolled.
for (const [k, [x, z, r, ripe]] of [[0.14, 0.86, 0.086, 0.3], [0.33, 1.02, 0.092, 0.8], [-0.36, 0.94, 0.09, 0.55], [1.62, 0.5, 0.084, 0.2], [-1.72, 0.42, 0.09, 0.7]].entries()) berry(berries[x > 0 ? 0 : 1], { x: cx + x, y: r * 0.9, z: cz + z, r, ripe, turn: [0.5 + k, k * 1.9, 0.4 - k * 0.3] })
// Their leaves: some that came in with them, sticking out of the heap, and some on the floor.
const berryLeaves = createBuilder({ mapped: true })
for (const [x, y, z, long, turn, tilt] of [[0.86, 0.17, 0.16, 0.4, 0.5, -0.62], [0.96, 0.15, 0.1, 0.44, 1.35, -0.5], [1.16, 0.12, 0.34, 0.36, 0.9, -0.3], [-0.84, 0.17, 0.12, 0.42, -0.4, -0.6], [-0.95, 0.15, 0.08, 0.44, -1.3, -0.46], [-1.14, 0.1, 0.36, 0.36, -0.7, -0.24], [0.66, 0.035, 0.84, 0.32, 1.1, 0], [-1.2, 0.035, 0.78, 0.34, 3.4, 0]]) pictureLeaf(berryLeaves, { at: [cx + x, y, cz + z], turn: [tilt, turn, 0], long, curl: tilt ? 0.7 : 0.14, fold: 0.22 })
// (Each flavour's own, a moment apart as they come: fruit, then what goes with it.)
const LEMON = { map: "/product/lemon.webp", relief: "/product/cut-relief.webp", raise: 1.1 }
const LIME = { ...LEMON, map: "/product/lime.webp" }
SET.push(
  ...lemons.map((geometry, k) => ({ geometry, variant: "citrus", track: "props", after: k * 0.12, ...LEMON })),
  ...limes.map((geometry, k) => ({ geometry, variant: "citrus", track: "props", after: 0.24 + k * 0.12, ...LIME })),
  { geometry: mintStalks.geometry(), variant: "mint", track: "props" },
  { geometry: mintLeaves.geometry(), variant: "mint", track: "props", map: "/product/leaf.webp", relief: "/product/leaf-relief.webp", raise: 1.8, cut: true, twice: true },
  { geometry: mintLime[0], variant: "mint", track: "props", after: 0.2, ...LIME },
  ...berries.map((b, k) => ({ geometry: b.geometry(), variant: "berry", track: "props", after: k * 0.14 })),
  { geometry: berryLeaves.geometry(), variant: "berry", track: "props", map: "/product/leaf-berry.webp", relief: "/product/leaf-relief.webp", raise: 1.2, cut: true, twice: true, after: 0.3 },
)

export const BUILT = null

// ---------------------------------------------------------------- the product
// The can: the kit builds it from the form and wraps each flavour's flat picture round it. The
// owner's own label (`--label`) takes the first flavour's place. The two beside it are the same
// can, each showing a flavour the one in front is not (`beside`), so the three are always the
// whole range.
const can = {
  form: FORM,
  height: CAN.height,
  // Ink on bare metal. Another form (`--form bottle`) keeps its own finishes.
  finish: FORM === "can" ? { body: "aluminium", lid: "aluminium", label: { kind: "gloss", metal: 0.1 } } : undefined,
  cold: true,
  variants: [
    { id: "citrus", label: ARTWORK.label || "/product/citrus.webp" },
    { id: "mint", label: ARTWORK.labels[1] || "/product/mint.webp" },
    { id: "berry", label: ARTWORK.labels[2] || "/product/berry.webp" },
  ],
}
export const PRODUCTS = [
  { ...can, id: "can", at: CAN.at, turn: -0.35, drag: true, accent: true, knock: true, tilt: 0.14 },
  { ...can, id: "second", at: BEHIND[0].at, turn: BEHIND[0].turn, beside: ["can", 0] },
  { ...can, id: "third", at: BEHIND[1].at, turn: BEHIND[1].turn, beside: ["can", 1] },
]
// The fizz off the opened can (public/product/fizz.webp: bubbles and a drop), up out of its mouth.
export const SPRITES = [
  { id: "fizz", atlas: "/product/fizz.webp", grid: [2, 2], count: 46, move: "rise", at: [CAN.at[0] - 0.014, CAN.at[1], CAN.at[2] + 0.12], radius: 0.085, rise: [CAN.height - 0.06, CAN.height + 0.7], size: 0.048, speed: 1.2, upright: true, shy: 0.1, track: "fizz" },
]

// ---------------------------------------------------------------- the light
// The sun does the work: high, hard, from the left and a little behind, so fruit and ice are lit
// through and every letter throws its shadow across the water. Softboxes stand round the can alone,
// for the long bright bands down its metal.
export const PANELS = softboxes(CAN.at, CAN.height, { colour: "#ffffff", key: 0.9, edge: 0.8, top: 0.8 })
export const LAMPS = []
export const MIRROR = { y: 0, strength: 0.72, scale: 0.75, reach: 0.02 }
export const SETTING = {
  sun: 1.2, ambient: 0.62, fog: 0.02, evenFog: true, shadow: [7, 12], sunAt: 14, bias: [-0.0003, 0.02], near: 0.05, sunY: 0.62, rim: 0, soft: 0.9,
  picture: { contrast: 1.06, colour: 1.1, bloom: 0.5, vignette: 0.12 },
}
// The bright net the sun draws through moving water, thrown up on the wall and the letters.
export const STUDIO = {
  gobo: { map: "/product/caustics.webp", toward: [0.45, 0.5, -0.74], size: 2.7, strength: -0.8, sway: 0.012, above: -3 },
  contact: [{ at: CAN.at, radius: 0.62, strength: 0.4 }],
}

export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
