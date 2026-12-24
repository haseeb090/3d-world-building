// A wall painted one deep teal, a pavement in the sun, and past the end of the wall a low sea wall
// with the water behind it. The bicycle that stands here is made in ../cycle, a part at a time, and
// drawn by ../cycle/Bicycle.js.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up,
// at life size: x runs along the street, and the visitor stands on +z of it, looking at the wall.
import { bicycle } from "../cycle/parts.js"
import { createBuilder, seeded } from "./build.js"
import { grass, grow, leaf } from "./flora.js"

export const WALL = -0.62 // the face of the painted wall
export const CORNER = 2.5 // where it ends, and the sea wall begins
export const PARAPET = 0.88 // how high that one stands
const SEA = -3.4

export const BICYCLE = bicycle()

const random = seeded(73)
const between = (low, high) => low + (high - low) * random()
const b = createBuilder({ edge: 0.012 })
const TEAL = "#0c6574"

// The pavement: a narrow course of stones along the foot of the wall, a hair lower so that no bright edge
// is drawn along it, then broad slabs poured in place, so broad that no joint runs under the words.
const paving = { edge: 0.005, is: "concrete", size: 1.1, bump: 0.22, dark: 0.92, light: 1.05 }
const [EDGE, STONE, SLAB] = [-0.2, 1.16, 8.4]
for (let index = -9; index < 12; index++) b.box(STONE - 0.007, 0.12, 0.713, { ...paving, at: [1.8 + (index + 0.5) * STONE, -0.1225, EDGE - 0.36], color: ["#c0b9ac", "#c9c2b6", "#bdb7ab", "#c5beb0"][(index * 5 + 60) % 4] })
for (const column of [-2, -1, 0, 1]) for (const row of [0, 1]) b.box(SLAB - 0.008, 0.12, 3.592, { ...paving, at: [6.6 + (column + 0.5) * SLAB, -0.12, EDGE + 1.8 + row * 3.6], color: (column + row) & 1 ? "#ccc6ba" : "#cfc9be" })
b.box(25, 0.1, 8, { at: [1.6, -0.113, 2.4], edge: 0, color: "#8b8272", is: "soil" })
// The joint between the two runs the whole length: filled with dark sand, as from this low it would not be seen.
b.box(24, 0.12, 0.02, { at: [1.6, -0.1207, EDGE], edge: 0, color: "#575148", is: "soil" })

// The painted wall, on a low plinth of the same paint a shade deeper.
b.box(CORNER + 7, 4.6, 0.34, { at: [CORNER / 2 - 3.5, 0, WALL - 0.17], edge: 0.02, color: TEAL, is: "plaster", size: 0.9, bump: 1.15, dark: 0.84, light: 1.09, rough: 0.8 })
b.box(CORNER + 7.03, 0.13, 0.37, { at: [CORNER / 2 - 3.5, 0, WALL - 0.165], edge: 0.014, color: "#094b58", is: "plaster", size: 0.5, bump: 1, dark: 0.82, light: 1.12, rough: 0.8 })
// Two hairlines in the render, as every wall of that age has.
for (const points of [[[-1.05, 2.04], [-1.0, 1.86], [-1.03, 1.72], [-0.965, 1.59], [-0.98, 1.48]], [[1.98, 0.12], [1.94, 0.2], [1.99, 0.33], [1.95, 0.44], [2.0, 0.6]]]) b.tube(points.map(([x, y]) => [x, y, WALL]), (u) => 0.0011 * (1 - 0.7 * u), { sides: 5, steps: 26, color: "#083b45" })

// The sea wall: pale render under a rounded coping.
b.box(9, PARAPET - 0.09, 0.3, { at: [CORNER + 4.5, 0, WALL - 0.17], edge: 0.01, color: "#d0d4d2", is: "plaster", size: 1.3, bump: 1.1, dark: 0.8, light: 1.05 })
for (let index = 0; index < 8; index++) b.box(1.182, 0.09, 0.4, { at: [CORNER + 0.6 + index * 1.19, PARAPET - 0.09, WALL - 0.17], edge: 0.03, color: "#dcdedb", is: "concrete", size: 0.6, bump: 0.5, dark: 0.88, light: 1.05 })

