// A factory: one long steel shed with a production line down the middle of it. Coil goes in at
// the back, three presses form it, two robots weld it, a packer boxes it and a third robot stacks
// the boxes, and the pallets leave by the loading dock at the far end, where a door stands open
// to the yard. It is here as an example of a place of work: an interior on the scale of a
// building, whose roof of trusses has skylights the sun comes through, whose machines are built
// in code, whose parts, rollers and cartons are set down by the hundred as instances, and whose
// lamps are its own, with a few real lights only where the work is.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The line runs along z, and the home journey walks down it toward -z, to the dock.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  floor: ["#a3a097", "#9c9990", "#a7a49b", "#98958d"], aisle: "#62716a", line: "#ffbd1e", hatch: "#24262a", arrow: "#e9e7df",
  steel: "#dfe2df", steelShade: "#c4c9c7", roof: "#eef0ed", cladding: "#d3d7d4", dado: "#aaa69c", frame: "#3f474d",
  machine: "#5b707d", machineLight: "#8a99a2", machineDark: "#2e363c", guard: "#ffbd1e", robot: "#e8662a", robotDark: "#2b2f33",
  rubber: "#1d2023", belt: "#2b2e31", zinc: "#b9bec1", bare: "#c6cbcf", bareInside: "#99a1a7", coil: "#9aa3aa", coilCore: "#50585e",
  kraft: ["#d4aa78", "#cba071", "#dab487"], tape: "#e2c995", film: "#e3e8e7", wood: "#b48c5c", rack: "#355f8a",
  beam: "#e8662a", lamp: "#2b3034", lens: "#fff1d4", screen: "#ffd9a0", arc: "#fff4e0", signal: "#ff6a3a",
  office: "#cfd3cf", lit: "#ffe2b0", deck: "#5a6064", asphalt: "#6f6e6a", grass: "#7e9461", far: ["#c9c5bb", "#b8bdb9", "#d3cdc0"],
  tree: "#6c8c58", trunk: "#5a4634", trailer: "#eef0f0", door: "#9aa2a6", bumper: "#1f2124",
}

const random = seeded(20261203)
const between = (low, high) => low + (high - low) * random()
const pick = (list) => list[Math.floor(random() * list.length)]

// The hall: 32 m across (x), 97.5 m long (z), a frame every 7.5 m.
const HX = 16
const BACK = 21.5
const DOCK = -76
const MID = (BACK + DOCK) / 2
const LONG = BACK - DOCK + 1.6 // the roof, a little over at each end
const EAVE = 9.5 // the trusses' bottom chords
const WALL = 10.7 // where the roof starts
const PITCH = 0.18 // the roof's slope, about ten degrees
const SLOPE = HX / Math.cos(PITCH)
const FRAMES = []
for (let z = BACK; z >= DOCK - 0.01; z -= 7.5) FRAMES.push(z)
const BAYS = FRAMES.slice(1).map((z) => z + 3.75)
const chord = (x) => WALL - 0.12 + (HX - Math.abs(x)) * Math.tan(PITCH)

// The places the journeys name.
export const LINE = { x: 3, top: 0.92 }
export const PRESSES = [-4.75, -12.25, -19.75]
export const CELL = { z: -34.75 }
export const PACK = { z: -48.2, stack: -54.4 }
export const DOORS = [-9, -2, 5, 12]
export const OPEN = DOORS[2] // the door that stands open to the yard
export const CATWALK = { x: -10.5, deck: 6.6, landing: [-11.6, -8.2, BACK - 4.6, BACK - 1.1] }
export const AISLE = { from: -5.6, to: -2.4 }
export const EVERYTHING = 3.9

const b = createBuilder()

// A straight member from one point to another: a strut of a truss, the arm of a robot.
const UP = new THREE.Vector3(0, 1, 0)
function beam(from, to, w, d, options, builder = b) {
  const along = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const length = along.length()
  const geometry = new THREE.BoxGeometry(w, length, d).translate(0, length / 2, 0)
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along.normalize())).translate(from[0], from[1], from[2])
  builder.add(geometry, options)
}
// The same, round: a handrail, a rod.
function rod(from, to, r, options) {
  const along = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const length = along.length()
  const geometry = new THREE.CylinderGeometry(r, r, length, 6, 1, true).translate(0, length / 2, 0)
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along.normalize())).translate(from[0], from[1], from[2])
  b.add(geometry, options)
}
// A round thing lying along x or along z, centred on `at`: a roller, a coil, a wheel, an axle.
const alongX = (builder, r, length, at, options) => builder.cylinder(r, r, length, { at: [at[0] + length / 2, at[1], at[2]], turn: [0, 0, Math.PI / 2], ...options })
const alongZ = (builder, r, length, at, options) => builder.cylinder(r, r, length, { at: [at[0], at[1], at[2] - length / 2], turn: [Math.PI / 2, 0, 0], ...options })

// The part of a convex outline of [x, z] points inside a rectangle (Sutherland-Hodgman).
function clipTo(outline, [x0, z0, x1, z1]) {
  let out = outline
  for (const [axis, edge, keep] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    const input = out
    out = []
    input.forEach((point, index) => {
      const before = input[(index + input.length - 1) % input.length]
      const inside = (p) => (p[axis] - edge) * keep >= -1e-9
      if (inside(point) !== inside(before)) {
        const f = (edge - before[axis]) / (point[axis] - before[axis])
        out.push([before[0] + (point[0] - before[0]) * f, before[1] + (point[1] - before[1]) * f])
      }
      if (inside(point)) out.push(point)
    })
    if (out.length < 3) return []
  }
  return out
}
// Paint on the floor. Each coat stands a few millimetres above the one below it (the aisle
// 10 mm, lines 16 mm, yellow under stripes 12 mm, the black stripes 22 mm), so no two surfaces
// ever lie in one plane and nothing flickers.
function hatch(x0, z0, x1, z1, stripe = 0.24) {
  b.box(x1 - x0, 0.012, z1 - z0, { at: [(x0 + x1) / 2, 0, (z0 + z1) / 2], color: PAINT.line })
  const deep = z1 - z0
  for (let c = x0 - deep; c < x1; c += stripe * 2) {
    const outline = clipTo([[c, z0], [c + stripe, z0], [c + stripe + deep, z1], [c + deep, z1]], [x0, z0, x1, z1])
    if (outline.length) b.extrude(outline, 0.022, { color: PAINT.hatch })
  }
}
// Stripes round the foot of a machine.
function footing(x0, z0, x1, z1, band = 0.5) {
  hatch(x0, z1 - band, x1, z1)
  hatch(x0, z0, x1, z0 + band)
  hatch(x0, z0 + band, x0 + band, z1 - band)
  hatch(x1 - band, z0 + band, x1, z1 - band)
}
// A box painted on the floor for a pallet, or a lane.
function bay(x, z, w, d) {
  for (const side of [-1, 1]) {
    b.box(0.08, 0.016, d, { at: [x + side * (w / 2 - 0.04), 0, z], color: PAINT.line })
    b.box(w - 0.16, 0.016, 0.08, { at: [x, 0, z + side * (d / 2 - 0.04)], color: PAINT.line })
  }
}

