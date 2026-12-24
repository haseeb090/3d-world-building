// A courtyard garden: a captured place. Everything inside the walls is a scan (PLACES, drawn by
// the place kit). What a scan could not have, or could not have close enough, is built in code
// round it: the wet lane outside, the wall and the gate one comes in by, the house across the
// way, and the bench under the wall with its bowl. Both stand in the same sun.
//
// The package cannot carry a real scan, so this example's make.cjs computes a stand-in when the
// site is made and writes it to public/place/. Put the owner's own scan in its place
// (references/places.md says how) and move what is built here to meet it.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The visitor comes down the lane, in at the gate (+z) and walks toward -z.
//   plan.cjs    the measures, shared with the script that computes the scan
//   Garden.js   what moves: the garden gathering out of points, falling leaves, the basin's water
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import PLAN from "./plan.cjs"

export const EVERYTHING = 4
export const { HALF, WALL, CAP, GATE, BENCH, BASIN, MAPLE, LANTERN } = PLAN

// The scan. It keeps the light it was captured in, so the theme's sun is set to agree with it;
// nothing here can relight it.
export const PLACES = [
  {
    splat: "/place/courtyard.spz",
    // The same garden in fewer splats, for phones and the lighter picture (Garden.js asks for it).
    // Without one, leave this out.
    small: "/place/courtyard-small.spz",
    at: [0, 0, 0],
    turn: 0,
    scale: 1,
    up: "y",
    // Inside the walls and out in the lane: the camera never sees the scan from behind.
    walk: [[-4.1, 0.4, -4.1], [4.1, 2.7, 10.2]],
    // One that cannot keep up with that draws half as many as this (Spark picks which).
    lite: 500000,
  },
]

const random = seeded(11)
const between = (a, b) => a + (b - a) * random()
const pick = (list) => list[Math.floor(random() * list.length)]

const LIME = { is: "plaster", color: "#d2cebd" }
const CHAR = { is: "wood", rough: 0.62, bump: 1.6 } // boards charred black, as a lane's are
const CHARS = ["#23211f", "#2a2725", "#1e1d1c", "#2d2926"]
const TIMBER = { is: "wood", color: "#4d3524", rough: 0.58, bump: 1.3 }
const PALE = { is: "wood", color: "#8a6a47", rough: 0.6 }
const TILE = { is: "clay", color: "#4c5357", rough: 0.4, bump: 0.6 }
const STONE = { is: "concrete", color: "#6e706a", size: 0.4, bump: 1.4 }

const b = createBuilder({ edge: 0.005 })

// ---------------------------------------------------------------- leaves
// A leaf, from half of its outline ([turn, reach] about the stalk, from the tip round): 1 from its
// palm to its tip, which points to +z, and cupped. The scene's own falling ones are cut from the
// same (Garden.js).
export const MAPLE_LEAF = [[0, 1], [0.2, 0.52], [0.38, 0.24], [0.56, 0.47], [0.76, 0.9], [0.96, 0.47], [1.14, 0.24], [1.3, 0.33], [1.5, 0.64], [1.7, 0.33], [1.88, 0.24], [2.05, 0.18], [2.25, 0.34], [2.45, 0.18], [2.63, 0.24]]
const CREEPER_LEAF = [[0, 1], [0.13, 0.8], [0.3, 0.7], [0.45, 0.6], [0.6, 0.7], [0.74, 0.76], [0.84, 0.88], [1, 0.7], [1.3, 0.62], [1.6, 0.52], [2, 0.5], [2.5, 0.36], [2.9, 0.14]]
export function leafGeometry(half, cup = -0.24, shape = new THREE.BufferGeometry()) {
  const rim = [...half.slice(1).reverse().map(([turn, long]) => [-turn, long]), ...half]
  shape.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, ...rim.flatMap(([turn, long]) => [Math.sin(turn) * long, cup * long * long, Math.cos(turn) * long])], 3))
  shape.setIndex(rim.slice(1).flatMap((_, k) => [0, k + 1, k + 2]))
  shape.computeVertexNormals()
  return shape
}
const REDS = ["#d8401c", "#c22a18", "#9c1a14", "#d98a1e", "#c8541a"]
const fallen = (at, size = between(0.036, 0.05)) => b.add(leafGeometry(MAPLE_LEAF, 0.16), { at, turn: [between(-0.14, 0.14), random() * 6.28, 0], scale: size, color: pick(REDS), rough: 0.42 })

