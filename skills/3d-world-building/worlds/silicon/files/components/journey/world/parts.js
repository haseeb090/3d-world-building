// What stands on the board, at a hundred times life: a millimetre is a tenth of a metre. Each part
// is made on its own origin with the board at y 0 and its long side along x, and brings its pads and
// its solder with it. What there are many of comes back as one geometry, for SCATTER; what there is
// one of is built straight into the builder it is given.
import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { createBuilder } from "./build.js"

export const TIN = { color: "#c2c9cc", is: "cast", size: 0.24, bump: 0.35, metal: 1, rough: 0.3 }
export const GOLD = { color: "#d8a33c", is: "cast", size: 0.3, bump: 0.2, metal: 1, rough: 0.27 }
export const NICKEL = { color: "#aab2b5", is: "brushed", size: 1.4, metal: 1, rough: 0.33 }
export const EPOXY = { color: "#1a1c1e", is: "rubber", size: 0.5, bump: 0.5, rough: 0.56 }
export const PRINT = { color: "#c9d2cb", rough: 0.82 }
const LASER = { color: "#8d9696", rough: 0.8 }

const mirrored = (b, make) => {
  b.group({}, make)
  b.group({ scale: [-1, 1, 1] }, make)
}

export const rounded = (w, d, r, steps = 4) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], corner) => Array.from({ length: steps + 1 }, (_, step) => {
  const a = ((corner + step / steps) * Math.PI) / 2
  return [sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]
}))

// Drawn up from its outline with no facet round its sides: a pressed can, a sleeve.
function pressed(b, outline, high, { holes = [], edge, ...part }) {
  const path = (points) => points.map(([x, z]) => new THREE.Vector2(x, -z))
  const shape = new THREE.Shape(path(outline))
  shape.holes = holes.map((hole) => new THREE.Path(path(hole)))
  const built = new THREE.ExtrudeGeometry(shape, { depth: high - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 4 })
  b.add(toCreasedNormals(built, 0.15).translate(0, 0, edge).rotateX(-Math.PI / 2), part)
}

// ---------------------------------------------------------------- lettering, laid flat
// Print and laser marks have no thickness worth drawing: a stroke is one flat strip. On a grid 4
// wide and 6 high.
const GLYPHS = {
  0: "10 01 05 16 36 45 41 30 10", 1: "15 26 20", 2: "05 16 36 45 44 00 40", 3: "05 16 36 45 44 33 42 41 30 10 01|13 33", 4: "30 36 02 42", 5: "46 06 03 33 42 41 30 10 01", 6: "36 16 05 01 10 30 41 42 33 03", 7: "06 46 10", 8: "13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33", 9: "10 30 41 45 36 16 05 04 13 43",
  A: "00 04 26 44 40|02 42", B: "00 06 36 45 44 33 42 41 30 00|03 33", C: "45 36 16 05 01 10 30 41", D: "00 06 26 44 42 20 00", E: "46 06 00 40|03 33", F: "00 06 46|03 33", G: "45 36 16 05 01 10 30 41 43 23", H: "00 06|46 40|03 43", I: "20 26", J: "01 10 20 31 36", K: "00 06|46 02|13 40", L: "06 00 40", M: "00 06 23 46 40", N: "00 06 40 46", O: "10 01 05 16 36 45 41 30 10", P: "00 06 36 45 44 33 03", Q: "10 01 05 16 36 45 41 30 10|22 40", R: "00 06 36 45 44 33 03|23 40", S: "45 36 16 05 04 13 33 42 41 30 10 01", T: "06 46|26 20", U: "06 01 10 30 41 46", V: "06 20 46", W: "06 10 23 30 46", X: "00 46|06 40", Y: "06 23 46|23 20", Z: "06 46 00 40", "-": "13 33", "+": "13 33|22 24", ".": "10 11",
}
export function mark(b, words, { size = 0.1, weight = 0.15, align = 0, color, at, turn, ...part } = {}) {
  const [cell, half] = [size / 6, (size * weight) / 2]
  const wide = 4 * cell + size * 0.28
  const letters = [...words]
  const from = -((letters.length * wide - size * 0.28) * (align + 1)) / 2
  const points = []
  letters.forEach((letter, index) => {
    for (const line of (GLYPHS[letter] || "").split("|").filter(Boolean)) {
      const run = line.split(" ").map(([x, y]) => [from + index * wide + x * cell, size / 2 - y * cell])
      for (let step = 1; step < run.length; step++) strip(points, run[step - 1], run[step], half)
    }
  })
  flat(b, points, { ...LASER, ...(color && { color }), at, turn, ...part })
}
const strip = (points, [ax, az], [bx, bz], half) => {
  const long = Math.hypot(bx - ax, bz - az)
  const [ux, uz] = [((bx - ax) / long) * half, ((bz - az) / long) * half]
  const corner = (x, z, along, across) => [x + ux * along + uz * across, 0, z + uz * along - ux * across]
  const [a, c, d, e] = [corner(ax, az, -1, 1), corner(ax, az, -1, -1), corner(bx, bz, 1, -1), corner(bx, bz, 1, 1)]
  points.push(...a, ...c, ...d, ...a, ...d, ...e)
}
const flat = (b, points, part) => {
  if (!points.length) return
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, index) => (index % 3 === 1 ? 1 : 0)), 3))
  b.add(built, part)
}
// Lines printed from point to point.
export function lines(b, list, { weight = 0.018, ...part } = {}) {
  const points = []
  for (const line of list) for (let step = 1; step < line.length; step++) strip(points, line[step - 1], line[step], weight / 2)
  flat(b, points, { ...PRINT, ...part })
}
export const outline = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]]

