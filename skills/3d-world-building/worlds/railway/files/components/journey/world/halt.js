// The halt: a timber house on a stone foot, its gable to the rails, with a deep shingled roof that
// comes out over the platform. Built with its middle at x = 0, its face to -z (the line), standing
// on the platform at y = 0; `halt(b)` is the house, `platform(b)` what it stands on.
import * as THREE from "three"
import { DECK, HALT, onLine, yaw } from "./line.js"
import { write } from "./letters.js"

export const HOUSE = { s: 326, off: 9.2 }
const LARCH = "#6b3d20"
const DARKER = "#4a2a17"
const PALE = "#a87445"
const CREAM = "#eee0bd"
const RED = "#9c1a18"
const STONE = "#9d9585"

const shape = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))

// A window with its shutters open and its box of geraniums.
function window(b, x, y, { wide = 0.9, high = 1.15, shutters = true, box = true } = {}) {
  b.group({ at: [x, y, 0] }, () => {
    b.box(wide + 0.24, high + 0.24, 0.07, { at: [0, -0.12, -0.03], color: PALE, is: "wood" })
    b.box(wide, high, 0.03, { at: [0, 0, -0.065], color: "#20180f", glow: 0, rough: 0.08 })
    b.box(wide - 0.12, high - 0.1, 0.012, { at: [0, 0.05, -0.082], color: "#ffd490", glow: 0.35, rough: 0.12 })
    // Curtains, drawn to either side.
    for (const side of [-1, 1]) b.box(wide * 0.24, high * 0.96, 0.01, { at: [side * wide * 0.35, 0.02, -0.09], color: "#fbf3df", glow: 0.12, is: "linen", edge: 0.002 })
    b.box(0.045, high, 0.03, { at: [0, 0, -0.105], color: CREAM, is: "painted" })
    for (const at of [0.36, 0.7]) b.box(wide, 0.035, 0.03, { at: [0, high * at, -0.105], color: CREAM, is: "painted" })
    for (const side of [-1, 1]) b.box(0.06, high, 0.05, { at: [(side * wide) / 2, 0, -0.1], color: CREAM, is: "painted" })
    for (const at of [0, high - 0.05]) b.box(wide + 0.06, 0.06, 0.05, { at: [0, at, -0.1], color: CREAM, is: "painted" })
    if (shutters) for (const side of [-1, 1]) b.group({ at: [side * (wide / 2 + 0.35), 0, -0.07], turn: [0, side * 0.09, 0] }, () => {
      b.box(0.5, high, 0.04, { color: "#2f5d48", is: "painted", edge: 0.006 })
      for (const at of [0.1, 0.72]) b.box(0.44, 0.09, 0.02, { at: [0, high * at, -0.03], color: "#264c3b", is: "painted", edge: 0.004 })
      // A heart cut through it, with the light of the room behind.
      b.add(new THREE.ExtrudeGeometry(heart(0.075), { depth: 0.01, bevelEnabled: false, curveSegments: 6 }), { at: [0, high * 0.55, -0.022], turn: Math.PI, color: "#f3e2b4" })
    })
    if (box) flowerBox(b, wide + 0.3)
  })
}
const heart = (r) => {
  const s = new THREE.Shape()
  s.moveTo(0, -r)
  s.bezierCurveTo(-r * 1.6, r * 0.1, -r * 0.9, r * 1.3, 0, r * 0.45)
  s.bezierCurveTo(r * 0.9, r * 1.3, r * 1.6, r * 0.1, 0, -r)
  return s
}
const hash = (n) => { const x = Math.imul((n + 1) ^ 0x5bd1e995, 0x2545f491) >>> 0; return ((x ^ (x >>> 15)) >>> 0) / 4294967296 }
// Geraniums: leaves in a low heap, and heads of small flowers standing out of it and hanging over.
function flowerBox(b, wide, box = true) {
  if (box) {
    b.box(wide, 0.2, 0.22, { at: [0, -0.34, -0.2], color: LARCH, is: "wood", edge: 0.012 })
    for (const side of [-1, 1]) b.box(0.05, 0.3, 0.05, { at: [side * wide * 0.36, -0.48, -0.12], color: DARKER, is: "wood" })
  }
  const many = Math.round(wide * 26)
  for (let k = 0; k < many; k++) {
    const [u, v, w] = [hash(k * 3 + wide * 97), hash(k * 3 + 1 + wide * 97), hash(k * 3 + 2 + wide * 97)]
    b.ball(0.05 + 0.045 * w, { detail: 0, at: [(u - 0.5) * wide * 0.98, -0.12 + 0.12 * v - 0.16 * (w > 0.6), -0.2 - 0.15 * v], scale: [1, 0.55, 1], turn: [u * 5, v * 6, 0], color: ["#2f5427", "#44702f", "#5b8438"][k % 3], through: 0.3 })
  }
  for (let k = 0; k < many * 1.5; k++) {
    const [u, v, w] = [hash(k * 7 + 5 + wide * 31), hash(k * 7 + 6 + wide * 31), hash(k * 7 + 7 + wide * 31)]
    b.ball(0.036 + 0.03 * w, { detail: 1, at: [(u - 0.5) * wide * 1.02, -0.05 + 0.2 * v - 0.26 * (w > 0.62), -0.24 - 0.16 * w], scale: [1, 0.85, 1], color: ["#c3131b", "#d9202a", "#e8432f", "#a90d18"][k % 4], rough: 0.7 })
  }
}