// ---------------------------------------------------------------- clay tiles
// Laid down a slope that falls toward +z from the ridge: `run` out and `drop` down, in `courses`,
// each lapped over the next, pans with round covers over their joints and a round end to each.
const PITCH = 0.262
function tiled(from, to, run, drop, courses, tone = TILE) {
  const points = []
  const steps = Math.round((to - from) / PITCH) * 12
  for (let i = 0; i <= steps; i++) {
    const s = from + ((to - from) * i) / steps
    const x = s - Math.round(s / PITCH) * PITCH
    const cover = Math.abs(x) < 0.066 ? Math.sqrt(0.066 ** 2 - x * x) : 0
    points.push([s, Math.max(cover * 0.95, 0.012 - 0.02 * Math.cos((x / PITCH) * Math.PI * 2) - 0.02)])
  }
  const at = (v, lift) => points.map(([s, high]) => [s, -drop * v + high + lift, run * v])
  for (let course = 0; course < courses; course++) {
    const [top, foot] = [course / courses, (course + 1) / courses]
    const own = { ...tone, fine: 1, flip: true }
    b.skin([at(top, 0), at(foot, 0.02)], own)
    b.skin([at(foot, 0.02), at(foot, 0)], own)
  }
  for (let s = Math.ceil(from / PITCH) * PITCH; s <= to + 0.001; s += PITCH) b.round(0.07, 0.02, { at: [s, -drop + 0.03, run - 0.008], turn: [Math.PI / 2, 0, 0], sides: 18, edge: 0.006, ...tone })
  b.box(to - from, 0.03, 0.03, { at: [(from + to) / 2, -drop - 0.026, run - 0.03], ...tone })
  // The boards they lie on, seen from below.
  const long = Math.hypot(drop, run)
  b.group({ turn: [Math.atan2(drop, run), 0, 0] }, () => b.box(to - from - 0.02, 0.022, long - 0.02, { at: [(from + to) / 2, -0.066, long / 2], ...TIMBER, color: "#5a4029", grain: "z" }))
}
// The ridge the two slopes meet under: flat courses and a round one.
function ridge(from, to, courses = 2, wide = 0.2) {
  const middle = (from + to) / 2
  for (let k = 0; k < courses; k++) b.box(to - from, 0.03, wide - k * 0.024, { at: [middle, k * 0.034, 0], ...TILE, edge: 0.008 })
  const pieces = Math.round((to - from) / 0.34)
  for (let k = 0; k < pieces; k++) b.cylinder(0.074, 0.078, (to - from) / pieces - 0.006, { at: [from + ((k + 1) * (to - from)) / pieces, courses * 0.034 + 0.012, 0], turn: [0, 0, Math.PI / 2], sides: 18, ...TILE })
}

// ---------------------------------------------------------------- the lane
// Flagstones in uneven courses, wet from the rain, with moss in their joints.
const LANE = { near: GATE.z + 0.32, far: 10.7, half: 9.5 }
b.slab(LANE.half * 2, LANE.far - HALF + 1, { at: [0, -0.02, (LANE.far + HALF) / 2], ...STONE, color: "#27301a", rough: 0.9 })
// Under the scan, near black: between two of its splats one looks into the ground, not at the sky.
b.slab(HALF * 2 + 0.5, HALF * 2 + 0.3, { at: [0, -0.05, -0.05], ...STONE, color: "#0f0e0b", rough: 1 })
const FLAG = { is: "concrete", size: 0.5, bump: 0.7, edge: 0.012 }
const FLAGS = ["#3c4042", "#35393b", "#424544", "#2f3436", "#3d3e3a", "#353b3a"]
for (let z = LANE.near; z < LANE.far; ) {
  const deep = between(0.4, 0.62)
  for (let x = -LANE.half - random(); x < LANE.half; ) {
    const wide = between(0.55, 1.25)
    b.box(wide - 0.014, 0.05, deep - 0.014, { at: [x + wide / 2, -0.05 + between(-0.003, 0.002), z + deep / 2], ...FLAG, color: pick(FLAGS), rough: between(0.16, 0.22) })
    x += wide
  }
  z += deep
}
// A gutter at the wall's foot, laid with river pebbles, and its kerb.
for (const [from, to] of [[-LANE.half, -GATE.half - 0.5], [GATE.half + 0.5, LANE.half]]) {
  b.box(to - from, 0.03, 0.1, { at: [(from + to) / 2, -0.02, GATE.z + 0.4], ...STONE, color: "#54564f", rough: 0.4 })
  for (let x = Math.max(from, -5); x < Math.min(to, 5.4); x += 0.042) for (let row = 0; row < 4; row++) {
    b.ball(between(0.018, 0.031), { at: [x + between(-0.016, 0.016), between(-0.012, 0.004), GATE.z + 0.17 + row * 0.052 + between(-0.014, 0.014)], scale: [1.25, 0.72, 1], turn: random() * 3, detail: 1, color: pick(["#2f3438", "#3c4245", "#252a2e", "#4d5150", "#5a574f"]), rough: 0.3 })
  }
}