// Cartons and pallets, used both in what is built and in what is set down many times.
const CARTON = [0.5, 0.3, 0.4]
const PALLET = [1.0, 0.15, 1.2]
const carton = (builder, at, tint, turn = 0, taped = true) => {
  builder.box(CARTON[0], CARTON[1], CARTON[2], { at, turn, color: tint })
  if (taped) builder.box(CARTON[0] + 0.004, 0.004, 0.06, { at: [at[0], at[1] + CARTON[1], at[2]], turn, color: PAINT.tape })
}
const pallet = (builder, at) => {
  builder.box(PALLET[0], 0.03, PALLET[2], { at: [at[0], at[1] + 0.12, at[2]], color: PAINT.wood })
  for (const x of [-0.42, 0, 0.42]) builder.box(0.14, 0.12, PALLET[2], { at: [at[0] + x, at[1], at[2]], color: PAINT.wood })
}
// A pallet of cartons, two by three to a layer. Given `born`, its layers are stacked one after
// another as the home journey passes that moment.
const loaded = (builder, at, layers = 4, born) => {
  pallet(builder, at)
  for (let layer = 0; layer < layers; layer++) {
    if (born !== undefined) builder.at(born + layer * 0.07)
    for (const x of [-0.255, 0.255]) for (const z of [-0.405, 0, 0.405]) carton(builder, [at[0] + x, at[1] + PALLET[1] + layer * CARTON[1], at[2] + z], pick(PAINT.kraft), 0, layer === layers - 1 || born !== undefined)
  }
  if (born !== undefined) builder.at()
}

// ---------------------------------------------------------------- the floor
// Pours of concrete, each a shade of its own: tone, not joints, so nothing thin shimmers far off.
for (const z of BAYS) for (let across = 0; across < 4; across++) b.box(8, 0.3, 7.5, { at: [-HX + 4 + across * 8, -0.3, z], color: pick(PAINT.floor) })

// ---------------------------------------------------------------- the walls
// Block to head height, cladding above, and a band of high windows in every bay.
const sideWindows = BAYS.map((z) => ({ at: BACK - z - 2.8, width: 5.6, sill: 3.4, head: 5.9 }))
for (const x of [-HX, HX]) {
  const face = x - Math.sign(x) * 0.05
  b.wall([x, BACK], [x, DOCK], 2.4, { thick: 0.3, color: PAINT.dado })
  b.wall([x, BACK], [x, DOCK], 11.0 - 2.4, { base: 2.4, thick: 0.3, color: PAINT.cladding, openings: sideWindows })
  for (const z of BAYS) {
    for (let bar = -1.4; bar <= 1.45; bar += 1.4) b.box(0.08, 2.5, 0.06, { at: [face, 5.8, z + bar], color: PAINT.frame })
    b.box(0.08, 0.06, 5.6, { at: [face, 7.0, z], color: PAINT.frame })
  }
}
// The end walls: high windows in both, and four doors for lorries in the dock wall.
const endWindows = [-12, -4, 4, 12].map((x) => ({ at: x + HX - 3, width: 6, sill: 4.2, head: 6.8 }))
const doorways = (top) => DOORS.map((x) => ({ at: x + HX - 1.6, width: 3.2, sill: 0, head: top }))
b.wall([-HX, BACK], [HX, BACK], 2.4, { thick: 0.3, color: PAINT.dado })
b.wall([-HX, BACK], [HX, BACK], WALL - 2.4, { base: 2.4, thick: 0.3, color: PAINT.cladding, openings: endWindows })
b.wall([-HX, DOCK], [HX, DOCK], 2.4, { thick: 0.3, color: PAINT.dado, openings: doorways(3.8) })
b.wall([-HX, DOCK], [HX, DOCK], WALL - 2.4, { base: 2.4, thick: 0.3, color: PAINT.cladding, openings: [...doorways(1.4), ...endWindows] })
for (const z of [BACK, DOCK]) {
  const face = z - Math.sign(z) * 0.05
  const top = WALL + 0.6
  const shape = new THREE.Shape([[-HX - 0.15, WALL], [HX + 0.15, WALL], [HX + 0.15, top], [0, top + (HX + 0.15) * Math.tan(PITCH)], [-HX - 0.15, top]].map(([x, y]) => new THREE.Vector2(x, y)))
  b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, z - 0.15), { color: PAINT.cladding })
  for (const x of [-12, -4, 4, 12]) {
    for (let bar = -1.5; bar <= 1.55; bar += 1.5) b.box(0.06, 2.6, 0.08, { at: [x + bar, 6.6, face], color: PAINT.frame })
    b.box(6, 0.06, 0.08, { at: [x, 7.7, face], color: PAINT.frame })
  }
}

// ---------------------------------------------------------------- the frames
// A column at each end of every frame, and a truss across it: two chords and a web of struts.
// Every frame is the same, so one is built and set down fourteen times (SCATTER, below).
const PANELS = 10
const panel = (index) => -HX + 0.7 + (index * (2 * HX - 1.4)) / PANELS
const frame = createBuilder()
for (const side of [-1, 1]) {
  const x = side * (HX - 0.45)
  for (const flange of [-0.24, 0.24]) frame.box(0.04, WALL, 0.36, { at: [x + flange, 0, 0], color: PAINT.steel })
  frame.box(0.44, WALL, 0.03, { at: [x, 0, 0], color: PAINT.steelShade })
  // A guard round its foot, where a forklift would hit it.
  frame.box(0.72, 1.0, 0.62, { at: [x, 0, 0], color: PAINT.guard })
}
const edge = HX - 0.7
beam([-edge, EAVE, 0], [edge, EAVE, 0], 0.18, 0.2, { color: PAINT.steel }, frame)
beam([-edge, chord(edge), 0], [0, chord(0), 0], 0.2, 0.2, { color: PAINT.steel }, frame)
beam([edge, chord(edge), 0], [0, chord(0), 0], 0.2, 0.2, { color: PAINT.steel }, frame)
for (let index = 0; index <= PANELS; index++) {
  const x = panel(index)
  beam([x, EAVE + 0.09, 0], [x, chord(x) - 0.1, 0], 0.08, 0.1, { color: PAINT.steelShade }, frame)
  if (index === PANELS) continue
  const next = panel(index + 1)
  const [low, top] = index < PANELS / 2 ? [next, x] : [x, next]
  beam([low, EAVE + 0.09, 0], [top, chord(top) - 0.1, 0], 0.08, 0.1, { color: PAINT.steelShade }, frame)
}
const frames = FRAMES.map((z) => ({ at: [0, 0, z === BACK ? z - 0.4 : z === DOCK ? z + 0.4 : z], turn: 0 }))