// A plain round clock on an iron arm.
export function clock(b, r = 0.42) {
  for (const way of [0, Math.PI]) b.group({ turn: way }, () => {
    b.group({ at: [0, 0, -0.075], turn: [-Math.PI / 2, 0, 0] }, () => b.round(r * 0.93, 0.012, { sides: 48, edge: 0.002, color: "#f4ebd3", rough: 0.35, glow: 0.12 }))
    for (let k = 0; k < 12; k++) {
      const turn = (k / 12) * Math.PI * 2
      const long = k % 3 ? 0.07 : 0.12
      b.box(k % 3 ? 0.018 : 0.032, long, 0.006, { at: [Math.sin(turn) * (r * 0.86 - long), Math.cos(turn) * (r * 0.86 - long), -0.092], turn: [0, 0, -turn], color: "#1c1a17", edge: 0 })
    }
    for (const [turn, long, wide] of [[(10 + 8 / 60) / 12, 0.54, 0.036], [8 / 60, 0.8, 0.024]]) b.box(wide, r * long, 0.008, { at: [0, 0, -0.102], turn: [0, 0, -turn * Math.PI * 2], color: "#1c1a17", edge: 0.002 })
    b.ball(0.026, { detail: 1, at: [0, 0, -0.1], color: "#1c1a17" })
  })
  b.group({ at: [0, 0, 0.09], turn: [-Math.PI / 2, 0, 0] }, () => b.lathe([[r * 0.92, 0], [r, 0.012], [r, 0.168], [r * 0.92, 0.18]], { sides: 48, color: "#23312b", is: "painted", rough: 0.35 }))
}

