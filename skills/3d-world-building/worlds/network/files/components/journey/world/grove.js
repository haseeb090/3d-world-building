// Where everything in the forest stands: its trees, the hub, and the one route a message takes.
// Plain data in metres: y is up, and the visitor walks toward -z.
import * as THREE from "three"
import { seeded } from "./build.js"
import { bundle, filled } from "./fibre.js"

const TAU = Math.PI * 2

// ---------------------------------------------------------------- the hub
// A lantern as tall as a child, at the fork of a tree: strands come in through the plate below,
// each in a ferrule of its own, and leave by three ports above. It leans back a little, so that a
// visitor sees up under it.
export const HUB = { at: [1.75, 2.35, -10.6], turn: [-0.2, 0.25, -0.05], under: -0.72, over: 0.74 }
const set = new THREE.Matrix4().compose(new THREE.Vector3(...HUB.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...HUB.turn, "YXZ")), new THREE.Vector3(1, 1, 1))
export const inHub = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(set).toArray()
const wayInHub = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(set).toArray()

// Points in rings: one in the middle, six round it, twelve round those.
const rings = (count, step) => [[0, 0], ...Array.from({ length: count }, (_, ring) => Array.from({ length: 6 * (ring + 1) }, (_, index) => {
  const a = (index / (6 * (ring + 1))) * TAU + ring * 0.26
  return [Math.cos(a) * step * (ring + 1), Math.sin(a) * step * (ring + 1)]
})).flat()]
export const FERRULES = rings(5, 0.076)
// The three ports, each tipped outward: where its middle is, in the hub's own space, and how far out
// and up from the hub the bough that leaves by it goes.
export const PORTS = [[0.6, 1.35, 1.75], [2.7, 1.55, 2.45], [4.8, 1.2, 2.3]].map(([round, out, up]) => ({ at: [Math.cos(round) * 0.27, HUB.over, Math.sin(round) * 0.27], round, lean: 0.5, out, up }))
export const PORT = rings(3, 0.048)
const portPoint = ({ at, round, lean }, x, y, z) => {
  // Its own upright is tipped outward by `lean`, away from the middle of the hub.
  const tipped = new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(Math.sin(round), 0, -Math.cos(round)), -lean)
  return tipped.add(new THREE.Vector3(...at))
}

// ---------------------------------------------------------------- the trees
// A tree is three bundles that share a trunk, drawn in to a waist at its fork, and part there, each
// going out into a fan.
export const waist = (radius) => radius * 0.56
const trunkOf = ({ at: [x, z], fork = 3.4, seed = 1, lean = [0, 0] }) => {
  const wave = seeded(seed * 97 + 5)() * TAU
  return Array.from({ length: 6 }, (_, step) => {
    const u = step / 5
    return [x + lean[0] * u * u + Math.sin(u * 3.1 + wave) * 0.09, -0.5 + (fork + 0.5) * u, z + lean[1] * u * u + Math.cos(u * 2.7 + wave) * 0.09]
  })
}
// Where a tree forks, and which way its trunk goes there: a cuff is put on it (world.js).
export const forkOf = (one) => {
  const trunk = trunkOf(one)
  return { at: trunk[5], way: new THREE.Vector3(...trunk[5]).sub(new THREE.Vector3(...trunk[4])).normalize().toArray() }
}
function tree({ fork = 3.4, radius = 0.24, strands = 96, strand = 0.0095, pace = 0.2, seed = 1, reach = 0.9, rise = 0.75, fan = 0.85, cap = 1.75, droop = 0.18, each = 3, open = [], lamp = 0.022, twist, shared, ...rest }) {
  const random = seeded(seed * 97 + 5)
  const wave = random() * TAU
  const trunk = trunkOf({ ...rest, fork, seed })
  const top = trunk[5]
  const of = Math.round((strands / 7) * (shared ? 1.5 : 1))
  const seats = Array.from({ length: of }, (_, seat) => seat).filter((seat) => !shared || !ROUTES(seat))
  return [0, 1, 2].map((head) => {
    const round = wave + (head / 3) * TAU + (random() - 0.5) * 0.7
    const [out, up] = [reach * (0.75 + 0.5 * random()), rise * (0.7 + 0.7 * random())]
    const point = (u, h) => [top[0] + Math.cos(round) * out * u, top[1] + up * h, top[2] + Math.sin(round) * out * u]
    return bundle({
      points: [...trunk, point(0.32, 0.5), point(0.95, 1.05)], radius, strand, pace, twist: twist || 0.4 + wave * 0.05, seed: seed * 31 + head,
      // Two cords of the trunk go to each head, and a third part of the one in the middle.
      places: [...[1, 2].flatMap((cord) => seats.map((seat) => [head * 2 + cord, seat])), ...seats.filter((_, nth) => nth % 3 === head).map((seat) => [0, seat])], of,
      open: [...open, [fork + 0.5, -0.44, 0.42]], stray: 0.05,
      gather: { at: fork + 0.55, radius: 0.085, over: 0.7 }, fan: { radius: fan * (0.85 + 0.3 * random()), cap, droop: droop * (0.8 + 0.4 * random()), each, lamp },
    })
  })
}

