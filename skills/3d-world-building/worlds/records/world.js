// A record shop in the evening, at ten times life: one unit is a decimetre, so a sleeve is 3.15
// across. Shelves to the ceiling on the left, the street window with its blue wave at the back,
// the counter and its turntable on the right, and two tables of crates down the middle.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. What carries a
// picture (sleeves, spines, labels, the rug, the street) is drawn by the page's own scene
// (shop/Shop.js) from the places given here; what moves and has none is in MOVING.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { fern } from "./flora.js"
import { write } from "./letters.js"

const TAU = Math.PI * 2
const random = seeded(11)
const between = (a, b) => a + (b - a) * random()

// What the shop is made of.
const WALNUT = { color: "#735139", is: "wood", size: 9, rough: 0.46 }
const DARK = { color: "#443024", is: "wood", size: 9, rough: 0.5 }
const END = { color: "#4e3627", is: "wood", size: 9, rough: 0.6 }
const FLOOR = { is: "wood", size: 9, rough: 0.42 }
const PETROL = { color: "#17505a", is: "plaster", size: 9, rough: 0.92 }
const PAINT = { color: "#123f48", is: "painted", size: 9, rough: 0.5 }
const CREAM = { color: "#efe3cb", rough: 0.5 }
const PAPER = { color: "#efe6d2", is: "paper", size: 6, rough: 0.85 }
const TOMATO = { color: "#c2331c", rough: 0.24, glow: 0.09 }
const BRASS = { color: "#b98a45", metal: 1, rough: 0.3 }
const STEEL = { color: "#cfd1d2", metal: 1, rough: 0.2 }
const IRON = { color: "#191614", rough: 0.55 }
const INK = "#1c1713"
const [HOT, RIM] = [new THREE.Color("#fff6d2"), new THREE.Color("#d3ab5a")] // the inside of a lamp, by the bulb and at the rim

export const ROOM = { west: -22, east: 38, north: -20, south: 36, high: 30.5 }
const SHELF = { front: -18.3, deep: 3.7, column: 3.8, row: 3.72, foot: 0.7, from: -19.6, columns: 14, rows: 8 }
export const WINDOW = { x: [-17, 3.2], y: [8.4, 25.2] }

const b = createBuilder({ edge: 0.035 })

// ---------------------------------------------------------------- the room
const { west, east, north, south, high } = ROOM
const across = east - west
const long = south - north
// The floor: long boards on a dark bed, no two quite the same brown.
b.box(across, 0.3, long, { at: [(west + east) / 2, -0.42, (north + south) / 2], edge: 0, color: "#1d130d", rough: 0.9 })
{
  const cut = seeded(3)
  const browns = ["#6d4f39", "#5b4230", "#654a36", "#523b2b", "#725641", "#604531"]
  const wide = 1.5
  for (let x = west; x < east; x += wide) {
    for (let z = north - 14 * cut(), to; z < south; z = to) {
      to = z + 15 + 13 * cut()
      const [from, end] = [Math.max(z, north), Math.min(to, south)]
      b.box(wide - 0.045, 0.12, end - from - 0.045, { at: [x + wide / 2, -0.12, (from + end) / 2], edge: 0, grain: "z", ...FLOOR, color: browns[Math.floor(cut() * browns.length)] })
    }
  }
}
b.box(0.6, high, long, { at: [west - 0.3, 0, (north + south) / 2], edge: 0, ...PETROL })
b.box(0.6, high, long, { at: [east + 0.3, 0, (north + south) / 2], edge: 0, ...PETROL })
b.box(across, 0.6, long, { at: [(west + east) / 2, high, (north + south) / 2], edge: 0, color: "#2a1c15", is: "planks", size: 9, rough: 0.8 })
for (let z = north + 5; z < south; z += 8) b.box(across, 1.0, 0.9, { at: [(west + east) / 2, high - 1, z], ...DARK })
// The back wall, round its window.
const [wx0, wx1] = WINDOW.x
const [wy0, wy1] = WINDOW.y
const back = (x0, x1, y0, y1, made = PETROL) => b.box(x1 - x0, y1 - y0, 0.6, { at: [(x0 + x1) / 2, y0, north - 0.3], edge: 0, ...made })
back(west, wx0, 0, high)
back(wx1, east, 0, high)
back(wx0, wx1, wy1, high)
back(wx0, wx1, 0, wy0)
// Panelling as high as the sill, with a rail along its top.
const dado = (x0, x1, y = 8.0) => {
  b.box(x1 - x0, 0.5, 0.42, { at: [(x0 + x1) / 2, y - 0.5, north + 0.2], ...DARK })
  b.box(x1 - x0, 1.2, 0.3, { at: [(x0 + x1) / 2, 0, north + 0.15], ...DARK })
  const count = Math.max(1, Math.round((x1 - x0) / 3.4))
  const wide = (x1 - x0) / count
  for (let index = 0; index < count; index++) {
    const x = x0 + (index + 0.5) * wide
    b.box(wide - 0.05, y - 1.6, 0.1, { at: [x, 1.15, north + 0.05], ...PAINT })
    b.box(wide - 1.2, y - 2.9, 0.12, { at: [x, 1.8, north + 0.12], edge: 0.06, ...PAINT })
  }
}
dado(wx0 - 1, wx1 + 0.6, wy0)
dado(wx1 + 0.6, east, wy0)

