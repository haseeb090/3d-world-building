// A flower shop at opening time, five times life (a metre here is twenty centimetres there, so that the
// view can stand as near to a flower as an eye does). A zinc counter, wet from the first buckets; a wall
// of oxblood tiles, each laid by hand; two windows with the morning and last night's rain on them. What
// grows, what is glass and what moves is drawn by the shop's own scene (bouquet/Shop.js), from the
// places named here.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

const random = seeded(41)
const { PI, sin, cos } = Math

// ---------------------------------------------------------------- where everything stands
export const WALL = -2.6
export const WINDOWS = [{ x: [3.35, 5.6], y: [0.75, 6.4] }, { x: [9.1, 12.7], y: [0.75, 6.4] }]
// Where the bunch is made, and the vase it goes into.
export const HAND = [0.3, 0, 0.75]
export const VASE = { at: [10.9, 0, -0.1], rim: 0.44, foot: 0.4, tall: 1.25, water: 0.93, of: "glass" }
// The buckets: what is in each, how wide and how tall it is, how many stems, how far their heads rise over its
// rim (cm). The ones at the back stand on a step.
const STEP = 0.42
export const POTS = [
  { kind: "eucalyptus", count: 8, at: [1.75, STEP, -1.7], rim: 0.47, foot: 0.37, tall: 1.3, rise: 19, lean: 0.1, of: "zinc" },
  { kind: "delphinium", count: 10, at: [2.95, STEP, -1.72], rim: 0.52, foot: 0.41, tall: 1.38, rise: 16, lean: 0.08, of: "zinc" },
  { kind: "fern", count: 7, at: [4.1, STEP, -1.75], rim: 0.45, foot: 0.36, tall: 1.2, rise: 17, lean: 0.12, of: "zinc" },
  { kind: "delphinium", count: 5, at: [5.2, STEP, -1.7], rim: 0.46, foot: 0.37, tall: 1.3, rise: 15, lean: 0.08, of: "zinc" },
  { kind: "daisy", count: 13, at: [1.78, 0, -0.42], rim: 0.4, foot: 0.33, tall: 0.86, rise: 12.5, lean: 0.12, tier: 3, of: "enamel" },
  { kind: "tulip", count: 18, at: [2.85, 0, -0.35], rim: 0.47, foot: 0.38, tall: 1.0, rise: 9.5, lean: 0.18, of: "zinc" },
  { kind: "ranunculus", count: 15, at: [3.95, 0, -0.42], rim: 0.43, foot: 0.39, tall: 1.0, water: 0.74, rise: 10, lean: 0.2, tier: 4.5, of: "glass" },
  { kind: "poppy", count: 12, at: [5.12, 0, -0.26], rim: 0.43, foot: 0.35, tall: 0.92, rise: 13, lean: 0.2, tier: 5, of: "zinc" },
  { kind: "tulip", count: 9, at: [6.12, 0, -0.5], rim: 0.42, foot: 0.34, tall: 0.95, rise: 9, lean: 0.2, of: "zinc" },
]

// ---------------------------------------------------------------- the counter and what is on it
const b = createBuilder({ edge: 0.012 })
const ZINC = { color: "#c3ced6", is: "polished", metal: 0.78, bump: 0.8 }
// Deep enough that a tall window, which sees far down, sees zinc to its foot.
export const FRONT = 3.7
// Long enough to run out of the widest window. The top, in sheets soldered edge to edge, and its rolled lip.
const END = 20
for (let x = -9; x < END; x += 3.1) b.box(3.1, 0.1, FRONT - WALL + 0.1, { at: [x + 1.55, -0.1, (FRONT + WALL) / 2], ...ZINC, size: 6, rough: 0.27, edge: 0.004 })
for (let x = -9; x < END; x += 3.1) b.box(0.05, 0.012, FRONT - WALL, { at: [x, -0.004, (FRONT + WALL) / 2], ...ZINC, color: "#8a9493", size: 5, rough: 0.5, edge: 0.005 })
b.tube([[-9, -0.075, FRONT], [2, -0.075, FRONT], [END, -0.075, FRONT]], 0.085, { ...ZINC, size: 5, rough: 0.3, sides: 20, steps: 40 })
b.box(END + 9, 1.5, 0.12, { at: [(END - 9) / 2, -1.68, FRONT - 0.12], color: "#3a1612", is: "painted", size: 5 })
for (let x = -8; x < END; x += 1.5) b.box(0.5, 1.5, 0.05, { at: [x, -1.68, FRONT - 0.04], color: "#421a15", is: "painted", size: 5, edge: 0.02 })

