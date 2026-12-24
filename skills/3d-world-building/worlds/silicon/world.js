// The world of this example: a circuit board at a hundred times life, so a millimetre is a tenth
// of a metre and the camera flies a few centimetres over it. The processor stands at the origin, the
// board's top is y 0, and the gold fingers it plugs in by are at its front edge (+z).
//
// The board is laid out here as one is in earnest: the long bundles of traces by hand (BUSES), the
// parts round them, rows of small parts wherever there is room, and then every free pin finds its
// own way out. circuit.js knows how a trace runs, parts.js how each part is made, and Board.js
// draws the mask, the copper, the light on it and the die.
import { createBuilder, seeded } from "./build.js"
import { bundle, createRoom, stray } from "./circuit.js"
import { EPOXY, GOLD, PRINT, ball, can, capacitor, chip, choke, crystal, dot, flatChip, header, heatSink, lamp, lines, mark, memory, outline, port, resistor, rounded, screw, socket, tantalum, transistor, via } from "./parts.js"

export const BOARD = { w: 28, d: 20, thick: 0.16, tab: [-5.6, 5.4, 0.5] }
export const PROCESSOR = 5
export const DIE = { at: [0, 0.17, 0], w: 2.5, d: 2.1, high: 0.075 }
const MEMORY = { x: -7.75, w: 1.5, d: 2.1, rows: [-4.5, -1.5, 1.5, 4.5] }
const AMBER = 0
const ICE = 1

const room = createRoom()
const random = seeded(11)
const between = (low, high) => low + (high - low) * random()

// ---------------------------------------------------------------- the long traces
export const ROUTES = []
let bundles = 0
// A bundle's light runs together, no two of its lanes quite in step: `group` is the number of the
// bundle and how far out of step the lane is. The shader makes a whole number of it 977 times over, so
// it stands half way between two of those, or rounding would set the light on the lane flickering.
const lay = (list) => {
  bundles += 1
  for (const route of list) {
    ROUTES.push({ ...route, group: bundles + (Math.floor(20 + 137 * random()) + 0.5) / 977 })
    room.takeLine(route.line, route.wide / 2)
    // Where a bundle goes down to another layer, each lane has a via, and they stand in a slant.
    if (route.sinks) sink(route.line.at(-1))
  }
}
const holes = []
const sink = ([x, z], tint = "#ffffff") => {
  holes.push({ at: [x, 0, z], tint })
  room.take(x, z, 0.055)
  PADS.push([x, z, 0, 0, 0.055])
}
// What stands here keeps the traces off, and the copper of the ground: [x, z, w, d, rounding].
export const PADS = []
for (const [x, z, w, d] of [[0, -10, 28, 0.3], [0, 10, 28, 0.3], [-14, 0, 0.3, 20], [14, 0, 0.3, 20]]) room.takeBox(x, z, w, d)