export function halt(b) {
  const [wide, deep, eaves, ridge] = [8.4, 6.4, 5.1, 7.7]
  // The foot, of the line's own stone, with a flight of two steps to the door.
  b.box(wide + 0.3, 1.1, deep + 0.3, { at: [0, -0.4, deep / 2], color: STONE, is: "ashlar", size: 0.5, edge: 0.03 })
  b.box(1.7, 0.2, 0.5, { at: [0, 0, -0.3], color: STONE, is: "dressed", edge: 0.03 })
  b.box(1.7, 0.4, 0.3, { at: [0, 0, -0.05], color: STONE, is: "dressed", edge: 0.03 })
  // Its walls: squared logs, laid up, crossing at the corners.
  const course = 0.235
  const rows = Math.round((eaves - 0.7) / course)
  for (let k = 0; k < rows; k++) {
    const y = 0.7 + k * course
    const tone = ["#6b3d20", "#74451f", "#5e3419", "#6f4226"][(k * 7) % 4]
    for (const z of [0.09, deep - 0.09]) b.box(wide + (k % 2 ? 0.36 : 0.1), course - 0.012, 0.18, { at: [0, y, z], color: tone, is: "wood", edge: 0.022 })
    for (const side of [-1, 1]) b.box(0.18, course - 0.012, deep + (k % 2 ? 0.1 : 0.36), { at: [side * (wide / 2 - 0.09), y, deep / 2], color: tone, is: "wood", edge: 0.022 })
  }
  // The gable, boarded upright, with a balcony across it.
  const boards = 28
  for (let k = 0; k < boards; k++) {
    const x = -wide / 2 + ((k + 0.5) * wide) / boards
    const high = (ridge - eaves) * (1 - Math.abs(x) / (wide / 2)) + 0.06
    for (const z of [0.04, deep - 0.04]) b.box(wide / boards - 0.012, high, 0.05, { at: [x, eaves, z], color: ["#7a4a28", "#6b3d20", "#83532e"][k % 3], is: "wood", edge: 0.006 })
  }
  b.box(wide + 0.1, 0.16, 0.24, { at: [0, eaves - 0.06, 0], color: DARKER, is: "wood", edge: 0.02 })
  // The roof: two slopes of split shingles far out over the walls, on purlins that show their ends.
  const over = 1.9
  const pitch = Math.atan2(ridge - eaves, wide / 2)
  const slope = (wide / 2 + 1.15) / Math.cos(pitch)
  const long = deep + over + 0.9
  for (const side of [-1, 1]) b.group({ at: [0, ridge + 0.12, 0], turn: [0, 0, -side * pitch] }, () => {
    b.box(slope, 0.07, long, { at: [(side * slope) / 2, 0, long / 2 - over], color: PALE, is: "planks", edge: 0.01 })
    const lines = 15
    for (let row = 0; row < lines; row++) {
      const x = side * (slope - (row + 0.5) * (slope / lines))
      b.box(slope / lines + 0.13, 0.045, long + 0.1, { at: [x, 0.075 + 0.012 * (row % 2), long / 2 - over], turn: [0, 0, side * 0.075], color: ["#77736a", "#6a665d", "#827d72"][row % 3], is: "planks", grain: "x", edge: 0.012 })
    }
    // Stones to hold it down in the winter, and its bargeboard with a cut edge.
    for (let k = 0; k < 7; k++) b.ball(0.16 + 0.07 * hash(k + (side > 0 ? 9 : 0)), { detail: 1, at: [side * (0.9 + hash(k * 3 + 2) * (slope - 1.6)), 0.19, -over + 0.6 + (k * (long - 1.1)) / 6], scale: [1.2, 0.6, 1], color: "#8c877c", is: "dressed" })
    b.box(slope + 0.04, 0.24, 0.05, { at: [(side * slope) / 2, -0.14, -over - 0.03], color: LARCH, is: "wood", edge: 0.01 })
    for (let k = 0; k < 16; k++) b.box(0.16, 0.16, 0.04, { at: [side * (0.25 + (k * (slope - 0.3)) / 15.5), -0.2, -over - 0.03], turn: [0, 0, Math.PI / 4], color: LARCH, is: "wood", edge: 0.006 })
  })
  for (const [x, y] of [[0, ridge - 0.2], [-wide / 4, (ridge + eaves) / 2 - 0.2], [wide / 4, (ridge + eaves) / 2 - 0.2], [-wide / 2 + 0.05, eaves - 0.16], [wide / 2 - 0.05, eaves - 0.16]]) b.box(0.2, 0.22, long - 0.3, { at: [x, y, long / 2 - over + 0.12], color: DARKER, is: "wood", edge: 0.02 })
  // Two posts carry it over the platform, braced.
  for (const side of [-1, 1]) {
    const x = side * (wide / 2 - 0.05)
    b.box(0.17, eaves - 0.2, 0.17, { at: [x, 0, -over + 0.35], color: LARCH, is: "wood", edge: 0.025 })
    b.box(0.34, 0.22, 0.34, { at: [x, 0, -over + 0.35], color: STONE, is: "dressed", edge: 0.03 })
    b.box(0.11, 1.25, 0.11, { at: [x, eaves - 1.05, -over + 0.42], turn: [Math.PI / 4, 0, 0], color: LARCH, is: "wood", edge: 0.015 })
    b.box(0.11, 1.25, 0.11, { at: [x - side * 0.06, eaves - 1.05, -over + 0.35], turn: [0, 0, side * (Math.PI / 4)], color: LARCH, is: "wood", edge: 0.015 })
  }
  b.box(wide + 0.1, 0.2, 0.17, { at: [0, eaves - 0.34, -over + 0.35], color: DARKER, is: "wood", edge: 0.02 })
  // The balcony: flat boards sawn to a pattern.
  b.box(wide - 0.4, 0.09, 0.95, { at: [0, 3.72, -0.42], color: PALE, is: "planks", edge: 0.01 })
  for (const x of [-3.2, -1.07, 1.07, 3.2]) b.box(0.13, 0.17, 1, { at: [x, 3.56, -0.4], color: DARKER, is: "wood", edge: 0.02 })
  b.box(wide - 0.36, 0.09, 0.1, { at: [0, 4.66, -0.86], color: LARCH, is: "wood", edge: 0.015 })
  for (let k = 0; k < 30; k++) {
    const x = -(wide / 2 - 0.36) + (k * (wide - 0.72)) / 29
    b.add(new THREE.ExtrudeGeometry(shape([[-0.09, 0], [0.09, 0], [0.09, 0.22], [0.045, 0.34], [0.09, 0.46], [0.09, 0.62], [0.045, 0.74], [0.09, 0.84], [-0.09, 0.84], [-0.045, 0.74], [-0.09, 0.62], [-0.09, 0.46], [-0.045, 0.34], [-0.09, 0.22]]), { depth: 0.028, bevelEnabled: false }), { at: [x, 3.82, -0.88], color: k % 2 ? "#7a4a28" : "#6b3d20", is: "wood" })
  }
  for (const x of [-2.55, 0, 2.55]) b.group({ at: [x, 4.8, -0.72] }, () => flowerBox(b, 2.2))
  // The ground floor: a door between two windows; above, a door to the balcony between two more.
  for (const x of [-2.65, 2.65]) window(b, x, 1.55)
  for (const x of [-2.1, 2.1]) window(b, x, 4.05, { box: false, high: 1 })
  b.group({ at: [0, 0.72, 0] }, () => {
    b.box(1.35, 2.3, 0.1, { at: [0, 0, -0.03], color: PALE, is: "wood", edge: 0.015 })
    b.box(1.06, 2.12, 0.06, { at: [0, 0, -0.09], color: RED, is: "painted", edge: 0.01 })
    for (const [x, y] of [[-0.25, 0.2], [0.25, 0.2]]) b.box(0.38, 0.72, 0.03, { at: [x, y, -0.13], color: "#84100f", is: "painted", edge: 0.012 })
    b.box(0.8, 0.86, 0.02, { at: [0, 1.12, -0.125], color: "#ffd490", glow: 0.35, rough: 0.12 })
    for (const x of [-0.14, 0.14]) b.box(0.025, 0.86, 0.02, { at: [x, 1.12, -0.14], color: RED, is: "painted" })
    b.box(0.16, 0.03, 0.05, { at: [0.4, 1.02, -0.15], color: "#c79a4a", is: "polished" })
  })
  // Two more on the side the sun is on.
  b.group({ at: [-wide / 2, 0, deep / 2], turn: Math.PI / 2 }, () => {
    for (const x of [-1.62, 1.62]) window(b, x, 1.55)
    for (const x of [-1.62, 1.62]) window(b, x, 3.55, { high: 0.86, wide: 0.74, shutters: false })
  })
  // Its name over the door, in cut letters on a board.
  b.box(3.5, 0.52, 0.06, { at: [0, 3.06, -0.12], color: "#1f3f5c", is: "painted", edge: 0.02 })
  b.box(3.62, 0.62, 0.03, { at: [0, 3.01, -0.08], color: CREAM, is: "painted", edge: 0.01 })
  write(b, "LARCH HALT", { size: 0.27, weight: 0.045, deep: 0.02, space: 0.06, align: "center", at: [0, 3.19, -0.15], turn: Math.PI, color: CREAM, is: "painted" })
  // A bench under each window, a lamp by the door, firewood along the wall.
  for (const x of [-2.65, 2.65]) bench(b, x, -0.55)
  for (const x of [-1.02, 1.02]) lamp(b, x, 2.55, -0.16)
  for (let row = 0; row < 7; row++) for (let k = 0; k < 14 - (row % 2); k++) b.group({ at: [wide / 2 + 0.42, 0.1 + row * 0.155, 0.75 + (k + (row % 2) * 0.5) * 0.175], turn: [0, 0, Math.PI / 2] }, () => b.cylinder(0.08, 0.08, 0.5, { at: [0, -0.25, 0], turn: hash(row * 31 + k) * 6, sides: 7, color: ["#c69a68", "#b98a58", "#a97a4c"][(row + k) % 3], is: "wood" }))
  // The chimney, and the roof on it.
  b.box(0.75, 2, 0.75, { at: [1.9, ridge - 1.1, deep * 0.62], color: "#d9d2c0", is: "plaster", edge: 0.03 })
  b.box(0.95, 0.09, 0.95, { at: [1.9, ridge + 0.9, deep * 0.62], color: STONE, is: "dressed", edge: 0.02 })
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.box(0.12, 0.25, 0.12, { at: [1.9 + i * 0.28, ridge + 0.99, deep * 0.62 + j * 0.28], color: "#d9d2c0", is: "plaster" })
  b.box(1, 0.07, 1, { at: [1.9, ridge + 1.24, deep * 0.62], color: STONE, is: "dressed", edge: 0.02 })
}
export const CHIMNEY = [1.9, 8.95, 6.4 * 0.62]

