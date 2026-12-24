// A northern fishing harbour: a granite quay, painted houses up bare rock, boathouses on posts, a
// breakwater out to a lighthouse. It is here as an example of a world with a tide: the water is not
// WATER, which is cut to the ground at one height, but the harbour's own (sea.js), and it rises as
// the page is read, with the boats on it (Harbour.js). So everything the sea reaches is built down
// into it, and coloured by how much of the day it is under.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up,
// and y = 0 is low water. The quay looks toward -x; the open sea is toward -z.
import * as THREE from "three"
import { EDGE, LIGHT, MOLE, QUAY, SLIP, STAIRS, bed, foot, natural, noise } from "./bay.js"
import { createBuilder, seeded } from "./build.js"
import { fells } from "./fells.js"
import { flowers, grass, strew } from "./flora.js"
import { PAINT, TAU, barrel, between, coil, creel, fishBox, float, heap, lifebuoy, mix, rope, wood } from "./gear.js"
import { standing } from "./gull.js"
import { createTerrain, smoothstep } from "./terrain.js"
import { house, stair } from "./town.js"
import { STONES, blend, boards, bollard, boulder, coping, crane, drum, granite, ladder, lampPost, lighthouse, masonry, pebble, pile, rack, ring, tidal } from "./works.js"

const random = seeded(20261223)
const FACE = -Math.PI / 2 // turned to look toward -x, over the water
const [SLATE, TILE, MOSS] = [{ kind: "slate", color: "#59636a" }, { kind: "pantile", color: "#9c4a2c" }, { kind: "slate", color: "#4d5550" }]

// ---------------------------------------------------------------- the houses
// [x, z, the height of its floor, which way it looks, the rest of it (town.js)]. Those the pages
// come close to are built tile by tile, the others slate by course.
const { ochre, oxblood, white, sea, mustard, deepsea, red, green } = PAINT
const HOUSES = [
  // Along the quay.
  [18.6, 15.2, 4.1, FACE, { w: 8.6, d: 7.6, h: 5.4, rise: 3, floors: 2, wall: oxblood, style: "up", roof: SLATE, door: -1.6, doorColor: ochre, seed: 11 }],
  [18.7, 3.6, 4.1, FACE, { w: 9.4, d: 8.2, h: 5.5, rise: 3.5, floors: 2, wall: ochre, gable: "front", loft: true, double: true, doorColor: deepsea, roof: TILE, stack: [0.32], seed: 12 }],
  [18.3, -6.9, 4.1, FACE, { w: 7.4, d: 6.6, h: 3.5, rise: 2.9, wall: white, trim: "#cfd4d2", roof: TILE, door: 0.5, doorColor: sea, porch: true, stack: [-0.3, 0.32], seed: 13 }],
  // Over it, on the first ledge.
  [32.5, 11, 10, FACE + 0.12, { w: 7.2, d: 6, wall: sea, roof: SLATE, near: false, seed: 21 }],
  [31.6, -1.5, 9.8, FACE - 0.08, { w: 6.6, d: 5.8, wall: oxblood, roof: SLATE, near: false, seed: 22, door: -1 }],
  [29, -13.4, 9.6, FACE + 0.1, { w: 6.8, d: 5.8, h: 3.2, rise: 2.8, wall: ochre, gable: "front", door: 1.5, windows: [-1.5], roof: MOSS, near: false, seed: 23 }],
  [24.6, -23.6, 9, FACE + 0.22, { w: 7, d: 5.8, wall: white, trim: "#c9cfce", roof: TILE, near: false, seed: 24, stack: [0.3, -0.3] }],
  [23, -34.2, 9.6, FACE + 0.12, { w: 6.4, d: 5.6, wall: sea, roof: SLATE, near: false, seed: 25, door: 1 }],
  // And over that, up to the moor.
  [44.6, 4, 16.6, FACE, { w: 7, d: 6, wall: white, roof: SLATE, near: false, seed: 31 }],
  [42.6, -9.4, 16, FACE + 0.15, { w: 6.6, d: 5.8, wall: mustard, roof: SLATE, near: false, seed: 32 }],
  [40.6, -21.6, 17, FACE + 0.1, { w: 7.2, d: 6, h: 4.9, floors: 2, wall: oxblood, roof: SLATE, near: false, seed: 33 }],
  [37.6, -33, 17, FACE + 0.25, { w: 6.4, d: 5.6, wall: white, gable: "front", door: 1.4, windows: [-1.4], roof: MOSS, near: false, seed: 34 }],
  [33, -44.4, 16.4, FACE + 0.3, { w: 6.6, d: 5.6, wall: ochre, roof: TILE, near: false, seed: 35 }],
  // Round the head of the bay.
  [21.6, -46.6, 12, FACE + 0.4, { w: 6.8, d: 5.8, wall: oxblood, roof: SLATE, near: false, seed: 41, stack: [-0.25] }],
  [24.4, -57.6, 16, FACE + 0.6, { w: 6.4, d: 5.6, wall: white, roof: TILE, near: false, seed: 42 }],
  [13, -55.4, 9.4, FACE + 0.62, { w: 6.2, d: 5.4, wall: ochre, gable: "front", door: 1.3, windows: [-1.3], roof: MOSS, near: false, seed: 43 }],
  [13.4, -66.6, 13.2, FACE + 0.75, { w: 6.8, d: 5.6, wall: sea, roof: SLATE, near: false, seed: 44 }],
  [4.4, -64.6, 8, FACE + 0.85, { w: 6.2, d: 5.4, wall: white, roof: TILE, near: false, seed: 45, stack: [0.3] }],
  [6, -76.8, 11, FACE + 0.95, { w: 6.4, d: 5.4, wall: red, roof: SLATE, near: false, seed: 46 }],
  [-1.2, -78.6, 6.6, FACE + 1.05, { w: 6, d: 5, h: 2.8, rise: 2.2, wall: white, roof: SLATE, near: false, seed: 47, stack: [-0.3] }],
]
// Boathouses, on posts over the water.
const SHEDS = [
  [10.7, -31.2, 3.72, FACE, { w: 6.4, d: 7.6, h: 3.2, rise: 2.8, wall: oxblood, style: "up", gable: "front", double: true, loft: true, doorColor: "#d2cfc2", roof: SLATE, stack: [], sides: true, seed: 51 }],
  [9.9, -39, 3.72, FACE + 0.02, { w: 6.8, d: 8.2, h: 3.5, rise: 3, wall: ochre, style: "up", gable: "front", double: true, loft: true, doorColor: green, roof: SLATE, stack: [0.36], seed: 52 }],
  [7.4, -46.9, 3.72, FACE + 0.16, { w: 6.2, d: 7.6, h: 3.1, rise: 2.7, wall: white, style: "up", gable: "front", double: true, doorColor: oxblood, roof: MOSS, stack: [], seed: 53 }],
  [2.6, -54.6, 3.72, FACE + 0.5, { w: 6.4, d: 7, h: 3.2, rise: 2.8, wall: oxblood, style: "up", gable: "front", double: true, loft: true, doorColor: "#d2cfc2", roof: SLATE, stack: [], near: false, seed: 54 }],
]
const CHURCH = [30, 20.2, -69]