// Up from the gold fingers to the processor: the way the page comes in. The light runs home.
lay(bundle({ spine: [[-0.6, 9.86], [-0.6, 7.4], [-1.32, 6.68], [-1.32, 2.2]], count: 14, pitch: 0.095, tone: AMBER, home: true }))
lay(bundle({ spine: [[1.5, 9.86], [1.5, 7.0], [0.82, 6.32], [0.82, 4.6], [1.3, 4.12], [1.3, 2.2]], count: 12, pitch: 0.095, tone: ICE, home: true }))
// From each memory to the processor, waved so that all are as long.
MEMORY.rows.forEach((z, row) => {
  const into = [-1.65, -0.58, 0.5, 1.56][row]
  const slope = Math.abs(z - into)
  const start = MEMORY.x + MEMORY.w / 2 - 0.1
  // The two in the middle turn first, out of the way of the two that come in outside them.
  const middle = row === 1 || row === 2
  const turn = -2.78 - slope - (middle ? 0.8 : 0)
  lay(bundle({
    spine: [[start, z], [turn, z], [turn + slope, into], [-2.2, into]],
    count: 8, pitch: 0.115, from: { wide: 0.16, run: middle ? 2.1 : 1 }, tone: row % 2 ? ICE : AMBER, home: true,
    tune: (lane) => ({ start: 0.3, waves: Math.round([5, 7, 4, 6, 7, 5, 6, 4][lane] * (middle ? 2 : 0.72)), tall: 0.095 }),
  }))
})
// North, to the switch under the pins and to the long connector on the far edge.
lay(bundle({ spine: [[1.3, -2.2], [1.3, -4.1], [2.7, -5.5], [2.7, -6.4]], count: 12, pitch: 0.09, tone: ICE }))
lay(bundle({ spine: [[-0.9, -2.2], [-0.9, -4.6], [-2.5, -6.2], [-2.5, -8.3]], count: 16, pitch: 0.085, to: { wide: 0.19, run: 0.1 }, tone: AMBER }))
// West round the memory, to the controller; and down the whole of the left edge.
lay(bundle({ spine: [[-2.24, 2.2], [-2.24, 5.7], [-3.79, 7.25], [-8.75, 7.25]], count: 8, pitch: 0.062, to: { wide: 0.08, run: 0.16 }, tone: AMBER }))
lay(bundle({ spine: [[-4.15, 9.86], [-4.15, 9.2], [-4.6, 8.75], [-11.2, 8.75], [-12, 7.95], [-12, 3.2]], count: 10, pitch: 0.1, slant: 0.13, sinks: true, tone: ICE }))
// East behind the coils, from the switch to the ports.
lay(bundle({ spine: [[4.9, -7.35], [10.1, -7.35], [11.2, -6.25], [11.2, 0.9], [12, 1.7], [12, 5.4]], count: 8, pitch: 0.1, slant: 0.13, sinks: true, tone: AMBER }))
// Out of the front connector, up to its driver.
lay(bundle({ spine: [[9.6, 6.75], [9.6, 5.75], [9.9, 5.45], [9.9, 4.4]], count: 14, pitch: 0.075, from: { wide: 0.17, run: 0.12 }, tone: ICE }))
lay(bundle({ spine: [[3.9, 9.86], [3.9, 9.3], [4.35, 8.85], [8.4, 8.85]], count: 9, pitch: 0.1, slant: 0.13, sinks: true, tone: AMBER }))

// ---------------------------------------------------------------- the parts there is one of
const b = createBuilder()
const claim = (x, z, w, d, owner) => {
  room.takeBox(x, z, w, d, owner)
  PADS.push([x, z, w, d, 0])
}
// Ink lies over the mask, and so over the traces.
const INK = 0.0078
const print = (list) => lines(b, list, { at: [0, INK, 0] })
// What is written on the board, and beside what: [words, x, z, w, d]. It is printed once all the parts are down.
const NAMES = []
const frame = (x, z, w, d) => outline(w, d).map(([ox, oz]) => [x + ox, z + oz])

const { w: W, d: D, tab: [TAB0, TAB1, TAB] } = BOARD
// The edge of the board, with the tongue it plugs in by and the notch that keys it.
// (`rounded` starts at the right and goes round by the front.)
const corners = rounded(W, D, 0.35)
export const EDGE = [
  ...corners.slice(5), ...corners.slice(0, 5),
  [TAB1, D / 2], [TAB1 - 0.1, D / 2 + TAB], [-2.52, D / 2 + TAB], [-2.52, D / 2 - 0.35], [-2.72, D / 2 - 0.35], [-2.72, D / 2 + TAB], [TAB0 + 0.1, D / 2 + TAB], [TAB0, D / 2],
]
b.extrude(EDGE, BOARD.thick - 0.004, { at: [0, -BOARD.thick, 0], edge: 0.01, color: "#2b3320", is: "plaster", size: 0.2, rough: 0.7 })
for (let x = TAB0 + 0.25; x < TAB1 - 0.2; x += 0.1) if (Math.abs(x + 2.62) > 0.2) b.box(0.072, 0.007, 0.46, { at: [x, 0, 10.1], edge: 0.003, ...GOLD, rough: 0.2 })

