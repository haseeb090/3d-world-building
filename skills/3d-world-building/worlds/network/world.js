// A network made visible: clusters of devices round small relays, links along curves between
// them, two large hubs built in code, and one message followed from a device at the edge, through
// the hubs, to the node where it is answered. It is here as an example of a world with no ground
// at all in which nearly everything that shows gives light of its own: no terrain and no water,
// deep haze for depth, devices set down by the hundred, and the message's route built in short
// pieces, each given its moment on the home ride (`b.at`), so it travels as the page is scrolled.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The message runs roughly toward -z, the way the home journey travels.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  hull: "#59625e", hullDark: "#2f3734", frame: "#7b7263", link: "#9a7650", backbone: "#b48852",
  lamp: "#ffb04a", warm: "#ffd9a8", port: "#ffc878", signal: "#ff5f3d",
  devices: ["#ffffff", "#ffe6c2", "#ffcf95", "#ffb878"],
}

const random = seeded(20261129)
const between = (low, high) => low + (high - low) * random()

// The message's way: a device at the edge, the relay it hangs from, two hubs, and the node where
// it is answered. `radius` is how far each reaches, for the camera to keep clear of.
export const DEVICE = [8, 1, 24]
export const GATEWAY = [20, 5, 8]
export const EXCHANGE = { at: [27, 12, -35], radius: 9 }
export const CORE = { at: [49, 22, -84], radius: 9, halo: 12.5 }
export const ANSWER = { at: [34, 10, -150], radius: 6 }
// When the message reaches each place, on the home timeline (in beats).
export const ARRIVES = { gateway: 1.6, exchange: 2.24, core: 2.48, answer: 3.4 }
export const EVERYTHING = 3.9

const V = (p) => new THREE.Vector3(p[0], p[1], p[2])
const UP = new THREE.Vector3(0, 1, 0)
const b = createBuilder()

// A straight strut from one point to another, open at its ends: they are always hidden inside
// what it joins. Placed at its start, so a strut given a moment (`b.at`) grows out from there.
function strut(from, to, radius, { sides = 6, ...options } = {}) {
  const run = V(to).sub(V(from))
  const length = run.length()
  const shape = new THREE.CylinderGeometry(radius, radius, length, sides, 1, true).translate(0, length / 2, 0)
  shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, run.normalize()))
  b.add(shape, { at: from, ...options })
}
// A box or a ring centred on its origin (the builder's own stand on theirs).
const pod = (w, h, d, options) => b.add(new THREE.BoxGeometry(w, h, d), options)
const ring = (radius, tube, options, sides = [6, 48]) => b.add(new THREE.TorusGeometry(radius, tube, sides[0], sides[1]), options)

// A link: a curve from one point to another, bowed out to the side and up at its middle. The
// same curve is handed back, so the message can be laid along it.
function link(from, to, { bow = 0.1, lift = 0.06, radius = 0.14, glow = 0.45, color = PAINT.backbone } = {}) {
  const a = V(from)
  const c = V(to)
  const run = c.clone().sub(a)
  const side = new THREE.Vector3().crossVectors(run, UP).normalize()
  const mid = a.clone().lerp(c, 0.5).addScaledVector(side, bow * run.length()).addScaledVector(UP, lift * run.length())
  const points = [a, mid, c].map((point) => point.toArray())
  b.tube(points, radius, { color, glow, sides: 5 })
  return new THREE.CatmullRomCurve3([a, mid, c])
}

// ---------------------------------------------------------------- relays and their clusters
// A relay: a faceted core with a lit band, a ring of ports round it on a slant, a mast through
// it. Every cluster of devices hangs from one.
function relay(at, size, tilt) {
  b.group({ at, turn: tilt, scale: size }, () => {
    b.ball(1, { detail: 0, flat: true, color: PAINT.hull })
    ring(1.02, 0.11, { turn: [Math.PI / 2, 0, 0], color: PAINT.lamp, glow: 1 }, [6, 28])
    b.group({ turn: [Math.PI / 2 - 0.55, 0, 0.3] }, () => {
      ring(2.3, 0.075, { color: PAINT.frame }, [5, 40])
      for (let port = 0; port < 6; port++) {
        const angle = (port / 6) * Math.PI * 2
        pod(0.3, 0.3, 0.3, { at: [Math.cos(angle) * 2.3, Math.sin(angle) * 2.3, 0], turn: [0, 0, angle], color: PAINT.port, glow: 1 })
      }
    })
    strut([0, -2.4, 0], [0, 2.4, 0], 0.06, { color: PAINT.frame })
    for (const y of [-2.4, 2.4]) b.ball(0.16, { at: [0, y, 0], detail: 0, color: PAINT.warm, glow: 1 })
  })
}