// ---------------------------------------------------------------- the roof
// Each slope is built lying flat and tipped up: purlins, the sheeting, and a skylight in every
// bay half way up it, open to the sky, with its glazing bars. The sun comes in through them.
const SKY = [6.2, 9.4]
for (const side of [-1, 1]) {
  b.group({ at: [0, 0, MID], turn: side > 0 ? Math.PI : 0 }, () => {
    b.group({ at: [-HX, WALL, 0], turn: [0, 0, PITCH] }, () => {
      for (let s = 0.4; s < SLOPE; s += 1.95) b.box(0.12, 0.24, LONG, { at: [s, 0, 0], color: PAINT.steelShade })
      const sheet = (s0, s1, z0, z1) => b.box(s1 - s0, 0.1, z1 - z0, { at: [(s0 + s1) / 2, 0.24, (z0 + z1) / 2], color: PAINT.roof })
      sheet(-0.3, SKY[0], -LONG / 2, LONG / 2)
      sheet(SKY[1], SLOPE + 0.03, -LONG / 2, LONG / 2)
      for (const z of FRAMES) sheet(SKY[0], SKY[1], z - MID - 0.8, z - MID + 0.8)
      for (const centre of BAYS) {
        const z = centre - MID
        const across = (SKY[0] + SKY[1]) / 2
        for (const s of [SKY[0] - 0.05, SKY[1] + 0.05]) b.box(0.1, 0.5, 5.9, { at: [s, 0.24, z], color: PAINT.steel })
        for (const end of [-2.95, 2.95]) b.box(SKY[1] - SKY[0], 0.5, 0.1, { at: [across, 0.24, z + end], color: PAINT.steel })
        for (let bar = -1.8; bar <= 1.85; bar += 1.2) b.box(SKY[1] - SKY[0], 0.05, 0.05, { at: [across, 0.62, z + bar], color: PAINT.frame })
        b.box(0.05, 0.05, 5.9, { at: [across, 0.62, z], color: PAINT.frame })
      }
    })
  })
}

// ---------------------------------------------------------------- lamps and services
// High-bay lamps in three rows, hung from every truss, each with light of its own (glow): one
// lamp, set down thirty-six times (SCATTER). A duct runs along the right-hand side.
const LAMP_ROWS = [-5, LINE.x, 10.5]
const lamp = createBuilder()
lamp.cylinder(0.012, 0.012, EAVE - 8.98, { at: [0, 8.98, 0], color: PAINT.lamp, sides: 4 })
lamp.lathe([[0.31, 0], [0.22, 0.24], [0.0, 0.34]], { at: [0, 8.66, 0], color: PAINT.lamp, sides: 12 })
lamp.cylinder(0.27, 0.27, 0.02, { at: [0, 8.665, 0], color: PAINT.lens, sides: 12, glow: 1 })
const lamps = FRAMES.slice(1, -1).flatMap((z) => LAMP_ROWS.map((x) => ({ at: [x, 0, z], turn: 0 })))
alongZ(b, 0.42, LONG - 2.2, [12.6, 8.85, MID], { color: PAINT.zinc, sides: 14 })
for (const z of FRAMES.slice(1, -1)) {
  b.box(0.04, EAVE - 8.85, 0.04, { at: [12.6, 8.85, z], color: PAINT.frame })
  b.box(0.92, 0.05, 0.08, { at: [12.6, 8.4, z], color: PAINT.frame })
}

// ---------------------------------------------------------------- the walkway in the roof
// A catwalk down the left of the hall, hung from the trusses, with a caged ladder up to a landing
// at its head that looks out down the length of the hall.
const WALK = [CATWALK.landing[2], -66]
const walkLength = WALK[0] - WALK[1]
const walkMid = (WALK[0] + WALK[1]) / 2
b.box(1.1, 0.05, walkLength, { at: [CATWALK.x, CATWALK.deck - 0.05, walkMid], color: PAINT.deck })
for (const edge of [-0.58, 0.58]) {
  const x = CATWALK.x + edge
  b.box(0.06, 0.22, walkLength, { at: [x, CATWALK.deck - 0.25, walkMid], color: PAINT.frame })
  b.box(0.04, 0.1, walkLength, { at: [x, CATWALK.deck - 0.03, walkMid], color: PAINT.guard })
  b.box(0.05, 0.05, walkLength, { at: [x, CATWALK.deck + 1.05, walkMid], color: PAINT.guard })
  b.box(0.035, 0.035, walkLength, { at: [x, CATWALK.deck + 0.55, walkMid], color: PAINT.guard })
  for (let z = WALK[0] - 0.1; z > WALK[1]; z -= 1.875) b.box(0.045, 1.05, 0.045, { at: [x, CATWALK.deck, z], color: PAINT.guard })
  for (const z of FRAMES.filter((frame) => frame < WALK[0] && frame > WALK[1])) b.box(0.03, EAVE - 0.1 - CATWALK.deck, 0.03, { at: [x, CATWALK.deck, z], color: PAINT.steelShade })
}
b.box(1.1, 1.1, 0.05, { at: [CATWALK.x, CATWALK.deck, WALK[1]], color: PAINT.guard })
{
  const [x0, x1, z0, z1] = CATWALK.landing
  b.box(x1 - x0, 0.05, z1 - z0, { at: [(x0 + x1) / 2, CATWALK.deck - 0.05, (z0 + z1) / 2], color: PAINT.deck })
  b.box(x1 - x0, 0.22, 0.06, { at: [(x0 + x1) / 2, CATWALK.deck - 0.25, z0], color: PAINT.frame })
  for (const [from, to] of [[[CATWALK.x + 0.58, z0], [x1, z0]], [[x1, z0], [x1, z1]]]) {
    for (const y of [0.55, 1.07]) rod([from[0], CATWALK.deck + y, from[1]], [to[0], CATWALK.deck + y, to[1]], 0.022, { color: PAINT.guard })
    beam([from[0], CATWALK.deck - 0.03, from[1]], [to[0], CATWALK.deck - 0.03, to[1]], 0.1, 0.03, { color: PAINT.guard })
  }
  for (let x = CATWALK.x + 0.58 + 1.1; x < x1; x += 1.1) rod([x, CATWALK.deck, z0], [x, CATWALK.deck + 1.07, z0], 0.022, { color: PAINT.guard })
  for (let z = z0; z < z1; z += 1.15) rod([x1, CATWALK.deck, z], [x1, CATWALK.deck + 1.07, z], 0.022, { color: PAINT.guard })
  for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) b.box(0.12, CATWALK.deck - 0.05, 0.12, { at: [x, 0, z], color: PAINT.frame })
}
b.group({ at: [CATWALK.landing[0] + 0.5, 0, BACK - 0.55] }, () => {
  for (const x of [-0.25, 0.25]) b.box(0.05, CATWALK.deck + 1.1, 0.06, { at: [x, 0, 0], color: PAINT.guard })
  for (let y = 0.3; y < CATWALK.deck; y += 0.3) b.box(0.5, 0.03, 0.03, { at: [0, y, 0], color: PAINT.guard })
  for (let y = 2.4; y < CATWALK.deck + 1.1; y += 0.9) {
    for (const x of [-0.38, 0.38]) b.box(0.03, 0.03, 0.7, { at: [x, y, -0.35], color: PAINT.guard })
    b.box(0.79, 0.03, 0.03, { at: [0, y, -0.7], color: PAINT.guard })
  }
})

// The office in the back corner, two storeys of lit windows, a rail round its roof.
b.group({ at: [-13.75, 0, BACK - 4.2] }, () => {
  b.box(4.2, 6.5, 8.0, { color: PAINT.office })
  b.box(4.3, 0.12, 8.2, { at: [0, 6.5, 0], color: PAINT.frame })
  for (const y of [1.0, 4.1]) {
    for (const z of [-2.6, 0, 2.6]) b.box(0.06, 1.5, 2.0, { at: [2.12, y, z], color: PAINT.lit, glow: 0.7 })
    for (const x of [-1.0, 1.0]) b.box(1.6, 1.5, 0.06, { at: [x, y, -4.02], color: PAINT.lit, glow: 0.7 })
  }
  b.box(0.06, 2.2, 1.0, { at: [2.12, 0, -3.3], color: PAINT.door })
  b.box(0.05, 1.05, 8.0, { at: [-2.05, 6.62, 0], color: PAINT.guard })
  b.box(4.1, 1.05, 0.05, { at: [0, 6.62, -4.0], color: PAINT.guard })
})

