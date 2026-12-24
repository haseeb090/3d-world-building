// The house: one storey under a deep flat roof, beside a pool. It is drawn as an architect would
// draw it, on a module of 1.3 metres: the paving, the ceiling's panels, the glazing and the columns
// all stand on the same lines. x runs along the water, z out over it, and y is up from the water.
//
//   the long wall   board-marked concrete, one row to a board, from the garden to the fireside
//   the slot        a strip of open sky along the top of that wall, so the sun can come down it
//   the opening     a square left in the roof for the birch that stands on the terrace
//
// Plain data: three.js is used for geometry alone.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

export const M = 1.3
export const FLOOR = 0.42
export const CEILING = 3.22
export const TOP = 3.56
export const ROOF = { x: [-13.65, 13.65], z: [-12, 2.55] }
export const WALL = { x: [-22.1, 6.5], z: -8 }
export const SLOT = { x: [-12.35, 6.5], z: [-8, -7.2] }
export const OPENING = { x: [-9.1, -6.5], z: [-4.6, -2] }
export const ROOM = { x: [-2.6, 10.4], z: [-8, -2] }
export const TERRACE = { x: [-13, 13], z: [-8, 1.9] }
export const POOL = { x: [-18.2, 18.2], z: [-0.6, 26] }
export const COLUMNS = [-10.4, -5.2, 0, 5.2, 10.4]
export const STEPS = { x: -11.7, from: 24.9, pace: 1.582, count: 15 }
export const FIRE = { x: [1.95, 3.9], y: [FLOOR + 0.42, FLOOR + 1.12], z: -8 }
export const LANTERN = [2.6, FLOOR + 1.62, -3.2]
// The two leaves that slide, each made along x from its middle: one lets the visitor in beside the
// long wall, the other out again to the pool. `open` is how far each goes.
export const LEAVES = {
  door: { at: [ROOM.x[0] + 0.09, FLOOR + 0.045, -7.13], turn: Math.PI / 2, wide: 1.66, open: [0, 0, 1.72] },
  pool: { at: [-1.3, FLOOR + 0.045, ROOM.z[1] - 0.09], turn: 0, wide: 2.56, open: [2.6, 0, 0] },
}

export const PAINT = {
  board: "#b7b8b4", pale: "#c0c1bc", soffit: "#cbcbc5", paver: "#adaea8", base: "#3b3d3e", coping: "#5d6162",
  steel: "#b4b5b1", bronze: "#2b2825", black: "#17181a", brass: "#c79b46",
  walnut: "#67482b", walnutPale: "#87603a", walnutDark: "#453020", oak: "#b18a5b",
  leather: "#36452f", ochre: "#b8892b", blue: "#27465f", linen: "#d9d4c5", cord: "#c4ad7f", lamp: "#ffe0ae", glass: "#393f42",
}
// The line of light hidden in the slot, which washes down the long wall in the evening.
export const STRIP = { x: [-12.2, 6.35], y: CEILING + 0.1, z: SLOT.z[1] - 0.064 }
const concrete = (color = PAINT.pale, more) => ({ color, is: "concrete", ...more })
const walnut = (color = PAINT.walnut, more) => ({ color, is: "wood", rough: 0.44, ...more })
const bronze = { color: PAINT.bronze, is: "brushed", rough: 0.42, metal: 0.8 }
const steel = { color: PAINT.steel, is: "brushed", rough: 0.26, metal: 1 }
const mix = (a, b, u) => a + (b - a) * u
const tint = new THREE.Color()
const shade = (hex, by) => `#${tint.set(hex).multiplyScalar(by).getHexString()}`
const pairs = (places) => places.slice(1).map((to, index) => [places[index], to])
const every = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step)

