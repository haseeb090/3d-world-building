// The door, part by part, as geometry: a round plug of stepped steel three metres across, with
// twenty-four bolts laid out on its face. Vault.js draws the parts and moves them; world.js builds
// the room round them. Plain data, so the tests can load it in Node.
//
// Everything is made in the door's own measure: its middle at the origin, its face at z = 0 looking
// toward the visitor (+z), its plug going back into the wall to z = -DEEP. A part that runs out
// from the middle is made along +x and then turned to its place (`round24`).
import { createBuilder } from "./build.js"

export const TAU = Math.PI * 2
export const CENTRE = [0, 1.97, 0] // where its middle hangs in the room
export const HINGE = [2.07, 0.27] // the pin it swings on: x and z from its middle
export const DEEP = 0.64 // from its face to its back
export const BOLTS = 24
export const TRAVEL = 0.16 // how far a bolt draws back
export const CRANK = 0.97 // how far out the little cranks stand that draw them
export const LINE = 0.07 // how far off the face a bolt's middle line runs
export const WHEEL = 0.5 // and the wheel's plane

const UP = [Math.PI / 2, 0, 0] // stood up (a lathe's height) to facing the visitor
const ALONG = [0, 0, -Math.PI / 2] // stood up to running outward
const ACROSS = [0, Math.PI, Math.PI / 2] // an outline [side, -off the face] run outward

const STEEL = { color: "#a6aeb6", is: "brushed", size: 2.2, rough: 0.27, bump: 0 }
const PALE = { color: "#cdd1d4", is: "brushed", size: 1.6, rough: 0.2 }
const BLUED = { color: "#4a6079", is: "brushed", size: 2, rough: 0.3 }
const GUN = { color: "#46525e", metal: 1, rough: 0.33 }
const BRASS = { color: "#d3af6c", is: "brushed", size: 1.8, rough: 0.24, bump: 0 }
const GOLD = { color: "#dfbf80", metal: 1, rough: 0.16 }
const BRIGHT = { color: "#dadee1", metal: 1, rough: 0.12 }
const CUT = { color: "#14110c", rough: 0.6 } // the ink in an engraved line

const circle = (radius, sides = 28, x = 0, z = 0) => Array.from({ length: sides }, (_, i) => [x + Math.cos((i / sides) * TAU) * radius, z + Math.sin((i / sides) * TAU) * radius])
const arc = (x, z, radius, from, to, steps = 10) => Array.from({ length: steps + 1 }, (_, i) => [x + Math.cos(from + ((to - from) * i) / steps) * radius, z + Math.sin(from + ((to - from) * i) / steps) * radius])
// `make(index)` for each of `count` places round the middle, made along +x.
const round = (b, count, make, first = 0) => {
  for (let index = 0; index < count; index++) b.group({ turn: [0, 0, first + (index / count) * TAU] }, () => make(index))
}
// A screw with a slot, a bolt with six sides: small things that say how a part is held on.
const screw = (b, at, radius, given = BRIGHT) => b.group({ at, turn: [0, 0, (at[0] * 7 + at[1] * 11) % 3] }, () => {
  b.lathe([[radius, 0], [radius, radius * 0.36], [radius * 0.82, radius * 0.5], [0.0001, radius * 0.5]], { turn: UP, sides: 14, ...given })
  b.box(radius * 1.5, radius * 0.2, radius * 0.1, { at: [0, -radius * 0.1, radius * 0.48], edge: 0, ...CUT })
})
const hex = (b, at, radius, given = STEEL) => b.group({ at, turn: UP }, () => {
  b.lathe([[radius * 1.34, 0], [radius * 1.34, radius * 0.14], [radius * 1.24, radius * 0.2], [radius * 0.8, radius * 0.2]], { sides: 24, ...PALE })
  b.lathe([[radius, radius * 0.2], [radius, radius * 0.86], [radius * 0.86, radius], [0.0001, radius]], { turn: (at[0] * 5 + at[1] * 3) % 1, sides: 6, flat: true, ...given })
})
// Teeth run round a wheel (`inside`: round the hole of a ring).
export const teeth = (count, radius, deep, inside = false) => Array.from({ length: count * 4 }, (_, i) => {
  const [tooth, part] = [Math.floor(i / 4), i % 4]
  const a = ((tooth + [0.06, 0.3, 0.7, 0.94][part]) / count) * TAU
  const r = radius + (part === 1 || part === 2 ? deep : 0) * (inside ? -1 : 1)
  return [Math.cos(a) * r, Math.sin(a) * r]
})
const RINGS = { sides: 128, edge: 0.006 }

