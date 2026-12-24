// An Art Deco picture palace on a wet evening. The visitor walks from the pavement, under the
// marquee, through the doors and into the hall, and the show begins. It is here as an example of a
// street and a room in one world, and of a page that lights and moves things of its own
// (Palace.js): the bulbs, the coves, the curtain, the beam and the picture on the screen.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. The street is
// toward +z, the front stands at z = 0, and the hall runs from its doors at -9 down to the screen.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { write } from "./letters.js"

const TAU = Math.PI * 2
export const mix = (a, b, u) => a + (b - a) * u
export const range = (count, make) => Array.from({ length: count }, (_, index) => make(index))

// ---------------------------------------------------------------- what it is made of
export const GOLD = { color: "#e6c065", metal: 1, rough: 0.24 }
export const LEAF = { color: "#e0b757", is: "hammered", size: 0.7, rough: 0.34, bump: 0.35 } // gold leaf laid on plaster
export const BRONZE = { color: "#7a4e26", is: "polished", rough: 0.28 }
export const BRASS = { color: "#d9b25e", is: "brushed", size: 1.4, rough: 0.27 }
const NICKEL = { color: "#c9cbcc", metal: 1, rough: 0.2 }
const GLAZE = { color: "#0b4a5c", is: "tiles", size: 2.3, with: "#02141a", rough: 0.12 } // glazed terracotta
export const JET = { color: "#07090a", rough: 0.07 } // black glass
const LACQUER = { color: "#3d0710", rough: 0.22 }
export const VELVET = { color: "#86091c", is: "velvet", size: 0.6, sheen: 0.5 }
export const WALNUT = { color: "#3b1b10", is: "wood", rough: 0.26 }
export const PLASTER = { color: "#caaa62", is: "plaster", rough: 0.62, bump: 0.4 }
const IRON = { color: "#16181a", is: "cast", metal: 0, rough: 0.42, bump: 0.5 }
const AMBER = "#ffbe14"
const TEAL = "#12e0c4"

// ---------------------------------------------------------------- shapes it is drawn with
// A section [[out, up], ...] run along a line of points, crisp at its corners and at the line's.
// `up` is the same all along; `out` stands to the right of the way the line runs. A section listed
// from its foot to its head faces out.
export function sweep(b, line, section, { up = [0, 1, 0], closed = false, ...part } = {}) {
  const UP = new THREE.Vector3(...up)
  const points = line.map((point) => new THREE.Vector3(...point))
  const count = points.length
  const runs = range(closed ? count : count - 1, (k) => points[(k + 1) % count].clone().sub(points[k]).normalize())
  const outs = runs.map((run) => run.clone().cross(UP).normalize())
  const corner = points.map((_, k) => {
    const [before, after] = [outs[k - 1] ?? (closed ? outs[count - 1] : outs[0]), outs[k] ?? outs[outs.length - 1]]
    const middle = before.clone().add(after).normalize()
    return { set: middle.clone().multiplyScalar(1 / Math.max(0.35, middle.dot(after))), middle, bend: before.angleTo(after) }
  })
  const edges = section.slice(1).map(([o, u], j) => {
    const [ox, ux] = section[j]
    const long = Math.hypot(o - ox, u - ux) || 1
    return [(u - ux) / long, (ox - o) / long]
  })
  const lean = (j, end) => {
    const other = edges[j + (end ? 1 : -1)]
    const own = edges[j]
    if (!other || own[0] * other[0] + own[1] * other[1] < 0.8) return own
    const long = Math.hypot(own[0] + other[0], own[1] + other[1])
    return [(own[0] + other[0]) / long, (own[1] + other[1]) / long]
  }
  const places = []
  const facing = []
  const at = (k, j) => points[k].clone().addScaledVector(corner[k].set, section[j][0]).addScaledVector(UP, section[j][1])
  const way = (run, k, [o, u]) => (corner[k].bend < 0.6 ? corner[k].middle : outs[run]).clone().multiplyScalar(o).addScaledVector(UP, u).normalize()
  runs.forEach((_, run) => {
    const next = (run + 1) % count
    for (let j = 0; j < edges.length; j++) {
      const [low, high] = [lean(j, 0), lean(j, 1)]
      const quad = [[at(run, j), way(run, run, low)], [at(next, j), way(run, next, low)], [at(next, j + 1), way(run, next, high)], [at(run, j + 1), way(run, run, high)]]
      const face = quad[1][0].clone().sub(quad[0][0]).cross(quad[2][0].clone().sub(quad[0][0]))
      const turned = face.dot(quad[0][1]) < 0
      for (const index of turned ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
        places.push(...quad[index][0].toArray())
        facing.push(...quad[index][1].toArray())
      }
    }
  })
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
  b.add(built, part)
}
// A round bead's section, `r` thick, its middle at (out, up).
export const bead = (r, out = 0, up = 0, from = -0.5, to = 1.5, steps = 8) => range(steps + 1, (step) => {
  const a = Math.PI * mix(from, to, step / steps)
  return [out + Math.cos(a) * r, up + Math.sin(a) * r]
})
// An arch as a line, right foot to left, `out` metres outside itself: straight walls, then a broad curve.
export const CURVE = 2.5
export const spanOf = ({ half, spring, top }, out = 0, steps = 48) => range(steps + 1, (step) => {
  const a = (step / steps) * Math.PI
  const bend = (value) => Math.sign(value) * Math.abs(value) ** (2 / CURVE)
  return [(half + out) * bend(Math.cos(a)), spring + (top + out - spring) * bend(Math.sin(a))]
})
export const archLine = (arch, z, { out = 0, foot = null, steps = 48 } = {}) => {
  const span = spanOf(arch, out, steps).map(([x, y]) => [x, y, z])
  return foot === null ? span : [[arch.half + out, foot, z], ...span, [-arch.half - out, foot, z]]
}
// Facets raised to a ridge between two lines: one ray of a sunburst, a leaf of a fan.
function ray(b, [a0, a1], [c0, c1], high, part) {
  const [A0, A1, C0, C1] = [a0, a1, c0, c1].map((p) => new THREE.Vector3(...p))
  const lift = new THREE.Vector3().subVectors(A1, A0).cross(new THREE.Vector3().subVectors(C0, A0)).normalize()
  if (part.front && lift.dot(new THREE.Vector3(...part.front)) < 0) lift.negate()
  const [near, far] = [A0.clone().lerp(A1, 0.5).addScaledVector(lift, high * 0.35), C0.clone().lerp(C1, 0.5).addScaledVector(lift, high)]
  const faces = [[A0, near, far, C0], [near, A1, C1, far], [C0, far, C1, C1], [A0, A1, near, near]]
  const places = []
  for (const [p, q, r, s] of faces) {
    const flat = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p))
    const list = flat.dot(lift) < 0 ? [p, r, q, p, s, r] : [p, q, r, p, r, s]
    for (const point of list) places.push(...point.toArray())
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  built.computeVertexNormals()
  b.add(built, part)
}
// A half round of rays standing up from a point: over a door, at the head of a column.
export function fan(b, { at, inner, outer, count, high = 0.05, from = 0, to = Math.PI, turn = 0, ...part }) {
  b.group({ at, turn }, () => {
    for (let k = 0; k < count; k++) {
      const [a, c] = [mix(from, to, (k + 0.06) / count), mix(from, to, (k + 0.94) / count)]
      const long = outer * (k % 2 ? 0.88 : 1)
      ray(b, [[Math.cos(a) * inner, Math.sin(a) * inner, 0], [Math.cos(c) * inner, Math.sin(c) * inner, 0]], [[Math.cos(a) * long, Math.sin(a) * long, 0], [Math.cos(c) * long, Math.sin(c) * long, 0]], high, { front: [0, 0, 1], ...part })
    }
  })
}
// An upright pipe with a round head, as an organ's: the flutes of the tower and the front.
export const pipe = (b, r, h, options) => b.lathe([[r, 0], [r, h - r], ...range(5, (k) => [r * Math.cos(((k + 1) / 5) * (Math.PI / 2)) + 0.0005, h - r + r * Math.sin(((k + 1) / 5) * (Math.PI / 2))])], { sides: 14, ...options })

const b = createBuilder({ edge: 0.012 })

// ---------------------------------------------------------------- the street
const ROAD = -0.13
b.box(64, 0.3, 27, { at: [0, ROAD - 0.3, 18.9], color: "#15181b", rough: 0.24, edge: 0 })
b.box(64, 0.4, 9, { at: [0, -0.4, 0.7], color: "#2c2e30", is: "paving", with: "#0a0b0c", rough: 0.24, vary: 0.3, bump: 0.12, edge: 0 })
for (let k = 0; k < 40; k++) b.box(1.08, 0.36, 0.28, { at: [-21.9 + k * 1.1, -0.36, 5.32], color: "#4b4d4e", is: "concrete", size: 0.5, rough: 0.34, bump: 0.5, edge: 0.03 })
// The rails of the tram, let into the road.
for (const z of [9.2, 10.64]) {
  b.box(64, 0.05, 0.07, { at: [0, ROAD - 0.047, z], color: "#8f9396", metal: 1, rough: 0.16, edge: 0.004 })
  b.box(64, 0.05, 0.05, { at: [0, ROAD - 0.049, z + 0.065], color: "#050606", rough: 0.6, edge: 0 })
}
b.group({ at: [-3.1, ROAD, 5.78] }, () => {
  b.box(0.62, 0.02, 0.42, { at: [0, -0.012, 0], ...IRON, edge: 0.004 })
  for (let k = 0; k < 8; k++) b.box(0.036, 0.012, 0.32, { at: [-0.25 + k * 0.071, 0.002, 0], color: "#020202", edge: 0 })
})
// A sunburst laid in the floor, from the doors out over the pavement.
export const DOORS = -3.4
const RAYS = ["#5a0d16", "#a58a52", "#0b0c0d", "#0b3f40"]
const wedge = (r0, r1, a, c, steps) => [...range(steps + 1, (k) => mix(a, c, k / steps)).map((t) => [Math.cos(t) * r1, Math.sin(t) * r1]), ...(r0 ? range(steps + 1, (k) => mix(c, a, k / steps)).map((t) => [Math.cos(t) * r0, Math.sin(t) * r0]) : [[0, 0]])]
b.group({ at: [0, 0, DOORS] }, () => {
  const count = 27
  for (let k = 0; k < count; k++) {
    const [a, c] = [(k / count) * Math.PI, ((k + 1) / count) * Math.PI]
    b.extrude(wedge(1.5, 5.9 + (k % 2 ? 0.35 : 0), a + 0.004, c - 0.004, 3), 0.006, { color: RAYS[k % 4], is: "terrazzo", with: "#1c1710", size: 0.3, rough: 0.1, bump: 0.1 })
    b.box(4.75, 0.007, 0.014, { at: [Math.cos(a) * 3.85, 0, Math.sin(a) * 3.85], turn: -a, ...GOLD, edge: 0 })
  }
  b.extrude(wedge(0, 1.48, 0, Math.PI, 24), 0.006, { color: "#0b0c0d", is: "terrazzo", with: "#3a3122", size: 0.3, rough: 0.1, bump: 0.1 })
  for (const r of [1.49, 5.95]) b.extrude(wedge(r - 0.012, r + 0.012, 0, Math.PI, 40), 0.0075, { ...GOLD })
})