// ---------------------------------------------------------------- the wall
// Its two faces, one on the lane and one in the garden: boards below on the lane's side and
// limewash above them, limewash to the footing on the garden's. The scan's own walls meet it.
const FACE = 0.12 // half as thick as it is
const HIP = 1.08 // the top of the boards
// Its limewash is as the scan's: the rain has run down it from the tiles, and the damp come up from
// its foot. It is painted point by point, on a skin cut fine enough for that.
const [WASH, RAIN, DAMP] = ["#d3cfc0", "#77786c", "#6a6f56"].map((hex) => new THREE.Color(hex))
const wash = new THREE.Color()
const eased = THREE.MathUtils.smoothstep
function limed(from, to, foot, face) {
  const [wide, high] = [to - from, WALL - foot]
  b.add(new THREE.PlaneGeometry(wide, high, Math.round(wide / 0.03), Math.round(high / 0.06)).translate(from + wide / 2, foot + high / 2, 0), {
    at: [0, 0, GATE.z + face * (FACE + 0.002)], turn: face > 0 ? 0 : Math.PI, ...LIME,
    paint: (x, y) => {
      const run = Math.sin(x * 7.3 + 2.1 * Math.sin(x * 2.7)) + 0.7 * Math.sin(x * 19.1 + 1.7 * Math.sin(x * 5.3) + 0.4 * y)
      const reach = 1.35 + 0.45 * Math.sin(x * 4.1 + 1) * Math.sin(x * 11.7)
      const patch = 0.5 + 0.5 * Math.sin(x * 1.9 + 2 * Math.sin(y * 1.7)) * Math.sin(y * 2.6 + x)
      return wash.copy(WASH).multiplyScalar(0.9 + 0.12 * patch)
        .lerp(RAIN, 0.62 * eased(run, 0.2, 1.5) * eased(y, reach - 0.5, reach + 0.5))
        .lerp(RAIN, 0.4 * eased(y, WALL - 0.2, WALL - 0.02))
        .lerp(DAMP, 0.7 * eased(-y - 0.07 * Math.sin(x * 6.7) - 0.05 * Math.sin(x * 15.1), -0.78, -0.24))
    },
  })
}
for (const side of [-1, 1]) {
  const [near, far] = [GATE.half + GATE.post + 0.02, 9.5]
  const middle = (side * (near + far)) / 2
  const long = far - near
  b.box(long, WALL - 0.2, FACE * 2, { at: [middle, 0.2, GATE.z], ...LIME, edge: 0 })
  limed(side < 0 ? -7 : near, side < 0 ? -near : 7, HIP, 1)
  limed(side < 0 ? near : -HALF, side < 0 ? HALF : -near, 0.2, -1)
  // Footing stones, one course.
  for (let x = near; x < far; ) {
    const wide = Math.min(between(0.55, 0.85), far - x)
    b.box(wide - 0.01, 0.23, FACE * 2 + 0.09, { at: [side * (x + wide / 2), 0, GATE.z], ...STONE, color: pick(["#5f625d", "#6d6e67", "#555955"]), edge: 0.016 })
    x += wide
  }
  // Charred boards, a batten over every joint, a rail along their head.
  for (let x = near; x < far; x += 0.188) {
    b.box(0.183, HIP - 0.24, 0.018, { at: [side * (x + 0.094), 0.235, GATE.z + FACE + 0.012], ...CHAR, color: pick(CHARS), edge: 0.003 })
    b.box(0.032, HIP - 0.24, 0.016, { at: [side * x, 0.235, GATE.z + FACE + 0.026], ...CHAR, color: "#1b1a19", edge: 0.004 })
  }
  b.box(long, 0.075, 0.06, { at: [middle, HIP, GATE.z + FACE + 0.022], ...CHAR, color: "#25211e" })
  b.box(long, 0.035, 0.08, { at: [middle, HIP + 0.075, GATE.z + FACE + 0.03], ...CHAR, color: "#2c2723" })
  // Posts showing in the limewash, and the plate under the tiles.
  for (let x = near + 1.7; x < far; x += 1.82) b.box(0.11, WALL - HIP - 0.02, 0.03, { at: [side * x, HIP + 0.02, GATE.z + FACE + 0.008], ...TIMBER, color: "#33271f" })
  for (const face of [-1, 1]) b.box(long, 0.09, 0.07, { at: [middle, WALL - 0.03, GATE.z + face * (FACE + 0.012)], ...TIMBER, color: "#33271f" })
  // Its tiles.
  const [from, to] = side < 0 ? [-far, -near + 0.1] : [near - 0.1, far]
  b.box(to - from, 0.2, 0.34, { at: [(from + to) / 2, WALL + 0.03, GATE.z], ...LIME, color: "#a7a390" })
  b.group({ at: [0, CAP - 0.09, GATE.z] }, () => {
    b.group({ at: [0, 0, 0.02] }, () => tiled(from, to, 0.5, 0.24, 2))
    // (On the garden's side they begin past the sweep of the doors.)
    b.group({ at: [0, 0, -0.02], turn: Math.PI }, () => (side < 0 ? tiled(2.14, far, 0.5, 0.24, 2) : tiled(-far, -2.14, 0.5, 0.24, 2)))
    b.group({ at: [0, 0.03, 0] }, () => ridge(from, to))
  })
}

