// What the scent is made of, as shapes: a cut lime, fig leaves, wet stones, the flat stone the bottle
// is set down on. Each is made here from numbers and drawn with the stuff of stuff.js. A bottle this
// size stands two metres tall, so a lime is a metre across. Plain geometry, so the tests can load it.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { bedAt } from "./shore.js"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const seeded = (seed) => {
  let state = seed * 7919 + 13
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

// A sheet of `across` by `down` squares, bent as `at(u, v)` says: a place, and `own`, four numbers its
// stuff reads. `round`: its two sides meet.
function sheet(across, down, at, { round = false } = {}) {
  const [points, own, corners] = [[], [], []]
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i <= across; i++) {
      const [x, y, z, ...rest] = at(i / across, j / down)
      points.push(x, y, z)
      own.push(...rest)
      if (i < across && j < down) {
        const a = j * (across + 1) + i
        corners.push(a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1)
      }
    }
  }
  const made = new THREE.BufferGeometry()
  made.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  made.setAttribute("aOwn", new THREE.Float32BufferAttribute(own, 4))
  made.setIndex(corners)
  made.computeVertexNormals()
  if (round) {
    const { normal } = made.attributes
    const [a, b] = [new THREE.Vector3(), new THREE.Vector3()]
    for (let j = 0; j <= down; j++) {
      const [one, two] = [j * (across + 1), j * (across + 1) + across]
      a.fromBufferAttribute(normal, one).add(b.fromBufferAttribute(normal, two)).normalize()
      normal.setXYZ(one, a.x, a.y, a.z)
      normal.setXYZ(two, a.x, a.y, a.z)
    }
  }
  return made
}
const placed = (made, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }) => made.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, "YXZ")), new THREE.Vector3().setScalar(scale)))

// ---------------------------------------------------------------- lime
// Turned about z, a metre across. `own`: for a cut face, where on it and how much light comes through;
// for the peel, where on it and how near one of its ends; and which of the two (1 the face).
const disc = (z, through, face) => sheet(72, 26, (u, v) => {
  const r = Math.min(0.985, v ** 0.8)
  const a = -u * TAU * face
  const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
  // The flesh swells a little, and the pith round it stands back.
  return [x * 0.5, y * 0.5, z + face * (0.035 * (1 - r * r) - 0.007 * smooth(0.86, 0.9, r) * (1 - smooth(0.94, 0.985, r))), x, y, through, 1]
}, { round: true })
const peel = (profile) => sheet(72, profile.length - 1, (u, v) => {
  const [r, z] = profile[Math.round(v * (profile.length - 1))]
  const a = u * TAU
  // Never quite round.
  const lump = 1 + 0.012 * Math.sin(a * 3 + z * 5) + 0.008 * Math.sin(a * 5 - z * 9)
  return [Math.cos(a) * r * lump, Math.sin(a) * r * lump, z, u * 7, z * 4.4, smooth(0.11, 0.02, r), 0]
}, { round: true })
const arc = (from, to, steps, at) => Array.from({ length: steps + 1 }, (_, index) => at(mix(from, to, index / steps)))
// The end of a lime away from its stalk is drawn out to a small nose.
const skin = (angle) => [0.5 * Math.sin(angle), -0.56 * Math.cos(angle) - 0.07 * Math.exp(-((angle / 0.3) ** 2))]
export const slice = () => mergeGeometries([disc(0.09, 1, 1), disc(-0.09, 1, -1), peel(arc(0, 1, 12, (u) => [0.4925 + 0.0095 * Math.sin(u * Math.PI) ** 0.6, mix(-0.09, 0.09, u)]))])
export const cutLime = () => mergeGeometries([disc(0, 0.9, 1), peel(arc(0.0001, Math.PI / 2, 24, skin).map(([r, z], index, all) => (index === all.length - 1 ? [0.4925, 0] : [r, z])))])
export const lime = () => peel([...arc(0.0001, Math.PI - 0.0001, 44, skin)])