// ---------------------------------------------------------------- the ground
// Level under each house, and running back into the rock round it.
const PADS = [...HOUSES.map(([x, z, y, turn, { w, d }]) => [x, z, y - 0.3, turn, w / 2 + 0.5, d / 2 + 0.7]), [CHURCH[0], CHURCH[2], CHURCH[1] - 0.3, 0.9, 5, 8]].map(([x, z, y, turn, w, d]) => ({ x, z, y, cos: Math.cos(turn), sin: Math.sin(turn), w, d, reach: Math.hypot(w, d) + 5 }))
function height(x, z) {
  let y = natural(x, z)
  if (z > QUAY.to - 0.3 && z < QUAY.from + 6) {
    // Behind the face of the quay it is made ground.
    if (x > QUAY.x + 0.62 + (z > STAIRS.from - 0.8 && z < STAIRS.to + 0.8 ? STAIRS.deep : 0)) y = Math.max(y, QUAY.top - 0.42)
    else y = Math.min(y, bed(x, z))
  }
  for (const pad of PADS) {
    const [dx, dz] = [x - pad.x, z - pad.z]
    if (Math.abs(dx) > pad.reach || Math.abs(dz) > pad.reach) continue
    const [u, v] = [Math.abs(dx * pad.cos - dz * pad.sin) - pad.w, Math.abs(dx * pad.sin + dz * pad.cos) - pad.d]
    const off = Math.hypot(Math.max(0, u), Math.max(0, v))
    y += (pad.y - y) * (1 - smoothstep(0, 2.6, off))
  }
  return y
}

export const TERRAIN = createTerrain({
  x: [[-1100, 160], [-120, 14], [-40, 2.4], [-12, 1.3], [8, 0.9], [30, 1.1], [60, 4], [130, 11], [330, 16], [520, 90], [900, 120]],
  z: [[-1500, 160], [-420, 40], [-240, 9], [-110, 3], [-88, 1.4], [-60, 1.1], [-30, 0.9], [-10, 0.9], [30, 1.8], [60, 8], [240, 30]],
  height,
  is: "turf",
  steep: "soil",
  trod: "gravel",
  from: 0.62,
  scale: 1.4,
  paint(x, z, y, steep) {
    const lie = noise(x / 5, z / 5)
    if (y < 3.4) {
      // Under the sea: shingle, sand and beds of weed, and over it the marks the tide leaves.
      const shingle = blend("#8f8b7c", "#6f6e66", noise(x / 1.3, z / 1.3))
      const weed = smoothstep(0.5, 0.66, noise.layered(x / 7 + 9, z / 7, 3)) * smoothstep(0.6, -0.8, y)
      const low = blend(blend(shingle, "#7d7a5c", smoothstep(-0.5, -2.5, y)), "#23301a", weed)
      const cove = z < -11 && z > -30 && steep < 0.7
      return [cove ? low : tidal("#6f6e68", y, x, z), 1]
    }
    // Turf wherever it can hold, and dark peat between the rocks (which stand on it: `crags`).
    const green = smoothstep(2.2, 0.9, steep) * smoothstep(3.6, 5.4, y + 2 * (lie - 0.5))
    const turf = blend(blend("#56642b", "#74783a", lie), "#867743", smoothstep(0.55, 0.8, noise(x / 11, z / 11 + 20)))
    // The moor is heather and bare stone.
    const high = smoothstep(30, 62, y + 46 * (noise.layered(x / 30, z / 30, 3) - 0.5))
    return [blend(blend("#4b4a3c", turf, green), "#66675c", high), Math.max((1 - green) * 0.8, 0.8 * high)]
  },
})
export const heightAt = height
const { lieAt } = TERRAIN