// ---------------------------------------------------------------- the window
{
  const [w, h, z] = [wx1 - wx0, wy1 - wy0, north - 0.1]
  const frame = { ...DARK, color: "#3a2116" }
  b.box(w + 1.2, 0.35, 2.4, { at: [(wx0 + wx1) / 2, wy0 - 0.35, north + 0.7], ...WALNUT })
  for (const x of [wx0, wx1]) b.box(0.6, h + 0.6, 0.9, { at: [x, wy0, z], ...frame })
  b.box(w + 1.2, 0.6, 0.9, { at: [(wx0 + wx1) / 2, wy1, z], ...frame })
  b.box(w + 2.0, 0.28, 1.2, { at: [(wx0 + wx1) / 2, wy1 + 0.6, z + 0.1], ...frame })
  const light = wy0 + h * 0.74
  b.box(w, 0.34, 0.5, { at: [(wx0 + wx1) / 2, light, z], ...frame })
  for (const share of [0.5]) b.box(0.36, h, 0.5, { at: [wx0 + w * share, wy0, z], ...frame })
  for (const share of [0.25, 0.75]) b.box(0.24, h - (light - wy0), 0.4, { at: [wx0 + w * share, light, z], ...frame })
}
// The wave: one length of glass tube on six clips, with the black ends such tubes have.
export const WAVE = { from: -15.2, to: 1.4, y: 17.3, high: 1.7, turns: 2.5, z: north + 0.7 }
const waveAt = (u) => new THREE.Vector3(WAVE.from + (WAVE.to - WAVE.from) * u, WAVE.y + Math.sin(u * WAVE.turns * TAU) * WAVE.high, WAVE.z)
const wavePoints = (u0, u1, count) => Array.from({ length: count }, (_, index) => waveAt(u0 + ((u1 - u0) * index) / (count - 1)).toArray())
b.tube(wavePoints(0.012, 0.988, 90), 0.115, { sides: 10, steps: 220, color: "#58b6ff", glow: 3.2, edge: 0 })
for (const u of [0.0, 0.988]) b.tube(wavePoints(u, u + 0.012, 4), 0.14, { sides: 10, ...IRON })
for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) {
  const at = waveAt(u)
  b.tube([[at.x, at.y, WAVE.z - 0.1], [at.x, at.y, north - 0.1]], 0.035, { sides: 6, color: "#c8d4da", rough: 0.2 })
}
b.tube([waveAt(0).toArray(), [WAVE.from - 0.6, WAVE.y + 1.5, WAVE.z - 0.3], [WAVE.from - 0.7, wy1 - 0.6, WAVE.z - 0.3], [WAVE.from - 0.7, wy1 + 0.4, WAVE.z - 0.5]], 0.03, { sides: 6, ...IRON })

// ---------------------------------------------------------------- the shelves
// A wall of square holes. `HOLES` is the front of each: where its left foot stands, looking at it.
export const HOLES = []
{
  const { front, deep, column, row, foot, from, columns, rows } = SHELF
  const wide = columns * column
  const middle = front - deep / 2
  const top = foot + rows * row
  b.box(deep + 0.1, foot, wide, { at: [middle, 0, from + wide / 2], ...DARK })
  for (let level = 0; level <= rows; level++) b.box(deep, 0.16, wide + 0.16, { at: [middle, foot + level * row - 0.08, from + wide / 2], grain: "z", ...WALNUT })
  for (let index = 0; index <= columns; index++) b.box(deep, top - foot, 0.16, { at: [middle, foot, from + index * column], grain: "y", ...WALNUT })
  b.box(0.12, top - foot, wide, { at: [front - deep + 0.1, foot, from + wide / 2], edge: 0, color: "#22130c", rough: 0.9 })
  b.box(deep + 0.5, 0.5, wide + 0.5, { at: [middle + 0.1, top + 0.08, from + wide / 2], ...DARK })
  for (let index = 0; index < columns; index++) {
    for (let level = 0; level < rows; level++) {
      const z = from + index * column
      const y = foot + level * row + 0.08
      HOLES.push({ x: front, y, z: z + column - 0.08, wide: column - 0.16 })
      // What stands in it, as far as the light is concerned: well back, so that a gap is dark.
      b.box(2.0, 3.0, column - 0.4, { at: [front - 2.5, y, z + column / 2], edge: 0, color: "#3a2a20", rough: 0.95 })
    }
  }
}
// The ladder: hooked over a brass rail, on wheels.
{
  const [y, x, z] = [25.6, SHELF.front + 0.5, -4.4]
  b.tube([[x, y, SHELF.from], [x, y, SHELF.from + SHELF.columns * SHELF.column]], 0.12, { sides: 12, ...BRASS })
  for (let at = SHELF.from + 2; at < 30; at += 7.6) b.box(0.6, 0.24, 0.24, { at: [x - 0.3, y - 0.12, at], ...BRASS })
  const [low, up] = [[x + 5.4, 0.35], [x + 0.25, y + 0.4]]
  const lean = Math.atan2(low[0] - up[0], up[1] - low[1])
  const tall = Math.hypot(low[0] - up[0], up[1] - low[1])
  b.group({ at: [low[0], low[1], z], turn: [0, 0, lean] }, () => {
    for (const side of [-1.55, 1.55]) {
      b.box(0.85, tall, 0.24, { at: [0, 0, side], edge: 0.06, grain: "y", ...WALNUT })
      b.round(0.4, 0.2, { at: [0, -0.02, side + 0.1], turn: [Math.PI / 2, 0, 0], sides: 24, ...IRON })
      b.box(0.5, 1.2, 0.05, { at: [-0.3, tall - 1.1, side + 0.14 * Math.sign(side)], ...BRASS })
    }
    for (let step = 0; step < 8; step++) b.group({ at: [0, 2.4 + step * 2.85, 0], turn: [0, 0, -lean] }, () => b.box(1.0, 0.2, 2.9, { edge: 0.05, grain: "z", ...WALNUT }))
  })
}