// The processor: a small board of its own on balls, and round the die what feeds it. (The die is
// drawn by Board.js, and the lid moves: MOVING.)
b.extrude(rounded(PROCESSOR, PROCESSOR, 0.06), 0.12, { at: [0, 0.05, 0], edge: 0.01, color: "#0f2a20", rough: 0.42 })
claim(0, 0, PROCESSOR + 0.1, PROCESSOR + 0.1, "U1")
b.extrude(rounded(DIE.w + 0.16, DIE.d + 0.16, 0.05), 0.02, { at: [0, 0.17, 0], edge: 0.009, color: "#0b0d0e", rough: 0.3 })
b.lathe([[0.11, 0.17], [0.09, 0.176], [0.0001, 0.176]], { sides: 3, at: [-2.28, 0, 2.28], turn: 0.26, ...GOLD })
// What the lid was glued down with, and what is found on the ground inside it: gold lands in rows,
// round marks to line up by, and a code.
b.extrude(rounded(4, 4, 0.2), 0.014, { at: [0, 0.17, 0], holes: [rounded(3.3, 3.3, 0.14)], edge: 0.006, color: "#1b2224", is: "rubber", size: 0.3, rough: 0.7 })
for (const side of [-1, 1]) {
  for (let step = -11; step <= 11; step++) for (const out of [1.42, 1.5]) b.round(0.018, 0.004, { at: [side * out, 0.17, step * 0.09 + (out - 1.42) * 0.56], edge: 0.001, sides: 8, ...GOLD })
  b.round(0.045, 0.004, { at: [side * 1.5, 0.17, side * -1.5], edge: 0.001, sides: 20, ...GOLD })
}
const code = []
for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) if (!x || z === 10 || random() < 0.46) code.push([[x * 0.02, z * 0.02], [x * 0.02 + 0.02, z * 0.02]])
lines(b, code, { weight: 0.02, at: [-1.56, 0.1712, 1.28], color: "#7f9088" })
print([frame(0, 0, PROCESSOR + 0.24, PROCESSOR + 0.24)])
NAMES.push(["U1", 0, 0, PROCESSOR + 0.24, PROCESSOR + 0.24])

for (const z of MEMORY.rows) {
  b.group({ at: [MEMORY.x, 0, z] }, () => memory(b, { w: MEMORY.w, d: MEMORY.d, words: ["S8", "EXAMPLE", "64M"] }))
  claim(MEMORY.x, z, MEMORY.w, MEMORY.d, "memory")
  print([frame(MEMORY.x, z, MEMORY.w + 0.14, MEMORY.d + 0.14)])
  NAMES.push([`U${MEMORY.rows.indexOf(z) + 2}`, MEMORY.x, z, MEMORY.w + 0.14, MEMORY.d + 0.14])
}

// The switch, under a field of pins; the power stages, under fins.
const PINS = { at: [3.5, -7.3], size: 2.9 }
b.box(2.5, 0.1, 2.5, { at: [PINS.at[0], 0.02, PINS.at[1]], edge: 0.01, ...EPOXY })
b.group({ at: [PINS.at[0], 0, PINS.at[1]] }, () => heatSink(b, { w: PINS.size, d: PINS.size, fins: 9, blocks: 9, high: 1.75, thick: 0.15, long: 0.15, color: "#8f9a9f", rough: 0.32 }))
claim(...PINS.at, 3, 3, "U6")
print([frame(...PINS.at, 3.1, 3.1)])
const FINS = { at: [6.15, -1.35], w: 1.35, d: 6.5 }
b.group({ at: [FINS.at[0], 0, FINS.at[1]] }, () => heatSink(b, { w: FINS.w, d: FINS.d, fins: 8, blocks: 7, high: 1.5, thick: 0.055, long: 0.78, color: "#26323a", rough: 0.34 }))
claim(...FINS.at, FINS.w, FINS.d, "sink")
for (const z of [2.65, 3.85]) {
  b.group({ at: [6.15, 0, z] }, () => flatChip(b, { w: 0.62, d: 0.52, pins: 5, pitch: 0.09, words: ["P60"], size: 0.12 }))
  claim(6.15, z, 0.8, 0.7, "stage")
}