// ---------------------------------------------------------------- the quay
// What the sea reaches is built apart (`wet`), and so is what stands along it (`shore`): they go
// first into BUILT, so that the picture of what lies under the water (sea.js) can be drawn from the
// one alone, and a phone's picture of what the water mirrors from the two.
const [wet, shore, b] = [0, 1, 2].map(() => createBuilder({ edge: 0.012 }))

const long = QUAY.from - QUAY.to
const step = (z) => mix(QUAY.top, -0.35, (z - STAIRS.from) / (STAIRS.to - STAIRS.from)) // how high the stair is
const inStairs = (z) => z > STAIRS.from && z < STAIRS.to
wet.group({ at: [QUAY.x, 0, QUAY.to], turn: FACE }, () => {
  const z = (x) => QUAY.to + x
  masonry(wet, { long, low: -1.4, high: QUAY.top - 0.34, seed: 3, cut: (x, y) => (inStairs(z(x)) && y > step(z(x)) - 0.1) })
  coping(wet, { long, at: QUAY.top, seed: 4, cut: (x) => inStairs(z(x)) })
  // The wall behind the stair, and the stair.
  wet.group({ at: [STAIRS.from - QUAY.to, 0, -STAIRS.deep] }, () => {
    const run = STAIRS.to - STAIRS.from
    masonry(wet, { long: run, low: -0.5, high: QUAY.top - 0.34, seed: 8, deep: 0.4, cut: (x, y) => y < step(STAIRS.from + x) - 0.5 })
    coping(wet, { long: run, at: QUAY.top, wide: 0.6, seed: 9 })
    const count = 22
    wet.extrude([[0, 0], [run, 0], [run, -step(STAIRS.to) - 1.05], [0, -QUAY.top - 0.85]], STAIRS.deep - 0.1, { at: [0, -1.4, 0.02], turn: [Math.PI / 2, 0, 0], ...granite("#6a6a66") })
    for (let tread = 0; tread < count; tread++) {
      const [x, y] = [((tread + 0.5) / count) * run, mix(QUAY.top, -0.35, (tread + 1) / count)]
      wet.box(run / count + 0.05, 0.27, STAIRS.deep + 0.02, { at: [x, y - 0.27, STAIRS.deep / 2], ...granite(STONES[(tread * 5) % STONES.length], { size: 0.45 }), edge: 0.024, grain: "z" })
    }
    for (const x of [1.6, 4.4]) wet.group({ at: [x, 2.7 - x * 0.18, 0.02] }, () => ring(wet, 0.11))
  })
  // Iron let into it: rings, ladders, and the baulks that keep hulls off the stone.
  for (const x of [13.2, 19.4, 25.8, 32]) wet.group({ at: [x, 3.12, 0.02] }, () => ring(wet, 0.15))
  for (const x of [16.3, 29]) wet.group({ at: [x, QUAY.top - 0.02, 0.04] }, () => ladder(wet, 4.6))
  for (const x of [10.6, 14.8, 21.8, 27.2, 34]) wet.group({ at: [x, 0, 0.13] }, () => {
    wet.box(0.26, 4.3, 0.24, { at: [0, -0.5, 0], color: "#6d6051", is: "wood", rough: 0.75, bump: 1, edge: 0.03, grain: "y" })
    for (const y of [0.7, 2.1, 3.4]) wet.lathe([[0.001, 0], [0.034, 0], [0.026, 0.02], [0.001, 0.028]], { at: [0, y, 0.12], turn: [Math.PI / 2, 0, 0], color: PAINT.rust, is: "cast", metal: 0.3, sides: 10 })
  })
})
// Its end, over the cove, and the paving: setts, with a worn way of flags down the middle.
wet.group({ at: [16.5, 0, QUAY.to], turn: Math.PI }, () => {
  masonry(wet, { long: 11.5, low: -1.4, high: QUAY.top - 0.34, seed: 14 })
  coping(wet, { long: 11.5, at: QUAY.top, seed: 15 })
})
const [front, back] = [QUAY.x + 0.6, 15.4]
b.extrude([[front, QUAY.from], [back, QUAY.from], [back, QUAY.to + 0.6], [front, QUAY.to + 0.6], [front, STAIRS.from], [front + 1.3, STAIRS.from], [front + 1.3, STAIRS.to], [front, STAIRS.to]], 0.3, { at: [0, QUAY.top - 0.33, 0], color: "#85827a", is: "cobble", with: "#4b4a45", size: 0.85, rough: 0.72, bump: 0.8 })
for (let x = 0; x < 34; x++) for (const side of [0, 1]) b.box(between(random, 0.94, 1.0), 0.05, 0.98, { at: [9.4 + side * 1.0, QUAY.top - 0.044 + between(random, 0, 0.006), -10.6 + x * 1.02], color: blend("#8f8c85", "#75746f", random()), is: "concrete", size: 0.5, rough: 0.72, dark: 0.75, edge: 0.012 })
const BOLLARDS = [[5.62, -11.6], [5.62, -1.7], [5.62, 5.4], [5.62, 12.2], [5.62, 20]]
for (const [x, z] of BOLLARDS) b.group({ at: [x, QUAY.top, z] }, () => {
  bollard(b)
  // The rope that is made fast to it, from the quay's edge (the rest of it moves: Harbour.js).
  const turns = Array.from({ length: 34 }, (_, at) => [Math.sin(at * 0.55 - 1.7) * 0.165, 0.2 + at * 0.0052, Math.cos(at * 0.55 - 1.7) * 0.165])
  b.tube([[EDGE[0] - x, EDGE[1] - QUAY.top, 0.15], [EDGE[0] - x + 0.2, 0.05, 0.13], ...turns], 0.0175, { ...rope(PAINT.manila), steps: 110, sides: 6 })
})

