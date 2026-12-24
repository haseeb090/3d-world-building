// A Victorian palm house on a humid morning: white iron and curved glass (house.js), planted like a
// jungle in good order (plants.js), with a bench where new plants are raised and a round pond under
// the apse. It is here as an example of an interior full of growing things: light that comes through
// leaves, a wet floor and a still pond that give back what stands over them, and air thick enough
// for the sun to stand in it.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up.
// The home journey walks in at the front and up the nave, toward -z and the pond.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { climber, fern, strew } from "./flora.js"
import { APSE, BAY, BAYS, COLUMNS, END, FROM, GALLERY, NAVE, PANEL, RIBS, TURNS, WALK, WALL, bars, bracket, column, deck, frame, post, railing, rib, stair } from "./house.js"
import { useSurface } from "./surface.js"
import { arum, banana, creeper, dancingLady, elephantEar, fanPalm, ginger, lilyLeaf, monstera, mothOrchid, nestFern, pad, palm, treeFern } from "./plants.js"

const TAU = Math.PI * 2
const random = seeded(18480713)
const between = (a, b) => a + (b - a) * random()
const mix = (a, b, u) => a + (b - a) * u

// The places the journeys name.
export const POND = [0, 0, END]
export const POOL = 2.9 // its radius
export const STAIR = [2.95, 0, -8.7]
export const BENCH = [-2.78, 0.88, -4.65] // the middle of its top, between the shadows of two ribs
export const ORCHID = [BENCH[0] - 0.2, BENCH[1], BENCH[2] - 0.12]
export const LILY = [0.58, 0, END + 1.5] // where the sun comes in under the gallery
export const EVERYTHING = 4
export const SUN_TURN = 4.57 // where the sun stands (a journey's sunSpin)

const SOIL = 0.12
const PATH = 1.5 // half the width of the walk
const RING = 4.42 // where the walk round the pond ends

// ---------------------------------------------------------------- the floor
const b = createBuilder({ edge: 0.008 })
const stone = (color = "#8d8776") => ({ color, is: "concrete", rough: 0.42, vary: 0.6 })
const bed = { color: "#37291d", is: "soil", rough: 0.96 }
const [GRATE, MARGIN] = [0.2, 0.4] // half the grating's width, and where the stone beside it ends
const mortar = { color: "#231d18", is: "soil", rough: 0.7, size: 0.4 }
const arc = (r, from, to, count) => Array.from({ length: count + 1 }, (_, step) => {
  const a = mix(from, to, step / count)
  return [Math.cos(a) * r, END - Math.sin(a) * r]
})

// What the bricks are bedded in, cut round the pond and along the channel under the grating.
const meet = END + Math.sqrt((RING + 0.08) ** 2 - PATH ** 2)
const channel = [[-GRATE - 0.02, FROM - 0.02], [GRATE + 0.02, FROM - 0.02], [GRATE + 0.02, meet + 0.6], [-GRATE - 0.02, meet + 0.6]]
b.extrude([[-PATH - 0.1, FROM], [PATH + 0.1, FROM], ...arc(RING + 0.1, -1.2, Math.PI + 1.2, 60)], 0.2, { at: [0, -0.214, 0], holes: [arc(POOL + 0.1, 0, TAU, 60), channel], ...mortar })
b.box(1.9, 0.2, 2.9, { at: [-2.45, -0.212, BENCH[2]], ...mortar })
b.box(2.5, 0.2, 2.1, { at: [2.7, -0.212, STAIR[2]], ...mortar })

// Beds of dark soil either side, with a bay cut out for the bench and one for the stair.
const bound = (side, near, far, deep) => [
  [side * PATH, FROM], [side * PATH, near], [side * deep, near], [side * deep, far], [side * PATH, far],
  ...arc(RING + 0.08, side > 0 ? -Math.acos(PATH / (RING + 0.08)) : Math.PI + Math.acos(PATH / (RING + 0.08)), side > 0 ? 0 : Math.PI, 16),
  [side * WALL, END], [side * WALL, FROM],
]
b.extrude(bound(1, STAIR[2] + 1.05, STAIR[2] - 1.05, 3.95), 0.3, { at: [0, SOIL - 0.3, 0], ...bed })
b.extrude(bound(-1, BENCH[2] + 1.45, BENCH[2] - 1.45, 3.4), 0.3, { at: [0, SOIL - 0.3, 0], ...bed })
b.extrude([...arc(RING + 0.08, 0, Math.PI, 40), ...arc(WALL, Math.PI, 0, 40)], 0.3, { at: [0, SOIL - 0.3, 0], ...bed })