// Every chip with legs or lands, and which way its free pins look for room.
const CHIPS = [
  { name: "U7", at: [-9.55, 7.25], w: 1.4, d: 1.4, pins: 14, pitch: 0.08, both: true, words: ["EX32", "CONTROL"], size: 0.17, taken: [0] },
  { name: "U8", at: [10.0, 3.75], w: 1.3, d: 1.3, pins: 13, pitch: 0.082, flat: true, words: ["LINK", "4X"], size: 0.18, taken: [3] },
  { name: "U9", at: [-9.7, -6.9], w: 1.7, d: 1.7, pins: 18, pitch: 0.08, both: true, words: ["NET", "EX10"], size: 0.22 },
  { name: "U10", at: [-6.1, -7.9], w: 0.78, d: 1.0, pins: 8, pitch: 0.1, words: ["FLASH"], size: 0.1 },
  { name: "U11", at: [3.55, 6.45], w: 0.62, d: 0.96, pins: 7, pitch: 0.127, words: ["DRV"], size: 0.12, turn: Math.PI / 2 },
  { name: "U12", at: [-4.6, 5.6], w: 0.44, d: 0.5, pins: 4, pitch: 0.127, words: ["T1"], size: 0.12, turn: Math.PI / 2 },
  { name: "U13", at: [8.3, -8.7], w: 0.62, d: 1.2, pins: 9, pitch: 0.127, words: ["SW"], size: 0.14, turn: Math.PI / 2 },
  { name: "U14", at: [-11.8, 1.1], w: 0.95, d: 0.95, pins: 9, pitch: 0.085, flat: true, words: ["PHY"], size: 0.16 },
  { name: "U15", at: [2.4, 8.3], w: 0.44, d: 0.5, pins: 4, pitch: 0.127, words: ["REG"], size: 0.1 },
]
for (const { name, at: [x, z], turn = 0, flat, w, d, ...rest } of CHIPS) {
  b.group({ at: [x, 0, z], turn }, () => (flat ? flatChip : chip)(b, { w, d, ...rest }))
  const [across, down] = turn ? [d, w] : [w, d]
  const reach = flat ? 0.12 : 0.36
  claim(x, z, across + (rest.both || flat || !turn ? reach : 0), down + (rest.both || flat || turn ? reach : 0), name)
  print([frame(x, z, across + reach + 0.12, down + reach + 0.12)])
  NAMES.push([name, x, z, across + reach + 0.12, down + reach + 0.12])
}

// Connectors: one long as the back edge, one a stadium by the front, ports on the right.
b.group({ at: [-2.5, 0, -8.95] }, () => socket(b, { w: 7.4, d: 0.95, high: 0.8, contacts: 38 }))
claim(-2.5, -8.95, 7.5, 1.15, "J2")
b.group({ at: [9.4, 0, 7.5] }, () => socket(b, { w: 6.2, contacts: 34 }))
claim(9.4, 7.5, 6.3, 1.15, "J1")
NAMES.push(["J1", 9.4, 7.5, 6.3, 1.15])
for (const z of [-2.6, -0.9]) {
  b.group({ at: [13.62, 0, z] }, () => port(b))
  claim(13.5, z, 1.2, 1.2, "port")
}
b.group({ at: [4.5, 0, 7.55] }, () => header(b, { count: 9 }))
claim(4.5, 7.55, 2.4, 0.6, "J3")
b.group({ at: [-7.55, 0, 6.35], turn: 0 }, () => crystal(b, "24.000"))
claim(-7.55, 6.35, 1.75, 0.6, "Y1")
b.group({ at: [-11.95, 0, -8.0], turn: Math.PI / 2 }, () => crystal(b, "25.000"))
claim(-11.95, -8.0, 0.6, 1.75, "Y2")

