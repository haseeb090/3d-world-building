// The sculpture, as plain geometry: each piece is rows of points with a skin drawn over them, and a
// colour for every point of it, because a bronze is dark where it is left alone and gold where it is
// touched. world.js sets the bronze and the stone on their plinths; Works.js hangs the blades.
import * as THREE from "three"
import { seeded, skinned } from "./build.js"

const TAU = Math.PI * 2
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// A soft wandering value, the same on every load.
function wander(seed) {
  const random = seeded(seed)
  const waves = Array.from({ length: 9 }, (_, order) => [0, 1, 2].map(() => (random() - 0.5) * (5 + order * 4)).concat(random() * TAU, 1 / (1 + order * 0.55)))
  return (x, y, z) => waves.reduce((sum, [a, b, c, d, much]) => sum + Math.sin(a * x + b * y + c * z + d) * much, 0) / 3
}
// Colours for every point of a geometry: `pick(point, uv, index)` gives [colour, colour, how much of the second].
function coloured(geometry, pick) {
  const { position, uv } = geometry.attributes
  const colours = new Float32Array(position.count * 3)
  const [one, two] = [new THREE.Color(), new THREE.Color()]
  const point = new THREE.Vector3()
  for (let index = 0; index < position.count; index++) {
    const [a, b, much] = pick(point.fromBufferAttribute(position, index), [uv.getX(index), uv.getY(index)], index)
    one.set(a).lerp(two.set(b), much).toArray(colours, index * 3)
  }
  return { geometry, colours }
}

// The bronze: two leaves of one bud, come apart. The tall one leans its tip over the other, both turn
// a little as they rise, and between them stands a hollow the shape of a flame.
export function leaves() {
  const rub = wander(5)
  return [
    { high: 1.56, way: 0, wide: 0.2, out: 0.2, lean: 0.17, turn: 0.95 },
    { high: 1.14, way: Math.PI + 0.25, wide: 0.17, out: 0.19, lean: 0.03, turn: 0.8 },
  ].map(({ high, way, wide, out, lean, turn }) => {
    const ROWS = 44
    const ROUND = 28
    const rows = Array.from({ length: ROWS + 1 }, (_, row) => {
      const u = row / ROWS
      const half = 0.05 * (1 - u) ** 3 + wide * Math.sin(Math.PI * Math.min(1, 0.02 + 0.98 * u) ** 0.8) ** 0.86 + 0.004
      const from = 0.055 + out * Math.sin(Math.PI * u ** 0.86) - lean * u * u
      const deep = 0.018 + 0.05 * (1 - u) ** 1.6
      const facing = way + turn * u
      return Array.from({ length: ROUND }, (_, column) => {
        const s = (column / ROUND) * TAU
        const aside = half * Math.cos(s)
        // Hollowed toward the other leaf, and thinning out to an edge on each side.
        const off = from - (aside * aside) / 0.34 + deep * Math.sin(s) * Math.abs(Math.sin(s)) ** 0.35
        return [Math.cos(facing) * off - Math.sin(facing) * aside, high * u, Math.sin(facing) * off + Math.cos(facing) * aside]
      })
    })
    return coloured(skinned(rows, { closed: true, caps: true, fine: [2, 2] }), ({ x, y, z }, [u, v]) => {
      const rough = rub(x * 3, y * 3, z * 3)
      const edge = Math.abs(Math.cos(v * TAU))
      // Gold where hands have been: along the edges, over the tips, and nowhere evenly.
      const worn = Math.max(smooth(0.93 - 0.05 * rough - 0.05 * u, 0.995, edge), smooth(0.9 + 0.04 * rough, 0.99, u))
      const inside = v > 0.5 // the hollow side, which the hand reaches less
      return [inside ? "#4b4630" : rough > 0.3 ? "#7a5530" : "#543a25", "#eab04a", worn]
    })
  })
}

// The stone: it stands on its broad end like the head of an axe, and is worn through near the top.
// Left as the chisel left it at the foot, smoother the higher it goes, and one crisp edge winds round
// the hollow from the front of it to the back.
export function hollowed() {
  const ROWS = 104
  const ROUND = 48
  const hewn = wander(11)
  const rows = Array.from({ length: ROWS + 1 }, (_, row) => {
    const p = -Math.PI / 2 + (row / ROWS) * TAU // from the foot, up and round, and back to it
    const [c, s] = [Math.cos(p), Math.sin(p)]
    const low = Math.max(0, -s) ** 1.4
    const outward = 0.15 + 0.4 * low + 0.05 * Math.max(0, -c) - 0.03 * Math.max(0, s)
    const inward = 0.1 + 0.03 * low + 0.03 * Math.max(0, c) * (1 - low)
    const deep = 0.15 + 0.11 * low - 0.03 * Math.max(0, s) + 0.02 * c
    const middle = [(0.27 - 0.05 * s) * c + 0.07 * s, 0.79 + 0.31 * s, 0.05 * Math.sin(p * 2 + 0.6)]
    const ridge = Math.PI * (0.55 + 0.34 * Math.sin(p + 0.9))
    return Array.from({ length: ROUND }, (_, column) => {
      const a = (column / ROUND) * TAU
      const apart = Math.atan2(Math.sin(a - ridge), Math.cos(a - ridge))
      const arris = 1 + 0.16 * Math.exp(-Math.abs(apart) / 0.26)
      const [r, d] = [Math.cos(a) * (Math.cos(a) > 0 ? outward : inward) * arris, Math.sin(a) * deep * arris]
      let [x, y, z] = [middle[0] + c * r, middle[1] + s * r, middle[2] + d]
      const cut = hewn(x * 6, y * 7, z * 6)
      const chip = (Math.round(cut * 3) / 3) * 0.018 * smooth(0.5, 0.16, y + cut * 0.07)
      x += c * Math.cos(a) * chip
      z += Math.sin(a) * chip
      return [x, Math.max(y, 0.003 * cut), z]
    })
  })
  return coloured(skinned(rows, { closed: true, fine: [1, 2] }), ({ x, y, z }) => ["#ebe3d2", "#b7a88c", 0.85 * smooth(0.56, 0.12, y + 0.12 * hewn(x * 6, y * 5, z * 6)) + 0.16 * Math.max(0, hewn(x * 2.2, y * 1.6, z * 2.2))])
}

// One of the blades that hang: long and thin as a willow leaf, its ends turned up, of silk drawn
// over a frame, so that the sun on its back shows through. It hangs from its middle.
export function blade() {
  const LONG = 64
  const rows = Array.from({ length: LONG + 1 }, (_, row) => {
    const u = (row / LONG) * 2 - 1
    const half = 0.115 * Math.max(0, 1 - Math.abs(u) ** 2.2) ** 0.85 + 0.0015
    const [x, y, z] = [0.86 * u, 0.2 * u * u + 0.05 * u * u * u, 0.05 * Math.sin(u * 2.6)]
    return [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((s) => [x, y + 0.34 * half * s * s, z + half * s])
  })
  const geometry = skinned(rows, { thick: 0.0045, fine: [1, 2] })
  const { normal } = geometry.attributes
  return coloured(geometry, (_, __, index) => ["#cc2a0c", "#d8330e", normal.getY(index) < 0 ? 1 : 0])
}