// ---------------------------------------------------------------- crates
// Finger-jointed at the corners, low in front so that the first cover shows, with a card in a brass
// holder. The sleeves in one lean back on a rail.
export const CRATE = { wide: 3.7, deep: 5.4, low: 1.45, high: 2.35, wall: 0.14, foot: 0.24 }
function crate(card, pick) {
  const { wide, deep, low, high: tall, wall } = CRATE
  const tone = (value) => ({ ...WALNUT, color: new THREE.Color(WALNUT.color).multiplyScalar(value).getStyle() })
  const [body, dark] = [tone(between(0.86, 1.12)), tone(0.62)]
  b.box(wide - 0.1, 0.1, deep - 0.1, { at: [0, 0.08, 0], ...END })
  b.box(wide - wall * 2, low, wall, { at: [0, 0, deep / 2 - wall / 2], grain: "x", ...body })
  b.box(wide - wall * 2, tall, wall, { at: [0, 0, -deep / 2 + wall / 2], grain: "x", ...body })
  for (const side of [-1, 1]) {
    // A side, with a slot to lift it by, cut from one board and stood on edge.
    const outline = [[-deep / 2 + wall, 0], [deep / 2 - wall, 0], [deep / 2 - wall, tall], [-deep / 2 + 1.5, tall], [-deep / 2 + 0.55, low + 0.25], [-deep / 2 + wall, low]]
    const hole = Array.from({ length: 20 }, (_, index) => {
      const a = (index / 20) * TAU
      return [0.35 + Math.sign(Math.cos(a)) * 0.45 + Math.cos(a) * 0.17, tall - 0.5 + Math.sin(a) * 0.17]
    })
    b.extrude(outline, wall, { holes: [hole], at: [side * (wide / 2 - wall / 2) - wall / 2, 0, 0], turn: [-Math.PI / 2, Math.PI / 2, 0], edge: 0.03, ...body })
    for (const [z, height] of [[deep / 2 - wall / 2, low], [-deep / 2 + wall / 2, tall]]) {
      const count = Math.round(height / 0.29)
      for (let finger = 0; finger < count; finger++) b.box(wall + 0.012, height / count - 0.008, wall + 0.012, { at: [side * (wide / 2 - wall / 2), (finger * height) / count, z], edge: 0.012, ...(finger % 2 ? dark : body) })
    }
  }
  if (card) b.group({ at: [0, 0.42, deep / 2 + 0.01] }, () => {
    b.box(1.5, 0.62, 0.05, { edge: 0.02, ...BRASS })
    b.box(1.32, 0.46, 0.06, { at: [0, 0.08, 0.01], edge: 0.01, ...PAPER })
    write(b, card, { size: 0.24, weight: 0.17, deep: 0.008, at: [0, 0.19, 0.041], color: INK, rough: 0.8 })
  })
  // What it holds, as far as the light is concerned: leaning as the sleeves do, and well inside them.
  const thick = pick ? 1.5 : 2.6
  b.box(2.8, 2.5, thick, { at: [0, 0.3, -deep / 2 + 1.15 + thick / 2], turn: [-0.262, 0, 0], edge: 0, color: "#5e4a3a", rough: 0.9 })
}

// ---------------------------------------------------------------- tables
// A thick top on two trestles, with a board between them for more crates.
export const TABLES = [{ at: [-5, 0, 6.6], long: 17.4, deep: 6.8, top: 6.1 }, { at: [-5.6, 0, -8.6], long: 17.4, deep: 6.8, top: 6.1 }]
for (const { at, long: wide, deep, top } of TABLES) b.group({ at }, () => {
  for (const z of [-1, 0, 1]) b.box(wide - 1.0, 0.36, deep / 3 - 0.02, { at: [0, top - 0.36, (z * deep) / 3], edge: 0.05, grain: "x", ...WALNUT })
  for (const side of [-1, 1]) b.box(0.5, 0.38, deep + 0.04, { at: [side * (wide / 2 - 0.25), top - 0.37, 0], edge: 0.05, grain: "z", ...WALNUT })
  for (const x of [-wide / 2 + 2.2, wide / 2 - 2.2]) {
    b.box(0.5, 0.7, deep - 0.6, { at: [x, top - 1.06, 0], edge: 0.05, grain: "z", ...DARK })
    for (const z of [-1, 1]) for (const lean of [-1, 1]) {
      b.box(0.42, top - 0.7, 0.42, { at: [x + lean * 0.75, 0, z * (deep / 2 - 0.55)], turn: [0, 0, lean * 0.13], edge: 0.05, grain: "y", ...DARK })
    }
    for (const z of [-1, 1]) b.box(1.7, 0.36, 0.2, { at: [x, 1.5, z * (deep / 2 - 0.55)], ...DARK })
    b.box(0.3, 0.36, deep - 1.1, { at: [x, 1.5, 0], grain: "z", ...DARK })
  }
  b.box(wide - 2.4, 0.24, deep - 1.5, { at: [0, 1.86, 0], grain: "x", ...DARK })
})

// Where the chosen sleeve is held up to be looked at, above the crate, and the two lights that find its
// grooves there: a warm one from the right and a blue one from the left.
export const SHOW = { at: [-0.4, 14.9, 8], turn: [-0.15, 0.16, 0], key: [10, 24, 17], cool: [-13, 12, 17] }

// Every crate: where its middle stands, and how full it is. The first is the one the page looks into.
const onTable = (table, x, z = 0) => [TABLES[table].at[0] + x, TABLES[table].top, TABLES[table].at[2] + z]
export const PICK = onTable(0, 6.05)
export const CRATES = [
  { at: PICK, card: "Local", pick: true },
  { at: onTable(0, -6.1), card: "Folk", full: 30, first: 16 },
  { at: onTable(0, -2.05), card: "Soul", full: 27, first: 10 },
  { at: onTable(0, 2), card: "Disco", full: 24, first: 9 },
  { at: onTable(1, -6.1), card: "Film", full: 28, first: 21 },
  { at: onTable(1, -2.05), card: "Choir", full: 30, first: 12 },
  { at: onTable(1, 2), card: "Tunes", full: 25, first: 14 },
  { at: onTable(1, 6.05), card: "Loud", full: 29, first: 22 },
  { at: [-10.2, 2.1, 6.6], full: 26, first: 17 },
  { at: [-6.1, 2.1, 6.6], full: 22, first: 21 },
  { at: [-2, 2.1, 6.6], full: 27, first: 8 },
  { at: [-10.8, 2.1, -8.2], full: 24, first: 13 },
  { at: [-6.6, 2.1, -8.2], full: 28, first: 20 },
  { at: [-2.4, 2.1, -8.2], full: 23, first: 11 },
]
for (const { at, card, pick } of CRATES) b.group({ at }, () => crate(card, pick))