// The pond: a ring of stone blocks, mossy at their feet, and a dark basin.
for (let block = 0; block < 22; block++) {
  const [from, to] = [((block + 0.012) / 22) * TAU, ((block + 0.988) / 22) * TAU]
  const rows = Array.from({ length: 5 }, (_, step) => {
    const a = mix(from, to, step / 4)
    return [[POOL + 0.33, -0.05], [POOL + 0.33, 0.1], [POOL + 0.32, 0.2], [POOL + 0.27, 0.245], [POOL + 0.06, 0.25], [POOL + 0.01, 0.22], [POOL, 0.1], [POOL, -0.05]].map(([r, y]) => [Math.cos(a) * r, y, END - Math.sin(a) * r])
  })
  b.skin(rows, { closed: true, caps: true, fine: 1, ...stone(["#9a9482", "#8c8775", "#a39c89", "#928b76"][block % 4]), rough: 0.5 })
}
b.lathe([[POOL + 0.005, 0.12], [POOL - 0.02, -0.8], [0.001, -0.8]], { sides: 64, at: POND, color: "#20301f", is: "moss", rough: 0.9 })

// The grating down the middle, over the hot pipes, between two lines of stone.
b.box(GRATE * 2 + 0.1, 0.02, FROM - meet - 0.6, { at: [0, -0.24, (FROM + meet + 0.6) / 2], color: "#0a0c0a", rough: 0.98, edge: 0 })
for (const side of [-1, 1]) b.cylinder(0.055, 0.055, FROM - meet - 0.7, { at: [side * 0.09, -0.16, FROM - 0.05], turn: [-Math.PI / 2, 0, 0], sides: 10, color: "#4a4038", is: "cast", rough: 0.7 })
for (let slab = 0; slab < 30; slab++) {
  const z = FROM - 0.31 - slab * 0.62
  if (z < meet + 0.6) break
  for (const side of [-1, 1]) b.box(MARGIN - GRATE - 0.004, 0.05, 0.612, { at: [side * (GRATE + MARGIN) / 2, -0.0465, z], ...stone(["#7e796b", "#8b8574", "#747061"][(slab + (side > 0 ? 1 : 0)) % 3]), rough: 0.3 })
}

// ---------------------------------------------------------------- the stair, the bench
b.group({ at: STAIR }, () => stair(b, { from: Math.PI * 0.86 }))
// The post its opening in the gallery's railing ends on (the other side has a panel's own).
post(b, [WALK, 0, FROM - 19 * PANEL])