// ---------------------------------------------------------------- the front
const HEAD = 8 // the parapet
export const SOFFIT = 3.9 // the underside of the marquee
export const WINDOWS = [] // leaded glass, as the doors' is etched (Palace.js): [corner, across, up]
for (const side of [-1, 1]) b.group({ scale: [side, 1, 1] }, () => {
  b.extrude([[4.6, 0], [9, 0], [9, -3.9], [3.95, -3.9]], HEAD, { ...GLAZE })
  // Black glass at the foot of the walls, a gold line over it.
  sweep(b, [[4.02, 0, -3.42], [4.62, 0, 0.03], [9.03, 0, 0.03], [9.03, 0, -1]].reverse(), [[-0.02, 0], [0.04, 0], [0.04, 0.62], [0.02, 0.64], [-0.02, 0.64]].map(([o, u]) => [-o, u]).reverse(), { ...JET })
  sweep(b, [[4.02, 0, -3.42], [4.62, 0, 0.03], [9.03, 0, 0.03], [9.03, 0, -1]], bead(0.022, 0.045, 0.67, -0.5, 0.6, 5).map(([o, u]) => [-o, u]).reverse().map(([o, u]) => [o, u]), { ...GOLD })
  // The windows over the marquee, between gold pipes.
  for (const x of [5.32, 6.72, 8.12]) {
    b.box(0.92, 2.1, 0.08, { at: [x, 5.38, 0.0], ...JET })
    b.box(0.74, 1.92, 0.02, { at: [x, 5.47, 0.036], color: "#ffb52e", glow: 0.42, edge: 0 }) // (its edges stay behind the pane)
    WINDOWS.push({ at: [side * x - 0.39, 5.45, 0.05], across: [0.78, 0, 0], up: [0, 1.96, 0], lit: 1 })
    b.box(1.04, 0.09, 0.2, { at: [x, 5.3, 0.05], ...GOLD })
  }
  for (const x of [4.62, 6.02, 7.42, 8.82]) for (const dx of [-0.13, 0, 0.13]) pipe(b, 0.066, (dx ? 7.45 : 7.72) - 5.2, { at: [x + dx, 5.2, 0.03], ...GOLD, sides: 12 })
  for (const dx of [-0.24, -0.08, 0.08, 0.24]) pipe(b, 0.08, 3.2, { at: [8.72 + dx, 0.66, 0.0], ...GOLD })
})
b.box(9.3, HEAD - SOFFIT - 0.02, 3.9, { at: [0, SOFFIT + 0.02, -1.95], ...GLAZE })
b.wall([-9, -4.4], [9, -4.4], 4.76, { thick: 0.5, openings: [{ at: 10.9, width: 2.02, head: 2.75 }], color: "#101415", rough: 0.8 })
b.wall([-9, -4.4], [9, -4.4], HEAD - 4.76, { base: 4.76, thick: 0.5, openings: [{ at: 5.6, width: 6.8 }], color: "#101415", rough: 0.8 })
// The parapet: three steps, a gold roll and a band of chevrons under it.
sweep(b, [[-9, 7.62, 0], [9, 7.62, 0]], [[0, 0], [0.06, 0], [0.06, 0.12], [0.13, 0.12], [0.13, 0.27], [0.2, 0.27], [0.2, 0.44], [-0.3, 0.44]], { color: "#0a3d40", rough: 0.16 })
sweep(b, [[-9, 8.06, 0], [9, 8.06, 0]], bead(0.05, 0.2, 0, -0.5, 1, 7), { ...GOLD })
for (let k = 0; k < 44; k++) {
  const x = -8.8 + k * 0.41
  if (Math.abs(x) < 3) continue
  ray(b, [[x - 0.17, 7.4, 0.03], [x + 0.17, 7.4, 0.03]], [[x - 0.01, 7.62, 0.03], [x + 0.01, 7.62, 0.03]], 0.05, { front: [0, 0, 1], ...GOLD })
}

// ---------------------------------------------------------------- the tower
// Pipes that step up to the sign, tubes of neon standing between them.
export const NEON = [] // { from, to, color, power }: what lights the front (Palace.js)
const tube = (b, points, color, r = 0.024, steps = 2) => {
  b.tube(points, r, { sides: 8, steps: Math.max(1, (points.length - 1) * steps), color, glow: color === AMBER ? 1.8 : 2.6, rough: 0.3 })
}
const upright = (x, low, high, z, color) => {
  tube(b, [[x, low, z], [x, (low + high) / 2, z], [x, high, z]], color)
  for (const y of [low, high]) b.cylinder(0.034, 0.034, 0.09, { at: [x, y - 0.045, z], sides: 10, color: "#0a0a0a", rough: 0.4 })
  NEON.push({ from: [x, low, z], to: [x, high, z], color, power: 1 })
}
const FOOT = 5.25
for (const side of [-1, 1]) b.group({ scale: [side, 1, 1] }, () => {
  const steps = [[1.0, 10.0, 0.98], [1.5, 9.3, 0.78], [2.0, 8.62, 0.58], [2.5, 7.98, 0.38]]
  steps.forEach(([x, top, z], step) => {
    b.box(0.5, top - 0.24 - FOOT, z + 0.1, { at: [x + 0.25, FOOT, (z - 0.1) / 2 - 0.06], ...(step % 2 ? GLAZE : { color: "#0a3436", rough: 0.12 }) })
    for (const dx of [0.13, 0.37]) pipe(b, 0.115, top - FOOT + (dx < 0.2 ? 0 : -0.16), { at: [x + dx, FOOT, z - 0.02], ...(step % 2 ? { color: "#0f6467", rough: 0.1 } : GOLD), sides: 16 })
  })
})
for (const side of [-1, 1]) [[0.985, 10.28, 1.28, AMBER], [1.5, 9.62, 1.1, TEAL], [2.0, 8.92, 0.9, AMBER], [2.5, 8.24, 0.7, TEAL], [3.02, 7.55, 0.46, AMBER]].forEach(([x, top, z, color]) => upright(side * x, FOOT + 0.2, top, z, color))
b.box(1.86, 10.5 - FOOT, 1.2, { at: [0, FOOT, 0.55], color: "#061314", rough: 0.1 })
for (const side of [-1, 1]) sweep(b, [[side * 0.9, FOOT, 1.16], [side * 0.9, 10.5, 1.16]], bead(0.03, 0, 0, 0, 2, 8), { up: [0, 0, 1], ...GOLD })
const SIGN = "CINEMA"
;[...SIGN].forEach((letter, k) => {
  const y = 9.78 - k * 0.69 // the last of them stands clear of the marquee, seen from the street
  write(b, letter, { size: 0.5, weight: 0.27, deep: 0.07, at: [0, y, 1.15], ...GOLD })
  write(b, letter, { size: 0.5, weight: 0.08, deep: 0.05, at: [0, y, 1.215], color: "#ffd030", glow: 1.05 })
})
NEON.push({ from: [0, 5.6, 1.5], to: [0, 10.2, 1.5], color: AMBER, power: 1.3 })
// Its crown.
b.box(2.06, 0.12, 1.3, { at: [0, 10.5, 0.55], ...GOLD })
b.box(1.7, 0.14, 1.1, { at: [0, 10.62, 0.5], color: "#0a3d40", rough: 0.14 })
fan(b, { at: [0, 10.76, 1.02], inner: 0.2, outer: 0.82, count: 13, high: 0.09, ...GOLD })
b.extrude(wedge(0, 0.8, 0, Math.PI, 20), 0.12, { at: [0, 10.76, 0.9], turn: [-Math.PI / 2, 0, 0], color: "#0a3436", rough: 0.2 })
tube(b, range(17, (k) => [Math.cos((k / 16) * Math.PI) * 0.92, 10.8 + Math.sin((k / 16) * Math.PI) * 0.92, 1.08]), TEAL, 0.022, 2)
b.lathe([[0.16, 0], [0.16, 0.05], [0.09, 0.09], [0.07, 0.2], [0.045, 0.5], [0.02, 0.86], [0.001, 0.94]], { at: [0, 11.55, 0.96], sides: 20, ...GOLD })