// ---------------------------------------------------------------- the counter
export const COUNTER = { from: [11.4, -15.6], to: [33, -8.4], top: 9.2 }
{
  const { from: [x0, z0], to: [x1, z1], top } = COUNTER
  const [w, d, x, z] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2]
  for (const strip of [-1, 0, 1]) b.box(w + 0.7, 0.5, (d + 0.7) / 3 - 0.02, { at: [x, top - 0.5, z + (strip * (d + 0.7)) / 3], edge: 0.06, grain: "x", ...WALNUT })
  b.box(w, top - 1.4, d - 0.4, { at: [x, 0.9, z], edge: 0, color: "#0d2b31", rough: 0.8 })
  b.box(w - 0.5, 0.95, d - 0.9, { at: [x, 0, z], ...IRON })
  b.box(w + 0.1, 0.4, d + 0.05, { at: [x, top - 0.92, z], edge: 0.05, grain: "x", ...DARK })
  const boards = Math.round(w / 1.2)
  const front = { edge: 0.07, grain: "y", ...PAINT, color: "#1c5966" }
  for (let index = 0; index < boards; index++) b.box(w / boards - 0.06, top - 1.85, 0.2, { at: [x0 + ((index + 0.5) * w) / boards, 0.92, z1 - 0.12], ...front })
  for (let index = 0; index < 6; index++) b.box(0.2, top - 1.85, d / 6 - 0.06, { at: [x0 + 0.1, 0.92, z0 + ((index + 0.5) * d) / 6], ...front })
  // A brass rail for the feet, along the front and round the corner.
  const [rx, ry, rz] = [x0 - 0.75, 1.75, z1 + 0.75]
  b.tube([[rx, ry, rz], [x1, ry, rz]], 0.15, { sides: 16, ...BRASS })
  b.tube([[rx, ry, rz], [rx, ry, z0 + 0.6]], 0.15, { sides: 16, ...BRASS })
  for (const at of [[rx, ry, rz], [rx, ry, z0 + 0.6]]) b.ball(0.27, { at, detail: 3, ...BRASS })
  const arm = (from, to) => {
    b.tube([from, to], 0.09, { sides: 12, ...BRASS })
    b.ball(0.2, { at: from, detail: 2, ...BRASS })
  }
  for (let ax = x0 + 1.8; ax < x1; ax += 4.8) arm([ax, ry, rz], [ax, ry, z1 - 0.1])
  arm([rx, ry, z1 - 3.2], [x0 + 0.1, ry, z1 - 3.2])
}

// ---------------------------------------------------------------- the turntable
// Its platter's middle, at the height the disc lies.
export const DECK = { at: [16.4, 0, -12], arm: [2.05, -1.28], strobe: [-1.34, 1.2] }
DECK.at[1] = COUNTER.top + 1.36
{
  const [x, , z] = DECK.at
  const y = COUNTER.top
  b.group({ at: [x, y, z] }, () => {
    for (const [fx, fz] of [[-1.6, -1.5], [2.3, -1.5], [-1.6, 1.5], [2.3, 1.5]]) {
      b.round(0.3, 0.22, { at: [fx, 0, fz], edge: 0.05, sides: 28, ...IRON })
      b.round(0.31, 0.05, { at: [fx, 0.13, fz], edge: 0.02, sides: 28, ...STEEL })
    }
    // The plinth: walnut, with a dark metal plate let into its top.
    b.box(4.8, 0.72, 4.0, { at: [0.36, 0.2, 0], edge: 0.09, grain: "x", ...WALNUT, rough: 0.34 })
    b.box(4.44, 0.05, 3.64, { at: [0.36, 0.9, 0], edge: 0.03, color: "#1b1917", is: "brushed", size: 6, rough: 0.42 })
    // The well the platter turns in.
    b.lathe([[1.66, 0.95], [1.62, 0.962], [1.58, 0.955]], { sides: 96, ...STEEL })
    // Start, and the slide that sets the speed.
    b.round(0.17, 0.06, { at: [-1.55, 0.95, 1.5], edge: 0.02, sides: 32, ...STEEL })
    b.box(0.12, 0.02, 1.5, { at: [2.44, 0.945, 0.85], edge: 0.004, color: "#070605", rough: 0.6 })
    b.box(0.34, 0.12, 0.2, { at: [2.44, 0.95, 0.72], edge: 0.03, ...STEEL })
    for (let mark = -5; mark <= 5; mark++) b.box(mark % 5 ? 0.07 : 0.13, 0.006, 0.012, { at: [2.66, 0.95, 0.85 + mark * 0.13], edge: 0, ...CREAM })
    // The little lamp that shines on the platter's dots.
    const [lx, lz] = DECK.strobe
    b.round(0.115, 0.27, { at: [lx, 0.94, lz], edge: 0.03, sides: 32, ...IRON, rough: 0.3 })
    // The arm's post, its rest, and the lever that lowers it.
    const [ax, az] = DECK.arm
    b.round(0.52, 0.12, { at: [ax, 0.94, az], edge: 0.03, sides: 48, ...STEEL })
    b.round(0.36, 0.2, { at: [ax, 1.04, az], edge: 0.03, sides: 40, ...IRON })
    b.cylinder(0.17, 0.19, 0.24, { at: [ax, 1.2, az], sides: 28, ...STEEL })
    for (const side of [-1, 1]) {
      b.box(0.07, 0.54, 0.2, { at: [ax + side * 0.27, 1.36, az], edge: 0.02, ...STEEL })
      b.round(0.062, 0.035, { at: [ax + side * 0.3, 1.68, az], turn: [0, 0, -side * Math.PI / 2], edge: 0.01, sides: 28, ...BRASS })
    }
    b.box(0.61, 0.07, 0.2, { at: [ax, 1.35, az], edge: 0.02, ...STEEL })
    b.cylinder(0.05, 0.05, 0.64, { at: [ax + 0.04, 0.94, az + 1.15], sides: 16, ...STEEL })
    b.box(0.3, 0.05, 0.12, { at: [ax + 0.04, 1.575, az + 1.15], edge: 0.02, ...IRON })
    b.box(0.05, 0.16, 0.12, { at: [ax - 0.09, 1.59, az + 1.15], edge: 0.02, ...IRON })
    b.cylinder(0.035, 0.035, 0.4, { at: [ax + 0.45, 1.05, az + 0.42], sides: 12, turn: [0.5, 0, 0], ...STEEL })
    b.ball(0.07, { at: [ax + 0.45, 1.36, az + 0.6], ...IRON })
  })
}