const clay = (color = "#b86d44") => ({ color, is: "clay", rough: 0.78 })
const brass = { color: "#b98f45", metal: 1, rough: 0.26 }
const iron = { color: "#2b332d", is: "cast", rough: 0.5 }
const timber = (color) => ({ color, is: "wood", rough: 0.62 })
const pot = (at, r = 0.07, high = 0.13, color) => {
  b.lathe([[0.001, 0], [r * 0.68, 0], [r * 0.7, 0.004], [r * 0.93, high * 0.76], [r * 1.04, high * 0.765], [r * 1.06, high * 0.78], [r * 1.08, high * 0.985], [r * 1.05, high], [r * 0.95, high], [r * 0.93, high * 0.86], [0.001, high * 0.85]], { at, sides: 28, ...clay(color), edge: 0.002 })
  b.round(r * 0.93, 0.01, { at: [at[0], at[1] + high * 0.84, at[2]], color: "#3a2c1f", is: "moss", rough: 0.95 })
}
export const POTS = []
b.group({ at: [BENCH[0], 0, BENCH[2]] }, () => {
  // Slats on an iron frame, the ends cast with scrolls.
  for (let slat = 0; slat < 7; slat++) b.box(0.098, 0.026, 2.5, { at: [-0.33 + slat * 0.11, BENCH[1] - 0.026, 0], ...timber(["#8a6a48", "#7d5f40", "#937350"][slat % 3]), grain: "z", edge: 0.004 })
  for (const z of [-1.05, 0, 1.05]) {
    b.box(0.8, 0.05, 0.04, { at: [0, BENCH[1] - 0.08, z], ...iron })
    for (const x of [-0.34, 0.34]) b.lathe([[0.03, 0], [0.034, 0.02], [0.014, 0.08], [0.014, 0.4], [0.024, 0.43], [0.014, 0.46], [0.014, 0.72], [0.026, 0.8]], { at: [x, 0, z], sides: 10, ...iron })
    for (const side of [-1, 1]) b.tube(Array.from({ length: 16 }, (_, step) => {
      const a = 0.4 + (step / 15) * 5
      const r = 0.12 * (1 - (step / 15) * 0.7)
      return [side * (0.2 - Math.cos(a) * r), 0.62 + Math.sin(a) * r, z]
    }), 0.009, { sides: 5, steps: 26, ...iron })
  }
  for (const x of [-0.41, 0.41]) b.box(0.02, 0.07, 2.54, { at: [x, BENCH[1] - 0.035, 0], ...timber("#6d5238"), grain: "z" })
})
// Pots along it, small in front and larger behind; what stands in them is set down below.
const stand = (x, z, r, high, kind, color) => {
  const at = [BENCH[0] + x, BENCH[1], BENCH[2] + z]
  pot(at, r, high, color)
  POTS.push({ at: [at[0], at[1] + high * 0.85, at[2]], kind })
}
stand(-0.2, -0.12, 0.075, 0.135, "orchid")
stand(-0.2, 0.42, 0.075, 0.13, "gold", "#ad653e")
stand(-0.24, -1.14, 0.08, 0.14, "orchid", "#c07c50")
for (const [x, z] of [[0.24, 0.08], [0.27, 0.27], [0.24, 0.46], [0.1, 0.62], [0.27, 0.66], [0.29, -0.44], [0.05, -0.62], [0.3, -0.72], [0.02, 0.84], [0.2, 0.88], [-0.31, 0.14], [-0.02, -0.38]]) stand(x + between(-0.015, 0.015), z + between(-0.015, 0.015), 0.042, 0.075, "seedling", ["#b86d44", "#c07c50", "#ad653e"][Math.floor(random() * 3)])
// The can that waters them, and the brass syringe that mists them.
b.group({ at: [BENCH[0] + 0.13, BENCH[1], BENCH[2] - 1.0], turn: 0.5 }, () => {
  const enamel = { color: "#2f5b46", is: "painted", rough: 0.28 }
  b.lathe([[0.001, 0], [0.1, 0], [0.104, 0.006], [0.104, 0.17], [0.1, 0.18], [0.055, 0.2], [0.05, 0.22], [0.046, 0.22], [0.046, 0.2], [0.001, 0.19]], { sides: 36, ...enamel, edge: 0.002 })
  b.tube([[0.095, 0.05, 0], [0.2, 0.13, 0], [0.32, 0.27, 0], [0.36, 0.31, 0]], (u) => mix(0.02, 0.0105, u), { sides: 12, ...enamel })
  b.group({ at: [0.355, 0.305, 0], turn: [0, 0, -0.9] }, () => b.lathe([[0.011, 0], [0.012, 0.02], [0.036, 0.05], [0.036, 0.056], [0.001, 0.062]], { sides: 24, ...brass }))
  b.tube([[-0.1, 0.05, 0], [-0.17, 0.12, 0], [-0.13, 0.24, 0], [0, 0.3, 0], [0.07, 0.2, 0]], 0.009, { sides: 9, steps: 30, ...brass })
})
b.group({ at: [BENCH[0] + 0.12, BENCH[1] + 0.024, BENCH[2] + 0.2], turn: [0, 0.55, 0] }, () => {
  b.cylinder(0.021, 0.021, 0.2, { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0], sides: 24, ...brass })
  b.lathe([[0.021, 0], [0.025, 0.006], [0.025, 0.014], [0.012, 0.03], [0.012, 0.045], [0.017, 0.05], [0.017, 0.058], [0.001, 0.06]], { at: [0, 0, 0.2], turn: [Math.PI / 2, 0, 0], sides: 24, ...brass })
  b.cylinder(0.0055, 0.0055, 0.1, { at: [0, 0, -0.1], turn: [Math.PI / 2, 0, 0], sides: 10, ...brass })
  b.lathe([[0.001, 0], [0.012, 0.002], [0.014, 0.05], [0.009, 0.075], [0.001, 0.08]], { at: [0, 0, -0.17], turn: [Math.PI / 2, 0, 0], sides: 18, ...timber("#5b3a23") })
})
// Where the glass bells stand (Palmhouse.js draws the glass).
export const BELLS = [[BENCH[0] + 0.05, BENCH[1], BENCH[2] - 0.62, 0.11, 0.25], [BENCH[0] + 0.02, BENCH[1], BENCH[2] + 0.84, 0.085, 0.19]]

// Tall pots by the walk, glazed the blue of old conservatory ware.
export const JARS = [[-1.98, -9.0], [1.98, -11.7]]
for (const [x, z] of JARS) {
  b.lathe([[0.001, 0], [0.15, 0], [0.17, 0.02], [0.17, 0.05], [0.13, 0.08], [0.16, 0.16], [0.235, 0.34], [0.25, 0.44], [0.225, 0.52], [0.23, 0.55], [0.265, 0.57], [0.265, 0.6], [0.24, 0.61], [0.22, 0.56], [0.001, 0.54]], { at: [x, SOIL, z], sides: 44, color: "#1f4f6b", is: "tiles", with: "#1b4560", size: 3, rough: 0.12, edge: 0.006 })
}