// ---------------------------------------------------------------- the marquee
export const CANOPY = 3.3 // how far it stands out over the pavement
const EDGE = [[-6.2, 0.1], [-6.2, 1.0], [-4.0, CANOPY], [4.0, CANOPY], [6.2, 1.0], [6.2, 0.1]]
const along = (inset, y) => {
  // The canopy's line, drawn in toward the wall by `inset`.
  const k = inset / 2.3
  return EDGE.map(([x, z]) => [Math.sign(x) * (Math.abs(x) - inset * (Math.abs(x) > 5 ? 1.1 : 0.62)), y, Math.max(0.1, z - (z > 0.2 ? inset : 0) * (1 - k * 0))])
}
b.extrude(EDGE.map(([x, z]) => [x, z]), 1.36, { at: [0, SOFFIT + 0.012, 0], color: "#0a0c0c", rough: 0.4 })
b.extrude([...EDGE.slice(1, 5), [4.6, 0], [3.95, DOORS], [-3.95, DOORS], [-4.6, 0]].map(([x, z]) => [x, z]), 0.02, { at: [0, SOFFIT, 0], color: "#5a3d16", rough: 0.55 })
// What the bulbs come to, shut up inside it, for the light that comes off things.
for (let k = 0; k < 5; k++) b.extrude([[-5.9, 0.5], [-3.9, 3.1], [3.9, 3.1], [5.9, 0.5], [4.4, 0], [3.8, DOORS + 0.1], [-3.8, DOORS + 0.1], [-4.4, 0]], 0.01, { at: [0, SOFFIT + 0.03 + k * 0.29, 0], color: "#ffe6b4", glow: 1.4 })
const skirt = along(0, 0).slice(0, 6)
sweep(b, skirt, [[-0.06, 3.86], [0.04, 3.86], [0.1, 3.92], [0.1, 4.1], [0.05, 4.15], [0.0, 4.15]], { color: "#1a0d0b", rough: 0.16 })
sweep(b, skirt, bead(0.028, 0.1, 3.89, -0.5, 1, 6), { ...GOLD })
sweep(b, skirt, bead(0.022, 0.06, 4.15, -0.5, 1, 6), { ...GOLD })
sweep(b, skirt, [[0.0, 5.07], [0.05, 5.07], [0.1, 5.12], [0.1, 5.28], [0.04, 5.34], [-0.4, 5.34]], { color: "#1a0d0b", rough: 0.16 })
sweep(b, skirt, bead(0.022, 0.06, 5.07, -0.5, 1, 6), { ...GOLD })
sweep(b, skirt, bead(0.03, 0.09, 5.33, -0.5, 1, 6), { ...GOLD })
// It steps back above the letters, a tube of neon along every step.
;[[0.34, 5.34, 5.52, AMBER], [0.74, 5.52, 5.7, TEAL], [1.14, 5.7, 5.88, AMBER]].forEach(([inset, low, high, color]) => {
  const line = along(inset, 0)
  sweep(b, line, [[0, low], [0, high], [-0.5, high]], { ...(color === TEAL ? { color: "#0a3d40", rough: 0.12 } : { color: "#0f6467", rough: 0.12 }) })
  sweep(b, line, bead(0.02, 0.005, high, -0.5, 1, 5), { ...GOLD })
  const lit = along(inset - 0.055, (low + high) / 2 - 0.01)
  for (let k = 0; k < lit.length - 1; k++) {
    tube(b, [lit[k], lit[k].map((value, axis) => (value + lit[k + 1][axis]) / 2), lit[k + 1]], color, 0.02)
    if (k > 0 && k < 4) NEON.push({ from: lit[k], to: lit[k + 1], color, power: 0.42 })
  }
})
// The boards: milk glass with lamps behind it, and black letters hung on rails.
const BLACK = { color: "#0b0909", rough: 0.35, weight: 0.21, deep: 0.03, space: 0.2 }
function board(at, turn, long, lines) {
  b.group({ at, turn }, () => {
    const lamps = Math.round(long / 0.52)
    b.skin(range(5, (row) => range(lamps * 6 + 1, (k) => [mix(-long / 2, long / 2, k / (lamps * 6)), 0.87 * (row / 4), 0])), {
      fine: 1, flip: true, color: "#fff1d6", glow: 1.02, rough: 0.4,
      paint: (x, y) => `#${new THREE.Color("#ffdfae").lerp(new THREE.Color("#fff6e4"), 0.5 + 0.5 * Math.cos((x / long) * lamps * TAU)).multiplyScalar(0.86 + 0.14 * Math.sin((y / 0.87) * Math.PI)).getHexString()}`,
    })
    for (const { words, size, y, color } of lines) {
      write(b, words, { size, at: [0, y, 0.035], ...BLACK, ...(color ? { color } : {}) })
      for (const dy of [-0.012, size + 0.012]) b.box(long - 0.06, 0.008, 0.012, { at: [0, y + dy - 0.004, 0.018], color: "#6a5a44", metal: 1, rough: 0.35, edge: 0 })
    }
  })
}
board([0, 4.18, 3.315], 0, 7.9, [{ words: "MOON OVER THE RIVER", size: 0.4, y: 0.36 }, { words: "IN COLOUR  TONIGHT AT EIGHT", size: 0.19, y: 0.085, color: "#8c0f18" }])
board([-5.11, 4.18, 2.165], -Math.atan2(2.3, 2.2), 3.06, [{ words: "TONIGHT", size: 0.4, y: 0.36 }, { words: "AT EIGHT", size: 0.19, y: 0.085, color: "#8c0f18" }])
board([5.11, 4.18, 2.165], Math.atan2(2.3, 2.2), 3.06, [{ words: "RIVER", size: 0.4, y: 0.36 }, { words: "IN COLOUR", size: 0.19, y: 0.085, color: "#8c0f18" }])
for (const y of [4.17, 5.06]) sweep(b, skirt, bead(0.012, 0.035, y, -0.5, 1.5, 6), { ...BRASS })

// The bulbs: rings of them round the doors, all over the underside, and two rows along its edge.
const inside = (x, z) => {
  if (z < 0.1) return z > DOORS + 0.3 && Math.abs(x) < mix(3.95, 4.6, (z - DOORS) / 3.4) - 0.24
  return z < 3.12 && Math.abs(x) < (z < 1 ? 6.0 : mix(6.0, 3.84, (z - 1) / 2.3))
}
export const RINGS = { from: 0.72, step: 0.29, apart: 0.3 }
export const BULBS = []
for (let ring = 0; ring < 25; ring++) {
  const r = RINGS.from + ring * RINGS.step
  const count = Math.max(6, Math.round((Math.PI * r) / RINGS.apart))
  for (let k = 0; k <= count; k++) {
    const a = (k / count) * Math.PI
    const [x, z] = [Math.cos(a) * r, DOORS + Math.sin(a) * r]
    if (inside(x, z)) BULBS.push({ at: [x, SOFFIT, z], turn: [Math.PI, 0, 0], size: 1, phase: r * 0.42 })
  }
}
{
  let run = 0
  for (let k = 0; k < skirt.length - 1; k++) {
    const [from, to] = [skirt[k], skirt[k + 1]]
    const [dx, dz] = [to[0] - from[0], to[2] - from[2]]
    const long = Math.hypot(dx, dz)
    const count = Math.round(long / 0.205)
    const out = Math.atan2(-dz, dx)
    for (let step = 0; step < count; step++) {
      const u = (step + 0.5) / count
      for (const y of [4.02, 5.205]) BULBS.push({ at: [from[0] + dx * u - (dz / long) * -0.1 * -1, y, from[2] + dz * u + (dx / long) * 0.1], turn: [Math.PI / 2, out, 0], size: 0.62, phase: (run + u * long) * 0.55 })
    }
    run += long
  }
}

// ---------------------------------------------------------------- under it: the doors, the kiosk, the posters
export const PANES = [] // glass with a picture etched in it: [corner, across, up]
export const POSTERS = []
b.wall([-4.2, DOORS - 0.62], [4.2, DOORS - 0.62], 3.95, { thick: 0.16, openings: [{ at: 6.1, width: 2.02, head: 2.75 }], color: "#0a0706", rough: 0.6 })
// A fan of gold over every pair of doors.
for (let bay = 0; bay < 4; bay++) {
  const x = -2.91 + bay * 1.94
  b.box(1.94, 1.13, 0.2, { at: [x, 2.77, DOORS - 0.06], ...JET })
  b.box(1.94, 0.12, 0.3, { at: [x, 2.66, DOORS], ...BRONZE })
  fan(b, { at: [x, 2.8, DOORS + 0.045], inner: 0.16, outer: 0.88, count: 15, high: 0.07, ...GOLD })
  sweep(b, range(25, (k) => [x + Math.cos((k / 24) * Math.PI) * 0.95, 2.8 + Math.sin((k / 24) * Math.PI) * 0.95, DOORS + 0.05]), bead(0.026, 0, 0, 0, 1, 5), { up: [0, 0, 1], ...GOLD })
  b.round(0.13, 0.07, { at: [x, 2.88, DOORS + 0.02], turn: [Math.PI / 2, 0, 0], ...GOLD, edge: 0.02 })
}
for (let post = 0; post <= 4; post++) for (const dx of post % 4 ? [-0.055, 0.055] : [0]) pipe(b, 0.05, 2.72, { at: [-3.88 + post * 1.94 + dx, 0, DOORS + 0.03], ...GOLD, sides: 12 })
// One leaf of a door, hung on its left edge: bronze, a long glass, and a handle that is half a sun.
const LEAF_WIDE = 0.86
function door(at, turn, mirror) {
  b.group({ at, turn, scale: [mirror, 1, 1] }, () => {
    const [w, h] = [LEAF_WIDE, 2.58]
    b.box(0.1, h, 0.06, { at: [0.05, 0.02, 0], ...BRONZE })
    b.box(0.1, h, 0.06, { at: [w - 0.05, 0.02, 0], ...BRONZE })
    b.box(w - 0.2, 0.34, 0.056, { at: [w / 2, 0.02, 0], ...BRONZE })
    b.box(w - 0.2, 0.13, 0.056, { at: [w / 2, h - 0.11, 0], ...BRONZE })
    for (let k = 0; k < 4; k++) b.box(w - 0.26, 0.026, 0.07, { at: [w / 2, 0.08 + k * 0.06, 0], ...GOLD, edge: 0.006 })
    for (const z of [-0.055, 0.055]) {
      for (const [dx, long] of [[0.17, 1.24], [0.215, 0.98], [0.26, 0.72]]) b.cylinder(0.011, 0.011, long, { at: [w - dx + 0.05, 1.3 - long / 2, z * 1.3], sides: 8, ...GOLD })
      for (const y of [0.98, 1.62]) b.box(0.13, 0.02, 0.02, { at: [w - 0.165, y, z * 1.2], ...GOLD, edge: 0.004 })
    }
  })
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const put = (x, y, z) => [at[0] + (x * mirror) * c + z * s, at[1] + y, at[2] - (x * mirror) * s + z * c]
  PANES.push({ at: put(0.1, 0.36, 0), across: [(LEAF_WIDE - 0.2) * mirror * c, 0, -(LEAF_WIDE - 0.2) * mirror * s], up: [0, 2.13, 0], lit: Math.abs(turn) < 0.2 ? 1 : 0.35, mirror })
}
for (let bay = 0; bay < 4; bay++) {
  const x = -2.91 + bay * 1.94
  const open = bay === 3 ? 1.42 : 0
  door([x - 0.865, 0, DOORS - 0.02], open, 1)
  door([x + 0.865, 0, DOORS - 0.02], -open, -1)
}