// The step the tall buckets stand on: a long crate, turned over.
b.box(4.76, 0.06, 1.12, { at: [3.38, STEP - 0.06, -1.72], color: "#6f6a58", is: "planks", size: 4, rough: 0.7, grain: "x", edge: 0.014 })
for (const y of [0.02, 0.2]) b.box(4.66, 0.14, 0.05, { at: [3.38, y, -1.2], color: "#767059", is: "wood", size: 4, rough: 0.72, grain: "x", edge: 0.012 })
for (const x of [1.08, 3.38, 5.68]) b.box(0.12, STEP - 0.06, 1.0, { at: [x, 0, -1.72], color: "#625d4c", is: "wood", size: 4, rough: 0.75 })

// A bucket: ribs pressed in, a rolled rim, two ears and a wire handle let down.
function bucket({ at, rim, foot, tall, of }, index) {
  const white = of === "enamel"
  const skin = white ? { color: "#eceade", rough: 0.24, is: "painted", size: 3 } : { color: ["#b9c2c3", "#adb8ba", "#c0c8c7"][index % 3], is: "terrazzo", with: "#98a4a7", metal: 0.62, rough: 0.34, size: 0.55, dark: 0.84, light: 1.12, bump: 0.3 }
  const r = (y) => foot + (rim - foot) * (y / tall)
  const rib = (y) => [-0.034, -0.018, 0, 0.018, 0.034].map((step, i) => [r(y + step) + [0, 0.013, 0.018, 0.013, 0][i], y + step])
  const wall = [[foot - 0.02, 0], [foot, 0.02], [foot + 0.004, 0.06], ...(white ? [] : [...rib(tall * 0.34), ...rib(tall * 0.72)]), [r(tall - 0.05), tall - 0.05]]
  const lip = [[rim + 0.004, tall - 0.03], [rim + 0.026, tall - 0.018], [rim + 0.032, tall], [rim + 0.022, tall + 0.018], [rim, tall + 0.02], [rim - 0.016, tall + 0.006]]
  b.group({ at, turn: random() * 6 }, () => {
    b.lathe([...wall, [rim, tall - 0.034]], { ...skin, sides: 48 })
    b.lathe([[rim, tall - 0.034], ...lip, [rim - 0.02, tall - 0.03]], { ...skin, ...(white && { color: "#1d4a3a", rough: 0.2 }), sides: 48 })
    b.lathe([[rim - 0.02, tall - 0.03], [r(tall * 0.7) - 0.02, tall * 0.7]], { ...skin, ...(!white && { color: "#56605f", is: "painted", metal: 0.2, bump: 0 }), rough: 0.6, sides: 32 })
    // Water stands in it, dark so far down.
    b.lathe([[r(tall * 0.7) - 0.018, tall * 0.7], [0.001, tall * 0.7]], { color: "#26352f", is: "painted", rough: 0.12, bump: 0, sides: 32 })
    for (const side of [-1, 1]) {
      b.box(0.14, 0.13, 0.02, { at: [side * (rim + 0.012), tall - 0.2, 0], turn: [0, PI / 2, 0], ...skin, edge: 0.008 })
      b.tube(Array.from({ length: 9 }, (_, i) => [side * (rim + 0.03 + 0.012 * sin((i / 8) * PI)), tall - 0.15 - 0.07 * sin((i / 8) * PI) * 1.4, 0.09 * cos((i / 8) * PI)]), 0.012, { color: "#8a9395", metal: 1, rough: 0.35, is: "polished", sides: 6, steps: 14 })
    }
  })
}
POTS.filter((pot) => pot.of !== "glass").forEach(bucket)

