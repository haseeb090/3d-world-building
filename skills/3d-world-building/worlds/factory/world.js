// A steel works at first light: one long hall with a saw-tooth roof, the low sun coming in through
// it, and a line of robots welding pressed panels. It is here as an example of a place whose light
// is told as a story (dark, then its lamps bay by bay, then the arcs), and of machines good enough
// to stand close to.
//
// This file is the hall and what stands still in it. What moves, and the light it gives, is in
// Line.js, with its parts beside it: robot.js (their shapes, and how they reach), panels.js (the
// pressings), weld.js (when each arc burns).
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up.
// The hall runs along z: the visitor comes in at the +z end and goes toward -z, to the dock.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { pine } from "./flora.js"

const random = seeded(47)
const between = (low, high) => low + (high - low) * random()
const pick = (list) => list[Math.floor(random() * list.length)]
const UP = new THREE.Vector3(0, 1, 0)
const TAU = Math.PI * 2

// ---------------------------------------------------------------- the measure of it
export const HALL = { wide: 13, back: 18.5, dock: -64, bay: 7.5, gutter: 9.1, ridge: 11.9 }
const { wide: HX, back: BACK, dock: DOCK, bay: BAY, gutter: GUTTER, ridge: RIDGE } = HALL
const FRAMES = Array.from({ length: Math.round((BACK - DOCK) / BAY) + 1 }, (_, index) => BACK - index * BAY)
const LONG = BACK - DOCK
const MID = (BACK + DOCK) / 2

// The line: its middle, and where its stations stand along it.
const LINE = { x: 3.2, top: 0.5, stations: Array.from({ length: 9 }, (_, index) => -index * 5), reach: 2.85 }
const AISLE = [-9.4, -3.6]
export const DOOR = { x: -6.6, wide: 5.6, high: 5.4 }
// The high-bay lamps: rows across, one a bay. Line.js lights them.
export const LAMP_ROWS = [-6.5, LINE.x - 3.1, LINE.x + 3.1, 11]
export const LAMP_HIGH = 8.75
export const LAMP_BAYS = FRAMES.slice(0, -1).map((z) => z - BAY / 2)

// ---------------------------------------------------------------- what it is made of
const STEEL = { color: "#39474d", is: "painted", size: 3, rough: 0.5, dark: 0.8, light: 1.15 }
const GIRDER = { color: "#4b5a5e", is: "painted", size: 3, rough: 0.46, dark: 0.82, light: 1.12 }
const CLAD = { color: "#2c3a40", is: "painted", size: 5, rough: 0.55, dark: 0.8, light: 1.1 }
const ROOF = { color: "#35424a", rough: 0.8 }
const BLOCK = { color: "#2e3a3f", is: "concrete", rough: 0.55 }
const SIGNAL = { color: "#f8c800", is: "painted", size: 2, rough: 0.34, dark: 0.86, light: 1.08 }
const CRANE = { color: "#f0ae08", is: "painted", size: 3, rough: 0.36, dark: 0.86, light: 1.08 }
const DARK = { color: "#15191b", rough: 0.6 }
const IRON = { color: "#565b5d", is: "cast", size: 2, rough: 0.5 }
const DUCT = { color: "#97a1a5", is: "brushed", size: 2, rough: 0.56 }
const ZINC = { color: "#a9b1b4", is: "brushed", size: 2, rough: 0.38 }
const PETROL = { color: "#0b3c50", is: "painted", size: 2, rough: 0.34, dark: 0.84, light: 1.1 }
const RED = { color: "#c01a0c", is: "painted", size: 2, rough: 0.3 }
const GREY = { color: "#a9b3b5", is: "painted", size: 2, rough: 0.36, dark: 0.92, light: 1.05 }
const RUBBER = { color: "#0f1112", is: "rubber", rough: 0.7 }

const b = createBuilder()
// A straight member from one point to another.
function between2(builder, from, to, make) {
  const along = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const length = along.length()
  const geometry = make(length)
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along.normalize())).translate(from[0], from[1], from[2])
  return geometry
}
const bar = (builder, from, to, w, d, options) => builder.add(between2(builder, from, to, (length) => new THREE.BoxGeometry(w, length, d).translate(0, length / 2, 0)), options)
const rod = (builder, from, to, r, options) => builder.add(between2(builder, from, to, (length) => new THREE.CylinderGeometry(r, r, length, options.sides || 8, 1, true).translate(0, length / 2, 0)), options)
const rivet = (builder, at, turn, options, r = 0.017) => builder.lathe([[r, 0], [r * 0.8, r * 0.5], [0.0001, r * 0.72]], { at, turn, sides: 6, ...options })

// Soft noise over a plane, 0 to 1, for what wears unevenly.
const NOISE = Array.from({ length: 4096 }, () => random())
const noise = (x, z) => {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [a, c] = [x - i, z - j].map((f) => f * f * (3 - 2 * f))
  const read = (di, dj) => NOISE[(((j + dj) & 63) << 6) | ((i + di) & 63)]
  return (read(0, 0) * (1 - a) + read(1, 0) * a) * (1 - c) + (read(0, 1) * (1 - a) + read(1, 1) * a) * c
}
const cloudy = (x, z) => noise(x, z) * 0.55 + noise(x * 2.3 + 7, z * 2.3) * 0.28 + noise(x * 5.1, z * 5.1 + 3) * 0.17

// ---------------------------------------------------------------- the floor
// Ground epoxy, laid in bays, polished by a night's washing: it gives back what stands over it.
// (What stands on it stands this much clear: the mirror cuts off all that lies in its own plane, and
// would look in through the bottom of a thing whose underside it had lost.)
const CLEAR = 0.004
const FLOOR = "#26323a"
const EPOXY = { color: FLOOR, is: "concrete", size: 2.6, rough: 0.17, vary: 0.24, bump: 0.08, dark: 0.8, light: 1.14 }
b.slab(HX * 2 + 1, LONG + 1, { at: [0, 0, MID], ...EPOXY })
b.box(HX * 2 + 1, 0.3, LONG + 1, { at: [0, -0.31, MID], color: "#20272a", rough: 0.9 })
// By the dock it is bare concrete, ground smooth, where the morning can fall on it.
const APRON = "#86837d"
b.slab(HX * 2 + 1, 10, { at: [0, 0.0006, DOCK + 5], color: APRON, is: "concrete", size: 2.6, rough: 0.34, vary: 0.3, bump: 0.12, dark: 0.74, light: 1.12 })
// Its joints: a thin line of dark filler round every bay.
for (const z of FRAMES) b.box(HX * 2, 0.002, 0.012, { at: [0, -0.0008, z], color: "#0c1012", rough: 0.5 })
for (const x of [-9.7, -3.2, LINE.x + 4.6]) b.box(0.012, 0.002, LONG, { at: [x, -0.0008, MID], color: "#0c1012", rough: 0.5 })