// The kiosk: round, fluted, its window lit.
export const KIOSK = [0, 0, -0.75]
b.group({ at: KIOSK }, () => {
  b.round(0.88, 0.1, { sides: 56, ...JET, edge: 0.02 })
  b.lathe([[0.79, 0.1], [0.79, 0.99]], { sides: 48, color: "#0a3436", rough: 0.12 })
  for (let k = 0; k < 44; k++) pipe(b, 0.042, 0.82, { at: [Math.sin((k / 44) * TAU) * 0.79, 0.12, Math.cos((k / 44) * TAU) * 0.79], ...(k % 4 ? BRONZE : GOLD), sides: 8 })
  b.round(0.93, 0.065, { at: [0, 0.99, 0], sides: 56, ...JET, edge: 0.02 })
  b.lathe([[0.935, 1.0], [0.945, 1.022], [0.935, 1.045]], { sides: 56, ...GOLD })
  for (let k = 0; k < 9; k++) b.box(0.036, 1.18, 0.036, { at: [Math.sin((k / 9) * TAU + 0.35) * 0.76, 1.05, Math.cos((k / 9) * TAU + 0.35) * 0.76], turn: (k / 9) * TAU + 0.35, ...GOLD, edge: 0.006 })
  b.lathe([[0.74, 1.05], [0.72, 1.09]], { sides: 48, ...BRASS })
  // Inside it: a curtain, a lamp, the roll of tickets.
  b.skin(range(5, (row) => range(121, (k) => {
    const a = (k / 120) * TAU
    const r = 0.57 + 0.022 * Math.sin(a * 30) * (0.6 + 0.4 * (1 - row / 4))
    return [Math.sin(a) * r, 1.05 + row * 0.295, Math.cos(a) * r]
  })), { fine: 1, ...VELVET, color: "#a30d22" })
  b.lathe([[0.001, 2.2], [0.36, 2.2], [0.4, 2.235]], { sides: 32, color: "#ffd27a", glow: 0.9 })
  b.round(0.42, 0.03, { at: [0, 2.21, 0], sides: 32, ...GOLD })
  b.round(0.085, 0.05, { at: [0.16, 1.06, 0.44], sides: 24, color: "#c9a25a", is: "paper" })
  b.box(0.2, 0.13, 0.16, { at: [-0.18, 1.06, 0.46], ...BRONZE, edge: 0.03 })
  // Its roof, in steps, and the word round it.
  b.round(0.96, 0.05, { at: [0, 2.23, 0], sides: 56, ...GOLD, edge: 0.02 })
  b.round(0.93, 0.27, { at: [0, 2.28, 0], sides: 56, ...JET, edge: 0.02 })
  write(b, "TICKETS", { size: 0.13, weight: 0.17, deep: 0.012, space: 0.36, round: 0.932, at: [0, 2.35, 0], color: "#ffdc8c", glow: 1.3 })
  b.round(0.97, 0.045, { at: [0, 2.55, 0], sides: 56, ...GOLD, edge: 0.02 })
  b.round(0.78, 0.11, { at: [0, 2.6, 0], sides: 48, color: "#0f6467", rough: 0.12, edge: 0.03 })
  b.round(0.58, 0.1, { at: [0, 2.71, 0], sides: 48, ...GOLD, edge: 0.03 })
  b.round(0.38, 0.1, { at: [0, 2.81, 0], sides: 40, color: "#0f6467", rough: 0.12, edge: 0.03 })
  b.lathe([[0.17, 2.91], [0.15, 2.98], [0.05, 3.03], [0.035, 3.2], [0.06, 3.25], [0.05, 3.31], [0.001, 3.34]], { sides: 24, ...GOLD })
})

// A poster in its case: brass, a lamp hidden over it, glass in front.
function posterCase(at, turn, index, [w, h] = [1.18, 1.77], lit = 1) {
  b.group({ at, turn }, () => {
    b.box(w + 0.26, h + 0.3, 0.05, { at: [0, -0.15, 0.0], ...JET })
    for (const [x, y, wide, high] of [[0, -0.13, w + 0.26, 0.09], [0, h + 0.04, w + 0.26, 0.12], [-w / 2 - 0.085, -0.04, 0.09, h + 0.08], [w / 2 + 0.085, -0.04, 0.09, h + 0.08]]) b.box(wide, high, 0.13, { at: [x, y, 0.05], ...BRASS, edge: 0.022 })
    for (const s of [-1, 1]) for (const y of [-0.12, h + 0.06]) b.box(0.15, 0.15, 0.15, { at: [s * (w / 2 + 0.08), y - 0.015, 0.05], ...GOLD, edge: 0.03 })
    if (lit === 1) fan(b, { at: [0, h + 0.16, 0.06], inner: 0.06, outer: 0.3, count: 9, high: 0.05, ...GOLD }) // (indoors its rays catch no light)
    b.box(w - 0.02, 0.018, 0.02, { at: [0, h + 0.015, 0.075], color: "#ffe2a4", glow: 2.2, edge: 0 })
  })
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  POSTERS.push({ at: [at[0] - (w / 2) * c + 0.05 * s, at[1], at[2] + (w / 2) * s + 0.05 * c], across: [w * c, 0, -w * s], up: [0, h, 0], index, lit })
}
const splay = Math.atan2(0.65, 3.4)
posterCase([-4.27, 0.98, -1.66], Math.PI / 2 - splay, 0)
posterCase([4.27, 0.98, -1.66], -Math.PI / 2 + splay, 2)
posterCase([-6.75, 1.02, 0.06], 0, 1)
posterCase([6.75, 1.02, 0.06], 0, 3)

// Velvet ropes, and an umbrella someone has left against the kiosk.
b.group({ at: [1.02, 0.02, 0.06], turn: [-0.1, 0.4, 0.2] }, () => {
  b.lathe([[0.004, 0], [0.007, 0.05], [0.02, 0.09], [0.034, 0.3], [0.045, 0.56], [0.03, 0.62], [0.008, 0.65]], { sides: 9, color: "#0d1a26", rough: 0.42, flat: true })
  b.lathe([[0.028, 0.2], [0.033, 0.21], [0.031, 0.23]], { sides: 9, ...GOLD })
  b.tube([[0, 0.62, 0], [0, 0.8, 0], [0.012, 0.86, 0], [0.045, 0.885, 0], [0.076, 0.86, 0], [0.08, 0.82, 0]], 0.011, { sides: 8, steps: 14, color: "#6b3514", rough: 0.25 })
})
const POSTS = [[-1.75, 1.35], [-1.75, 2.75], [1.75, 1.35], [1.75, 2.75]]
for (const [x, z] of POSTS) b.lathe([[0.16, 0], [0.16, 0.02], [0.13, 0.04], [0.035, 0.07], [0.024, 0.12], [0.024, 0.86], [0.04, 0.88], [0.04, 0.92], [0.024, 0.94], ...range(10, (k) => [0.0001 + 0.047 * Math.cos(-1 + k * 0.2856), 0.992 + 0.047 * Math.sin(-1 + k * 0.2856)])], { at: [x, 0, z], sides: 24, ...GOLD })
for (const x of [-1.75, 1.75]) b.tube(range(9, (k) => [x, 0.86 - 0.24 * Math.sin((k / 8) * Math.PI), 1.38 + (k / 8) * 1.34]), 0.026, { sides: 12, steps: 24, color: "#7a0413", rough: 0.8 })

