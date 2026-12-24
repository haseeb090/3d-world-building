// What lies on the slate round the carton: cushions of living moss, and a spill of dry tea, of whichever
// blend is on show. Plain geometry, made from the same numbers on every load.
import * as THREE from "three"
import { LEAF, twisted } from "./board.js"
import { createBuilder, seeded } from "./build.js"

// One shoot of moss: seven thin leaves round a tip, dark in the heart and pale where they end.
function shoot() {
  const points = []
  const normals = []
  const colours = []
  const [deep, tip] = [new THREE.Color("#152008"), new THREE.Color("#8aa53a")]
  for (let k = 0; k < 7; k++) {
    const inner = k > 4
    const a = inner ? k * Math.PI + 0.6 : (k / 5) * Math.PI * 2
    const [long, rise, wide] = inner ? [0.019, 0.030, 0.0042] : [0.030, 0.017, 0.0052]
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const at = (out, up, side) => [c * out - s * side, up, s * out + c * side]
    const [root, left, right, end] = [at(0.001, 0, 0), at(long * 0.45, rise * 0.72, wide), at(long * 0.45, rise * 0.72, -wide), at(long, rise, 0)]
    for (const [corner, pale] of [[root, 0], [left, 0.45], [right, 0.45], [left, 0.45], [end, 1], [right, 0.45]]) {
      points.push(...corner)
      normals.push(...new THREE.Vector3(c * 0.5, 1, s * 0.5).normalize().toArray())
      const colour = deep.clone().lerp(tip, pale)
      colours.push(colour.r, colour.g, colour.b)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  // Built as a thing that may move, which also has it seen from both its sides.
  const b = createBuilder({ sway: true })
  b.add(geometry, { colours, sways: new Array(points.length / 3).fill(0), through: 0.8, rough: 0.72 })
  return b.geometry()
}

// Moss, as it grows on wet stone: small round cushions crowded together, thinning at the edge.
// `banks`: [x, z, how far it reaches along x, along z, the height of its largest cushion].
export function moss(banks) {
  const random = seeded(41)
  const mounds = banks.flatMap(([x, z, wide, deep, high]) => Array.from({ length: Math.round(150 * wide * deep) + 6 }, (_, k) => {
    const [a, far] = [k * 2.399, Math.sqrt((k + 0.5) / (150 * wide * deep + 6))]
    const size = (0.55 + 0.45 * random()) * (1 - 0.55 * far * far)
    return { x: x + Math.cos(a) * far * wide + 0.04 * (random() - 0.5), z: z + Math.sin(a) * far * deep + 0.04 * (random() - 0.5), r: high * 0.95 * size, h: high * size }
  }))
  const turned = new THREE.Quaternion()
  const [up, out, spun, euler] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Euler()]
  const tints = ["#ffffff", "#dfeab0", "#a9c07c", "#f3e59a", "#8fae6a", "#c9d98e"]
  const spots = []
  for (const mound of mounds) {
    const many = Math.round((mound.r / 0.0125) ** 2 * 1.15)
    for (let k = 0; k < many; k++) {
      const [a, tip] = [k * 2.399, Math.sqrt((k + 0.5) / many) * 1.52]
      out.set(Math.sin(tip) * Math.cos(a) / mound.r, Math.cos(tip) / mound.h, Math.sin(tip) * Math.sin(a) / mound.r).normalize()
      const at = [mound.x + mound.r * Math.sin(tip) * Math.cos(a), mound.h * Math.cos(tip), mound.z + mound.r * Math.sin(tip) * Math.sin(a)]
      // Not where another cushion has grown over it.
      if (mounds.some((other) => other !== mound && ((at[0] - other.x) / other.r) ** 2 + ((at[2] - other.z) / other.r) ** 2 + (at[1] / other.h) ** 2 < 0.93)) continue
      turned.setFromUnitVectors(up, out).multiply(spun.setFromAxisAngle(up, random() * 6.283))
      euler.setFromQuaternion(turned)
      spots.push({ at, turn: [euler.x, euler.y, euler.z], scale: 0.75 + 0.55 * random(), tint: tints[Math.floor(random() * tints.length)] })
    }
  }
  // What they grow out of, dark, so no stone shows between them.
  const b = createBuilder()
  for (const { x, z, r, h } of mounds) b.ball(1, { at: [x, 0, z], scale: [r * 0.97, h * 0.96, r * 0.97], detail: 2, color: "#0d1406", rough: 1 })
  return { shoots: { geometry: shoot(), spots, shadow: false }, bed: b.geometry() }
}

// A spill of dry tea, about its own middle: heaped there, single leaves further out.
const BLENDS = {
  // Long, dark and twisted.
  oolong: { many: 74, long: [0.15, 0.27], wide: [0.020, 0.030], twist: [2, 4], bend: 0.22, colours: LEAF },
  // Small, green, curled on themselves.
  jasmine: { many: 96, long: [0.10, 0.17], wide: [0.017, 0.026], twist: [1.5, 3], bend: 0.5, colours: ["#4d5b2c", "#39461f", "#66733a", "#2d3a1b", "#8a8f55", "#46562b"] },
  // Short and wiry, with golden tips.
  breakfast: { many: 118, long: [0.07, 0.14], wide: [0.013, 0.020], twist: [2, 5], bend: 0.3, colours: ["#241711", "#1a1210", "#33201a", "#120d0c", "#a8752f", "#2a1b15"] },
}
export function spill(blend, seed = 7) {
  const { many, long, wide, twist, bend, colours } = BLENDS[blend]
  const random = seeded(seed)
  const between = ([a, b]) => a + (b - a) * random()
  const b = createBuilder()
  for (let k = 0; k < many; k++) {
    const far = 0.05 + 0.44 * (k / many) ** 1.7 * (0.7 + 0.6 * random())
    const a = k * 2.399 + random()
    const heap = 0.062 * Math.exp(-((far / 0.15) ** 2))
    const size = between(wide)
    twisted(b, {
      at: [Math.cos(a) * far * 1.25, heap * (0.25 + 0.75 * random()) + size * 0.55, Math.sin(a) * far * 0.8],
      turn: [(random() - 0.5) * 0.5 * (heap > 0.02 ? 1 : 0.2), random() * Math.PI * 2, (random() - 0.5) * 0.4 * (heap > 0.02 ? 1 : 0.2)],
      long: between(long), wide: size, twist: between(twist), bend: (random() - 0.35) * bend, seed: k + 3, color: colours[Math.floor(random() * colours.length)], rough: 0.4,
    })
  }
  return b.geometry()
}