// ---------------------------------------------------------------- pads, solder, leads
// Solder drawn up the end of a part: hollow, from the edge of its pad to where it lets go.
function fillet(b, { from, out, high, wide }) {
  b.skin([-1, -0.86, 0, 0.86, 1].map((across) => {
    const share = across === 0 ? 1 : Math.abs(across) === 1 ? 0.3 : 0.92
    return [0, 0.25, 0.5, 0.75, 1].map((u) => [from + out * share * (1 - u) ** 2, 0.004 + high * share * u * u, (across * wide) / 2])
  }), { fine: 1, flip: true, ...TIN, rough: 0.24 })
}
const pad = (b, w, d, options) => b.box(w, 0.007, d, { edge: 0.003, ...TIN, rough: 0.36, ...options })

// A lead that leaves the side of a body, bends down and lies on its pad, going out along +x.
function lead(b, { from, high, wide, reach = 0.1 }) {
  const line = [[-0.01, high], [0.03, high], [0.046, high - 0.012], [reach * 0.62, 0.028], [reach * 0.78, 0.012], [reach + 0.06, 0.012]]
  b.skin([-1, 1].map((across) => line.map(([x, y]) => [from + x, y + 0.012, (across * wide) / 2])), { fine: 1, thick: 0.012, flip: true, ...TIN, rough: 0.4 })
  fillet(b, { from: from + reach + 0.058, out: 0.04, high: 0.02, wide: wide * 1.25 })
  pad(b, 0.2, wide * 1.5, { at: [from + reach + 0.02, 0, 0] })
}

// ---------------------------------------------------------------- what there are many of
// A ceramic capacitor: a fired block with tinned ends.
export function capacitor({ long = 0.2, wide = 0.125, high = 0.125, color = "#7d6a4b" } = {}) {
  const b = createBuilder()
  b.box(long * 0.6, high * 0.95, wide * 0.96, { at: [0, 0.012, 0], edge: 0.006, color, is: "clay", size: 0.12, bump: 0.35, rough: 0.52 })
  mirrored(b, () => {
    b.box(long * 0.25, high, wide, { at: [long * 0.375, 0.012, 0], edge: high * 0.13, ...TIN })
    fillet(b, { from: long * 0.49, out: long * 0.32, high: high * 0.72, wide })
    pad(b, long * 0.46, wide * 1.22, { at: [long * 0.62, 0, 0] })
  })
  return b.geometry()
}