// ---------------------------------------------------------------- the houses either side
function house(x0, x1, high, z, colour, seed, { board, blind, sells, sign }) {
  const roll = seeded(seed)
  const wide = x1 - x0
  b.box(wide, high, 7, { at: [(x0 + x1) / 2, 0, z - 3.5], color: colour, is: "brick", with: "#191512", rough: 0.7, edge: 0 })
  b.box(wide + 0.2, 0.34, 0.4, { at: [(x0 + x1) / 2, high - 0.3, z], color: "#3b3733", is: "concrete", rough: 0.6 })
  b.box(wide, 0.2, 0.22, { at: [(x0 + x1) / 2, 3.7, z], color: "#3b3733", is: "concrete", rough: 0.6 })
  const count = Math.floor(wide / 1.9)
  for (let floor = 0; floor < Math.floor((high - 4.3) / 3); floor++) {
    for (let k = 0; k < count; k++) {
      const [x, y] = [x0 + (wide / count) * (k + 0.5), 4.6 + floor * 3]
      const lit = roll() < 0.4
      b.box(1.1, 1.9, 0.06, { at: [x, y, z - 0.02], color: "#0b0c0d", rough: 0.1, edge: 0 })
      if (lit) {
        const warm = new THREE.Color(roll() < 0.6 ? "#d9871c" : "#c9a040")
        b.box(1.0, 1.8, 0.02, { at: [x, y + 0.05, z + 0.012], color: "#d9871c", glow: 0.3 + roll() * 0.22, paint: (px, py) => `#${warm.clone().multiplyScalar(Math.abs(px) > 0.27 ? 0.3 + 0.16 * Math.sin(px * 70) : 1.05 - 0.4 * (py / 1.8)).getHexString()}`, edge: 0 })
      }
      for (const dx of [-0.52, 0, 0.52]) b.box(0.05, 1.9, 0.08, { at: [x + dx, y, z + 0.02], color: "#1d1b19", rough: 0.5, edge: 0 })
      for (const dy of [0.02, 0.93, 1.85]) b.box(1.1, 0.05, 0.08, { at: [x, y + dy, z + 0.02], color: "#1d1b19", rough: 0.5, edge: 0 })
      b.box(1.34, 0.12, 0.24, { at: [x, y - 0.12, z + 0.04], color: "#4a453f", rough: 0.6, edge: 0 })
      b.box(1.34, 0.22, 0.1, { at: [x, y + 1.92, z + 0.02], color: "#4a453f", rough: 0.6, edge: 0 })
    }
  }
  // A shop at the street, shut for the night: a lamp left on over each pane, what it sells under
  // them, and a striped blind let down.
  const middle = (x0 + x1) / 2
  const bays = range(3, (k) => x0 + 0.3 + ((wide - 0.6) * (k + 0.5)) / 3)
  const lamp = (x, y) => bays.reduce((sum, at) => sum + Math.exp(-(((x - at) / 0.66) ** 2) - ((y - 2.35) / 1.05) ** 2), 0)
  const shade = (color, by) => `#${new THREE.Color(color).multiplyScalar(by).getHexString()}`
  b.box(wide - 0.5, 0.62, 0.2, { at: [middle, 3.0, z + 0.05], color: board, rough: 0.3 })
  if (sign) write(b, sign, { size: 0.27, weight: 0.17, deep: 0.02, space: 0.5, at: [middle, 3.17, z + 0.15], color: "#d9a13c", glow: 0.2 })
  sweep(b, [[x0 + 0.25, 3.62, z + 0.14], [x1 - 0.25, 3.62, z + 0.14]], bead(0.04, 0, 0, -0.5, 1, 5), { ...BRASS })
  b.box(wide - 0.5, 0.5, 0.16, { at: [middle, 0, z + 0.04], color: board, rough: 0.3 })
  b.box(wide - 0.6, 2.5, 0.04, { at: [middle, 0.5, z - 0.02], color: "#0a0b0c", rough: 0.08, edge: 0 })
  b.skin(range(7, (row) => range(34, (k) => [mix(x0 + 0.35, x1 - 0.35, k / 33), 0.52 + row * 0.41, z + 0.012])), { fine: 1, flip: true, color: "#e0a03c", glow: 0.5, paint: (x, y) => shade("#e0a03c", 0.03 + 0.62 * lamp(x, y)) })
  for (const y of [0.62, 1.42]) b.box(wide - 0.7, 0.035, y < 1 ? 0.42 : 0.2, { at: [middle, y - 0.035, z + (y < 1 ? 0.22 : 0.11)], color: "#1a0d06", rough: 0.5, edge: 0 })
  const ware = (x, y, color) => ({ color: shade(color, 0.1 + 0.9 * lamp(x, y)), glow: 0.34, edge: 0 })
  for (let x = x0 + 0.5; x < x1 - 0.5; ) {
    if (roll() < 0.14) { x += 0.12 + roll() * 0.25; continue }
    if (sells === "books") {
      const [thick, tall] = [0.03 + roll() * 0.04, 0.24 + roll() * 0.16]
      const color = ["#7d1220", "#0f4f50", "#b07d28", "#1d3154", "#5a3218", "#c2aa76"][Math.floor(roll() * 6)]
      b.box(thick, tall, 0.14, { at: [x + thick / 2, 1.42, z + 0.1], turn: [0, 0, roll() < 0.1 ? 0.16 : 0], ...ware(x, 1.6, color), rough: 0.6 })
      b.box(thick, 0.012, 0.145, { at: [x + thick / 2, 1.42 + tall * 0.8, z + 0.1], ...ware(x, 1.6, "#d9a43c") })
      x += thick + 0.004
    } else {
      const [r, tall] = [0.04 + roll() * 0.03, 0.2 + roll() * 0.18]
      b.lathe([[r, 0], [r, tall * 0.6], [r * 0.4, tall * 0.76], [r * 0.34, tall], [0.001, tall]], { at: [x + r, 1.42, z + 0.1], sides: 8, ...ware(x, 1.6, ["#8a4a0c", "#0d4a30", "#6a3208"][Math.floor(roll() * 3)]), rough: 0.12 })
      x += r * 2 + 0.025
    }
  }
  bays.forEach((at, bay) => {
    if (sells === "books") for (const [k, dx] of [[0, -0.52], [1, -0.06], [2, 0.44]]) {
      // The new ones, their covers to the street.
      const color = ["#8c1424", "#0d5558", "#c08a2a", "#23365c"][(bay * 3 + k) % 4]
      b.box(0.3, 0.42, 0.04, { at: [at + dx, 0.62, z + 0.3], turn: [-0.14, 0, 0], ...ware(at + dx, 1.5, color), rough: 0.4 })
      b.box(0.2, 0.05, 0.008, { at: [at + dx, 0.9, z + 0.296], turn: [-0.14, 0, 0], ...ware(at + dx, 1.5, "#ecc873") })
      b.round(0.055, 0.008, { at: [at + dx, 0.77, z + 0.31], turn: [Math.PI / 2 - 0.14, 0, 0], sides: 16, ...ware(at + dx, 1.5, "#ecc873") })
    }
    else {
      // The globes of coloured water that say a chemist's from across the street.
      const color = ["#c8101f", "#0a9450", "#e08a08"][bay]
      b.lathe([[0.12, 0], [0.12, 0.03], [0.05, 0.06], [0.04, 0.12], [0.1, 0.15], [0.19, 0.27], [0.21, 0.37], [0.17, 0.5], [0.07, 0.61], [0.05, 0.72], [0.07, 0.74], [0.035, 0.78], [0.065, 0.85], [0.035, 0.93], [0.001, 0.96]], { at: [at, 0.62, z + 0.28], sides: 26, color, glow: 0.8, rough: 0.05, paint: (x, y) => (y < 0.14 || y > 0.6 ? "#3a2408" : shade(color, 0.3 + 0.9 * Math.exp(-(((y - 0.36) / 0.13) ** 2)))) })
    }
  })
  for (let k = 0; k <= 3; k++) b.box(0.09, 2.55, 0.14, { at: [x0 + 0.3 + ((wide - 0.6) * k) / 3, 0.48, z + 0.04], color: board, rough: 0.3 })
  const stripes = 2 * Math.round((wide - 0.4) / 0.52) + 1
  const each = (wide - 0.4) / stripes
  for (let k = 0; k < stripes; k++) {
    const cloth = { color: k % 2 ? "#a08c62" : blind, is: "linen", rough: 0.9, edge: 0 }
    const x = x0 + 0.2 + each * (k + 0.5)
    b.box(each, 0.016, 1.02, { at: [x, 2.8, z + 0.6], turn: [0.42, 0, 0], ...cloth })
    b.extrude([[-each / 2, 0], [each / 2, 0], ...range(7, (j) => [Math.cos((j / 6) * Math.PI) * (each / 2), 0.09 + Math.sin((j / 6) * Math.PI) * 0.07])], 0.012, { at: [x, 2.6, z + 1.065], turn: [Math.PI / 2, 0, 0], ...cloth })
  }
}
house(-16.6, -9.35, 10.6, -0.35, "#3a221b", 3, { board: "#12332a", blind: "#0c3a2c", sells: "books", sign: "BOOKS" })
house(9.35, 16.2, 11.8, -0.2, "#33261f", 8, { board: "#1c2438", blind: "#4a0a14", sells: "cures", sign: "CHEMIST" })
house(-25, -16.7, 8.4, 0.1, "#2c2422", 5, { board: "#3a2411", blind: "#4a0a14", sells: "cures" })
house(16.4, 25, 9.4, 0.0, "#2e211e", 6, { board: "#2b1016", blind: "#0c3a2c", sells: "books" })
// Their undersides, for the pavement: seen in it from below they would be open to the sky.
for (const [x, z, wide, deep] of [[-17.7, -4.4, 16.7, 8], [17.7, -4.4, 16.7, 8], [-6.8, -2.1, 4.4, 4], [6.8, -2.1, 4.4, 4], [0, -8.2, 19, 8]]) b.slab(wide, deep, { at: [x, 0.004, z], turn: [Math.PI, 0, 0], color: "#050505", rough: 1 })

// Two lamps at the kerb.
for (const x of [-8.3, 8.3]) b.group({ at: [x, 0, 4.55] }, () => {
  b.lathe([[0.2, 0], [0.2, 0.12], [0.15, 0.2], [0.13, 0.62], [0.09, 0.72], [0.06, 0.9], [0.048, 2.4], [0.07, 2.44], [0.048, 2.5], [0.042, 3.36], [0.09, 3.42], [0.1, 3.5], [0.001, 3.5]], { sides: 20, ...IRON })
  b.lathe(range(13, (k) => [Math.max(0.001, Math.sin((k / 12) * Math.PI) * 0.2), 3.69 - Math.cos((k / 12) * Math.PI) * 0.2]), { sides: 28, color: "#ffe3b4", glow: 2.1, rough: 0.3 })
  b.lathe([[0.1, 3.88], [0.05, 3.94], [0.02, 4.06], [0.001, 4.08]], { sides: 16, ...IRON })
})

// ---------------------------------------------------------------- the hall
// Six bays, each an arch a little wider than the last, from the stage to the doors. The light of
// each cove lies hidden behind the lip of the one before it.
export const HALL = { back: -9, wall: -31.2, centre: -38, seat: 0.56, row: 0.98 }
export const BAY = 3.7
export const ARCHES = range(6, (i) => ({ z: HALL.wall + i * BAY, half: 7.5 + i * 0.52, spring: 3.7 + i * 0.12, top: 9.3 + i * 0.4 }))
export const OPEN = { half: 5.4, spring: 2.7, top: 7.7 } // the opening of the stage
export const SCREEN = { at: [0, 3.72, -33.7], half: [4.16, 3.03] }
export const PORT = [0, 6.45, -8.7] // where the beam leaves the projection room
export const STAGE = 0.14
const drop = (r) => -0.045 * (28.4 - Math.min(28.4, Math.max(9, r)))
export const floorAt = (x, z) => drop(Math.hypot(x, z - HALL.centre))

// The floor, one carpet from wall to wall (its pattern is drawn in Palace.js).
b.skin(range(24, (k) => mix(-8.4, -30.8, k / 23)).map((z) => range(19, (j) => mix(-10.6, 10.6, j / 18)).map((x) => [x, floorAt(x, z), z])), { fine: 1, flip: true, color: "#5e0815", is: "carpet", size: 0.5, sheen: 0.12 })
// The shell that keeps the evening out: drawn, but never seen.
const SHELL = { color: "#7a5a2c", rough: 0.9, edge: 0 }
for (const side of [-1, 1]) b.box(0.6, 13.4, 28, { at: [side * 11.3, -1.4, -22.2], ...SHELL })
b.box(23, 0.5, 28, { at: [0, 12, -22.2], ...SHELL })
b.box(23, 0.4, 28, { at: [0, -1.75, -22.2], ...SHELL })
b.wall([-11.4, HALL.back + 0.3], [11.4, HALL.back + 0.3], 5.9, { base: -1.4, thick: 0.5, openings: [{ at: 13.3, width: 2.02, sill: 1.36, head: 4.1 }], color: "#4a0a14", rough: 0.6 })
// Over the doors, the two openings of the projection room: one for the light, one to look through.
export const SIGHT = { from: 0.45, to: 2.3, low: 5.82, high: 7.04 }
const openings = (start, base) => [{ at: -0.2 - start, width: 0.4, sill: 6.27 - base, head: 6.67 - base }, { at: SIGHT.from - start, width: SIGHT.to - SIGHT.from, sill: SIGHT.low - base, head: SIGHT.high - base }]
b.wall([-11.4, HALL.back + 0.3], [11.4, HALL.back + 0.3], 7.5, { base: 4.5, thick: 0.5, openings: openings(-11.4, 4.5), color: "#1c1310", is: "brick", with: "#0e0b0a", rough: 0.7 })
b.box(23, 13.4, 0.5, { at: [0, -1.4, -36], color: "#050505", rough: 1, edge: 0 })