// ---------------------------------------------------------------- the floor's paint
// The pedestrian aisle down the left of the line, its edges, and arrows the way the work goes.
const AISLE_ENDS = [BACK - 2, -72]
b.box(AISLE.to - AISLE.from, 0.01, AISLE_ENDS[0] - AISLE_ENDS[1], { at: [(AISLE.from + AISLE.to) / 2, 0, (AISLE_ENDS[0] + AISLE_ENDS[1]) / 2], color: PAINT.aisle })
for (const x of [AISLE.from + 0.06, AISLE.to - 0.06]) b.box(0.1, 0.016, AISLE_ENDS[0] - AISLE_ENDS[1], { at: [x, 0, (AISLE_ENDS[0] + AISLE_ENDS[1]) / 2], color: PAINT.line })
for (let z = BACK - 8; z > -70; z -= 12) b.extrude([[-4.4, z], [-4.0, z - 0.55], [-3.6, z], [-3.78, z], [-4.0, z - 0.3], [-4.22, z]], 0.016, { color: PAINT.arrow })
// The edges of the line's own zone, and lanes in front of the dock doors.
for (const x of [LINE.x - 3.4, LINE.x + 3.4]) b.box(0.1, 0.016, 66, { at: [x, 0, -21], color: PAINT.line })
for (const x of DOORS) {
  if (x !== DOORS[3]) bay(x, -67.6, 3.0, 12.4)
  hatch(x - 1.6, -75.85, x + 1.6, -74.95)
}

// ---------------------------------------------------------------- the line
// Conveyors: a belt between side rails on legs, or bare rails with rollers set in (SCATTER).
const ROLLERS = []
function conveyor(from, to, rollers = false) {
  const length = from - to
  const middle = (from + to) / 2
  for (const side of [-1, 1]) {
    b.box(0.06, 0.16, length, { at: [LINE.x + side * 0.41, LINE.top - 0.1, middle], color: PAINT.machineLight })
    for (let z = from - 0.35; z > to; z -= 2.1) b.box(0.06, LINE.top - 0.1, 0.06, { at: [LINE.x + side * 0.38, 0, z], color: PAINT.machine })
  }
  for (let z = from - 0.35; z > to; z -= 2.1) b.box(0.7, 0.05, 0.05, { at: [LINE.x, 0.25, z], color: PAINT.machine })
  if (rollers) for (let z = from - 0.09; z > to + 0.05; z -= 0.17) ROLLERS.push({ at: [LINE.x, LINE.top - 0.032, z] })
  else b.box(0.72, 0.04, length, { at: [LINE.x, LINE.top - 0.04, middle], color: PAINT.belt })
}

// In at the back: steel coil on a decoiler, a straightener, and the strip fed to the presses.
b.group({ at: [LINE.x, 0, 10.4] }, () => {
  b.box(1.9, 0.5, 1.6, { color: PAINT.machine })
  for (const x of [-0.8, 0.8]) b.box(0.18, 1.0, 0.5, { at: [x, 0.5, 0], color: PAINT.machine })
  b.lathe([[0.22, 0], [0.82, 0], [0.82, 1.2], [0.22, 1.2], [0.22, 0]], { at: [0.6, 1.45, 0], turn: [0, 0, Math.PI / 2], color: PAINT.coil, sides: 28 })
  alongX(b, 0.2, 1.7, [0, 1.45, 0], { color: PAINT.coilCore, sides: 12 })
})
b.group({ at: [LINE.x, 0, 7.2] }, () => {
  b.box(1.5, 1.05, 1.3, { color: PAINT.machine })
  b.box(1.3, 0.35, 1.1, { at: [0, 1.05, 0], color: PAINT.machineLight })
  for (const z of [-0.36, 0, 0.36]) alongX(b, 0.08, 1.4, [0, 1.4, z], { color: PAINT.zinc, sides: 10 })
  b.box(0.5, 0.4, 0.3, { at: [-1.0, 0.6, 0.4], color: PAINT.machineDark })
})
beam([LINE.x, 0.7, 9.9], [LINE.x, 1.2, 7.85], 0.6, 0.006, { color: PAINT.bare })
conveyor(6.5, PRESSES[0] + 1.15, true)
beam([LINE.x, LINE.top + 0.003, 6.55], [LINE.x, LINE.top + 0.003, PRESSES[0] + 1.05], 0.6, 0.006, { color: PAINT.bare })

// Three presses in a row. Each is a bed, two uprights, a crown with its flywheel behind a yellow
// guard, and a slide that carries the upper die down onto the lower.
function press(z) {
  b.group({ at: [LINE.x, 0, z] }, () => {
    b.box(2.9, 0.95, 2.3, { color: PAINT.machine })
    b.box(2.5, 0.12, 1.9, { at: [0, 0.95, 0], color: PAINT.machineLight })
    b.box(1.9, 0.3, 1.5, { at: [0, 1.07, 0], color: PAINT.machineDark })
    for (const side of [-1, 1]) {
      b.box(0.8, 4.4, 2.3, { at: [side * 1.85, 0, 0], color: PAINT.machine })
      b.box(0.82, 0.14, 2.32, { at: [side * 1.85, 1.9, 0], color: PAINT.machineLight })
      for (const across of [-0.6, 0.6]) b.cylinder(0.05, 0.05, 0.71, { at: [side * 0.8, 1.37, across], color: PAINT.zinc, sides: 8 })
    }
    b.box(1.9, 0.36, 1.5, { at: [0, 2.07, 0], color: PAINT.machineDark })
    b.box(2.7, 0.12, 2.0, { at: [0, 2.43, 0], color: PAINT.guard })
    b.box(2.7, 0.75, 2.0, { at: [0, 2.55, 0], color: PAINT.machineLight })
    b.box(4.6, 1.2, 2.5, { at: [0, 4.4, 0], color: PAINT.machine })
    b.box(4.8, 0.12, 2.7, { at: [0, 5.6, 0], color: PAINT.machineLight })
    alongX(b, 0.9, 0.36, [2.48, 4.95, 0], { color: PAINT.guard, sides: 24 })
    alongZ(b, 0.3, 0.9, [0.9, 6.02, 0], { color: PAINT.machineDark, sides: 14 })
    // The operator's console on a post, its screen lit, on the aisle side.
    b.box(0.08, 1.4, 0.08, { at: [-2.55, 0, 1.0], color: PAINT.machineDark })
    b.box(0.32, 0.46, 0.56, { at: [-2.55, 1.35, 1.0], color: PAINT.machineLight })
    b.box(0.02, 0.26, 0.4, { at: [-2.72, 1.45, 1.0], color: PAINT.screen, glow: 0.9 })
    // Light-curtain posts either side of the opening.
    for (const across of [-1.25, 1.25]) {
      b.box(0.07, 2.1, 0.07, { at: [-1.25, 0, across], color: PAINT.guard })
      b.ball(0.035, { at: [-1.25, 2.15, across], color: PAINT.signal, glow: 1, detail: 0 })
    }
    // A cabinet for its drives, with a status lamp.
    b.box(1.2, 2.1, 0.55, { at: [2.75, 0, -1.6], color: PAINT.machineLight })
    b.box(0.08, 0.08, 0.02, { at: [2.45, 1.85, -1.31], color: PAINT.lit, glow: 1 })
  })
  footing(LINE.x - 2.8, z - 1.75, LINE.x + 2.8, z + 1.75)
}
PRESSES.forEach(press)
conveyor(PRESSES[0] - 1.15, PRESSES[1] + 1.15)
conveyor(PRESSES[1] - 1.15, PRESSES[2] + 1.15)
conveyor(PRESSES[2] - 1.15, CELL.z + 0.85)
// A jib crane beside the presses, for changing the dies.
b.group({ at: [LINE.x - 3.0, 0, (PRESSES[0] + PRESSES[1]) / 2] }, () => {
  b.box(0.7, 0.05, 0.7, { color: PAINT.machineDark })
  b.cylinder(0.16, 0.18, 5.6, { at: [0, 0.05, 0], color: PAINT.guard, sides: 14 })
  b.box(4.6, 0.32, 0.18, { at: [2.2, 5.1, 0], color: PAINT.guard })
  beam([0, 4.3, 0], [2.6, 5.1, 0], 0.08, 0.08, { color: PAINT.guard })
  b.box(0.36, 0.3, 0.32, { at: [3.0, 4.8, 0], color: PAINT.machineDark })
  b.box(0.012, 1.6, 0.012, { at: [3.0, 3.2, 0], color: PAINT.machineDark })
  b.lathe([[0, 0], [0.12, 0.02], [0.14, 0.2], [0.05, 0.28], [0, 0.28]], { at: [3.0, 2.92, 0], color: PAINT.guard, sides: 10 })
})