// What stands about on it.
const put = (x, z, turn, make, y = QUAY.top) => b.group({ at: [x, y, z], turn }, make)
put(6.9, -0.6, Math.PI + 0.3, () => crane(b))
for (const [x, z] of [[13.1, -10.6], [13.1, 9.8], [13.1, 21]]) put(x, z, 0, () => lampPost(b))
put(7.4, -8.6, 0.2, () => heap(b, { w: 2.1, d: 1.6, h: 0.62, color: PAINT.teal, seed: 3, cords: 30 }))
put(7.5, -6.3, 1.1, () => heap(b, { w: 1.7, d: 1.3, h: 0.5, color: PAINT.netrust, seed: 5, corks: PAINT.mustard, cords: 24 }))
for (const [x, y, z, turn] of [[8.6, 0, -4.4, 0.05], [8.62, 0.27, -4.42, 0.12], [8.55, 0.54, -4.38, -0.04], [9.5, 0, -4.3, 0.1], [9.46, 0.27, -4.33, 0.02], [8.9, 0, -3.7, -0.2]]) put(x, z, turn, () => fishBox(b, { color: y > 0.4 ? "#8b7450" : y ? "#75654e" : PAINT.weathered }), QUAY.top + y)
for (const [x, y, z, turn] of [[6.6, 0, 7.2, 1.5], [6.6, 0, 7.75, 1.62], [6.62, 0.39, 7.5, 1.5], [7.35, 0, 7.4, 1.4], [6.6, 0, 8.4, 1.55], [7.3, 0, 8.1, 1.5], [6.95, 0.39, 8.1, 1.6]]) put(x, z, turn, () => creel(b), QUAY.top + y)
put(12.9, 0.2, 0, () => barrel(b))
put(13.4, -0.5, 0.5, () => barrel(b, { color: "#6a4f36" }))
put(12.7, -0.55, 0.9, () => barrel(b, { color: "#5b6a5e", h: 0.7, r: 0.25 }))
put(6.4, 3.4, 0.4, () => coil(b, { radius: 0.36, layers: 4, seed: 2 }))
put(6.5, -11, 2.2, () => coil(b, { radius: 0.32, layers: 5, color: PAINT.hemp, seed: 4 }))
put(10.6, 13.6, 0.1, () => rack(b, { seed: 2 }))
put(11.6, -9.4, 1.35, () => rack(b, { seed: 5, color: "#2b4d58", long: 3.4 }))
for (const [x, z, r, color] of [[7.9, 9.3, 0.2, PAINT.mustard], [8.25, 9.0, 0.17, "#b8401f"], [8.1, 9.55, 0.17, white]]) put(x, z, x * 9, () => b.group({ turn: [0.9, 0, 0.7] }, () => float(b, r, color)), QUAY.top + r)
b.group({ at: [14.42, 5.7, -0.4], turn: FACE }, () => lifebuoy(b, { r: 0.34 }))
// A stake in the shingle for the boat that is drawn up there: where its rope is made fast.
export const STAKE = [12.4, lieAt(12.4, -21.4) + 0.5, -21.4]
b.group({ at: STAKE, turn: [0.06, 0, -0.14] }, () => {
  b.tube([[0, -1, 0], [0, 0.16, 0]], (u) => 0.055 + 0.012 * u, { ...wood(PAINT.weathered), steps: 4, sides: 9, caps: true })
  b.tube(Array.from({ length: 26 }, (_, at) => [Math.sin(at * 0.7) * 0.078, -0.05 + at * 0.0042, Math.cos(at * 0.7) * 0.078]), 0.0165, { ...rope(PAINT.manila), steps: 80, sides: 6 })
})