// The arm: a tube with a double bend, the shell and cartridge at one end and the weight at the other.
// It is made lying along z with its bearing at its own origin; `home.js` lifts, swings and lowers it.
const armY = COUNTER.top + 1.68
const VINYL = DECK.at[1] + 0.022 // the top of a disc on the platter
export const STYLUS = { below: armY - VINYL }
export const MOVING = []
{
  const a = createBuilder({ edge: 0.015 })
  const shell = 0.38 // how far the shell is turned in, so that it lies along the groove
  a.tube([[0, 0, -0.62], [0, 0, 0.35], [0.0, 0, 0.7], [0.14, 0, 1.12], [0.2, 0, 1.5], [0.12, 0, 1.86], [0.03, 0, 2.06]], 0.05, { sides: 22, steps: 110, ...STEEL })
  a.round(0.15, 0.36, { at: [0, 0, -0.18], turn: [Math.PI / 2, 0, 0], edge: 0.02, sides: 32, ...STEEL })
  a.cylinder(0.045, 0.045, 0.5, { at: [0.25, 0, 0], turn: [0, 0, Math.PI / 2], sides: 14, ...STEEL })
  // The weight, its ring of marks and the end of the shaft.
  a.round(0.26, 0.36, { at: [0, 0, -0.98], turn: [Math.PI / 2, 0, 0], edge: 0.04, sides: 48, ...IRON, rough: 0.35 })
  for (const z of [-0.88, -0.8]) a.round(0.268, 0.045, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], edge: 0.016, sides: 48, ...IRON, rough: 0.35 })
  a.round(0.235, 0.09, { at: [0, 0, -0.62], turn: [Math.PI / 2, 0, 0], edge: 0.01, sides: 48, color: "#d9d6cc", rough: 0.4 })
  for (let mark = 0; mark < 24; mark++) {
    const at = (mark / 24) * TAU
    a.box(0.008, 0.03, 0.05, { at: [Math.sin(at) * 0.236, Math.cos(at) * 0.236 - 0.015, -0.575], turn: [0, 0, -at], edge: 0, color: INK })
  }
  a.round(0.07, 0.1, { at: [0, 0, -1.07], turn: [Math.PI / 2, 0, 0], edge: 0.02, sides: 24, ...STEEL })
  // Everything past the collar: the slotted shell, the cartridge hung under it by two screws, the holder
  // that plugs into its front, and from under that the lever with its point.
  const tip = 0.735
  a.group({ at: [0.03, 0, 2.02], turn: -shell }, () => {
    const ALLOY = { color: "#c4c6c6", metal: 1, rough: 0.26, is: "brushed", size: 3 }
    const round = (x, z, rx, rz, count = 20) => Array.from({ length: count }, (_, index) => {
      const at = (index / count) * TAU
      return [x + Math.cos(at) * rx, z + Math.sign(Math.sin(at)) * (rz - rx) + Math.sin(at) * rx]
    })
    a.round(0.082, 0.15, { at: [0, 0, -0.02], turn: [Math.PI / 2, 0, 0], edge: 0.012, sides: 36, ...STEEL })
    for (const z of [0.0, 0.025, 0.05]) a.round(0.0865, 0.012, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], edge: 0.004, sides: 36, ...IRON })
    a.box(0.11, 0.05, 0.14, { at: [0, -0.052, 0.12], edge: 0.014, ...ALLOY })
    // The shell.
    const plate = [[-0.062, 0.14], [-0.128, 0.2], [-0.148, 0.24], [-0.148, 0.63], [-0.138, 0.665], [-0.108, 0.685], [0.108, 0.685], [0.138, 0.665], [0.148, 0.63], [0.148, 0.24], [0.128, 0.2], [0.062, 0.14]]
    a.extrude(plate, 0.034, { at: [0, -0.046, 0], edge: 0.008, holes: [round(-0.082, 0.4, 0.021, 0.12), round(0.082, 0.4, 0.021, 0.12), round(-0.05, 0.6, 0.017, 0.017), round(0, 0.6, 0.017, 0.017), round(0.05, 0.6, 0.017, 0.017)], ...ALLOY })
    for (const side of [-0.082, 0.082]) {
      a.round(0.04, 0.007, { at: [side, -0.012, 0.4], edge: 0.002, sides: 28, ...STEEL })
      a.round(0.032, 0.024, { at: [side, -0.006, 0.4], edge: 0.007, sides: 28, ...BRASS })
      a.box(0.05, 0.003, 0.009, { at: [side, 0.0165, 0.4], turn: side * 7, edge: 0, color: "#2a1b0b", rough: 0.6 })
    }
    // The strip a finger lifts it by, curling up from the edge of the shell.
    const strip = [[0.13, -0.029, 0.056], [0.185, -0.029, 0.054], [0.235, -0.022, 0.05], [0.278, -0.002, 0.046], [0.306, 0.03, 0.042], [0.318, 0.062, 0.034], [0.321, 0.076, 0.018]]
    a.skin(strip.map(([x, y, wide], index) => {
      const [from, to] = [strip[Math.max(0, index - 1)], strip[Math.min(strip.length - 1, index + 1)]]
      const long = Math.hypot(to[0] - from[0], to[1] - from[1])
      const [nx, ny] = [(-(to[1] - from[1]) / long) * 0.0055, ((to[0] - from[0]) / long) * 0.0055]
      return [[-0.5, -0.4], [-0.5, 0.4], [-0.42, 1], [0.42, 1], [0.5, 0.4], [0.5, -0.4], [0.42, -1], [-0.42, -1]].map(([across, off]) => [x + nx * off, y + ny * off, 0.535 + across * wide])
    }), { closed: true, caps: true, along: 3, ...STEEL })
    // A shape with this outline seen from the side: [z, y] from the shell down.
    const top = -0.047
    const side = (outline, wide, made) => a.extrude(outline.map(([z, y]) => [-z, top + y]), wide, { at: [wide / 2, 0, 0], turn: [-Math.PI / 2, Math.PI / 2, 0], ...made })
    side([[0.215, 0], [0.6, 0], [0.614, -0.014], [0.614, -0.092], [0.372, -0.092], [0.372, -0.142], [0.246, -0.142], [0.215, -0.112]], 0.206, { edge: 0.01, ...TOMATO, rough: 0.2 })
    side([[0.379, -0.099], [0.628, -0.099], [0.65, -0.12], [0.65, -0.142], [0.6, -0.198], [0.42, -0.198], [0.379, -0.16]], 0.172, { edge: 0.008, ...CREAM, rough: 0.5 })
    side([[0.38, -0.088], [0.61, -0.088], [0.61, -0.103], [0.38, -0.103]], 0.15, { edge: 0, ...IRON })
    // The shop's wave on its cheek, and the finger grips of the holder.
    for (const cheek of [-1, 1]) {
      a.tube(Array.from({ length: 33 }, (_, index) => [cheek * 0.1035, top - 0.046 + Math.sin((index / 32) * 2 * TAU) * 0.0115, 0.33 + (index / 32) * 0.12]), 0.0034, { sides: 6, steps: 90, ...CREAM })
      for (let rib = 0; rib < 5; rib++) a.box(0.006, 0.05, 0.007, { at: [cheek * 0.0865, top - 0.18, 0.44 + rib * 0.021], edge: 0.002, ...CREAM, color: "#cdbf9f" })
    }
    // Its four wires, on four pins.
    for (const [x, colour] of [[-0.066, "#b3321d"], [-0.022, "#2c7475"], [0.022, "#e9dfc8"], [0.066, "#e09a2c"]]) {
      a.cylinder(0.0085, 0.0085, 0.035, { at: [x, top - 0.05, 0.218], turn: [-Math.PI / 2, 0, 0], sides: 10, ...BRASS })
      a.tube([[x, top - 0.05, 0.19], [x * 1.25, top - 0.052, 0.155], [x * 0.9, top - 0.03, 0.11], [x * 0.55, -0.035, 0.07]], 0.0085, { sides: 8, steps: 24, color: colour, rough: 0.5 })
    }
    // The lever, thinner toward its end, and the point it holds in the groove.
    const foot = 0.034 - STYLUS.below
    a.tube([[0, top - 0.186, 0.56], [0, (top - 0.186 + foot) / 2 - 0.002, (0.56 + tip) / 2], [0, foot, tip + 0.006]], (u) => 0.0092 - u * 0.0034, { sides: 12, steps: 16, caps: true, ...STEEL })
    a.cylinder(0.0074, 0.0062, 0.016, { at: [0, foot - 0.013, tip], sides: 12, ...BRASS })
    a.cone(0.0062, 0.0215, { at: [0, foot - 0.013, tip], turn: [Math.PI, 0, 0], sides: 8, flat: true, color: "#2c2f33", rough: 0.12 })
  })
  STYLUS.at = [0.03 - Math.sin(shell) * tip, 2.02 + Math.cos(shell) * tip]
  MOVING.push({ id: "arm", geometry: a.geometry(), at: [DECK.at[0] + DECK.arm[0], armY, DECK.at[2] + DECK.arm[1]] })
}
// How far the arm turns to stand its point on a groove of a radius (from lying straight to the front).
export const armTurn = (radius) => {
  const [ax, az] = DECK.arm
  const [sx, sz] = STYLUS.at
  const [far, reach] = [Math.hypot(ax, az), Math.hypot(sx, sz)]
  const open = Math.acos((far * far + reach * reach - radius * radius) / (2 * far * reach))
  return Math.atan2(-ax, -az) + open - Math.atan2(sx, sz)
}