// Paint on it, worn where the trucks turn: laid in small squares, each as much paint as is left there.
const shade = new THREE.Color()
function painted(x0, z0, x1, z1, colour, { wear = 0.42, cell = 0.05, lean = 0, on = FLOOR } = {}) {
  const [w, d] = [x1 - x0, z1 - z0]
  const flat = new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / cell)), Math.max(1, Math.round(d / cell))).rotateX(-Math.PI / 2)
  flat.applyMatrix4(new THREE.Matrix4().set(1, 0, lean, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1))
  const full = new THREE.Color(colour)
  const bare = new THREE.Color(on)
  b.add(flat, {
    at: [(x0 + x1) / 2, 0.0022, (z0 + z1) / 2], rough: 0.5,
    paint: (x, _, z) => {
      const [u, v] = [x + (x0 + x1) / 2, z + (z0 + z1) / 2]
      const left = 1 - Math.min(1, Math.max(0, (cloudy(u * 1.6, v * 1.1) * 0.7 + noise(u * 14, v * 9) * 0.3 - (1 - wear)) * 5))
      return `#${shade.copy(bare).lerp(full, 0.12 + 0.88 * left).getHexString()}`
    },
  })
}
const YELLOW = "#ffe000"
for (const x of [AISLE[0], AISLE[1]]) painted(x - 0.06, -54, x + 0.06, 6, YELLOW, { cell: 0.06 })
// Bars across the way in front of the door, to be kept clear, and squares for what waits by it.
for (let x = DOOR.x - 3.9; x < DOOR.x + 1.9; x += 0.62) painted(x, DOCK + 0.9, x + 0.3, DOCK + 2.9, "#dcb800", { cell: 0.07, lean: -1, on: APRON })
for (const z of [DOCK + 0.84, DOCK + 2.96]) painted(DOOR.x - 2.9, z - 0.05, DOOR.x + 2.9, z + 0.05, "#dcb800", { cell: 0.07, on: APRON })
const square = (x0, z0, x1, z1) => {
  const white = { wear: 0.36, on: APRON }
  for (const x of [x0, x1]) painted(x - 0.05, z0, x + 0.05, z1, "#c6ced2", white)
  for (const z of [z0, z1]) painted(x0, z - 0.05, x1, z + 0.05, "#c6ced2", white)
}

// ---------------------------------------------------------------- the roof
// Saw teeth: each has a wall of glass that faces the dock and the morning, and a slope down behind
// it to the foot of the next.
const GLASS = { from: GUTTER + 0.95, to: RIDGE - 0.3 }
const PANES = 22
const blind = new Set() // panes boarded over: the light comes in patches
for (let frame = 1; frame < FRAMES.length; frame++) for (let pane = 0; pane < PANES; pane++) {
  // Some always let the sun in, on the first robot; and some never, so that the second page's title stands on a wall in shade.
  const [open, shut] = [frame === 4 && pane > 1 && pane < 9, frame === 6 && pane > 5 && pane < 10]
  if ((random() < 0.18 && !open) || shut) blind.add(`${frame}-${pane}`)
}
FRAMES.slice(1).forEach((z, index) => {
  const frame = index + 1
  const slope = Math.atan2(RIDGE - GUTTER, BAY)
  b.box(HX * 2 + 1, 0.12, Math.hypot(BAY, RIDGE - GUTTER) + 0.1, { at: [0, (RIDGE + GUTTER) / 2 + 0.05, z + BAY / 2], turn: [slope, 0, 0], ...ROOF })
  b.box(HX * 2 + 1, GLASS.from - GUTTER + 0.1, 0.1, { at: [0, GUTTER - 0.1, z], ...ROOF })
  b.box(HX * 2 + 1, RIDGE - GLASS.to + 0.1, 0.1, { at: [0, GLASS.to, z], ...ROOF })
  const wide = (HX * 2) / PANES
  for (let pane = 0; pane < PANES; pane++) if (blind.has(`${frame}-${pane}`)) b.box(wide - 0.04, GLASS.to - GLASS.from, 0.03, { at: [-HX + (pane + 0.5) * wide, GLASS.from, z], ...ROOF, color: pick(["#3c474c", "#2a3338", "#46423a"]) })
  // Purlins under the slope.
  for (let x = -HX + 1.6; x < HX; x += 2.55) b.box(0.09, 0.2, Math.hypot(BAY, RIDGE - GUTTER) - 0.3, { at: [x, (RIDGE + GUTTER) / 2 - 0.16, z + BAY / 2], turn: [slope, 0, 0], ...STEEL })
})

// The lattice that stands in front of each wall of glass, and the glazing bars in it.
const lattice = createBuilder()
{
  const low = GUTTER - 0.35
  const high = RIDGE - 0.22
  const zed = 0.32
  const cells = 12
  const x = (i) => -HX + 0.35 + ((HX * 2 - 0.7) * i) / cells
  for (const y of [low, high]) {
    for (const side of [-0.075, 0.075]) lattice.box(HX * 2 - 0.5, 0.17, 0.022, { at: [0, y - 0.085, zed + side], ...STEEL })
    lattice.box(HX * 2 - 0.5, 0.022, 0.26, { at: [0, y + (y === low ? -0.095 : 0.075), zed], ...STEEL })
  }
  for (let i = 0; i <= cells; i++) {
    bar(lattice, [x(i), low, zed], [x(i), high, zed], 0.1, 0.1, STEEL)
    if (i < cells) bar(lattice, i % 2 ? [x(i), low, zed] : [x(i), high, zed], i % 2 ? [x(i + 1), high, zed] : [x(i + 1), low, zed], 0.085, 0.085, STEEL)
    for (const y of [low, high]) lattice.box(0.42, 0.34, 0.014, { at: [x(i), y - 0.17, zed + 0.094], ...STEEL })
  }
  const wide = (HX * 2) / PANES
  for (let pane = 0; pane <= PANES; pane++) lattice.box(0.045, GLASS.to - GLASS.from, 0.07, { at: [-HX + pane * wide, GLASS.from, 0.02], ...DARK })
  for (const share of [0.02, 0.5, 0.98]) lattice.box(HX * 2, 0.045, 0.07, { at: [0, GLASS.from + (GLASS.to - GLASS.from) * share - 0.02, 0.02], ...DARK })
}