function bench(b, x, z) {
  b.group({ at: [x, 0, z] }, () => {
    for (let k = 0; k < 4; k++) b.box(1.7, 0.035, 0.09, { at: [0, 0.44, -0.16 + k * 0.105], color: PALE, is: "wood", edge: 0.008 })
    for (let k = 0; k < 3; k++) b.box(1.7, 0.09, 0.032, { at: [0, 0.58 + k * 0.13, 0.22 + k * 0.03], turn: [0.18, 0, 0], color: PALE, is: "wood", edge: 0.008 })
    for (const side of [-1, 1]) {
      b.tube([[side * 0.7, 0, -0.18], [side * 0.7, 0.4, -0.14], [side * 0.7, 0.42, 0.18], [side * 0.7, 0.92, 0.31]], 0.022, { steps: 16, sides: 6, color: "#23312b", is: "painted" })
      b.tube([[side * 0.7, 0, 0.24], [side * 0.7, 0.42, 0.14]], 0.022, { steps: 4, sides: 6, color: "#23312b", is: "painted" })
    }
  })
}
function lamp(b, x, y, z) {
  b.tube([[x, y - 0.1, z + 0.12], [x, y + 0.05, z - 0.02], [x, y + 0.02, z - 0.16]], 0.014, { steps: 8, sides: 6, color: "#23312b", is: "painted" })
  b.lathe([[0.13, 0], [0.05, 0.1], [0.02, 0.13]], { at: [x, y - 0.1, z - 0.16], sides: 16, color: "#23312b", is: "painted" })
  b.ball(0.055, { detail: 2, at: [x, y - 0.1, z - 0.16], color: "#ffe0a0", glow: 1.6 })
}