frame(b)

// Creeper up some of the columns and along the gallery's edge.
const up = (spot, seed, high = 4.6) => {
  const leaves = createBuilder({ sway: true })
  climber(leaves, Array.from({ length: 6 }, (_, step) => [Math.sin(step * 1.3 + seed) * 0.05, 0.1 + (step / 5) * high, Math.cos(step * 1.7 + seed) * 0.05]), { seed, leaves: 420, leaf: 0.085, wide: 0.34, facing: [-1, 0, 0.2], colors: ["#28502a", "#86ab4a"], hang: 0.6 })
  return leaves.geometry()
}

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down many times
// One brick, its top a little proud of the bed and its edges worn.
const brick = (() => {
  const [l, w, e] = [0.103, 0.049, 0.007]
  const [low, top] = [-0.016, 0]
  const at = (x, y, z) => [x, y, z]
  const [a, c, d, f] = [at(-l + e, top, -w + e), at(l - e, top, -w + e), at(l - e, top, w - e), at(-l + e, top, w - e)]
  const [A, C, D, F] = [at(-l, low, -w), at(l, low, -w), at(l, low, w), at(-l, low, w)]
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute([a, d, c, a, f, d, a, c, C, a, C, A, c, d, D, c, D, C, d, f, F, d, F, D, f, a, A, f, A, F].flat(), 3))
  built.computeVertexNormals()
  const one = createBuilder()
  one.add(built, { color: "#ffffff", is: "clay", size: 0.5, rough: 0.34, vary: 0.5, bump: 0.7 })
  return one.geometry()
})()
const BRICKS = ["#6b3f2c", "#77472f", "#5d3626", "#7f5036", "#68432f", "#553427"]
const laid = []
const lay = (x, z, turn) => laid.push({ at: [x, between(-0.0015, 0.0005), z], turn: [between(-0.008, 0.008), turn, between(-0.008, 0.008)], tint: BRICKS[Math.floor(random() * BRICKS.length)] })
{
  // Herringbone down the walk, set at a slant.
  const pitch = 0.1055
  const [cs, sn] = [Math.SQRT1_2, Math.SQRT1_2]
  const reach = 130
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
    const c = (((i - j) % 4) + 4) % 4
    if (c !== 0 && c !== 3) continue
    const [px, pz] = c === 0 ? [(i + 1) * pitch, (j + 0.5) * pitch] : [(i + 0.5) * pitch, (j + 1) * pitch]
    const [x, z] = [px * cs - pz * sn, px * sn + pz * cs - 5.4]
    const across = Math.abs(x)
    if (z > FROM || Math.hypot(x, z - END) < RING + 0.02) continue
    const bay = (x < 0 && x > -3.4 && Math.abs(z - BENCH[2]) < 1.45) || (x > 0 && x < 3.95 && Math.abs(z - STAIR[2]) < 1.05)
    if ((across > PATH + 0.02 && !bay) || across < MARGIN - 0.03) continue
    lay(x, z, (c === 0 ? 0 : Math.PI / 2) - Math.PI / 4)
  }
  // And in rings round the pond.
  for (let ring = 0; ring < 10; ring++) {
    const r = POOL + 0.33 + 0.06 + ring * 0.1075
    const count = Math.round((TAU * r) / 0.214)
    for (let one = 0; one < count; one++) {
      const a = ((one + (ring % 2) / 2) / count) * TAU
      lay(Math.cos(a) * r, END - Math.sin(a) * r, a + Math.PI / 2)
    }
  }
}

// The iron grating, a length at a time: a frame, bars across it, and a wave between them.
const grating = (() => {
  const one = createBuilder({ edge: 0.002 })
  const metal = { color: "#4d534e", is: "cast", rough: 0.34, metal: 0.35, bump: 0.5 }
  const long = 0.62
  for (const side of [-1, 1]) one.box(0.026, 0.03, long, { at: [side * (GRATE - 0.013), -0.03, 0], ...metal })
  for (const z of [-0.5, -0.25, 0, 0.25]) one.box(GRATE * 2 - 0.05, 0.026, 0.014, { at: [0, -0.029, z * long], ...metal })
  for (const side of [-1, 1]) for (let ring = 0; ring < 4; ring++) {
    const at = [side * 0.088, -0.015, (ring - 1.5) * (long / 4)]
    one.tube(Array.from({ length: 12 }, (_, step) => [at[0] + Math.cos((step / 12) * TAU) * 0.066, at[1], at[2] + Math.sin((step / 12) * TAU) * 0.062]), 0.0085, { closed: true, steps: 13, sides: 3, ...metal })
    one.cylinder(0.02, 0.02, 0.02, { at: [at[0], -0.024, at[2]], sides: 8, ...metal })
  }
  one.box(0.014, 0.026, long, { at: [0, -0.029, 0], ...metal })
  return one.geometry()
})()