// A creeper up the lane's side of it by the gate, turned with the year: small leaves at the ends of
// its runners, and older ones over one another behind them, some of them green still.
const TURNED = ["#8a1a12", "#a12412", "#6c130f", "#b23a14", "#7a1b10", "#8f5216", "#4d5320", "#3c4a1f"]
function runner(x, y, way, long, forks = 1) {
  const out = GATE.z + FACE
  const stem = [[x, y, out + 0.008]]
  const steps = Math.round(long / 0.04)
  for (let k = 1; k <= steps; k++) {
    const young = k / steps
    way += between(-0.28, 0.28) + (y > 1.92 ? -0.25 : y < 1.24 ? 0.25 : 0)
    x += Math.cos(way) * 0.04
    y += Math.sin(way) * 0.04
    stem.push([x, y, out + between(0.006, 0.012)])
    const side = k % 2 ? 1 : -1
    b.add(leafGeometry(CREEPER_LEAF, -0.16), {
      at: [x - Math.sin(way) * side * 0.02, y + Math.cos(way) * side * 0.02, out + between(0.016, 0.034)],
      turn: [Math.PI / 2 - between(0.12, 0.55), side * between(0, 0.7) - Math.cos(way) * 0.35, 0],
      scale: (0.062 - 0.036 * young) * between(0.75, 1.15) * (forks ? 1 : 0.86),
      color: young > 0.55 ? pick(TURNED.slice(0, 5)) : pick(TURNED), rough: 0.5, through: 0.4,
    })
    if (forks && k % 4 === 2) runner(x, y, way + side * between(0.5, 1.1), long * between(0.3, 0.5), forks - 1)
  }
  b.tube(stem, forks ? 0.0036 : 0.0022, { color: "#3b2318", rough: 0.8, sides: 5 })
}
b.tube([[-3.16, 0, GATE.z + FACE + 0.12], [-3.12, 0.6, GATE.z + FACE + 0.06], [-3.05, 1.12, GATE.z + FACE + 0.075], [-2.98, 1.3, GATE.z + FACE + 0.012]], 0.013, { color: "#3b2a20", rough: 0.85, sides: 8 })
for (const [y, way, long] of [[1.26, 0.1, 0.62], [1.36, 0.5, 0.9], [1.5, 0.2, 0.72], [1.66, 0.55, 0.8], [1.84, 0.05, 1.05], [1.94, -0.1, 0.66], [1.4, 1.2, 0.6]]) runner(between(-3.02, -2.86), y, way, long)
for (const [y, way] of [[1.4, 2.8], [1.7, 3.3], [1.9, 3.1]]) runner(-3, y, way, 0.9)

