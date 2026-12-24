// The iron and the glass of the palm house. One curve says how it stands: from the brick plinth a rib
// sweeps in to the head of a column, a gallery runs round there, and above its windows a second rib
// carries on to the crown. Everything is made once, in the plane of a rib (x outward from the middle
// of the house, y up), and set down down both sides of the nave and round the apse at its far end.
//
// The nave runs along z from FROM to END; the apse is half a turn about [0, END], where the pond is.
import * as THREE from "three"
import { createBuilder } from "./build.js"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u

export const BAY = 2.9
export const BAYS = 8
export const FROM = 6.2
export const END = FROM - BAY * BAYS
export const TURNS = 10 // bays round the apse
export const WALL = 9.2
export const COLUMN = 4.7
export const WALK = 3.72 // the gallery's inner edge
export const GALLERY = 5.2
const [PLINTH, SILL, HEAD, CROWN, RIDGE] = [0.95, 6.1, 7.5, 12.3, 0.62]

// The two curves, as [distance from the middle, height] at each share of the way up.
const sweep = (from, to, most) => (u) => [mix(to[0], from[0], (Math.cos(u * most) - Math.cos(most)) / (1 - Math.cos(most))), mix(from[1], to[1], Math.sin(u * most) / Math.sin(most))]
export const lower = sweep([WALL, PLINTH], [COLUMN, SILL], 1.24)
export const upper = sweep([COLUMN, HEAD], [RIDGE, CROWN], 1.36)
// Straight up between them: the gallery's windows.
const windows = (u) => [COLUMN, mix(SILL, HEAD, u)]

// Where each rib stands: { at, turn }, its x pointing outward.
const nave = (z) => [{ at: [0, 0, z], turn: 0 }, { at: [0, 0, z], turn: Math.PI }]
export const RIBS = [...Array.from({ length: BAYS }, (_, bay) => nave(FROM - bay * BAY)).flat(), ...Array.from({ length: TURNS + 1 }, (_, turn) => ({ at: [0, 0, END], turn: (turn / TURNS) * Math.PI }))]
export const COLUMNS = [...RIBS.slice(0, BAYS * 2), ...RIBS.slice(BAYS * 2).filter((_, index) => index % 2 === 0)]
// And where each bay is, from its middle.
export const NAVE = Array.from({ length: BAYS }, (_, bay) => nave(FROM - (bay + 0.5) * BAY)).flat()
export const APSE = Array.from({ length: TURNS }, (_, turn) => ({ at: [0, 0, END], turn: ((turn + 0.5) / TURNS) * Math.PI }))
// From a spot's own measure to the world's.
export const placed = ({ at, turn }, [x, y, z]) => [at[0] + x * Math.cos(turn) + z * Math.sin(turn), at[1] + y, at[2] - x * Math.sin(turn) + z * Math.cos(turn)]

export const IRON = { color: "#e8eae8", is: "painted", rough: 0.42, bump: 0.6 }

// A flat bar bent along a curve: `wide` across it, from `near` to `far` in from the glass.
function bar(b, curve, { wide, near, far, steps = 14, from = 0, to = 1, place = (p) => p, ...look }) {
  const rows = Array.from({ length: steps + 1 }, (_, step) => {
    const u = mix(from, to, step / steps)
    const [a, c] = [curve(Math.max(0, u - 0.01)), curve(Math.min(1, u + 0.01))]
    const long = Math.hypot(c[0] - a[0], c[1] - a[1])
    const inward = [-(c[1] - a[1]) / long, (c[0] - a[0]) / long]
    const [r, y] = curve(u)
    return [[near, -1], [near, 1], [far, 1], [far, -1]].map(([deep, side]) => place([r + inward[0] * deep, y + inward[1] * deep, (side * wide) / 2]))
  })
  b.skin(rows, { closed: true, fine: 1, flat: true, ...IRON, ...look })
}