// ---------------------------------------------------------------- fig leaf
// Five lobes from the foot of the leaf: which way each points, how long it is, and how broad. The
// ribs that stuff.js draws run down the middle of them.
export const LOBES = [[0, 1, 0.43], [0.83, 0.88, 0.39], [-0.83, 0.88, 0.39], [1.66, 0.6, 0.44], [-1.66, 0.6, 0.44]]
const reach = (a) => {
  // The palm they all share, and each lobe blunt at its end.
  let sum = 0.4 ** 7
  for (const [way, long, broad] of LOBES) sum += (long * Math.max(0, 1 - Math.min(1, Math.abs(a - way) / broad) ** 2.5) ** 0.42) ** 7
  // Notched where the stalk joins, and its edge never quite even.
  return sum ** (1 / 7) * mix(0.2, 1, smooth(0, 0.7, Math.PI - Math.abs(a))) * (1 + 0.010 * Math.sin(a * 23) + 0.008 * Math.sin(a * 61 + 2) + 0.02 * Math.sin(a * 9 + 1))
}
// Its edge, the same way apart all along it, however deep it is cut.
const EDGE = (() => {
  const steps = 4000
  const angles = Array.from({ length: steps + 1 }, (_, index) => (index / steps - 0.5) * TAU * 0.9999)
  const far = [0]
  for (let index = 1; index <= steps; index++) {
    const [a, b] = [angles[index - 1], angles[index]]
    const [r, q] = [reach(a), reach(b)]
    far.push(far[index - 1] + Math.hypot(Math.sin(b) * q - Math.sin(a) * r, Math.cos(b) * q - Math.cos(a) * r))
  }
  return (u) => {
    const want = u * far[steps]
    let index = far.findIndex((value) => value >= want)
    index = Math.max(1, index)
    return mix(angles[index - 1], angles[index], (want - far[index - 1]) / (far[index] - far[index - 1]))
  }
})()
// `fold` lifts each lobe either side of its rib, `droop` lets the ends fall, `through` is how much of
// the sun behind it comes through.
export function figLeaf({ seed = 1, fold = 0.16, droop = 0.3, wave = 0.05, through = 1 } = {}) {
  const from = seeded(seed)() * TAU
  const across = 320
  const ways = Array.from({ length: across + 1 }, (_, index) => EDGE(index / across))
  return sheet(across, 24, (u, v) => {
    const a = ways[Math.round(u * across)]
    const r = reach(a) * v
    const [x, y] = [Math.sin(a) * r, Math.cos(a) * r]
    // How far off the rib of its own lobe it lies.
    let off = 9
    for (const [way] of LOBES) if (Math.abs(a - way) < 1.2) off = Math.min(off, Math.abs(Math.sin(a - way)) * r)
    if (off > 8) off = r * 0.9
    const lift = fold * Math.min(off, 0.4) - droop * r * r + wave * r * (Math.sin(a * 3 + from) + 0.6 * Math.sin(a * 7 + from * 2)) * v
    return [x, y, lift, x * 0.5 + 0.5, y * 0.5 + 0.35, through, 0]
  })
}
// Its stalk: a tapering tube from the foot of the leaf down to where it stands.
export const stalk = (points, thick = 0.028) => {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
  const { tangents, normals, binormals } = curve.computeFrenetFrames(40)
  return sheet(12, 40, (u, v) => {
    const step = Math.round(v * 40)
    const at = curve.getPointAt(v)
    const r = thick * mix(0.8, 1.25, v) * (tangents ? 1 : 0)
    at.addScaledVector(normals[step], Math.cos(u * TAU) * r).addScaledVector(binormals[step], Math.sin(u * TAU) * r)
    return [at.x, at.y, at.z, 0.5, 0.36, 0, 1]
  }, { round: true })
}