// The weld cell: a turntable on the line and a robot either side of it, each with its torch to
// the part. An industrial arm from cylinders and boxes, posed by hand, reaching along its own +x.
function robot(at, turn, pose) {
  const { shoulder, elbow, wrist, tip } = pose
  b.group({ at, turn }, () => {
    b.box(0.86, 0.5, 0.86, { color: PAINT.robotDark })
    b.cylinder(0.42, 0.46, 0.28, { at: [0, 0.5, 0], color: PAINT.robot, sides: 22 })
    b.cylinder(0.33, 0.37, 0.3, { at: [0, 0.78, 0], color: PAINT.robot, sides: 22 })
    b.box(0.52, 0.46, 0.6, { at: [0.04, 1.02, 0], color: PAINT.robot })
    alongZ(b, 0.25, 0.74, [shoulder[0], shoulder[1], 0], { color: PAINT.robot, sides: 18 })
    alongZ(b, 0.1, 0.78, [shoulder[0], shoulder[1], 0], { color: PAINT.robotDark, sides: 12 })
    beam(shoulder, elbow, 0.3, 0.27, { color: PAINT.robot })
    alongZ(b, 0.2, 0.5, [elbow[0], elbow[1], 0], { color: PAINT.robot, sides: 18 })
    const back = [elbow[0] - (wrist[0] - elbow[0]) * 0.3, elbow[1] - (wrist[1] - elbow[1]) * 0.3, 0]
    beam(back, elbow, 0.32, 0.3, { color: PAINT.robot })
    beam(elbow, wrist, 0.2, 0.2, { color: PAINT.robot })
    b.ball(0.12, { at: wrist, color: PAINT.robotDark, detail: 1 })
    if (tip) {
      b.tube([wrist, [wrist[0] + 0.16, wrist[1] - 0.22, 0], tip], 0.028, { color: PAINT.robotDark, sides: 8 })
      b.cylinder(0.022, 0.034, 0.09, { at: tip, turn: [0, 0, Math.PI], color: PAINT.zinc, sides: 8 })
      b.ball(0.04, { at: [tip[0], tip[1] - 0.1, tip[2]], color: PAINT.arc, glow: 1, detail: 1 })
    }
    b.tube([[shoulder[0] - 0.3, shoulder[1] - 0.1, 0.16], [elbow[0] - 0.16, elbow[1] + 0.24, 0.16], [wrist[0] - 0.05, wrist[1] + 0.18, 0.1]], 0.03, { color: PAINT.rubber, sides: 6 })
  })
}
const weld = { shoulder: [0.1, 1.3, 0], elbow: [0.32, 2.32, 0], wrist: [1.3, 1.66, 0], tip: [1.55, 1.16, 0] }
robot([LINE.x - 1.75, 0, CELL.z + 0.15], 0, weld)
robot([LINE.x + 1.75, 0, CELL.z - 0.15], Math.PI, { ...weld, elbow: [0.28, 2.4, 0], wrist: [1.3, 1.72, 0] })
export const TORCH = [LINE.x - 0.2, 1.06, CELL.z + 0.15]
b.group({ at: [LINE.x, 0, CELL.z] }, () => {
  b.cylinder(0.55, 0.62, 0.62, { color: PAINT.machine, sides: 20 })
  b.cylinder(0.78, 0.78, 0.08, { at: [0, 0.62, 0], color: PAINT.machineLight, sides: 28 })
  // The part on the fixture, being welded.
  b.box(0.5, 0.02, 0.42, { at: [0, 0.7, 0], color: PAINT.bare })
  for (const x of [-0.24, 0.24]) b.box(0.02, 0.3, 0.42, { at: [x, 0.72, 0], color: PAINT.bare })
  for (const z of [-0.2, 0.2]) b.box(0.46, 0.3, 0.02, { at: [0, 0.72, z], color: PAINT.bare })
})
footing(LINE.x - 3.0, CELL.z - 3.2, LINE.x + 3.0, CELL.z + 3.2, 0.45)
// A rail round the cell: waist height on the aisle side, a full-height mesh fence elsewhere.
function fence(from, to, high) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const posts = Math.max(1, Math.round(length / 1.6))
  for (let post = 0; post <= posts; post++) b.box(0.07, high, 0.07, { at: [from[0] + ((to[0] - from[0]) * post) / posts, 0, from[1] + ((to[1] - from[1]) * post) / posts], color: PAINT.guard })
  for (const y of high > 1.5 ? [0.15, 1.1, high - 0.05] : [0.5, high - 0.05]) beam([from[0], y, from[1]], [to[0], y, to[1]], 0.045, 0.045, { color: PAINT.guard })
  if (high > 1.5) for (let along = 0.12; along < length - 0.05; along += 0.14) {
    const f = along / length
    b.box(0.016, high - 0.3, 0.016, { at: [from[0] + (to[0] - from[0]) * f, 0.15, from[1] + (to[1] - from[1]) * f], color: PAINT.machineDark })
  }
}
const cell = [LINE.x - 2.6, CELL.z + 2.8, LINE.x + 2.6, CELL.z - 2.8]
fence([cell[0], cell[1]], [cell[0], cell[3]], 1.1)
fence([cell[2], cell[1]], [cell[2], cell[3]], 2.2)
for (const [z, high] of [[cell[1], 1.1], [cell[3], 2.2]]) {
  fence([cell[0], z], [LINE.x - 0.7, z], high)
  fence([LINE.x + 0.7, z], [cell[2], z], high)
}
conveyor(CELL.z - 0.85, PACK.z + 1.35, true)