// ---------------------------------------------------------------- on the counter
// The little easel the sleeve stands on while its record plays.
export const EASEL = { at: [12.75, COUNTER.top, -12.9], turn: 0.24, lean: -0.2 }
b.group({ at: EASEL.at, turn: EASEL.turn }, () => {
  b.box(3.0, 0.24, 0.85, { at: [0, 0, 0.12], edge: 0.05, ...WALNUT })
  b.box(3.0, 0.16, 0.12, { at: [0, 0.24, 0.42], edge: 0.03, ...WALNUT })
  b.box(0.9, 2.2, 0.12, { at: [0, 0.2, -0.24], turn: [-0.2, 0, 0], edge: 0.03, ...WALNUT })
})
// The red lamp that leans over the deck.
export const TASK = { at: [14.8, COUNTER.top, -15.1], elbow: [13.0, COUNTER.top + 4.4, -15.4], head: [15.8, COUNTER.top + 5.4, -13.9] }
{
  const { at, elbow, head } = TASK
  b.round(0.95, 0.24, { at, edge: 0.08, sides: 48, ...TOMATO })
  const rod = (from, to, radius, made) => b.tube([from, to], radius, { sides: 12, ...made })
  rod([at[0], at[1] + 0.2, at[2]], elbow, 0.09, BRASS)
  rod([at[0] - 0.28, at[1] + 0.2, at[2]], [elbow[0] - 0.24, elbow[1] - 0.1, elbow[2]], 0.05, BRASS)
  rod(elbow, [head[0] - 0.4, head[1] + 1.3, head[2] - 0.1], 0.09, BRASS)
  b.round(0.2, 0.34, { at: [elbow[0], elbow[1], elbow[2] - 0.17], turn: [Math.PI / 2, 0, 0], edge: 0.04, sides: 24, ...TOMATO })
  b.group({ at: head, turn: [-0.24, 0, 0.3] }, () => {
    shade(0.78, TOMATO)
    b.ball(0.32, { at: [0, 0.3, 0], color: "#ffe6a6", glow: 2.6, detail: 3 })
  })
}
// A dome of enamelled steel: outside in colour, with its collar, and cream within, where the light of the
// bulb falls away toward the rim.
function shade(size, colour) {
  b.lathe([[1.62, 0.0], [1.68, 0.02], [1.68, 0.1], [1.5, 0.62], [1.12, 1.12], [0.66, 1.42], [0.4, 1.52], [0.36, 1.95], [0.0001, 1.98]].map(([r, y]) => [r * size, y * size]), { sides: 72, ...colour })
  b.lathe([[0.3, 1.4], [0.47, 1.38], [0.64, 1.34], [0.86, 1.22], [1.06, 1.05], [1.27, 0.83], [1.44, 0.58], [1.55, 0.3], [1.62, 0.0]].map(([r, y]) => [r * size, y * size]), {
    sides: 72, rough: 0.5, glow: 0.72, paint: (x, y, z) => `#${HOT.clone().lerp(RIM, Math.min(1, Math.max(0, Math.hypot(x, z) / size - 0.45) / 1.17) ** 0.8).getHexString()}`,
  })
  b.lathe([[0.42, 1.5], [0.44, 1.54], [0.44, 1.62], [0.38, 1.66]].map(([r, y]) => [r * size, y * size]), { sides: 40, ...BRASS })
}
// Lamps that hang: where the foot of each dome is.
export const PENDANTS = [
  { at: [1.2, 23.6, 10.8], colour: TOMATO }, { at: [-8.8, 23.6, 10.4], colour: TOMATO },
  { at: [-1.6, 20.8, -5.0], colour: TOMATO }, { at: [-10.6, 20.8, -5.0], colour: TOMATO },
  { at: [27, 20.2, -9.6], colour: TOMATO },
]
for (const { at, colour } of PENDANTS) b.group({ at }, () => {
  shade(1.25, colour)
  b.ball(0.5, { at: [0, 0.5, 0], color: "#ffe6a6", glow: 2.6, detail: 3 })
  b.tube([[0, 2.4, 0], [0, high - at[1], 0]], 0.045, { sides: 8, ...IRON })
  b.round(0.45, 0.25, { at: [0, high - at[1] - 0.25, 0], ...IRON })
})

