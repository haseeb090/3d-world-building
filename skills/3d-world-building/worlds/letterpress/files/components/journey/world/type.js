// The poster as its printer lays it out, in metres from the middle of the sheet, y up. Everything
// is about eight times life. The same letters are cut in wood for the forme (world.js), coated with
// ink and printed on the sheet (Press.js): change a line here and all three follow.
import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { LEAD, WOOD } from "./glyphs.js"

export const SHEET = { wide: 3.2, high: 4.3, thick: 0.009 }
export const HIGH = 0.19 // how tall type stands
export const HEAD = 0.42 // the sheet's middle lies this far from the bed's, toward the reader
const LEFT = -1.36
const WIDE = 2.72
const CAP = 583 // the heavy face's capitals, in thousandths

// A line filled to the full width, each letter on a block of its own: where it stands, how wide its
// block is, and its scale across and up.
function filled(face, words, y, tall = 1, { space = 150, closer = {} } = {}) {
  const gaps = [...words].map((letter, index) => (face[letter]?.[0] ?? space) + (closer[words.slice(index, index + 2)] || 0))
  const by = WIDE / (gaps.reduce((sum, gap) => sum + gap, 0) - 34)
  let x = LEFT - 17 * by
  return [...words].map((letter, index) => {
    const at = { letter, d: face[letter]?.[1], x, y, wide: gaps[index] * by, across: by, up: by * tall }
    x += at.wide
    return at
  })
}
const TALL = 1.6 // poster letters are taller than the page's: wood was cut to fill a sheet
const capital = (line) => CAP * line[0].up
const GAP = 0.076
const pressure = filled(WOOD, "PRESSURE", -1.53, TALL)
const ink = filled(WOOD, "INK &", pressure[0].y + capital(pressure) + GAP, TALL)
const paper = filled(WOOD, "PAPER", ink[0].y + capital(ink) + GAP, TALL, { closer: { PA: -46 } })
export const LINES = [paper, ink, pressure].map((letters) => ({ letters, y: letters[0].y, high: capital(letters) }))

// Brass rules, [middle x, middle y, wide, high], a line of lead type outside each pair of them, and
// the block that is printed first, in blue.
const top = LINES[0].y + LINES[0].high
export const RULES = [[0, top + 0.085, WIDE, 0.045], [0, top + 0.133, WIDE, 0.013], [0, -1.582, WIDE, 0.013], [0, -1.63, WIDE, 0.045]]
export const SMALL = [filled(LEAD, "set in maple & lead", top + 0.235), filled(LEAD, "one colour at a time", -1.905)]
export const DISC = { x: 0.24, y: 0.95, radius: 1 }

// An outline as three.js shapes (its holes put in the piece they are in), moved and scaled.
export function shapesOf({ d, x, y, across, up }) {
  const loops = d.split("M").slice(1).map((loop) => {
    const path = new THREE.Path()
    for (const [, kind, numbers] of `M${loop}`.matchAll(/([MLQ])([-\d ]+)/g)) {
      const n = numbers.trim().split(" ").map(Number).map((value, index) => (index % 2 ? y + value * up : x + value * across))
      if (kind === "M") path.moveTo(n[0], n[1])
      else if (kind === "L") path.lineTo(n[0], n[1])
      else path.quadraticCurveTo(n[0], n[1], n[2], n[3])
    }
    return path
  })
  // Fonts do not agree which way round a hole runs, so what is a hole is told by what it lies in.
  const around = loops.map((path) => path.getPoints(6))
  const inside = ({ x: a, y: b }, ring) => ring.reduce((odd, p, index) => {
    const q = ring[(index + ring.length - 1) % ring.length]
    return p.y > b !== q.y > b && a < ((q.x - p.x) * (b - p.y)) / (q.y - p.y) + p.x ? !odd : odd
  }, false)
  const home = around.map(([point], index) => around.findIndex((ring, other) => other !== index && inside(point, ring)))
  const shapes = loops.map((path, index) => (home[index] < 0 ? Object.assign(new THREE.Shape(), { curves: path.curves }) : null))
  loops.forEach((path, index) => shapes[home[index]]?.holes.push(path))
  return shapes.filter(Boolean)
}

// A letter standing `deep` off its block, its rim eased by `edge`, faces flat to the light. It
// stands along +z and is cut head down, so that lying in the forme (`cut`, below) it reads backwards.
export function letterSolid(placed, deep, edge, fine = 8) {
  const built = toCreasedNormals(new THREE.ExtrudeGeometry(shapesOf({ ...placed, y: -placed.y, up: -placed.up }), { depth: deep - edge, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2, curveSegments: fine }), 0.62)
  const { position, normal } = built.attributes
  for (let at = 0; at < position.count; at += 3) {
    if (Math.abs(position.getZ(at) - position.getZ(at + 1)) + Math.abs(position.getZ(at) - position.getZ(at + 2)) < 1e-7) for (let k = 0; k < 3; k++) normal.setXYZ(at + k, 0, 0, Math.sign(position.getZ(at)) || -1)
  }
  return built
}

// How a letter is laid in the forme: face up, the head of the poster toward the reader. A point
// (x, y) of the poster is at (x, y + HEAD).
export const cut = (height) => ({ at: [0, height, HEAD], turn: [-Math.PI / 2, 0, 0] })