for (const [x, z] of [[-13.1, 9.1], [13.1, 9.1], [-13.1, -9.1], [13.1, -9.1], [7.6, 5.55 - 0.6]]) {
  b.group({ at: [x, 0, z] }, () => screw(b))
  claim(x, z, 1.0, 1.0, "screw")
}
export const LIGHTS = [[2.55, 5.35, ICE], [-3.35, 8.1, AMBER], [8.2, 2.3, AMBER], [-10.9, 5.1, ICE], [12.4, 6.1, AMBER], [-3.9, -5.5, ICE], [6.7, -5.4, AMBER], [-12.9, -4.2, AMBER]]
for (const [x, z, tone] of LIGHTS) {
  b.group({ at: [x, 0, z] }, () => lamp(b, tone ? "#8fd4ff" : "#ffb03a"))
  claim(x, z, 0.36, 0.18, "lamp")
}

// ---------------------------------------------------------------- the parts there are many of
const KINDS = {
  capacitor: { make: () => capacitor(), foot: [0.42, 0.19] },
  small: { make: () => capacitor({ long: 0.11, wide: 0.062, high: 0.058, color: "#8d8069" }), foot: [0.24, 0.1] },
  resistor: { make: () => resistor("472"), foot: [0.38, 0.19] },
  tantalum: { make: () => tantalum(), foot: [1.0, 0.48] },
  transistor: { make: () => transistor("K2"), foot: [0.4, 0.46] },
  can: { make: () => can(), foot: [1.12, 0.95] },
  low: { make: () => can({ radius: 0.3, high: 0.62, words: ["47", "16V"], ink: "#1c5f7d" }), foot: [0.86, 0.68] },
  choke: { make: () => choke("R22"), foot: [1.4, 1.12] },
}
const spots = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, []]))
const TINTS = ["#ffffff", "#f1ece2", "#dfe2e2", "#fff6e6"]
// Sets one down if there is room for its pads. `turn` counts quarter turns.
function set(kind, x, z, turn = 0) {
  const [long, wide] = KINDS[kind].foot
  const [w, d] = turn % 2 ? [wide, long] : [long, wide]
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) if (room.round(x + ((i / 4) * 2 - 1) * (w / 2 - 0.02), z + (j - 1) * (d / 2 - 0.02), 0.1) < 0.045) return false
  const owner = `part ${PADS.length}`
  claim(x, z, w, d, owner)
  spots[kind].push({ at: [x, 0, z], turn: (turn * Math.PI) / 2, tint: TINTS[Math.floor(random() * TINTS.length)], owner })
  return true
}
const row = (kind, [x, z], [dx, dz], count, turn) => {
  for (let index = 0; index < count; index++) set(kind, x + dx * index, z + dz * index, turn)
}
// The power that feeds the processor: a row of coils, and cans in front of them and behind.
row("choke", [4.62, -4.25], [0, 1.36], 7, 0)
row("can", [7.75, -4.6], [0, 1.16], 8, 0)
row("can", [8.95, -4.02], [0, 1.16], 4, 0)
row("low", [3.5, -4.5], [0, 0.86], 2, 1)
row("capacitor", [3.12, -2.4], [0, 0.25], 20, 0)
row("capacitor", [3.62, -2.4], [0, 0.25], 20, 0)
// Round the processor, wherever its traces leave room.
for (const z of [2.86, 3.14]) row("small", [-2.45, z], [0.16, 0], 32, 1)
for (const z of [-2.86, -3.14]) row("small", [-2.45, z], [0.16, 0], 32, 1)
row("capacitor", [-0.24, 3.75], [0, 0.24], 9, 0)
row("capacitor", [0.0, -3.7], [0.24, 0], 4, 1)
row("small", [-2.92, -2.3], [0, 0.16], 30, 0)
// Two car parks before the processor, the way the page comes in.
for (let line = 0; line < 4; line++) row(line === 2 ? "resistor" : "capacitor", [2.2, 3.35 + line * 0.5], [0.25, 0], 13, 1)
for (let line = 0; line < 3; line++) row(line === 1 ? "resistor" : "capacitor", [-4.9, 7.72 + line * 0.44], [0.25, 0], 9, 1)
row("small", [-1.8, 7.75], [0.1, 0], 14, 1)
row("small", [0.8, 7.35], [0.1, 0], 12, 1)
// Between the memories, and behind them.
for (const z of [-3, 0, 3]) {
  row("capacitor", [MEMORY.x - 0.65, z - 0.14], [0.26, 0], 6, 1)
  row("small", [MEMORY.x - 0.7, z + 0.2], [0.17, 0], 9, 1)
}
row("resistor", [-9.05, -5.3], [0, 0.26], 40, 0)
row("tantalum", [-10.2, -4.4], [0, 0.72], 4, 0)
row("tantalum", [9.2, 1.2], [1.25, 0], 2, 0)
row("transistor", [-10.1, 0.0], [0, 0.62], 6, 0)
row("transistor", [7.9, 6.0], [0, -0.6], 1, 0)
row("low", [-11.75, -4.6], [0, 0.95], 4, 0)
row("low", [0.6, -7.1], [0.86, 0], 1, 0)
row("choke", [-12.4, -5.6], [0, 1.4], 1, 0)
row("capacitor", [-10.6, 4.2], [0.26, 0], 8, 1)
row("resistor", [-10.6, 4.75], [0.26, 0], 8, 1)
row("capacitor", [-8.6, -8.2], [0.26, 0], 6, 1)
row("resistor", [-8.6, -5.75], [0.26, 0], 6, 1)
row("resistor", [7.3, 3.4], [0, 0.26], 5, 0)
row("capacitor", [8.5, 5.2], [0.26, 0], 14, 1)
row("resistor", [10.9, 5.0], [0.26, 0], 7, 1)
row("capacitor", [5.6, -8.5], [0.26, 0], 7, 1)
row("resistor", [5.7, -9.2], [0.26, 0], 7, 1)
row("capacitor", [9.8, -8.4], [0.26, 0], 8, 1)
row("resistor", [9.8, -9.1], [0.26, 0], 8, 1)
row("capacitor", [12.8, 1.3], [0, 0.26], 12, 0)
row("resistor", [-13.2, -2], [0, 0.26], 30, 0)
row("can", [12.9, -5.3], [0, 1.1], 2, 0)
row("transistor", [12.6, 7.9 - 1.6], [0, 0.6], 1, 1)
row("capacitor", [5.7, 9.45], [0.26, 0], 20, 1)
row("resistor", [-12.2, 9.5], [0.26, 0], 24, 1)