// A main rib: a deep web with a flange along its inner edge, from the plinth to the crown.
export function rib() {
  const b = createBuilder()
  for (const [curve, steps] of [[lower, 18], [upper, 18], [windows, 1]]) {
    bar(b, curve, { wide: 0.03, near: -0.05, far: 0.17, steps })
    bar(b, curve, { wide: 0.1, near: 0.17, far: 0.196, steps })
  }
  // Its iron shoe on the plinth.
  b.box(0.3, 0.34, 0.17, { at: [WALL - 0.07, PLINTH, 0], ...IRON, edge: 0.02 })
  return b.geometry()
}

// The glazing bars of one bay, thin as fingers: `turn` 0 for a bay of the nave, or the angle a bay of
// the apse takes up, where they draw together toward the crown.
export function bars(turn = 0) {
  const b = createBuilder()
  const across = (share) => ([x, y, z]) => (turn ? [x * Math.cos(share * turn) + z * Math.sin(share * turn), y, x * Math.sin(share * turn) + z * Math.cos(share * turn)] : [x, y, z + share * BAY])
  const thin = { wide: 0.024, near: -0.02, far: 0.035, steps: 12 }
  for (const share of [-0.3, -0.1, 0.1, 0.3]) {
    bar(b, lower, { ...thin, place: across(share) })
    bar(b, windows, { ...thin, steps: 1, place: across(share) })
    if (!turn) bar(b, upper, { ...thin, place: across(share) })
  }
  // Fewer round the crown of the apse, where they would crowd.
  if (turn) for (const [share, to] of [[-0.25, 0.62], [0, 0.86], [0.25, 0.62]]) bar(b, upper, { ...thin, to, place: across(share) })
  return b.geometry()
}

// The panes as one skin, each point with where it lies in panes (across, up) and the pane's own chance.
export function panes() {
  const [at, facing, uv] = [[], [], []]
  const strip = (curve, tall, spot, across, wide) => {
    const rows = 16
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < wide; column++) {
        const corner = (r, c) => {
          const u = r / rows
          const [x, y] = curve(u)
          const [a, d] = [curve(Math.max(0, u - 0.01)), curve(Math.min(1, u + 0.01))]
          const long = Math.hypot(d[0] - a[0], d[1] - a[1])
          const [p, n] = across(c / wide, [x, y], [-(d[1] - a[1]) / long, (d[0] - a[0]) / long])
          return [placed(spot, p), placed({ at: [0, 0, 0], turn: spot.turn }, n), [(c / wide) * 5, u * tall]]
        }
        const [a, b, c, d] = [corner(row, column), corner(row + 1, column), corner(row + 1, column + 1), corner(row, column + 1)]
        for (const [p, n, own] of [a, b, c, a, c, d]) at.push(...p), facing.push(...n), uv.push(...own)
      }
    }
  }
  const flat = (share, [x, y], [nx, ny]) => [[x, y, (share - 0.5) * BAY], [nx, ny, 0]]
  const round = (share, [x, y], [nx, ny]) => {
    const a = ((share - 0.5) * Math.PI) / TURNS
    return [[x * Math.cos(a), y, x * Math.sin(a)], [nx * Math.cos(a), ny, nx * Math.sin(a)]]
  }
  const lantern = (u) => (u < 0.5 ? [RIDGE, mix(CROWN - 0.05, CROWN + 0.7, u * 2)] : [mix(RIDGE, 0, u * 2 - 1), mix(CROWN + 0.7, CROWN + 1.04, u * 2 - 1)])
  for (const [curve, tall] of [[lower, 9], [windows, 2], [upper, 8], [lantern, 2]]) {
    for (const spot of NAVE) strip(curve, tall, spot, flat, 1)
    for (const spot of APSE) strip(curve, tall, spot, round, 4)
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  return built
}