// ---------------------------------------------------------------- the gate
// Two great posts on their stones, a lintel through them, a tie below it with an open lattice
// between, and a tiled roof of its own on rafters.
const ROOF = { half: 2.62, run: 1.12, drop: 0.52, top: 3.5 }
b.group({ at: [0, 0, GATE.z] }, () => {
  const { half, high, post } = GATE
  b.box(half * 2 + 0.9, 0.05, 0.62, { at: [0, -0.02, 0], ...STONE, color: "#474b4a", rough: 0.24, edge: 0.016 })
  for (const side of [-1, 1]) {
    const x = side * (half + post / 2)
    b.box(post + 0.14, 0.16, post + 0.14, { at: [x, 0.02, 0], ...STONE, edge: 0.03 })
    b.box(post, 3.02, post, { at: [x, 0.16, 0], ...TIMBER, edge: 0.014 })
    b.box(post + 0.016, 0.16, post + 0.016, { at: [x, 0.17, 0], is: "clay", color: "#4f6a5a", rough: 0.55, edge: 0.006 })
    // Brackets under the roof's beam.
    b.box(0.13, 0.13, 1.7, { at: [x, 3.0, 0], ...TIMBER, edge: 0.012 })
    for (const end of [-1, 1]) b.box(0.14, 0.12, 0.012, { at: [x, 3.005, end * 0.856], color: "#d9d2bf", rough: 0.85 })
  }
  b.box(half * 2 + 1.3, 0.27, 0.2, { at: [0, high, 0], ...TIMBER, edge: 0.016 })
  for (const end of [-1, 1]) b.box(0.012, 0.25, 0.18, { at: [end * (half + 0.655), high + 0.01, 0], color: "#d9d2bf", rough: 0.85 })
  b.box(half * 2, 0.07, 0.12, { at: [0, high + 0.52, 0], ...TIMBER })
  for (let x = -half + 0.1; x < half; x += 0.106) b.box(0.028, 0.26, 0.05, { at: [x, high + 0.265, 0], ...TIMBER, edge: 0.003 })
  // The roof: beams along it, rafters across, boards on them, tiles on those.
  for (const z of [-0.8, 0, 0.8]) b.box(ROOF.half * 2 - 0.1, 0.12, 0.12, { at: [0, 3.12 + (z ? 0 : 0.3), z], ...TIMBER, edge: 0.01 })
  const slope = Math.atan2(ROOF.drop, ROOF.run)
  const along = Math.hypot(ROOF.drop, ROOF.run)
  for (const side of [-1, 1]) b.group({ at: [0, ROOF.top, 0], turn: side > 0 ? 0 : Math.PI }, () => {
    b.group({ turn: [slope, 0, 0] }, () => {
      for (let x = -ROOF.half + 0.1; x <= ROOF.half - 0.05; x += 0.205) b.box(0.058, 0.07, along - 0.05, { at: [x, -0.135, along / 2], ...TIMBER, edge: 0.004 })
    })
    tiled(-ROOF.half, ROOF.half, ROOF.run, ROOF.drop, 5)
  })
  b.group({ at: [0, ROOF.top + 0.02, 0] }, () => {
    ridge(-ROOF.half, ROOF.half, 3, 0.24)
    for (const end of [-1, 1]) b.box(0.05, 0.3, 0.3, { at: [end * (ROOF.half + 0.01), -0.09, 0], ...TILE, edge: 0.02 })
  })
  // Bargeboards along its two ends, a little hung with lead-white at their feet.
  for (const end of [-1, 1]) for (const side of [-1, 1]) b.group({ at: [end * (ROOF.half - 0.02), ROOF.top + 0.02, 0], turn: side > 0 ? 0 : Math.PI }, () => b.group({ turn: [slope, 0, 0] }, () => b.box(0.05, 0.2, along - 0.03, { at: [0, -0.25, along / 2], ...TIMBER, edge: 0.008 })))
})

// What the wind has carried out by it lies about on the wet stone.
for (let k = 0; k < 16; k++) fallen([between(-1.5, 1.6), 0.034, GATE.z + between(-0.26, 0.26)])
for (let k = 0; k < 56; k++) {
  const far = random() * random()
  fallen([between(-2.6, 2.4), 0.005, GATE.z + 0.34 + far * 4])
}