// ---------------------------------------------------------------- the stage and its gilded frame
const FACE = HALL.wall
// The wall the frame stands on, with the opening cut in it.
b.group({ at: [0, 0, FACE - 0.42], turn: [Math.PI / 2, 0, 0] }, () => {
  const round = (line) => line.map(([x, y]) => [x, -y])
  b.extrude(round([[11, -1.4], [11, 12], [-11, 12], [-11, -1.4]]), 0.4, { holes: [round(archLine(OPEN, 0, { out: 0.03, foot: -1.3 }).reverse())], color: "#06333a", rough: 0.5, edge: 0 })
})
const arched = (out, section, part) => sweep(b, archLine(OPEN, FACE, { out, foot: -0.86 }), section, { up: [0, 0, 1], ...part })
// From the opening outward: a hollow, steps, a roll, a band of rays, a roll.
arched(0, [[0.0, -0.6], [0.0, 0.1]].reverse(), { ...LEAF, rough: 0.55 })
arched(0, [[0.34, 0.34], [0.34, 0.26], [0.24, 0.26], [0.24, 0.18], [0.13, 0.18], [0.13, 0.1], [0, 0.1]], { ...GOLD })
arched(0, bead(0.075, 0.42, 0.33, -0.4, 1.4, 10), { ...GOLD })
arched(0, bead(0.03, 0.055, 0.12, -0.2, 1.2, 6), { ...GOLD })
arched(0, bead(0.05, 1.42, 0.04, -0.5, 1.5, 8), { ...GOLD })
{
  const [near, far] = [0.52, 1.36]
  const count = 58
  const [inner, outer] = [spanOf(OPEN, near, count * 3), spanOf(OPEN, far, count * 3)]
  // Even steps along the arch, not along its angle.
  const lengths = inner.map((_, k) => (k ? Math.hypot(inner[k][0] - inner[k - 1][0], inner[k][1] - inner[k - 1][1]) : 0))
  const total = lengths.reduce((sum, one) => sum + one, 0)
  const at = (line, u) => {
    let left = u * total
    let k = 1
    while (k < lengths.length - 1 && left > lengths[k]) left -= lengths[k++]
    const share = Math.min(1, left / lengths[k])
    return [mix(line[k - 1][0], line[k][0], share), mix(line[k - 1][1], line[k][1], share)]
  }
  for (let k = 0; k < count; k++) {
    const [a, c] = [(k + 0.07) / count, (k + 0.93) / count]
    const long = k % 2 ? 1 : 0.72
    const reach = (u) => {
      const [p, q] = [at(inner, u), at(outer, u)]
      return [mix(p[0], q[0], long), mix(p[1], q[1], long), FACE]
    }
    ray(b, [[...at(inner, a), FACE], [...at(inner, c), FACE]], [reach(a), reach(c)], k % 2 ? 0.17 : 0.1, { front: [0, 0, 1], ...LEAF })
  }
}
// Gold pipes either side of it, a fan at the head of each group.
for (const side of [-1, 1]) {
  for (let k = 0; k < 6; k++) pipe(b, 0.066, 2.9 + 0.55 * Math.sin((k / 5) * Math.PI), { at: [side * (OPEN.half + 0.6 + k * 0.145), -0.86, FACE + 0.02], ...GOLD, sides: 12 })
  fan(b, { at: [side * (OPEN.half + 0.96), 2.62, FACE + 0.08], inner: 0.1, outer: 0.52, count: 9, high: 0.09, ...GOLD })
}
// A great sun over the middle of the arch.
fan(b, { at: [0, OPEN.top + 0.36, FACE + 0.22], inner: 0.3, outer: 1.18, count: 17, high: 0.16, ...GOLD })
b.extrude(wedge(0, 0.27, 0, Math.PI, 20), 0.2, { at: [0, OPEN.top + 0.36, FACE + 0.14], turn: [-Math.PI / 2, 0, 0], ...GOLD, edge: 0.03 })

// Swags of the same velvet hung along the head of the opening, gold fringe along each.
{
  const line = spanOf(OPEN, -0.02, 400)
  const lengths = [0]
  line.forEach(([x, y], k) => k && lengths.push(lengths[k - 1] + Math.hypot(x - line[k - 1][0], y - line[k - 1][1])))
  const at = (u) => line[lengths.findIndex((long) => long >= u * lengths[400] - 0.0001)]
  const count = 9
  const [from, to] = [0.13, 0.87]
  for (let k = 0; k < count; k++) {
    const [u0, u1] = [mix(from, to, k / count), mix(from, to, (k + 1) / count)]
    const row = (r) => range(17, (j) => {
      const u = j / 16
      const [x, y] = at(mix(u0, u1, u))
      const hang = 4 * u * (1 - u)
      const down = 0.03 + 0.97 * r + (r > 1 ? 0.06 : 0)
      return [x, y - hang * down * 0.92 - (1 - hang) * 0.05 * r, FACE - 0.3 + 0.16 * hang * Math.sin(Math.min(1, r) * 2.4) + 0.035 * Math.sin(r * 17) * hang]
    })
    b.skin(range(15, (r) => row(r / 14)), { fine: 1, flip: true, ...VELVET })
    b.skin([row(1), row(1.09)], { fine: 1, flip: true, color: "#c08a2c", rough: 0.5 })
    b.skin([row(0.965).map(([x, y, z]) => [x, y, z + 0.012]), row(1).map(([x, y, z]) => [x, y, z + 0.014])], { fine: 1, flip: true, ...GOLD })
  }
  for (let k = 0; k <= count; k++) {
    const [x, y] = at(mix(from, to, k / count))
    b.group({ at: [x, y - 0.03, FACE - 0.2] }, () => {
      b.ball(0.075, { at: [0, 0, 0], detail: 2, ...GOLD })
      b.lathe([[0.012, 0], [0.05, -0.06], [0.055, -0.12], [0.03, -0.16], [0.062, -0.2], [0.075, -0.52], [0.001, -0.52]].reverse(), { at: [0, -0.04, 0], sides: 12, ...LEAF })
    })
  }
}

// The stage: dark boards, a gilded front that swells toward the hall.
const APRON = range(25, (k) => {
  const x = mix(-7.3, 7.3, k / 24)
  return [x, 0, FACE + 0.3 + 1.55 * (1 - (x / 7.3) ** 2)]
})
b.extrude([...APRON.map(([x, , z]) => [x, z]), [7.3, -35.8], [-7.3, -35.8]], 0.1, { at: [0, STAGE - 0.1, 0], color: "#2a130b", is: "planks", rough: 0.2, bump: 0.4 })
sweep(b, APRON, [[-0.06, -1.3], [-0.06, STAGE - 0.22], [0.0, STAGE - 0.22], [0.05, STAGE - 0.16], [0.05, STAGE - 0.02], [-0.02, STAGE + 0.005]], { ...LACQUER })
sweep(b, APRON, bead(0.035, 0.05, STAGE - 0.03, -0.5, 1, 6), { ...GOLD })
sweep(b, APRON, bead(0.025, -0.05, STAGE - 0.27, -0.5, 1, 6), { ...GOLD })
for (let k = 0; k < 74; k++) {
  const x = -7.1 + k * (14.2 / 73)
  const z = FACE + 0.3 + 1.55 * (1 - (x / 7.3) ** 2)
  pipe(b, 0.062, 0.62 + STAGE, { at: [x, -0.95, z - 0.03], ...(k % 2 ? LEAF : { color: "#6d0d1a", rough: 0.24 }), sides: 8 })
}
// The footlights: a shell over each lamp, open to the curtain.
export const FEET = range(15, (k) => {
  const x = -5.6 + k * 0.8
  return [x, STAGE, FACE + 0.1 + 1.55 * (1 - (x / 7.3) ** 2)]
})
for (const at of FEET) {
  const rows = range(7, (i) => range(9, (j) => {
    const [a, c] = [(i / 6) * (Math.PI / 2), (j / 8) * Math.PI]
    const r = 0.15 * (1 - 0.05 * Math.abs(Math.sin(c * 4)))
    return [at[0] + Math.cos(c) * Math.cos(a) * r, at[1] + Math.sin(a) * r * 1.05, at[2] + Math.sin(c) * Math.cos(a) * r]
  }))
  b.skin(rows, { fine: 1, thick: 0.008, ...GOLD, flip: true })
}

// ---------------------------------------------------------------- what the coves come to
// The coves themselves, and the seats, are the page's own (hall.js): their lamps go down one after
// another. Here is only their light, hidden behind them, for the light that comes off things.
for (const arch of ARCHES) for (const [from, to] of [[0.05, 0.5], [0.9, 1.3]]) sweep(b, archLine(arch, 0, { out: 0.3, foot: 0.8, steps: 24 }), [[0, arch.z + from], [0, arch.z + to]], { up: [0, 0, 1], color: "#ffe2bc", glow: 4.5 })

// ---------------------------------------------------------------- the seats
// Rows of arcs round a point behind the screen, in two blocks with a way across between them.
export const ROWS = [...range(8, (k) => 10.4 + k * HALL.row), ...range(8, (k) => 19.95 + k * HALL.row)]
const AISLE = 0.212 // the sine of the angle the two aisles run at
const halfAt = (z) => {
  const i = Math.min(5, Math.max(0, Math.floor((z - HALL.wall) / BAY)))
  return ARCHES[i].half
}
export const SEATS = []
export const ENDS = []
const NEAR = [5, 6, 7, 13, 14] // the rows the ride stops behind, and of three more what a phone sees
const isNear = (row, angle) => NEAR.includes(row) || (row > 8 && row < 12 && Math.abs(angle) < 0.045)
ROWS.forEach((r, row) => {
  const pitch = HALL.seat / r
  const aisle = Math.asin(AISLE)
  const gap = 0.6 / r
  const place = (angle, extra = {}) => ({ at: [Math.sin(angle) * r, drop(r), HALL.centre + Math.cos(angle) * r], turn: angle, near: isNear(row, angle), ...extra })
  const middle = 2 * Math.floor((aisle - gap) / pitch)
  for (let k = 0; k < middle; k++) SEATS.push(place((k - (middle - 1) / 2) * pitch))
  ENDS.push(place((middle / 2) * pitch, { side: 1 }), place((-middle / 2) * pitch, { side: -1 }))
  for (const side of [-1, 1]) {
    let angle = aisle + gap + pitch / 2
    ENDS.push(place(side * (aisle + gap), { side: -side }))
    for (; ; angle += pitch) {
      const [x, z] = [Math.sin(angle) * r, HALL.centre + Math.cos(angle) * r]
      if (x + 0.3 > halfAt(z) - 0.95) break
      SEATS.push(place(side * angle))
    }
  }
})
// What the light finds where the seats stand: their backs, a row at a time, inside the seats drawn.
for (const r of ROWS) for (const [from, to] of [[-0.56, -0.25], [-0.17, 0.17], [0.25, 0.56]]) {
  const line = range(9, (k) => mix(from, to, k / 8)).map((angle) => [Math.sin(angle) * (r - 0.05), drop(r), HALL.centre + Math.cos(angle) * (r - 0.05)]).filter(([x, , z]) => Math.abs(x) < halfAt(z) - 1)
  if (line.length > 1) sweep(b, line, [[0.02, 0.3], [0.02, 0.8], [-0.02, 0.8], [-0.02, 0.3]], { color: "#5a0a16", rough: 1 })
}