// Two narrow ledges on the wall behind, for covers shown full face.
export const LEDGES = [{ x: [12.4, 37], y: 19.3 }, { x: [12.4, 37], y: 23.7 }]
for (const { x, y } of LEDGES) {
  b.box(x[1] - x[0], 0.16, 0.62, { at: [(x[0] + x[1]) / 2, y - 0.16, north + 0.31], grain: "x", ...WALNUT })
  b.box(x[1] - x[0], 0.3, 0.1, { at: [(x[0] + x[1]) / 2, y - 0.1, north + 0.6], edge: 0.02, grain: "x", ...WALNUT })
}

// Paper bags with the shop's wave on them. The front one takes the sleeves that are bought.
export const BAG = { at: [22.0, COUNTER.top, -14.8], turn: -0.2 }
const bag = (at, turn, colour = "#c79c68") => b.group({ at, turn }, () => {
  const [w, h, d, t] = [3.7, 2.7, 1.3, 0.04]
  const kraft = { color: colour, is: "paper", size: 6, rough: 0.9, edge: 0.012 }
  b.box(w, h, t, { at: [0, 0, d / 2], ...kraft })
  b.box(w, h, t, { at: [0, 0, -d / 2], ...kraft })
  for (const side of [-1, 1]) {
    b.box(t, h, d / 2 + 0.03, { at: [side * (w / 2 - 0.05), 0, d / 4], turn: [0, side * 0.12, 0], ...kraft })
    b.box(t, h, d / 2 + 0.03, { at: [side * (w / 2 - 0.05), 0, -d / 4], turn: [0, -side * 0.12, 0], ...kraft })
  }
  b.box(w, t, d, { ...kraft })
  for (const side of [-1, 1]) b.tube([[-0.8, h - 0.4, side * (d / 2 + 0.03)], [-0.74, h + 0.5, side * (d / 2 + 0.05)], [0, h + 0.95, side * (d / 2 + 0.12)], [0.74, h + 0.5, side * (d / 2 + 0.05)], [0.8, h - 0.4, side * (d / 2 + 0.03)]], 0.04, { sides: 8, steps: 40, color: "#a5763f", rough: 0.9 })
  b.tube(Array.from({ length: 41 }, (_, index) => [-0.72 + index * 0.036, 2.02 + Math.sin((index / 40) * 2 * TAU) * 0.17, d / 2 + t / 2]), 0.055, { sides: 8, steps: 120, color: "#123f48", rough: 0.8, scale: [1, 1, 1] })
})
bag(BAG.at, BAG.turn)