// ---------------------------------------------------------------- the walls
// Block to head height, ribbed steel above.
const RIB = 0.36
for (const side of [-1, 1]) {
  b.box(0.3, 2.5, LONG, { at: [side * (HX + 0.15), 0, MID], ...BLOCK })
  b.box(0.42, 0.12, LONG, { at: [side * (HX + 0.12), 2.5, MID], ...BLOCK, color: "#12181b", rough: 0.9 })
  b.box(0.1, GUTTER - 2.4, LONG, { at: [side * (HX + 0.2), 2.5, MID], ...CLAD })
  for (let z = BACK - RIB / 2; z > DOCK; z -= RIB) b.box(0.05, GUTTER - 2.7, RIB * 0.42, { at: [side * (HX + 0.14), 2.62, z], ...CLAD })
}
b.box(HX * 2 + 0.8, RIDGE, 0.3, { at: [0, 0, BACK + 0.15], ...CLAD })
{
  const [x0, x1] = [DOOR.x - DOOR.wide / 2, DOOR.x + DOOR.wide / 2]
  b.box(x0 + HX + 0.4, GUTTER, 0.3, { at: [(x0 - HX - 0.4) / 2, 0, DOCK - 0.15], ...CLAD })
  b.box(HX + 0.4 - x1, GUTTER, 0.3, { at: [(x1 + HX + 0.4) / 2, 0, DOCK - 0.15], ...CLAD })
  b.box(DOOR.wide, GUTTER - DOOR.high, 0.3, { at: [DOOR.x, DOOR.high, DOCK - 0.15], ...CLAD })
}

// ---------------------------------------------------------------- the columns
// Two channels laced together with flat bars, riveted, on a gusseted foot: one, set down twice a frame.
const column = createBuilder()
const RAIL_Y = 6.55
{
  const half = 0.3
  for (const side of [-1, 1]) {
    column.box(0.02, GUTTER - 0.3, 0.3, { at: [side * half, 0, 0], ...STEEL })
    for (const z of [-0.14, 0.14]) column.box(0.1, GUTTER - 0.3, 0.018, { at: [side * (half - 0.055), 0, z], ...STEEL })
  }
  const step = 0.52
  for (let y = 0.95, index = 0; y < GUTTER - 0.9; y += step, index++) for (const face of [-1, 1]) {
    const way = (index % 2 ? 1 : -1) * face
    bar(column, [-way * (half - 0.05), y, face * 0.156], [way * (half - 0.05), y + step, face * 0.156], 0.07, 0.012, STEEL)
    if (y < 5) for (const [x, at] of [[-way, y], [way, y + step]]) rivet(column, [x * (half - 0.05), at, face * 0.162], [(face * Math.PI) / 2, 0, 0], STEEL, 0.02)
  }
  for (const face of [-1, 1]) for (const [y, high] of [[0.35, 0.6], [RAIL_Y - 0.55, 0.5], [GUTTER - 0.9, 0.55]]) column.box(half * 2, high, 0.012, { at: [0, y, face * 0.156], ...STEEL })
  // The foot, its gussets and its anchor bolts.
  column.box(1.02, 0.05, 0.72, { edge: 0.006, ...STEEL })
  for (const side of [-1, 1]) for (const z of [-0.12, 0.12]) column.extrude([[0, 0], [0.19, 0], [0.19, -0.05], [0.02, -0.42], [0, -0.42]], 0.018, { at: [side * (half + 0.01), 0.05, z + 0.009], turn: [Math.PI / 2, 0, 0], scale: [side, 1, 1], ...STEEL })
  for (const x of [-0.42, 0.42]) for (const z of [-0.27, 0.27]) {
    column.cylinder(0.034, 0.034, 0.03, { at: [x, 0.05, z], sides: 6, flat: true, ...ZINC })
    column.cylinder(0.015, 0.015, 0.075, { at: [x, 0.05, z], sides: 8, ...ZINC })
  }
  // Signal yellow where a truck would find it, worn at the edges.
  column.box(half * 2 + 0.05, 1.15, 0.345, { at: [0, 0.42, 0], edge: 0.012, ...SIGNAL })
}
const columns = FRAMES.flatMap((z) => [-1, 1].map((side) => ({ at: [side * (HX - 0.62), CLEAR, z === BACK ? z - 0.3 : z === DOCK ? z + 0.3 : z], turn: side > 0 ? 0 : Math.PI })))