// A lamp post with the clock on it, as one thing.
export function post(b) {
  b.lathe([[0.17, 0], [0.17, 0.14], [0.1, 0.22], [0.07, 0.5], [0.055, 0.6], [0.05, 3.35], [0.075, 3.4], [0.05, 3.46]], { sides: 14, color: "#23312b", is: "painted", rough: 0.4 })
  b.group({ at: [0, 3.05, 0] }, () => {
    b.tube([[0, -0.32, 0], [0, 0.1, -0.24], [0, 0.18, -0.62]], 0.02, { steps: 12, sides: 6, color: "#23312b", is: "painted" })
    b.tube([[0, 0.34, 0], [0, 0.34, -0.7]], 0.024, { steps: 2, sides: 6, color: "#23312b", is: "painted" })
    b.ball(0.045, { detail: 2, at: [0, 0.34, -0.72], color: "#23312b", is: "painted" })
    b.tube([[0, 0.34, -0.64], [0, 0.24, -0.64]], 0.018, { steps: 1, sides: 6, color: "#23312b", is: "painted" })
  })
  b.group({ at: [0, 2.92, -0.64], turn: Math.PI / 2 }, () => clock(b, 0.4))
  b.lathe([[0.03, 0], [0.24, -0.05], [0.26, -0.09], [0.05, 0.12], [0.02, 0.16]].toReversed(), { at: [0, 3.62, 0], sides: 20, color: "#23312b", is: "painted" })
  b.ball(0.1, { detail: 2, at: [0, 3.53, 0], color: "#ffe6b4", glow: 1 })
}