// ---------------------------------------------------------------- things about
// A pile of sleeves waiting to be put away, and headphones on their hook.
export const PILES = [{ at: [28, COUNTER.top, -13.4], count: 16, turn: 0.3 }]
// A plant on the sill, in a glazed pot, and one on top of the shelves.
const pot = (at, size, colour) => b.group({ at, scale: size }, () => {
  b.lathe([[0.0001, 0], [0.72, 0], [0.8, 0.06], [1.02, 1.5], [1.08, 1.56], [1.08, 1.78], [1.0, 1.8], [0.94, 1.7], [0.9, 1.4], [0.0001, 1.4]], { sides: 56, edge: 0.03, ...colour })
  b.round(0.9, 0.06, { at: [0, 1.44, 0], color: "#2a1a10", rough: 1 })
})
pot([1.6, WINDOW.y[0], north + 1.1], 0.62, { ...PAINT, color: "#1a5a63", rough: 0.2 })
pot([7.2, 0, -16.6], 1.5, { color: "#d9cdb4", rough: 0.32 })
export const SCATTER = [
  { geometry: fern({ seed: 5, fronds: 12, length: 2.6, colors: ["#23482a", "#6f9a44"] }), spots: [{ at: [1.6, WINDOW.y[0] + 0.9, north + 1.1], turn: 0.3, scale: 0.8 }] },
  { geometry: fern({ seed: 9, fronds: 17, length: 7.4, colors: ["#1f4327", "#6a9440"] }), spots: [{ at: [7.2, 2.2, -16.6], turn: 0.4, scale: 1 }] },
]

export const RUG = { at: [7.3, 0.05, -7.4], size: [7.2, 10.8] }

export const BUILT = b.geometry()

// ---------------------------------------------------------------- light
const WARM = "#ffdba0"
// A hanging lamp shines from just under its rim: inside its own bulb, its shadows would take all of it.
const lamp = ({ at }, power, more) => ({ at: [at[0], at[1] - 0.12, at[2]], aim: [0, -1, 0], color: WARM, power, reach: 60, wide: 1.12, soft: 0.75, ...more })
export const LAMPS = [
  lamp(PENDANTS[0], 520, { shadow: true, aim: [0, -1, -0.12] }),
  lamp(PENDANTS[1], 1060, { aim: [0, -1, -0.12] }),
  { at: [WAVE.from + 8.3, WAVE.y - 1, WAVE.z + 5], color: "#2fa2ff", power: 150, reach: 44 },
  { at: [TASK.head[0], TASK.head[1] + 0.2, TASK.head[2]], aim: [0.26, -1, 0.3], color: "#ffe4b0", power: 150, reach: 40, wide: 1.0, soft: 0.8 },
  lamp(PENDANTS[2], 520),
  lamp(PENDANTS[3], 520),
  // One over the aisle, set on the crate the page looks into and on what is taken out of it.
  { at: [9, 26, 21], aim: [-9.0, -12.4, -13], color: "#ffe8ba", power: 1180, reach: 60, wide: 0.42, soft: 0.8 },
  // One low behind the counter, so that the arm and the lamp stand against a lit wall.
  { at: [18.6, 9.6, -17.0], aim: [0, 0.05, -1], color: WARM, power: 74, reach: 26, wide: 1.3, soft: 1 },
  // And one high in front, on the covers above it and the counter.
  { at: [21, 28.6, -3], aim: [0, -1, -0.62], color: WARM, power: 900, reach: 50, wide: 0.86, soft: 0.9 },
  // The strip along the top of the shelves, that washes down their spines.
  { at: [-9, 28.6, -10], aim: [-1, -1.1, 0], color: WARM, power: 520, reach: 60, wide: 1.0, soft: 0.9 },
  { at: [-9, 28.6, 9], aim: [-1, -1.1, 0], color: WARM, power: 520, reach: 60, wide: 1.0, soft: 0.9 },
]
// What the lamps, the platter and the arm shine with: a long warm light overhead, the window's blue, and
// a dim one from the room.
export const PANELS = [
  { at: [18, 27, 2], to: [15, 10, -12], size: [16, 7], color: "#ffe2ae", power: 0.9 },
  { at: [-2, 17, -8], to: [16, 11, -12], size: [9, 10], color: "#6fb4ff", power: 0.8 },
  { at: [26, 13, 6], to: [17, 10, -12], size: [9, 8], color: "#ffd89c", power: 0.5 },
  // A long one high on the wall, for the line of light along the arm.
  { at: [22, 18.6, -19], to: DECK.at, size: [10, 1.7], color: "#fff0d2", power: 3.4 },
  // And a low one in front, for the dots round the platter and the front of the plinth.
  { at: [15.5, 9.6, 3], to: [16.4, 10.2, -12], size: [16, 4], color: "#ffffff", power: 1.5 },
]
// The vinyl on the platter gives back the arm, the lamp and the light on the wall.
export const MIRROR = { y: VINYL, strength: 0.8, scale: 0.6, reach: 0.014 }
export const BEAMS = PENDANTS.slice(0, 4).map(({ at }) => ({ from: [at[0], at[1] + 0.2, at[2]], to: [at[0], 6, at[2]], width: [3.4, 15], color: "#ffcb80", strength: 0.03, when: "always", fade: 2 }))
export const AIR = []
export const TERRAIN = null
export const WATER = []
export const GLASS = []
export const ASSETS = []

export const SETTING = {
  sun: 0, ambient: 0.34, fog: 0, shadow: [30, 60], sunAt: 60, bias: [-0.0004, 0.05], near: 0.5, evenFog: true, mist: 0, sunHaze: 0,
  shade: 1.15, shadeBox: [-22.4, -0.4, -20.6, 32, 30.8, 24], rim: 0.12, bounce: 1.1, lampShade: 4, soft: 1.5,
  picture: { exposure: 1.05, contrast: 1.08, colour: 1.06, vignette: 0.24, bloom: 0.42, corners: 0.5, reach: 1.4 },
}
export const EVERYTHING = 4