// Clusters: where each relay hangs, how its devices are set round it (a `shell` like a seed head,
// or a `wheel` with its rim linked), and which relay or hub it is joined to. The first is the
// edge, where the message starts.
const CLUSTERS = [
  { at: GATEWAY, size: 1.15, form: "shell", count: 26, reach: 7.5, to: [] },
  { at: [-48, -10, 0], size: 1, form: "wheel", count: 18, reach: 9, to: [4] },
  { at: [64, -8, 6], size: 1.1, form: "shell", count: 22, reach: 8, to: [GATEWAY, EXCHANGE.at] },
  { at: [70, 30, -40], size: 1, form: "wheel", count: 16, reach: 8, to: [EXCHANGE.at, CORE.at] },
  { at: [4, -22, -56], size: 1.05, form: "shell", count: 20, reach: 7, to: [EXCHANGE.at] },
  { at: [-44, 30, -70], size: 1, form: "shell", count: 18, reach: 8, to: [14] },
  { at: [80, -14, -110], size: 1.1, form: "wheel", count: 20, reach: 9, to: [CORE.at, ANSWER.at] },
  { at: [-36, -18, -120], size: 1, form: "wheel", count: 16, reach: 8, to: [ANSWER.at, 5] },
  { at: [10, 48, -130], size: 1, form: "shell", count: 18, reach: 7, to: [CORE.at, ANSWER.at] },
  { at: [112, 38, -178], size: 1.05, form: "shell", count: 20, reach: 8, to: [6, 12] },
  { at: [40, -26, -196], size: 1, form: "wheel", count: 16, reach: 8, to: [ANSWER.at] },
  { at: [-60, 6, -200], size: 1, form: "shell", count: 16, reach: 7, to: [7] },
  { at: [104, 4, -60], size: 1, form: "shell", count: 16, reach: 7, to: [3, 6] },
  { at: [-82, 20, -24], size: 1, form: "wheel", count: 14, reach: 7, to: [1, 5] },
  { at: [30, 60, -40], size: 1, form: "shell", count: 16, reach: 7, to: [EXCHANGE.at, 3] },
  { at: [-20, 52, 6], size: 1, form: "shell", count: 14, reach: 6, to: [GATEWAY, 14] },
  { at: [60, -42, -84], size: 1, form: "shell", count: 16, reach: 7, to: [CORE.at, 4] },
  { at: [4, 22, -228], size: 1, form: "wheel", count: 16, reach: 8, to: [ANSWER.at, 11] },
]
const devices = []
const servers = []
const tilts = []
CLUSTERS.forEach(({ at, size, form, count, reach, to }, index) => {
  const tilt = [between(-0.5, 0.5), between(0, Math.PI * 2), between(-0.4, 0.4)]
  tilts.push(tilt)
  relay(at, size, tilt)
  const centre = V(at)
  const spots = []
  if (form === "shell") {
    // Spread evenly over a sphere (a Fibonacci spiral), a little flattened, never quite regular.
    for (let n = 0; n < count; n++) {
      const y = 1 - (2 * (n + 0.5)) / count
      const around = n * 2.39996 + index
      const r = Math.sqrt(1 - y * y)
      const reachHere = reach * between(0.78, 1.12)
      spots.push(centre.clone().add(new THREE.Vector3(Math.cos(around) * r * reachHere, y * reachHere * 0.72, Math.sin(around) * r * reachHere)))
    }
  } else {
    const turn = new THREE.Euler(tilt[0] + 0.9, tilt[1], tilt[2])
    for (let n = 0; n < count; n++) {
      const angle = (n / count) * Math.PI * 2
      spots.push(centre.clone().add(new THREE.Vector3(Math.cos(angle) * reach, between(-0.4, 0.4), Math.sin(angle) * reach).applyEuler(turn)))
    }
  }
  // The edge cluster leaves room on its near side for the device the message leaves from.
  const kept = index === 0 ? spots.filter((spot) => spot.distanceTo(V(DEVICE)) > 4.5) : spots
  kept.forEach((spot, n) => {
    devices.push({ at: spot.toArray(), turn: between(0, Math.PI * 2), scale: between(0.8, 1.25), tint: PAINT.devices[Math.floor(random() * PAINT.devices.length)] })
    strut(at, spot.toArray(), 0.045, { sides: 4, color: PAINT.link, glow: 0.4 })
    if (form === "wheel") strut(spot.toArray(), kept[(n + 1) % kept.length].toArray(), 0.04, { sides: 4, color: PAINT.link, glow: 0.4 })
  })
  // A few servers close round the relay, each on a short strut of its own.
  for (let n = 0; n < 5; n++) {
    const angle = (n / 5) * Math.PI * 2 + index
    const spot = centre.clone().add(new THREE.Vector3(Math.cos(angle) * 3.6 * size, between(-1.2, 1.2), Math.sin(angle) * 3.6 * size))
    servers.push({ at: [spot.x, spot.y - 0.45, spot.z], turn: angle, scale: size })
    strut(at, spot.toArray(), 0.05, { sides: 4, color: PAINT.link, glow: 0.4 })
  }
  // A number joins it to another cluster's relay.
  to.forEach((target, n) => link(at, typeof target === "number" ? CLUSTERS[target].at : target, { bow: (n ? -1 : 1) * between(0.06, 0.14), lift: between(-0.05, 0.08), radius: 0.12 }))
})