// Edging tiles with a twist of rope along the top, dark with damp.
const EDGE = 0.3
const edging = (() => {
  const one = createBuilder({ edge: 0.008 })
  const tile = { color: "#5a4f47", is: "clay", rough: 0.5 }
  one.box(0.055, 0.24, EDGE - 0.004, { at: [0, -0.06, 0], ...tile })
  one.skin(Array.from({ length: 8 }, (_, step) => {
    const z = (step / 7 - 0.5) * (EDGE - 0.003)
    const turn = (step / 7) * TAU * 0.75
    return Array.from({ length: 8 }, (_, side) => {
      const a = (side / 8) * TAU
      const r = 0.036 + 0.0085 * Math.cos(3 * a)
      return [Math.cos(a + turn) * r, 0.195 + Math.sin(a + turn) * r, z]
    })
  }), { closed: true, caps: true, fine: 1, ...tile })
  return one.geometry()
})()
const edges = []
for (const side of [-1, 1]) {
  const [z0, z1, deep] = side > 0 ? [STAIR[2] + 1.05, STAIR[2] - 1.05, 3.95] : [BENCH[2] + 1.45, BENCH[2] - 1.45, 3.4]
  for (let z = FROM - EDGE / 2; z > meet - 0.05; z -= EDGE) if (z > z0 || z < z1) edges.push({ at: [side * PATH, 0, z], turn: between(-0.012, 0.012), tint: ["#ffffff", "#d9d4cc", "#eee6da"][edges.length % 3] })
  for (const z of [z0, z1]) for (let x = PATH + EDGE / 2; x < deep; x += EDGE) edges.push({ at: [side * x, 0, z], turn: Math.PI / 2 })
  for (let z = z0 - EDGE / 2; z > z1; z -= EDGE) edges.push({ at: [side * deep, 0, z], turn: 0 })
}
{
  const from = -Math.acos(PATH / RING)
  const sweep = Math.PI - 2 * from
  const count = Math.round((sweep * (RING + 0.04)) / EDGE)
  for (let one = 0; one <= count; one++) {
    const a = from + (one / count) * sweep
    edges.push({ at: [Math.cos(a) * (RING + 0.04), 0, END - Math.sin(a) * (RING + 0.04)], turn: a, tint: ["#ffffff", "#d9d4cc", "#eee6da"][one % 3] })
  }
}

// ---------------------------------------------------------------- the planting
const round = (x, z) => Math.hypot(x, z - END)
const inBed = (x, z) => {
  const across = Math.abs(x)
  if (z < END) return round(x, z) > RING + 0.25 && round(x, z) < WALL - 0.4
  if (across < PATH + 0.2 || across > WALL - 0.4 || round(x, z) < RING + 0.25) return false
  if (x < 0 && x > -3.65 && Math.abs(z - BENCH[2]) < 1.7) return false
  return !(x > 0 && x < 4.2 && Math.abs(z - STAIR[2]) < 1.3)
}
// How far a place is from the edge of the walk.
const fromWalk = (x, z) => Math.min(z < END ? 99 : Math.abs(x) - PATH, Math.abs(round(x, z) - RING))
// Turned by where it stands, so that moving one plant leaves the others as they were.
const on = (x, z, more = {}) => ({ at: [x, SOIL, z], turn: seeded(Math.round(x * 100) * 7919 + Math.round(z * 100) * 31 + 5)() * TAU, ...more })
const GREENS = ["#ffffff", "#e6efd6", "#f4efcf", "#d3e2cc"]

const ring = (share, r, more) => on(Math.cos(share * Math.PI) * r, END - Math.sin(share * Math.PI) * r, more)

// Baskets hang on chains from the tips of the brackets.
const HANG = 3.35
const HANGING = [[1, -0.9, "gold"], [1, -2.9, "gold"], [1, -5.4, "white"], [1, -11.2, "white"], [-1, 0.4, "white"], [-1, -2.5, "gold"], [-1, -8.3, "white"], [-1, -11.2, "gold"]].map(([side, z, kind]) => ({ at: [side * (WALK - 0.02), HANG, z], turn: side < 0 ? 0.8 : -0.8, kind }))
const basket = (() => {
  const one = createBuilder()
  one.lathe([[0.001, -0.17], [0.09, -0.155], [0.16, -0.1], [0.2, -0.01], [0.205, 0.02], [0.17, 0.02], [0.001, 0.0]], { sides: 22, color: "#4b5a2c", is: "moss", size: 0.4, rough: 0.98 })
  one.lathe([[0.2, 0.012], [0.211, 0.018], [0.211, 0.03], [0.2, 0.036]], { sides: 22, color: "#39423b", rough: 0.6 })
  for (let chain = 0; chain < 3; chain++) one.tube([[Math.cos(chain * 2.094) * 0.2, 0.02, Math.sin(chain * 2.094) * 0.2], [Math.cos(chain * 2.094) * 0.1, 0.36, Math.sin(chain * 2.094) * 0.1], [0, 0.72, 0]], 0.004, { sides: 4, steps: 4, color: "#aeb4aa", rough: 0.6 })
  one.cylinder(0.005, 0.005, GALLERY - HANG - 0.95, { at: [0, 0.72, 0], sides: 4, color: "#aeb4aa", rough: 0.6 })
  return one.geometry()
})()