// ---------------------------------------------------------------- the roof
function roof(b) {
  const random = seeded(41)
  const [x0, x1] = ROOF.x
  const [z0, z1] = ROOF.z
  const box = (a, c, e, d) => [[a, c], [e, c], [e, d], [a, d]]
  const slot = box(SLOT.x[0], SLOT.z[0], SLOT.x[1], SLOT.z[1])
  const opening = box(OPENING.x[0], OPENING.z[0], OPENING.x[1], OPENING.z[1])
  b.extrude(box(x0 + 0.18, z0 + 0.18, x1 - 0.18, z1 - 0.18), TOP - CEILING - 0.08, { at: [0, CEILING + 0.03, 0], holes: [slot, opening], ...concrete(PAINT.soffit) })

  // Its edge, cast in lengths. It hangs two centimetres below the ceiling, and a groove runs behind
  // it: the drip, where rain lets go before it can run back along the concrete.
  const edge = (from, to, at, along) => {
    const count = Math.round((to - from) / 5.46)
    for (let piece = 0; piece < count; piece++) {
      const [a, c] = [mix(from, to, piece / count), mix(from, to, (piece + 1) / count)]
      const long = c - a - 0.005
      b.box(along ? long : 0.17, TOP - CEILING + 0.02, along ? 0.17 : long, { at: along ? [(a + c) / 2, CEILING - 0.02, at] : [at, CEILING - 0.02, (a + c) / 2], edge: 0.012, ...concrete(shade(PAINT.pale, 1.02 + 0.05 * random())) })
    }
  }
  edge(x0, x1, z1 - 0.085, true)
  edge(x0, x1, z0 + 0.085, true)
  edge(z0 + 0.17, z1 - 0.17, x0 + 0.085, false)
  edge(z0 + 0.17, z1 - 0.17, x1 - 0.085, false)
  // A dark gap over it, and a thin steel cap that seems to float.
  const ring = (inset, wide, y, high, part) => {
    const [a, c, e, d] = [x0 + inset, x1 - inset, z0 + inset, z1 - inset]
    for (const z of [e + wide / 2, d - wide / 2]) b.box(c - a, high, wide, { at: [(a + c) / 2, y, z], ...part })
    for (const x of [a + wide / 2, c - wide / 2]) b.box(wide, high, d - e - wide * 2, { at: [x, y, (e + d) / 2], ...part })
  }
  ring(0.12, 0.2, TOP - 0.01, 0.05, { color: "#1b1d1e", rough: 0.9 })
  ring(0.075, 0.28, TOP + 0.04, 0.035, { ...bronze, color: "#4a4a49", edge: 0.004 })

  // The ceiling, inside and out: panels two modules by one, with a line between. Their edges are
  // left sharp: beside the slot a rounded one, finer than a pixel, glitters.
  const xs = [x0 + 0.21, -11.7, -9.1, -6.5, -3.9, -1.3, 1.3, 3.9, 6.5, 9.1, 11.7, x1 - 0.21]
  const zs = [SLOT.z[1], -5.9, -4.6, -3.3, -2, -0.7, 0.6, z1 - 0.21]
  for (const [a, c] of pairs(xs)) for (const [e, d] of pairs(zs)) {
    if (a >= OPENING.x[0] - 0.01 && c <= OPENING.x[1] + 0.01 && e >= OPENING.z[0] - 0.01 && d <= OPENING.z[1] + 0.01) continue
    b.box(c - a - 0.009, 0.034, d - e - 0.009, { at: [(a + c) / 2, CEILING, (e + d) / 2], edge: 0, ...concrete(shade(PAINT.soffit, 0.96 + 0.08 * random())), bump: 0.6 })
  }
  // Ribs across the slot, one to every bay, and glass over the part of it that is indoors.
  for (const x of every(-10.4, 5.2, 2.6)) b.box(0.14, 0.31, 0.8, { at: [x, CEILING + 0.01, -7.6], edge: 0.008, ...concrete(PAINT.pale) })
  b.box(SLOT.x[1] - SLOT.x[0], 0.3, 0.05, { at: [(SLOT.x[0] + SLOT.x[1]) / 2, CEILING + 0.03, SLOT.z[1] - 0.026], edge: 0, ...concrete(PAINT.pale) })
  for (const x of [SLOT.x[0] - 0.02, SLOT.x[1] + 0.02]) b.box(0.05, 0.33, 0.86, { at: [x, CEILING + 0.005, -7.6], ...concrete(PAINT.pale) })
  b.box(STRIP.x[1] - STRIP.x[0], 0.02, 0.022, { at: [(STRIP.x[0] + STRIP.x[1]) / 2, STRIP.y, STRIP.z], edge: 0, color: PAINT.lamp, glow: 5 })
  // The lining of the opening the birch goes up through, and steel round its rim.
  const [ox0, ox1] = OPENING.x
  const [oz0, oz1] = OPENING.z
  for (const z of [oz0, oz1]) {
    b.box(ox1 - ox0 + 0.1, 0.36, 0.05, { at: [(ox0 + ox1) / 2, CEILING - 0.015, z], edge: 0, ...concrete(PAINT.pale) })
    b.box(ox1 - ox0 + 0.24, 0.05, 0.12, { at: [(ox0 + ox1) / 2, TOP - 0.01, z + Math.sign(z - (oz0 + oz1) / 2) * 0.05], ...bronze, color: "#4a4a49", edge: 0.004 })
  }
  for (const x of [ox0, ox1]) {
    b.box(0.05, 0.36, oz1 - oz0, { at: [x, CEILING - 0.015, (oz0 + oz1) / 2], edge: 0, ...concrete(PAINT.pale) })
    b.box(0.12, 0.05, oz1 - oz0, { at: [x + Math.sign(x - (ox0 + ox1) / 2) * 0.05, TOP - 0.01, (oz0 + oz1) / 2], ...bronze, color: "#4a4a49", edge: 0.004 })
  }
  for (const z of [SLOT.z[0] - 0.05, SLOT.z[1] + 0.05]) b.box(SLOT.x[1] - SLOT.x[0] + 0.2, 0.05, 0.1, { at: [(SLOT.x[0] + SLOT.x[1]) / 2, TOP - 0.01, z], ...bronze, color: "#4a4a49", edge: 0.004 })

  // On top it is planted: stonecrop in greens, rust and gold, inside a border of pale gravel.
  const colours = ["#59643c", "#6a7146", "#4f5b39", "#747349", "#7c7449", "#69603f"]
  const blot = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.83 + 1.7 * Math.sin(z * 0.61)) + 0.24 * Math.sin(z * 1.27 + 1.3 * Math.sin(x * 0.47 + 2.1)) + 0.16 * Math.sin(x * 2.9 + z * 2.3)
  const field = (a, c, e, d) => {
    const w = c - a
    const deep = d - e
    b.add(new THREE.PlaneGeometry(w, deep, Math.max(1, Math.round(w / 0.4)), Math.max(1, Math.round(deep / 0.4))).rotateX(-Math.PI / 2), {
      at: [(a + c) / 2, TOP + 0.03, (e + d) / 2], is: "moss", size: 1.2, bump: 1.6,
      paint: (x, y, z) => colours[Math.max(0, Math.min(5, Math.floor(blot(x + (a + c) / 2, z + (e + d) / 2) * 5 + 0.8 * Math.sin(x * 7.1 + z * 5.3))))],
    })
  }
  const [a, c, e, d] = [x0 + 0.7, x1 - 0.7, z0 + 0.7, z1 - 0.7]
  field(a, c, e, -8.25)
  field(SLOT.x[1] + 0.25, c, -8.25, -6.95)
  field(a, c, -6.95, oz0 - 0.25)
  field(a, ox0 - 0.25, oz0 - 0.25, oz1 + 0.25)
  field(ox1 + 0.25, c, oz0 - 0.25, oz1 + 0.25)
  field(a, c, oz1 + 0.25, d)
  b.extrude(box(x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3), 0.045, { at: [0, TOP - 0.03, 0], holes: [box(SLOT.x[0] - 0.05, SLOT.z[0] - 0.05, SLOT.x[1] + 0.05, SLOT.z[1] + 0.05), box(ox0 - 0.05, oz0 - 0.05, ox1 + 0.05, oz1 + 0.05)], color: "#b5b3aa", is: "gravel", size: 0.8 })
}

// ---------------------------------------------------------------- the long wall
// Every board of the shuttering has left its own face, a little lighter or darker than the next. The
// rows are as high as the surface's own (surface.js "shuttered"), so tone, grain and seam agree.
// Three lines of holes are left by the ties that held the two sides of the form together.
const ROW = 0.14
function longWall(b) {
  const random = seeded(73)
  const board = (from, to, row, ties) => {
    if (to - from < 0.05) return
    const part = { color: shade(PAINT.board, 0.9 + 0.17 * random()), is: "shuttered", size: 0.7, bump: 1.35, rough: 0.74 }
    const y = row * ROW
    if (!ties.length) return b.box(to - from, ROW, 0.045, { at: [(from + to) / 2, y, -0.0225], edge: 0, ...part })
    const round = (x) => Array.from({ length: 14 }, (_, side) => [x + 0.019 * Math.cos((side / 14) * Math.PI * 2), -(y + ROW / 2) + 0.019 * Math.sin((side / 14) * Math.PI * 2)])
    b.extrude([[from, -y - ROW], [to, -y - ROW], [to, -y], [from, -y]], 0.045, { at: [0, 0, -0.045], turn: [Math.PI / 2, 0, 0], holes: ties.map(round), ...part })
    for (const x of ties) b.box(0.046, 0.046, 0.004, { at: [x, y + ROW / 2 - 0.023, -0.034], edge: 0, color: "#232526", rough: 1 })
  }
  const hearth = [FIRE.x[0], FIRE.x[1], 3, 8]
  b.group({ at: [0, FLOOR, WALL.z] }, () => {
    for (const [from, to] of pairs(every(WALL.x[0], WALL.x[1], 2 * M))) {
      for (let row = -3; row < 22; row++) {
        // Out of doors it stops just under the roof, which passes over it.
        const a = row < 19 ? from + 0.004 : Math.max(from + 0.004, -13.3)
        const c = to - 0.004
        if (c <= a) continue
        const runs = row >= hearth[2] && row < hearth[3] && c > hearth[0] && a < hearth[1] ? [[a, Math.min(c, hearth[0])], [Math.max(a, hearth[1]), c]] : [[a, c]]
        for (const [start, end] of runs) {
          if (end - start < 0.05) continue
          const ties = [2, 8, 14].includes(row) ? [from + M / 2, from + 1.5 * M].filter((x) => x > start + 0.06 && x < end - 0.06) : []
          if (ties.length || end - start < 1.6 || random() < 0.45) board(start, end, row, ties)
          else {
            const joint = mix(start + 0.6, end - 0.6, random())
            board(start, joint - 0.0012, row, [])
            board(joint + 0.0012, end, row, [])
          }
        }
      }
    }
    // What stands behind the boards' faces, with the fireplace left out of it.
    const core = (x0, x1, y0, y1) => b.box(x1 - x0, y1 - y0, 0.34, { at: [(x0 + x1) / 2, y0, -0.21], ...concrete(PAINT.board) })
    core(WALL.x[0], -13.3, -0.42, 2.655)
    core(-13.3, FIRE.x[0], -0.42, 3.07)
    core(FIRE.x[1], WALL.x[1], -0.42, 3.07)
    core(FIRE.x[0], FIRE.x[1], -0.42, 0.42)
    core(FIRE.x[0], FIRE.x[1], 1.12, 3.07)
  })
}