// A resistor: a white ceramic chip, black glass over its top, its value printed on that.
export function resistor(words) {
  const b = createBuilder()
  b.box(0.19, 0.038, 0.12, { at: [0, 0.01, 0], edge: 0.004, color: "#b9bcb6", rough: 0.6 })
  b.box(0.138, 0.012, 0.118, { at: [0, 0.044, 0], edge: 0.004, color: "#121415", rough: 0.36 })
  mark(b, words, { size: 0.064, weight: 0.17, at: [0, 0.0567, 0], color: "#aeb6b4" })
  mirrored(b, () => {
    b.box(0.035, 0.052, 0.124, { at: [0.0845, 0.007, 0], edge: 0.008, ...TIN })
    fillet(b, { from: 0.1, out: 0.055, high: 0.034, wide: 0.122 })
    pad(b, 0.09, 0.15, { at: [0.124, 0, 0] })
  })
  return b.geometry()
}

// A tantalum capacitor: an amber moulding with a dark bar at its positive end.
export function tantalum() {
  const b = createBuilder()
  b.box(0.7, 0.27, 0.42, { at: [0, 0.015, 0], edge: 0.028, color: "#b06f12", is: "plastic", size: 0.6, rough: 0.4 })
  b.box(0.09, 0.274, 0.424, { at: [-0.25, 0.0135, 0], edge: 0.03, color: "#2a1a08", rough: 0.45 })
  mark(b, "107", { size: 0.13, at: [0.06, 0.2862, -0.08], color: "#2a1a08" })
  mark(b, "16C", { size: 0.1, at: [0.06, 0.2862, 0.09], color: "#2a1a08" })
  mirrored(b, () => {
    b.box(0.02, 0.13, 0.24, { at: [0.354, 0.012, 0], edge: 0.006, ...TIN })
    fillet(b, { from: 0.362, out: 0.08, high: 0.09, wide: 0.24 })
    pad(b, 0.2, 0.3, { at: [0.37, 0, 0] })
  })
  return b.geometry()
}

// A transistor on three legs.
export function transistor(words) {
  const b = createBuilder()
  b.box(0.29, 0.1, 0.14, { at: [0, 0.018, 0], edge: 0.014, ...EPOXY })
  mark(b, words, { size: 0.066, at: [0, 0.1185, 0] })
  for (const [x, way] of [[-0.095, 1], [0.095, 1], [0, -1]]) b.group({ at: [x, 0, 0], turn: (-way * Math.PI) / 2 }, () => lead(b, { from: 0.068, high: 0.055, wide: 0.042, reach: 0.07 }))
  return b.geometry()
}

// An aluminium can: a crimped tin on a black foot, its negative side inked.
export function can({ radius = 0.42, high = 1.02, words = ["100", "25V"], ink = "#14181a" } = {}) {
  const b = createBuilder()
  const [r, foot] = [radius, 0.13]
  const corner = r * 0.36
  b.extrude([[-r * 1.05, -r * 1.05], [r * 1.05 - corner, -r * 1.05], [r * 1.05, -r * 1.05 + corner], [r * 1.05, r * 1.05 - corner], [r * 1.05 - corner, r * 1.05], [-r * 1.05, r * 1.05]], foot, { at: [0, 0.02, 0], edge: 0.02, color: "#17191b", is: "plastic", rough: 0.5 })
  const top = high
  b.lathe([[r * 0.9, foot], [r * 0.985, foot + 0.02], [r * 0.985, foot + 0.1], [r * 0.93, foot + 0.14], [r * 0.93, foot + 0.165], [r, foot + 0.21], [r, top - 0.045], [r * 0.985, top - 0.014], [r * 0.95, top], [r * 0.9, top - 0.006], [0.0001, top - 0.006]], { sides: 40, color: "#b4bcc0", is: "brushed", size: 1.6, metal: 1, rough: 0.3 })
  // The inked side is a cut of its lid.
  const chord = -r * 0.3
  const cut = Math.acos(chord / (r * 0.885))
  b.extrude(Array.from({ length: 17 }, (_, step) => [Math.cos(cut + ((2 * Math.PI - 2 * cut) * step) / 16) * r * 0.885, Math.sin(cut + ((2 * Math.PI - 2 * cut) * step) / 16) * r * 0.885]), 0.002, { at: [0, top - 0.0055, 0], color: ink, rough: 0.5 })
  words.forEach((word, line) => mark(b, word, { size: r * 0.36, weight: 0.17, at: [r * 0.27, top - 0.004, (line - (words.length - 1) / 2) * r * 0.55], color: ink }))
  mirrored(b, () => {
    b.box(0.2, 0.03, 0.12, { at: [r * 1.05 + 0.04, 0.008, 0], edge: 0.008, ...TIN })
    pad(b, 0.34, 0.24, { at: [r * 1.05 + 0.02, 0, 0] })
  })
  return b.geometry()
}

