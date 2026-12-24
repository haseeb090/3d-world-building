// The shapes of what the scene draws itself, in the places plan.js and page.js give. Only geometry.
import * as THREE from "three"
import { createBuilder, skinned } from "../world/build"
import { BLOTTER, LAMP, LAPTOP, LETTER, SPECS, TOP, WELL, letterAt } from "./plan"
import { BOOK, onPage } from "./page"
import { ready } from "./stuff"

const TAU = Math.PI * 2
const smooth = (from, to, value) => {
  const u = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return u * u * (3 - 2 * u)
}

// A rectangle with round corners as a ring of [x, z, and which way is out].
function ringOf(wide, deep, round, steps = 8) {
  return [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sz, quarter]) => Array.from({ length: steps + 1 }, (_, step) => {
    const a = (quarter + step / steps) * (Math.PI / 2)
    return [sx * (wide / 2 - round) + Math.cos(a) * round, sz * (deep / 2 - round) + Math.sin(a) * round, Math.cos(a), Math.sin(a)]
  }))
}
// A slab with that outline: a flat top at y = 0 and a moulded edge, `profile` [out, y] from the top down.
function moulded(ring, profile, options, [sides, tops] = [options, options]) {
  const b = createBuilder()
  const fan = []
  ring.forEach(([x, z], at) => {
    const [nx, nz] = ring[(at + 1) % ring.length]
    fan.push(0, 0, 0, nx, 0, nz, x, 0, z)
  })
  const top = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(fan, 3))
  top.computeVertexNormals()
  b.add(top, tops)
  b.skin(profile.map(([out, y]) => ring.map(([x, z, ox, oz]) => [x + ox * out, y, z + oz * out])), { ...sides, closed: true, fine: 1 })
  return b.geometry()
}

export const topShape = () => moulded(ringOf(TOP.wide - 0.3, TOP.deep - 0.3, 0.1), [[0, 0], [0.03, -0.003], [0.055, -0.014], [0.07, -0.034], [0.074, -0.056], [0.1, -0.058], [0.104, -0.066], [0.104, -0.074], [0.094, -0.1], [0.096, -0.128], [0.112, -0.158], [0.138, -0.18], [0.15, -0.206], [0.146, -0.238], [0.122, -0.262], [0.08, -0.272], [0, -0.276]], { color: "#ffffff" }).translate(TOP.at[0], 0, TOP.at[2])

export const blotterShape = () => {
  const { wide, deep, high, round, at } = BLOTTER
  return moulded(ringOf(wide - 0.05, deep - 0.05, round, 10), [[0, 0], [0.01, -0.001], [0.018, -0.005], [0.024, -0.012], [0.026, -0.021], [0.024, -0.031], [0.018, -0.039], [0.01, -high]], { color: "#4f1317", rough: 0.46 }).translate(at[0], high, at[2])
}