// ---------------------------------------------------------------- the doors
// Two leaves of boards in a frame, hung on the garden's side. They stand open, and swing back as
// far as the wall's tiles let them as the visitor goes through (journeys/home.js).
export const DOOR = { left: 1.98, right: 2.25, open: 2.42 }
const leafOf = (side) => {
  const d = createBuilder({ edge: 0.004 })
  const wide = GATE.half - 0.02
  const x = (along) => -side * along
  for (const along of [0.05, wide - 0.05]) d.box(0.1, 2.3, 0.055, { at: [x(along), 0.08, 0], ...TIMBER })
  for (const [y, high] of [[0.1, 0.13], [1.12, 0.1], [2.24, 0.13]]) d.box(wide - 0.18, high, 0.05, { at: [x(wide / 2), y, 0], ...TIMBER })
  const boards = 9
  const each = (wide - 0.2) / boards
  for (let k = 0; k < boards; k++) d.box(each - 0.004, 2.04, 0.022, { at: [x(0.1 + (k + 0.5) * each), 0.2, 0.004], ...TIMBER, color: k % 2 ? "#54392a" : "#4a3325", edge: 0.003 })
  for (const y of [0.16, 1.17, 2.3]) for (const along of [0.05, wide * 0.36, wide * 0.68, wide - 0.05]) for (const face of [-1, 1]) d.ball(0.017, { at: [x(along), y, face * 0.03], scale: [1, 1, 0.6], detail: 2, color: "#2f2b26", rough: 0.45, metal: 0.6 })
  return d.geometry()
}
export const MOVING = [-1, 1].map((side) => ({ id: side < 0 ? "doorLeft" : "doorRight", geometry: leafOf(side), at: [side * (GATE.half - 0.005), 0, GATE.z - GATE.post / 2 - 0.05] }))

// ---------------------------------------------------------------- the bench
// Under the garden's right-hand wall, in the sun that gets by the maple: a plank on two trestles,
// a tray, a tea bowl with tea in it, and one leaf.
b.group({ at: [BENCH.x, 0, BENCH.z] }, () => {
  const { long, deep, seat } = BENCH
  for (let k = 0; k < 3; k++) b.box(deep / 3 - 0.006, 0.045, long, { at: [((k - 1) * deep) / 3, seat - 0.045, 0], ...PALE, color: ["#8d6b46", "#977450", "#86653f"][k], edge: 0.006, grain: "z" })
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) b.box(0.056, seat - 0.05, 0.056, { at: [side * (deep / 2 - 0.06), 0, end * (long / 2 - 0.18)], ...PALE, color: "#7d5e3c" })
    b.box(deep - 0.06, 0.05, 0.05, { at: [0, seat - 0.1, end * (long / 2 - 0.18)], ...PALE, color: "#7d5e3c" })
  }
  b.box(0.03, 0.05, long - 0.4, { at: [0, 0.16, 0], ...PALE, color: "#7d5e3c" })
  // A lacquer tray.
  b.group({ at: [-0.02, seat, 0.18], turn: 0.12 }, () => {
    b.box(0.26, 0.008, 0.38, { color: "#3a0f0c", rough: 0.16, edge: 0.003 })
    for (const side of [-1, 1]) {
      b.box(0.01, 0.026, 0.38, { at: [side * 0.128, 0, 0], color: "#4a1410", rough: 0.16, edge: 0.003 })
      b.box(0.246, 0.026, 0.01, { at: [0, 0, side * 0.187], color: "#4a1410", rough: 0.16, edge: 0.003 })
    }
    // The bowl: thrown, not quite even, its glaze thin at the lip.
    b.lathe([[0.001, 0.006], [0.026, 0.006], [0.028, 0], [0.032, 0], [0.034, 0.008], [0.052, 0.018], [0.062, 0.036], [0.065, 0.06], [0.0665, 0.078], [0.0635, 0.079], [0.061, 0.062], [0.057, 0.04], [0.04, 0.022], [0.001, 0.018]], {
      at: [0.015, 0.008, 0.02], sides: 64, is: "clay", rough: 0.24, bump: 0.5,
      paint: (x, y) => (y < 0.012 ? "#7a5c40" : y > 0.074 ? "#8b7a55" : y > 0.055 ? "#33504a" : "#223b39"),
    })
    b.lathe([[0.062, 0], [0.001, 0]], { at: [0.015, 0.068, 0.02], sides: 48, color: "#5f7a1e", rough: 0.3 })
  })
  fallen([-0.12, seat + 0.003, -0.08], 0.05)
  // A cloth, folded.
  b.cushion(0.2, 0.024, 0.3, { at: [0.01, seat, -0.36], turn: -0.16, puff: 0.12, is: "linen", color: "#243a5c" })
  b.cushion(0.19, 0.02, 0.15, { at: [0.012, seat + 0.02, -0.29], turn: -0.16, puff: 0.12, is: "linen", color: "#2a4268" })
})