// What was turned on a lathe: the plug with its steps, the face, ring upon ring. The light runs
// round these (Vault.js `turned`).
export function plug() {
  const b = createBuilder()
  b.group({ turn: UP }, () => {
    const steps = [[1.2, -DEEP], [1.2, -0.5], [1.275, -0.5], [1.275, -0.36], [1.35, -0.36], [1.35, -0.22], [1.425, -0.22], [1.425, -0.08], [1.5, -0.08], [1.5, 0]]
    b.lathe([[1.06, -DEEP + 0.2], [1.06, -DEEP], ...steps, [1.15, 0], [1.14, -0.05], [1.12, -0.05]], { ...RINGS, ...STEEL })
    // A brass band let into each step, where the door seats.
    for (const [r, y] of [[1.2, -0.57], [1.275, -0.43], [1.35, -0.29], [1.425, -0.15]]) b.lathe([[r + 0.0008, y - 0.024], [r + 0.0008, y + 0.024]], { ...RINGS, edge: 0, ...BRASS })
    b.lathe([[1.13, -0.05], [0.82, -0.05]], { ...RINGS, edge: 0, ...BLUED })
    b.lathe([[1.142, -0.052], [1.142, 0.012], [1.125, 0.012], [1.125, -0.052]], { ...RINGS, edge: 0.004, ...BRASS })
    // The index ring, raised off the face.
    b.lathe([[0.83, -0.05], [0.83, 0.05], [0.81, 0.068], [0.69, 0.068], [0.67, 0.05], [0.67, 0]], { ...RINGS, ...BRASS })
    // A shallow dome under the wheel.
    const dome = Array.from({ length: 14 }, (_, i) => { const u = i / 13; return [0.655 - 0.4 * u, 0.012 + 0.105 * Math.sin(u * Math.PI * 0.5)] })
    b.lathe([[0.675, 0.004], [0.662, 0.004], ...dome], { ...RINGS, edge: 0, ...PALE })
    b.lathe([[0.262, 0.1], [0.262, 0.135], [0.235, 0.15], [0.205, 0.15], [0.205, 0.19], [0.185, 0.205], [0.12, 0.205], [0.12, 0.26], [0.105, 0.272], [0.0001, 0.272]], { ...RINGS, sides: 120, ...BRASS })
    b.cylinder(0.068, 0.068, WHEEL - 0.2, { at: [0, 0.2, 0], sides: 48, ...BRIGHT })
  })
  return b.geometry()
}