const shade = { sink: 0.02, ground: () => SOIL, tints: GREENS, within: [-WALL, END - WALL, WALL, FROM] }
const rails = Array.from({ length: BAYS * 4 }, (_, index) => FROM - (index + 0.5) * PANEL).flatMap((z) => [0, Math.PI].map((turn) => ({ at: [Math.cos(turn) * WALK, 0, z], turn }))).filter(({ at: [x, , z] }) => x < 0 || Math.abs(z - STAIR[2]) > 0.8)
const rounds = (count, r) => Array.from({ length: count }, (_, index) => {
  const turn = ((index + 0.5) / count) * Math.PI
  return { at: [Math.cos(turn) * r, 0, END - Math.sin(turn) * r], turn }
})
const still = { afloat: true }
// The bed at the bench's back, which is seen close to and down to its soil.
const behind = { within: [-6.8, -8, -1.7, -1.9], keep: inBed }
const arums = strew({ ...shade, count: 420, keep: (x, z) => inBed(x, z) && fromWalk(x, z) > 0.5 && fromWalk(x, z) < 3, size: [0.8, 1.3], seed: 4, apart: 0.9 })
const byBench = ({ at }) => Math.hypot(at[0] - BENCH[0], at[2] - BENCH[2]) < 2.6 // the ones looked at close to
const bracketed = COLUMNS.flatMap(({ at, turn }) => {
  const foot = [at[0] + Math.cos(turn) * 4.7, 0, at[2] - Math.sin(turn) * 4.7]
  return [turn + Math.PI, turn + Math.PI / 2, turn - Math.PI / 2].map((way) => ({ at: foot, turn: way }))
})