// The slates that say what a handful costs, each leant on its bucket.
export const SLATES = [
  { words: "£5", at: [1.86, 0.62] }, { words: "£6", at: [2.78, 0.72] }, { words: "£8", at: [3.92, 0.68] }, { words: "£7", at: [5.06, 0.74] },
]
const LEAN = -0.24
for (const [index, { at: [x, z] }] of SLATES.entries()) {
  const turn = [0.12, -0.06, 0.08, -0.1][index]
  b.group({ at: [x, 0, z], turn: [LEAN, turn, 0] }, () => {
    b.box(0.5, 0.36, 0.03, { at: [0, 0.02, 0], color: "#252c2c", is: "plaster", rough: 0.86, size: 1.6, edge: 0.006 })
    for (const [w, h, px, py] of [[0.56, 0.045, 0, 0], [0.56, 0.045, 0, 0.36], [0.045, 0.4, -0.26, 0], [0.045, 0.4, 0.26, 0]]) b.box(w, h, 0.05, { at: [px, py, 0], color: "#8a7a55", is: "wood", size: 2, rough: 0.6, grain: w > h ? "x" : "y", edge: 0.01 })
  })
}

// Brown paper on its roll, with the iron bar that tears it.
export const KRAFT = { color: "#a48c60", is: "paper", rough: 0.86 }
export const ROLL = { at: [7.5, 0.4, -1.65], r: 0.3, long: 1.9 }
b.group({ at: ROLL.at, turn: [0, 0, -PI / 2] }, () => {
  b.lathe([[0.09, -ROLL.long / 2], [ROLL.r, -ROLL.long / 2], [ROLL.r, ROLL.long / 2], [0.09, ROLL.long / 2]], { ...KRAFT, size: 3, sides: 48, edge: 0.012 })
  b.cylinder(0.05, 0.05, ROLL.long + 0.5, { at: [0, -ROLL.long / 2 - 0.25, 0], color: "#2b3331", metal: 1, rough: 0.4, is: "cast", size: 3 })
})
for (const side of [-1, 1]) b.group({ at: [ROLL.at[0] + side * (ROLL.long / 2 + 0.14), 0, ROLL.at[2]] }, () => {
  b.tube([[0, 0.02, 0.34], [0, 0.2, 0.2], [0, 0.4, 0.05], [0, 0.4, -0.05], [0, 0.2, -0.2], [0, 0.02, -0.34]], 0.035, { color: "#2b3331", metal: 1, rough: 0.45, is: "cast", size: 3, sides: 10 })
  b.box(0.12, 0.04, 0.8, { color: "#2b3331", metal: 1, rough: 0.45, is: "cast", size: 3, edge: 0.012 })
})

// The can the buckets are filled from, its long spout toward the vase.
export const CAN = [7.74, 0, -0.3]
const GALVANISED = { color: "#aab6b9", is: "terrazzo", with: "#8f9ca0", metal: 0.66, rough: 0.32, size: 0.55, dark: 0.84, light: 1.12, bump: 0.3 }
const BRASS = { color: "#b8923e", metal: 1, rough: 0.36, is: "polished" }
b.group({ at: CAN, turn: -0.16, scale: 0.88 }, () => {
  b.lathe([[0.33, 0], [0.37, 0.015], [0.375, 0.05], [0.36, 0.07], [0.36, 0.3], [0.374, 0.315], [0.374, 0.345], [0.36, 0.36], [0.355, 0.6], [0.37, 0.615], [0.37, 0.645], [0.35, 0.66]], { ...GALVANISED, sides: 56 })
  // Its shoulder, and the collar it is filled by.
  b.lathe([[0.35, 0.66], [0.27, 0.735], [0.2, 0.76], [0.195, 0.83], [0.21, 0.84], [0.21, 0.855], [0.19, 0.855], [0.185, 0.77]], { ...GALVANISED, sides: 48 })
  b.tube([[0.3, 0.13, 0], [0.5, 0.2, 0], [0.74, 0.46, 0], [0.98, 0.82, 0], [1.12, 1.0, 0]], (u) => 0.088 - 0.05 * u, { ...GALVANISED, sides: 16, steps: 40 })
  b.tube([[0.3, 0.69, 0], [0.56, 0.7, 0], [0.88, 0.67, 0]], 0.014, { ...GALVANISED, sides: 8, steps: 12 })
  b.tube([[0.12, 0.82, 0], [0.1, 1.06, 0], [-0.08, 1.24, 0], [-0.34, 1.16, 0], [-0.5, 0.86, 0], [-0.5, 0.52, 0], [-0.37, 0.26, 0]], 0.024, { ...GALVANISED, sides: 10, steps: 60 })
  b.group({ at: [1.12, 1.0, 0], turn: [0, 0, -0.62] }, () => {
    b.lathe([[0.044, -0.02], [0.05, 0], [0.05, 0.03], [0.036, 0.04], [0.05, 0.08], [0.105, 0.17], [0.11, 0.18], [0.104, 0.19]], { ...BRASS, sides: 36 })
    b.lathe([[0.104, 0.19], [0.06, 0.206], [0.001, 0.212]], { ...BRASS, color: "#7d6430", rough: 0.55, sides: 36 })
    for (const [ring, holes] of [[0, 1], [0.03, 6], [0.058, 11], [0.084, 16]]) for (let hole = 0; hole < holes; hole++) b.round(0.0062, 0.002, { at: [ring * cos((hole / holes) * PI * 2), 0.2125 - ring * ring * 2.1, ring * sin((hole / holes) * PI * 2)], color: "#1d1a12", rough: 0.9, sides: 6, edge: 0 })
  })
})