// Each name stands at a corner of its part, where no part and no hole is.
for (const [words, x, z, w, d] of NAMES) {
  const long = words.length * 0.142
  const corners = [-1, 1].flatMap((down) => [-1, 1].flatMap((across) => [
    [x + (across * (w - long)) / 2, z + down * (d / 2 + 0.14)],
    [x + across * ((w + long) / 2 + 0.07), z + down * (d / 2 - 0.09)],
  ]))
  const [at] = corners.map(([px, pz]) => ({ px, pz, free: Math.min(...[-1, -0.5, 0, 0.5, 1].map((u) => room.round(px + (u * long) / 2, pz, 0.12))) })).sort((one, two) => two.free - one.free)
  mark(b, words, { size: 0.15, weight: 0.15, at: [at.px, INK, at.pz], ...PRINT })
  room.takeBox(at.px, at.pz, long, 0.17)
}
mark(b, "SILICON", { size: 0.28, weight: 0.15, at: [-3.12, INK, -3.98], ...PRINT })
room.takeBox(-3.12, -3.98, 1.9, 0.3)

// ---------------------------------------------------------------- every free pin finds its way
function out(at, way, options, tone) {
  const made = stray(room, at, way, options)
  if (!made) return
  ROUTES.push({ ...made, tone, flow: random() < 0.5 ? 1 : -1, group: 100.5 + ROUTES.length })
  sink(made.via, random() < 0.55 ? "#ffffff" : "#3c4a38")
}
for (const { name, at: [x, z], turn = 0, flat, both, w, d, pins, pitch, taken = [] } of CHIPS) {
  for (const quarter of both || flat ? [0, 1, 2, 3] : [1, 3]) {
    if (taken.includes(quarter)) continue
    const a = (quarter * Math.PI) / 2 + turn
    const way = [Math.cos(a), -Math.sin(a)]
    const from = (quarter % 2 ? d : w) / 2 + (flat ? 0.05 : 0.17)
    let shared = null
    for (let pin = 0; pin < pins; pin++) {
      // Seven or so together go the same way.
      if (pin % 7 === 0) shared = { bend: random() < 0.5 ? 1 : -1, runs: [between(0.12, 0.4), between(0.25, 1.1), between(0.4, 1.8)], tone: random() < 0.5 ? AMBER : ICE }
      const off = (pin - (pins - 1) / 2) * pitch
      const start = [x + way[0] * from - way[1] * off, z + way[1] * from + way[0] * off]
      out(start, way, { ...shared, runs: shared.runs.map((run, leg) => run + (leg === 2 ? (pin % 3) * 0.16 : 0)), owner: name }, shared.tone)
    }
  }
}
for (const [kind, list] of Object.entries(spots)) {
  if (kind === "choke" || kind === "can" || kind === "small") continue
  for (const { at: [x, , z], turn, owner } of list) {
    for (const end of [1, -1]) {
      const way = [Math.cos(turn) * end, -Math.sin(turn) * end]
      const reach = KINDS[kind].foot[0] / 2
      if (random() < 0.62) out([x + way[0] * reach, z + way[1] * reach], way, { bend: random() < 0.5 ? 1 : -1, runs: [between(0.05, 0.3), between(0.1, 0.8), between(0, 0.9)], owner }, random() < 0.5 ? AMBER : ICE)
    }
  }
}
// The ground is stitched through to the layers under it, wherever nothing else is.
for (let x = -13.6; x < 13.7; x += 0.42) for (let z = -9.6; z < 9.7; z += 0.42) if (room.round(x, z, 0.24) > 0.17) holes.push({ at: [x, 0, z], tint: "#76815c" })
const tests = []
for (let index = 0; index < 900 && tests.length < 70; index++) {
  const [x, z] = [between(-13.4, 13.4), between(-9.4, 9.4)]
  // (And none under the words of the second page.)
  if (room.round(x, z, 0.3) < 0.14 || (Math.abs(x + 4.3) < 1.3 && Math.abs(z + 1) < 1.1)) continue
  room.take(x, z, 0.09)
  tests.push({ at: [x, 0, z] })
}