// A barrow with four milk churns on it.
export function barrow(b) {
  b.box(1.5, 0.06, 0.8, { at: [0, 0.42, 0], color: PALE, is: "planks", edge: 0.01 })
  for (const z of [-0.36, 0.36]) b.box(2.1, 0.07, 0.06, { at: [0.25, 0.36, z], color: RED, is: "painted", edge: 0.01 })
  for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) b.group({ at: [x, 0.2, z], turn: [Math.PI / 2, 0, 0] }, () => {
    b.lathe([[0.2, -0.025], [0.2, 0.025], [0.17, 0.02], [0.17, -0.02], [0.2, -0.025]], { sides: 24, color: "#2a2d2f", is: "cast" })
    for (let k = 0; k < 6; k++) b.box(0.17, 0.02, 0.025, { at: [Math.cos((k / 6) * 6.283) * 0.085, -0.01, Math.sin((k / 6) * 6.283) * 0.085], turn: (-k / 6) * 6.283, color: RED, is: "painted" })
  })
  for (const [x, z] of [[-0.5, -0.17], [-0.12, 0.16], [0.26, -0.15], [0.56, 0.18]]) {
    b.lathe([[0.001, 0], [0.16, 0], [0.17, 0.03], [0.17, 0.4], [0.15, 0.46], [0.095, 0.53], [0.09, 0.58], [0.12, 0.62], [0.12, 0.66], [0.06, 0.68], [0.05, 0.71], [0.001, 0.72]], { at: [x, 0.45, z], sides: 22, edge: 0.008, color: "#b9bfc0", is: "brushed", metal: 0.45, rough: 0.5 })
    for (const side of [-1, 1]) b.tube([[x, 0.93, z + side * 0.13], [x, 0.99, z + side * 0.2], [x, 0.87, z + side * 0.18]], 0.01, { steps: 8, sides: 5, color: "#aab0b3", is: "polished" })
  }
}