// ---------------------------------------------------------------- the crane and what it runs on
for (const side of [-1, 1]) {
  const x = side * (HX - 1.05)
  b.box(0.016, 0.72, LONG, { at: [x, RAIL_Y, MID], ...GIRDER })
  for (const y of [RAIL_Y, RAIL_Y + 0.7]) b.box(0.32, 0.026, LONG, { at: [x, y, MID], ...GIRDER })
  for (let z = BACK - 0.6; z > DOCK; z -= 1.25) for (const face of [-1, 1]) b.box(0.13, 0.7, 0.014, { at: [x + face * 0.075, RAIL_Y + 0.01, z], ...GIRDER })
  b.box(0.07, 0.09, LONG, { at: [x, RAIL_Y + 0.726, MID], ...ZINC })
  // Brackets off the columns.
  for (const z of FRAMES.slice(1, -1)) b.extrude([[0, 0], [0.62, 0], [0.62, 0.1], [0.12, 0.62], [0, 0.62]], 0.2, { at: [side * (HX - 0.92 + 0.02), RAIL_Y, z + 0.1], turn: [Math.PI / 2, 0, 0], scale: [-side, 1, 1], ...STEEL })
}
// It travels, so it is a shape of its own: Line.js moves it down the hall ahead of the lamps.
const crane = createBuilder()
crane.group({ at: [0, RAIL_Y + 0.8, 0] }, () => {
  const span = (HX - 1.05) * 2
  for (const z of [-0.95, 0.95]) {
    crane.box(span - 0.9, 0.86, 0.46, { at: [0, 0.12, z], edge: 0.02, ...CRANE })
    crane.box(span - 0.5, 0.03, 0.62, { at: [0, 0.98, z], ...CRANE })
    crane.box(span - 0.5, 0.03, 0.62, { at: [0, 0.1, z], ...CRANE })
    crane.box(span - 0.6, 0.07, 0.07, { at: [0, 1.01, z], ...ZINC })
  }
  for (const side of [-1, 1]) {
    crane.box(0.42, 0.5, 3.3, { at: [(side * span) / 2, 0.02, 0], edge: 0.03, ...CRANE })
    for (const z of [-1.35, 1.35]) crane.round(0.23, 0.13, { at: [(side * span) / 2 + 0.065, 0.12, z], turn: [0, 0, Math.PI / 2], sides: 20, ...IRON })
    crane.box(0.3, 0.34, 0.42, { at: [(side * span) / 2 - side * 0.35, 0.3, 1.2], edge: 0.02, ...DARK })
  }
  // A walk along one girder, with its rail.
  crane.box(span - 1.4, 0.03, 0.55, { at: [0, 0.1, 1.5], ...IRON })
  for (const y of [0.6, 1.08]) crane.box(span - 1.4, 0.06, 0.05, { at: [0, y, 1.76], ...DARK })
  crane.box(span - 1.4, 0.16, 0.02, { at: [0, 0.13, 1.76], ...DARK })
  for (let x = -span / 2 + 0.8; x < span / 2 - 0.7; x += 1.93) crane.box(0.07, 1, 0.07, { at: [x, 0.12, 1.76], ...DARK })
  // The trolley, its drum and motor, and the hook on its falls of rope.
  crane.group({ at: [-1.4, 1.08, 0] }, () => {
    crane.box(1.7, 0.16, 2.3, { edge: 0.015, ...CRANE, color: "#d99a05" })
    for (const x of [-0.65, 0.65]) for (const z of [-0.95, 0.95]) crane.round(0.15, 0.09, { at: [x, 0.02, z - 0.045], turn: [Math.PI / 2, 0, 0], sides: 16, ...IRON })
    crane.lathe([[0.02, -0.75], [0.3, -0.75], [0.3, -0.69], [0.24, -0.67], [0.24, 0.67], [0.3, 0.69], [0.3, 0.75], [0.02, 0.75]], { at: [0, 0.5, 0], turn: [Math.PI / 2, 0, 0], sides: 24, ...IRON })
    crane.round(0.2, 0.62, { at: [0.62, 0.42, -0.2], turn: [Math.PI / 2, 0, 0], sides: 20, ...STEEL, color: "#1f5f8f" })
    crane.box(0.5, 0.42, 0.5, { at: [-0.55, 0.16, 0.6], edge: 0.02, ...DARK })
    for (const [x, z] of [[-0.09, 0.26], [0.09, 0.26], [-0.09, -0.26], [0.09, -0.26]]) rod(crane, [x, -2.35, z * 0.4], [x, 0.3, z], 0.009, { ...DARK, sides: 5 })
    crane.box(0.34, 0.5, 0.3, { at: [0, -2.8, 0], edge: 0.05, ...CRANE })
    crane.lathe([[0.02, 0], [0.05, 0.01], [0.05, 0.12], [0.02, 0.13]], { at: [0, -2.93, 0], sides: 14, ...ZINC })
    crane.tube([[0, -2.92, 0], [0.02, -3.05, 0], [0.16, -3.17, 0], [0.14, -3.36, 0], [-0.02, -3.42, 0], [-0.17, -3.33, 0], [-0.19, -3.2, 0]], (u) => 0.045 * (1 - 0.65 * Math.max(0, u - 0.6) / 0.4), { sides: 10, caps: true, ...ZINC })
  })
})
export const CRANE_SHAPE = crane.geometry()

// ---------------------------------------------------------------- lamps, ducts and trunking
// A bell of spun aluminium on a hanger; the light in it is Line.js's.
const lamp = createBuilder()
lamp.lathe([[0.36, 0], [0.385, 0], [0.365, 0.1], [0.27, 0.27], [0.12, 0.37], [0.1, 0.39], [0.1, 0.62], [0.04, 0.65], [0.0001, 0.65]], { at: [0, LAMP_HIGH, 0], sides: 22, color: "#77838a", is: "brushed", rough: 0.42 })
lamp.cylinder(0.012, 0.012, 1.1, { at: [0, LAMP_HIGH + 0.65, 0], ...DARK, sides: 5 })
const lamps = LAMP_BAYS.flatMap((z) => LAMP_ROWS.map((x) => ({ at: [x, 0, z] })))
for (const x of LAMP_ROWS) b.box(0.07, 0.05, LONG - 1, { at: [x, LAMP_HIGH + 1.2, MID], ...ZINC, rough: 0.5 })

for (const [x, y, r] of [[-11.1, 8.1, 0.42], [9.4, 7.95, 0.5]]) {
  b.cylinder(r, r, LONG - 3, { at: [x, y, DOCK + 1.5], turn: [Math.PI / 2, 0, 0], sides: 28, ...DUCT })
  for (let z = BACK - 2; z > DOCK + 2; z -= 1.5) b.lathe([[r, 0], [r + 0.03, 0.005], [r + 0.03, 0.05], [r, 0.055]], { at: [x, y, z], turn: [Math.PI / 2, 0, 0], sides: 28, ...DUCT })
  for (const z of FRAMES.slice(1, -1)) for (const side of [-1, 1]) rod(b, [x + side * (r + 0.02), y, z + 0.6], [x + side * (r + 0.02), GUTTER - 0.4, z + 0.6], 0.008, { ...DARK, sides: 4 })
}

// ---------------------------------------------------------------- along the aisle
// A guard rail of heavy yellow section between the aisle and the line.
const GUARD = { x: -2.75, from: 1.2, to: -44 }
for (const [y, high] of [[0.3, 0.16], [0.68, 0.16]]) b.box(0.07, high, GUARD.from - GUARD.to, { at: [GUARD.x + 0.07, y, (GUARD.from + GUARD.to) / 2], edge: 0.02, ...SIGNAL })
const post = createBuilder()
post.box(0.12, 0.98, 0.12, { edge: 0.012, ...SIGNAL })
post.box(0.26, 0.016, 0.26, { edge: 0.003, ...SIGNAL })
for (const x of [-0.095, 0.095]) for (const z of [-0.095, 0.095]) post.lathe([[0.0001, 0], [0.018, 0], [0.018, 0.012], [0.0001, 0.016]], { at: [x, 0.016, z], sides: 6, ...ZINC })
const posts = Array.from({ length: Math.round((GUARD.from - GUARD.to) / 1.75) + 1 }, (_, index) => ({ at: [GUARD.x, CLEAR, GUARD.from - index * 1.75] }))

// Where a pigeon sits in the dark, and where it goes when the lamps come on: a truss far down the hall.
export const PERCHES = [[GUARD.x + 0.07, 0.84, 0.25], [-5.2, GUTTER - 0.265, FRAMES[5] + 0.39]]

// A drain along the foot of the line, under iron grates.
const DRAIN = -1.75
b.box(0.3, 0.002, 52, { at: [DRAIN, 0, -20], color: "#030404", rough: 0.9 })
const grate = createBuilder()
for (const x of [-0.145, 0.145]) grate.box(0.022, 0.012, 0.992, { at: [x, 0.001, 0], ...IRON })
for (let z = -0.47; z < 0.48; z += 0.0552) grate.box(0.27, 0.011, 0.026, { at: [0, 0.001, z], ...IRON })
const grates = Array.from({ length: 52 }, (_, index) => ({ at: [DRAIN, 0, 5.5 - index] }))