// ---------------------------------------------------------------- the ground the house stands on
function terrace(b) {
  const random = seeded(97)
  const slab = (x0, x1, z0, z1) => b.box(x1 - x0 - 0.008, 0.042, z1 - z0 - 0.008, { at: [(x0 + x1) / 2, FLOOR - 0.042, (z0 + z1) / 2], edge: 0, ...concrete(shade(PAINT.paver, 0.94 + 0.12 * random())), rough: 0.6 })
  const deep = every(-7.2, 1.9, M)
  for (const [x0, x1] of [...pairs([...every(-13, -3.9, M), -2.78])]) {
    for (const [z0, z1] of pairs([-7.94, ...deep])) {
      if (x0 >= OPENING.x[0] - 0.01 && x1 <= OPENING.x[1] + 0.01 && z0 >= OPENING.z[0] - 0.01 && z1 <= OPENING.z[1] + 0.01) continue
      slab(x0, x1, z0, z1)
    }
  }
  for (const [x0, x1] of pairs([-2.78, ...every(-1.3, 9.1, M), 10.58])) for (const [z0, z1] of pairs([-1.84, -0.7, 0.6, 1.9])) slab(x0, x1, z0, z1)
  for (const [x0, x1] of pairs([10.58, 11.7, 13])) for (const [z0, z1] of pairs([-7.94, ...deep])) slab(x0, x1, z0, z1)
  // Its edge is cast thinner than it looks and stands clear of the water.
  const rim = { ...concrete(shade(PAINT.pale, 0.95)), edge: 0.008 }
  for (const [x0, x1] of pairs(every(-13, 13, 5.2))) b.box(x1 - x0 - 0.005, 0.16, 0.3, { at: [(x0 + x1) / 2, FLOOR - 0.205, 1.72], ...rim })
  for (const x of [-12.84, 12.84]) b.box(0.3, 0.16, 9.5, { at: [x, FLOOR - 0.205, -3.2], ...rim })
  b.box(25.4, 0.14, 9.4, { at: [0, FLOOR - 0.19, -3.2], color: PAINT.base, rough: 0.95 })
  b.box(22, 0.7, 7.4, { at: [0, -0.45, -4.5], color: "#1d2021", rough: 1 })

  // The channel along the glass that takes the rain, filled with dark pebbles.
  b.box(13.2, 0.02, 0.17, { at: [3.9, FLOOR - 0.035, -1.92], color: "#4c4f50", is: "gravel", size: 0.5 })
  b.box(0.17, 0.02, 6, { at: [-2.69, FLOOR - 0.035, -5], color: "#4c4f50", is: "gravel", size: 0.5 })
  b.box(0.17, 0.02, 6, { at: [10.49, FLOOR - 0.035, -5], color: "#4c4f50", is: "gravel", size: 0.5 })

  // The bed the birch stands in: a steel rim, moss and a few stones.
  const [ox0, ox1] = OPENING.x
  const [oz0, oz1] = OPENING.z
  for (const z of [oz0, oz1]) b.box(ox1 - ox0, 0.1, 0.012, { at: [(ox0 + ox1) / 2, FLOOR - 0.092, z], ...bronze })
  for (const x of [ox0, ox1]) b.box(0.012, 0.1, oz1 - oz0, { at: [x, FLOOR - 0.092, (oz0 + oz1) / 2], ...bronze })
  b.add(new THREE.PlaneGeometry(ox1 - ox0 - 0.02, oz1 - oz0 - 0.02, 22, 22).rotateX(-Math.PI / 2).translate(0, 0, 0), {
    at: [(ox0 + ox1) / 2, FLOOR - 0.045, (oz0 + oz1) / 2], is: "moss", size: 0.55, bump: 1.1,
    paint: (x, y, z) => ["#4a5528", "#66692f", "#3f4a24", "#5b5a2c"][Math.floor(2 + 1.9 * Math.sin(x * 3.1 + 2 * Math.sin(z * 2.3)) * Math.cos(z * 4.7 + x))],
  })

  // Within, long oak boards, oiled, at one level with the paving. They run along the wall.
  for (let row = 0; row < 26; row++) {
    const z = ROOM.z[0] + 0.012 + (row + 0.5) * 0.2299
    let from = ROOM.x[0] + 0.02
    let to = from + 0.9 + 2.1 * random()
    while (from < ROOM.x[1] - 0.02) {
      if (ROOM.x[1] - to < 0.8) to = ROOM.x[1] - 0.02
      b.box(to - from, 0.06, 0.2285, { at: [(from + to) / 2, FLOOR - 0.06, z], edge: 0, color: shade(PAINT.oak, 0.86 + 0.26 * random()), is: "wood", dark: 0.7, light: 1.14, grain: "x", rough: 0.36, bump: 0.4 })
      from = to
      to = from + 1.6 + 1.6 * random()
    }
  }
}