// A cast column: a moulded base, a slim shaft with a ring part way up, and a leafy capital.
export function column() {
  const b = createBuilder()
  b.box(0.36, 0.16, 0.36, { at: [0, 0.02, 0], ...IRON, edge: 0.02 })
  b.lathe([[0.16, 0.18], [0.175, 0.21], [0.175, 0.25], [0.14, 0.28], [0.12, 0.31], [0.135, 0.34], [0.135, 0.37], [0.1, 0.4], [0.085, 0.5], [0.08, 1.2], [0.1, 1.24], [0.112, 1.28], [0.1, 1.32], [0.076, 1.36], [0.066, 4.18], [0.09, 4.21], [0.095, 4.25], [0.07, 4.29], [0.074, 4.42], [0.1, 4.6], [0.15, 4.72], [0.155, 4.75], [0.12, 4.77], [0.12, 4.8], [0.17, 4.83], [0.17, 4.89], [0.06, 4.9], [0.06, SILL]], { sides: 14, ...IRON })
  // Leaves round the capital, curling out at their tips.
  for (let leaf = 0; leaf < 8; leaf++) {
    b.group({ turn: (leaf / 8) * TAU }, () => {
      const rows = Array.from({ length: 6 }, (_, step) => {
        const u = step / 5
        const half = 0.03 * Math.sin(Math.PI * (0.18 + 0.72 * u))
        const out = 0.078 + 0.075 * u ** 2.4 + (u > 0.85 ? 0.012 : 0)
        return [-1, 0, 1].map((s) => [out + (s ? 0 : 0.008), 4.4 + 0.31 * Math.sin(u * 1.75), s * half])
      })
      b.skin(rows, { fine: [1, 1], ...IRON }), b.skin(rows, { fine: [1, 1], flip: true, ...IRON })
    })
  }
  return b.geometry()
}

// The scrolled bracket under the gallery: x from the column out to the edge it carries.
export function bracket() {
  const b = createBuilder()
  const thick = (r) => ({ ...IRON, sides: 5, scale: [1, 1, 1.7], r })
  const run = (points, r) => b.tube(points.map(([x, y]) => [x, y, 0]), r, { ...thick(r), steps: Math.max(8, Math.round(points.length * 0.8)) })
  const coil = (x, y, r, from, turns, way = 1, end = 0.16) => Array.from({ length: 19 }, (_, step) => {
    const u = step / 18
    const a = from + way * u * turns * TAU
    const reach = r * mix(1, end, u ** 0.8)
    return [x + Math.cos(a) * reach, y + Math.sin(a) * reach]
  })
  b.group({ at: [0.07, 4.2, 0] }, () => {
    // The long curve that does the work, and the straight bar over it.
    run(Array.from({ length: 9 }, (_, step) => [0.02 + 0.84 * (1 - Math.cos((step / 8) * 1.5)) / (1 - Math.cos(1.5)), 0.02 + 0.8 * Math.sin((step / 8) * 1.5) / Math.sin(1.5)]), 0.017)
    run([[0, 0.86], [0.3, 0.86], [0.88, 0.86]], 0.017)
    run([[0.0, 0], [0.0, 0.4], [0, 0.86]], 0.014)
    // Scrolls in the corner between them, great to small.
    run([[0.045, 0.36], ...coil(0.235, 0.6, 0.19, Math.PI * 1.05, 1.35, -1)], 0.0125)
    run([[0.13, 0.42], ...coil(0.52, 0.735, 0.105, Math.PI * 1.15, 1.2, -1)], 0.0105)
    run(coil(0.7, 0.79, 0.055, Math.PI, 1.1, -1), 0.009)
    run(coil(0.075, 0.2, 0.062, 0.2, 1.1, 1), 0.009)
    b.group({ at: [0.235, 0.6, -0.022], turn: [Math.PI / 2, 0, 0] }, () => b.round(0.03, 0.044, { sides: 14, ...IRON, edge: 0.01 }))
    // The drop at its foot.
    b.lathe([[0.001, -0.16], [0.018, -0.13], [0.03, -0.09], [0.014, -0.05], [0.026, -0.02], [0.02, 0.02], [0.001, 0.03]], { sides: 8, at: [0.0, 0, 0], ...IRON })
  })
  return b.geometry()
}