// ---------------------------------------------------------------- the houses
HOUSES.forEach(([x, z, y, turn, kind], index) => {
  const to = index < 3 ? shore : b // the row along the quay
  to.group({ at: [x, y, z], turn }, () => house(to, kind))
})
// Stairs and paths of boards between them.
stair(b, [14.2, 4.1, -11.4], [20.2, 9.0, -17.2])
stair(b, [22.6, 4.3, 9.4], [27.6, 9.7, 7.6])
stair(b, [28.6, 9.6, -6.6], [37.4, 15.6, -7.6], { rail: PAINT.weathered })
stair(b, [18.6, 9.4, -39.4], [20, 11.8, -42.4], { rail: PAINT.weathered })

// The boathouses, their posts, and the way of boards along the front of them.
for (const [x, z, y, turn, { w, d, ...kind }] of SHEDS) shore.group({ at: [x, y, z], turn }, () => {
  house(shore, { w, d, plinth: 0, lamp: true, ...kind })
  shore.box(w + 0.1, 0.26, d + 0.1, { at: [0, -0.32, 0], ...wood(PAINT.weathered, { dark: 0.5 }) })
})
const under = (x, z, top, seed, r = 0.13) => pile(wet, x, z, Math.min(natural(x, z), top - 0.4) - 0.5, top, { r, seed, head: false, lean: [between(random, -0.1, 0.1), between(random, -0.1, 0.1)] })
for (const [x, z, y, turn, { w, d }] of SHEDS) for (const u of [-0.46, -0.16, 0.16, 0.46]) for (const v of [0.46, 0.1, -0.3]) under(x + Math.cos(turn) * u * w + Math.sin(turn) * v * d, z - Math.sin(turn) * u * w + Math.cos(turn) * v * d, y - 0.3, u * 9 + v)
export const DECK = 3.66
// [from, to, how wide]: each length of it.
const WALKS = [[[5.6, -26.8], [4.4, -43.2], 2.4], [[4.4, -43], [-0.6, -51.6], 2.2], [[-0.6, -51.4], [-4.4, -59], 2.2], [[4.6, -30.2], [-8.6, -30.9], 2.6]]
WALKS.forEach(([[x0, z0], [x1, z1], wide], index) => {
  const [run, turn] = [Math.hypot(x1 - x0, z1 - z0), -Math.atan2(z1 - z0, x1 - x0)]
  shore.group({ at: [x0, DECK - (index % 2) * 0.004, z0], turn }, () => boards(shore, run, wide, { seed: 60 + index }))
  const pairs = Math.round(run / 2.9)
  for (let pair = 0; pair <= pairs; pair++) for (const side of [-1, 1]) {
    const u = pair / pairs
    const [x, z] = [mix(x0, x1, u) + Math.sin(turn) * side * (wide / 2 - 0.12), mix(z0, z1, u) + Math.cos(turn) * side * (wide / 2 - 0.12)]
    // On the jetty every other pair stands up past the boards, for boats to lie against.
    const up = index === 3 && pair % 2 === 1
    pile(wet, x, z, natural(x, z) - 0.5, up ? DECK + 0.85 : DECK - 0.1, { r: 0.15, seed: pair + side, head: up })
  }
  if (index === 3) for (let pair = 0; pair < pairs; pair++) for (const side of [-1, 1]) {
    const [u, v] = [pair / pairs, (pair + 1) / pairs]
    const at = (share, y) => [mix(x0, x1, share) + Math.sin(turn) * side * (wide / 2 - 0.12), y, mix(z0, z1, share) + Math.cos(turn) * side * (wide / 2 - 0.12)]
    wet.tube([at(pair % 2 ? u : v, 0.5), at(pair % 2 ? v : u, 3.2)], 0.075, { color: "#6f6354", is: "wood", rough: 0.75, steps: 2, sides: 7 })
  }
})
b.group({ at: [-7.7, DECK, -30.2] }, () => lampPost(b, { h: 2.6 }))
put(-5.2, -31.4, 0.2, () => heap(b, { w: 1.5, d: 1.0, h: 0.46, color: PAINT.netrust, seed: 21, cords: 18 }), DECK)
for (const [x, z, y] of [[-2.2, -31.5, 0], [-2.22, -31.48, 0.27], [-1.35, -31.5, 0], [1.2, -29.7, 0]]) put(x, z, x * 3, () => fishBox(b, { color: y ? "#7d6a50" : PAINT.weathered }), DECK + y)
for (const [x, z, y] of [[0.6, -31.5, 0], [0.62, -31.48, 0.39], [1.3, -31.55, 0]]) put(x, z, 0.1 + x, () => creel(b), DECK + y)
put(5.2, -33.6, 0, () => barrel(b), DECK)
put(4.6, -37.4, 0.4, () => heap(b, { w: 1.5, d: 1.1, h: 0.5, color: PAINT.teal, seed: 23, cords: 18 }), DECK)
put(3.7, -41.4, 1.7, () => rack(b, { long: 3, seed: 7, color: "#6d3a20" }), DECK)