// What was cut, drilled and bolted on: guide blocks for the bolts, screws, engraved marks, the
// two arms of the hinge.
export function face() {
  const b = createBuilder({ edge: 0.004 })
  const saddle = [[-0.112, 0], [-0.112, -0.022], [-0.086, -0.022], [-0.086, -LINE], ...arc(0, -LINE, 0.086, -Math.PI, 0, 16).slice(1, -1), [0.086, -LINE], [0.086, -0.022], [0.112, -0.022], [0.112, 0]]
  round(b, BOLTS, (index) => {
    for (const [r, long] of [[1.168, 0.095], [1.362, 0.095]]) {
      // (Not bored through: the bolt always fills the hole.)
      b.extrude(saddle, long, { at: [r, 0, 0], turn: ACROSS, edge: 0.006, ...BLUED })
      b.lathe([[0.0555, 0], [0.068, 0], [0.071, 0.003], [0.071, long + 0.011], [0.068, long + 0.014], [0.0555, long + 0.014]], { at: [r - 0.007, 0, LINE], turn: ALONG, sides: 28, ...GOLD })
      for (const side of [-1, 1]) screw(b, [r + long / 2, side * 0.0995, 0.022], 0.0105)
    }
    // Between two bolts, a screw let in flush.
    b.group({ turn: [0, 0, TAU / BOLTS / 2] }, () => index % 12 !== 1 && index % 12 !== 10 && screw(b, [1.415, 0, 0], 0.02, PALE))
  })
  // Index marks, cut and inked: a fine ring at the rim, and a bolder one on the brass.
  round(b, 240, (index) => b.box(index % 5 ? 0.014 : 0.034, 0.0026, 0.0014, { at: [1.31 - (index % 5 ? 0 : 0.01), 0, 0], edge: 0, ...CUT }))
  round(b, 120, (index) => {
    const long = index % 10 === 0 ? 0.07 : index % 5 === 0 ? 0.05 : 0.03
    b.box(long, index % 10 === 0 ? 0.005 : 0.0028, 0.0016, { at: [0.798 - long / 2, 0, 0.0672], edge: 0, ...CUT })
  })
  round(b, 12, () => screw(b, [0.228, 0, 0.15], 0.011, BRIGHT), TAU / 24)
  // The hinge's arms: cast, as thick as a leg, reaching over the bolts to a foot between them.
  for (const side of [1, -1]) {
    b.group({ scale: [1, side, 1] }, () => {
      const [px, pz] = HINGE
      const arm = (outline, deep, at, edge) => b.extrude(outline.map(([x, y]) => [x, -y - 0.55]), deep, { at: [0, 0, at], turn: UP, edge, ...GUN })
      b.lathe([[0.0001, 0], [0.152, 0], [0.152, 0.25], [0.0001, 0.25]], { at: [px, 0.425, pz], sides: 56, edge: 0.012, ...GUN })
      // Seen from the front: broad at the pin, narrowing toward its foot.
      arm([[px, 0.118], [px - 0.2, 0.112], [1.42, 0.04], [1.16, 0.0], [1.09, -0.035], [1.07, -0.08], [1.09, -0.125], [1.16, -0.145], [1.42, -0.122], [px - 0.2, -0.118], [px, -0.118]], 0.19, 0.172, 0.022)
      arm([[px - 0.12, 0.06], [1.5, 0.004], [1.2, -0.034], [1.2, -0.11], [1.5, -0.086], [px - 0.12, -0.06]], 0.045, 0.35, 0.018)
      for (const [x, y] of [[1.145, -0.075], [1.275, -0.063], [1.4, -0.05]]) hex(b, [x, 0.55 + y, x > 1.2 ? 0.395 : 0.362], 0.03)
      // Its foot, in the clear between two bolts.
      b.group({ turn: [0, 0, (TAU / BOLTS) * 1.5] }, () => b.box(0.32, 0.128, 0.19, { at: [1.31, -0.064, 0.09], edge: 0.012, ...GUN }))
    })
  }
  return b.geometry()
}

// One bolt, thrown, along +x: a slotted yoke at its tail for the crank's pin.
export function bolt() {
  const b = createBuilder()
  const from = CRANK + TRAVEL / 2
  const slot = [...arc(0, 0.084, 0.0165, 0, Math.PI, 8), ...arc(0, -0.084, 0.0165, Math.PI, TAU, 8)]
  b.lathe([[0.0001, 0], [0.055, 0], [0.055, 0.548], [0.043, 0.566], [0.0001, 0.566]], { at: [from + 0.026, 0, LINE], turn: ALONG, sides: 40, edge: 0.004, ...BRIGHT, color: "#c3c8cc", rough: 0.17 })
  b.lathe([[0.056, 0], [0.0585, 0.003], [0.0585, 0.011], [0.056, 0.014]], { at: [from + 0.5, 0, LINE], turn: ALONG, sides: 40, ...GOLD })
  b.extrude([...arc(0, 0.084, 0.028, 0, Math.PI, 10), ...arc(0, -0.084, 0.028, Math.PI, TAU, 10)], 0.05, { at: [from, 0, LINE - 0.028], turn: UP, holes: [slot], edge: 0.004, ...PALE })
  return b.geometry()
}