// A ball of twine, wound this way and that.
export const TWINE = { color: "#b59a62", is: "linen", rough: 0.92, size: 1.2 }
export const BALL = [1.12, 0.27, 1.2]
b.group({ at: BALL, turn: 0.5 }, () => {
  b.ball(0.235, { ...TWINE, color: "#8c7445", detail: 2 })
  for (let wind = 0; wind < 24; wind++) {
    const [a, c] = [random() * PI, random() * PI * 2]
    const axis = new THREE.Quaternion().setFromEuler(new THREE.Euler(a, c, 0))
    const aside = (random() - 0.5) * 0.16
    const points = Array.from({ length: 40 }, (_, i) => {
      const turn = (i / 39) * PI * 2 * 3
      const off = aside + (i / 39 - 0.5) * 0.1
      const r = Math.sqrt((0.243 + 0.0009 * wind) ** 2 - off ** 2) + 0.004 * sin(turn * 2 + wind)
      return new THREE.Vector3(cos(turn) * r, off, sin(turn) * r).applyQuaternion(axis).toArray()
    })
    b.tube(points, 0.0155, { ...TWINE, color: ["#b89c63", "#a98d55", "#c2a770"][wind % 3], sides: 5, steps: 84 })
  }
})
b.tube([[0.98, 0.05, 1.39], [0.84, 0.02, 1.54], [0.56, 0.018, 1.56], [0.3, 0.018, 1.46], [0.06, 0.018, 1.52], [-0.08, 0.018, 1.47]], 0.0155, { ...TWINE, sides: 6, steps: 60 })

// Florist's shears, black iron with wide loops, left a little open.
export const SHEARS = [-0.62, 0.035, 1.12]
b.group({ at: SHEARS, turn: 0.3 }, () => {
  for (const side of [-1, 1]) {
    b.group({ at: [0, side * 0.012, 0], turn: side * 0.15 }, () => {
      b.extrude([[-0.03, side * 0.06], [0.1, side * 0.085], [0.42, side * 0.055], [0.62, side * 0.004], [0.4, side * -0.016], [0.05, side * -0.03], [-0.06, side * -0.05]], 0.03, { color: "#3a4142", metal: 1, rough: 0.34, is: "brushed", size: 3, grain: "x", edge: 0.007 })
      b.tube([[-0.02, 0.015, side * 0.02], [-0.16, 0.015, side * -0.05], [-0.28, 0.015, side * -0.17], [-0.46, 0.015, side * -0.26], [-0.66, 0.015, side * -0.2], [-0.72, 0.015, side * -0.05], [-0.6, 0.015, side * 0.02], [-0.42, 0.015, side * -0.03], [-0.3, 0.015, side * -0.12]], (u) => 0.03 - 0.008 * u, { color: "#20272a", metal: 1, rough: 0.42, is: "cast", size: 2, sides: 10, steps: 50, caps: true })
    })
  }
  b.round(0.045, 0.03, { at: [0, 0.03, 0], color: "#737c7d", metal: 1, rough: 0.3, is: "polished", edge: 0.008 })
})