// ---------------------------------------------------------------- the house across the lane
// Seen on the way out, in full sun: boards, long lattices with a lamp behind them, deep eaves.
const FRONT = 10.75
b.group({ at: [0, 0, FRONT], turn: Math.PI }, () => {
  const wide = 19
  b.box(wide, 5.5, 0.2, { at: [0, 0, -0.5], ...LIME, color: "#c9bf9f" })
  b.box(wide, 0.22, 0.5, { at: [0, 0, -0.2], ...STONE, color: "#74756d" })
  for (let x = -wide / 2; x <= wide / 2; x += 1.9) b.box(0.15, 2.7, 0.15, { at: [x, 0.2, -0.12], ...TIMBER })
  b.box(wide, 0.16, 0.16, { at: [0, 0.2, -0.12], ...TIMBER })
  b.box(wide, 0.2, 0.18, { at: [0, 2.72, -0.12], ...TIMBER })
  for (let bay = 0; bay < 10; bay++) {
    const x = -wide / 2 + 0.95 + bay * 1.9
    if (bay % 3 === 1) {
      // Boards, with a rail across them.
      for (let k = 0; k < 9; k++) b.box(0.19, 2.36, 0.03, { at: [x - 0.78 + k * 0.195, 0.36, -0.12], ...CHAR, color: pick(["#4c3a2a", "#54402e", "#463526"]) })
      continue
    }
    b.box(1.75, 2.36, 0.02, { at: [x, 0.36, -0.2], color: "#f4d9a0", rough: 0.9, glow: 0.62 })
    for (let k = 0; k < 19; k++) b.box(0.03, 2.36, 0.05, { at: [x - 0.83 + k * 0.092, 0.36, -0.08], ...TIMBER, color: "#5b4029", edge: 0.003 })
    for (const y of [0.9, 1.55, 2.2]) b.box(1.75, 0.04, 0.03, { at: [x, y, -0.11], ...TIMBER, color: "#5b4029" })
  }
  b.group({ at: [0, 3.5, -0.45] }, () => {
    b.group({ turn: [Math.atan2(0.5, 1.35), 0, 0] }, () => {
      for (let x = -wide / 2; x < wide / 2; x += 0.3) b.box(0.06, 0.07, 1.36, { at: [x, -0.14, 0.7], ...TIMBER, edge: 0.004 })
    })
    tiled(-wide / 2, wide / 2, 1.35, 0.5, 5)
  })
  // The upper storey: a long low window of slats.
  b.box(wide, 0.14, 0.12, { at: [0, 3.75, -0.36], ...TIMBER })
  for (let x = -wide / 2 + 0.4; x < wide / 2; x += 0.14) b.box(0.05, 0.86, 0.06, { at: [x, 3.88, -0.36], ...TIMBER, color: "#6a4c30", edge: 0.003 })
  b.box(wide, 0.12, 0.12, { at: [0, 4.74, -0.36], ...TIMBER })
  b.group({ at: [0, 5.75, -1.1] }, () => {
    tiled(-wide / 2, wide / 2, 1.9, 0.82, 7)
    ridge(-wide / 2, wide / 2, 3, 0.26)
  })
})

export const BUILT = b.geometry()
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
// The lane is wet: it gives back the gate and the garden behind it.
export const MIRROR = { y: 0, strength: 1, scale: 0.5, reach: 0.03 }
export const SETTING = {
  sun: 1,
  ambient: 1.25,
  fog: 1,
  mist: 0,
  shadow: [9, 16],
  sunAt: 40,
  bias: [-0.0003, 0.02],
  near: 0.05,
  soft: 1.2,
  shadeBox: [-6, -0.1, 2.6, 6, 4.2, 11.4],
  picture: { exposure: 1.3, contrast: 1.08, colour: 1.06, vignette: 0.2, bloom: 0.42, corners: 0.6, reach: 0.4 },
}