// Packing: a case packer over the line, a short run of rollers, and a robot that stacks the
// cartons onto pallets. The stack on the aisle side is built up as the visitor walks past it.
b.group({ at: [LINE.x, 0, PACK.z] }, () => {
  b.box(2.3, 0.85, 2.7, { color: PAINT.machine })
  for (const x of [-1.1, 1.1]) for (const z of [-1.3, 1.3]) b.box(0.1, 1.5, 0.1, { at: [x, 0.85, z], color: PAINT.machineLight })
  b.box(2.3, 0.4, 2.7, { at: [0, 2.35, 0], color: PAINT.machine })
  for (const x of [-1.13, 1.13]) b.box(0.03, 1.4, 2.5, { at: [x, 0.9, 0], color: PAINT.frame })
  b.box(0.03, 0.3, 0.42, { at: [-1.16, 1.7, 1.0], color: PAINT.screen, glow: 0.9 })
  b.box(0.7, 0.85, 1.2, { at: [1.75, 0, -0.3], color: PAINT.machineLight })
  for (let flat = 0; flat < 14; flat++) b.box(0.03, 0.7, 0.9, { at: [1.6 + flat * 0.035, 0.85, -0.3], turn: [0, 0, -0.12], color: pick(PAINT.kraft) })
  b.box(0.12, 0.12, 0.12, { at: [0, 2.75, 1.0], color: PAINT.guard })
  b.box(0.1, 0.1, 0.1, { at: [0, 2.87, 1.0], color: PAINT.signal, glow: 1 })
})
conveyor(PACK.z - 1.35, PACK.stack + 0.65, true)
for (const z of [PACK.z - 1.75, PACK.z - 2.45, PACK.z - 3.15]) carton(b, [LINE.x, LINE.top + 0.002, z], pick(PAINT.kraft), Math.PI / 2)
b.group({ at: [LINE.x, 0, PACK.stack - 0.6] }, () => {
  b.box(0.95, 0.4, 0.95, { color: PAINT.robotDark })
  b.cylinder(0.42, 0.46, 0.3, { at: [0, 0.4, 0], color: PAINT.robot, sides: 22 })
  b.cylinder(0.34, 0.37, 0.36, { at: [0, 0.7, 0], color: PAINT.robot, sides: 22 })
  beam([0, 1.0, 0], [-0.5, 2.6, 0], 0.32, 0.3, { color: PAINT.robot })
  alongZ(b, 0.22, 0.56, [-0.5, 2.6, 0], { color: PAINT.robot, sides: 18 })
  beam([-0.5, 2.6, 0], [-1.85, 2.2, 0], 0.22, 0.22, { color: PAINT.robot })
  beam([-0.2, 2.69, 0], [-0.5, 2.6, 0], 0.34, 0.32, { color: PAINT.robot })
  beam([-1.85, 2.2, 0], [-1.85, 1.86, 0], 0.08, 0.08, { color: PAINT.robotDark })
  b.box(0.46, 0.06, 0.36, { at: [-1.85, 1.8, 0], color: PAINT.machineDark })
  carton(b, [-1.85, 1.5, 0], PAINT.kraft[0])
})
loaded(b, [LINE.x - 2.15, 0, PACK.stack - 0.6], 4, 2.7)
loaded(b, [LINE.x + 2.15, 0, PACK.stack - 0.6], 1)
footing(LINE.x - 2.9, PACK.stack - 2.0, LINE.x + 2.9, PACK.stack + 0.8, 0.4)
// The stretch wrapper, and a finished pallet on it that is wrapped as the visitor arrives.
b.group({ at: [LINE.x + 0.2, 0, -59.6] }, () => {
  b.cylinder(0.95, 0.95, 0.12, { color: PAINT.machine, sides: 30 })
  b.box(0.3, 2.9, 0.34, { at: [1.35, 0, 0], color: PAINT.machine })
  b.box(0.2, 0.55, 0.5, { at: [1.1, 1.0, 0], color: PAINT.machineLight })
  b.cylinder(0.1, 0.1, 0.5, { at: [0.94, 1.02, 0.1], color: PAINT.film, sides: 12 })
  b.box(0.04, 0.2, 0.2, { at: [1.52, 1.8, 0], color: PAINT.screen, glow: 0.8 })
  pallet(b, [0, 0.12, 0])
  b.at(3.05)
  b.box(1.04, 1.24, 1.24, { at: [0, 0.29, 0], color: PAINT.film })
  b.at()
})

// ---------------------------------------------------------------- the racking
// Pallet racking down the right-hand wall: blue frames and orange beams, four levels, a frame
// and a bay of beams each built once and set down along the wall (SCATTER).
const RACK = { x: 14.6, from: -17, to: -69.25, levels: [0, 1.85, 3.7, 5.55] }
const RACK_BAYS = Math.round((RACK.from - RACK.to) / 2.75)
const rackFrame = createBuilder()
for (const dx of [-0.47, 0.47]) rackFrame.box(0.09, 6.9, 0.07, { at: [dx, 0, 0], color: PAINT.rack })
for (let y = 0.3; y < 6.2; y += 1.2) beam([-0.44, y, 0], [0.44, y + 1.05, 0], 0.03, 0.03, { color: PAINT.rack }, rackFrame)
const rackBeams = createBuilder()
for (const y of RACK.levels.slice(1)) for (const dx of [-0.47, 0.47]) rackBeams.box(0.06, 0.12, 2.68, { at: [dx, y, 0], color: PAINT.beam })
const rackFrames = Array.from({ length: RACK_BAYS + 1 }, (_, index) => ({ at: [RACK.x, 0, RACK.from - index * 2.75], turn: 0 }))
const rackBays = Array.from({ length: RACK_BAYS }, (_, index) => ({ at: [RACK.x, 0, RACK.from - 1.375 - index * 2.75], turn: 0 }))