// ---------------------------------------------------------------- steel and glass
function frames(b) {
  // Columns in the shape of a cross, with a neck so that the roof is seen to rest on very little.
  const column = (x, z) => b.group({ at: [x, FLOOR, z] }, () => {
    const h = CEILING - FLOOR
    b.box(0.17, h - 0.05, 0.02, { edge: 0.003, ...steel })
    b.box(0.02, h - 0.05, 0.17, { edge: 0.003, ...steel })
    for (const turn of [0, 1, 2, 3]) b.box(0.034, h - 0.06, 0.034, { at: [Math.cos(turn * Math.PI / 2 + Math.PI / 4) * 0.026, 0, Math.sin(turn * Math.PI / 2 + Math.PI / 4) * 0.026], edge: 0.003, ...steel, color: "#9fa19e" })
    b.cylinder(0.03, 0.03, 0.06, { at: [0, h - 0.06, 0], color: PAINT.black, metal: 0.6, rough: 0.5 })
    b.box(0.24, 0.006, 0.24, { at: [0, -0.001, 0], edge: 0.002, ...steel, color: "#8b8d8b" })
  })
  for (const x of COLUMNS) column(x, 0.6)
  for (const x of [-10.4, -5.2]) column(x, -10.9)

  const h = CEILING - FLOOR
  const [x0, x1] = ROOM.x
  const [z0, z1] = ROOM.z
  // A post, and the beads either side of it that hold the glass.
  const post = (x, z, along) => {
    b.box(along ? 0.05 : 0.13, h, along ? 0.13 : 0.05, { at: [x, FLOOR, z], edge: 0.004, ...bronze })
    b.box(along ? 0.086 : 0.05, h - 0.12, along ? 0.05 : 0.086, { at: [x, FLOOR + 0.05, z], edge: 0.003, ...bronze })
  }
  const track = (from, to, at, along) => {
    const long = to - from
    const middle = (from + to) / 2
    for (const [y, high, deep] of [[FLOOR - 0.004, 0.05, 0.13], [CEILING - 0.075, 0.075, 0.13]]) b.box(along ? long : deep, high, along ? deep : long, { at: along ? [middle, y, at] : [at, y, middle], edge: 0.004, ...bronze })
  }
  track(x0 - 0.025, x1 + 0.025, z1, true)
  track(z0, z1, x1, false)
  track(z0, z1, x0, false)
  for (const x of every(x0, x1, 2 * M)) post(x, z1, true)
  for (const z of [-4.15, -6.3]) post(x0, z, false)
  for (const z of [-4.6, -7.2]) post(x1, z, false)
}

// The panes, as a skin that only gives back light: what is behind them is seen as it is.
export function panes(b) {
  const h = CEILING - FLOOR - 0.1
  const pane = (x, z, wide, along) => b.box(along ? wide : 0.012, h, along ? 0.012 : wide, { at: [x, FLOOR + 0.04, z], color: PAINT.glass, metal: 1, rough: 0.05 })
  for (const [from, to] of pairs(every(0, ROOM.x[1], 2 * M))) pane((from + to) / 2, ROOM.z[1], to - from - 0.06, true)
  for (const [from, to] of pairs([-6.3, -4.15, -2])) pane(ROOM.x[0], (from + to) / 2, to - from - 0.06, false)
  for (const [from, to] of pairs([-7.96, -7.2, -4.6, -2])) pane(ROOM.x[1], (from + to) / 2, to - from - 0.06, false)
}

const LEAF = CEILING - FLOOR - 0.13
export function leafFrame(b, wide) {
  for (const x of [-wide / 2 + 0.03, wide / 2 - 0.03]) b.box(0.06, LEAF, 0.05, { at: [x, 0, 0], edge: 0.004, ...bronze })
  for (const y of [0, LEAF - 0.07]) b.box(wide - 0.12, 0.07, 0.05, { at: [0, y, 0], edge: 0.004, ...bronze })
  // A long upright handle, worn bright.
  const grip = -wide / 2 + 0.03
  b.tube([[grip, 0.72, 0.055], [grip, 1.42, 0.055]], 0.011, { caps: true, color: PAINT.brass, is: "brushed", metal: 1, rough: 0.3 })
  for (const y of [0.76, 1.38]) b.cylinder(0.006, 0.006, 0.05, { at: [grip, y, 0.01], turn: [Math.PI / 2, 0, 0], color: PAINT.brass, metal: 1, rough: 0.3 })
}
export const leafPane = (b, wide) => b.box(wide - 0.12, LEAF - 0.14, 0.012, { at: [0, 0.07, 0], color: PAINT.glass, metal: 1, rough: 0.05 })