// The crank that draws it: a brass disc with its pin off the middle.
export function crank() {
  const b = createBuilder()
  b.lathe([[0.107, 0], [0.107, 0.022], [0.1, 0.03], [0.09, 0.03], [0.086, 0.025], [0.04, 0.025], [0.036, 0.04], [0.0001, 0.04]], { at: [0, 0, -0.05], turn: UP, sides: 36, ...GOLD, rough: 0.22 })
  // Lightened by holes, so that its turning is seen.
  round(b, 6, (index) => index && b.lathe([[0.0145, 0], [0.0001, 0]], { at: [0.063, 0, -0.0246], turn: UP, sides: 14, ...CUT }), 0)
  b.lathe([[0.015, 0], [0.015, 0.12]], { at: [TRAVEL / 2, 0, -0.03], turn: UP, sides: 14, ...BRIGHT })
  b.lathe([[0.024, 0], [0.024, 0.009], [0.021, 0.012], [0.0001, 0.012]], { at: [TRAVEL / 2, 0, LINE + 0.022], turn: UP, sides: 20, ...GOLD })
  screw(b, [0, 0, -0.01], 0.018)
  return b.geometry()
}

// The wheel: five spokes through a steel rim, each ending in a grip.
export function wheel() {
  const b = createBuilder()
  const rim = Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * TAU; return [0.64 + Math.cos(a) * 0.043, Math.sin(a) * 0.043] })
  b.lathe(rim, { turn: UP, sides: 128, ...BRIGHT, rough: 0.16 })
  round(b, 5, () => {
    b.lathe([[0.062, 0.1], [0.058, 0.16], [0.042, 0.26], [0.037, 0.4], [0.042, 0.53], [0.054, 0.555], [0.061, 0.57], [0.061, 0.585], [0.054, 0.597], [0.05, 0.64], [0.054, 0.683], [0.061, 0.695], [0.061, 0.71], [0.048, 0.724]], { turn: ALONG, sides: 28, ...BRIGHT, rough: 0.16 })
    b.lathe([[0.036, 0.722], [0.049, 0.73], [0.049, 0.744], [0.038, 0.754], [0.036, 0.768], [0.046, 0.83], [0.049, 0.872], [0.044, 0.914], [0.034, 0.936], [0.0001, 0.945]], { turn: ALONG, sides: 28, ...GOLD })
  }, TAU / 4)
  b.group({ at: [0, 0, -0.055], turn: UP }, () => {
    b.lathe([[0.0001, 0], [0.15, 0], [0.15, 0.085], [0.135, 0.1], [0.115, 0.1], [0.115, 0.118], [0.0001, 0.118]], { sides: 96, edge: 0.006, ...PALE })
    b.lathe([[0.1, 0.112], [0.1, 0.13], [0.088, 0.142], [0.072, 0.146], ...Array.from({ length: 9 }, (_, i) => [0.066 * Math.cos((i / 8) * Math.PI * 0.5) + 0.0001, 0.146 + 0.036 * Math.sin((i / 8) * Math.PI * 0.5)])], { sides: 72, edge: 0.002, ...GOLD })
  })
  round(b, 5, () => hex(b, [0.126, 0, 0.045], 0.0125, GOLD), TAU / 4 + TAU / 10)
  return b.geometry()
}