// ---------------------------------------------------------------- the dock
// Outside each door the floor runs on to a platform with rubber bumpers; the yard is a lorry's
// bed below it. A trailer is backed up to one door, and the open door looks out on the yard.
b.box(2 * HX + 0.3, 1.4, 1.4, { at: [0, -1.4, DOCK - 0.85], color: PAINT.dado })
for (const x of DOORS) {
  b.box(3.0, 0.03, 1.8, { at: [x, -0.02, DOCK - 0.8], color: PAINT.zinc })
  for (const side of [-1, 1]) b.box(0.3, 0.5, 0.14, { at: [x + side * 1.2, -0.7, DOCK - 1.62], color: PAINT.bumper })
  b.box(3.3, 0.36, 0.26, { at: [x, 3.86, DOCK + 0.28], color: PAINT.machineLight })
  b.box(0.12, 0.08, 0.12, { at: [x - 1.95, 3.2, DOCK + 0.2], color: PAINT.lit, glow: 1 })
}
// Two doors are shut, two are rolled up.
for (const x of [DOORS[0], DOORS[3]]) {
  b.box(3.2, 3.8, 0.06, { at: [x, 0, DOCK + 0.18], color: PAINT.door })
  for (let y = 0.25; y < 3.8; y += 0.26) b.box(3.2, 0.03, 0.02, { at: [x, y, DOCK + 0.22], color: PAINT.zinc })
}
// A trailer at door two, its doors folded back and two pallets aboard.
const trailer = (x, z, open) => b.group({ at: [x, 0, z] }, () => {
  const length = 13.2
  b.box(2.5, 0.12, length, { at: [0, -0.12, -length / 2], color: PAINT.machineDark })
  b.box(2.5, 0.1, length, { at: [0, 2.7, -length / 2], color: PAINT.trailer })
  for (const side of [-1, 1]) b.box(0.06, 2.7, length, { at: [side * 1.22, 0, -length / 2], color: PAINT.trailer })
  b.box(2.5, 2.8, 0.08, { at: [0, 0, -length], color: PAINT.trailer })
  if (open) for (const side of [-1, 1]) b.box(0.04, 2.6, 1.24, { at: [side * 1.28, 0.05, -0.62], color: PAINT.trailer })
  else b.box(2.5, 2.7, 0.06, { at: [0, 0, -0.03], color: PAINT.trailer })
  for (const at of [-9.6, -10.9, -12.2]) for (const side of [-0.95, 0.95]) alongX(b, 0.5, 0.36, [side, -0.76, at], { color: PAINT.rubber, sides: 12 })
  b.box(2.3, 0.5, 9.0, { at: [0, -0.62, -6.5], color: PAINT.machineDark })
  for (const side of [-0.9, 0.9]) b.box(0.1, 1.05, 0.1, { at: [side, -1.25, -3.2], color: PAINT.machineDark })
})
trailer(DOORS[1], DOCK - 1.6, true)
loaded(b, [DOORS[1] - 0.6, 0, DOCK - 13.5])
loaded(b, [DOORS[1] + 0.6, 0, DOCK - 13.5])
// The yard: asphalt and its markings, and beyond it a fence, warehouses, trees and the sky.
b.slab(900, 900, { at: [0, -1.33, -200], color: PAINT.grass })
b.box(150, 0.1, 110, { at: [0, -1.35, DOCK - 1.6 - 55], color: PAINT.asphalt })
for (let x = -30; x <= 36; x += 4.2) b.box(0.14, 0.012, 9, { at: [x, -1.25, -116], color: PAINT.arrow })
for (const x of [-20, 30]) b.box(0.18, 0.012, 30, { at: [x, -1.25, -92], color: PAINT.arrow })
for (let x = -70; x <= 70; x += 3.5) b.box(0.05, 2.2, 0.05, { at: [x, -1.25, -150], color: PAINT.frame })
b.box(140, 0.05, 0.05, { at: [0, 0.9, -150], color: PAINT.frame })
for (const [x, w, h] of [[-46, 44, 9], [8, 38, 11], [52, 34, 8]]) {
  b.box(w, h, 24, { at: [x, -1.3, -176], color: pick(PAINT.far) })
  b.box(w + 0.4, 0.5, 24.4, { at: [x, h - 1.3, -176], color: PAINT.machineLight })
}
for (let tree = 0; tree < 16; tree++) {
  const x = -64 + tree * 8.4 + between(-2, 2)
  const z = between(-156, -160)
  const size = between(0.9, 1.4)
  b.cylinder(0.18 * size, 0.24 * size, 2.6 * size, { at: [x, -1.3, z], color: PAINT.trunk, sides: 6 })
  b.ball(2.2 * size, { at: [x, 3.4 * size - 1.3, z], color: PAINT.tree, detail: 0, flat: true })
}
for (const x of [-34, 46]) trailer(x, -100, false)

// ---------------------------------------------------------------- the rest of the floor
// A forklift on its way to the open door with a pallet up on its forks.
b.group({ at: [7.6, 0, -71.6], turn: 0.6 }, () => {
  b.box(1.1, 0.75, 1.7, { at: [0, 0.18, 0.1], color: PAINT.guard })
  b.box(1.12, 0.6, 0.5, { at: [0, 0.3, 0.95], color: PAINT.machineDark })
  for (const z of [-0.55, 0.75]) for (const x of [-0.5, 0.5]) alongX(b, 0.25, 0.22, [x, 0.25, z], { color: PAINT.rubber, sides: 14 })
  b.box(0.5, 0.42, 0.5, { at: [0, 0.93, 0.3], color: PAINT.machineDark })
  b.box(0.5, 0.5, 0.08, { at: [0, 1.35, 0.55], color: PAINT.machineDark })
  for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.6]) b.box(0.06, 1.25, 0.06, { at: [x, 0.93, z], color: PAINT.machineDark })
  b.box(1.08, 0.06, 1.15, { at: [0, 2.18, 0.08], color: PAINT.machineDark })
  for (const x of [-0.32, 0.32]) b.box(0.09, 2.5, 0.12, { at: [x, 0.1, -0.85], color: PAINT.machineDark })
  b.box(0.84, 0.55, 0.06, { at: [0, 0.45, -0.95], color: PAINT.machineLight })
  for (const x of [-0.3, 0.3]) b.box(0.12, 0.04, 1.15, { at: [x, 0.45, -1.55], color: PAINT.machineDark })
  loaded(b, [0, 0.49, -1.6], 3)
})
// Benches and tool boards along the left wall.
for (const z of BAYS.slice(1, 6)) {
  b.group({ at: [-14.9, 0, z] }, () => {
    b.box(0.9, 0.05, 2.6, { at: [0, 0.88, 0], color: PAINT.wood })
    for (const dz of [-1.2, 1.2]) b.box(0.8, 0.88, 0.06, { at: [0, 0, dz], color: PAINT.machine })
    b.box(0.6, 0.6, 1.0, { at: [0, 0, 0.6], color: PAINT.machineLight })
    b.box(0.04, 1.2, 2.6, { at: [-0.5, 1.2, 0], color: PAINT.machineLight })
    for (let tool = 0; tool < 7; tool++) b.box(0.03, between(0.15, 0.4), 0.06, { at: [-0.47, between(1.4, 1.9), -1.1 + tool * 0.36], color: pick([PAINT.robot, PAINT.machineDark, PAINT.zinc]) })
  })
}
// Pallets of parts waiting in painted bays either side of the presses, and of finished units by
// the packer.
const WAITING = [[-1.2, 3.8], [-1.2, 2.0], [-1.2, 0.2], [-1.2, -1.6], [-1.2, -8.5], [-1.2, -16.0], [8.6, -2.2], [8.6, -5.6], [8.6, -10.2], [8.6, -13.6], [10.2, -2.2], [10.2, -5.6]]
const READY = [[8.6, -42.6], [8.6, -45.4]]
for (const [x, z] of [...WAITING, ...READY]) bay(x, z, 1.4, 1.6)

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down many times
// Things there are hundreds of, each built once: a roller, a formed part, a finished unit, a
// pallet of cartons, an empty pallet, a bollard, a coil.
const roller = createBuilder()
alongX(roller, 0.03, 0.74, [0, 0, 0], { color: PAINT.zinc, sides: 8 })

// The part as the presses leave it: a pressed tray of bare steel, open at the top, with a rim
// round it and darker inside.
const shell = createBuilder()
shell.box(0.5, 0.02, 0.42, { color: PAINT.bareInside })
for (const x of [-0.24, 0.24]) shell.box(0.02, 0.24, 0.42, { at: [x, 0.02, 0], color: PAINT.bare })
for (const z of [-0.2, 0.2]) shell.box(0.46, 0.24, 0.02, { at: [0, 0.02, z], color: PAINT.bare })
for (const z of [-0.215, 0.215]) shell.box(0.58, 0.015, 0.05, { at: [0, 0.26, z], color: PAINT.bare })
for (const x of [-0.265, 0.265]) shell.box(0.05, 0.015, 0.38, { at: [x, 0.26, 0], color: PAINT.bare })