// Pipes on the wall behind the racks, each its own colour, and drops from them.
for (const [y, r, colour] of [[3.35, 0.055, "#1b6fa8"], [3.55, 0.04, "#d8a400"], [3.72, 0.04, "#7d8a8e"]]) {
  b.tube([[-HX + 0.42, y, BACK - 1], [-HX + 0.42, y, -48], [-HX + 0.42, y + 0.02, -49 - y], [-HX + 0.42, y + 0.6, -49.5 - y], [-HX + 0.42, GUTTER, -49.5 - y]], r, { sides: 12, steps: 60, color: colour, is: "painted", rough: 0.32 })
  for (let z = BACK - 4; z > -48; z -= 3.75) b.box(0.42, 0.03, 0.05, { at: [-HX + 0.21, y - r - 0.03, z], ...STEEL })
}
// On every other column: an extinguisher, and a reel of hose.
const reel = createBuilder()
reel.lathe([[0.0001, 0], [0.09, 0], [0.095, 0.03], [0.095, 0.42], [0.07, 0.49], [0.03, 0.5], [0.028, 0.56], [0.0001, 0.57]], { at: [0, 1.0, 0.24], sides: 24, ...RED })
reel.box(0.035, 0.05, 0.12, { at: [0, 1.53, 0.27], edge: 0.004, ...DARK })
reel.tube([[0, 1.52, 0.33], [0.1, 1.44, 0.37], [0.12, 1.25, 0.34], [0.08, 1.12, 0.3]], 0.013, { sides: 8, ...RUBBER })
reel.lathe([[0.05, -0.07], [0.29, -0.07], [0.29, -0.055], [0.12, -0.05], [0.12, 0.05], [0.29, 0.055], [0.29, 0.07], [0.05, 0.07], [0.05, -0.07]], { at: [0, 2.15, 0.26], turn: [Math.PI / 2, 0, 0], sides: 32, ...RED })
for (const [r, z] of [[0.15, -0.03], [0.15, 0.012], [0.185, -0.03], [0.185, 0.012], [0.22, -0.03], [0.22, 0.012]]) reel.lathe(Array.from({ length: 9 }, (_, i) => [r + Math.cos((i / 8) * TAU) * 0.018, Math.sin((i / 8) * TAU) * 0.018]), { at: [0, 2.15, 0.27 + z], turn: [Math.PI / 2, 0, 0], sides: 32, ...RUBBER })
const reels = FRAMES.slice(2, -2).filter((_, index) => index % 2 === 0).map((z) => ({ at: [-HX + 0.62, 0, z] }))

// Stillages along the wall, turned a little toward the aisle: each a cage of tube with a row of
// pressings standing in it. The pressings are Line.js's, since they are polished.
const RACK = { x: -11.05, turn: 0.42, first: -17.1, pitch: 3.75, many: 9, each: 6, gap: 0.27 }
const cage = createBuilder({ edge: 0.004 })
{
  const [w, d, h] = [1.84, 2.0, 1.95]
  for (const x of [-w / 2, w / 2]) {
    for (const z of [-d / 2, d / 2]) cage.box(0.07, h, 0.07, { at: [x, 0.12, z], ...PETROL })
    for (const y of [0.14, 1.1, h + 0.05]) cage.box(0.055, 0.055, d, { at: [x, y, 0], ...PETROL })
  }
  for (const z of [-d / 2, 0, d / 2]) cage.box(w, 0.07, 0.07, { at: [0, 0.14, z], ...PETROL })
  cage.box(w, 0.055, 0.055, { at: [0, h + 0.05, -d / 2], ...PETROL })
  bar(cage, [-w / 2, 0.2, -d / 2], [w / 2, h, -d / 2], 0.04, 0.04, PETROL)
  for (const x of [-0.5, 0.5]) cage.box(0.1, 0.05, d, { at: [x, 0.158, 0], ...PETROL })
  for (const x of [-0.5, 0.5]) for (let i = 0; i < RACK.each; i++) for (const side of [-1, 1]) cage.box(0.12, 0.09, 0.03, { at: [x, 0.21, (i - (RACK.each - 1) / 2) * RACK.gap + side * 0.035], ...RUBBER })
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) cage.box(0.13, 0.12, 0.13, { at: [x, 0, z], ...SIGNAL })
}
const cages = Array.from({ length: RACK.many }, (_, index) => ({ at: [RACK.x, CLEAR, RACK.first - index * RACK.pitch], turn: RACK.turn }))

// What they are pressed from: packs of flat sheet on skids, strapped, nearer the way in.
const pack = createBuilder()
for (const [z, sheets] of [[-1.15, 10], [1.1, 6]]) {
  for (const x of [-0.5, 0, 0.5]) pack.box(0.1, 0.12, 1.9, { at: [x, 0, z], color: "#5b4a34", is: "planks", rough: 0.8 })
  for (let i = 0; i < sheets; i++) pack.box(1.5, 0.042, 2, { at: [between(-0.012, 0.012), 0.12 + i * 0.045, z + between(-0.015, 0.015)], color: "#b2babe", metal: 1, rough: 0.24 })
  for (const at of [-0.55, 0.55]) pack.box(1.53, sheets * 0.045 + 0.004, 0.035, { at: [0, 0.12, z + at], ...DARK })
}
const packs = [7.25, -0.25, -7.75].map((z) => ({ at: [-11.4, CLEAR, z] }))

// ---------------------------------------------------------------- behind the line
// A cabinet for each pair of robots, its door with a handle, vents and a lit lens; and hung between
// them, strips of amber film on a frame, that keep the arcs' light from whoever walks behind.
const cabinet = createBuilder({ edge: 0.006 })
cabinet.box(0.62, 0.12, 1.26, { ...DARK })
cabinet.box(0.6, 1.95, 1.24, { at: [0, 0.12, 0], edge: 0.012, ...GREY })
for (const z of [-0.305, 0.305]) {
  cabinet.box(0.02, 1.82, 0.585, { at: [-0.308, 0.18, z], edge: 0.008, ...GREY })
  for (let y = 0.34; y < 0.62; y += 0.035) cabinet.box(0.008, 0.014, 0.36, { at: [-0.32, y, z], edge: 0, ...DARK })
  cabinet.box(0.03, 0.17, 0.035, { at: [-0.33, 1.1, z > 0 ? 0.07 : -0.07], ...DARK })
}
cabinet.box(0.012, 0.24, 0.34, { at: [-0.32, 1.48, 0.33], ...DARK })
cabinet.box(0.004, 0.19, 0.29, { at: [-0.327, 1.505, 0.33], edge: 0, color: "#7fd0ff", glow: 0.35 })
for (const [z, colour] of [[-0.18, "#2fd06a"], [-0.27, "#ffb020"], [-0.36, "#e02818"]]) cabinet.lathe([[0.0001, 0], [0.022, 0], [0.022, 0.012], [0.015, 0.024], [0.0001, 0.026]], { at: [-0.318, 1.62, z], turn: [0, 0, Math.PI / 2], sides: 16, color: colour, glow: colour === "#2fd06a" ? 2.2 : 0.06, rough: 0.3 })
cabinet.box(0.28, 0.1, 0.5, { at: [0, 2.07, 0], ...DARK })
cabinet.box(0.2, 5, 0.09, { at: [0.12, 2.1, 0], edge: 0, ...ZINC })
const cabinets = LINE.stations.map((z) => ({ at: [9.1, CLEAR, z - 1.5] }))