// What they have just cut: ends of stalk, each with a slanting face, and a leaf or two.
for (let piece = 0; piece < 15; piece++) {
  const [x, z, turn, long] = [-1.75 + random() * 1.5, 1.28 + random() * 0.55, random() * PI, 0.1 + random() * 0.22]
  const [dx, dz, r] = [cos(turn) * long, sin(turn) * long, 0.009 + random() * 0.006]
  b.tube([[x, r, z], [x + dx * 0.5, r + 0.004, z + dz * 0.5], [x + dx, r, z + dz]], r, { color: ["#6f9440", "#86a957", "#5c8038"][piece % 3], rough: 0.5, sides: 7, steps: 4, caps: true })
}

export const BUILT = b.geometry()

// ---------------------------------------------------------------- the wall and its windows
// Kept from the shadows: the sun has the room to itself, and only the bars of the windows are in its way.
const w = createBuilder({ edge: 0.01 })
const DEEP = "#1d0a07"
const FRAME = { color: "#211613", is: "painted", size: 4, rough: 0.34 }
const [left, right] = WINDOWS
const TOP = 6.4
for (const [from, to] of [[-10, left.x[0]], [left.x[1], right.x[0]], [right.x[1], END]]) w.box(to - from, TOP + 1, 0.1, { at: [(from + to) / 2, 0, WALL - 0.1], color: DEEP, is: "plaster", size: 3 })
for (const { x: [from, to], y: [low, high] } of WINDOWS) {
  const [wide, middle] = [to - from, (from + to) / 2]
  w.box(wide, low, 0.1, { at: [middle, 0, WALL - 0.1], color: DEEP, is: "plaster", size: 3 })
  // The reveal, and the stone it stands on.
  for (const side of [from + 0.03, to - 0.03]) w.box(0.06, high - low, 0.5, { at: [side, low, WALL - 0.24], ...FRAME })
  w.box(wide + 0.34, 0.09, 0.78, { at: [middle, low - 0.05, WALL - 0.13], color: "#c9ccc2", is: "marble", size: 5, rough: 0.3, edge: 0.02 })
}
export const TILE = [0.75, 0.375]
const tiles = [0, 1, 2].map((kind) => {
  // One tile: its glaze has run a little, so it is not quite flat, and thins at its edges.
  const one = createBuilder({ edge: 0 })
  const glaze = new THREE.PlaneGeometry(TILE[0], TILE[1], 10, 6)
  const points = glaze.attributes.position
  for (let i = 0; i < points.count; i++) {
    const [x, y] = [points.getX(i) / TILE[0], points.getY(i) / TILE[1]]
    const ease = (v) => 1 - Math.pow(Math.abs(v) * 2, 9)
    const swell = 0.004 * sin(x * 5 + kind * 2.1) * cos(y * 4 + kind) + 0.003 * sin(x * 11 + y * 7 + kind * 4)
    // The outer ring of points is gathered to the edge, for a tight round corner.
    const gather = (v) => Math.sign(v) * (Math.abs(v) * 2) ** 0.447 / 2
    points.setXYZ(i, gather(x) * TILE[0], gather(y) * TILE[1], 0.03 * ease(gather(x)) * ease(gather(y)) + swell * ease(x) * ease(y))
  }
  glaze.computeVertexNormals()
  one.add(glaze, { is: "painted", size: 1.6, rough: 0.17, bump: 0.35, paint: (x, y) => (Math.abs(x) > TILE[0] * 0.455 || Math.abs(y) > TILE[1] * 0.42 ? "#ebe2da" : "#ffffff") })
  return { geometry: one.geometry(), spots: [], shadow: false }
})
// What is left of a course, from `from` to `to`, beside the windows: whole, or cut to fit.
const beside = (from, to) => WINDOWS.reduce((left, { x: [a, b] }) => left.flatMap(([f, t]) => (t < a - 0.02 || f > b + 0.02 ? [[f, t]] : [[f, a - 0.02], [b + 0.02, t]].filter(([p, q]) => q - p > 0.05))), [[from, to]])
for (let row = 0; row < 17; row++) {
  for (let column = 0; column < 37; column++) {
    const x = -8.6 + (column + (row % 2) * 0.5) * (TILE[0] + 0.014)
    const y = 0.2 + row * (TILE[1] + 0.014)
    const colour = ["#681a15", "#751f19", "#5f1712", "#82261d", "#6c1c17", "#781f1a"][Math.floor(random() * 6)]
    for (const [from, to] of y > 0.65 ? beside(x - TILE[0] / 2, x + TILE[0] / 2) : [[x - TILE[0] / 2, x + TILE[0] / 2]]) {
      tiles[Math.floor(random() * 3)].spots.push({ at: [(from + to) / 2, y, WALL + 0.004 + 0.012 * random()], turn: [(random() - 0.5) * 0.026, (random() - 0.5) * 0.026, 0], scale: [(to - from) / TILE[0], 1, 1], tint: colour })
    }
  }
}