// A power inductor: iron powder pressed round its winding, with two broad feet.
export function choke(words) {
  const b = createBuilder()
  b.extrude(rounded(1.08, 1.02, 0.14, 3), 0.5, { at: [0, 0.03, 0], edge: 0.045, color: "#33383b", is: "concrete", size: 0.22, bump: 0.5, rough: 0.62 })
  mark(b, words, { size: 0.24, weight: 0.14, at: [0, 0.5315, 0], color: "#a7b0b0" })
  mirrored(b, () => {
    b.box(0.03, 0.2, 0.44, { at: [0.548, 0.01, 0], edge: 0.01, ...TIN })
    fillet(b, { from: 0.56, out: 0.1, high: 0.13, wide: 0.44 })
    pad(b, 0.3, 0.56, { at: [0.54, 0, 0] })
  })
  return b.geometry()
}

// A plated hole. `tint` on its spot dulls it where the mask runs over it.
export function via() {
  const b = createBuilder()
  b.lathe([[0.054, 0], [0.049, 0.0058], [0.031, 0.0088], [0.024, 0.0068]], { sides: 12, ...GOLD })
  // Its floor lies over the end of the trace that comes to it. (Metal, so that nothing shines in it.)
  b.lathe([[0.024, 0.0068], [0.00001, 0.0068]], { sides: 12, color: "#020303", metal: 1, rough: 0.9 })
  return b.geometry()
}
export function dot() {
  const b = createBuilder()
  b.round(0.075, 0.009, { edge: 0.004, sides: 24, ...GOLD })
  return b.geometry()
}
export function ball() {
  const b = createBuilder()
  b.add(new THREE.SphereGeometry(0.036, 10, 6).scale(1, 0.86, 1).translate(0, 0.03, 0), { ...TIN, rough: 0.26 })
  return b.geometry()
}

// ---------------------------------------------------------------- what there are few of
// A moulded chip with legs on two sides or on four, and what is written on it.
export function chip(b, { w, d, high = 0.17, pins, pitch, both = false, words = [], size = 0.1 }) {
  b.box(w, high, d, { at: [0, 0.026, 0], edge: 0.018, ...EPOXY })
  b.round(0.034, 0.004, { at: [-w / 2 + 0.09, 0.0225 + high, d / 2 - 0.09], edge: 0.002, sides: 16, color: "#0b0c0d", rough: 0.4 })
  words.forEach((word, line) => mark(b, word, { size: size * (line ? 0.72 : 1), at: [0, 0.0266 + high, (line - (words.length - 1) / 2) * size * 1.7] }))
  for (const turn of both ? [0, 1, 2, 3] : [1, 3]) {
    const from = (turn % 2 ? d : w) / 2
    b.group({ turn: (turn * Math.PI) / 2 }, () => {
      for (let pin = 0; pin < pins; pin++) b.group({ at: [0, 0, (pin - (pins - 1) / 2) * pitch] }, () => lead(b, { from, high: 0.026 + high * 0.5, wide: pitch * 0.46 }))
    })
  }
}

// A chip with no legs, only plated lands under its edge.
export function flatChip(b, { w, d, high = 0.09, pins, pitch, words = [], size = 0.1 }) {
  b.box(w, high, d, { at: [0, 0.008, 0], edge: 0.008, ...EPOXY })
  b.round(0.026, 0.003, { at: [-w / 2 + 0.08, 0.0062 + high, d / 2 - 0.08], edge: 0.001, sides: 14, color: "#8d9696", rough: 0.6 })
  words.forEach((word, line) => mark(b, word, { size: size * (line ? 0.72 : 1), at: [0, 0.0086 + high, (line - (words.length - 1) / 2) * size * 1.7] }))
  for (let turn = 0; turn < 4; turn++) {
    const from = (turn % 2 ? d : w) / 2
    b.group({ turn: (turn * Math.PI) / 2 }, () => {
      for (let pin = 0; pin < pins; pin++) {
        const at = (pin - (pins - 1) / 2) * pitch
        b.box(0.012, 0.03, pitch * 0.5, { at: [from - 0.004, 0.006, at], ...TIN })
        pad(b, 0.07, pitch * 0.55, { at: [from + 0.028, 0, at], edge: 0.002 })
      }
    })
  }
}