// Balls under the edges of what stands on balls.
const balls = []
const skirt = (x, z, w, d, pitch) => {
  for (let across = -w / 2 + 0.07; across < w / 2; across += pitch) for (const down of [-d / 2 + 0.05, d / 2 - 0.05]) balls.push({ at: [x + across, 0, z + down] })
  for (let down = -d / 2 + 0.07 + pitch; down < d / 2 - pitch; down += pitch) for (const across of [-w / 2 + 0.05, w / 2 - 0.05]) balls.push({ at: [x + across, 0, z + down] })
}
skirt(0, 0, PROCESSOR, PROCESSOR, 0.13)
for (const z of MEMORY.rows) skirt(MEMORY.x, z, MEMORY.w, MEMORY.d, 0.11)

// What sits on the processor's own board, outside the lid and under it.
const feeders = []
for (let across = -2.05; across < 2.1; across += 0.16) for (const side of [-1, 1]) feeders.push({ at: [across, 0.17, side * 2.27], turn: Math.PI / 2 })
for (let down = -1.95; down < 2; down += 0.16) for (const side of [-1, 1]) if (side > 0 || down < 1.9) feeders.push({ at: [side * 2.27, 0.17, down], turn: 0 })
for (let across = -1.2; across < 1.25; across += 0.2) for (const side of [-1, 1]) feeders.push({ at: [across, 0.17, side * 1.3], turn: 0 })