// The windows' bars, which do throw a shadow.
const bars = createBuilder({ edge: 0.012 })
for (const { x: [from, to], y: [low, high] } of WINDOWS) {
  const panes = Math.round((to - from) / 1.3)
  for (let i = 0; i <= panes; i++) {
    const edge = i === 0 || i === panes
    bars.box(edge ? 0.16 : 0.075, high - low, edge ? 0.14 : 0.1, { at: [from + ((to - from) * i) / panes + (i === 0 ? 0.06 : i === panes ? -0.06 : 0), low, WALL - 0.3], ...FRAME })
  }
  for (const y of [low + 0.02, low + 1.72, low + 3.44, low + 5.16]) bars.box(to - from, y === low + 0.02 ? 0.16 : 0.075, 0.1, { at: [(from + to) / 2, y, WALL - 0.3], ...FRAME })
}

// The ceiling, out of sight over the left end. It keeps the sun off the top of the wall there, so the light
// comes in under it on a slant and the words have shade to stand in.
const over = createBuilder({ edge: 0 })
over.box(20, 0.1, 15, { at: [-3, 7.6, 2.5], color: "#cfd4c9", is: "plaster", size: 4 })

export const TERRAIN = null
export const SCATTER = [{ geometry: w.geometry(), spots: [{ at: [0, 0, 0] }], shadow: false }, { geometry: bars.geometry(), spots: [{ at: [0, 0, 0] }] }, { geometry: over.geometry(), spots: [{ at: [0, 0, 0] }] }, ...tiles]
export const WATER = []
export const AIR = []
// What the windows let in besides the sun: it falls off along the wall and over what stands near them.
export const LAMPS = [{ at: [4.8, 5.4, -1.3], color: "#eef4ec", power: 9, reach: 11 }, { at: [10.9, 5.4, -1.3], color: "#eef4ec", power: 9, reach: 11 }]
export const ASSETS = SLATES.map(({ words, at: [x, z] }, index) => ({ text: words, at: [x + 0.004, 0.21, z + 0.0], turn: [LEAN, [0.12, -0.06, 0.08, -0.1][index], 0], width: 0.24, color: "#f1efe4", font: "display" }))
export const MOVING = []
export const PANELS = [
  { at: [(left.x[0] + left.x[1]) / 2, 3.6, WALL - 0.45], to: [3, 1, 3], size: [2.9, 5.6], color: "#eef4f2", power: 2.3 },
  { at: [(right.x[0] + right.x[1]) / 2, 3.6, WALL - 0.45], to: [10, 1, 3], size: [3.6, 5.6], color: "#eef4f2", power: 2.3 },
  // The shop's own door, behind whoever is looking: it fills the shade and shines in the tiles.
  { at: [1.5, 4.6, 10], to: [1, 1, -1], size: [2.2, 7], color: "#fbf8ee", power: 3.4 },
  { at: [9.2, 7.5, 9], to: [7, 1, -1], size: [5, 4], color: "#f3f5ee", power: 2.2 },
]
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }
export const SETTING = {
  sun: 1, ambient: 1, lampShade: 0, fog: 0, shadow: [6, 8], sunAt: 20, bias: [-0.00025, 0.012], near: 0.08, floor: -1.7, evenFog: true,
  shade: 1, shadeBox: [-9.5, -1.8, -3, 14, 7, 3.2], rim: 0, bounce: 1, soft: 2.6, wind: 0,
  picture: { exposure: 1, contrast: 1.06, colour: 1.05, vignette: 0.2, bloom: 0.4, corners: 0.7, reach: 0.25 },
}
export const EVERYTHING = 4