// A length of the gallery's railing, a quarter of a bay: it stands on the edge, running along z.
export const PANEL = BAY / 4
export const post = (b, at) => b.lathe([[0.03, GALLERY], [0.03, GALLERY + 0.06], [0.02, GALLERY + 0.09], [0.018, GALLERY + 0.5], [0.028, GALLERY + 0.53], [0.018, GALLERY + 0.56], [0.018, GALLERY + 1.02], [0.03, GALLERY + 1.08], [0.034, GALLERY + 1.11], [0.02, GALLERY + 1.15], [0.001, GALLERY + 1.165]], { sides: 8, at, ...IRON })
export function railing() {
  const b = createBuilder()
  const [low, high] = [GALLERY + 0.1, GALLERY + 1.02]
  const along = (y, r, more = {}) => b.box(r * 1.5, r * 2, PANEL + 0.002, { at: [0, y, 0], ...IRON, edge: r * 0.5, ...more })
  along(low, 0.013)
  along(high - 0.17, 0.011)
  along(high, 0.026)
  // A stout post at one end, slim bars between, and a ring in every head.
  post(b, [0, 0, PANEL / 2])
  const count = 6
  for (let index = 0; index < count; index++) {
    const z = PANEL * ((index + 0.5) / count - 0.5)
    b.cylinder(0.0085, 0.0085, high - 0.17 - low, { at: [0, low, z], sides: 4, ...IRON })
    b.tube(Array.from({ length: 12 }, (_, step) => [0, high - 0.077 + 0.052 * Math.sin((step / 12) * TAU), z + 0.052 * Math.cos((step / 12) * TAU)]), 0.0075, { closed: true, steps: 11, sides: 4, ...IRON })
  }
  // A pair of scrolls back to back in the middle of the panel.
  for (const side of [-1, 1]) b.tube(Array.from({ length: 16 }, (_, step) => {
    const a = -0.4 + (step / 15) * 5.4
    const r = 0.1 * (1 - (step / 15) * 0.72)
    return [0, GALLERY + 0.46 + Math.sin(a) * r, side * (0.02 + 0.1 - Math.cos(a) * r)]
  }), 0.0085, { steps: 15, sides: 4, ...IRON })
  return b.geometry()
}

// The gallery's floor between two columns: bars with the light coming up between them, and the beams
// at its edges, which run a little into the next piece's so that no joint shows. For the apse it is
// made a little at a time, each piece turned, and longer at the back by `fan`.
export function deck(long, fan = 1) {
  const b = createBuilder()
  const count = Math.round(long / 0.16)
  for (let index = 0; index < count; index++) b.box(COLUMN - WALK, 0.03, 0.085, { at: [(COLUMN + WALK) / 2, GALLERY - 0.03, long * ((index + 0.5) / count - 0.5)], ...IRON, rough: 0.6 })
  b.box(0.05, 0.2, long + 0.024, { at: [WALK, GALLERY - 0.2, 0], ...IRON, edge: 0.012 })
  b.box(0.09, 0.035, long + 0.02, { at: [WALK, GALLERY - 0.235, 0], ...IRON, edge: 0.01 })
  b.box(0.08, 0.24, long * fan + 0.024, { at: [COLUMN, GALLERY - 0.24, 0], ...IRON, edge: 0.012 })
  // Pendants along the edge, like the hem of a cloth.
  const drops = Math.round(long / 0.145)
  for (let index = 0; index < drops; index++) {
    const z = long * ((index + 0.5) / drops - 0.5)
    b.tube(Array.from({ length: 9 }, (_, step) => [WALK, GALLERY - 0.235 - 0.055 * Math.sin((step / 8) * Math.PI), z + 0.066 * Math.cos((step / 8) * Math.PI)]), 0.0075, { sides: 4, steps: 8, ...IRON })
  }
  return b.geometry()
}

