// A ring, seen in two places: standing in a cleft of wet black slate, and lying on a pale stone.
// The ring and its stones are not in this file: what a cut stone does with light is worked out as
// it is drawn (facet/), by the page's own component. This is everything that stands still round it.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. One unit is a
// centimetre. The water in the slate and the top of the pale stone are both at y = 0.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { createNoise } from "./terrain.js"

export const EVERYTHING = 4
// Where each place is, and where the ring is in it.
export const PLACES = { slate: [0, 0, 0], pale: [16, 0, 0] }

const b = createBuilder()

// ---------------------------------------------------------------- the slate
// It splits in sheets: each is broken round its edge in thin layers and lies a hair out of level, so
// each takes the light its own way. Behind the ring they rise in steps; before it they go under.
const noise = createNoise(7)
const random = seeded(29)
const { cos, sin, PI, min, hypot, floor } = Math
const SLATE = { color: "#14191d", is: "frost", size: 1.5, rough: 0.2, bump: 1 }
function sheet([u, v], [wide, deep], top, { thick = 0.12, lean = [0, 0], fine = 260, layers = 5, rough = 0.17, wave = 0.09 } = {}) {
  const seed = random() * 90
  const count = 5 + floor(random() * 3)
  const sides = Array.from({ length: count }, (_, side) => {
    const a = ((side + 0.6 * random()) / count) * 2 * PI
    return [cos(a), sin(a), 0.8 + 0.2 * random()]
  })
  const rim = Array.from({ length: fine }, (_, step) => {
    const [x, z] = [cos((step / fine) * 2 * PI), sin((step / fine) * 2 * PI)]
    const r = min(...sides.map(([cx, cz, far]) => (cx * x + cz * z > 0.05 ? far / (cx * x + cz * z) : 9)))
    const [px, pz] = [x * r * wide, z * r * deep]
    const far = hypot(px, pz)
    const out = 1 + (rough * (noise.layered(px * 1.7 + seed, pz * 1.7, 5) - 0.5)) / far
    return [px * out, pz * out, px / far, pz / far]
  })
  const high = (x, z) => top + lean[0] * x + lean[1] * z + wave * (noise.layered(x * 0.9 + seed, z * 1.5 + 40, 5) - 0.5)
  // Its layers: none as thick as the next, each broken back by its own amount as it goes round.
  const rows = []
  const cuts = [0, ...Array.from({ length: layers - 1 }, (_, layer) => (layer + 0.25 + 0.7 * random()) / layers), 1]
  for (let layer = 0; layer < layers; layer++) {
    for (const end of [0, 1]) {
      rows.push(rim.map(([x, z, ox, oz]) => {
        const out = layer === layers - 1 ? 0 : rough * 2.2 * Math.max(0, noise.layered(x * 1.1 + layer * 17, z * 1.1 + seed, 4) - 0.42) + 0.004 * (layers - layer)
        return [x + ox * out, high(x, z) - thick * (1 - cuts[layer + end]), z + oz * out]
      }))
    }
  }
  // And its split face, one smooth swell from the rim to the middle: how high, and which way it faces.
  const p = new THREE.Vector3()
  const swell = Array.from({ length: 23 }, (_, ring) => {
    const share = 1 - (ring / 22) ** 1.2
    return rim.map(([rx, rz]) => {
      const [x, z] = [rx * share, rz * share]
      return [x, high(x, z), z, ...p.set(high(x - 0.01, z) - high(x + 0.01, z), 0.02, high(x, z - 0.01) - high(x, z + 0.01)).normalize()]
    })
  })
  const [q, face] = [new THREE.Vector3(), new THREE.Vector3()]
  const lay = (rows, dull) => {
    const [position, normal] = [[], []]
    for (let row = 0; row < rows.length - 1; row++) {
      for (let step = 0; step < fine; step++) {
        const next = (step + 1) % fine
        for (const three of [[rows[row][step], rows[row + 1][step], rows[row][next]], [rows[row][next], rows[row + 1][step], rows[row + 1][next]]]) {
          face.crossVectors(p.fromArray(three[1]).sub(q.fromArray(three[0])), new THREE.Vector3().fromArray(three[2]).sub(q)).normalize()
          for (const [x, y, z, nx = face.x, ny = face.y, nz = face.z] of three) {
            position.push(x, y, z)
            normal.push(nx, ny, nz)
          }
        }
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
    b.add(geometry, { at: [u, 0, v], ...SLATE, rough: dull })
  }
  lay(rows, 0.75) // where it broke it is all small flat faces, and dull
  lay(swell, SLATE.rough) // where it split it is wet
}
b.group({ at: PLACES.slate, turn: 0.36 }, () => {
  // Before the ring: awash.
  sheet([0.1, 0.66], [2.3, 0.56], 0.045, { lean: [0.004, -0.05] })
  sheet([3.3, 1.2], [1.5, 0.8], 0.02, { lean: [0.01, -0.03] })
  sheet([-3.2, 0.9], [1.3, 0.6], 0.03, { lean: [0, -0.04] })
  // Behind it: up, a step at a time.
  sheet([0.2, -1.25], [3.0, 1.1], 0.13, { lean: [0.006, -0.02] })
  sheet([-3.9, -1.0], [1.8, 1.0], 0.1, { lean: [0.02, -0.01] })
  sheet([4.1, -1.3], [1.7, 1.2], 0.09, { lean: [-0.02, -0.03] })
  sheet([-1.9, -2.2], [2.2, 1.1], 0.27, { lean: [0.012, -0.03], thick: 0.16 })
  sheet([2.3, -2.6], [2.2, 1.2], 0.25, { lean: [-0.02, -0.02], thick: 0.18 })
  sheet([0.4, -3.7], [3.4, 1.2], 0.46, { lean: [0.01, -0.05], thick: 0.26 })
  sheet([-3.6, -3.9], [2.4, 1.3], 0.62, { lean: [0.03, -0.03], thick: 0.4 })
  sheet([4.2, -4.4], [2.6, 1.4], 0.66, { lean: [-0.03, -0.04], thick: 0.44 })
  sheet([0.2, -5.6], [4.6, 1.5], 0.95, { lean: [0, -0.05], thick: 0.6 })
})
// ---------------------------------------------------------------- the pale stone
// Seen from so near its veins are faint: a strong one would pass for a shadow.
b.box(12, 0.6, 9, { at: [PLACES.pale[0], -0.6, PLACES.pale[2]], color: "#c9ccce", with: "#aab0b5", is: "marble", size: 2.6, rough: 0.62, edge: 0.03 })

export const BUILT = b.geometry()

export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const ASSETS = []
export const AIR = []

export const PANELS = [
  { at: [-2.6, 7.2, -0.2], to: [0, 1.4, 0], size: [3.6, 3.2], color: "#e4eeff", power: 2.8 },
  { at: [-5.6, 3.4, 2.2], to: [0, 1.4, 0], size: [1.5, 5.6], color: "#f1f6ff", power: 4.2 },
  { at: [5.4, 3.0, -1.6], to: [0, 1.4, 0], size: [1.3, 5.6], color: "#e8f1ff", power: 4 },
  { at: [2.4, 4.6, 7.2], to: [0, 1.4, 0], size: [2.2, 2.2], color: "#dbe8ff", power: 2 },
  { at: [-2.2, 3.2, -6.4], to: [0, 1.4, 0], size: [3.2, 1.6], color: "#dfeaff", power: 3 },
  { at: [0, 1.5, 9.5], to: [0, 1.4, 0], size: [9, 3], color: "#cfe0f2", power: 0.3 },
]
// The lamps move and go down with the ride, so they are the ring's own (facet/Jewel.js).
export const LAMPS = []
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.012 }

export const SETTING = {
  sun: 0, ambient: 60, fog: 2, shadow: [5, 12], sunAt: 9, bias: [-0.0003, 0.012], near: 0.03, sunY: 1.1, evenFog: true,
  shadeBox: [-4, -0.5, -4, 4, 2.6, 3], bounce: 1, rim: 0,
  picture: { exposure: 1.1, contrast: 1.08, colour: 1.05, bloom: 0.35, reach: 0.12, corners: 0.7, vignette: 0.16 },
}