// ---------------------------------------------------------------- the exchange
// The first large hub: a faceted core with a lit band, two rings about it like a gyroscope's, the
// outer one carrying ports, and a mast with a beacon at either end.
b.group({ at: EXCHANGE.at, turn: [0.25, 0.7, 0.18] }, () => {
  b.ball(3, { detail: 1, flat: true, color: PAINT.hull })
  ring(3.05, 0.24, { turn: [Math.PI / 2, 0, 0], color: PAINT.lamp, glow: 1 }, [8, 48])
  ring(4.9, 0.1, { turn: [0.5, 1.1, 0], color: PAINT.lamp, glow: 0.8 }, [6, 72])
  b.group({ turn: [Math.PI / 2 - 0.42, 0, 0] }, () => {
    ring(6.6, 0.34, { color: PAINT.hull }, [8, 80])
    for (let port = 0; port < 24; port++) {
      const angle = (port / 24) * Math.PI * 2
      const lit = port % 2 === 0
      pod(0.5, 0.62, 0.86, { at: [Math.cos(angle) * 6.6, Math.sin(angle) * 6.6, 0], turn: [0, 0, angle], color: lit ? PAINT.lamp : PAINT.hullDark, glow: lit ? 1 : 0 })
    }
    for (let spoke = 0; spoke < 6; spoke++) {
      const angle = (spoke / 6) * Math.PI * 2 + 0.26
      strut([Math.cos(angle) * 2.8, Math.sin(angle) * 2.8, 0], [Math.cos(angle) * 6.35, Math.sin(angle) * 6.35, 0], 0.12, { color: PAINT.frame })
    }
    strut([0, 0, -9], [0, 0, 9], 0.12, { color: PAINT.frame })
    for (const z of [-9, 9]) b.ball(0.42, { at: [0, 0, z], detail: 1, color: PAINT.warm, glow: 1 })
  })
})

// ---------------------------------------------------------------- the core
// The largest hub: a cage of struts (an icosahedron divided once: 42 corners, 120 edges, all found
// from three.js's own shape) round a spindle of stacked discs lit between, and a halo about its
// waist.
const cage = new THREE.IcosahedronGeometry(CORE.radius, 1)
const corners = []
const edges = new Set()
const cornerOf = (index) => {
  const point = new THREE.Vector3().fromBufferAttribute(cage.attributes.position, index)
  let found = corners.findIndex((corner) => corner.distanceTo(point) < 0.01)
  if (found < 0) found = corners.push(point) - 1
  return found
}
for (let index = 0; index < cage.attributes.position.count; index += 3) {
  const [a, c, d] = [cornerOf(index), cornerOf(index + 1), cornerOf(index + 2)]
  for (const [one, other] of [[a, c], [c, d], [d, a]]) edges.add(Math.min(one, other) + "-" + Math.max(one, other))
}
const SPINDLE = []
b.group({ at: CORE.at }, () => {
  for (const edge of edges) {
    const [one, other] = edge.split("-").map(Number)
    strut(corners[one].toArray(), corners[other].toArray(), 0.15, { color: PAINT.frame })
  }
  corners.forEach((corner, index) => b.ball(index % 2 ? 0.34 : 0.46, { at: corner.toArray(), detail: 0, color: index % 2 ? PAINT.hull : PAINT.warm, glow: index % 2 ? 0 : 1 }))
  for (let disc = 0; disc < 7; disc++) {
    const y = -4.6 + disc * 1.45
    const r = 3.6 * Math.sqrt(1 - ((y + 0.5) / 5.6) ** 2)
    SPINDLE.push([y, r])
    b.cylinder(r, r, 1.05, { at: [0, y, 0], sides: 28, color: PAINT.hull })
  }
  // Light between the discs, set back so its ends are hidden inside them.
  for (let gap = 0; gap < 6; gap++) {
    const [y, r] = SPINDLE[gap]
    b.cylinder(Math.min(r, SPINDLE[gap + 1][1]) * 0.86, Math.min(r, SPINDLE[gap + 1][1]) * 0.86, 0.7, { at: [0, y + 0.9, 0], sides: 28, color: PAINT.lamp, glow: 1 })
  }
  ring(CORE.halo, 0.2, { turn: [Math.PI / 2, 0, 0], color: PAINT.lamp, glow: 0.65 }, [6, 120])
  corners.filter((corner) => Math.abs(corner.y) < 0.5).forEach((corner) => {
    const out = corner.clone().setY(0).normalize()
    strut(corner.toArray(), out.multiplyScalar(CORE.halo).toArray(), 0.09, { color: PAINT.frame })
  })
  strut([0, CORE.radius, 0], [0, CORE.radius + 6, 0], 0.12, { color: PAINT.frame })
  b.ball(0.5, { at: [0, CORE.radius + 6, 0], detail: 1, color: PAINT.warm, glow: 1 })
})