// ---------------------------------------------------------------- through the doors
// The way from the street into the hall: carpet, gold flutes, a lit ceiling.
b.box(3.4, 0.1, 5.4, { at: [2.91, -0.1, -6.3], color: "#5e0815", is: "carpet", size: 0.5, sheen: 0.12, edge: 0 })
for (const side of [-1, 1]) {
  b.box(0.5, 3.4, 5, { at: [2.91 + side * 1.45, 0, -6.2], ...LACQUER, edge: 0 })
  b.box(0.06, 0.9, 4.9, { at: [2.91 + side * 1.18, 0, -6.2], ...WALNUT })
  b.box(0.1, 0.05, 4.9, { at: [2.91 + side * 1.17, 0.9, -6.2], ...GOLD })
  for (let k = 0; k < 23; k++) pipe(b, 0.07, 1.75, { at: [2.91 + side * 1.2, 0.95, -4.19 - k * 0.19], ...(k % 6 === 2 ? GOLD : { color: "#7a0d1b", rough: 0.24 }), sides: 10 })
}
b.box(2.4, 0.4, 5, { at: [2.91, 3.0, -6.2], color: "#a97b3a", rough: 0.6, edge: 0 })
b.box(1.5, 0.04, 4.2, { at: [2.91, 2.98, -6.2], color: "#ffd06a", glow: 0.7, edge: 0 })
b.box(0.03, 0.03, 4.2, { at: [2.91, 2.955, -6.2], ...BRASS, edge: 0 })
for (let k = 0; k < 7; k++) for (const side of [-1, 1]) b.box(0.94, 0.03, 0.03, { at: [2.91 + side * 0.375, 2.955, -4.5 - k * 0.56], turn: [0, side * -0.64, 0], ...BRASS, edge: 0 })
b.box(2.02, 0.012, 0.07, { at: [2.91, -0.004, -8.7], ...BRASS, edge: 0 })
for (const side of [-1, 1]) sweep(b, [[2.91 + side * 0.8, 2.95, -4.0], [2.91 + side * 0.8, 2.95, -8.4]], bead(0.07, 0, 0, 0, 2, 8), { ...GOLD })

// ---------------------------------------------------------------- the projection room
// Up over the doors: one machine, its light going out through the wall, and a window beside it.
const LOFT = 4.86 // its floor
const ENAMEL = { color: "#5c0712", is: "painted", size: 0.5, rough: 0.2, bump: 0.3 }
const BLACK_ENAMEL = { color: "#0a0c0d", is: "painted", size: 0.5, rough: 0.24, bump: 0.3 }
const PAINTED = { color: "#0d4245", is: "brick", with: "#0a3639", rough: 0.32, bump: 0.35, vary: 0.3 } // brick under gloss paint
b.box(6.8, 0.1, 4, { at: [0, LOFT - 0.1, -6.5], color: "#101314", rough: 0.16, edge: 0 }) // (laid in squares: lit.js)
b.box(6.8, 0.2, 4, { at: [0, 8.06, -6.5], color: "#16201f", rough: 0.8, edge: 0 })
for (const side of [-1, 1]) b.box(0.2, 3.3, 4, { at: [side * 3.4, LOFT, -6.5], ...PAINTED, edge: 0 })
b.wall([-3.3, -8.38], [3.3, -8.38], 3.2, { base: LOFT, thick: 0.12, openings: openings(-3.3, LOFT), ...PAINTED })
b.box(6.6, 0.14, 0.03, { at: [0, LOFT, -8.31], ...WALNUT, edge: 0.006 })
b.box(6.6, 0.06, 0.05, { at: [0, LOFT + 0.82, -8.31], ...WALNUT, edge: 0.01 })
// Frames of brass round both, a sill of walnut, and the iron shutters that drop if a film takes fire.
for (const [x0, x1, y0, y1] of [[-0.2, 0.2, 6.27, 6.67], [SIGHT.from, SIGHT.to, SIGHT.low, SIGHT.high]]) {
  const [wide, high, middle] = [x1 - x0, y1 - y0, (x0 + x1) / 2]
  for (const y of [y0 - 0.06, y1]) b.box(wide + 0.12, 0.07, 0.05, { at: [middle, y, -8.3], ...GOLD, edge: 0.012 })
  for (const x of [x0 - 0.03, x1 + 0.03]) b.box(0.06, high, 0.05, { at: [x, y0, -8.3], ...GOLD, edge: 0.012 })
  for (const x of [x0 - 0.09, x1 + 0.09]) b.box(0.03, 0.96, 0.04, { at: [x, y0 - 0.06 + high, -8.3], ...IRON, edge: 0.004 })
  b.box(wide + 0.14, Math.min(0.34, high * 0.7), 0.014, { at: [middle, y1 + 0.42, -8.295], ...IRON, edge: 0.004 })
  b.box(0.12, 0.022, 0.03, { at: [middle, y1 + 0.46, -8.28], ...BRASS, edge: 0.006 })
}
b.box(SIGHT.to - SIGHT.from + 0.02, 0.03, 0.66, { at: [(SIGHT.from + SIGHT.to) / 2, SIGHT.low - 0.025, -8.62], ...WALNUT, color: "#6e3416", edge: 0.01 })