// ---------------------------------------------------------------- walnut
const BOOKS = ["#2f4a5e", "#7d8a86", "#b8892b", "#d8d2c0", "#46543a", "#8c4a2a", "#1f2a33", "#a9b2ae", "#c9b98f", "#5e6f58", "#e6e1d2", "#33505a"]
function shelves(b) {
  const random = seeded(131)
  // The block that holds the kitchen and the bath stands clear of the ceiling. The side toward the
  // fire is a bookcase.
  const [x0, x1] = [6.5, 9.1]
  const [z0, z1] = [-7.95, -4.6]
  const high = 2.36
  b.group({ at: [0, FLOOR, 0] }, () => {
    const niche = { x: [x0 + 0.65, x0 + 1.95], y: [1.0, 1.42] }
    b.box(x1 - x0 - 0.36, high - 0.04, z1 - z0 - 0.32, { at: [(x0 + 0.36 + x1) / 2, 0.02, (z0 + z1 - 0.3) / 2], ...walnut(PAINT.walnutDark) })
    for (const [a, c, low, top] of [[x0 + 0.36, niche.x[0], 0.02, high - 0.02], [niche.x[1], x1, 0.02, high - 0.02], [niche.x[0], niche.x[1], 0.02, niche.y[0]], [niche.x[0], niche.x[1], niche.y[1], high - 0.02]]) b.box(c - a, top - low, 0.31, { at: [(a + c) / 2, low, z1 - 0.165], ...walnut(PAINT.walnutDark), grain: "x" })
    b.box(1.29, 0.012, 0.02, { at: [(niche.x[0] + niche.x[1]) / 2, niche.y[1] - 0.016, z1 - 0.03], edge: 0, color: PAINT.lamp, glow: 5 })
    const pot = (x, color, size, profile) => b.lathe(profile.map(([r, y]) => [Math.max(0.0001, r * size), y * size]), { at: [x, niche.y[0], z1 - 0.15], sides: 40, color, is: "clay", rough: 0.45 })
    pot(x0 + 0.95, "#e2ddcf", 1, [[0, 0], [0.05, 0], [0.09, 0.05], [0.096, 0.11], [0.06, 0.18], [0.026, 0.21], [0.03, 0.27], [0.022, 0.27], [0.018, 0.21], [0, 0.2]])
    pot(x0 + 1.24, "#36586b", 1, [[0, 0], [0.045, 0], [0.052, 0.008], [0.115, 0.075], [0.13, 0.12], [0.122, 0.122], [0.105, 0.08], [0.045, 0.018], [0, 0.016]])
    pot(x0 + 1.62, "#b8892b", 0.9, [[0, 0], [0.07, 0], [0.085, 0.02], [0.085, 0.2], [0.07, 0.235], [0.05, 0.24], [0.05, 0.255], [0.042, 0.255], [0.042, 0.23], [0, 0.22]])
    b.box(x1 - x0 - 0.06, 0.05, z1 - z0 - 0.06, { at: [(x0 + x1) / 2, 0, (z0 + z1) / 2], color: PAINT.black, rough: 0.8 })
    // Veneered leaves, matched, with a shadow between them.
    for (const [leaf, [from, to]] of pairs(every(x0, x1, 0.65)).entries()) {
      const part = { edge: 0.0015, ...walnut(shade(PAINT.walnut, 0.9 + 0.2 * random())), grain: "y" }
      for (const [low, top] of leaf % 3 ? [[0.05, niche.y[0]], [niche.y[1], high - 0.01]] : [[0.05, high - 0.01]]) b.box(to - from - 0.007, top - low, 0.022, { at: [(from + to) / 2, low, z1], ...part })
    }
    for (const [from, to] of pairs([z0, -7.12, -6.28, -5.44, z1])) b.box(0.022, high - 0.06, to - from - 0.005, { at: [x1, 0.05, (from + to) / 2], edge: 0.0015, ...walnut(shade(PAINT.walnut, 0.94 + 0.14 * random())), grain: "y" })
    // The case itself.
    const uprights = [z0 + 0.016, -7.12, -6.28, -5.44, z1 - 0.012]
    const levels = [0.06, 0.52, 0.94, 1.36, 1.78, high - 0.03]
    for (const z of uprights) b.box(0.36, high - 0.03, 0.03, { at: [x0 + 0.18, 0.02, z], edge: 0.002, ...walnut(), grain: "y" })
    for (const y of levels) b.box(0.35, 0.028, z1 - z0 - 0.02, { at: [x0 + 0.182, y, (z0 + z1) / 2], edge: 0.002, ...walnut(shade(PAINT.walnut, 1.04)), grain: "z" })
    for (const [from, to] of pairs(uprights)) for (const [y, next] of pairs(levels)) {
      const room = next - y - 0.028
      const kind = random()
      const put = (z, wide, tall, deep, lean = 0) => b.box(deep, tall, wide - 0.0015, { at: [x0 + 0.05 + deep / 2 + 0.02 * random(), y + 0.028, z + wide / 2], turn: [lean, 0, 0], color: shade(BOOKS[Math.floor(random() * BOOKS.length)], 0.85 + 0.3 * random()), edge: 0.0022, is: random() < 0.6 ? "linen" : "card", rough: 0.8 })
      let z = from + 0.03
      const stop = kind < 0.62 ? to - 0.04 : mix(from, to, 0.35 + 0.3 * random())
      while (z < stop - 0.05) {
        const wide = 0.016 + 0.03 * random() ** 1.6
        put(z, wide, Math.min(room - 0.025, 0.2 + 0.13 * random()), 0.15 + 0.08 * random())
        z += wide + 0.001
      }
      if (kind < 0.62) continue
      // And here and there a bowl, a stone, or a few laid flat.
      const middle = (z + to) / 2 + 0.02
      if (kind < 0.76) for (let book = 0; book < 3; book++) b.box(0.2 - book * 0.012, 0.03, 0.27 - book * 0.02, { at: [x0 + 0.17, y + 0.028 + book * 0.0305, middle], turn: 0.08 * (random() - 0.5), color: BOOKS[Math.floor(random() * BOOKS.length)], edge: 0.002, is: "linen", rough: 0.8 })
      else if (kind < 0.88) b.lathe([[0.0001, 0], [0.05, 0], [0.058, 0.008], [0.1, 0.07], [0.115, 0.11], [0.108, 0.112], [0.092, 0.072], [0.05, 0.016], [0.0001, 0.014]], { at: [x0 + 0.17, y + 0.028, middle], sides: 32, color: ["#e4dfd1", "#3b5a63", "#8e9a8a"][Math.floor(random() * 3)], is: "clay", rough: 0.5 })
      else b.lathe([[0.0001, 0], [0.045, 0], [0.075, 0.05], [0.08, 0.11], [0.05, 0.17], [0.022, 0.2], [0.024, 0.25], [0.018, 0.25], [0.016, 0.2], [0.0001, 0.19]], { at: [x0 + 0.17, y + 0.028, middle], sides: 32, color: ["#c9c4b4", "#2f4a5e", "#b8892b"][Math.floor(random() * 3)], is: "clay", rough: 0.42 })
    }
    // A line of light along the top, thrown up on the ceiling.
    b.box(x1 - x0 - 0.5, 0.015, z1 - z0 - 0.5, { at: [(x0 + x1) / 2, high - 0.02, (z0 + z1) / 2], color: PAINT.lamp, glow: 2.6 })
  })
  // The closed rooms behind the wall: dark boards, upright.
  for (let board = 0; board < 118; board++) b.box(0.128, CEILING - 0.06, 0.03, { at: [-4.86 + board * 0.132, 0.08, -11.2 + 0.006 * (board % 2)], ...walnut(shade(PAINT.walnutDark, 0.8 + 0.3 * random())), grain: "y", edge: 0.003 })
  for (const x of [-4.92, 10.72]) for (let board = 0; board < 21; board++) b.box(0.03, CEILING - 0.06, 0.128, { at: [x, 0.08, -11.14 + board * 0.132], ...walnut(shade(PAINT.walnutDark, 0.8 + 0.3 * random())), grain: "y", edge: 0.003 })
  b.box(15.5, CEILING - 0.1, 2.4, { at: [2.9, 0.06, -9.95], color: "#1c1a18", rough: 1 })
}