export const SCATTER = [
  // The house.
  { geometry: rib(), spots: RIBS, ...still },
  { geometry: bars(), spots: NAVE, shadow: false, ...still },
  { geometry: bars(Math.PI / TURNS), spots: APSE, shadow: false, ...still },
  { geometry: column(), spots: COLUMNS.map(({ at, turn }) => ({ at: [at[0] + Math.cos(turn) * 4.7, 0, at[2] - Math.sin(turn) * 4.7], turn })) },
  { geometry: bracket(), spots: bracketed, shadow: false, ...still },
  { geometry: railing(), spots: [...rails, ...rounds(16, WALK)], shadow: false, ...still },
  { geometry: deck(BAY), spots: NAVE, ...still },
  { geometry: deck((Math.PI * WALK) / 30, 1.27), spots: rounds(30, 0), ...still },
  // The floor.
  { geometry: brick, spots: laid, shadow: false, ...still },
  { geometry: grating, spots: Array.from({ length: 29 }, (_, index) => ({ at: [0, 0, FROM - 0.31 - index * 0.62] })).filter(({ at }) => at[2] > meet + 0.6), shadow: false, ...still },
  { geometry: edging, spots: edges },
  // The tall things.
  { geometry: palm({ seed: 1, height: 6, length: 2.3, fronds: 16, pairs: 30, stem: 0.085 }), spots: [on(2.55, -3.9), on(-2.6, -7.7, { scale: 1.1 }), on(2.9, -12.2, { scale: 1.04 }), on(-3.0, -12.4, { scale: 0.86 })] },
  { geometry: palm({ seed: 2, height: 1.2, length: 2.4, fronds: 13, pairs: 30, stem: 0.07 }), spots: [on(6.6, 2.2), on(-6.4, -0.9), on(6.8, -4.6), on(-6.6, -8.8), on(6.4, -13.2), on(-6.5, -14.4), ring(0.33, 6.8), ring(0.7, 6.9)] },
  { geometry: treeFern({ seed: 1 }), spots: [on(2.25, -10.9), on(-3.3, -9.9, { scale: 1.12 }), on(3.7, 0.7, { scale: 0.95 }), on(-4.1, -0.9), ring(0.24, 6.0), ring(0.63, 5.9, { scale: 1.1 })] },
  { geometry: banana({ seed: 1 }), spots: [{ ...on(3.35, 1.7), turn: 1.9 }, on(-4.2, -2.1, { scale: 1.05 }), on(5.5, -2.0, { scale: 1.1 }), on(-5.4, 2.7), on(3.3, -6.3, { scale: 0.9 }), ring(0.5, 5.7, { scale: 1.12 }), ring(0.39, 5.9), ring(0.8, 6.0), on(-5.3, -12.4, { scale: 1.1 }), on(5.1, -10.6)] },
  { geometry: fanPalm({ seed: 1 }), spots: [on(3.0, 3.1), on(-3.3, -1.75, { scale: 0.85 }), on(3.4, -1.7, { scale: 0.9 }), on(-3.4, -11.2), on(5.8, -7.4, { scale: 1.2 }), ring(0.17, 5.5), ring(0.57, 5.5, { scale: 1.05 }), ring(0.9, 5.5)] },
  // The middle of the beds.
  { geometry: monstera({ seed: 1 }), spots: [on(1.98, -1.4), on(-1.95, -10.3, { scale: 1.05 }), on(-2.1, 3.4), on(2.0, -13.0, { scale: 0.9 }), ring(0.44, 5.0), ...COLUMNS.filter((_, index) => index % 3 === 1).map(({ at, turn }) => on(at[0] + Math.cos(turn) * 4.5, at[2] - Math.sin(turn) * 4.5, { scale: 1.25 }))] },
  { geometry: elephantEar({ seed: 1 }), spots: [on(-2.0, 2.2), on(2.05, 3.0), on(-2.45, -0.8), on(1.95, -6.7, { scale: 0.9 }), on(-2.05, -12.9), ring(0.14, 5.05), ring(0.78, 5.0), ring(0.36, 5.1, { scale: 1.1 })] },
  { geometry: ginger({ seed: 1, height: 1.9, long: 0.5, canes: 9 }), spots: strew({ ...shade, count: 230, keep: (x, z) => inBed(x, z) && fromWalk(x, z) > 2.0, size: [0.8, 1.3], seed: 3, apart: 1.45 }) },
  { geometry: ginger({ seed: 2, height: 1.2, long: 0.4, canes: 8, leaves: 8, colors: ["#2f6230", "#a3c95a"] }), spots: strew({ ...shade, count: 160, keep: (x, z) => inBed(x, z) && fromWalk(x, z) > 0.8 && fromWalk(x, z) < 2.6, size: [0.75, 1.15], seed: 8, apart: 1.5 }) },
  { geometry: arum({ seed: 1 }), spots: arums.filter((spot) => !byBench(spot)) },
  { geometry: arum({ seed: 1, fine: 10 }), spots: arums.filter(byBench) },
  { geometry: arum({ seed: 2, leaves: 16, size: 0.3, flowers: 5 }), spots: [on(1.95, -4.6), on(-1.92, -6.3), on(1.98, -2.4), on(-1.95, -11.2), ring(0.3, 4.85), ring(0.52, 4.8), ring(0.69, 4.85), ring(0.09, 4.8), ring(0.92, 4.8)] },
  // The edge of the walk.
  { geometry: nestFern({ seed: 1 }), spots: strew({ ...shade, count: 700, keep: (x, z) => inBed(x, z) && fromWalk(x, z) > 0.32 && fromWalk(x, z) < 0.75 && 0.6, size: [0.55, 1.05], seed: 5, apart: 1.35 }) },
  { geometry: fern({ seed: 1, fronds: 9, length: 0.72, colors: ["#2c5a28", "#8cba4e"] }), spots: [...strew({ ...shade, count: 900, keep: (x, z) => inBed(x, z) && fromWalk(x, z) < 1.5, size: [0.55, 1.15], seed: 6, apart: 0.52 }), ...strew({ ...shade, ...behind, count: 160, size: [0.9, 1.4], seed: 16, apart: 0.74 }), ...HANGING.map((spot) => ({ ...spot, scale: 0.85 }))] },
  { geometry: creeper({ seed: 1 }), spots: strew({ ...shade, count: 2600, keep: (x, z) => inBed(x, z) && fromWalk(x, z) < 1.7, size: [0.8, 1.5], seed: 9, apart: 0.27, sink: 0 }).concat(strew({ ...shade, ...behind, count: 260, size: [0.9, 1.5], seed: 19, apart: 0.34, sink: 0 })), shadow: false },
  // Creeper on the columns.
  { geometry: up(0, 3), spots: COLUMNS.filter((_, index) => index % 3 === 0).map(({ at, turn }) => ({ at: [at[0] + Math.cos(turn) * 4.7, SOIL, at[2] - Math.sin(turn) * 4.7], turn })) },
  // Orchids: in the baskets, on the bench.
  { geometry: basket, spots: HANGING, ...still },
  { geometry: mothOrchid({ seed: 1 }), spots: [...HANGING.filter(({ kind }) => kind === "white").map((spot) => ({ ...spot, scale: 1.5 })), ...POTS.filter(({ kind }) => kind === "orchid").map((spot, index) => ({ ...spot, turn: [0.9, 1.5][index] }))] },
  { geometry: dancingLady({ seed: 1 }), spots: [...HANGING.filter(({ kind }) => kind === "gold").map((spot) => ({ ...spot, scale: 1.4 })), ...POTS.filter(({ kind }) => kind === "gold").map((spot) => ({ ...spot, turn: 1.15 }))] },
  { geometry: fern({ seed: 5, fronds: 6, length: 0.7, colors: ["#3c7030", "#a4cc5c"] }), spots: POTS.filter(({ kind }) => kind === "seedling").map((spot) => ({ ...spot, turn: random() * TAU, scale: between(0.13, 0.2) })) },
  // On the pond.
  { geometry: pad({ seed: 1 }), spots: [[-0.85, 1.05, 1.5], [1.75, 0.95, 1.4], [0.35, -0.35, 1.55], [-1.75, -0.45, 1.25], [1.85, -0.75, 1.15], [0.8, -1.95, 1.2], [-0.7, -2.0, 1.1]].map(([x, z, scale]) => ({ at: [x, 0, END + z], turn: random() * TAU, scale: [scale, 1.15, scale] })), ...still },
  { geometry: lilyLeaf(), spots: [[0.2, 1.78, 0.25], [0.98, 1.72, 0.27], [0.36, 1.22, 0.22], [0.86, 1.15, 0.2], [0.72, 2.12, 0.3], [0.05, 2.2, 0.26], [1.3, 2.05, 0.24], [2.2, 1.6, 0.25], [-1.9, 1.5, 0.3], [-0.35, 2.55, 0.28]].map(([x, z, wide]) => ({ at: [x, 0, END + z], turn: random() * TAU, scale: [wide, 1, wide], tint: GREENS[Math.floor(random() * 4)] })), ...still },
]