export function platform(b) {
  const [from, to] = HALT
  // Its edge stones, one by one along the curve, and the gravel behind them.
  for (let s = from; s < to; s += 1.5) b.group({ at: onLine(s + 0.75, 1.92), turn: yaw(s + 0.75) }, () => {
    b.box(1.485, 0.2, 0.62, { at: [0, DECK - 0.2, 0], color: ["#aaa291", "#9b9484", "#b4ab98", "#a39b89"][Math.round(s * 5) % 4], is: "dressed", edge: 0.025 })
    b.box(1.5, 0.95, 0.4, { at: [0, DECK - 1.15, 0.06], color: "#7f7868", is: "ashlar", size: 0.5 })
  })
  // At its far end it slopes down to the way beside the rails (at the near one track.js leads up to it).
  b.group({ at: onLine(to + 2.4, 5.4, DECK - 0.72), turn: yaw(to) }, () => b.box(5.2, 0.24, 7.2, { turn: [0, 0, -0.2], color: "#968b78", is: "gravel", size: 0.36, edge: 0.05 }))
  // The fence behind it, of split poles.
  for (let s = from + 1; s < 312; s += 2.6) {
    const [a, c] = [onLine(s, 12.4 + 0.06 * Math.sin(s * 3)), onLine(s + 2.6, 12.4 + 0.06 * Math.sin((s + 2.6) * 3))]
    const long = Math.hypot(c[0] - a[0], c[2] - a[2])
    b.group({ at: [a[0], 0.3, a[2]], turn: -Math.atan2(c[2] - a[2], c[0] - a[0]) }, () => {
      b.cylinder(0.06, 0.07, 1.25, { sides: 7, turn: [0.03 * Math.sin(s * 5), s, 0], color: "#8a7f70", is: "bark", size: 0.5 })
      for (const y of [0.46, 0.92]) b.cylinder(0.034, 0.05, long + 0.3, { sides: 6, at: [-0.15, y + 0.03 * Math.sin(s * 7 + y), 0.05], turn: [0, 0, -Math.PI / 2], color: "#978b7a", is: "bark", size: 0.5 })
    })
  }
  const step = 6
  for (let s = from; s < to; s += step) b.group({ at: onLine(s + step / 2, 0), turn: yaw(s + step / 2) }, () => {
    b.box(step + 0.05, 0.6, 9.4, { at: [0, DECK - 0.62, 6.9], color: "#968b78", is: "gravel", size: 0.36, edge: 0 })
  })
}
// Set down by its place along the line and out from it, `turn` more than the line's own.
export const onDeck = (b, s, off, turn, make) => b.group({ at: onLine(s, off, DECK), turn: yaw(s) + turn }, make)

// A trough hollowed from one log, always full, and the wooden pipe that fills it.
export const SPOUT = [-0.98, 0.93, 0] // where the water leaves the pipe
export function trough(b) {
  for (const x of [-0.95, 0.95]) b.box(0.34, 0.24, 0.72, { at: [x, 0, 0], color: STONE, is: "dressed", edge: 0.04 })
  const log = (r, y, x) => Array.from({ length: 13 }, (_, k) => [x, y - r * Math.sin((k / 12) * Math.PI), r * Math.cos((k / 12) * Math.PI)])
  const ends = [-1.35, -1.34, 1.34, 1.35]
  b.skin(ends.map((x) => log(0.33, 0.6, x)), { fine: 1, color: "#7d6a55", is: "bark", size: 0.8 })
  b.skin([-1.24, 1.24].map((x) => log(0.24, 0.6, x)), { fine: 1, flip: true, color: "#5a4a38", is: "wood" })
  for (const side of [-1, 1]) {
    b.box(2.7, 0.03, 0.1, { at: [0, 0.585, side * 0.285], color: "#a58a68", is: "wood", edge: 0.01 })
    b.box(0.11, 0.3, 0.56, { at: [side * 1.295, 0.31, 0], color: "#a58a68", is: "wood", edge: 0.02 })
  }
  b.box(2.5, 0.01, 0.46, { at: [0, 0.545, 0], color: "#1c3a3a", rough: 0.05, edge: 0 })
  b.cylinder(0.1, 0.12, 1.35, { at: [-1.62, 0, 0], sides: 10, color: "#7d6a55", is: "bark", size: 0.6 })
  b.cone(0.17, 0.14, { at: [-1.62, 1.35, 0], sides: 10, color: DARKER, is: "wood" })
  b.cylinder(0.045, 0.05, 0.62, { at: [-1.6, 0.97, 0], turn: [0, 0, -Math.PI / 2 - 0.06], sides: 10, color: "#8c7455", is: "wood" })
  b.tube([[-0.98, 0.93, 0], [-0.9, 0.9, 0], [-0.86, 0.76, 0], [-0.845, 0.55, 0]], 0.014, { steps: 10, sides: 6, color: "#dcebee", rough: 0.08, glow: 0.05 })
}