export const BUILT = b.geometry()
export const SCATTER = [
  ...Object.entries(KINDS).map(([kind, { make }]) => ({ geometry: make(), spots: spots[kind] })),
  { geometry: KINDS.small.make(), spots: feeders },
  { geometry: via(), spots: holes, shadow: false, afloat: true },
  { geometry: dot(), spots: tests, shadow: false, afloat: true },
  { geometry: ball(), spots: balls, shadow: false, afloat: true },
]

// ---------------------------------------------------------------- the lid
export const LID = { w: 4.1, back: [0, 0.17, -2.05], top: 0.275 }
const lid = createBuilder()
const PLATE = { color: "#aeb5b7", is: "polished", size: 2, bump: 0.3, vary: 0.04, metal: 1, rough: 0.33 }
lid.extrude(rounded(LID.w, LID.w, 0.2, 14), 0.11, { holes: [rounded(3.2, 3.2, 0.14, 8)], edge: 0.02, ...PLATE })
lid.extrude(rounded(3.72, 3.72, 0.2, 14), 0.17, { at: [0, 0.105, 0], edge: 0.036, ...PLATE })
// (Where it lies on the die: a sheet with no side to it, which would be a hair that breaks up as the lid moves.)
lid.slab(DIE.w - 0.1, DIE.d - 0.1, { at: [0, 0.1035, 0], turn: [Math.PI, 0, 0], color: "#868f92", is: "hammered", size: 0.6, bump: 0.4, metal: 1, rough: 0.52 })
mark(lid, "SILICON", { size: 0.34, weight: 0.13, at: [0, LID.top + 0.0008, -0.14], color: "#15191b" })
mark(lid, "EXAMPLE PART", { size: 0.13, at: [0, LID.top + 0.0008, 0.36], color: "#15191b" })
mark(lid, "EX 1", { size: 0.13, at: [0, LID.top + 0.0008, 0.62], color: "#15191b" })
lid.round(0.07, 0.003, { at: [-1.6, LID.top - 0.001, 1.6], edge: 0.001, sides: 20, color: "#22282a", rough: 0.6 })
// It turns about its far edge.
export const MOVING = [{ id: "lid", geometry: lid.geometry(), at: [0, 0.17, 0], pivot: [0, 0, -LID.w / 2] }]

export const TERRAIN = null
export const WATER = []
export const AIR = []
export const LAMPS = []
export const EVERYTHING = 4

// One low light from the right, behind; soft boxes for what is polished; the rest is the board's own.
export const PANELS = [
  { at: [5, 5.2, -22], to: [0, 0, 0], size: [30, 6], color: "#cfe6f2", power: 1.5 },
  { at: [-18, 7, 4], to: [0, 0, 0], size: [10, 6], color: "#7fb4c4", power: 0.5 },
  { at: [0, 16, 0], to: [0, 0, 0], size: [14, 5], color: "#dfeef2", power: 0.7 },
  { at: [-9, 2.4, 20], to: [0, 0.5, 0], size: [16, 3.4], color: "#5c93a3", power: 0.42 },
]
export const MIRROR = { y: 0, strength: 0.85, scale: 0.5, reach: 0.012 }
export const SETTING = {
  sun: 1.25, ambient: 0.4, fog: 3, evenFog: true, sunHaze: 0,
  shadow: [7, 15], sunAt: 18, bias: [-0.0005, 0.012], near: 0.05,
  shade: 1.1, shadeBox: [-14, -0.16, -10.4, 14, 2.3, 10.4], rim: 0, bounce: 1, soft: 1.6,
  picture: { exposure: 1.15, contrast: 1.08, colour: 1.05, bloom: 0.55, corners: 0.7, reach: 0.12, vignette: 0.24 },
}