// The near ones are placed by hand, to leave the way through clear and stand well in each view.
export const NEAR = [
  { at: [1.9, 4.75], fork: 4.1, radius: 0.3, strands: 182, pace: 0.07, twist: 0.9, seed: 3, open: [[2.3, 0.95, 0.72]], lean: [0.25, 0.1], reach: 1.1, shared: true },
  { at: [-5.4, 3.4], fork: 3.6, radius: 0.27, strands: 120, pace: 0.16, seed: 11, lean: [-0.4, 0] },
  { at: [-4.2, -1.6], fork: 3.9, radius: 0.24, strands: 120, pace: 0.16, seed: 33, lean: [-0.5, 0.1] },
  { at: [3.3, -1.6], fork: 4.2, radius: 0.25, strands: 120, pace: 0.16, seed: 37, lean: [0.2, 0.2] },
  { at: [2.3, -16.2], fork: 3.6, radius: 0.24, strands: 102, pace: 0.18, seed: 43, lean: [-0.2, 0] },
  { at: [5.2, 1.4], fork: 3.3, radius: 0.27, strands: 120, pace: 0.16, seed: 5, lean: [0.3, -0.2] },
  { at: [-5.2, -6.2], fork: 3.3, radius: 0.24, strands: 120, pace: 0.16, seed: 8, lean: [-0.3, -0.2] },
  { at: [4.5, -4.8], fork: 3.7, radius: 0.27, strands: 120, pace: 0.16, seed: 21, lean: [0.35, 0] },
  { at: [-4.9, -10.2], fork: 3.5, radius: 0.25, strands: 102, pace: 0.18, seed: 13 },
  { at: [5.6, -11.4], fork: 3.9, radius: 0.26, strands: 102, pace: 0.18, seed: 17 },
  { at: [-3.2, -14.4], fork: 3.4, radius: 0.24, strands: 102, pace: 0.18, seed: 19 },
  { at: [6.9, -17.2], fork: 3.7, radius: 0.25, strands: 102, pace: 0.18, seed: 23 },
]
// ---------------------------------------------------------------- the route
// Up inside the first tree, where every third seat of the trunk is kept for it; out along a bough of
// its own at the height of the eyes, down into the haze and up again into the hub.
const ROUTES = (seat) => seat % 3 === 2
const below = (metres) => inHub(0, HUB.under - metres, 0)
export const ROUTE = [
  ...trunkOf(NEAR[0]).slice(0, 4), [1.86, 2.78, 4.36], [1.82, 2.82, 3.4], [1.76, 2.58, 2.0], [1.64, 2.1, 0.1], [1.6, 1.72, -1.9], [1.68, 1.36, -4.1], [1.86, 0.86, -6.5], [1.92, 0.42, -8.5], [1.84, 0.34, -9.75], below(0.62), below(0),
]
const route = {
  points: ROUTE, radius: 0.3, strand: 0.0095, pace: 0.055, twist: 0.9, seed: 7, carry: 1, stray: 0.05,
  places: FERRULES.map((_, index) => [index % 7, Math.floor(index / 7) * 3 + 2]), of: (FERRULES.length / 7) * 3,
  open: [[2.3, 0.95, 0.72], [9.15, 1.1, 0.6]],
  ends: FERRULES.map(([x, z]) => [inHub(x, HUB.under, z), wayInHub(0, 1, 0)]), reach: 1.1,
}

// The rest of the trees are strewn, none closer to another than a few paces, and none on the way.
const FAR = []
{
  const random = seeded(41)
  const near = (x, z) => [...NEAR, ...FAR].some(({ at }) => Math.hypot(at[0] - x, at[1] - z) < 3.1)
  for (let tries = 0; tries < 900 && FAR.length < 34; tries++) {
    const [x, z] = [(random() * 2 - 1) * 20, 20 - random() * 62]
    const away = Math.hypot(x - 0.8, z + 6)
    // (Nor where the words stand, in the last view.)
    const past = (x + 1.95) / Math.max(0.1, -4.5 - z)
    if (away < 9 || near(x, z) || (Math.abs(x) < 3.4 && z > -13) || (z < -8 && z > -27 && past > -0.16 && past < 0.2)) continue
    FAR.push({ at: [x, z], fork: 3 + random() * 1.6, radius: 0.2 + random() * 0.1, strands: 60, strand: 0.013, pace: 0.32, seed: 60 + tries, reach: 0.8 + random() * 0.5, each: 3, lamp: 0.026, lean: [(random() - 0.5) * 0.8, (random() - 0.5) * 0.8] })
  }
}
export const TREES = [...NEAR, ...FAR]

// ---------------------------------------------------------------- the message's own tree
// Three boughs from the hub's ports, each out into a fan of lamps.
function boughs(from) {
  return PORTS.map((port, index) => {
    const way = wayInHub(...portPoint({ ...port, at: [0, 0, 0] }, 0, 1, 0).toArray())
    const start = (x, y, z) => inHub(...portPoint(port, x, y, z).toArray())
    const flat = Math.atan2(way[2], way[0])
    const head = (u, h) => [HUB.at[0] + Math.cos(flat) * port.out * u, HUB.at[1] + port.up * h, HUB.at[2] + Math.sin(flat) * port.out * u]
    return bundle({
      points: [start(0, 0, 0), start(0, 0.35, 0), head(0.66, 0.74), head(1, 1)], radius: 0.15, ...filled(PORT.length), strand: 0.0085, pace: 0.07, twist: 0.5, seed: 90 + index, carry: 1, stray: 0,
      gather: { at: 0.35, radius: 0.09, over: 0.7 }, from, starts: PORT.map(([x, z]) => [start(x, 0, z), way]), reach: 0.5,
      fan: { radius: 1.1, cap: 1.9, droop: 0.2, each: 4, lamp: 0.026 },
    })
  })
}

// Everything made of fibre, and how far along the route the hub is.
export function grow(lite = false) {
  const trunk = bundle(route)
  const all = [trunk, ...boughs(trunk.long), ...TREES.flatMap((one) => tree(lite ? { ...one, pace: one.pace * 1.5, strands: one.shared ? one.strands : Math.round(one.strands * 0.7) } : one))]
  return { bundles: all, hub: trunk.long }
}