// The steel round the opening, stepped to meet the plug, and its raised collar.
export function frame() {
  const b = createBuilder()
  b.group({ turn: UP }, () => {
    const steps = [[1.53, 0], [1.53, -0.095], [1.455, -0.095], [1.455, -0.235], [1.38, -0.235], [1.38, -0.375], [1.305, -0.375], [1.305, -0.515], [1.23, -0.515], [1.23, -DEEP - 0.1]]
    b.lathe([[1.95, -0.2], [1.95, 0.085], [1.935, 0.1], [1.785, 0.1], [1.77, 0.085], [1.77, 0], ...steps, [1.95, -DEEP - 0.1]], { ...RINGS, ...STEEL })
    b.lathe([[1.768, -0.002], [1.768, 0.026], [1.75, 0.026], [1.75, -0.002]], { ...RINGS, edge: 0.004, ...BRASS })
    b.lathe([[1.985, -0.2], [1.985, 0.03], [1.97, 0.042], [1.945, 0.042]], { ...RINGS, ...BLUED })
  })
  return b.geometry()
}
export function keepers() {
  const b = createBuilder({ edge: 0.004 })
  round(b, BOLTS, () => {
    // Open to the front, so that a bolt is seen lying in it, and its bed when the bolt has gone.
    b.extrude([[1.548, -0.1], [1.738, -0.1], [1.738, 0.1], [1.548, 0.1], [1.548, 0.0615], [1.69, 0.0615], [1.69, -0.0615], [1.548, -0.0615]], 0.128, { turn: UP, edge: 0.007, ...BLUED, color: "#475466" }) // less blue: the warm lamp stands near them, and would turn them green
    for (const [x, y] of [[1.58, 0.081], [1.58, -0.081], [1.715, 0.081], [1.715, -0.081]]) screw(b, [x, y, 0.128], 0.0115)
  })
  round(b, 48, () => hex(b, [1.86, 0, 0.1], 0.031), TAU / 96)
  return b.geometry()
}

// ---- Behind: what is seen through the glass in its back. Made facing +z as the rest is, in a
// space of its own (Vault.js turns it round): the back of the door at z = 0, its well 0.2 deep.
export const WELL = 0.2