// The pond's water is a round sheet of its own (Palmhouse.js), level with the walk, so that one mirror
// serves the still water and the wet bricks alike.
export const WATER = []
useSurface("ripple")
export const MIRROR = { y: 0, strength: 1, scale: 0.6, reach: 0.006 }

export const AIR = [{ kind: "dust", count: 260, box: [9, 7, 20], at: [0, 3.6, -7], size: 0.01, color: "#fff2cf", drift: 0.1, fall: 0.01, glow: 0.1, opacity: 0.45, shy: 0.08 }]
// The sun in the air: a bay here and a bay there down the nave, and over the pond four more that stand
// up only in the mist (the theme's `glowLife` is its switch). Each is named by where it comes down.
const SUNWARD = [-0.472, 0.722, -0.507]
const shaft = ([x, z], size, strength, length = 11.5, more) => ({ through: [x, 0, z].map((one, axis) => one + SUNWARD[axis] * (length - 0.5)), turn: 3.89, size, length, color: "#f7f8e2", strength, fade: 0.7, ...more })
export const BEAMS = [
  shaft([1.5, -4.2], [1.3, 1.7], 0.12), shaft([0.8, -8.2], [1.5, 1.8], 0.13), shaft([1.3, -11.2], [1.1, 1.6], 0.09),
  ...[[LILY[0], LILY[2], 0.6, 0.27], [-0.9, -17.0, 0.7, 0.2], [1.9, -17.2, 0.8, 0.24], [0.5, -18.6, 0.9, 0.2]].map(([x, z, wide, strength]) => shaft([x, z], [wide, wide * 1.2], strength, 4.4, { when: "night", fade: 0.4 })),
]
export const LAMPS = []
export const ASSETS = []
export const TERRAIN = null
// A room of glass: the air is thick with water, and the light comes from all round.
export const SETTING = {
  floor: -0.15, fog: 7, evenFog: true, mist: 0.2, mistTop: 3, sunHaze: 0.5, shadow: [11, 22], sunAt: 50, bias: [-0.0002, 0.02], near: 0.06, sunY: 0.5, soft: 1,
  shadeBox: [-9.6, -0.3, END - 9.6, 9.6, 12.4, FROM], shade: 1, bounce: 1.15, rim: 0.2, wind: 0.12,
  picture: { exposure: 1.05, contrast: 1.18, colour: 1.1, shadows: "#7a8e93", lights: "#fffcf6", bloom: 0.4, reach: 0.9, corners: 0.75, vignette: 0.2, shafts: 0.42 },
}