// A chip on balls: a thin board of its own with black moulding over it.
export function memory(b, { w, d, words }) {
  b.box(w, 0.035, d, { at: [0, 0.05, 0], edge: 0.005, color: "#13261f", rough: 0.5 })
  b.box(w - 0.03, 0.085, d - 0.03, { at: [0, 0.084, 0], edge: 0.01, ...EPOXY })
  b.round(0.036, 0.0025, { at: [-w / 2 + 0.13, 0.1675, d / 2 - 0.13], edge: 0.001, sides: 18, color: "#8d9696", rough: 0.7 })
  words.forEach((word, line) => mark(b, word, { size: line ? 0.12 : 0.19, weight: 0.13, at: [0, 0.1698, (line - (words.length - 1) / 2) * 0.27] }))
}

// Fins sawn across into blocks, or a field of pins: towers.
export function heatSink(b, { w, d, fins, blocks, high, thick, long, color, rough = 0.36 }) {
  b.box(w, 0.2, d, { at: [0, 0.1, 0], edge: 0.02, color, is: "brushed", metal: 1, rough })
  for (let fin = 0; fin < fins; fin++) {
    for (let block = 0; block < blocks; block++) {
      const at = [((fin + 0.5) / fins - 0.5) * (w - 0.04), 0.29, ((block + 0.5) / blocks - 0.5) * (d - 0.04)]
      b.box(thick, high, long, { at, edge: Math.min(0.014, thick * 0.24), color, is: "brushed", size: 1.2, metal: 1, rough })
    }
  }
}

// A long connector: a black hull with a tongue down its middle and gold springs either side.
export function socket(b, { w, d = 0.95, high = 0.62, contacts, color = "#1b1f22" }) {
  const body = { color, is: "plastic", size: 0.8, rough: 0.46 }
  b.extrude(rounded(w, d, 0.2), high, { at: [0, 0.02, 0], holes: [rounded(w - 0.22, d - 0.22, 0.12)], edge: 0.022, ...body })
  b.box(w - 0.1, 0.12, d - 0.1, { at: [0, 0.02, 0], ...body })
  b.box(w - 0.62, high * 0.8, d * 0.2, { at: [0, 0.1, 0], edge: 0.02, ...body })
  const pitch = (w - 0.8) / (contacts - 1)
  mirroredAcross(b, () => {
    for (let index = 0; index < contacts; index++) {
      const x = (index - (contacts - 1) / 2) * pitch
      // A spring: up the tongue, over, and leaning out to meet what is pushed in.
      const line = [[0.115, 0.14], [0.118, 0.34], [0.15, 0.45], [0.142, 0.53]]
      b.skin([-1, 1].map((across) => line.map(([z, y]) => [x + (across * pitch) / 4, y, z * (d / 0.95)])), { fine: 1, thick: 0.012, ...GOLD })
      b.box(pitch * 0.5, 0.02, 0.16, { at: [x, 0.004, d / 2 + 0.05], edge: 0.005, ...TIN })
    }
  })
}
const mirroredAcross = (b, make) => {
  b.group({}, make)
  b.group({ scale: [1, 1, -1] }, make)
}

// Rows of square gold posts in a black strip.
export function header(b, { count, pitch = 0.254, high = 0.86 }) {
  b.box(count * pitch, 0.25, 2 * pitch, { at: [0, 0.02, 0], edge: 0.02, color: "#17191b", is: "plastic", rough: 0.48 })
  for (let post = 0; post < count; post++) {
    for (const z of [-0.5, 0.5]) {
      const at = [(post - (count - 1) / 2) * pitch, 0.02, z * pitch]
      b.box(0.064, high - 0.06, 0.064, { at, edge: 0.006, ...GOLD })
      b.add(new THREE.CylinderGeometry(0.018, 0.0455, 0.06, 4).rotateY(Math.PI / 4).translate(0, high - 0.03, 0), { at, flat: true, ...GOLD })
    }
  }
}