// Half a barrel, planted.
export function tub(b) {
  b.lathe([[0.001, 0], [0.27, 0], [0.32, 0.2], [0.34, 0.42], [0.31, 0.42], [0.3, 0.36], [0.001, 0.36]], { sides: 18, color: LARCH, is: "planks", size: 0.6 })
  for (const [y, r] of [[0.09, 0.3], [0.31, 0.335]]) b.lathe([[r, 0], [r + 0.008, 0.005], [r + 0.008, 0.04], [r, 0.045]], { at: [0, y, 0], sides: 24, color: "#2d3133", is: "cast" })
  b.group({ at: [0, 0.62, 0.2], scale: 1 }, () => flowerBox(b, 0.5, false))
}

// Somewhere to wait, with flowers at either end.
export function seat(b) {
  bench(b, 0, 0)
  for (const side of [-1, 1]) b.group({ at: [side * 1.35, 0, 0.05] }, () => tub(b))
}

// Two suitcases and a hat box that somebody has put down.
export function cases(b) {
  const one = (w, h, d, at, turn, color) => b.group({ at, turn }, () => {
    b.box(w, h, d, { color, is: "leather", edge: 0.035 })
    for (const x of [-w * 0.3, w * 0.3]) b.box(0.05, h + 0.012, d + 0.012, { at: [x, -0.003, 0], color: "#3a2417", is: "leather", edge: 0.01 })
    for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) b.ball(0.036, { detail: 1, at: [x, h - 0.03, z], color: BRASSY, is: "polished" })
    b.tube([[-0.1, h, 0], [-0.08, h + 0.05, 0], [0.08, h + 0.05, 0], [0.1, h, 0]], 0.014, { steps: 10, sides: 6, color: "#3a2417", is: "leather" })
  })
  one(0.78, 0.52, 0.24, [0, 0, 0], 0.1, "#8a4f26")
  one(0.6, 0.42, 0.2, [0.16, 0, 0.34], -0.16, "#2f5147")
  b.group({ at: [-0.62, 0, 0.16] }, () => {
    b.cylinder(0.21, 0.21, 0.2, { sides: 28, edge: 0.01, color: "#e4d6b0", is: "card" })
    b.cylinder(0.22, 0.22, 0.06, { at: [0, 0.18, 0], sides: 28, edge: 0.01, color: RED, is: "card" })
  })
}
const BRASSY = "#b9924a"

// Where the paths go: two yellow arrows on a post.
export function signpost(b) {
  b.cylinder(0.05, 0.06, 2.35, { sides: 9, color: "#7d6a55", is: "bark", size: 0.5 })
  const arrow = (words, y, turn) => b.group({ at: [0, y, 0], turn }, () => {
    b.add(new THREE.ExtrudeGeometry(shape([[-0.12, 0], [0.82, 0], [0.95, 0.09], [0.82, 0.18], [-0.12, 0.18]]), { depth: 0.022, bevelEnabled: false }), { at: [0, 0, 0.05], color: "#e8b21f", is: "painted" })
    write(b, words, { size: 0.09, weight: 0.016, deep: 0.006, space: 0.02, align: "left", at: [-0.05, 0.05, 0.074], color: "#1c1a17" })
  })
  arrow("RIVER", 1.95, 0.25)
  arrow("SUMMIT", 1.7, -0.5)
}