const screen = createBuilder()
for (const z of [-1.55, 1.55]) {
  screen.box(0.05, 2.3, 0.05, { at: [0, 0, z], edge: 0.004, ...DARK })
  screen.box(0.6, 0.04, 0.06, { at: [0, 0, z], edge: 0.004, ...DARK })
}
screen.box(0.045, 0.045, 3.1, { at: [0, 2.26, 0], edge: 0.004, ...DARK })
for (let i = 0; i < 17; i++) screen.skin([0.12, 1.2, 2.25].map((y) => [-0.115, -0.05, 0.05, 0.115].map((z, at) => [(i % 2 ? 0.014 : -0.014) + (at % 3 ? 0.012 : 0) + 0.012 * Math.sin(i * 2.1 + y * 1.4), y, z + (i - 8) * 0.183])), { fine: [2, 2], thick: 0.004, color: "#c94a00", rough: 0.24, through: 0.95 })
const screens = LINE.stations.map((z) => ({ at: [8.55, CLEAR, z + 1.05] }))

// Wire comes to each robot from a drum of it, by a conduit (Line.js), and power by a trunk along the floor.
const DRUM = [-0.85, CLEAR, -1.05] // from a robot's foot, in its own measure
const drum = createBuilder()
drum.lathe([[0.0001, 0], [0.27, 0], [0.275, 0.02], [0.27, 0.05], [0.27, 0.3], [0.277, 0.31], [0.277, 0.33], [0.27, 0.34], [0.27, 0.72], [0.28, 0.735], [0.27, 0.76], [0.0001, 0.76]], { sides: 32, color: "#17618c", is: "painted", rough: 0.3 })
drum.lathe([[0.255, 0.76], [0.25, 0.83], [0.16, 0.98], [0.05, 1.05], [0.045, 1.09], [0.0001, 1.09]], { sides: 32, color: "#46545b", rough: 0.24 })
for (const x of [LINE.x - 4.5, LINE.x + 4.5]) {
  b.box(0.3, 0.046, 47.5, { at: [x, CLEAR, -19.6], edge: 0.016, color: "#5b6468", is: "knurl", size: 10, metal: 1, rough: 0.42, bump: 1.2, dark: 0.78, light: 1.06 })
  for (const side of [-1, 1]) b.box(0.03, 0.02, 47.5, { at: [x + side * 0.165, 0, -19.6], edge: 0.008, ...SIGNAL })
}

// ---------------------------------------------------------------- the dock
// The lintel and tracks of its door (the door itself is Line.js's, since it moves), a sill of steel,
// posts to keep trucks off its sides; and the yard outside.
export const SLATS = { many: 13, high: DOOR.high / 13 }
b.box(DOOR.wide + 0.7, 0.86, 0.62, { at: [DOOR.x, DOOR.high, DOCK + 0.33], edge: 0.03, ...GIRDER })
for (const side of [-1, 1]) {
  const x = DOOR.x + side * (DOOR.wide / 2 + 0.07)
  b.box(0.16, DOOR.high, 0.24, { at: [x, 0, DOCK + 0.13], edge: 0.008, ...GIRDER })
  b.lathe([[0.0001, 0], [0.11, 0], [0.11, 1.1], [0.08, 1.16], [0.0001, 1.18]], { at: [x + side * 0.22, 0, DOCK + 0.75], sides: 24, ...SIGNAL })
  b.box(0.36, 0.02, 0.36, { at: [x + side * 0.22, 0, DOCK + 0.75], ...SIGNAL })
}
b.box(DOOR.wide, 0.014, 0.7, { at: [DOOR.x, 0, DOCK - 0.05], color: "#7b8488", is: "knurl", size: 10, metal: 1, rough: 0.4 })
// Stripes on the jambs, a box of buttons on its arm, a lamp over the way out.
for (const side of [-1, 1]) for (let y = 0.1; y < 2.2; y += 0.34) b.extrude([[-0.13, 0], [0.13, 0], [0.13, 0.17], [-0.13, 0.17]].map(([x, at]) => [x, -(y + at + x * 0.9)]), 0.004, { at: [DOOR.x + side * (DOOR.wide / 2 + 0.35), 0, DOCK + 0.012], turn: [Math.PI / 2, 0, 0], ...SIGNAL })
b.box(0.22, 0.36, 0.12, { at: [DOOR.x + 3.75, 1.25, DOCK + 0.07], edge: 0.012, ...GREY })
for (const [y, colour] of [[1.52, "#2fd06a"], [1.43, "#15191b"], [1.34, "#c01a0c"]]) b.round(0.026, 0.02, { at: [DOOR.x + 3.75, y, DOCK + 0.13], turn: [Math.PI / 2, 0, 0], sides: 16, color: colour, rough: 0.3 })
rod(b, [DOOR.x + 3.75, 1.61, DOCK + 0.07], [DOOR.x + 3.75, 6.2, DOCK + 0.07], 0.014, { ...ZINC })
// A louvre for the hall's air, high in the wall beside the door.
for (const x of [-11.2, 1.2, 6.2]) {
  b.box(2.3, 1.5, 0.1, { at: [x, 6.3, DOCK + 0.05], edge: 0.01, ...GIRDER })
  for (let y = 6.42; y < 7.66; y += 0.15) b.box(2.06, 0.13, 0.02, { at: [x, y, DOCK + 0.12], turn: [0.6, 0, 0], ...GIRDER })
}