// Two headlands across the bay, paler the farther off.
const ridge = (from, to, tall, z, color, seed) => {
  const own = seeded(seed)
  const waves = [1.3, 2.9, 6.1, 13, 29].map((often) => [often, own() * 6.28, 0.42 / often ** 0.72])
  const top = Array.from({ length: 141 }, (_, index) => {
    const u = index / 140
    return [from + (to - from) * u, -tall * Math.min(1, u * 1.9) ** 0.8 * (0.62 + waves.reduce((sum, [often, at, much]) => sum + Math.sin(u * often * 6.28 + at) * much, 0) * 0.5) - 0.5]
  })
  b.extrude([...top, [to, 6], [from, 6]], 40, { at: [0, SEA, z], turn: [Math.PI / 2, 0, 0], color, is: "turf", size: 60, bump: 0.6 })
}
ridge(96, 720, 74, -900, "#3f7286", 5)
ridge(176, 640, 46, -640, "#1f5452", 11)
// And one small boat on its way home.
b.group({ at: [34, SEA, -330], turn: [0, 0.5, -0.09] }, () => {
  b.skin([0, 0.35, 0.7, 1].map((up) => [0, 0.5, 1].map((back) => [-back * 4.2 * (1 - up), 1.4 + up * 9.6, Math.sin(Math.PI * back) * 0.7 * (1 - up)])), { thick: 0.05, color: "#f2efe4", is: "linen", size: 3 })
  b.skin([0, 0.35, 0.7, 1].map((up) => [0, 0.5, 1].map((back) => [0.35 + back * 2.8 * (1 - up), 1.2 + up * 7.4, Math.sin(Math.PI * back) * 0.6 * (1 - up)])), { thick: 0.05, color: "#e2a422", is: "linen", size: 3 })
  b.cylinder(0.05, 0.08, 11.4, { at: [0.12, 0.6, 0], color: "#c9b48a" })
  b.cushion(8.4, 1.5, 2.3, { at: [-0.4, -0.35, 0], puff: 0.7, color: "#f4f1e8" })
})

export const BUILT = b.geometry()

// A palm above and behind the visitor. It is never seen, only its shadow on the wall.
function frond(seed) {
  const own = seeded(seed * 911 + 5)
  const vary = (low, high) => low + (high - low) * own()
  const g = createBuilder({ sway: true })
  const long = vary(1.5, 1.9)
  const spine = (u) => [long * (u - 0.1 * u * u), long * (0.34 * u - 0.52 * u * u), 0]
  g.tube([0, 0.33, 0.66, 1].map(spine), (u) => 0.012 * (1 - 0.8 * u), { sides: 6, steps: 12, color: "#5d7a3c" })
  for (let index = 0; index < 46; index++) {
    const u = 0.1 + (index / 46) * 0.9
    const [x, y] = spine(u)
    for (const side of [1, -1]) grow(g, leaf({ length: long * 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.78 + 0.2)) ** 0.7 * vary(0.88, 1.08), width: 0.03, color: "#4b7437", fold: 0.2, curl: 0.5, steps: 3, sway: 0.05 * u }), { at: [x, y, 0], turn: [vary(-0.12, 0.2), side * (1.05 - 0.45 * u) + Math.PI / 2, side * vary(-0.05, 0.12)] })
  }
  return g.geometry()
}
const CROWN = [-0.2, 3.36, 2.4]
// What the wind has left at the foot of the wall, and what grows there.
const dry = (color, length, width) => {
  const g = createBuilder({ sway: true })
  grow(g, leaf({ length, width, color, fold: 0.5, curl: 0.5, steps: 4 }))
  return g.geometry()
}
const lying = (count, far) => Array.from({ length: count }, () => ({ at: [between(-3, 6), 0.004, WALL + 0.04 + between(0, 1) ** 2.4 * far], turn: [between(-0.1, 0.1), between(0, 6.28), between(-0.5, 0.5)], scale: between(0.7, 1.25) }))
export const SCATTER = [
  ...[1, 2, 3].map((seed) => ({
    geometry: frond(seed),
    afloat: true,
    spots: [0, 1, 2].map((index) => ({ at: CROWN, turn: [0, (index * 3 + seed) * 0.7 + 0.3, 0], scale: 1 })),
  })),
  { geometry: dry("#8f7a3a", 0.052, 0.017), afloat: true, spots: lying(34, 0.34) },
  { geometry: dry("#6f6a34", 0.15, 0.011), afloat: true, spots: lying(12, 0.5) },
  { geometry: grass({ seed: 4, blades: 16, height: 0.075, spread: 0.05, width: 0.0042, colors: ["#3c5a2b", "#8aa552", "#c0ad66"], bend: 0.7 }), afloat: true, spots: [-1.62, -1.55, -0.98, 0.33, 0.39, 1.46, 1.52, 1.58, 2.3, 2.47, 2.53, 4.6, 4.68, 5.4].map((x) => ({ at: [x, 0, WALL + 0.022], turn: x * 9, scale: between(0.6, 1.2) })) },
]

export const TERRAIN = null
export const WATER = [{ at: [CORNER + 40, SEA, -322], size: [1600, 636], color: "#07809c", shallow: "#1b9bb0", waves: 1.6, foam: 0, clear: 2, bed: false }]
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const SETTING = {
  sun: 1.1, ambient: 1, fog: 0.3, shadow: [2.2, 2.2], sunAt: 6, bias: [-0.0003, 0.004], near: 0.05,
  shadeBox: [-4, -0.2, -0.9, 6, 2.2, 1.9], rim: 0, bounce: 1, soft: 1.05, wind: 0.6, mist: 0.4,
  clouds: { cover: 0.42, tall: 0.85, size: 1.1, drift: 1, soft: 0.5 },
  picture: { exposure: 1, contrast: 1.1, colour: 1.08, vignette: 0.12, bloom: 0.4, shadows: "#7d8488", reach: 0.2 },
}