// ---------------------------------------------------------------- what is lived with
function furniture(b) {
  const random = seeded(173)
  const y = FLOOR
  // The hearth: a steel box let into the wall, and a long stone shelf before it with logs beneath.
  const [fx0, fx1] = FIRE.x
  const [fy0, fy1] = FIRE.y
  const iron = { color: "#1a1a1b", rough: 0.6, metal: 0.4 }
  for (const at of [fy0 - 0.008, fy1 - 0.004]) b.box(fx1 - fx0 + 0.024, 0.012, 0.56, { at: [(fx0 + fx1) / 2, at, -8.24], ...iron })
  for (const x of [fx0 - 0.002, fx1 + 0.002]) b.box(0.012, fy1 - fy0, 0.56, { at: [x, fy0, -8.24], ...iron })
  b.box(fx1 - fx0, fy1 - fy0, 0.012, { at: [(fx0 + fx1) / 2, fy0, -8.5], ...iron })
  b.box(5.2, 0.11, 0.52, { at: [3.9, y + 0.3, -7.75], edge: 0.008, ...concrete(shade(PAINT.pale, 0.98)) })
  const bark = ["#d8d3c6", "#c5bfb0", "#8a7a66"]
  // Six logs laid along it, crossed a little, each centred on its own middle.
  for (const [x, z, lift, turn] of [[-0.12, 0.07, 0, 0.08], [0.14, -0.05, 0, -0.1], [0.02, -0.16, 0, 0.03], [-0.06, 0.0, 0.078, 0.3], [0.1, -0.08, 0.082, -0.26], [0.02, -0.03, 0.16, 0.12]]) {
    b.group({ at: [2.925 + x, fy0 + 0.05 + lift, -8.24 + z], turn }, () => b.cylinder(0.041, 0.046, 0.62, { at: [0.31, 0, 0], turn: [0, 0, Math.PI / 2], sides: 12, color: "#241b16", is: "bark", size: 0.3 }))
  }
  for (let ember = 0; ember < 30; ember++) b.ball(0.016 + 0.018 * random(), { at: [2.925 + (random() - 0.5) * 0.78, fy0 + 0.012 + 0.05 * random(), -8.27 + (random() - 0.5) * 0.24], detail: 0, color: ember % 3 ? "#ff8f2e" : "#ffc45e", glow: 3 })
  for (let log = 0; log < 44; log++) {
    const row = Math.floor(log / 11)
    const size = 0.034 + 0.009 * random()
    b.group({ at: [4.98 + (log % 11) * 0.092 + (row % 2) * 0.045, y + 0.042 + row * 0.077, -7.78 + 0.03 * random()], turn: [Math.PI / 2, random() * 3, 0] }, () => {
      b.cylinder(size, size, 0.34, { at: [0, -0.17, 0], sides: 10, color: bark[log % 3], is: "bark", size: 0.25, bump: 0.6 })
      b.cylinder(size * 0.86, size * 0.86, 0.004, { at: [0, 0.169, 0], sides: 10, color: "#c79f6a", is: "wood" })
    })
  }

  // The rug: wool, deep blue, with a gold line near either end.
  b.box(5, 0.012, 2.6, { at: [2.1, y - 0.001, -5.85], edge: 0.004, color: PAINT.blue, is: "carpet", size: 0.7 })
  for (const x of [-0.15, -0.08, 4.28, 4.35]) b.box(0.022, 0.0135, 2.6, { at: [x, y - 0.001, -5.85], edge: 0.003, color: x === -0.15 || x === 4.35 ? "#c79b46" : "#d8d2c0", is: "carpet", size: 0.7 })
  for (const x of [-0.4, 4.6]) b.box(0.07, 0.004, 2.58, { at: [x + Math.sign(x - 2.1) * 0.034, y, -5.85], edge: 0, color: "#a39d8b", rough: 0.95 })
  for (const x of [-0.4, 4.6]) for (let knot = 0; knot < 65; knot++) b.box(0.075, 0.006, 0.012, { at: [x + Math.sign(x - 2.1) * 0.037, y, -7.13 + knot * 0.04], turn: (random() - 0.5) * 0.5, color: "#cfc8b4", rough: 0.95 })

  // A daybed: a walnut frame on steel legs, and pads of green leather, tufted.
  b.group({ at: [2.75, y, -4.95] }, () => {
    for (const z of [-0.42, 0.42]) b.box(2.04, 0.065, 0.04, { at: [0, 0.26, z], edge: 0.004, ...walnut() })
    for (const x of [-1.0, 1.0]) b.box(0.04, 0.065, 0.8, { at: [x, 0.26, 0], edge: 0.004, ...walnut(), grain: "z" })
    for (const x of [-0.86, 0.86]) for (const z of [-0.36, 0.36]) b.cylinder(0.014, 0.014, 0.27, { at: [x, 0, z], ...steel })
    b.box(1.98, 0.05, 0.84, { at: [0, 0.31, 0], color: "#26301f", rough: 0.8 })
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) b.cushion(0.252, 0.13, 0.288, { at: [-0.875 + i * 0.25, 0.335, -0.284 + j * 0.284], puff: 0.24, sides: 14, color: shade(PAINT.leather, 0.94 + 0.12 * random()), is: "leather", rough: 0.42 })
    b.tube([[0.8, 0.555, -0.4], [0.8, 0.555, 0.4]], (u) => 0.1 * Math.min(1, 6 * Math.min(u, 1 - u) + 0.55) ** 0.5, { caps: true, sides: 18, steps: 14, color: PAINT.leather, is: "leather", rough: 0.42 })
    // A folded blanket over its foot.
    b.skin([[-0.46, 0.2], [-0.455, 0.4], [-0.44, 0.478], [-0.2, 0.486], [0.2, 0.486], [0.44, 0.478], [0.455, 0.4], [0.46, 0.24]].map(([z, up]) => [-0.86, -0.7, -0.52].map((x) => [x + 0.006 * Math.sin(z * 14), up, z])), { thick: 0.014, fine: 3, flip: true, color: PAINT.ochre, is: "twill", with: "#d9c07a", size: 1.6 })
  })

  // A chair is made once and set down in all its places: its curves take a while to work out.
  const setDown = (places, make) => {
    const one = createBuilder()
    make(one)
    const chair = one.geometry()
    for (const [at, turn] of places) b.keep(chair.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(...at)))
  }

  // Two chairs by the fire, in ochre wool on walnut frames.
  setDown([[[4.95, y, -6.55], -1.25], [[4.95, y, -5.35], -1.75]], (b) => {
    for (const side of [-1, 1]) {
      b.tube([[side * 0.33, 0, 0.32], [side * 0.33, 0.5, 0.3]], 0.017, { caps: true, sides: 10, ...walnut() })
      b.tube([[side * 0.33, 0, -0.34], [side * 0.33, 0.36, -0.3], [side * 0.33, 0.52, -0.34]], 0.017, { caps: true, sides: 10, ...walnut() })
      b.skin([[-0.36, 0.52], [-0.1, 0.515], [0.16, 0.51], [0.36, 0.5]].map(([z, up]) => [[-0.032, 0], [0, 0.009], [0.032, 0]].map(([x, lift]) => [side * 0.335 + x, up + lift, z])), { thick: 0.02, fine: 3, flip: true, ...walnut(PAINT.walnutPale) })
      b.tube([[side * 0.33, 0.24, 0.31], [side * 0.33, 0.2, -0.32]], 0.013, { caps: true, sides: 8, ...walnut() })
    }
    for (const z of [0.29, -0.29]) b.tube([[-0.33, 0.22, z], [0.33, 0.22, z]], 0.013, { caps: true, sides: 8, ...walnut() })
    b.cushion(0.62, 0.17, 0.64, { at: [0, 0.23, 0.02], turn: [-0.09, 0, 0], puff: 0.26, sides: 22, color: PAINT.ochre, is: "twill", with: "#8f6618", size: 1.3 })
    b.cushion(0.6, 0.56, 0.17, { at: [0, 0.35, -0.24], turn: [-0.26, 0, 0], puff: 0.28, sides: 22, color: shade(PAINT.ochre, 1.05), is: "twill", with: "#8f6618", size: 1.3 })
  })

  // A low round table: a stone top on three legs, a bowl, two books.
  b.group({ at: [2.35, y + 0.011, -6.35] }, () => {
    b.round(0.44, 0.026, { at: [0, 0.31, 0], edge: 0.006, sides: 56, color: "#4b5254", is: "marble", with: "#cfd4d0", rough: 0.16 })
    for (const turn of [0.3, 2.4, 4.5]) b.tube([[Math.cos(turn) * 0.3, 0, Math.sin(turn) * 0.3], [Math.cos(turn) * 0.2, 0.31, Math.sin(turn) * 0.2]], 0.012, { sides: 8, ...bronze })
    b.lathe([[0.0001, 0], [0.05, 0], [0.056, 0.01], [0.13, 0.062], [0.155, 0.09], [0.149, 0.092], [0.12, 0.066], [0.05, 0.02], [0.0001, 0.018]], { at: [0.14, 0.336, -0.1], sides: 40, color: "#e2ddcf", is: "clay", rough: 0.4 })
    for (const [book, colour] of ["#2f4a5e", "#d8d2c0"].entries()) b.box(0.24, 0.024, 0.17, { at: [-0.15, 0.336 + book * 0.0245, 0.08], turn: 0.4 + book * 0.22, color: colour, edge: 0.002, is: "linen" })
  })

  // The long table, by the glass: walnut on two steel frames.
  b.group({ at: [2.6, y, -3.2] }, () => {
    b.box(3.6, 0.034, 0.94, { at: [0, 0.706, 0], edge: 0.005, ...walnut(PAINT.walnutPale) })
    b.box(3.3, 0.03, 0.64, { at: [0, 0.676, 0], ...walnut(PAINT.walnutDark) })
    for (const x of [-1.36, 1.36]) {
      for (const z of [-0.36, 0.36]) b.box(0.055, 0.676, 0.018, { at: [x, 0, z], edge: 0.003, ...bronze })
      for (const up of [0, 0.66]) b.box(0.055, 0.016, 0.74, { at: [x, up, 0], edge: 0.003, ...bronze })
    }
    // On it, the house itself, in card; a roll of drawings, a cup of pencils, a bowl.
    b.group({ at: [-1.05, 0.741, 0.02], turn: 0.1 }, () => {
      const card = { color: "#eeece4", is: "card", rough: 0.9, edge: 0.0008 }
      b.box(0.62, 0.012, 0.44, { ...card, color: "#d9d6cb" })
      b.box(0.44, 0.006, 0.16, { at: [0.03, 0.014, -0.05], ...card })
      b.box(0.46, 0.006, 0.235, { at: [0.03, 0.065, -0.07], ...card })
      b.box(0.47, 0.05, 0.007, { at: [-0.05, 0.014, -0.135], ...card })
      b.box(0.045, 0.043, 0.056, { at: [0.16, 0.02, -0.105], ...walnut() })
      for (const x of [-0.14, -0.05, 0.03, 0.12, 0.2]) b.cylinder(0.0012, 0.0012, 0.046, { at: [x, 0.019, 0.02], sides: 5, color: "#888", metal: 1 })
      b.box(0.56, 0.002, 0.16, { at: [0, 0.0125, 0.13], color: "#4c6a75", rough: 0.12 })
      for (let tree = 0; tree < 13; tree++) {
        const [x, z] = [-0.28 + 0.56 * random(), tree % 3 ? -0.205 + 0.03 * random() : 0.02 + 0.03 * random()]
        if (tree % 3 === 0 && x > -0.22) continue
        b.cylinder(0.0008, 0.0008, 0.07, { at: [x, 0.012, z], sides: 4, color: "#6b5a48" })
        b.ball(0.017 + 0.009 * random(), { at: [x, 0.085 + 0.02 * random(), z], detail: 1, color: "#d7b24a", is: "moss", size: 0.3 })
      }
    })
    for (const [x, z, turn, r] of [[0.15, -0.2, 0.2, 0.019], [0.2, -0.14, 0.28, 0.016]]) b.cylinder(r, r, 0.72, { at: [x, 0.74 + r, z], turn: [0, turn, Math.PI / 2], sides: 16, color: "#e9e6db", is: "paper" })
    b.lathe([[0.0001, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.09], [0.032, 0.09], [0.032, 0.01], [0.0001, 0.01]], { at: [-0.45, 0.74, -0.26], sides: 24, color: "#2f4a5e", is: "clay", rough: 0.4 })
    for (let pencil = 0; pencil < 6; pencil++) b.cylinder(0.0036, 0.0036, 0.16, { at: [-0.45 + 0.012 * Math.cos(pencil), 0.75, -0.26 + 0.012 * Math.sin(pencil)], turn: [0.16 * Math.sin(pencil), 0, -0.16 * Math.cos(pencil)], sides: 6, color: ["#b8892b", "#1f2a33", "#8c4a2a"][pencil % 3], rough: 0.5 })
    b.lathe([[0.0001, 0], [0.07, 0], [0.078, 0.01], [0.17, 0.052], [0.21, 0.085], [0.203, 0.088], [0.16, 0.058], [0.07, 0.02], [0.0001, 0.018]], { at: [1.12, 0.74, 0.06], sides: 44, color: PAINT.walnutPale, is: "wood", rough: 0.4 })
    for (const [x, z, r] of [[1.08, 0.02, 0.042], [1.17, 0.04, 0.045], [1.12, 0.12, 0.041]]) b.ball(r, { at: [x, 0.8, z], detail: 3, color: "#a9b23a", rough: 0.4 })
  })
  const seats = [[1.6, 0.06], [2.62, -0.05], [3.62, 0.09]].flatMap(([x, turn]) => [[[x, y, -3.88], turn], [[x + 0.05, y, -2.55], Math.PI + turn * 1.4]])
  setDown(seats, (b) => {
    const wood = walnut(PAINT.walnutDark)
    for (const side of [-1, 1]) {
      b.tube([[side * 0.215, 0, 0.21], [side * 0.2, 0.44, 0.19]], (u) => mix(0.011, 0.016, u), { caps: true, sides: 8, steps: 4, ...wood })
      b.tube([[side * 0.2, 0, -0.25], [side * 0.2, 0.43, -0.2], [side * 0.205, 0.78, -0.27]], (u) => 0.0155 - 0.005 * Math.abs(u - 0.5) * 2, { caps: true, sides: 8, steps: 9, ...wood })
      b.tube([[side * 0.2, 0.41, 0.19], [side * 0.2, 0.4, -0.2]], 0.011, { sides: 8, steps: 3, ...wood })
    }
    for (const z of [0.19, -0.2]) b.tube([[-0.2, 0.415, z], [0.2, 0.415, z]], 0.011, { sides: 8, steps: 3, ...wood })
    b.cushion(0.43, 0.03, 0.41, { at: [0, 0.415, -0.005], puff: 0.12, sides: 16, color: PAINT.cord, is: "linen", size: 3 })
    b.skin([0.655, 0.715, 0.775].map((up, row) => [-0.225, -0.12, 0, 0.12, 0.225].map((x) => [x, up, -0.245 - 0.012 * row - 0.055 * (1 - (x / 0.225) ** 2)])), { thick: 0.013, fine: 3, ...walnut(PAINT.walnutPale) })
  })

  // Over the table a lantern of paper on thin ribs.
  b.group({ at: LANTERN }, () => {
    const ribs = 19
    const profile = Array.from({ length: ribs * 4 + 1 }, (_, step) => {
      const u = step / (ribs * 4)
      const a = Math.PI * (0.035 + 0.93 * u)
      return [0.52 * Math.sin(a) ** 0.92 * (1 - 0.012 * Math.sin(u * ribs * Math.PI) ** 2), 0.23 - 0.23 * Math.cos(a)]
    })
    b.lathe(profile, { sides: 44, color: "#f3ecd0", glow: 1.1, rough: 0.9, through: 0.7 })
    for (let rib = 1; rib < ribs; rib++) {
      const [r, y] = profile[rib * 4]
      b.add(new THREE.TorusGeometry(r + 0.0004, 0.0016, 4, 44).rotateX(Math.PI / 2).translate(0, y, 0), { color: "#d3c997", glow: 0.7, rough: 0.8 })
    }
    b.cylinder(0.0028, 0.0028, CEILING - LANTERN[1] - 0.44, { at: [0, 0.45, 0], sides: 6, color: PAINT.black })
    b.cylinder(0.045, 0.045, 0.02, { at: [0, CEILING - LANTERN[1] - 0.02, 0], sides: 20, color: PAINT.black, rough: 0.5 })
  })
  // A reading lamp by the daybed.
  b.group({ at: [4.05, y, -4.72] }, () => {
    b.round(0.13, 0.014, { edge: 0.004, ...bronze })
    b.cylinder(0.007, 0.007, 1.32, { at: [0, 0.01, 0], sides: 10, ...bronze })
    b.lathe([[0.012, 0.2], [0.05, 0.19], [0.13, 0.12], [0.165, 0.02], [0.16, 0.018], [0.124, 0.112], [0.046, 0.18], [0.01, 0.19]], { at: [0, 1.28, 0], sides: 36, color: PAINT.brass, is: "brushed", metal: 1, rough: 0.34 })
    b.ball(0.055, { at: [0, 1.36, 0], detail: 3, color: "#ffe6b8", glow: 4 })
  })
  // Linen curtains, drawn back into the corner.
  const curtain = (from, to) => {
    const steps = 90
    const line = Array.from({ length: steps + 1 }, (_, step) => {
      const u = step / steps
      const wave = 0.055 * Math.sin(u * Math.PI * 2 * 9.5 + 0.6 * Math.sin(u * 17)) * (0.8 + 0.2 * Math.sin(u * 31))
      const dir = [to[0] - from[0], to[1] - from[1]]
      const long = Math.hypot(...dir)
      return [from[0] + dir[0] * u - (dir[1] / long) * wave, from[1] + dir[1] * u + (dir[0] / long) * wave]
    })
    b.skin([[y + 0.012, 1.12], [y + 0.9, 1], [y + 1.9, 0.94], [CEILING - 0.03, 0.86]].map(([up, spread]) => line.map(([x, z], step) => {
      const u = step / steps
      const [mx, mz] = [mix(from[0], to[0], u), mix(from[1], to[1], u)]
      return [mx + (x - mx) * spread, up, mz + (z - mz) * spread]
    })), { fine: [2, 1], thick: 0.004, color: PAINT.linen, is: "linen", size: 2, through: 0.55 })
  }
  curtain([10.2, -2.2], [10.2, -3.5])
  curtain([10.05, -2.22], [8.95, -2.22])
  // A fig in a clay pot stands past the bookcase.
  b.lathe([[0.0001, 0], [0.17, 0], [0.19, 0.01], [0.24, 0.36], [0.245, 0.4], [0.225, 0.4], [0.215, 0.36], [0.0001, 0.35]], { at: [9.75, y, -6.9], sides: 40, color: "#8f9690", is: "clay", rough: 0.75 })
}

