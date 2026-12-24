// The white water lily, and how it opens. Each petal is a curve that leans out and unrolls as it goes;
// `open(share)` works every point of the flower out again, from a shut bud at 0 to the open flower at
// 1, the outer petals first. About two hundred millimetres across, floating at y = 0.
import * as THREE from "three"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u
const ease = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Rings of petals from the outside in. `lean` is how far each stands from upright, shut and open, and
// `roll` how far it bends on its way to the tip (below 0 it curves back in).
const RINGS = [
  { count: 4, long: 0.15, wide: 0.07, lean: [0.42, 1.5], roll: [-0.98, -0.12], cup: 0.2, color: ["#a9bd78", "#dfe5d0"], turn: 1.36 },
  { count: 8, long: 0.168, wide: 0.075, lean: [0.36, 1.4], roll: [-0.86, -0.28], cup: 0.22, color: ["#dfe0ae", "#eceee6"], turn: 0 },
  { count: 8, long: 0.158, wide: 0.069, lean: [0.3, 1.14], roll: [-0.74, -0.2], cup: 0.25, color: ["#e6e0a8", "#eff0ea"], turn: 0.4 },
  { count: 8, long: 0.138, wide: 0.06, lean: [0.24, 0.88], roll: [-0.62, -0.1], cup: 0.28, color: ["#ecdf9c", "#f1f2ea"], turn: 0.1 },
  { count: 7, long: 0.108, wide: 0.046, lean: [0.18, 0.66], roll: [-0.5, -0.05], cup: 0.3, color: ["#f0d988", "#f3f1e0"], turn: 0.3 },
]
const STAMENS = [{ count: 22, long: 0.062, lean: [0.12, 0.78] }, { count: 18, long: 0.054, lean: [0.1, 0.5] }, { count: 14, long: 0.044, lean: [0.06, 0.24] }]

export function createLily() {
  const points = [] // each with the ring it is in, its angle, how far along and across it is
  const corners = []
  const tones = []
  const paint = new THREE.Color()
  const sheet = (part, angle, along, across, colour) => {
    const first = points.length
    for (let row = 0; row <= along; row++) for (let column = 0; column <= across; column++) {
      points.push({ part, angle, u: row / along, s: (column / across) * 2 - 1 })
      tones.push(...colour(row / along, (column / across) * 2 - 1).toArray())
    }
    for (let row = 0; row < along; row++) for (let column = 0; column < across; column++) {
      const a = first + row * (across + 1) + column
      corners.push(a, a + across + 1, a + across + 2, a, a + across + 2, a + 1)
    }
  }
  // Each is dark at its foot, where the next ring stands over it: that is what tells one white petal
  // from another.
  RINGS.forEach((ring, index) => {
    const [foot, face] = ring.color.map((hex) => new THREE.Color(hex))
    for (let petal = 0; petal < ring.count; petal++) {
      const own = Math.sin(petal * 7.3 + index * 2.1)
      sheet({ ...ring, order: index, long: ring.long * (1 + 0.05 * own), from: index < 2 ? -0.004 : 0.012, high: 0.006 + index * 0.004 }, ring.turn + ((petal + 0.09 * own) / ring.count) * TAU, 8, 4, (u, s) => paint.copy(foot).lerp(face, ease(0.05, 0.55, u)).multiplyScalar(mix(0.5, 1, ease(-0.1, 0.72, u)) * (1 - 0.08 * (1 - Math.abs(s))) * (1 + 0.05 * own)).clone())
    }
  })
  STAMENS.forEach((ring, index) => {
    for (let one = 0; one < ring.count; one++) sheet({ ...ring, thin: true, order: 4.5, wide: 0.0075, roll: [-0.1, -0.75], cup: 0, from: 0.014 - index * 0.004, high: 0.02 + index * 0.003 }, index + ((one + 0.2 * Math.sin(one * 5)) / ring.count) * TAU, 4, 1, (u) => paint.set("#e9a51f").lerp(new THREE.Color("#ffd95a"), u).clone())
  })
  const count = points.length
  const geometry = new THREE.BufferGeometry()
  const at = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const facing = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute("position", at)
  geometry.setAttribute("normal", facing)
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(tones, 3))
  // Soft, a little waxy, and thin enough for the sun to come through (build.js has what these say).
  const every = (values) => new THREE.BufferAttribute(new Uint8Array(count * 4).map((_, index) => values[index % 4]), 4)
  geometry.setAttribute("aSurf", every([0, 130, 0, 0]))
  geometry.setAttribute("aTone", every([100, 100, 4 * 33, 0]))
  geometry.setIndex(corners)
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.08, 0), 0.3)

  let shown = -1
  const open = (share) => {
    if (Math.abs(share - shown) < 0.0005) return false
    shown = share
    points.forEach(({ part, angle, u, s }, index) => {
      const o = ease(part.order * 0.11, 0.5 + part.order * 0.11, share)
      const lean = mix(part.lean[0], part.lean[1], o)
      const roll = mix(part.roll[0], part.roll[1], o)
      const end = lean + roll * u
      // Along the bend: out from the middle, and up.
      const out = part.from + (part.long * (Math.cos(lean) - Math.cos(end))) / roll
      const up = part.high + (part.long * (Math.sin(end) - Math.sin(lean))) / roll
      const half = (part.wide / 2) * (part.thin ? 1 - 0.5 * u : Math.sin(Math.PI * (0.13 + 0.855 * u ** 1.02)) ** 0.66)
      const lift = part.cup * half * s * s * mix(2.2, 1, o)
      const [r, y] = [out - Math.cos(end) * lift, up + Math.sin(end) * lift]
      const [c, d] = [Math.cos(angle), Math.sin(angle)]
      at.setXYZ(index, c * r - d * half * s, y, d * r + c * half * s)
      const tip = -2 * part.cup * s
      const [nr, ny] = [-Math.cos(end), Math.sin(end)]
      const long = Math.hypot(1, tip)
      facing.setXYZ(index, (c * nr - d * tip) / long, ny / long, (d * nr + c * tip) / long)
    })
    at.needsUpdate = facing.needsUpdate = true
    return true
  }
  open(0)
  return { geometry, open }
}