// The part as the cell leaves it: closed, its face fitted, a small window lit.
const unit = createBuilder()
unit.box(0.5, 0.32, 0.42, { color: PAINT.bare })
unit.box(0.02, 0.3, 0.4, { at: [-0.26, 0.01, 0], color: PAINT.robot })
unit.box(0.012, 0.08, 0.16, { at: [-0.276, 0.2, 0.08], color: PAINT.screen, glow: 0.6 })

const crate = createBuilder()
loaded(crate, [0, 0, 0])

const empty = createBuilder()
pallet(empty, [0, 0, 0])

const bollard = createBuilder()
bollard.cylinder(0.08, 0.08, 1.05, { color: PAINT.guard, sides: 10 })
for (const y of [0.62, 0.86]) bollard.cylinder(0.083, 0.083, 0.08, { at: [0, y, 0], color: PAINT.hatch, sides: 10 })
bollard.cylinder(0.11, 0.11, 0.02, { color: PAINT.machineDark, sides: 10 })

const coil = createBuilder()
coil.box(1.0, 0.16, 1.2, { color: PAINT.wood })
coil.lathe([[0.22, 0], [0.75, 0], [0.75, 1.1], [0.22, 1.1], [0.22, 0]], { at: [0.55, 0.91, 0], turn: [0, 0, Math.PI / 2], color: PAINT.coil, sides: 24 })

// Parts on the belts: trays from the presses to the cell, finished units on from it.
const trays = []
const units = []
const pallets = []
for (const [from, to] of [[PRESSES[0] - 1.6, PRESSES[1] + 1.4], [PRESSES[1] - 1.6, PRESSES[2] + 1.4], [PRESSES[2] - 1.6, CELL.z + 1.2]]) {
  for (let z = from; z > to; z -= 0.95) trays.push({ at: [LINE.x, LINE.top + 0.002, z], turn: 0 })
}
for (let z = CELL.z - 1.3; z > PACK.z + 1.6; z -= 0.9) units.push({ at: [LINE.x, LINE.top + 0.002, z], turn: 0 })
// Waiting on pallets, three high and two by two to a layer, each a little askew.
const stack = (list, [x, z], height, across) => {
  pallets.push({ at: [x, 0, z], turn: 0 })
  for (let layer = 0; layer < 3; layer++) for (const dx of [-0.25 * across, 0.25 * across]) for (const dz of [-0.27, 0.27]) list.push({ at: [x + dx, PALLET[1] + layer * height + 0.002, z + dz], turn: between(-0.04, 0.04) })
}
WAITING.forEach((spot) => stack(trays, spot, 0.29, 1.18))
READY.forEach((spot) => stack(units, spot, 0.335, 1.02))

// Cartons on pallets: in the racking, and staged in the lanes in front of the dock doors.
const crates = []
for (let index = 0; index < RACK_BAYS; index++) {
  const z = RACK.from - 1.375 - index * 2.75
  RACK.levels.forEach((y) => {
    for (const dz of [-0.66, 0.66]) if (random() < 0.8) crates.push({ at: [RACK.x, y ? y + 0.12 : 0, z + dz], turn: 0, tint: pick(["#ffffff", "#f2ece2", "#e9e4dc"]) })
  })
}
for (const [x, rows] of [[DOORS[0], 5], [DOORS[1], 1]]) {
  for (let row = 0; row < rows; row++) for (const dx of [-0.65, 0.65]) crates.push({ at: [x + dx, 0, -73.2 + row * 1.45], turn: 0, tint: pick(["#ffffff", "#f2ece2"]) })
}
// Empty pallets in stacks by the dock.
for (const [x, z, count] of [[-13.6, -70.6, 9], [-13.6, -68.9, 6], [-12.2, -70.6, 11]]) for (let level = 0; level < count; level++) pallets.push({ at: [x, level * PALLET[1], z], turn: between(-0.03, 0.03) })
// Bollards along the aisle, and either side of every dock door.
const posts = []
for (let z = -3.4; z > -60; z -= 7.5) posts.push({ at: [AISLE.to + 0.35, 0, z], turn: 0 })
for (const x of DOORS) for (const side of [-1, 1]) posts.push({ at: [x + side * 1.85, 0, DOCK + 0.55], turn: 0 })
// Coil waiting by the decoiler.
const coils = [[-6.8, 11.6], [-6.8, 9.6], [-6.8, 7.6], [0.6, 12.6], [0.6, 14.6], [2.4, 14.6], [4.2, 14.6], [0.6, 16.6], [2.4, 16.6]].map(([x, z]) => ({ at: [x, 0, z], turn: 0 }))

export const SCATTER = [
  { geometry: frame.geometry(), spots: frames },
  { geometry: lamp.geometry(), spots: lamps, afloat: true },
  { geometry: rackFrame.geometry(), spots: rackFrames },
  { geometry: rackBeams.geometry(), spots: rackBays },
  { geometry: roller.geometry(), spots: ROLLERS },
  { geometry: shell.geometry(), spots: trays },
  { geometry: unit.geometry(), spots: units },
  { geometry: crate.geometry(), spots: crates },
  { geometry: empty.geometry(), spots: pallets },
  { geometry: bollard.geometry(), spots: posts },
  { geometry: coil.geometry(), spots: coils },
]

// The sun through the skylights, a shaft to every other bay on each slope: a hall's air has
// enough dust in it to show them.
const skyAt = (SKY[0] + SKY[1]) / 2
export const BEAMS = BAYS.flatMap((z, index) =>
  [-1, 1]
    .filter((side) => (index + (side > 0 ? 1 : 0)) % 2 === 0)
    .map((side) => ({ through: [side * (HX - skyAt * Math.cos(PITCH)), WALL + skyAt * Math.sin(PITCH), z], roof: true, size: [SKY[1] - SKY[0] - 0.2, 5.6], length: 15, color: "#fff3dc", strength: 0.05, fade: 0.8 }))
)

// The real lights: one at the torches, which lights the robots from below, and one by the open
// door. The rest of the hall's light is the sky through the roof and the windows.
export const LAMPS = [
  { at: [LINE.x, 1.6, CELL.z], color: "#ffd2a0", power: 9, reach: 7 },
  { at: [OPEN - 1, 3.4, -70], color: "#fff0d8", power: 40, reach: 14 },
]

// Warm dust turning in the light, from the floor to the trusses.
export const AIR = [{ kind: "dust", count: 300, box: [28, 9, 28], band: [0.2, 9.2], size: 0.024, drift: 0.3, fall: -0.012, color: "#ffe9c8", opacity: 0.55, shy: 0.1 }]

// A hall: the sun brought near, its shadows worked out wide enough to reach from the roof to the
// far end, a little haze down the length of it, and a camera that can stand close to things.
export const ASSETS = []
export const SETTING = { sun: 1.15, ambient: 1.3, fog: 2.0, shadow: [44, 60], sunAt: 70, bias: [-0.0002, 0.04], near: 0.1 }

// No ground that rises or falls, and no water.
export const TERRAIN = null
export const WATER = []