export function well() {
  const b = createBuilder()
  b.group({ turn: UP }, () => {
    b.lathe([[1.07, -WELL], [0.0001, -WELL]], { sides: 120, edge: 0, color: "#8f979f", metal: 1, rough: 0.3 })
    b.lathe([[1.115, -0.002], [1.115, 0.018], [1.1, 0.03], [1.035, 0.03], [1.02, 0.018], [1.02, -0.03]], { ...RINGS, ...BRASS })
    // The plate the time lock stands on, and the collar round it.
    b.lathe([[0.336, -WELL], [0.336, -0.13], [0.326, -0.12], [0.0001, -0.12]], { sides: 120, edge: 0.004, color: "#a9b0b6", metal: 1, rough: 0.24 })
    b.lathe([[0.348, -0.13], [0.348, -0.09], [0.338, -0.078], [0.324, -0.078], [0.314, -0.09], [0.314, -0.13]], { sides: 120, edge: 0.004, ...BRASS })
  })
  return b.geometry()
}
export function wellMade() {
  const b = createBuilder({ edge: 0.003 })
  round(b, 24, () => screw(b, [1.068, 0, 0.03], 0.013), TAU / 48)
  // A bridge for each rod, on the well's floor.
  round(b, BOLTS, () => {
    b.extrude([[-0.045, 0], [-0.045, -0.055], ...arc(0, -0.07, 0.036, -Math.PI, 0, 10), [0.045, -0.055], [0.045, 0]], 0.036, { at: [0.93, 0, -WELL], turn: ACROSS, holes: [circle(0.0205, 20, 0, -0.07)], edge: 0.003, ...BRASS })
    screw(b, [0.948, 0, -WELL + 0.105], 0.008)
  })
  // Three clocks on the plate, each with its marks, and beside each a cock for its balance.
  const INK = { edge: 0, color: "#1b2733", rough: 0.5 }
  round(b, 3, () => b.group({ at: [CLOCK, 0, 0] }, () => {
    b.lathe([[0.113, -0.12], [0.113, -0.1], [0.106, -0.092], [0.098, -0.092], [0.096, -0.1], [0.0001, -0.1]], { turn: UP, sides: 72, edge: 0.002, ...GOLD })
    b.lathe([[0.0955, 0], [0.0955, 0.003], [0.0001, 0.003]], { at: [0, 0, -0.1], turn: UP, sides: 64, color: "#f1ebdd", rough: 0.3 })
    for (const [r, wide] of [[0.0915, 0.0008], [0.056, 0.0012]]) b.lathe([[r, 0], [r - wide, 0]], { at: [0, 0, -0.0967], turn: UP, sides: 64, ...INK })
    round(b, 60, (mark) => {
      const long = mark % 5 ? 0.0065 : 0.017
      b.box(long, mark % 5 ? 0.0013 : 0.0042, 0.0005, { at: [0.0905 - long / 2, 0, -0.097], ...INK })
    })
  }), TAU / 4)
  round(b, 3, () => b.group({ at: [CLOCK, 0, 0] }, () => {
    b.lathe([[0.058, 0], [0.058, 0.004], [0.055, 0.006], [0.0001, 0.006]], { at: [0, 0, -0.12], turn: UP, sides: 48, ...BLUED })
    b.extrude([[0.057, -0.02], [0.102, -0.026], [0.108, 0], [0.102, 0.026], [0.057, 0.02], ...arc(0, 0, 0.018, 0.9, TAU - 0.9, 10)], 0.007, { at: [0, 0, -0.092], turn: UP, edge: 0.0015, ...GOLD })
    b.cylinder(0.02, 0.02, 0.03, { at: [0.09, 0, -0.12], turn: UP, sides: 24, ...GOLD })
    screw(b, [0.09, 0, -0.085], 0.0085)
    b.round(0.0055, 0.004, { at: [0, 0, -0.085], turn: UP, sides: 16, edge: 0.001, color: "#8a1424", rough: 0.08 })
  }), -TAU / 4)
  round(b, 6, () => screw(b, [0.331, 0, -0.08], 0.0075), TAU / 12)
  return b.geometry()
}
// A rod along +x, its roller at the inner end on the ring.
export function rod() {
  const b = createBuilder()
  b.cylinder(0.0195, 0.0195, 0.34, { at: [0.745, 0, -WELL + 0.07], turn: ALONG, sides: 20, ...BRIGHT })
  b.lathe([[0.0001, 0], [0.026, 0], [0.028, 0.002], [0.028, 0.028], [0.026, 0.03], [0.0001, 0.03]], { at: [0.8, 0, -WELL + 0.07], turn: ALONG, sides: 20, ...GOLD })
  b.box(0.06, 0.05, 0.024, { at: [0.745, -0.025, -WELL + 0.07], edge: 0.004, ...PALE })
  b.lathe([[0.021, 0], [0.021, 0.031], [0.018, 0.034], [0.0001, 0.034]], { at: [0.745, 0, -WELL + 0.055], turn: UP, sides: 20, ...GOLD })
  return b.geometry()
}
// The great ring that carries them all, toothed inside.
export function ringGear() {
  const b = createBuilder()
  const windows = Array.from({ length: BOLTS }, (_, index) => {
    const [a, c] = [((index + 0.2) / BOLTS) * TAU, ((index + 0.8) / BOLTS) * TAU]
    return [...arc(0, 0, 0.7, a, c, 8), ...arc(0, 0, 0.625, c, a, 8)]
  })
  b.extrude(circle(0.775, 120), 0.03, { at: [0, 0, -WELL + 0.018], turn: UP, holes: [teeth(108, 0.545, 0.018, true), ...windows], edge: 0.003, ...BRASS })
  round(b, BOLTS, () => screw(b, [0.6, 0, -WELL + 0.048], 0.0085))
  return b.geometry()
}
export function pinion() {
  const b = createBuilder()
  const windows = Array.from({ length: 5 }, (_, index) => {
    const [a, c] = [((index + 0.16) / 5) * TAU, ((index + 0.84) / 5) * TAU]
    return [...arc(0, 0, 0.062, a, c, 6), ...arc(0, 0, 0.033, c, a, 4)]
  })
  b.extrude(teeth(18, 0.08, 0.018), 0.036, { at: [0, 0, 0.014], turn: UP, holes: windows, edge: 0.0025, ...PALE })
  b.round(0.02, 0.066, { at: [0, 0, 0], turn: UP, sides: 28, ...GOLD })
  screw(b, [0, 0, 0.066], 0.011)
  return b.geometry()
}
export const PINION = 0.447 // how far from the middle they stand, their teeth in the ring's
// The time lock's works: three clocks and three balances, all as far from the middle.
export const CLOCK = 0.205
export function balance() {
  const b = createBuilder()
  b.lathe([[0.049, 0], [0.049, 0.009], [0.041, 0.009], [0.041, 0], [0.049, 0]], { turn: UP, sides: 56, edge: 0.0015, ...GOLD })
  b.box(0.088, 0.0065, 0.005, { at: [0, -0.00325, 0.002], edge: 0.001, ...GOLD })
  round(b, 10, () => b.lathe([[0.0032, 0], [0.0032, 0.0034], [0.0026, 0.004], [0.0001, 0.004]], { at: [0.0495, 0, 0.0045], turn: ALONG, sides: 10, ...BRIGHT }), TAU / 20)
  b.lathe([[0.0035, 0], [0.0035, 0.03]], { at: [0, 0, -0.008], turn: UP, sides: 10, ...BRIGHT })
  // Its hairspring, blued.
  b.tube(Array.from({ length: 90 }, (_, i) => { const a = (i / 90) * TAU * 5; const r = 0.006 + 0.019 * (i / 90); return [Math.cos(a) * r, Math.sin(a) * r, 0.0125] }), 0.0006, { steps: 150, sides: 4, color: "#2f5f9e", metal: 1, rough: 0.2 })
  return b.geometry()
}
// A hand `long` from its arbor, blued as steel is by heat.
export function hand(long, wide) {
  const b = createBuilder()
  b.extrude([[-long * 0.22, wide * 0.4], [long * 0.3, wide * 0.5], [long * 0.72, wide], [long, 0], [long * 0.72, -wide], [long * 0.3, -wide * 0.5], [-long * 0.22, -wide * 0.4]], 0.0022, { turn: UP, edge: 0.0006, color: "#2c4a72", metal: 1, rough: 0.22 })
  b.lathe([[wide * 1.2, 0], [wide * 1.2, 0.004], [wide, 0.005], [0.0001, 0.005]], { turn: UP, sides: 24, ...GOLD })
  return b.geometry()
}
// The wheel in the middle that all three clocks drive.
export function middle() {
  const b = createBuilder()
  const windows = Array.from({ length: 5 }, (_, i) => [...arc(0, 0, 0.06, ((i + 0.1) / 5) * TAU, ((i + 0.9) / 5) * TAU, 8), ...arc(0, 0, 0.024, ((i + 0.78) / 5) * TAU, ((i + 0.22) / 5) * TAU, 5)])
  b.extrude(teeth(40, 0.075, 0.009), 0.009, { turn: UP, holes: windows, edge: 0.0015, ...GOLD })
  b.lathe([[0.016, 0], [0.016, 0.018], [0.013, 0.021], [0.0001, 0.021]], { turn: UP, sides: 28, ...BLUED })
  screw(b, [0, 0, 0.021], 0.008)
  return b.geometry()
}

