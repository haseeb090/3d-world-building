import { createBuilder } from "./build.js"

// The world of this site: a tall black hall hung with silk. The hall is built here; the cloth is
// not: LENGTHS says what hangs where, and Silks.js hangs it, moves it and lights it.
// Metres; the visitor walks toward -z, x is to the right.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const EVERYTHING = 4

export const HALL = { wide: 7.4, tall: 10, back: 34, end: -27 }
export const RAIL = 8.4 // how high the rails are
export const DRESS = [0, 0, -16.5]

// The five dyes. `clear` is what one layer lets straight through (two layers multiply), `body` the
// light the threads themselves give back, `shine` the colour of the light along a fold.
export const SILKS = {
  emerald: { clear: [0.1, 0.62, 0.32], body: [0.006, 0.44, 0.17], shine: [0.2, 0.95, 0.5] },
  saffron: { clear: [0.72, 0.36, 0.05], body: [0.96, 0.32, 0.006], shine: [1, 0.6, 0.06] },
  ultramarine: { clear: [0.08, 0.22, 0.82], body: [0.01, 0.075, 0.72], shine: [0.09, 0.34, 1] },
  ivory: { clear: [0.9, 0.86, 0.74], body: [0.9, 0.75, 0.5], shine: [1, 0.93, 0.76] },
  crimson: { clear: [0.72, 0.035, 0.05], body: [0.5, 0.004, 0.016], shine: [0.95, 0.055, 0.035] },
  gown: { body: [0.3, 0.002, 0.013], shine: [1, 0.045, 0.045] }, // the crimson again, lined, so no light comes through
}

// The lengths, from the front of the hall to the back. Each hangs from its outer edge (`from`) to
// `shut` when it is let go and to `drawn` when it is drawn aside, `cloth` metres of it in `folds`.
// Those of one `row` move together: a journey's poses say when. `loose` is how much the air moves
// it (two that overlap hang most of a metre apart, or they would meet), `lamp` the light behind it
// and how softly it falls away, `heavy` a denser silk, `fine` how finely it is drawn.
export const LENGTHS = [
  { silk: "emerald", row: "first", z: 8, from: -7.2, shut: -3.7, drawn: -5.2, cloth: 5.7, folds: 8, loose: 1.1 },
  { silk: "emerald", row: "first", z: 8, from: 7.2, shut: 3.7, drawn: 5.2, cloth: 5.7, folds: 8, loose: 1.1 },
  { silk: "saffron", row: "second", z: 3.5, from: -7.0, shut: -2.2, drawn: -5.0, cloth: 7.6, folds: 10 },
  { silk: "ultramarine", row: "second", z: 3.5, from: 7.0, shut: 2.2, drawn: 5.0, cloth: 7.6, folds: 10 },
  { silk: "crimson", row: "third", z: -2, from: -4.9, shut: 0.14, drawn: -2.7, cloth: 8, folds: 11, loose: 0.8, lamp: [-0.6, 4.4, -5.4, 7] },
  { silk: "crimson", row: "third", z: -2.8, from: 4.9, shut: -0.14, drawn: 2.7, cloth: 8, folds: 11, loose: 0.8, lamp: [0.6, 4.4, -5.4, 7] },
  { silk: "saffron", row: "fourth", z: -7.5, from: -6.2, shut: -1.3, drawn: -3.6, cloth: 7.7, folds: 10, loose: 0.8 },
  { silk: "saffron", row: "fourth", z: -7.5, from: 6.2, shut: 1.3, drawn: 3.6, cloth: 7.7, folds: 10, loose: 0.8 },
  { silk: "ultramarine", row: "fifth", z: -11.5, from: -5.4, shut: -0.8, drawn: -3.3, cloth: 5.8, folds: 14, loose: 0.15, lamp: [-2.6, 1.3, -13, 2], heavy: 20, fine: 280 },
  { silk: "emerald", row: "sixth", z: -19.6, from: -6.4, shut: -2.5, drawn: -3.1, cloth: 6.2, folds: 9, loose: 0.36, lamp: [-4.1, 2.4, -21.4, 4], fine: 84 },
  { silk: "ultramarine", row: "sixth", z: -19.6, from: 6.7, shut: 3, drawn: 3.4, cloth: 6.2, folds: 9, loose: 0.36, lamp: [4.4, 2.4, -21.4, 4] },
  { silk: "emerald", row: "sixth", z: -12.8, from: 7, shut: 3.6, drawn: 4.4, cloth: 6.6, folds: 9, loose: 0.6, lamp: [2, 4.2, -15.6, 14] },
  { silk: "ultramarine", row: "table", z: 18.3, from: -7.2, shut: -1.5, drawn: -4, cloth: 8.4, folds: 10, loose: 0.36, lamp: [-4.2, 2.2, 15.9, 6] },
  { silk: "emerald", row: "table", z: 19.2, from: 7.2, shut: -2.4, drawn: 4, cloth: 14, folds: 17, loose: 0.36, lamp: [2, 2.2, 16.8, 3] },
  { silk: "crimson", row: "table", z: 22.6, from: -7.2, shut: -4.3, drawn: -5, cloth: 5.6, folds: 7, loose: 0.36 },
  { silk: "crimson", row: "table", z: 22.6, from: 7.2, shut: 3.5, drawn: 4.6, cloth: 7, folds: 9, loose: 0.36 },
  { silk: "ivory", row: "last", z: -23, from: -6.4, shut: 6.4, drawn: 6.2, cloth: 15.6, folds: 23, loose: 0.3, lamp: [0.1, 2, -26, 6], fine: 240 },
]