// ---------------------------------------------------------------- the church, and the light
b.group({ at: CHURCH, turn: FACE + 0.75 }, () => {
  const kind = { trim: PAINT.white, wall: PAINT.white, roof: SLATE, near: false, plinth: 2.4 }
  b.group({ at: [0, 0, -5] }, () => house(b, { ...kind, w: 7.2, d: 11, h: 4.6, rise: 4, gable: "front", door: null, windows: [], stack: [], seed: 61 }))
  b.group({ at: [0, 0, 2.1] }, () => {
    house(b, { ...kind, w: 3.6, d: 3.6, h: 8, rise: 0.4, door: 0, doorColor: oxblood, windows: [], sides: false, stack: [], lamp: false, seed: 62 })
    b.lathe([[2.75, 8], [2.6, 8.3], [1.5, 9.4], [0.05, 14.4], [0.001, 14.5]], { turn: Math.PI / 4, color: "#4d5b5c", is: "brick", with: "#22292a", size: 1.8, sides: 4, flat: true })
    b.box(0.07, 1.5, 0.07, { at: [0, 14.2, 0], color: PAINT.brass, is: "brushed", metal: 1 })
    b.box(0.6, 0.07, 0.07, { at: [0, 15.1, 0], color: PAINT.brass, is: "brushed", metal: 1 })
  })
})
wet.group({ at: LIGHT.at }, () => drum(wet, 4.5, -6.4, 0.6, { seed: 31, course: 0.54 }))
shore.group({ at: LIGHT.at }, () => lighthouse(shore, LIGHT.lamp))
// A paved way along the top of the breakwater, from the point to the light.
for (let index = 1; index < MOLE.length; index++) {
  const [[x0, z0], [x1, z1]] = [MOLE[index - 1], MOLE[index]]
  const run = Math.hypot(x1 - x0, z1 - z0)
  shore.group({ at: [x0, 0, z0], turn: -Math.atan2(z1 - z0, x1 - x0) }, () => {
    shore.box(run + 1, 3.7, 2.7, { at: [run / 2, 1.2, 0], color: "#6c6b66", is: "concrete" })
    for (const side of [1, -1]) shore.group({ at: [side > 0 ? -0.6 : run + 0.6, 0, side * 1.5], turn: side > 0 ? 0 : Math.PI }, () => {
      masonry(shore, { long: run + 1.2, low: 1.76, high: 4.7, course: 0.58, deep: 0.5, seed: 40 + index })
      coping(shore, { long: run + 1.2, at: 4.98, wide: 0.7, high: 0.3, seed: 50 + index })
    })
    shore.box(run + 1, 0.06, 2.4, { at: [run / 2, 4.88, 0], color: "#85827a", is: "cobble", with: "#4b4a45", size: 0.85 })
  })
}

// Gulls, wherever there is something to stand on.
for (const [x, y, z, turn] of [[-8.62, 4.52, -29.62, 2.5], [-2.6, 4.52, -29.42, 3.4], [5.62, 4.72, 5.4, 3.9], [10.1, 8.2, 2.9, 2.9], [16.6, 10.42, -6.9, 3.3], [6.2, 10.0, -31.6, 2.6], [5.1, 10.2, -38.7, 3.6], [-7.7, 7.14, -30.2, 4.2]]) put(x, z, turn, () => standing(b), y)

export const SUNK = wet.vertices // how many of BUILT's points, from the first, may stand in the sea
export const SHORE = SUNK + shore.vertices // and how many of them stand in it or along it
const all = createBuilder()
for (const part of [wet, shore, b]) all.keep(part.geometry())
export const BUILT = all.geometry()

// ---------------------------------------------------------------- scattered
// The breakwater's stones, tipped down both sides of it and round its end.
const armour = []
const along = MOLE.map(([x, z]) => new THREE.Vector2(x, z))
const runs = along.slice(1).map((point, index) => point.distanceTo(along[index]))
const whole = runs.reduce((sum, run) => sum + run, 0)
for (let index = 0; index < 330; index++) {
  let far = random() * (whole + 9)
  const past = Math.max(0, far - whole)
  far = Math.min(far, whole)
  let leg = 0
  while (leg < runs.length - 1 && far > runs[leg]) far -= runs[leg++]
  const way = along[leg + 1].clone().sub(along[leg]).normalize()
  const at = along[leg].clone().addScaledVector(way, far + past)
  const [side, out] = [random() < 0.62 ? 1 : -1, random()]
  const wide = 1.6 + out * 7 + past * 0.1
  at.add(new THREE.Vector2(way.y, -way.x).multiplyScalar(side * wide * (past ? random() : 1)))
  const y = mix(4, -2.6, Math.min(1, (past ? Math.max(out, past / 9) : out))) + between(random, -0.3, 0.3)
  if (Math.hypot(at.x - LIGHT.at[0], at.y - LIGHT.at[2]) < 4.7) continue
  const size = between(random, 0.9, 1.7)
  armour.push({ at: [at.x, y, at.y], turn: [between(random, -0.5, 0.5), random() * TAU, between(random, -0.5, 0.5)], scale: size, tint: STONES[Math.floor(random() * STONES.length)] })
}
const third = (list, which) => list.filter((_, index) => index % 3 === which)

