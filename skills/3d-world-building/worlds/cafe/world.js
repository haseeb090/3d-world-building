import * as THREE from "three"
import { BRASS, MARBLE, TABLE, bench, bottle, canister, chair, herbs, jar, lemons, plates, rubberPlant, saucer, stand, stool, table } from "../bar/furnish.js"
import { demitasse } from "../bar/machine.js"
import { COUNTER, MACHINE, ROOM, SERVED, STANDS, TABLES, WINDOWS, counterLine } from "../bar/room.js"
import { createBuilder, eased, seeded } from "./build.js"
import { grow, leaf } from "./flora.js"

// An espresso bar at eight in the morning, in metres: a long room with three arched windows on
// the left, the sun coming low through them, a counter in fluted green tile that sweeps round
// toward the light, and behind it bottles on shelves before a mirror. What is polished or poured
// (the machine, the pastries, the glass) is drawn by bar/Bar.js.

const IVORY = "#f6f0df"
const GREEN = "#12442f"
const FRAME = "#1c3a2d"
const LACQUER = "#0f3f2c"
const WALNUT = "#4a2d1c"
const { west, east, back, front, high } = ROOM

// A shape run along a line of points that each know the way they face (counterLine): `given` is
// its section, [metres out, height], listed from the bottom up as a lathe's is.
function sweep(line, given, edge = 0) {
  const profile = edge ? eased(given, edge) : given
  const last = profile.length - 1
  const facing = profile.map((_, index) => {
    const [a, c] = [profile[Math.max(0, index - 1)], profile[Math.min(last, index + 1)]]
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
    return [(c[1] - a[1]) / long, -(c[0] - a[0]) / long]
  })
  const points = []
  const normals = []
  const put = (p, index) => {
    points.push(p.x + p.nx * profile[index][0], profile[index][1], p.z + p.nz * profile[index][0])
    normals.push(p.nx * facing[index][0], facing[index][1], p.nz * facing[index][0])
  }
  for (let step = 0; step < line.length - 1; step++) {
    const [p, q] = [line[step], line[step + 1]]
    for (let index = 0; index < last; index++) {
      put(p, index); put(p, index + 1); put(q, index + 1)
      put(p, index); put(q, index + 1); put(q, index)
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  return built
}

// The counter's face: half-round tiles of green glaze set upright, one to its height. The glaze runs
// thin over each tile's crown and gathers dark in its sides and at its foot.
function flutes() {
  const random = seeded(7)
  const line = counterLine(0, 0.02)
  const long = line[line.length - 1].s
  const count = Math.round(long / 0.037)
  const wide = long / count
  let near = 0
  const at = (s) => {
    while (near < line.length - 2 && line[near + 1].s < s) near++
    const [p, q] = [line[near], line[near + 1]]
    const u = (s - p.s) / (q.s - p.s)
    const mix = (key) => p[key] + (q[key] - p[key]) * u
    return { x: mix("x"), z: mix("z"), nx: mix("nx"), nz: mix("nz") }
  }
  const points = []
  const normals = []
  const colours = []
  const [pool, crown, tone] = [new THREE.Color("#06251a"), new THREE.Color("#1f6b4b"), new THREE.Color()]
  const [low, top] = [0.115, 1.045]
  const levels = [[low, 0.35, 0.72], [low + 0.004, 1, 0.74], [low + 0.12, 1, 0.9], [low + 0.5, 1, 1], [top - 0.004, 1, 1.05], [top, 0.35, 1]]
  const SIDES = 8
  for (let index = 0; index < count; index++) {
    const p = at((index + 0.5) * wide)
    const own = 0.86 + random() * 0.28
    const cool = (random() - 0.5) * 0.12
    const corner = (level, side) => {
      const a = (-1 + (side / SIDES) * 2) * 1.32
      const [y, share, lit] = levels[level]
      const across = (wide / 2) * 0.965 * (Math.sin(a) / Math.sin(1.32)) * (0.94 + 0.06 * share)
      const out = 0.0125 * Math.cos(a) * share + 0.0015
      const [s, c] = [Math.sin(a) * 0.62, Math.cos(a)]
      const n = Math.hypot(s, c)
      // (Along the line is to the left of the way it faces.)
      points.push(p.x + p.nx * out - p.nz * across, y, p.z + p.nz * out + p.nx * across)
      normals.push((p.nx * c - p.nz * s) / n, 0, (p.nz * c + p.nx * s) / n)
      tone.copy(pool).lerp(crown, Math.cos(a) ** 1.3 * share ** 2).multiplyScalar(own * lit)
      colours.push(tone.r * (1 - cool), tone.g, tone.b * (1 + cool * 2))
    }
    for (let level = 0; level < levels.length - 1; level++) for (let side = 0; side < SIDES; side++) {
      corner(level, side); corner(level + 1, side); corner(level + 1, side + 1)
      corner(level, side); corner(level + 1, side + 1); corner(level, side + 1)
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  return { built, colours }
}

const arch = (middle, wide, foot, spring, steps = 28) => {
  const r = wide / 2
  return [[middle - r, foot], [middle + r, foot], ...Array.from({ length: steps + 1 }, (_, step) => [middle + Math.cos((step / steps) * Math.PI) * r, spring + Math.sin((step / steps) * Math.PI) * r])]
}
// An outline drawn [across, up], stood on its foot, `deep` metres thick behind its face (+z).
const UPRIGHT = [-Math.PI / 2, 0, 0]

// The window wall, drawn as it is seen from inside: across is -z.
function windowWall(b) {
  const { at, wide, sill, spring, thick } = WINDOWS
  b.group({ at: [west, 0, 0], turn: Math.PI / 2 }, () => {
    b.extrude([[-front, 0], [-back, 0], [-back, high], [-front, high]], thick, { holes: at.map((z) => arch(-z, wide, sill, spring)), turn: UPRIGHT, color: IVORY, is: "plaster", bump: 0.35 })
    // A sheet in the middle of the wall, never seen: a shadow begins a finger's breadth behind what
    // casts it, and from the wall's own face it would leave a line of sun along whatever touches it.
    b.extrude([[-front, 0], [-back + 0.3, 0], [-back + 0.3, high], [-front, high]], 0.002, { holes: at.map((z) => arch(-z, wide + 0.02, sill - 0.01, spring)), turn: UPRIGHT, at: [0, 0, -thick / 2], edge: 0 })
    for (const z of at) {
      // The sill, a hand's breadth into the room.
      b.box(wide + 0.16, 0.035, thick + 0.06, { at: [-z, sill - 0.035, -thick / 2 + 0.05], edge: 0.008, ...MARBLE })
      // The frame, its bars, and the fan over the transom.
      const frame = { color: FRAME, is: "painted", rough: 0.32 }
      b.group({ at: [-z, 0, -thick * 0.62] }, () => {
        b.extrude(arch(0, wide, sill, spring), 0.07, { holes: [arch(0, wide - 0.11, sill + 0.06, spring)], turn: UPRIGHT, at: [0, 0, 0.035], edge: 0.006, ...frame })
        for (const x of [-0.29, 0.29]) b.box(0.032, spring - sill, 0.05, { at: [x, sill, 0], edge: 0.005, ...frame })
        for (const y of [1.22, 1.94]) b.box(wide - 0.08, 0.03, 0.044, { at: [0, y, 0], edge: 0.005, ...frame })
        b.box(wide - 0.06, 0.06, 0.066, { at: [0, spring - 0.05, 0], edge: 0.008, ...frame })
        b.extrude([...arch(0, 0.84, spring, spring).slice(2), ...arch(0, 0.776, spring, spring).slice(2).reverse()], 0.044, { turn: UPRIGHT, at: [0, 0, 0.022], ...frame })
        for (const a of [0.25, 0.5, 0.75].map((share) => share * Math.PI)) b.box(0.028, wide / 2 - 0.42, 0.044, { at: [Math.cos(a) * 0.4, spring + Math.sin(a) * 0.4, 0], turn: [0, 0, a - Math.PI / 2], edge: 0.004, ...frame })
      })
    }
    // Under the windows, panelling in green lacquer with a brass line along its head.
    const lacquer = { color: LACQUER, rough: 0.24 }
    const mid = (-front - back) / 2
    b.box(front - back, sill - 0.036, 0.02, { at: [mid, 0, 0.01], edge: 0.004, ...lacquer })
    b.box(front - back, 0.11, 0.034, { at: [mid, 0, 0.017], edge: 0.006, ...lacquer })
    b.box(front - back, 0.034, 0.034, { at: [mid, sill - 0.072, 0.017], edge: 0.005, ...lacquer })
    b.box(front - back, 0.007, 0.006, { at: [mid, sill - 0.037, 0.034], edge: 0.002, ...BRASS })
    const step = 0.587
    for (let x = -front + step / 2; x < -back; x += step) b.box(0.07, sill - 0.18, 0.034, { at: [x, 0.108, 0.017], edge: 0.005, ...lacquer })
  })
}

// Three arches of mirror behind the bar, as many as the windows and shaped like them.
export const NICHES = { at: [-3.92, -3.05, -2.18], wide: 0.77, foot: 1.0, spring: 2.3 }

function backWall(b) {
  const { at, wide, foot, spring } = NICHES
  b.extrude([[west - 0.1, 0], [east + 0.1, 0], [east + 0.1, high + 0.05], [west - 0.1, high + 0.05]], 0.03, { holes: at.map((x) => arch(x, wide, foot, spring)), turn: UPRIGHT, at: [0, 0, back], color: GREEN, is: "tiles", with: "#0a2419", size: 0.62, rough: 0.2, bump: 0.7 })
  for (const x of at) {
    const inner = arch(x, wide, foot, spring).slice(1)
    const outer = arch(x, wide + 0.07, foot, spring).slice(1)
    b.extrude([...outer, [x - wide / 2 - 0.035, foot], [x - wide / 2, foot], ...inner.reverse()], 0.022, { turn: UPRIGHT, at: [0, 0, back + 0.022], edge: 0.005, ...BRASS })
  }
  // The low cupboards under them, with a marble top.
  const [from, to] = [west + 0.05, -1.42]
  b.box(to - from, 0.04, 0.5, { at: [(from + to) / 2, 0.93, back + 0.25], edge: 0.01, ...MARBLE })
  b.box(to - from - 0.04, 0.85, 0.44, { at: [(from + to) / 2, 0.08, back + 0.22], color: WALNUT, is: "wood", rough: 0.38 })
  for (const y of [1.42, 1.83, 2.22]) {
    b.box(at[2] - at[0] + wide + 0.16, 0.026, 0.2, { at: [at[1], y, back + 0.115], edge: 0.005, color: WALNUT, is: "wood", rough: 0.32 })
    b.box(at[2] - at[0] + wide + 0.165, 0.01, 0.008, { at: [at[1], y + 0.008, back + 0.217], edge: 0.002, ...BRASS })
  }
  for (const x of [at[0] - wide / 2 - 0.06, (at[0] + at[1]) / 2, (at[1] + at[2]) / 2, at[2] + wide / 2 + 0.06]) b.cylinder(0.009, 0.009, 1.5, { at: [x, 0.97, back + 0.2], sides: 14, ...BRASS })
}

// The globes, in a row over the bar's working side: opal glass on a brass stem.
export const GLOBES = [[-2.6, 2.6, -1.5], [-1.2, 2.6, -1.5], [1.6, 2.6, -1.5], [3.0, 2.6, -1.5], [-3.2, 2.7, 2.3], [0.2, 2.7, 3.6]]
function globe(b, [x, y, z]) {
  b.group({ at: [x, y, z] }, () => {
    b.lathe([[0.034, 0.142], [0.045, 0.14], [0.05, 0.148], [0.046, 0.166], [0.026, 0.176], [0.013, 0.19], [0.0085, 0.2]], { sides: 32, edge: 0.001, ...BRASS })
    b.cylinder(0.0065, 0.0065, high - y - 0.2, { at: [0, 0.2, 0], sides: 12, ...BRASS })
    b.lathe([[0.008, high - y - 0.05], [0.03, high - y - 0.045], [0.062, high - y - 0.02], [0.068, high - y]], { sides: 32, ...BRASS })
    b.ball(0.15, { detail: 5, color: "#fdf1da", glow: 0.24, rough: 0.5 })
  })
}

function counter(b) {
  const line = counterLine(0, 0.05)
  const { high: top, deep, top: thick } = COUNTER
  const { built, colours } = flutes()
  b.add(built, { colours, rough: 0.13 })
  b.add(sweep(line, [[0, 0.1], [0, 1.04]]), { color: "#0a1d15", rough: 0.7 })
  // The recess at its foot, and the brass rail along it.
  b.add(sweep(line, [[-0.06, 0], [-0.06, 0.1], [0.004, 0.1]]), { color: "#14110e", rough: 0.6 })
  const rail = counterLine(0.17, 0.05)
  const bar = (r, y, count = 14) => Array.from({ length: count + 1 }, (_, step) => [Math.sin((step / count) * Math.PI * 2) * r, y - Math.cos((step / count) * Math.PI * 2) * r])
  b.add(sweep(rail, bar(0.0235, 0.19)), BRASS)
  for (let index = 8; index < rail.length; index += 22) {
    const p = rail[index]
    b.group({ at: [p.x, 0, p.z], turn: Math.atan2(p.nx, p.nz) }, () => {
      b.tube([[0, 0.19, -0.02], [0, 0.17, -0.08], [0, 0.165, -0.175]], 0.011, { sides: 12, ...BRASS })
      b.round(0.034, 0.012, { at: [0, 0.165, -0.17], turn: [Math.PI / 2, 0, 0], sides: 24, ...BRASS })
    })
  }
  // Its working side.
  b.add(sweep(counterLine(-deep + 0.03, 0.1).map((p) => ({ ...p, nx: -p.nx, nz: -p.nz })).reverse(), [[0, 0], [0, top - thick]]), { color: WALNUT, is: "wood" })
}

// The marble that is seen close: the counter's slab with its edge turned as a full round, the tables,
// the plates of the stands. The world has them too, `less` by a hair, for its light and shade to
// know; what is seen is one stone, veined and polished (bar/things.js).
function slabs(b, less, part) {
  const { high: top, deep, top: thick, over } = COUNTER
  const line = counterLine(0, 0.05)
  const lip = Array.from({ length: 11 }, (_, step) => {
    const a = -Math.PI / 2 + (step / 10) * Math.PI
    return [over - less - thick / 2 + (Math.cos(a) * thick) / 2, top - less - thick / 2 + (Math.sin(a) * thick) / 2]
  })
  b.add(sweep(line, [[-0.02, top - thick], ...lip, [-0.06, top - less]]), part)
  const outer = counterLine(-0.05, 0.05).map(({ x, z }) => [x, z])
  const inner = counterLine(-deep, 0.05).map(({ x, z }) => [x, z])
  b.extrude([...outer, ...inner.reverse()], thick, { at: [0, top - less - thick, 0], ...part })
  const plate = (r, low, high) => [[0.0001, low], [r - less, low], [r - less, high - less], [0.0001, high - less]]
  for (const { at } of TABLES) b.lathe(plate(TABLE.wide, TABLE.high - 0.024, TABLE.high), { at, sides: 72, edge: 0.003, ...part })
  for (const { at, r, high } of Object.values(STANDS)) b.lathe(plate(r, high - 0.017, high), { at, sides: 88, edge: 0.004, ...part })
}

// What stands on the shelves, row by row from the left: a kind and what it is of.
const ROWS = [
  [0.972, 0.134, "canister ivory|canister ivory|canister green|jar beans|jar beans|jar almonds|jar sugar|plates|plates|jar pistachio|jar lemon|canister green|canister ivory"],
  [1.446, 0.112, "tall green|tall green|tall green|tall green|jar beans|jar almonds|round amber|round amber|round amber|slim lemon|slim lemon|slim lemon|flask brown|flask brown|jar biscuits|jar pistachio|tall green|tall green|tall green|tall amber|tall amber|round clear|round clear|round clear"],
  [1.856, 0.112, "round lemon|round lemon|round lemon|tall brown|tall brown|tall brown|tall brown|slim green|slim green|slim green|slim green|jar sugar|jar lemon|flask olive|flask olive|tall amber|tall amber|tall amber|tall amber|canister ivory|canister ivory|round green|round green|round green"],
  [2.246, 0.124, "flask green|flask green|flask amber|tall clear|tall clear|tall clear|jar beans|jar beans|round brown|round brown|round brown|canister green|canister green|slim amber|slim amber|slim amber|flask brown|flask olive|tall green|tall green|jar almonds"],
]
// One of a kind is made once and set down as often as it is wanted.
const kinds = new Map()
const spot = new THREE.Object3D()
function put(b, name, make, { at, turn = 0, scale = 1 }) {
  if (!kinds.has(name)) {
    const one = createBuilder({ edge: 0.004 })
    make(one)
    kinds.set(name, one.geometry())
  }
  spot.position.set(...at)
  spot.rotation.set(0, turn, 0)
  spot.scale.setScalar(scale)
  spot.updateMatrix()
  b.keep(kinds.get(name).clone().applyMatrix4(spot.matrix))
}
const HERE = [0, 0, 0]

function shelved(b) {
  const random = seeded(29)
  for (const [y, apart, list] of ROWS) {
    const things = list.split("|")
    things.forEach((thing, index) => {
      const [kind, of] = thing.split(" ")
      const at = [NICHES.at[1] + (index - (things.length - 1) / 2) * apart, y, back + 0.112 + (random() - 0.5) * 0.02 + (y < 1 ? 0.1 : 0)]
      const [level, turn] = [Math.round(random() * 2) / 5 + 0.35, (random() - 0.5) * 0.5]
      put(b, kind === "plates" || kind === "canister" || kind === "jar" ? thing : `${thing} ${level}`, (one) => {
        if (kind === "canister") canister(one, { at: HERE, color: of === "green" ? "#1b5a40" : "#f3f0e6", band: of === "green" ? "#d8ac5c" : "#14523a" })
        else if (kind === "plates") plates(one, { at: HERE, count: 10 })
        else if (kind === "jar") jar(one, { at: HERE, r: 0.05, high: 0.135, held: of })
        else bottle(one, { at: HERE, kind, glass: of, level, top: of === "brown" || of === "lemon" ? "brass" : "cork", label: of !== "clear", light: 0.3 })
      }, { at, turn })
    })
  }
}

// The other half of the room: seen beyond the tables, soft, and in everything polished on the bar.
function farSide(b) {
  const frame = { color: FRAME, is: "painted", rough: 0.32 }
  // The door, with the morning in its glass.
  b.group({ at: [4.55, 0, front] }, () => {
    b.box(1.5, 2.9, 0.02, { at: [0, 0, 0.16], edge: 0, color: "#eaf0e8", glow: 1.5 })
    for (const x of [-0.72, 0, 0.72]) b.box(0.1, 2.9, 0.07, { at: [x, 0, 0.05], ...frame })
    for (const [y, tall] of [[0, 0.5], [1.05, 0.05], [1.65, 0.05], [2.2, 0.12], [2.82, 0.08]]) b.box(1.5, tall, 0.06, { at: [0, y, 0.05], ...frame })
  })
  // Prints in brass frames, a branch of coffee on each.
  for (const [x, lean] of [[-0.6, -0.4], [0.5, 0.6], [1.6, -0.6]]) {
    b.group({ at: [x, 1.24, front - 0.012], turn: Math.PI }, () => {
      b.box(0.62, 0.86, 0.022, { edge: 0.005, ...BRASS })
      b.box(0.585, 0.825, 0.004, { at: [0, 0.0175, 0.0125], edge: 0, color: "#efe8d6", rough: 0.6 })
      b.group({ at: [0, 0, 0.018] }, () => {
        b.tube([[0.02 * lean, 0.13, 0], [0.05 * lean, 0.35, 0], [-0.02 * lean, 0.56, 0], [-0.1 * lean, 0.72, 0]], 0.005, { sides: 6, steps: 12, color: "#5a4a2a" })
        for (let index = 0; index < 9; index++) {
          const side = index % 2 ? 1 : -1
          grow(b, leaf({ length: 0.21 - index * 0.011, width: 0.09 - index * 0.005, color: index % 3 ? "#1f5a3c" : "#2f7350", fold: 0.12, curl: 0.05, steps: 3 }), { at: [0.03 * lean, 0.2 + index * 0.058, 0.002], turn: [-Math.PI / 2, side * (1.0 - index * 0.05), 0, "ZXY"], rough: 0.7 })
        }
      })
    })
  }
  // Alcoves down the east wall, a small lamp between each and the next.
  b.group({ at: [east, 0, 0], turn: -Math.PI / 2 }, () => {
    for (const z of [-1.6, 0.1, 1.8, 3.5, 5.2]) {
      b.extrude(arch(z, 1.2, 0.75, 2.1), 0.02, { turn: UPRIGHT, at: [0, 0, 0.012], color: LACQUER, rough: 0.2 })
      b.extrude([...arch(z, 1.28, 0.75, 2.1).slice(1), [z - 0.6, 0.75], ...arch(z, 1.2, 0.75, 2.1).slice(1).reverse()], 0.03, { turn: UPRIGHT, at: [0, 0, 0.026], ...BRASS })
      b.ball(0.085, { at: [z + 0.85, 1.95, 0.16], detail: 3, color: "#ffe9c2", glow: 1.6 })
      b.tube([[z + 0.85, 1.7, 0], [z + 0.85, 1.7, 0.12], [z + 0.85, 1.86, 0.16]], 0.011, { sides: 8, steps: 10, ...BRASS })
    }
    // A bench in green leather the length of them.
    b.box(7.6, 0.1, 0.56, { at: [1.8, 0.38, 0.3], edge: 0.045, color: "#174a35", is: "leather", rough: 0.36 })
    b.box(7.6, 0.36, 0.5, { at: [1.8, 0.02, 0.28], color: WALNUT, is: "wood", rough: 0.36 })
    b.box(7.6, 0.32, 0.12, { at: [1.8, 0.5, 0.07], edge: 0.05, color: "#174a35", is: "leather", rough: 0.36 })
  })
}

const BUILDER = createBuilder({ edge: 0.004 })
{
  const b = BUILDER
  // The shell. (The floor that is seen is Bar.js's, a hair above this one.)
  b.box(east - west + 0.8, 0.1, front - back + 7.4, { at: [(east + west) / 2, -0.104, (front + back) / 2 - 3.3], color: "#d9d2c0", rough: 0.4 })
  windowWall(b)
  backWall(b)
  const ceiling = { color: "#f3eee2", rough: 0.9 }
  b.box(east - west + 0.8, 0.1, front - back + 7.4, { at: [(east + west) / 2, high, (front + back) / 2 - 3.3], ...ceiling })
  b.box(0.2, high, front - back + 0.4, { at: [east + 0.1, 0, (front + back) / 2], color: IVORY, is: "plaster" })
  b.wall([west - 0.1, front], [east + 0.1, front], high, { thick: 0.3, color: GREEN, is: "tiles", with: "#0a2419", size: 0.62, rough: 0.2, openings: [{ at: 8.5, width: 1.5, sill: 0, head: 2.9 }] })
  farSide(b)
  // A cornice round the walls that are seen.
  const run = (from, to, nx, nz) => [{ x: from[0], z: from[1], nx, nz }, { x: to[0], z: to[1], nx, nz }]
  const cornice = [[0, high - 0.3], [0.02, high - 0.295], [0.024, high - 0.25], [0.05, high - 0.235], [0.075, high - 0.19], [0.125, high - 0.12], [0.2, high - 0.075], [0.215, high - 0.04], [0.26, high - 0.03], [0.27, high]]
  b.add(sweep(run([east, back], [west, back], 0, 1), cornice, 0.004), ceiling)
  b.add(sweep(run([west, back], [west, front], 1, 0), cornice, 0.004), ceiling)
  counter(b)
  slabs(b, 0.0014, MARBLE)
  GLOBES.forEach((at) => globe(b, at))
  // Where the machine stands, so that the light and the marble know it: Bar.js draws it.
  b.cylinder(0.12, 0.1, 0.6, { at: [MACHINE.at[0], MACHINE.at[1] + 0.03, MACHINE.at[2]], color: "#8c918f", rough: 0.4 })

  for (const { at, chairs } of TABLES) {
    put(b, "table", (one) => table(one, HERE), { at })
    for (const [x, z, turn] of chairs) put(b, "chair", (one) => chair(one, { at: HERE }), { at: [x, 0, z], turn })
  }
  for (const [x, z] of [[1.72, 0.55], [2.46, 0.5], [3.2, 0.56], [3.94, 0.52]]) put(b, "stool", (one) => stool(one, HERE), { at: [x, 0, z], turn: x * 2.1 })
  rubberPlant(b, { at: [-4.12, 0, -0.18], high: 1.75, seed: 4 })
  rubberPlant(b, { at: [-4.14, 0, 6.2], high: 2.1, seed: 9, pot: "#1c5a40" })
  bench(b, { at: [-2.25, 0, 3.15], long: 2.6 })
  WINDOWS.at.forEach((z, index) => [-0.62, -0.42, 0.5].forEach((by, pot) => put(b, `herbs ${pot}`, (one) => herbs(one, { at: HERE, seed: pot + 1, high: 0.16 + 0.05 * (pot % 2), pot: pot % 2 ? "#e6dfcc" : "#1c5a40", colors: pot === 1 ? ["#3f6f4a", "#a9c08a"] : undefined }), { at: [west - 0.02, WINDOWS.sill, z + by + index * 0.06], turn: index * 1.9 + pot })))
  for (const { at, r, high: plate, dome } of Object.values(STANDS)) stand(b, { at, r, high: plate, dome })
  lemons(b, { at: [1.0, COUNTER.high, -0.36] })
  plates(b, { at: [1.34, COUNTER.high, -0.42], count: 11, r: 0.082 })

  // What the mirror shows: the room again behind it, turned about.
  b.group({ at: [0, 0, 2 * back], scale: [1, 1, -1] }, () => {
    windowWall(b)
    b.box(east - west, high, 0.1, { at: [(east + west) / 2, 0, front], color: "#b9b39f", rough: 0.9 })
    // (It stops short of the wall, or it would show as a line in its face.)
    b.box(0.1, high, front - back - 0.2, { at: [2.4, 0, (front + back) / 2 + 0.1], color: "#8f9a86", rough: 0.9 })
    b.box(4, 1.05, 0.7, { at: [1, 0, -0.35], color: "#efeade", rough: 0.4 })
    GLOBES.slice(0, 2).forEach((at) => globe(b, at))
  })
}

export const BUILT = BUILDER.geometry()

// What stands about and is polished or of glass: it shows the room, not the cells of its light, and
// is drawn with the machine's own chrome (bar/Bar.js).
const POLISHED = createBuilder({ edge: 0.004 })
shelved(POLISHED)
// Beside the machine, a cup on its saucer for whoever is next.
const NEXT = [-0.53, COUNTER.high, -0.62]
saucer(POLISHED, { at: NEXT, turn: 0.3 })
demitasse(POLISHED, { at: [NEXT[0], NEXT[1] + 0.0068, NEXT[2]], turn: 0.9 })
saucer(POLISHED, { at: [SERVED[0], 0.745, SERVED[2]], turn: 3.38 })
export const SHINING = POLISHED.geometry()

const STONE = createBuilder({ edge: 0.004 })
slabs(STONE, 0, {})
export const MARBLED = STONE.geometry()

// Everything on this world stands from the start: the second page asks for all of it.
export const EVERYTHING = 100

export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const LAMPS = GLOBES.slice(0, 4).map((at) => ({ at, color: "#ffe3b4", power: 1.4, reach: 5 }))
export const ASSETS = []
export const AIR = []
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }
export const SETTING = {
  sun: 1.35, ambient: 1.7, fog: 0, shadow: [6.6, 7], sunAt: 30, bias: [-0.0003, 0.012], near: 0.045, soft: 1.1,
  shadeBox: [west - 0.45, -0.1, back - 3.2, 4.6, high + 0.1, front],
  bounce: 1.15, shade: 0.9, rim: 0.05, wind: 0.1,
  picture: { exposure: 1.15, contrast: 1.1, colour: 1.04, vignette: 0.14, bloom: 0.35, corners: 0.8, reach: 0.22, shafts: 0.1 },
}