// A reel: two plates with round windows in them, and the film wound between. Its axle is z.
export function reel(c, { r = 0.33, pack = 0.24, at = [0, 0, 0], turn = 0 } = {}) {
  const ring = (radius, count, [x, y] = [0, 0], back = 1) => range(count, (k) => [x + Math.cos((k / count) * TAU * back) * radius, y + Math.sin((k / count) * TAU * back) * radius])
  c.group({ at, turn }, () => {
    for (const z of [-0.024, 0.021]) c.extrude(ring(r, 40), 0.003, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], holes: range(5, (k) => ring(r * 0.2, 14, [Math.cos((k / 5) * TAU) * r * 0.58, Math.sin((k / 5) * TAU) * r * 0.58], -1)), color: "#a39d8c", rough: 0.36 })
    c.lathe([[0.05, -0.019], [pack, -0.019], [pack, 0.019], [0.05, 0.019]], { turn: [Math.PI / 2, 0, 0], sides: 36, color: "#1c0d07", rough: 0.2, dark: 0.5 })
    c.lathe([[0.001, -0.034], [0.045, -0.034], [0.05, -0.028], [0.05, 0.028], [0.045, 0.034], [0.001, 0.034]], { turn: [Math.PI / 2, 0, 0], sides: 18, ...BRASS })
  })
}
// The machine. It is built along its own axis, from the front of the lens at 0 back to the lamphouse,
// and stands tilted down at the screen.
export const MACHINE = { at: [0, 6.505, -8.2], turn: [-0.1087, 0, 0] }
export const REELS = [[0.03, 0.72, 0.5], [0.03, -0.72, 0.52]] // the middle of each drum
const ahead = (profile, at, part) => b.lathe(profile, { at, turn: [Math.PI / 2, 0, 0], ...part })
const aside = (profile, at, part) => b.lathe(profile, { at, turn: [0, 0, -Math.PI / 2], ...part })
b.group(MACHINE, () => {
  ahead([[0.05, 0.03], [0.062, 0.02], [0.066, 0], [0.08, 0], [0.082, 0.04], [0.07, 0.05], [0.07, 0.12], [0.084, 0.125], [0.084, 0.17], [0.07, 0.175], [0.066, 0.3], [0.11, 0.31], [0.11, 0.35]], [0, 0, 0], { ...GOLD, sides: 36 })
  // Its head: a closed back, and an open side where the film runs.
  b.box(0.15, 0.54, 0.36, { at: [-0.085, -0.25, 0.52], ...ENAMEL, edge: 0.022 })
  b.box(0.012, 0.48, 0.31, { at: [-0.004, -0.22, 0.52], color: "#b7a77c", rough: 0.3 })
  for (const y of [-0.25, 0.255]) b.box(0.14, 0.034, 0.36, { at: [0.06, y, 0.52], ...ENAMEL })
  for (const z of [0.356, 0.684]) b.box(0.14, 0.54, 0.032, { at: [0.06, -0.25, z], ...ENAMEL })
  for (const y of [-0.24, 0.266]) b.box(0.01, 0.012, 0.35, { at: [0.131, y, 0.52], ...GOLD, edge: 0 })
  for (const z of [0.356, 0.684]) b.box(0.01, 0.51, 0.012, { at: [0.131, -0.236, z], ...GOLD, edge: 0 })
  for (const [y, z, r] of [[0.15, 0.53, 0.042], [-0.14, 0.53, 0.042], [0.2, 0.44, 0.018], [0.05, 0.6, 0.018], [-0.05, 0.6, 0.018], [-0.2, 0.45, 0.018]]) {
    aside([[0.0001, 0], [r, 0], [r, 0.012], [r * 0.8, 0.014], [r * 0.8, 0.044], [r, 0.046], [r, 0.058], [r * 0.4, 0.062], [0.0001, 0.062]], [0.01, y, z], { ...NICKEL, sides: 20 })
  }
  b.box(0.06, 0.2, 0.026, { at: [0.035, -0.1, 0.398], ...NICKEL, edge: 0.004 })
  const run = [[0.42, 0.5], [0.2, 0.488], [0.16, 0.484], [0.1, 0.49], [0.13, 0.42], [0.09, 0.415], [0, 0.415], [-0.09, 0.415], [-0.14, 0.43], [-0.1, 0.49], [-0.15, 0.484], [-0.2, 0.49], [-0.42, 0.52]]
  b.skin([0.03, 0.064].map((x) => run.map(([y, z]) => [x, y, z])), { fine: [1, 3], thick: 0.0015, color: "#3a1a0a", rough: 0.14 })
  // The drums the film comes from and goes to.
  for (const [x, y, z] of REELS) {
    aside([[0.0001, 0], [0.36, 0], [0.374, 0.014], [0.374, 0.105], [0.362, 0.11], [0.35, 0.105], [0.35, 0.014], [0.0001, 0.012]], [x - 0.055, y, z], { ...ENAMEL, sides: 48 })
    aside([[0.35, 0.1], [0.356, 0.114], [0.37, 0.114], [0.378, 0.1]], [x - 0.055, y, z], { ...GOLD, sides: 48 })
    b.box(0.1, 0.13, 0.12, { at: [0.0, y > 0 ? 0.27 : -0.38, 0.5], ...BLACK_ENAMEL })
  }
  // The house of the arc: domed, bound in nickel, its door in the side with a grille and a dark glass.
  const loaf = (by) => [[-0.27 * by, 0.3 * by], [0.27 * by, 0.3 * by], ...range(13, (k) => [Math.cos((k / 12) * Math.PI) * 0.27 * by, -(0.18 + Math.sin((k / 12) * Math.PI) * 0.22) * by])]
  b.extrude(loaf(1), 0.86, { at: [0, 0, 0.98], turn: [Math.PI / 2, 0, 0], ...ENAMEL, edge: 0.03 })
  for (const z of [1.02, 1.76]) b.extrude(loaf(1.03), 0.034, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], ...NICKEL, edge: 0.01 })
  ahead([[0.095, 0], [0.1, 0.02], [0.16, 0.2], [0.2, 0.3]], [0, 0, 0.69], { ...NICKEL, sides: 32 })
  b.box(0.02, 0.42, 0.6, { at: [0.272, -0.24, 1.41], ...BLACK_ENAMEL, edge: 0.008 })
  for (const y of [-0.235, 0.17]) b.box(0.01, 0.01, 0.58, { at: [0.284, y, 1.41], ...GOLD, edge: 0 })
  for (const z of [1.12, 1.7]) b.box(0.01, 0.415, 0.01, { at: [0.284, -0.235, z], ...GOLD, edge: 0 })
  for (let k = 0; k < 8; k++) b.box(0.03, 0.007, 0.26, { at: [0.294, -0.2 + k * 0.036, 1.29], turn: [0, 0, -0.6], ...NICKEL, edge: 0 })
  aside([[0.034, 0], [0.056, 0], [0.056, 0.014], [0.046, 0.024], [0.034, 0.02]], [0.28, 0.02, 1.56], { ...BRASS, sides: 28 })
  fan(b, { at: [0.284, -0.2, 1.56], turn: Math.PI / 2, inner: 0.022, outer: 0.115, count: 9, high: 0.01, ...GOLD })
  b.tube([[0.285, -0.12, 1.68], [0.33, -0.12, 1.68], [0.33, 0.06, 1.68], [0.285, 0.06, 1.68]], 0.009, { sides: 8, steps: 14, ...BRASS })
  // Behind it, what the arc is trimmed with, and a dial.
  for (const [x, y] of [[-0.12, -0.12], [0, -0.17], [0.12, -0.12]]) ahead([[0.009, 0], [0.009, 0.08], [0.028, 0.084], [0.032, 0.1], [0.028, 0.118], [0.0001, 0.12]], [x, y, 1.84], { ...BRASS, sides: 18 })
  ahead([[0.076, 0.008], [0.0001, 0.008]], [0, 0.1, 1.845], { color: "#e6d4a4", rough: 0.4, sides: 28 })
  ahead([[0.074, 0], [0.088, 0], [0.088, 0.016], [0.074, 0.02]], [0, 0.1, 1.84], { ...BRASS, sides: 28 })
  b.box(0.006, 0.06, 0.004, { at: [0.012, 0.09, 1.856], turn: [0, 0, -0.6], color: "#8c0f18", edge: 0 })
  // What carries it all, the motor and its belt.
  for (const x of [-0.16, 0.16]) b.box(0.06, 0.07, 1.6, { at: [x, -0.38, 1.05], ...BLACK_ENAMEL })
  b.box(0.42, 0.04, 0.62, { at: [0, -0.42, 1.18], ...BLACK_ENAMEL })
  aside([[0.0001, 0], [0.11, 0], [0.118, 0.008], [0.118, 0.028], [0.11, 0.036], [0.1, 0.03], [0.0001, 0.03]], [0.15, -0.06, 0.81], { ...NICKEL, sides: 36 })
  ahead([[0.0001, 0], [0.075, 0], [0.085, 0.012], [0.085, 0.2], [0.075, 0.212], [0.0001, 0.212]], [0.24, -0.22, 0.78], { ...BLACK_ENAMEL, sides: 24 })
  for (const z of [0.79, 0.965]) ahead([[0.086, 0], [0.09, 0.003], [0.09, 0.015], [0.086, 0.018]], [0.24, -0.22, z], { ...BRASS, sides: 24 })
})
// Its foot, upright on the floor, with the wheel that raises it; and the pipe that takes the smoke of
// the arc out through the roof.
b.lathe([[0.4, 0], [0.4, 0.05], [0.33, 0.09], [0.31, 0.16], [0.18, 0.24], [0.13, 0.42], [0.115, 1.0], [0.16, 1.14], [0.18, 1.3], [0.001, 1.3]], { at: [0, LOFT, -7.02], sides: 36, ...BLACK_ENAMEL })
for (const [r, y] of [[0.402, 0.045], [0.314, 0.155], [0.118, 0.98]]) b.lathe([[r, -0.008], [r + 0.008, 0], [r, 0.008]], { at: [0, LOFT + y, -7.02], sides: 36, ...GOLD })
aside([[0.15, 0], [0.165, 0.008], [0.17, 0.018], [0.165, 0.028], [0.15, 0.036], [0.146, 0.018], [0.15, 0]], [0.24, LOFT + 0.72, -7.02], { ...NICKEL, sides: 32 })
for (let k = 0; k < 3; k++) b.box(0.014, 0.3, 0.018, { at: [0.258, LOFT + 0.72 - 0.15 * Math.cos((k / 3) * Math.PI), -7.02 - 0.15 * Math.sin((k / 3) * Math.PI)], turn: [(k / 3) * Math.PI, 0, 0], ...NICKEL, edge: 0 })
aside([[0.02, 0], [0.02, 0.15], [0.034, 0.155], [0.03, 0.18], [0.001, 0.182]], [0.1, LOFT + 0.72, -7.02], { ...BRASS, sides: 16 })
b.lathe([[0.16, 0], [0.15, 0.03], [0.1, 0.07], [0.085, 0.12], [0.085, 1.2]], { at: [0, 7.0, -6.83], sides: 28, color: "#6d7275", is: "brushed", rough: 0.36 })
for (const y of [7.32, 7.66]) b.lathe([[0.086, 0], [0.098, 0.004], [0.098, 0.03], [0.086, 0.034]], { at: [0, y, -6.83], sides: 28, ...BRASS })
b.tube([[-0.12, 6.2, -6.6], [-0.2, 5.7, -6.5], [-0.3, 5.0, -6.4], [-0.7, 4.89, -6.5], [-1.6, 4.89, -7.2], [-2.4, 4.89, -8.2]], 0.016, { sides: 7, steps: 40, color: "#0a0a0a", rough: 0.5 })

// The bench the reels are wound back on, tins of film, a lamp, and the poster of tonight's picture.
b.box(1.9, 0.05, 0.62, { at: [-2.33, LOFT + 0.86, -8.0], ...WALNUT })
b.box(1.8, 0.86, 0.54, { at: [-2.33, LOFT, -8.02], color: "#0d2a2c", rough: 0.4 })
for (let k = 0; k < 3; k++) for (let row = 0; row < 3; row++) {
  b.box(0.56, 0.24, 0.02, { at: [-2.92 + k * 0.59, LOFT + 0.06 + row * 0.265, -7.745], color: "#12393b", rough: 0.36, edge: 0.006 })
  b.box(0.12, 0.018, 0.03, { at: [-2.92 + k * 0.59, LOFT + 0.18 + row * 0.265, -7.72], ...BRASS, edge: 0.005 })
}
const TOP = LOFT + 0.91
for (const [x, pack] of [[-2.86, 0.13], [-1.9, 0.08]]) {
  b.lathe([[0.075, 0], [0.075, 0.015], [0.03, 0.03], [0.022, 0.29], [0.03, 0.3], [0.001, 0.31]], { at: [x, TOP, -8.06], sides: 18, ...IRON })
  reel(b, { r: 0.21, pack, at: [x, TOP + 0.27, -7.98] })
  b.tube([[x, TOP + 0.27, -7.94], [x, TOP + 0.27, -7.9], [x + 0.05, TOP + 0.2, -7.89], [x + 0.05, TOP + 0.2, -7.83]], 0.008, { sides: 7, steps: 12, ...NICKEL })
}
const TINS = [["#a9adb0", 1], ["#b98f3c", 1], ["#0f5a5c", 0], ["#8c1222", 0], ["#8f9396", 1]]
function tins(x, y, z, count, seed) {
  const roll = seeded(seed)
  for (let k = 0; k < count; k++) {
    const [dx, dz, r] = [(roll() - 0.5) * 0.03, (roll() - 0.5) * 0.03, 0.185]
    const [color, metal] = TINS[Math.floor(roll() * TINS.length)]
    b.lathe([[0.001, 0], [r, 0], [r, 0.024], [r + 0.004, 0.026], [r + 0.004, 0.044], [r - 0.006, 0.049], [0.001, 0.046]], { at: [x + dx, y + k * 0.05, z + dz], sides: 26, color, metal, rough: 0.34 })
    const turn = 0.2 + roll() * 0.7
    b.skin([0.004, 0.022].map((dy) => range(7, (j) => [x + dx + Math.sin(turn + (j - 3) * 0.13) * (r + 0.0015), y + k * 0.05 + dy, z + dz + Math.cos(turn + (j - 3) * 0.13) * (r + 0.0015)])), { fine: 1, flip: true, color: "#e4d2a2", is: "paper", rough: 0.8 })
  }
}
tins(-2.38, TOP, -8.08, 4, 3)
tins(-1.45, LOFT, -7.9, 9, 5)
tins(-1.03, LOFT, -8.0, 5, 9)
tins(2.85, LOFT, -7.95, 12, 21)
tins(2.45, LOFT, -8.05, 7, 4)
posterCase([-2.42, LOFT + 1.56, -8.31], 0, 0, [0.84, 1.26], 0.5)
b.lathe([[0.06, 0], [0.06, 0.012], [0.014, 0.022], [0.01, 0.3]], { at: [-2.4, TOP, -7.78], sides: 20, ...BRASS })

export const BUILT = b.geometry()

// ---------------------------------------------------------------- how it is lit and seen
// The wet pavement and the road give back the street. (Indoors it rests: Palace.js.)
export const MIRROR = { y: 0, strength: 1, scale: 0.6, reach: 0.135 }
// The lamp over the machine, and the one on the bench beside it.
export const LAMPS = [
  { at: [1.5, 7.78, -5.75], aim: [-1.15, -1.3, -1.35], wide: 1.12, soft: 1, color: "#ffcd80", power: 30, reach: 5.2, shadow: true },
  { at: [-2.4, TOP + 0.27, -7.76], color: "#ffd08a", power: 0.42, reach: 1.9 },
]
export const SETTING = {
  clouds: { cover: 0.4, tall: 0.36, size: 1.7, drift: 0.5, soft: 0.6 }, // the rain going over
  sun: 0, ambient: 1, fog: 4, shadow: [16, 30], sunAt: 40, bias: [-0.0004, 0.04], near: 0.05, evenFog: true,
  shadeBox: [-11.6, -1.5, -35.6, 11.6, 11.9, 8], bounce: 1, rim: 0.1, lampShade: 0,
  picture: { exposure: 1, contrast: 1.1, colour: 1.06, bloom: 0.5, reach: 0.3, corners: 0.6, vignette: 0.24 },
}
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