// Weed: straps of it hanging where the sea covers the stone for half the day.
function wrack(seed) {
  const own = seeded(seed)
  const made = createBuilder({ sway: true }) // (seen from both sides, as leaves are; it does not blow about)
  // A head of it: from one hold on the stone every strap goes out, over and down, as wet hair does.
  for (let strap = 0; strap < 17; strap++) {
    const [aside, run, wide, out, over] = [2 * (strap / 16) - 1 + between(own, -0.1, 0.1), between(own, 0.34, 0.8), between(own, 0.022, 0.036), between(own, 0.06, 0.17), between(own, 0.02, 0.07)]
    const at = (u) => [aside * 0.27 * Math.sqrt(u) + 0.02 * u * Math.sin(u * 6 + strap), over * Math.sin(Math.min(1, u * 2.6) * Math.PI) - run * u ** 1.5, -0.02 + out * Math.sin(Math.min(1, u * 2.1) * 1.8)]
    made.skin(Array.from({ length: 6 }, (_, row) => [-1, 1].map((side) => at(row / 5).map((n, axis) => n + (axis === 1 ? 0.5 * side * wide * aside * (1 - row / 5) : axis ? -0.6 * aside * side * wide : side * wide * [0.5, 0.9, 1, 1, 0.8, 0.25][row])))), { fine: 1, paint: (x, y, z) => blend("#15180b", strap % 3 ? "#4b471b" : "#74692f", smoothstep(-0.02, 0.6, -y / run) * 0.8 + smoothstep(0.05, 0.16, z) * 0.2), rough: 0.92 })
  }
  return made.geometry()
}
const WRACK = ["#ffffff", "#c2b99a", "#9a9270", "#d6cfa8", "#7d7a5a", "#e0cf9c"]
const hung = []
for (let index = 0; index < 1250; index++) {
  const z = between(random, QUAY.to, 20)
  const y = between(random, -0.2, 1.5)
  if (noise(z / 1.9, y / 1.4) < 0.3 + 0.16 * y || (inStairs(z) && y > step(z) - 0.2)) continue
  hung.push({ at: [QUAY.x - 0.02, y, z], turn: FACE + between(random, -0.15, 0.15), scale: between(random, 0.7, 1.25), tint: WRACK[Math.floor(random() * WRACK.length)] })
}
for (let index = 0; index < 260; index++) {
  const x = between(random, 5.2, 13)
  const y = between(random, 0, 1.6)
  if (y > natural(x, QUAY.to - 0.4) - 0.1) hung.push({ at: [x, y, QUAY.to - 0.02], turn: Math.PI, scale: between(random, 0.7, 1.2), tint: WRACK[Math.floor(random() * WRACK.length)] })
}
const washed = strew({ ground: lieAt, count: 900, within: [-24, -84, 16, -26], keep: (x, z, y) => y > -0.4 && y < 1.6 && 0.8, size: [0.9, 1.9], seed: 91, tilt: 0.9, tints: WRACK })