// The soft lights round the dress: the key, a tall one well to its left, so that every fold has a
// bright side and a dark one; a narrow one behind it to the right that draws its edge; a weak broad
// one in front, and a low one that rakes across the train.
const round = (x, y, z) => [DRESS[0] + x, y, DRESS[2] + z]
export const BOXES = [
  { at: round(-3.1, 1.9, 1.3), to: round(0, 0.8, 0), size: [1.1, 3.0], color: "#fff0dc", power: 15 },
  { at: round(2.9, 2.1, -2.0), to: round(0, 0.9, 0), size: [0.6, 3.0], color: "#ffe6c4", power: 11 },
  { at: round(2.6, 1.6, 4.4), to: round(0, 0.6, 0), size: [2.4, 1.6], color: "#ffd9b0", power: 0.8 },
  { at: round(2.3, 1.7, -0.7), to: round(0.8, 0, 0.6), size: [0.7, 1.2], color: "#fff4e4", power: 7 },
]

// The other end of the hall: a long table, and the silks as they come, on the roll. The first of
// them runs off its roll toward the visitor.
export const TABLE = { top: 0.88, near: 26.4, far: 21.6, wide: 1.62 }
const lying = (z, radius, x = 0) => [x, TABLE.top + radius + 0.006, z]
export const BOLTS = [
  { silk: "saffron", at: lying(24.62, 0.108), turn: 0, radius: 0.108, long: 1.36 },
  { silk: "crimson", at: lying(24.02, 0.1, 0.05), turn: 0.1, radius: 0.1, long: 1.36 },
  { silk: "ultramarine", at: lying(23.52, 0.112, -0.03), turn: -0.05, radius: 0.112, long: 1.36 },
  { silk: "emerald", at: [0.02, TABLE.top + 0.276, 23.78], turn: 0.24, radius: 0.094, long: 1.36 },
  { silk: "ivory", at: lying(22.95, 0.104, 0.02), turn: -0.16, radius: 0.104, long: 1.36 },
]
export const TABLE_BOXES = [
  { at: [-2.9, 2.9, 28.2], to: [0, 0.8, 25.2], size: [1.8, 2.4], color: "#fff0dc", power: 15 },
  { at: [2.8, 2.4, 22.2], to: [0, 0.8, 24.4], size: [0.9, 2.6], color: "#ffe6c4", power: 14 },
  { at: [0.2, 3.9, 23.2], to: [0, 0.8, 24.6], size: [2.8, 0.9], color: "#fff4e4", power: 8 },
]