// A key as long as a forearm, its tip at the origin: the door's own wheel made small, on a turned
// shank with a bit cut to its wards.
export function key() {
  const b = createBuilder({ edge: 0 })
  const steel = { ...BRIGHT, rough: 0.13 }
  const gold = { ...GOLD, rough: 0.14 }
  b.lathe([[0.0001, 0], [0.0075, 0], [0.0088, 0.0014], [0.0088, 0.0125], [0.0125, 0.0145], [0.0134, 0.018], [0.0134, 0.112], [0.0128, 0.126], [0.0116, 0.16], [0.0116, 0.19], [0.0132, 0.222]], { sides: 44, ...steel })
  b.lathe([[0.0125, 0.2195], [0.0195, 0.2205], [0.0216, 0.224], [0.0195, 0.2275], [0.0145, 0.2292], [0.0132, 0.2325], [0.015, 0.2365], [0.0225, 0.2395], [0.0262, 0.2465], [0.0225, 0.2535], [0.015, 0.2565], [0.0132, 0.2605], [0.0145, 0.2638], [0.0195, 0.2655], [0.0216, 0.269], [0.0195, 0.2725], [0.0118, 0.2735]], { sides: 44, ...gold })
  b.lathe([[0.0112, 0.2725], [0.0088, 0.281], [0.0088, 0.288], [0.0118, 0.3]], { sides: 32, ...steel })
  b.group({ at: [0, 0.366, 0] }, () => {
    b.lathe(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [0.066 + Math.cos(a) * 0.0098, Math.sin(a) * 0.0098] }), { turn: UP, sides: 88, ...steel })
    round(b, 5, () => b.lathe([[0.0068, 0.012], [0.0052, 0.02], [0.0044, 0.032], [0.0052, 0.044], [0.0076, 0.0475], [0.0076, 0.0515], [0.0058, 0.054], [0.0062, 0.0585]], { turn: ALONG, sides: 18, ...steel }), TAU / 4)
    b.lathe([[0.0001, -0.0145], [0.006, -0.0138], [0.0104, -0.0112], [0.0118, -0.0078], [0.0168, -0.0068], [0.0182, -0.0044], [0.0182, 0.0044], [0.0168, 0.0068], [0.0118, 0.0078], [0.0104, 0.0112], [0.006, 0.0138], [0.0001, 0.0145]], { turn: UP, sides: 40, ...gold })
    // A brass tip at the end of each spoke, as the wheel has a handle.
    round(b, 5, (index) => b.lathe([[0.0056, 0.0735], [0.0066, 0.0765], [0.0092, 0.0785], [0.0098, 0.0815], [0.0088, 0.0855], [0.0056, 0.0885], [0.0001, 0.0895]].map(([r, at]) => [r * (index ? 0.86 : 1), at]), { turn: ALONG, sides: 24, ...gold }), TAU / 4)
  })
  const bit = [[0.008, 0.02], [0.075, 0.02], [0.075, 0.039], [0.057, 0.039], [0.057, 0.048], [0.08, 0.048], [0.08, 0.064], [0.048, 0.064], [0.048, 0.073], [0.07, 0.073], [0.07, 0.088], [0.055, 0.088], [0.055, 0.097], [0.075, 0.097], [0.075, 0.112], [0.008, 0.112]]
  b.extrude(bit.map(([x, y]) => [x, -y]), 0.0136, { at: [0, 0, -0.0068], turn: UP, edge: 0.0016, holes: [[[0.024, 0.034], [0.034, 0.034], [0.034, 0.098], [0.024, 0.098]].map(([x, y]) => [x, -y])], ...steel })
  return b.geometry()
}

// What it stands on: a stem of brass that comes up through a bush in the velvet, with a cup for its
// tip. The cup's floor is at the origin.
export function post() {
  const b = createBuilder({ edge: 0.0008 })
  b.lathe([[0.0085, -0.1], [0.0085, -0.012], [0.0165, -0.006], [0.0185, 0.0005], [0.0185, 0.0055], [0.0165, 0.007], [0.0105, 0.007], [0.0105, 0], [0.0001, 0]], { sides: 36, ...GOLD, rough: 0.14 })
  return b.geometry()
}

// How far each bolt has drawn (0 to 1) when their run has come `run` of its way: one after another
// from the top, clockwise, each taking its own time over it.
const TAKES = 0.26
export function drawOf(index, run) {
  const turn = (((0.25 - index / BOLTS) % 1) + 1) % 1
  const x = Math.min(1, Math.max(0, (run - turn * (1 - TAKES)) / TAKES))
  return x * x * (3 - 2 * x)
}