// ---------------------------------------------------------------- stones
// Smoothed by water: an egg a little out of true. `own`: its shade, how speckled it is, how far off
// a pale vein runs, and nothing.
export function pebble({ seed = 1, size = [0.4, 0.24, 0.34], shade = 0.4, speckle = 0.5, vein = 0 } = {}) {
  const next = seeded(seed)
  const turns = Array.from({ length: 7 }, () => [new THREE.Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize().multiplyScalar(1.2 + next() * 2), next() * TAU, 0.03 + 0.07 * next()])
  const plane = new THREE.Vector3(next() - 0.5, next() - 0.2, next() - 0.5).normalize()
  const egg = (next() - 0.5) * 0.24
  const at = new THREE.Vector3()
  return sheet(48, 28, (u, v) => {
    const [a, b] = [u * TAU, v * Math.PI]
    at.set(Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a))
    // Under its middle it goes on down into the sand, and is not seen to come in again.
    const out = b < Math.PI / 2 ? (1 + 0.1 * Math.cos(b)) / Math.max(Math.sin(b), 0.001) : 1
    let swell = 1 + egg * at.x
    for (const [way, from, much] of turns) swell += much * Math.sin(at.dot(way) + from)
    const off = vein ? at.dot(plane) - 0.25 + 0.05 * Math.sin(at.x * 5) : 9
    // Flattened above and below, as what has been rolled is.
    return [-at.x * size[0] * swell * out, Math.sign(at.y) * Math.abs(at.y) ** 0.86 * size[1] * swell, at.z * size[2] * swell * out, shade, speckle, off, 0]
  }, { round: true })
}
// A broad stone, flat on top, for the bottle: `top` metres over the water, worn round its rim.
export function slab({ top, wide = 2.1, deep = 1.55, seed = 3 }) {
  const next = seeded(seed)
  const from = [next() * TAU, next() * TAU, next() * TAU]
  const rim = (a) => 1 + 0.05 * Math.sin(a * 2 + from[0]) + 0.035 * Math.sin(a * 3 + from[1]) + 0.014 * Math.sin(a * 7 + from[2])
  return sheet(128, 42, (u, v) => {
    const a = u * TAU
    // Out over the top, round the edge, and down into the sand.
    const flat = 0.62
    const s = Math.min(1, v / flat)
    const round = Math.max(0, (v - flat) / (1 - flat))
    const out = v <= flat ? 0.9 * s : 0.9 + 0.1 * Math.sin(Math.min(1, round * 1.9) * (Math.PI / 2)) + 0.06 * smooth(0.5, 1, round)
    const y = v <= flat ? 0 : -0.17 * (1 - Math.cos(Math.min(1, round * 1.9) * (Math.PI / 2))) - 0.75 * Math.max(0, round - 0.5)
    const [x, z] = [Math.cos(a) * wide * rim(a) * out, Math.sin(a) * deep * rim(a) * out]
    const worn = 0.014 * Math.sin(x * 2.3 + from[0]) * Math.sin(z * 3.1 + from[1]) * smooth(0.55, 0.85, out)
    return [x, top + y + worn, z, 0.7, 0.6, 0.46 * x + 0.89 * z - 0.62 + 0.05 * Math.sin(x * 2.7) + 0.02 * Math.sin(x * 9), 1]
  }, { round: true })
}