const b = createBuilder({ edge: 0.004 })
const { wide, tall, back, end } = HALL
const STONE = { color: "#85878c", rough: 0.09, metal: 1, edge: 0.002 }

// The floor: polished black slabs, laid with a hair of a joint.
const SLAB = [2.96, 3.05]
for (let x = 0; x < 5; x++) for (let z = 0; z < 20; z++) b.box(SLAB[0] - 0.002, 0.2, SLAB[1] - 0.002, { ...STONE, at: [(x - 2) * SLAB[0], -0.2, back - (z + 0.5) * SLAB[1]] })

// One round slab, that turns with the dress, in a dark joint of its own.
b.cylinder(2.504, 2.504, 0.05, { at: [DRESS[0], -0.0498, DRESS[2]], sides: 160, color: "#020202", rough: 0.9, edge: 0 })
b.cylinder(2.5, 2.5, 0.05, { ...STONE, at: [DRESS[0], -0.0496, DRESS[2]], sides: 160, edge: 0 })

// The table: a thick black-stained top on square legs, joined by rails. BOARDS is what it is made of.
export const BOARDS = []
{
  const { top, near, far, wide: across } = TABLE
  const long = near - far
  const middle = (near + far) / 2
  const WOOD = { is: "wood", color: "#1b120c", rough: 0.42 }
  const add = (size, at, edge) => {
    BOARDS.push({ size, at })
    b.box(...size, { ...WOOD, at, edge })
  }
  for (let board = 0; board < 5; board++) add([across / 5 - 0.003, 0.055, long - 0.02], [((board - 2) * across) / 5, top - 0.057, middle], 0.016)
  for (const x of [-1, 1]) {
    add([0.05, 0.1, long - 0.5], [x * (across / 2 - 0.12), top - 0.155, middle], 0.004)
    for (const z of [far + 0.3, middle, near - 0.3]) add([0.09, top - 0.055, 0.09], [x * (across / 2 - 0.12), 0, z], 0.008)
  }
  for (const z of [far + 0.3, middle, near - 0.3]) add([across - 0.3, 0.07, 0.05], [0, 0.2, z], 0.004)
}

// A ceiling too high to matter, and the two ends of the hall. The side walls take the silks' colours
// (Silks.js draws them).
b.box(wide * 2 + 0.6, 0.2, back - end, { at: [0, tall, (back + end) / 2], color: "#040404", rough: 0.9, edge: 0 })
for (const z of [back + 0.1, end - 0.1]) b.box(wide * 2 + 0.6, tall, 0.2, { at: [0, 0, z], color: "#050505", rough: 0.9, edge: 0 })

// The rods the rails hang on.
for (const z of new Set(LENGTHS.map((length) => length.z))) for (const x of [-6, -3, 0, 3, 6]) b.cylinder(0.008, 0.008, tall - RAIL, { at: [x, RAIL + 0.07, z], color: "#4a4742", rough: 0.4, metal: 1 })

export const BUILT = b.geometry()

export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }

export const LAMPS = [
  { at: [-1.3, 4.6, 25.4], aim: [1.3, -3.7, -0.7], color: "#ffe9cc", power: 110, reach: 9, wide: 0.36, soft: 1, shadow: true },
]

export const PANELS = [
  { at: [0, 9.2, -16], to: DRESS, size: [5, 6], color: "#fff0d8", power: 1.4 },
  { at: [-2.6, 1.3, 29.2], to: [0, 0.5, 25.4], size: [1.4, 2.2], color: "#ffe9cc", power: 3 }, // the table's legs
]

export const AIR = []

export const SETTING = {
  sun: 0,
  ambient: 0.35,
  fog: 0,
  shadow: [5, 12],
  sunAt: 9,
  bias: [-0.0003, 0.012],
  near: 0.2,
  sunY: 1.1,
  evenFog: true,
  shadeBox: [-1.6, -0.1, 21, 1.6, 1.7, 27.6],
  bounce: 1,
  rim: 0,
  picture: { exposure: 1.1, contrast: 1.06, colour: 1.05, bloom: 0.4, reach: 0.3, corners: 0.3, vignette: 0.22 },
}