// What runs from end to end: the purlins that tie rib to rib, the ridge and its lantern, the plinth.
export function frame(b) {
  const long = FROM - END
  const half = Array.from({ length: 41 }, (_, step) => (step / 40) * Math.PI)
  const tie = ([r, y], radius) => {
    for (const side of [-1, 1]) b.cylinder(radius, radius, long, { at: [side * r, y, FROM], turn: [-Math.PI / 2, 0, 0], sides: 8, ...IRON })
    if (r > 1) b.tube(half.map((a) => [Math.cos(a) * r, y, END - Math.sin(a) * r]), radius, { sides: 7, steps: 60, ...IRON })
  }
  for (const [curve, shares] of [[lower, [0.02, 0.27, 0.52, 0.77]], [upper, [0.25, 0.5, 0.75]]]) for (const share of shares) {
    const [r, y] = curve(share)
    tie([r - 0.06 * (1 - share), y - 0.1 * share], 0.022)
  }
  tie([COLUMN, SILL], 0.05)
  tie([COLUMN, HEAD], 0.055)
  // The ridge, and the lantern that lets the hot air out.
  for (const side of [-1, 1]) {
    b.box(0.07, 0.2, long, { at: [side * RIDGE, CROWN - 0.12, (FROM + END) / 2], ...IRON, edge: 0.01 })
    b.box(0.06, 0.09, long, { at: [side * RIDGE, CROWN + 0.62, (FROM + END) / 2], ...IRON, edge: 0.01 })
    for (let post = 0; post <= BAYS * 2; post++) b.box(0.045, 0.62, 0.045, { at: [side * RIDGE, CROWN + 0.04, FROM - (post * BAY) / 2], ...IRON })
    for (let post = 0; post <= BAYS; post++) b.tube([[side * RIDGE, CROWN + 0.7, FROM - post * BAY], [0, CROWN + 1.02, FROM - post * BAY]], 0.022, { sides: 5, ...IRON })
  }
  b.box(0.06, 0.08, long, { at: [0, CROWN + 1.0, (FROM + END) / 2], ...IRON })
  b.tube(Array.from({ length: 24 }, (_, step) => [Math.cos((step / 24) * TAU) * RIDGE, CROWN - 0.04, END + Math.sin((step / 24) * TAU) * RIDGE]), 0.07, { closed: true, steps: 40, sides: 8, ...IRON })
  // Brick, with a stone sill on it, from the front round the apse and back.
  const brick = { color: "#7d4a35", is: "brick", with: "#9b9182", size: 1 }
  const stone = { color: "#a8a08e", is: "concrete", rough: 0.7 }
  for (const side of [-1, 1]) {
    b.wall(side > 0 ? [WALL + 0.12, END] : [-WALL - 0.12, FROM], side > 0 ? [WALL + 0.12, FROM] : [-WALL - 0.12, END], PLINTH - 0.09, { thick: 0.34, ...brick })
    b.box(0.46, 0.1, long, { at: [side * (WALL + 0.1), PLINTH - 0.1, (FROM + END) / 2], ...stone, edge: 0.02 })
  }
  for (let turn = 0; turn < TURNS * 2; turn++) {
    const [a, c] = [turn, turn + 1].map((step) => (step / (TURNS * 2)) * Math.PI)
    const at = (angle, r) => [Math.cos(angle) * r, END - Math.sin(angle) * r]
    b.wall(at(a, WALL + 0.12), at(c, WALL + 0.12), PLINTH - 0.09, { thick: 0.34, ...brick })
    b.wall(at(a - 0.004, WALL + 0.1), at(c + 0.004, WALL + 0.1), 0.1, { thick: 0.46, base: PLINTH - 0.1, ...stone })
  }
}