// ---------------------------------------------------------------- where each thing stands
export const STONES = [
  // Among what it smells of.
  { at: [8.5, 0.06, -0.5], turn: 0.5, seed: 4, size: [0.56, 0.31, 0.42], shade: 0.42, speckle: 0.45, vein: 0.8 },
  { at: [8.95, 0.0, 0.35], turn: -0.4, seed: 9, size: [0.3, 0.17, 0.24], shade: 0.72, speckle: 0.8 },
  { at: [6.4, -0.02, -0.6], turn: 1.2, seed: 12, size: [0.46, 0.25, 0.38], shade: 0.5, speckle: 0.7 },
  { at: [9.75, 0, -1.15], turn: 0.2, seed: 15, size: [0.56, 0.3, 0.44], shade: 0.4, speckle: 0.6 },
  // Off to either side of the bottle in the water.
  { at: [3.33, 0.0, -2.3], turn: 0.3, seed: 7, size: [0.62, 0.32, 0.5], shade: 0.4, speckle: 0.5, vein: 0.9 },
  { at: [-4.5, -0.06, -3.7], turn: 1.1, seed: 18, size: [0.34, 0.19, 0.28], shade: 0.66, speckle: 0.8 },
  { at: [-3.5, 0.0, -2.9], turn: -0.5, seed: 24, size: [0.66, 0.32, 0.5], shade: 0.46, speckle: 0.6 },
  // Round the flat stone.
  { at: [16.1, -0.02, -1.9], turn: 0.7, seed: 27, size: [0.48, 0.26, 0.4], shade: 0.46, speckle: 0.6 },
  { at: [22.0, 0.0, -2.2], turn: -0.7, seed: 30, size: [0.6, 0.31, 0.46], shade: 0.4, speckle: 0.5, vein: 0.8 },
  { at: [21.3, -0.08, 0.7], turn: 0.4, seed: 33, size: [0.24, 0.13, 0.19], shade: 0.74, speckle: 0.8 },
]
export const SLAB = { at: [18.9, 0, -0.2], top: 0.32, wide: 2.1, deep: 1.6 }
export const LIMES = [
  { shape: slice, at: [7.86, 0.36, 0.05], turn: [-0.3, -0.36, 0.4] },
  { shape: cutLime, at: [6.5, 0.27, 1.7], turn: [-0.36, 0.5, 0.9] },
  { shape: lime, at: [6.95, 0.26, -1.1], turn: [-0.2, 3.95, 0] },
]
export const LEAVES = [
  { at: [9.74, 0.44, -0.55], turn: [0.3, -0.42, 0.1], scale: 1.08, seed: 2, fold: 0.24, droop: 0.26, stem: [[9.74, 0.44, -0.55], [9.77, 0.2, -0.52], [9.8, -0.3, -0.42]] },
  { at: [10.52, 0.22, -1.5], turn: [0.24, -0.1, -0.62], scale: 0.76, seed: 5, fold: 0.26, droop: 0.3, through: 0.6, stem: [[10.52, 0.22, -1.5], [10.46, 0.02, -1.54], [10.4, -0.35, -1.55]] },
]
// Rings go out from whatever stands in the water: x, z, how wide it is, how much it stirs it. Two
// lists, for the bottle in the water and on the stone: the lime and the leaves are in both, since the
// visitor is among them when the one gives way to the other.
const round = (index, much) => {
  const { at, size } = STONES[index]
  return [at[0], at[2], (size[0] + size[2]) / 2, much]
}
const amongst = [...[0, 1, 2, 3].map((index) => round(index, 0.008)), [7.86, 0.1, 0.36, 0.014], [6.5, 1.55, 0.42, 0.014], [6.95, -1.1, 0.42, 0.01]]
export const STIRS = {
  water: [[0, 0, 0.6, 0.05], ...[4, 5, 6].map((index) => round(index, 0.016)), ...amongst],
  stone: [[SLAB.at[0], SLAB.at[2], 1.9, 0.012], ...[7, 8, 9].map((index) => round(index, 0.012)), ...amongst],
}

export const stones = () => mergeGeometries([...STONES.map(({ at, turn, ...rest }) => placed(pebble(rest), { at: [at[0], at[1] - Math.max(0, bedAt(at[0], at[2]) - 0.2) * 0.6, at[2]], turn: [0, turn, 0] })), placed(slab(SLAB), { at: SLAB.at })])
export const limes = () => mergeGeometries(LIMES.map(({ shape, ...rest }) => placed(shape(), rest)))
export const leaves = () => mergeGeometries(LEAVES.flatMap(({ stem, at, turn, scale, ...rest }) => [placed(figLeaf(rest), { at, turn, scale }), ...(stem ? [stalk(stem)] : [])]))

// Beads of dew on whatever side of them is seen from the shore: a matrix for each.
export function dewOn(geometry, count) {
  const next = seeded(6)
  const { position, normal, aOwn } = geometry.attributes
  const corners = geometry.index.array
  const [a, b, c, at, up] = Array.from({ length: 5 }, () => new THREE.Vector3())
  // As many to a square metre everywhere, whatever the size of the triangles there.
  const areas = new Float32Array(corners.length / 3)
  let sum = 0
  for (let index = 0; index < areas.length; index++) {
    a.fromBufferAttribute(position, corners[index * 3])
    b.fromBufferAttribute(position, corners[index * 3 + 1])
    c.fromBufferAttribute(position, corners[index * 3 + 2])
    // None on the stalks.
    if (aOwn.getW(corners[index * 3]) < 0.5) sum += b.sub(a).cross(c.sub(a)).length()
    areas[index] = sum
  }
  return Array.from({ length: count }, () => {
    const pick = next() * sum
    let [low, high] = [0, areas.length - 1]
    while (low < high) {
      const middle = (low + high) >> 1
      if (areas[middle] < pick) low = middle + 1
      else high = middle
    }
    at.fromBufferAttribute(position, corners[low * 3])
    up.fromBufferAttribute(normal, corners[low * 3])
    if (up.z + up.y * 0.8 < 0) up.negate()
    const size = 0.006 + 0.024 * next() ** 3
    return new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up.normalize()), new THREE.Vector3(size, size * 0.52, size))
  })
}