// ---------------------------------------------------------------- the pool
function pool(b) {
  const random = seeded(211)
  const [x0, x1] = POOL.x
  const z1 = POOL.z[1]
  const stone = () => ({ ...concrete(shade(PAINT.coping, 0.9 + 0.2 * random())), rough: 0.62, edge: 0.006 })
  for (const [from, to] of pairs(every(x0 - 0.4, x1 + 0.4, 37.2 / 28))) b.box(to - from - 0.008, 0.16, 0.42, { at: [(from + to) / 2, -0.055, z1 + 0.19], ...stone() })
  for (const x of [x0 - 0.19, x1 + 0.19]) for (const [from, to] of pairs(every(-0.6, 25.98, 26.58 / 20))) b.box(0.42, 0.16, to - from - 0.008, { at: [x, -0.055, (from + to) / 2], ...stone() })
  for (const side of [-1, 1]) b.box(5.6, 0.16, 0.42, { at: [side * 15.6, -0.055, -0.62], ...stone() })
  const wet = { color: "#2f3838", is: "concrete", rough: 0.7 }
  for (const x of [x0 - 0.02, x1 + 0.02]) b.box(0.1, 0.95, 26.6, { at: [x, -1, 12.7], ...wet })
  b.box(36.6, 0.95, 0.1, { at: [0, -1, z1 + 0.02], ...wet })

  // Slabs across the water, each on a foot that is not seen, and a few low lamps beside them.
  for (let step = 0; step < STEPS.count; step++) {
    const z = STEPS.from - step * STEPS.pace
    b.box(1.34, 0.14, 1.22, { at: [STEPS.x, 0.055, z], edge: 0.009, ...concrete(shade(PAINT.pale, 0.92 + 0.12 * random())) })
    b.box(0.6, 0.95, 0.6, { at: [STEPS.x, -0.9, z], color: "#23292a", rough: 1 })
  }
  for (const { at } of STEP_LAMPS) b.group({ at: [at[0], 0, at[2]] }, () => {
    b.box(0.06, 1.24, 0.06, { at: [0, -0.9, 0], edge: 0.004, ...bronze })
    b.box(0.016, 0.034, 0.05, { at: [0.038, 0.296, 0], edge: 0, color: "#ffdca0", glow: 8 })
    b.box(0.12, 0.01, 0.075, { at: [0.03, 0.334, 0], edge: 0.003, ...bronze })
  })
}
// They stand on the garden side of the slabs, one to every third, and light across them.
export const STEP_LAMPS = [1, 4, 7, 10, 13].map((step) => ({ at: [STEPS.x - 0.86, 0.31, STEPS.from - (step + 0.5) * STEPS.pace] }))

export function buildHouse(b) {
  roof(b)
  longWall(b)
  terrace(b)
  frames(b)
  shelves(b)
  furniture(b)
  pool(b)
}