// A sheet through a grid of points, `place(u, v)` for u and v from 0 to 1, its uv `mark(u, v)`.
function sheet(across, down, place, mark, flip = false) {
  const [points, uvs, index] = [[], [], []]
  for (let row = 0; row <= down; row++) for (let column = 0; column <= across; column++) {
    points.push(...place(column / across, row / down))
    uvs.push(...mark(column / across, row / down))
  }
  for (let row = 0; row < down; row++) for (let column = 0; column < across; column++) {
    const a = row * (across + 1) + column
    const [b, c, d] = [a + 1, a + across + 1, a + across + 2]
    index.push(...(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d]))
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// The two leaves on top of the open notebook. uv is the place on the paper, in metres: across from
// the fold and down from the middle of the page.
export function leaves() {
  return [-1, 1].map((side) => {
    const u = (share) => 0.0005 + (BOOK.wide - 0.0005) * share ** 1.35
    const v = (share) => (share - 0.5) * BOOK.high
    return ready(sheet(64, 44, (a, d) => onPage(side * u(a), v(d)), (a, d) => [side * u(a), v(d)], side < 0))
  })
}

// The letter: its uv runs on from the notebook's, three metres to the right (ink.js draws both on one picture).
export function letterShape() {
  const { wide, high } = LETTER
  const [x, v] = [(a) => (a - 0.5) * wide, (d) => (d - 0.5) * high]
  return ready(sheet(28, 90, (a, d) => [x(a), letterAt(x(a), v(d)), v(d)], (a, d) => [x(a), v(d)]))
}

// ---------------------------------------------------------------- the lamp's glass
// Half a tube with rounded ends, blown into a mould: from its rim up to the crown. `off` metres inside
// the outer skin.
function dome(off, flip) {
  const [long, deep, high] = [LAMP.long / 2 - off, LAMP.deep / 2 - off, LAMP.high - off]
  const [up, round] = [26, 112]
  const rows = Array.from({ length: up + 1 }, (_, row) => {
    const a = (row / up) * (Math.PI / 2) * 0.992
    const x = long - 0.42 * (1 - Math.cos(a)) ** 1.15
    const z = deep * Math.cos(a) ** 0.94
    return Array.from({ length: round }, (_, at) => {
      const turn = (at / round) * TAU
      const power = 0.62
      const bend = (value) => Math.sign(value) * Math.abs(value) ** power
      return [x * bend(Math.cos(turn)), high * Math.sin(a) ** 1.02, z * bend(Math.sin(turn))]
    })
  })
  return skinned(rows, { closed: true, fine: 1, flip })
}
export const shadeShapes = () => ({
  out: ready(dome(0, false)),
  in2: ready(dome(0.05, true)),
  // The cut edge between them, ground and polished.
  rim: (() => {
    const [long, deep] = [LAMP.long / 2, LAMP.deep / 2]
    const bend = (value) => Math.sign(value) * Math.abs(value) ** 0.62
    const rows = [[-0.05, 0.004], [-0.046, -0.01], [-0.034, -0.018], [-0.018, -0.018], [-0.004, -0.01], [0, 0.004]].map(([off, y]) => Array.from({ length: 112 }, (_, at) => {
      const turn = (at / 112) * TAU
      return [(long + off) * bend(Math.cos(turn)), y, (deep + off) * bend(Math.sin(turn))]
    }))
    return ready(skinned(rows, { closed: true, fine: 1, flip: true }))
  })(),
  tube: ready(new THREE.CapsuleGeometry(0.085, 1.15, 10, 28).rotateZ(Math.PI / 2)),
})

// ---------------------------------------------------------------- the pen
// Its point at the origin and its length up y; the nib's upper face looks along z.
const NIB = 0.33
export function nibShape() {
  const half = (s) => 0.0035 + 0.0585 * Math.sin(Math.min(1, s / 0.6) * (Math.PI / 2)) ** 1.35 * (1 - 0.24 * smooth(0.62, 1, s))
  const rows = Array.from({ length: 41 }, (_, row) => {
    const s = row / 40
    const w = half(s)
    return Array.from({ length: 21 }, (_, at) => {
      const x = (at / 10 - 1) * w
      const round = mixed(0.09, 0.056, smooth(0.1, 0.8, s))
      return [x, s * NIB, 0.047 * smooth(-0.25, 1, s) ** 1.2 - 0.006 - (round - Math.sqrt(Math.max(0, round * round - x * x)))]
    })
  })
  const nib = skinned(rows, { fine: 1, thick: 0.0045 })
  return ready(nib)
}
const mixed = (a, b, u) => a + (b - a) * u
export function penShape() {
  const b = createBuilder()
  const gold = { color: "#e0bd62", metal: 1, rough: 0.16 }
  const resin = { color: "#0a0a0c", rough: 0.07, sides: 64 }
  // The feed under the nib, that the ink comes down.
  const feed = [[0.001, 0.045], [0.008, 0.05]]
  feed.push([0.014, 0.08], [0.024, 0.17], [0.032, 0.25], [0.034, 0.34])
  b.lathe(feed, { color: "#0b0b0c", rough: 0.32, sides: 28, scale: [1.12, 1, 0.8], at: [0, 0, -0.012] })
  b.ball(0.0072, { color: "#d9d9d6", metal: 1, rough: 0.2, detail: 2, at: [0, 0.004, -0.0015] })
  // The grip, open where the nib goes in.
  b.lathe([[0.04, 0.3], [0.046, 0.262], [0.052, 0.256], [0.058, 0.262], [0.0595, 0.28], [0.058, 0.32], [0.0575, 0.4], [0.061, 0.48], [0.067, 0.54], [0.068, 0.552]], resin)
  b.lathe([[0.066, 0.55], [0.0725, 0.553], [0.074, 0.561], [0.0725, 0.569], [0.066, 0.572]], { ...gold, sides: 64 })
  for (let at = 0; at < 5; at++) b.lathe([[0.066, 0.574 + at * 0.0095], [0.0705, 0.577 + at * 0.0095], [0.066, 0.5815 + at * 0.0095]], resin)
  b.lathe([[0.066, 0.622], [0.0785, 0.624], [0.0825, 0.63], [0.086, 0.7], [0.0885, 0.82], [0.0885, 0.96], [0.0855, 1.12], [0.079, 1.28], [0.0735, 1.375]], resin)
  b.lathe([[0.072, 1.374], [0.078, 1.377], [0.0795, 1.388], [0.078, 1.399], [0.0715, 1.402]], { ...gold, sides: 64 })
  b.lathe([[0.071, 1.401], [0.07, 1.43], [0.062, 1.47], [0.046, 1.503], [0.026, 1.518], [0.001, 1.522]], resin)
  return b.geometry()
}
// Its cap, laid down: the same resin, two rings and a sprung clip. Along x, its open end at the origin.
export function capShape() {
  const b = createBuilder()
  const gold = { color: "#e0bd62", metal: 1, rough: 0.16 }
  b.group({ turn: [0, 0, -Math.PI / 2] }, () => {
    b.lathe([[0.079, 0.03], [0.084, 0], [0.094, 0.001], [0.0975, 0.01], [0.098, 0.05]], { color: "#0a0a0c", rough: 0.07, sides: 64 })
    b.lathe([[0.097, 0.05], [0.101, 0.053], [0.102, 0.075], [0.102, 0.1], [0.101, 0.118], [0.097, 0.121]], { ...gold, sides: 64 })
    b.lathe([[0.0975, 0.122], [0.0985, 0.3], [0.097, 0.5], [0.0925, 0.62]], { color: "#0a0a0c", rough: 0.07, sides: 64 })
    b.lathe([[0.092, 0.62], [0.0965, 0.623], [0.0965, 0.64], [0.092, 0.643]], { ...gold, sides: 64 })
    b.lathe([[0.091, 0.643], [0.087, 0.68], [0.072, 0.715], [0.045, 0.738], [0.001, 0.745]], { color: "#0a0a0c", rough: 0.07, sides: 64 })
  })
  const clip = Array.from({ length: 22 }, (_, at) => {
    const u = at / 21
    const wide = 0.017 + 0.009 * (1 - u) + 0.012 * Math.exp(-(((u - 0.96) / 0.05) ** 2))
    const y = 0.112 + 0.016 * Math.sin(u * Math.PI) - 0.012 * smooth(0.8, 1, u) + 0.012 * smooth(0.93, 1, u)
    return [-1, -0.8, 0, 0.8, 1].map((s) => [0.634 - u * 0.44, y - 0.004 * Math.abs(s) ** 3, s * wide])
  })
  b.skin(clip, { ...gold, fine: [1, 1], thick: 0.008, flip: true })
  return b.geometry()
}

// ---------------------------------------------------------------- the spectacles
// Folded, lenses up: x across the face, y up, the temples crossed underneath.
export function specsShape() {
  const b = createBuilder()
  const gold = { color: "#dcb964", metal: 1, rough: 0.18 }
  const { lens, apart } = SPECS
  const half = apart / 2
  for (const side of [-1, 1]) {
    b.tube(Array.from({ length: 40 }, (_, at) => [side * half + Math.cos((at / 40) * TAU) * lens, 0, Math.sin((at / 40) * TAU) * lens]), 0.0125, { ...gold, closed: true, sides: 14, steps: 120 })
    // The hinge block, and the screw that closes the rim.
    b.box(0.05, 0.03, 0.035, { ...gold, edge: 0.006, at: [side * (half + lens + 0.022), -0.022, -0.05] })
    b.cylinder(0.008, 0.008, 0.044, { ...gold, sides: 12, at: [side * (half + lens + 0.034), -0.03, -0.05] })
    // A pad each side of the nose, on its wire.
    b.tube([[side * (half - lens + 0.004), -0.004, 0.02], [side * (half - lens - 0.03), -0.045, 0.045], [side * (half - lens - 0.012), -0.078, 0.06]], 0.0045, { ...gold, sides: 8, steps: 16 })
    b.ball(1, { color: "#e9e4d6", rough: 0.12, detail: 3, scale: [0.011, 0.034, 0.02], turn: [0.3, side * 0.5, side * 0.25], at: [side * (half - lens - 0.012), -0.092, 0.064] })
  }
  b.tube([[-(half - lens) - 0.003, 0.002, -0.045], [-0.05, 0.022, -0.072], [0, 0.028, -0.08], [0.05, 0.022, -0.072], [half - lens + 0.003, 0.002, -0.045]], 0.0125, { ...gold, sides: 14, steps: 30 })
  // The temples: thin wires, the ends curled to go round an ear.
  TEMPLES.forEach(([[x, y, z], [ex, ey, ez]], at) => {
    const side = at ? -1 : 1
    const run = [[x + side * 0.05, y + 0.02, z - 0.05]]
    for (let step = 0; step <= 8; step++) run.push([mixed(x, ex, step / 8), mixed(y, ey, step / 8), mixed(z, ez, step / 8)])
    for (let step = 1; step <= 5; step++) run.push([ex - side * 0.05 * step, ey, ez + 0.012 * step * step])
    b.tube(run, (u) => 0.0085 + 0.004 * smooth(0.72, 0.8, u), { ...gold, sides: 10, steps: 60, caps: true })
  })
  return b.geometry()
}
// The straight part of each, from its hinge: the lenses are drawn with these behind them.
export const TEMPLES = [[[0.525, -0.045, 0], [-0.475, -0.077, 0.2]], [[-0.525, -0.075, 0.025], [0.475, -0.107, 0.325]]]
// A lens, a little fatter in the middle, as a reading lens is.
export const lensShape = () => ready(new THREE.SphereGeometry(1, 56, 28).scale(SPECS.lens - 0.004, 0.03, SPECS.lens - 0.004))

// ---------------------------------------------------------------- the inkwell's block
export function wellShape() {
  const { wide, high } = WELL
  // (More points along its sides than corners need: the shoulders have to come round to the neck.)
  const corners = ringOf(wide, wide, 0.075, 6)
  const ring = corners.flatMap((point, at) => {
    const next = corners[(at + 1) % corners.length]
    const more = Math.hypot(next[0] - point[0], next[1] - point[1]) > 0.1 ? 10 : 1
    return Array.from({ length: more }, (_, step) => point.map((value, axis) => value + (next[axis] - value) * (step / more)))
  })
  const rows = [[-0.04, 0.002], [-0.012, 0.006], [0, 0.022], [0.0, 0.29], [-0.01, 0.32], [-0.045, 0.352]].map(([out, y]) => ring.map(([x, z, ox, oz]) => [x + ox * out, y, z + oz * out]))
  // The shoulders draw in from the square to the round neck.
  for (const [u, y] of [[0.35, 0.385], [0.7, 0.43], [0.92, 0.468], [1, high - 0.012]]) {
    rows.push(ring.map(([x, z, ox, oz]) => {
      const a = Math.atan2(z, x)
      const [sx, sz] = [x - ox * 0.045, z - oz * 0.045]
      return [sx + (Math.cos(a) * 0.262 - sx) * u, y, sz + (Math.sin(a) * 0.262 - sz) * u]
    }))
  }
  return ready(skinned(rows, { closed: true, fine: 1, caps: true }).translate(WELL.at[0], 0, WELL.at[2]))
}

// ---------------------------------------------------------------- the laptop's lid
// Its hinge at the origin; shut, it lies along z with the screen down.
export function lidShape() {
  const { wide, deep, lid } = LAPTOP
  const b = createBuilder()
  const ring = (w, d, r) => ringOf(w, d, r, 10)
  const alloy = { color: "#b2b6ba", metal: 1, rough: 0.38, is: "cast", size: 0.7, bump: 0.12 }
  const shell = [[-0.014, 0], [-0.002, 0.004], [0, 0.014], [0, lid - 0.016], [-0.005, lid - 0.005], [-0.018, lid]]
  b.skin(shell.map(([out, y]) => ring(wide, deep, 0.13).map(([x, z, ox, oz]) => [x + ox * out, y, z + oz * out + deep / 2])), { ...alloy, closed: true, fine: 1 })
  const plate = (y, up, inset, options) => {
    const edge = ring(wide - inset * 2, deep - inset * 2, 0.13 - inset)
    const fan = []
    edge.forEach(([x, z], at) => {
      const [nx, nz] = edge[(at + 1) % edge.length]
      fan.push(0, y, deep / 2, ...(up ? [nx, y, nz + deep / 2, x, y, z + deep / 2] : [x, y, z + deep / 2, nx, y, nz + deep / 2]))
    })
    const flat = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(fan, 3))
    flat.computeVertexNormals()
    b.add(flat, options)
  }
  plate(lid, true, 0.018, alloy)
  plate(0, false, 0.014, { color: "#08090a", rough: 0.12 })
  return b.geometry()
}

// ---------------------------------------------------------------- gilding on the spines
// A strip laid on each spine (world.js SPINES), its uv the strip's place on the picture of the
// gilding (letters.js): one row of it a book.
export function giltShape(spines, rows) {
  const b = createBuilder({ mapped: true })
  spines.forEach(({ at, turn, long, thick, cords, out, row, steps }) => {
    const swell = (x) => cords.reduce((most, cord) => Math.max(most, Math.exp(-(Math.abs((x - cord) / 0.036) ** 3))), 0)
    const strip = sheet(steps, 10, (u, w) => {
      const x = (u - 0.5) * (long - 0.02)
      const a = (0.2 + 0.6 * (1 - w)) * Math.PI
      return [x, thick / 2 - Math.cos(a) * (thick / 2 + 0.006 + 0.008 * swell(x)), -0.06 + (0.0625 + out + 0.032 * swell(x)) * Math.sin(a) ** 0.72]
    }, (u, w) => [u, 1 - (row + w) / rows])
    b.add(strip, { at, turn, color: "#ecc568", metal: 1, rough: 0.24 })
  })
  return b.geometry()
}