// ---------------------------------------------------------------- the answer
// Where the message is answered: a ring standing square to the way it comes in, ports round it,
// and a node held in the middle on four spokes. It waits in amber, and turns the signal's colour
// when the message reaches it.
const inward = V(CORE.at).sub(V(ANSWER.at))
const facing = [Math.atan2(-inward.y, Math.hypot(inward.x, inward.z)), Math.atan2(inward.x, inward.z), 0]
b.group({ at: ANSWER.at, turn: facing }, () => {
  ring(5.6, 0.5, { color: PAINT.hull }, [10, 80])
  ring(4.75, 0.1, { color: PAINT.lamp, glow: 1 }, [6, 72])
  for (let port = 0; port < 16; port++) {
    const angle = (port / 16) * Math.PI * 2
    pod(0.5, 0.5, 1.3, { at: [Math.cos(angle) * 5.6, Math.sin(angle) * 5.6, 0], turn: [0, 0, angle], color: port % 2 ? PAINT.hullDark : PAINT.port, glow: port % 2 ? 0 : 1 })
  }
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = (spoke / 4) * Math.PI * 2 + Math.PI / 4
    strut([Math.cos(angle) * 1.4, Math.sin(angle) * 1.4, 0], [Math.cos(angle) * 5.2, Math.sin(angle) * 5.2, 0], 0.09, { color: PAINT.frame })
  }
  b.ball(1.5, { detail: 2, color: PAINT.warm, glow: 1 })
  b.at(ARRIVES.answer)
  b.ball(1.64, { detail: 2, color: PAINT.signal, glow: 1 })
  ring(4.75, 0.17, { color: PAINT.signal, glow: 1 }, [6, 72])
  b.at()
})

// ---------------------------------------------------------------- the message
// The device it leaves from: in the signal's colour from the start, with a ring round it.
b.add(new THREE.OctahedronGeometry(0.55, 0), { at: DEVICE, color: PAINT.signal, glow: 1, flat: true })
ring(1.15, 0.05, { at: DEVICE, turn: [1.1, 0.4, 0], color: PAINT.signal, glow: 1 }, [5, 40])