// A crystal in its can, which is drawn from one sheet and stands on a flange.
export function crystal(b, words) {
  const can = { ...NICKEL, rough: 0.24, is: "polished" }
  const run = (w, d) => rounded(w, d, d / 2 - 0.001, 14)
  pressed(b, run(1.14, 0.5), 0.05, { at: [0, 0.03, 0], edge: 0.012, ...can })
  pressed(b, run(1.04, 0.4), 0.33, { at: [0, 0.05, 0], edge: 0.05, ...can })
  mark(b, words, { size: 0.13, at: [0, 0.3812, 0], color: "#30373a" })
  mirrored(b, () => pad(b, 0.42, 0.24, { at: [0.6, 0, 0] }))
}

// A receptacle at the board's edge: a steel sleeve with a tongue inside, open toward +x.
export function port(b) {
  const steel = { ...NICKEL, rough: 0.27, is: "polished" }
  b.group({ at: [-0.42, 0.19, 0], turn: [0, 0, -Math.PI / 2] }, () => {
    pressed(b, rounded(0.33, 0.92, 0.16, 14), 0.86, { holes: [rounded(0.28, 0.87, 0.135, 14)], edge: 0.012, ...steel })
    // The seam it was folded shut along, and the springs cut out of it that hold a plug.
    b.box(0.004, 0.8, 0.012, { at: [-0.1655, 0.03, 0], color: "#0a0c0d", rough: 0.6 })
    for (const z of [-0.23, 0.23]) {
      b.box(0.004, 0.34, 0.1, { at: [-0.1655, 0.3, z], color: "#0a0c0d", rough: 0.6 })
      b.box(0.006, 0.3, 0.062, { at: [-0.1665, 0.3, z], edge: 0.002, ...steel })
    }
    b.extrude(rounded(0.29, 0.88, 0.14, 8), 0.05, { color: "#0c0e0f", rough: 0.6 })
    b.box(0.07, 0.62, 0.64, { at: [0, 0.03, 0], edge: 0.015, color: "#14181a", is: "plastic", rough: 0.5 })
    for (let pin = 0; pin < 12; pin++) b.box(0.004, 0.42, 0.026, { at: [0.036, 0.16, (pin - 5.5) * 0.05], ...GOLD })
  })
  mirroredAcross(b, () => {
    b.box(0.2, 0.05, 0.09, { at: [-0.1, 0.004, 0.49], edge: 0.01, ...steel })
    pad(b, 0.32, 0.18, { at: [-0.1, 0, 0.5] })
  })
}

// A screw through a plated hole.
export function screw(b) {
  b.lathe([[0.42, 0], [0.4, 0.008], [0.2, 0.008]], { sides: 40, ...GOLD, rough: 0.34 })
  b.lathe([[0.31, 0.006], [0.31, 0.05], [0.285, 0.12], [0.2, 0.175], [0.1, 0.195], [0.0001, 0.2]], { sides: 40, edge: 0.01, ...NICKEL, rough: 0.28 })
  for (const turn of [0.4, 0.4 + Math.PI / 2]) b.box(0.3, 0.012, 0.05, { at: [0, 0.189, 0], turn, edge: 0.004, color: "#0d0f10", metal: 1, rough: 0.5 })
}

// A light the size of a grain of rice: a pale carrier, and a lens that shines.
export function lamp(b, color) {
  b.box(0.17, 0.03, 0.09, { at: [0, 0.01, 0], edge: 0.004, color: "#b9bcb6", rough: 0.5 })
  b.box(0.1, 0.045, 0.086, { at: [0, 0.036, 0], edge: 0.014, color, glow: 4 })
  mirrored(b, () => {
    b.box(0.03, 0.034, 0.094, { at: [0.078, 0.008, 0], edge: 0.004, ...GOLD })
    pad(b, 0.09, 0.12, { at: [0.115, 0, 0] })
  })
}