// Outside: the yard, damp from the night, marked out for lorries, with coils of strip waiting on it,
// a wall, and the wood.
b.box(120, 0.4, 90, { at: [DOOR.x, -0.46, DOCK - 45.4], edge: 0, color: "#3a4042", is: "asphalt", size: 4, rough: 0.5, vary: 0.4, bump: 0.16, dark: 0.75, light: 1.2 })
for (const x of [-9.6, -5.4, -1.2, 3]) b.box(0.13, 0.01, 24, { at: [DOOR.x + x, -0.065, DOCK - 17], edge: 0, color: "#c9cdc8", rough: 0.5 })
b.box(120, 1.5, 0.3, { at: [DOOR.x, -0.1, DOCK - 40], color: "#5a5f5e", is: "concrete", rough: 0.8 })
for (let x = -60; x < 60; x += 3) b.box(0.36, 1.7, 0.42, { at: [DOOR.x + x, -0.1, DOCK - 40], color: "#666b69", is: "concrete", rough: 0.8 })
{
  const wound = Array.from({ length: 15 }, (_, i) => [0.3 + (0.36 * i) / 14, 1.2 + (i % 2 ? 0.012 : 0)])
  const coil = (x, y, z, turn) => b.lathe([[0.3, 0], [0.66, 0], [0.66, 1.2], ...wound.slice(1, -1).reverse(), [0.3, 1.2], [0.3, 0]], { at: [x + Math.sin(turn) * -0.6, y, z + Math.cos(turn) * -0.6], turn: [Math.PI / 2, turn, 0], sides: 40, color: "#aeb6ba", is: "brushed", rough: 0.3 })
  for (const [x, z] of [[-12.4, -80], [-7.4, -86]]) {
    for (const dx of [-1.38, 0, 1.38]) coil(x + dx, 0.72, z, 0.35)
    for (const dx of [-0.69, 0.69]) coil(x + dx, 1.86, z, 0.35)
    for (const dz of [-0.35, 0.35]) b.box(4.6, 0.14, 0.14, { at: [x, -0.02, z + dz], turn: 0.35, color: "#6a5a44", rough: 0.8 })
  }
}
// (No wider than is seen through the door: its first row with every spray, those behind it plainer.)
const wood = [1, 2, 3].map((seed, row) => pine({ seed, height: 12, spread: 4.8, tiers: row ? 15 : 13, needles: !row, colors: ["#12402b", "#3f7a3a"] }))
const trees = wood.map((_, row) => Array.from({ length: 8 }, (_, index) => ({ at: [DOOR.x - 24 + (index + between(0, 1)) * 5, -0.1, DOCK - 56 - row * 7 - between(0, 5)], turn: between(0, TAU), scale: between(0.7, 1.25) })))

// The trolley the finished panel leaves on: a frame on castors with a back to lean against, and
// under it the flat machine that carries it off. Line.js drives it down the aisle to its square.
export const TROLLEY = { x: -6.5, turnsAt: -49, at: [-8.7, 0, -57], turn: 1.36 }
square(-10.2, -58.3, -7.3, -55.7)
const trolley = createBuilder()
for (const x of [-0.75, 0.75]) trolley.box(0.07, 0.07, 1.3, { at: [x, 0.2, -0.1], edge: 0.006, ...PETROL })
for (const z of [-0.72, 0.52]) trolley.box(1.57, 0.07, 0.07, { at: [0, 0.2, z], edge: 0.006, ...PETROL })
for (const x of [-0.68, 0.68]) for (const z of [-0.65, 0.45]) {
  trolley.round(0.085, 0.045, { at: [x - 0.0225, 0.085, z], turn: [0, 0, -Math.PI / 2], sides: 24, edge: 0.012, ...RUBBER })
  trolley.round(0.045, 0.05, { at: [x - 0.025, 0.085, z], turn: [0, 0, -Math.PI / 2], sides: 18, ...ZINC })
  trolley.box(0.075, 0.12, 0.05, { at: [x, 0.09, z], edge: 0.006, ...ZINC })
}
for (const x of [-0.5, 0.5]) {
  bar(trolley, [x, 0.24, -0.02], [x, 1.98, -0.3], 0.05, 0.05, { ...PETROL, rough: 0.6 })
  bar(trolley, [x, 0.24, -0.7], [x, 1.5, -0.24], 0.04, 0.04, { ...PETROL, rough: 0.6 })
  trolley.box(0.07, 0.07, 1.2, { at: [x, 0.27, -0.1], edge: 0.01, ...PETROL })
  trolley.box(0.09, 0.06, 0.26, { at: [x, 0.34, 0.12], edge: 0.01, ...RUBBER })
  trolley.box(0.09, 0.1, 0.04, { at: [x, 0.38, 0.25], edge: 0.01, ...RUBBER })
}
for (const [y, z] of [[0.8, -0.13], [1.93, -0.3]]) trolley.box(1.05, 0.05, 0.05, { at: [0, y, z], edge: 0.004, ...PETROL })
trolley.tube([[-0.5, 1.0, -0.56], [-0.5, 1.08, -0.8], [0.5, 1.08, -0.8], [0.5, 1.0, -0.56]], 0.018, { sides: 10, steps: 30, ...PETROL })
trolley.box(0.96, 0.14, 1.06, { at: [0, 0.035, -0.1], edge: 0.035, ...DARK, rough: 0.4 })
trolley.box(0.966, 0.014, 1.066, { at: [0, 0.098, -0.1], edge: 0, color: "#ffb43a", glow: 2.6 })
for (const x of [-0.42, 0.42]) for (const z of [-0.57, 0.37]) trolley.box(0.14, 0.1, 0.14, { at: [x, 0.04, z], edge: 0.02, ...SIGNAL })
export const TROLLEY_SHAPE = trolley.geometry()

// ---------------------------------------------------------------- the line
// A pair of rails on trestles with rollers between them, and on it a carrier at every station: an
// easel of square tube that holds one panel, leaning back a little, in clamps.
const [HEAD, TAIL] = [4.2, LINE.stations[LINE.stations.length - 1] - 3.6]
for (const side of [-1, 1]) {
  const x = LINE.x + side * 0.72
  b.box(0.012, 0.2, HEAD - TAIL, { at: [x, 0.28, (HEAD + TAIL) / 2], ...PETROL })
  for (const y of [0.28, 0.468]) b.box(0.09, 0.012, HEAD - TAIL, { at: [x - side * 0.04, y, (HEAD + TAIL) / 2], ...PETROL })
  for (let z = HEAD - 0.2; z > TAIL; z -= 1.25) {
    b.box(0.08, 0.28, 0.08, { at: [x - side * 0.04, 0, z], edge: 0.004, ...PETROL })
    b.box(0.2, 0.014, 0.16, { at: [x - side * 0.04, CLEAR, z], ...PETROL })
  }
}
const roller = createBuilder()
roller.cylinder(0.038, 0.038, 1.3, { at: [-0.65, 0, 0], turn: [0, 0, -Math.PI / 2], sides: 14, color: "#98a2a6", metal: 1, rough: 0.3 })
const rollers = Array.from({ length: Math.floor((HEAD - TAIL) / 0.36) }, (_, index) => ({ at: [LINE.x, 0.42, HEAD - 0.2 - index * 0.36] }))