const clear = (x, z) => PADS.every((pad) => Math.hypot(x - pad.x, z - pad.z) > pad.w + 0.6) && (z < QUAY.to - 1 || x > 20)
const ledges = (x, z, y) => y > 5.2 && clear(x, z) && TERRAIN.geometry && steepAt(x, z) < 0.75
const steepAt = (x, z) => Math.hypot(lieAt(x + 0.7, z) - lieAt(x - 0.7, z), lieAt(x, z + 0.7) - lieAt(x, z - 0.7)) / 1.4
// Where the hill is steep the rock comes through: a block of it for every step it goes up, all
// lying one way as their beds do, in outcrops with turf between. (A gneiss, cooler than the quay.)
const crags = []
const GNEISS = ["#6d7071", "#7a7c7a", "#5f6568", "#85847e", "#6a6d6a", "#767a7d"]
const outcrop = (x, z) => noise.layered(x / 15 + 60, z / 10, 2)
for (let z = -102; z < 20; z += 1.3) for (let x = -12, last = null; x < 60; x += 0.4) {
  const [px, pz] = [x, z + between(random, -0.6, 0.6)]
  const y = lieAt(px, pz)
  last ??= y
  if (Math.abs(y - last) < 1.25 || steepAt(px, pz) < 0.7) continue
  last = y
  if (y < 1 || !clear(px, pz) || (pz > QUAY.to - 1.2 && px < 20)) continue
  const bare = px < foot(pz) + 7 ? 1 : smoothstep(0.42, 0.6, outcrop(px, pz))
  if (bare < 0.3) continue
  const size = between(random, 1.0, 1.7) * (0.7 + 0.45 * bare)
  crags.push({ at: [px + 0.35, y - 0.42 * size, pz], turn: [between(random, -0.2, 0.2), between(random, -0.35, 0.35), between(random, -0.2, 0.3)], scale: [size, size * between(random, 0.75, 1.05), size * between(random, 1, 1.5)], tint: GNEISS[Math.floor(random() * GNEISS.length)], close: pz > -46 && px < 34, kind: crags.length % 2 })
}
const beach = (x, z) => z < QUAY.to - 0.6 && z > -29 && x > 1 && x < 18
const offSlip = (x, z) => Math.hypot(x - SLIP[0], (z - SLIP[1]) * 1.4) > 2.3 // clear of the boat drawn up there
const shingle = (count, size, seed) => strew({ ground: lieAt, count, within: [0, -30, 18, -12.4], keep: (x, z) => beach(x, z) && offSlip(x, z), size, seed, sink: 0.03, tilt: 0.5, tints: ["#ffffff", "#d8d2c4", "#b9c0c0", "#a19a8c", "#e8e6dc", "#8f979a"] })
export const SCATTER = [
  { geometry: fells(), spots: [{ at: [0, 0, 0] }], shadow: false, unseen: ["below"] },
  ...[0, 1, 2].map((which) => ({ geometry: boulder(70 + which, { color: "#ffffff", detail: 3 }), spots: third(armour, which), afloat: true, tidal: true })),
  { geometry: wrack(5), spots: [...hung, ...washed], shadow: false, afloat: true, near: 70 },
  { geometry: pebble(1), afloat: true, near: 28, unseen: ["above"], spots: shingle(1700, [0.04, 0.12], 92) },
  { geometry: pebble(2), afloat: true, near: 45, unseen: ["above"], spots: shingle(330, [0.12, 0.26], 96) },
  { geometry: boulder(76, { detail: 3, color: "#7d7c77" }), afloat: true, tidal: true, spots: strew({ ground: lieAt, count: 260, within: [-16, -84, 20, -12.6], keep: (x, z, y) => y > -1.4 && y < 4 && noise(x / 5, z / 5) > 0.45 && offSlip(x, z), size: [0.3, 1.1], seed: 93, sink: 0.2, tilt: 0.5 }) },
  // The rock the town stands on, broken as it has weathered: finer where the pages come close.
  ...[0, 1, 2, 3].map((which) => ({ geometry: boulder(80 + which, { color: "#ffffff", detail: which < 2 ? 3 : 1, squash: [1.15, 0.95, 1.45] }), afloat: true, tidal: true, unseen: ["below"], spots: crags.filter(({ close, kind }) => close === which < 2 && kind === which % 2) })),
  // Out on the moor it only just comes through.
  { geometry: boulder(84, { color: "#ffffff", detail: 1, squash: [1.5, 0.6, 1.2] }), shadow: false, unseen: ["below"], spots: strew({ ground: lieAt, count: 2600, within: [58, -330, 260, 20], keep: (x, z, y) => y > 6 && noise.layered(x / 30, z / 30, 3) > 0.55, size: [0.9, 3.2], seed: 97, sink: 0.42, tilt: 0.3, tints: ["#66695f", "#5b6058", "#70716a", "#5d5f52"] }) },
  { geometry: grass({ seed: 1, blades: 9, height: 0.34, spread: 0.7, width: 0.028, colors: ["#4a5522", "#8c9142", "#bda968"] }), near: 46, shadow: false, unseen: ["above", "below"], spots: strew({ ground: lieAt, count: 20000, within: [-10, -84, 52, 24], keep: ledges, size: [0.7, 1.5], seed: 94, sink: 0.03, tints: ["#ffffff", "#e8e6c0", "#d9dcb0"] }) },
  // Heather and long grass out on the point, where the light stands, and scrub on the moor behind it:
  // only drawn once the journey goes there (`late`, Harbour.js).
  { late: true, geometry: grass({ seed: 2, blades: 9, height: 0.62, spread: 1.5, width: 0.08, colors: ["#4c4a2a", "#6f6a36", "#8d7f4c"] }), shadow: false, unseen: ["above", "below"], spots: [[5200, 1, [-14, -128, 74, -80]], [3600, 1.9, [-14, -172, 74, -124]], [4600, 2.3, [66, -330, 200, -150]]].flatMap(([count, size, within]) => strew({ ground: lieAt, count, within, keep: (x, z, y) => y > 4.6 && noise(x / 9, z / 9 + 40) > 0.36, size: [0.7 * size, 1.7 * size], seed: 98, sink: 0.05, tints: ["#ffffff", "#e0d8b0", "#b9a878"] })) },
  { geometry: flowers({ seed: 4, stems: 3, petals: 5, color: "#efe9d6", middle: "#d9a531", height: 0.42 }), near: 30, shadow: false, unseen: ["above", "below"], spots: strew({ ground: lieAt, count: 1800, within: [14, -70, 46, 22], keep: (x, z, y) => ledges(x, z, y) && noise(x / 4, z / 4 + 9) > 0.55, size: [0.8, 1.4], seed: 95 }) },
]

// ---------------------------------------------------------------- the rest
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const SETTING = {
  floor: 0, fog: 0.5, mist: 0.6, mistTop: 10, sunHaze: 0.25, ambient: 1.1, shadow: [60, 300], soft: 1.5,
  // (Small things cast shadows here: a rail, a window's frame, a rope.)
  sunAt: 300, bias: [-0.00012, 0.22],
  shadeBox: [-14, -3, -64, 40, 24, 22],
  clouds: {},
  picture: { exposure: 1.08, contrast: 1.08, colour: 1.08, shadows: "#6d8794", lights: "#fffcf4", bloom: 0.4, reach: 1.1, corners: 0.7, vignette: 0.14 },
}