// A spiral stair up to the gallery: a post, treads cast in a pattern of holes, and a rail that winds
// up with them. It stands at its own middle and turns `turns` times on the way.
export function stair(b, { wide = 0.98, turns = 1.62, from = 0, steps = 27 }) {
  const rise = GALLERY / steps
  b.cylinder(0.05, 0.05, GALLERY + 1.05, { sides: 14, ...IRON })
  b.lathe([[0.05, 0], [0.13, 0.0], [0.13, 0.06], [0.08, 0.1], [0.07, 0.2], [0.05, 0.24]], { sides: 16, ...IRON })
  b.lathe([[0.05, 0], [0.075, 0.03], [0.06, 0.07], [0.085, 0.12], [0.07, 0.19], [0.001, 0.23]], { at: [0, GALLERY + 1.04, 0], sides: 16, ...IRON })
  const turn = (turns * TAU) / steps
  const spot = (a, r, y) => [Math.cos(a) * r, y, -Math.sin(a) * r]
  for (let step = 0; step < steps; step++) {
    const a = from + step * turn
    const y = (step + 1) * rise
    b.group({ at: [0, y, 0], turn: a }, () => {
      // The tread: a frame with bars across it, wider than a step so that each lies over the last.
      const open = turn * 1.16
      const edge = (r, share) => [Math.cos(open * share) * r, -Math.sin(open * share) * r]
      const arc = (r, from2, to2, count) => Array.from({ length: count + 1 }, (_, index) => edge(r, mix(from2, to2, index / count)))
      const hole = (r0, r1, s0, s1) => [...arc(r0, s0, s1, 3), ...arc(r1, s1, s0, 4)]
      const holes = []
      for (let ring = 0; ring < 6; ring++) {
        const [r0, r1] = [0.2 + ring * 0.125, 0.2 + ring * 0.125 + 0.095]
        const cells = 2 + Math.floor(ring / 2)
        for (let cell = 0; cell < cells; cell++) holes.push(hole(r0, r1, mix(0.12, 0.88, cell / cells) + 0.03, mix(0.12, 0.88, (cell + 1) / cells) - 0.03))
      }
      b.extrude([...arc(0.05, 0, 1, 2), ...arc(wide, 1, 0, 5)], 0.022, { at: [0, -0.022, 0], holes, ...IRON })
      // Its nosing, and the scrolled plate under it.
      b.box(wide - 0.05, 0.05, 0.016, { at: [(wide + 0.05) / 2, -0.055, 0], ...IRON })
      b.tube(Array.from({ length: 9 }, (_, index) => [0.06 + (wide - 0.1) * (index / 8), -0.05 - (rise - 0.06) * (1 - (index / 8) ** 0.7), 0]), 0.012, { sides: 5, steps: 12, ...IRON })
      b.tube(Array.from({ length: 14 }, (_, index) => {
        const c = 2.6 - (index / 13) * 5.6
        const r = 0.052 * (1 - (index / 13) * 0.6)
        return [0.3 + Math.cos(c) * r, -0.09 + Math.sin(c) * r * 0.8, 0]
      }), 0.007, { sides: 4, steps: 16, ...IRON })
      // Two balusters to a tread, each with a knop.
      for (const share of [0.1, 0.6]) {
        const [x, z] = edge(wide - 0.03, share)
        const up = 0.93 + share * rise
        b.lathe([[0.009, -0.05], [0.009, 0.4], [0.021, 0.43], [0.021, 0.46], [0.009, 0.49], [0.009, up]], { at: [x, 0, z], sides: 6, ...IRON })
      }
    })
  }
  const rail = (up, radius, sides = 9) => b.tube(Array.from({ length: steps * 2 }, (_, index) => spot(from + (index / 2) * turn + 0.06, wide - 0.03, rise + (index / 2) * rise + up)), radius, { sides, steps: steps * 5, ...IRON })
  rail(0.95, 0.024)
  // A ball where it begins and where it ends, over the first baluster and the last.
  for (const index of [0, steps - 0.5]) b.lathe([[0.001, -0.05], [0.032, -0.036], [0.046, 0], [0.032, 0.036], [0.001, 0.05]], { at: spot(from + index * turn + 0.06, wide - 0.03, rise * (1 + index) + 0.96), sides: 12, ...IRON })
  rail(-0.03, 0.013, 6)
}