const PANEL = { size: 1.3, foot: 0.78, lean: -0.27 }
const placed = (at, turn, size) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, "YXZ")), new THREE.Vector3(size, size, size))
const easel = createBuilder({ edge: 0.004 })
{
  for (const x of [-0.6, 0.6]) easel.box(0.08, 0.08, 1.5, { at: [x, 0.5, -0.25], ...PETROL })
  for (const z of [-0.95, 0.42]) easel.box(1.28, 0.08, 0.08, { at: [0, 0.5, z], ...PETROL })
  easel.group({ at: [0, 0.58, 0.02], turn: [PANEL.lean, 0, 0] }, () => {
    for (const x of [-0.42, 0.42]) easel.box(0.07, 1.62, 0.07, { at: [x, 0, -0.2], ...PETROL })
    for (const y of [0.24, 0.8, 1.5]) easel.box(1.1, 0.06, 0.06, { at: [0, y, -0.2], ...PETROL })
    // Two hooks for its foot to stand in, rubber faced, and four clamps.
    for (const x of [-0.42, 0.42]) {
      easel.box(0.09, 0.05, 0.3, { at: [x, 0.145, -0.06], ...PETROL })
      easel.box(0.09, 0.09, 0.03, { at: [x, 0.16, 0.085], ...DARK })
      easel.box(0.07, 0.02, 0.14, { at: [x, 0.194, 0.0], ...DARK })
    }
  })
  for (const x of [-0.42, 0.42]) bar(easel, [x, 0.56, -0.92], [x, 1.62, -0.55], 0.055, 0.055, PETROL)
}
const easels = LINE.stations.map((z) => ({ at: [LINE.x, 0, z] }))

// Who stands where: a robot either side of each station, and the seams each runs on the face of the
// panel, a hand in from its edge, in the panel's own measure (panels.js).
const SEAMS = {
  left: [[[-0.545, 0.32, 0.003], [-0.54, 0.42, 0.011]], [[-0.535, 0.48, 0.008], [-0.53, 0.58, -0.013]], [[-0.44, 0.83, -0.086], [-0.36, 0.915, -0.113]], [[-0.545, 0.16, -0.03], [-0.545, 0.26, -0.009]]],
  right: [[[0.55, 0.2, -0.041], [0.56, 0.3, -0.024]], [[0.572, 0.5, -0.003], [0.565, 0.6, -0.018]], [[0.53, 0.95, -0.111], [0.515, 1.06, -0.147]], [[0.562, 0.36, -0.011], [0.57, 0.46, -0.002]]],
}
export const ROBOTS = LINE.stations.flatMap((z, station) => ["left", "right"].map((side) => ({
  station,
  at: [LINE.x + (side === "left" ? -1 : 1) * LINE.reach, 0, z + 1.15],
  turn: side === "left" ? 0.34 : Math.PI - 0.34,
  panel: placed([LINE.x, PANEL.foot, z], [PANEL.lean, 0, 0], PANEL.size),
  seams: SEAMS[side],
  off: [side === "left" ? -0.5 : 0.5, 0.15, 0.85],
  down: 0.74,
})))
export const PANELS_AT = [
  ...LINE.stations.map((z, station) => ({ kind: "door", matrix: placed([LINE.x, PANEL.foot, z], [PANEL.lean, 0, 0], PANEL.size), far: station > 1 })),
  ...cages.flatMap(({ at, turn }, rack) => Array.from({ length: RACK.each }, (_, index) => {
    const deep = (index - (RACK.each - 1) / 2) * RACK.gap
    return { kind: rack % 3 === 1 ? "wing" : "door", matrix: placed([at[0] + Math.sin(turn) * deep, 0.24, at[2] + Math.cos(turn) * deep], [-0.05, turn, 0], PANEL.size), far: rack > 1 || index < 3 }
  })),
  // And the one on the trolley, as it stands there: the last of them, which Line.js moves with it.
  { kind: "door", matrix: placed([0, 0.4, 0.13], [-0.16, 0, 0], PANEL.size), far: false },
]

export const BUILT = b.geometry()
export const SCATTER = [
  { geometry: post.geometry(), spots: posts, afloat: true },
  { geometry: grate.geometry(), spots: grates, afloat: true, shadow: false },
  { geometry: reel.geometry(), spots: reels, afloat: true },
  { geometry: cage.geometry(), spots: cages, afloat: true },
  { geometry: pack.geometry(), spots: packs, afloat: true },
  { geometry: cabinet.geometry(), spots: cabinets, afloat: true },
  { geometry: screen.geometry(), spots: screens, afloat: true },
  { geometry: drum.geometry(), spots: ROBOTS.map(({ at, turn }) => ({ at: new THREE.Vector3(...DRUM).applyAxisAngle(UP, turn).add(new THREE.Vector3(...at)).toArray(), turn })), afloat: true },
  { geometry: roller.geometry(), spots: rollers, afloat: true, shadow: false },
  { geometry: easel.geometry(), spots: easels, afloat: true },
  // (Its bars are too thin, so far off, to throw a shadow by the sun: they only soften its light.)
  { geometry: lattice.geometry(), spots: FRAMES.slice(1).map((z) => ({ at: [0, 0, z] })), afloat: true, shadow: false },
  { geometry: column.geometry(), spots: columns, afloat: true },
  { geometry: lamp.geometry(), spots: lamps, afloat: true },
  ...wood.map((geometry, kind) => ({ geometry, spots: trees[kind], afloat: true, shadow: false })),
]

// ---------------------------------------------------------------- the light
export const LAMPS = []
export const MIRROR = { y: 0, strength: 1, scale: 0.7, reach: 0.03 }
export const SETTING = {
  sun: 1, ambient: 1, fog: 7, evenFog: true, sunHaze: 0.15,
  shadow: [46, 60], sunAt: 80, bias: [-0.0004, 0.03], near: 0.05, soft: 1,
  shadeBox: [-HX - 2.2, -1.2, DOCK - 5, HX + 2.2, RIDGE + 1.2, BACK + 5],
  bounce: 1.1, rim: 0.1,
  picture: { exposure: 1.2, contrast: 1.12, colour: 1.08, shadows: "#728391", lights: "#86807a", bloom: 0.45, corners: 0.7, reach: 0.4, vignette: 0.18, shafts: 0.42 },
}
export const AIR = [{ kind: "dust", at: [0, 0, -18], count: 500, box: [22, 9, 60], band: [0.3, 9], size: 0.012, drift: 0.05, fall: -0.002, color: "#ffe3b8", glow: 0.25, opacity: 0.5 }]
export const EVERYTHING = 4
export const TERRAIN = null
export const WATER = []
export const ASSETS = []