// Its route is backbone like any other, then picked out in the signal's colour piece by piece:
// each piece is given its moment on the home ride and grows from its own start, so the message
// runs along the links as the page is scrolled, and back again if the visitor scrolls back. The
// pieces are thicker than the link they cover, so the two never share a surface.
const ROUTE = [
  { from: DEVICE, to: GATEWAY, bow: 0.12, lift: 0.04, start: 1.2, end: 1.47 },
  { from: GATEWAY, to: EXCHANGE.at, bow: -0.1, lift: 0.08, start: 1.98, end: 2.2 },
  { from: EXCHANGE.at, to: CORE.at, bow: 0.12, lift: 0.05, start: 2.26, end: 2.42 },
  { from: CORE.at, to: ANSWER.at, bow: -0.1, lift: 0.06, start: 3.05, end: 3.32 },
]
for (const { from, to, bow, lift, start, end } of ROUTE) {
  const curve = link(from, to, { bow, lift, radius: 0.09, glow: 0.55 })
  const pieces = Math.max(12, Math.round(curve.getLength() / 1.4))
  const points = curve.getSpacedPoints(pieces)
  for (let piece = 0; piece < pieces; piece++) {
    b.at(start + ((end - start) * piece) / pieces)
    strut(points[piece].toArray(), points[piece + 1].toArray(), 0.15, { sides: 8, color: PAINT.signal, glow: 1 })
  }
}
// Each place it passes takes the signal's colour as it goes through.
b.at(ARRIVES.gateway)
b.group({ at: GATEWAY, turn: tilts[0], scale: CLUSTERS[0].size }, () => ring(1.02, 0.17, { turn: [Math.PI / 2, 0, 0], color: PAINT.signal, glow: 1 }, [6, 28]))
b.at(ARRIVES.exchange)
b.group({ at: EXCHANGE.at, turn: [0.25, 0.7, 0.18] }, () => ring(3.05, 0.3, { turn: [Math.PI / 2, 0, 0], color: PAINT.signal, glow: 1 }, [8, 48]))
SPINDLE.slice(0, 6).forEach(([y, r], gap) => {
  b.at(ARRIVES.core + gap * 0.03)
  const across = Math.min(r, SPINDLE[gap + 1][1]) * 0.9
  b.cylinder(across, across, 0.7, { at: [CORE.at[0], CORE.at[1] + y + 0.9, CORE.at[2]], sides: 28, color: PAINT.signal, glow: 1 })
})
b.at()

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down by the hundred
// A device: a small lit crystal. A server: a dark block with a lit band. And far off in the haze,
// the rest of the network as single lamps, for depth.
const device = createBuilder()
device.add(new THREE.OctahedronGeometry(0.34, 0), { scale: [1, 1.35, 1], color: PAINT.warm, glow: 1, flat: true })
const server = createBuilder()
server.box(0.6, 0.9, 0.6, { color: PAINT.hullDark })
server.box(0.64, 0.1, 0.64, { at: [0, 0.56, 0], color: PAINT.port, glow: 1 })
const lamp = createBuilder()
lamp.ball(0.3, { detail: 0, color: PAINT.warm, glow: 1 })
const far = []
for (let tries = 0; far.length < 360 && tries < 6000; tries++) {
  const point = new THREE.Vector3(between(-1, 1), between(-1, 1), between(-1, 1))
  if (point.length() > 1 || point.length() < 0.35) continue
  // A wide flattened shell round the whole network, centred on its middle.
  point.multiply(new THREE.Vector3(300, 150, 300)).add(new THREE.Vector3(20, 4, -90))
  far.push({ at: point.toArray(), turn: 0, scale: between(0.6, 1.6), tint: PAINT.devices[Math.floor(random() * PAINT.devices.length)] })
}

export const SCATTER = [
  { geometry: device.geometry(), spots: devices },
  { geometry: server.geometry(), spots: servers },
  { geometry: lamp.geometry(), spots: far },
]

// Traffic in the air between the links: warm motes that drift and give light of their own.
// Motes of traffic adrift between the hubs, shy of the visitor's hand; and round the core a
// slow whirl of them, drawn down into it.
export const AIR = [
  { kind: "fireflies", count: 420, box: [64, 36, 64], color: "#ffc27e", size: 0.06, drift: 1.4, fall: -0.12, night: 0, opacity: 0.6, shy: 0.12 },
  { kind: "fireflies", count: 520, at: CORE.at, box: [44, 7, 44], swirl: 0.045, funnel: 0.3, fall: 0.25, drift: 0.5, color: "#ffc27e", size: 0.34, night: 0, opacity: 0.9, shy: 0.12 },
]

// The hubs are lit from inside: a lamp in each core lights its own rings and struts.
export const LAMPS = [
  { at: EXCHANGE.at, color: "#ffb25a", power: 80, reach: 22 },
  { at: CORE.at, color: "#ffb25a", power: 220, reach: 30 },
  { at: ANSWER.at, color: "#ffc27e", power: 90, reach: 18 },
  { at: GATEWAY, color: "#ffb25a", power: 30, reach: 12 },
]

// No ground and no water.
export const TERRAIN = null
export const WATER = []

// Deep haze, thicker than open country's so far parts fade, a pale key light that only shapes
// the hulls, and shadows worked out over a cluster's size.
// Nothing here stands on anything: no shade where things meet, and no air lying low.
export const ASSETS = []
export const SETTING = { sun: 0.6, ambient: 0.8, fog: 4.2, shadow: [50, 160], sunAt: 220, bias: [-0.0004, 0.12], near: 0.2, shade: 0, mist: 0 }
