// A reef under the sea: a sand channel between a reef and the lip of a drop-off into the deep,
// coral and kelp set down by the hundred, a wreck lying on the sand beyond the reef's end, and a
// diving bell hung over a clearing, lit from within. It is here as an example of a world under
// water: open country with thick blue water for air and no sky (the "fathom" theme writes its one
// look by hand), the light coming down from far above, and things drifting in the water.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up, the bed near 0 and the surface far overhead. The home journey swims south along the sand
// channel (toward -z), with the reef on the right.
import * as THREE from "three"
import { ParametricGeometry } from "three/examples/jsm/geometries/ParametricGeometry.js"
import { createBuilder, seeded } from "./build.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  sand: "#a9a08a", sandDark: "#9b927d", sandPale: "#b4ab95", sandDeep: "#7e796c", rock: "#857c70", rockDark: "#5c5750", coralline: "#c09a74", rubble: "#a5977f",
  timber: "#94714f", timberDark: "#6e5440", hullIn: "#56432f", crust: "#b8977c", weed: "#7f8762", iron: "#4a4743", rust: "#7c5a42",
  bell: "#e8875a", bellDark: "#b0843f", lit: "#ffd99c", cable: "#2f3436", hose: "#d9b23c", step: "#4f4c48",
  kelp: "#86783a", kelpLeaf: "#a08e40", kelpFloat: "#a89850",
}

const random = seeded(20261129)
const noise = createNoise(57)
const between = (low, high) => low + (high - low) * random()
const pick = (list) => list[Math.floor(random() * list.length)]

// Where things are. The surface is far overhead; the swim keeps to the sand channel round x = SWIM.
export const SURFACE = 30
export const SWIM = -8
export const WRECK = { x: 25, z: -136, turn: 4.56, list: -0.2, sink: -0.6 }
export const BELL = { x: 8, z: -194, lift: 3.4 }
export const EVERYTHING = 3.9
// Where the camera rests to be read, on each ride (journeys/): placed first, and the scatter keeps
// off them, so nothing stands a metre from the lens.
export const STOPS = {
  // The way down from the surface: high over the reef, so only the kelp is kept off it.
  descent: [[-6, 24, 66], [2, 15, 40], [0, 8, 20]],
  reef: [[0, 4.8, 8], [0, 4.6, 2]],
  wreck: [[-5, 5.6, -112], [-4, 5.5, -116]],
  bell: [[1, 4.8, -179], [2, 4.7, -183]],
  wreckFar: [[44, 4.5, -168], [42, 4.4, -164]],
  bellSide: [[26, 5, -192], [23, 5, -192]],
}
const apart = (x, z, [ax, , az], [bx, , bz]) => {
  const along = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
  return Math.hypot(x - ax - (bx - ax) * along, z - az - (bz - az) * along)
}
const clearOf = (keys, x, z, reach) => keys.every((key, index) => Math.hypot(x - key[0], z - key[2]) > reach && (!index || apart(x, z, keys[index - 1], key) > reach))
// And the swims between them, low over the bed, keep a lane clear.
const RIDES = [[...STOPS.reef, ...STOPS.wreck, ...STOPS.bell], [...STOPS.wreckFar, ...STOPS.bellSide]]
const clearOfStops = (x, z) => Object.entries(STOPS).every(([name, keys]) => name === "descent" || clearOf(keys, x, z, 11)) && RIDES.every((keys) => clearOf(keys, x, z, 6))
// Kelp stands taller than a house: it keeps off the way down as well.
const clearForKelp = (x, z) => clearOfStops(x, z) && clearOf(STOPS.descent, x, z, 12)

// The reef runs down the right of the channel and ends before the wreck; down the left the bed
// has a rocky lip, and past it falls away into the deep. The reef's crest wanders a little.
export const reefX = (z) => 29 + 6 * Math.sin(z / 46 + 0.6)
const reefAlong = (z) => smoothstep(-112, -72, z) * smoothstep(150, 105, z)
const reefShare = (x, z) => (1 - smoothstep(5, 22, Math.abs(x - reefX(z)))) * reefAlong(z)
// The edge of the drop-off wanders in and out, so it never reads as a ruled line.
const edge = (z) => 12 * (noise(z / 34, 7.3) - 0.5)
const lipShare = (x, z) => Math.exp(-(((x + 22 - edge(z)) / 3.5) ** 2))
const deepShare = (x, z) => smoothstep(-24, -40, x - edge(z))
// A few knolls of rock out on the sand.
const KNOLLS = [[-2, -44, 5, 1.4], [4, -88, 6, 1.8], [40, -186, 7, 2.2], [24, -214, 6, 1.6]]
const knollShare = (x, z) => KNOLLS.reduce((most, [kx, kz, size]) => Math.max(most, Math.exp(-((x - kx) ** 2 + (z - kz) ** 2) / (size * size))), 0)
const bellClear = (x, z) => Math.hypot(x - BELL.x, z - BELL.z)

function height(x, z) {
  const ripples = 0.1 * Math.sin(x * 0.55 + z * 0.22 + 2 * noise(x / 25, z / 25))
  const sand = 0.9 * (noise.layered(x / 30, z / 30, 2) - 0.5) + ripples
  const reef = reefShare(x, z)
  const crest = reef * (4 + 5.5 * noise.layered(x / 11, z / 11, 4)) + reef * 3 * (noise.layered(x / 3.6, z / 3.6, 2) - 0.5)
  const lip = lipShare(x, z) * (1 + 2.6 * noise.layered(x / 6, z / 9, 3))
  // The wall: thirty metres down, its face broken by the same noise as the reef.
  const fall = deepShare(x, z)
  const deep = fall * (30 + 4 * noise.layered(x / 9, z / 9, 3)) + fall * (1 - fall) * 14 * (noise.layered(x / 5, z / 5, 2) - 0.5)
  let knolls = 0
  for (const [kx, kz, size, rise] of KNOLLS) knolls += rise * Math.exp(-((x - kx) ** 2 + (z - kz) ** 2) / (size * size)) * (0.7 + 0.6 * noise(x / 3, z / 3))
  // Sand banked against the wreck's sides, and a level clearing under the bell.
  const drift = 0.5 * Math.exp(-((x - WRECK.x) ** 2 + (z - WRECK.z) ** 2) / 300)
  const level = smoothstep(11, 5, bellClear(x, z))
  return (sand + crest + lip + knolls + drift - deep) * (1 - level) + level * -0.1
}
const steepAt = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2

export const TERRAIN = createTerrain({
  // Far enough on every side the rides look that its edges are lost in the water.
  centre: [30, -80],
  size: [280, 440],
  cell: 2,
  height,
  paint(x, z, y, steep) {
    const rocky = Math.max(reefShare(x, z), lipShare(x, z), deepShare(x, z), knollShare(x, z) * 0.8)
    const grain = noise(x / 6, z / 6)
    // The wall and the deep below it: dark rock, and dim sand thirty metres down.
    if (deepShare(x, z) > 0.3 || lipShare(x, z) > 0.4) return y < -24 ? PAINT.sandDeep : grain > 0.45 ? PAINT.rockDark : PAINT.rock
    if (rocky > 0.35 && y > 1.1) {
      if (steep > 0.75) return grain > 0.5 ? PAINT.rockDark : PAINT.rock
      if (grain > 0.62) return PAINT.coralline
      return grain < 0.32 ? PAINT.rubble : PAINT.rock
    }
    if (rocky > 0.2) return PAINT.rubble
    return grain > 0.66 ? PAINT.sandPale : grain < 0.3 ? PAINT.sandDark : PAINT.sand
  },
})
export const heightAt = height
export const ground = (x, z, up = 0) => [x, height(x, z) + up, z]

// A timber, a branch or a stalk from one point to another: any upright shape, laid between them.
const UP = new THREE.Vector3(0, 1, 0)
function strut(on, from, to, shape, options = {}) {
  const run = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const length = run.length()
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, run.normalize()), "YXZ")
  on.add(shape(length).translate(0, length / 2, 0), { ...options, at: from, turn: [turn.x, turn.y, turn.z] })
}
const timber = (w, d) => (length) => new THREE.BoxGeometry(w, length, d)
// Open at the ends where they cannot be seen into: half the points of a closed one.
const rod = (top, bottom, sides = 6, open = false) => (length) => new THREE.CylinderGeometry(top, bottom, length, sides, 1, open)

const b = createBuilder()

// ---------------------------------------------------------------- the wreck
// The hull is one function: a point for every s along it (0 the bow, 1 the stern) and v round it
// (0 one gunwale, 0.5 the keel, 1 the other). Where the planking has torn away, toward the
// stern, the ribs show. It lies on the sand listing toward the swim, half sunk in it.
const HULL = { length: 30, beam: 8.6, depth: 5 }
const halfBeam = (s) => (s < 0.6 ? Math.sin((s / 0.6) * (Math.PI / 2)) ** 0.7 : 1 - 0.3 * ((s - 0.6) / 0.4) ** 2)
const keelAt = (s) => 1.8 * smoothstep(0.2, 0, s)
const gunwaleAt = (s) => HULL.depth + 1.3 * (2 * s - 1) ** 2
function hullPoint(s, v, inset = 0) {
  const w = Math.max(0.03, (HULL.beam / 2) * halfBeam(s) - inset)
  const keel = keelAt(s) + inset
  const a = Math.PI * v
  return [-w * Math.cos(a), keel + (gunwaleAt(s) - keel) * (1 - Math.sin(a) ** 0.55), (s - 0.5) * HULL.length]
}
// The planking ends in a torn edge, and the bottom strakes run on further than the sides.
const tornAt = (v) => 0.55 + 0.3 * Math.exp(-(((v - 0.5) / 0.13) ** 2)) + 0.05 * Math.sin(v * 41) + 0.04 * noise(v * 9, 3)
// `outward`: which way the faces look (the surface is drawn from one side only).
const hullSurface = (inset, outward) => new ParametricGeometry((u, v, target) => {
  const round = outward ? 1 - v : v
  const [x, y, z] = hullPoint(u * tornAt(round), round, inset)
  target.set(x, y, z)
}, 30, 20)

const WRECK_AT = { at: [WRECK.x, WRECK.sink, WRECK.z], turn: [0.03, WRECK.turn, WRECK.list] }
const wreckMatrix = new THREE.Matrix4().compose(new THREE.Vector3(...WRECK_AT.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...WRECK_AT.turn, "YXZ")), new THREE.Vector3(1, 1, 1))
// A point of the wreck's own, where it lies in the world.
export const onWreck = (point) => new THREE.Vector3(...point).applyMatrix4(wreckMatrix).toArray()
const MAST = { s: 0.4, height: 17 }
const RIBS = [0.6, 0.645, 0.69, 0.735, 0.78, 0.825, 0.87, 0.915, 0.96]

b.group(WRECK_AT, () => {
  // Outside, weathered and grown over; inside, darker.
  b.add(hullSurface(0, true), {
    flat: true,
    paint(x, y, z) {
      const crust = noise.layered(x * 0.5 + 40, z * 0.45 + y * 0.7, 3)
      if (crust > 0.74) return PAINT.crust
      if (crust < 0.26) return PAINT.weed
      // Strakes run the length of the hull: the tone changes with height far more than along it.
      return noise(z * 0.12, y * 2.4) > 0.5 ? PAINT.timber : PAINT.timberDark
    },
  })
  b.add(hullSurface(0.16, false), { flat: true, color: PAINT.hullIn })
  // The gunwales cap the planking, as far as it goes.
  for (const v of [0, 1]) {
    const points = []
    for (let step = 0; step <= 10; step++) points.push(hullPoint((step / 10) * tornAt(v), v, 0.08))
    b.tube(points, 0.17, { sides: 6, color: PAINT.timberDark })
  }
  // The keel and the stem rising at the bow: timbers along the hull's spine.
  for (let step = 0; step < 8; step++) strut(b, hullPoint(step / 8, 0.5, 0.05), hullPoint((step + 1) / 8, 0.5, 0.05), timber(0.45, 0.4), { color: PAINT.timberDark })
  strut(b, hullPoint(0, 0.5), [0, gunwaleAt(0) + 0.9, -HULL.length / 2 - 0.5], timber(0.4, 0.4), { color: PAINT.timberDark })
  // The bowsprit, broken short.
  strut(b, [0, gunwaleAt(0) + 0.3, -HULL.length / 2 + 1], [0, gunwaleAt(0) + 2.0, -HULL.length / 2 - 4.6], rod(0.12, 0.2, 8), { color: PAINT.timber })
  // Ribs where the planking has gone, some broken off short on one side, and the clamps that
  // still tie their heads together.
  RIBS.forEach((s, index) => {
    const from = index % 3 === 1 ? 0.18 : 0.03
    const to = index % 4 === 2 ? 0.78 : 0.97
    for (let step = 0; step < 10; step++) {
      const v0 = from + ((to - from) * step) / 10
      const v1 = from + ((to - from) * (step + 1)) / 10
      strut(b, hullPoint(s, v0, 0.1), hullPoint(s, v1, 0.1), timber(0.3, 0.34), { color: index % 2 ? PAINT.timberDark : PAINT.timber })
    }
  })
  for (const v of [0.03, 0.97]) {
    const along = RIBS.filter((s, index) => (v < 0.5 ? index % 3 !== 1 : index % 4 !== 2) && s < 0.9)
    for (let index = 0; index < along.length - 1; index++) strut(b, hullPoint(along[index], v, 0.1), hullPoint(along[index + 1], v, 0.1), timber(0.26, 0.26), { color: PAINT.timberDark })
  }
  // Deck beams across the hull, and what is left of the deck at the bow.
  for (const s of [0.24, 0.32, 0.4, 0.48]) strut(b, hullPoint(s, 0.03, 0.15), hullPoint(s, 0.97, 0.15), timber(0.28, 0.3), { color: PAINT.timber })
  const deck = []
  for (let step = 0; step <= 6; step++) deck.push(hullPoint(0.05 + step * 0.025, 0, 0.12))
  for (let step = 6; step >= 0; step--) deck.push(hullPoint(0.05 + step * 0.025, 1, 0.12))
  b.extrude(deck.map(([x, , z]) => [x, z]), 0.2, { at: [0, gunwaleAt(0.12) - 0.45, 0], color: PAINT.timber })
  b.box(1.6, 0.5, 1.4, { at: [0, gunwaleAt(0.12) - 0.25, -HULL.length * 0.36], color: PAINT.timberDark })
  // The mast, standing with the list, its yard hung askew, a few stays still drooping to the rail.
  const foot = hullPoint(MAST.s, 0.5)
  b.cylinder(0.2, 0.32, MAST.height, { at: foot, sides: 10, color: PAINT.timber })
  b.cylinder(0.36, 0.36, 0.5, { at: [0, gunwaleAt(MAST.s) - 0.4, foot[2]], sides: 10, color: PAINT.timberDark })
  b.add(new THREE.CylinderGeometry(0.1, 0.16, 11, 8), { at: [0.4, foot[1] + 12.4, foot[2] + 0.3], turn: [0.12, 0.3, Math.PI / 2 - 0.32], color: PAINT.timber })
  const top = [0, foot[1] + MAST.height - 0.6, foot[2]]
  for (const [s, v] of [[0.08, 0], [0.08, 1], [0.6, 0], [0.62, 1]]) {
    const rail = hullPoint(s, v)
    b.tube([top, [(top[0] + rail[0]) / 2, (top[1] + rail[1]) / 2 - 1.2, (top[2] + rail[2]) / 2], rail], 0.06, { sides: 4, color: PAINT.timberDark })
  }
})

// An anchor lying on the sand off the bow, and two guns and loose timbers spilled by the stern.
// It lies as an anchor with a stock does: shank and stock flat on the sand, one fluke in the air.
const ANCHOR = onWreck([5, 0, -HULL.length / 2 - 6])
b.group({ at: [ANCHOR[0], height(ANCHOR[0], ANCHOR[2]) + 0.02, ANCHOR[2]], turn: [0, 1.1, Math.PI / 2] }, () => {
  b.cylinder(0.12, 0.14, 3.4, { sides: 8, color: PAINT.iron })
  b.tube([[-1.2, 0.5, 0], [-0.9, -0.05, 0], [0, -0.25, 0], [0.9, -0.05, 0], [1.2, 0.5, 0]], 0.1, { sides: 6, color: PAINT.iron })
  b.add(new THREE.TorusGeometry(0.32, 0.06, 6, 14), { at: [0, 3.65, 0], color: PAINT.rust })
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), { at: [0, 3.05, 0], turn: [Math.PI / 2, 0, 0], color: PAINT.timberDark })
})
for (const [x, z, turn] of [[-3, 19, 0.4], [7, 18, -0.9]]) {
  const [gx, , gz] = onWreck([x, 0, z])
  b.group({ at: [gx, height(gx, gz) + 0.12, gz], turn: [Math.PI / 2 - 0.05, turn, 0] }, () => {
    b.cylinder(0.2, 0.3, 2.5, { at: [0, -1.25, 0], sides: 10, color: PAINT.iron })
    b.ball(0.22, { at: [0, -1.3, 0], color: PAINT.iron })
  })
}
for (let index = 0; index < 7; index++) {
  const [x, , z] = onWreck([between(-9, 9), 0, between(15, 24)])
  const length = between(2, 4.5)
  const turn = between(0, Math.PI)
  const [dx, dz] = [Math.sin(turn) * length * 0.5, Math.cos(turn) * length * 0.5]
  // Laid at the lower of its two ends, a little into the sand, so neither end floats.
  const y = Math.min(height(x - dx, z - dz), height(x + dx, z + dz), height(x, z)) - 0.05
  b.box(0.32, 0.16, length, { at: [x, y, z], turn: [between(-0.04, 0.04), turn, between(-0.08, 0.08)], color: index % 2 ? PAINT.timber : PAINT.timberDark })
}

// ---------------------------------------------------------------- the bell
// A diving bell hung over a clearing on its cable from far above, lit from within, a step hung
// under its open foot: the visitor's next step. The light under it is a real lamp (LAMPS).
const bellFoot = height(BELL.x, BELL.z) + BELL.lift
export const BELL_AT = [BELL.x, bellFoot, BELL.z]
const PROFILE = [[1.3, 0], [1.34, 0.14], [1.24, 0.34], [1.14, 1.7], [1.04, 2.25], [0.82, 2.75], [0.46, 3.05], [0, 3.14]]
b.group({ at: BELL_AT, turn: -1.3 }, () => {
  b.lathe(PROFILE, { sides: 32, color: PAINT.bell })
  // Inside, warm with its own light, seen from below.
  b.lathe(PROFILE.map(([r, y]) => [Math.max(0, r - 0.08), y - 0.02]).reverse(), { sides: 32, color: PAINT.lit, glow: 0.55 })
  for (const [y, r] of [[0.08, 1.33], [1.72, 1.16]]) b.add(new THREE.TorusGeometry(r, 0.07, 6, 32), { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], color: PAINT.bellDark })
  // Four ports, their glass standing clear of the wall (which is 1.18 from the axis there).
  for (let index = 0; index < 4; index++) {
    const a = (index / 4) * Math.PI * 2
    const [cx, cz] = [Math.cos(a), Math.sin(a)]
    b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 18), { at: [cx * 1.16, 1.12, cz * 1.16], turn: [0, -a, Math.PI / 2], color: PAINT.lit, glow: 1 })
    b.add(new THREE.TorusGeometry(0.27, 0.05, 6, 18), { at: [cx * 1.22, 1.12, cz * 1.22], turn: [0, Math.PI / 2 - a, 0], color: PAINT.bellDark })
  }
  b.add(new THREE.TorusGeometry(0.24, 0.06, 6, 14), { at: [0, 3.4, 0], color: PAINT.bellDark })
  b.cylinder(0.05, 0.05, SURFACE - bellFoot - 3.6, { at: [0, 3.62, 0], sides: 6, color: PAINT.cable })
  b.tube([[0.72, 2.7, 0], [1.5, 4.4, 0.5], [2.1, 9, 1.2], [2.4, 16, 1.8], [2.5, SURFACE - bellFoot, 2.3]], 0.07, { sides: 6, color: PAINT.hose })
  // A step hung under the foot on three rods: a ring with bars across it.
  for (let index = 0; index < 3; index++) {
    const a = (index / 3) * Math.PI * 2 + 0.5
    b.cylinder(0.025, 0.025, 1.3, { at: [Math.cos(a) * 0.86, -1.28, Math.sin(a) * 0.86], sides: 5, color: PAINT.iron })
  }
  b.add(new THREE.TorusGeometry(0.88, 0.05, 6, 28), { at: [0, -1.28, 0], turn: [Math.PI / 2, 0, 0], color: PAINT.step })
  for (const across of [-0.45, 0, 0.45]) b.box(0.07, 0.05, 2 * Math.sqrt(0.88 ** 2 - across ** 2), { at: [across, -1.31, 0], color: PAINT.step })
})

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down many times
// Each thing is built once in white or its own colours, and tinted as it is set down.

// A boulder coral: two domes grown together, darker underneath.
const heads = createBuilder()
const lobe = (r) => (x, y, z) => (y < -0.3 * r ? "#b5aa96" : noise(x * 5 + 9, z * 5 + y * 4) > 0.58 ? "#f4eee2" : "#ffffff")
heads.ball(1, { at: [0, 0.3, 0], scale: [1, 0.72, 0.95], paint: lobe(1) })
heads.ball(0.62, { at: [0.85, 0.2, 0.35], scale: [1, 0.8, 1], paint: lobe(0.62) })

// Staghorn: branches that fork as they climb, from one seed so every one is the same.
const stag = createBuilder()
const grow = seeded(7)
function branch(from, angle, tilt, length, radius, depth) {
  const to = [from[0] + Math.sin(tilt) * Math.cos(angle) * length, from[1] + Math.cos(tilt) * length, from[2] + Math.sin(tilt) * Math.sin(angle) * length]
  strut(stag, from, to, rod(radius * 0.62, radius, 4, true), { color: depth ? "#ffffff" : "#e6dccb" })
  if (depth < 2) for (const turn of [-0.7, 0.75]) branch(to, angle + turn + (grow() - 0.5) * 0.6, Math.min(1.1, tilt + 0.15), length * 0.72, radius * 0.62, depth + 1)
}
for (let index = 0; index < 3; index++) branch([0, -0.1, 0], (index / 3) * Math.PI * 2 + grow(), 0.3 + grow() * 0.35, 0.85, 0.17, 0)

// A table coral: a broad plate on a short stalk.
const table = createBuilder()
table.cylinder(0.14, 0.24, 0.9, { at: [0, -0.15, 0], sides: 7, color: "#e2d8c6" })
table.lathe([[0, 0.72], [0.9, 0.76], [1.5, 0.84], [1.62, 0.92], [1.5, 0.94], [0.9, 0.9], [0, 0.86]], { sides: 12, flat: true, color: "#ffffff" })

// A sea fan: branches forking in one plane, standing across the current.
const fan = createBuilder()
const fanGrow = seeded(11)
function frond(from, angle, length, width, depth) {
  const to = [from[0] + Math.sin(angle) * length, from[1] + Math.cos(angle) * length, 0]
  strut(fan, from, to, (span) => new THREE.BoxGeometry(width, span, 0.035), { color: "#ffffff" })
  if (depth < 2) for (const turn of [-0.42, 0.42]) frond(to, angle * 0.75 + turn + (fanGrow() - 0.5) * 0.2, length * 0.78, width * 0.72, depth + 1)
}
for (const angle of [-0.55, 0, 0.55]) frond([0, -0.05, 0], angle, 0.62, 0.08, 0)

// Tube sponges: a few open tubes from one foot.
const sponge = createBuilder()
for (const [x, z, h, r] of [[0, 0, 1.2, 0.2], [0.3, 0.12, 0.85, 0.16], [-0.18, 0.26, 0.65, 0.14], [0.08, -0.3, 0.95, 0.17]]) {
  sponge.lathe([[r * 0.6, h - 0.1], [r * 0.75, h], [r, h], [r * 1.05, h * 0.6], [r * 0.85, -0.2]].reverse(), { at: [x, 0, z], sides: 6, color: "#ffffff" })
}

// Kelp: two stalks leaning with the current, long blades streaming from them, a float at the top.
const kelp = createBuilder()
function stipe(lean, tall) {
  const stalk = [[0, -0.2, 0], [0.15 * lean, 0.3 * tall, 0.08], [0.45 * lean, 0.6 * tall, 0], [lean, tall, -0.05]]
  for (let index = 0; index < stalk.length - 1; index++) strut(kelp, stalk[index], stalk[index + 1], rod(0.045, 0.06, 4, true), { color: PAINT.kelp })
  const pointAt = (share) => {
    const at = share * (stalk.length - 1)
    const segment = Math.min(stalk.length - 2, Math.floor(at))
    return stalk[segment].map((value, axis) => value + (stalk[segment + 1][axis] - value) * (at - segment))
  }
  for (let index = 0; index < 9; index++) {
    const [x, y, z] = pointAt(0.1 + index * 0.1)
    const side = index % 2 ? 1 : -1
    // Buoyant: each blade rises from the stalk, out to one side and on with the current.
    const [dx, dy, dz] = [0.54, 0.74, side * 0.4]
    kelp.add(new THREE.OctahedronGeometry(1, 0), { at: [x + dx * 1.1, y + dy * 1.1, z + dz * 1.1], scale: [1.15, 0.06, 0.34], turn: [side * 0.5, 0, 1.0], color: PAINT.kelpLeaf })
  }
  kelp.ball(0.16, { at: stalk[stalk.length - 1], detail: 0, color: PAINT.kelpFloat })
  kelp.add(new THREE.OctahedronGeometry(1, 0), { at: [stalk[3][0] + 1.1, stalk[3][1] + 0.05, 0], scale: [1.5, 0.06, 0.34], turn: [0, 0, -0.12], color: PAINT.kelpLeaf })
}
stipe(1.8, 11)
kelp.group({ at: [0.35, 0, 0.45], turn: 0.4 }, () => stipe(1.3, 8))

const rock = createBuilder()
rock.ball(1, { detail: 1, flat: true, scale: [1.3, 0.7, 1], color: PAINT.rock })

const star = createBuilder()
const arms = []
for (let point = 0; point < 10; point++) {
  const a = (point / 10) * Math.PI * 2
  const r = point % 2 ? 0.13 : 0.42
  arms.push([Math.cos(a) * r, Math.sin(a) * r])
}
star.extrude(arms, 0.07, { color: "#ffffff" })

// Where things may stand. The swim and its stops stay clear (a band of channel from x = -18 to
// 4); nothing grows inside the wreck or in the clearing under the bell.
const wreckInverse = wreckMatrix.clone().invert()
const nearWreck = (x, z, margin) => {
  const local = new THREE.Vector3(x, 0, z).applyMatrix4(wreckInverse)
  return Math.abs(local.x) < HULL.beam / 2 + margin && Math.abs(local.z) < HULL.length / 2 + 5 + margin
}
const open = (x, z, margin = 2) => (x < SWIM - 10 || x > SWIM + 12) && !nearWreck(x, z, margin) && bellClear(x, z) > 7 && clearOfStops(x, z)
// Only where the rides can see: the reef and the channel down to the clearing past the bell.
function strew(count, fits, size, tints, sink = 0.15, area = [-60, 70, 100, -240]) {
  const spots = []
  for (let tries = 0; spots.length < count && tries < count * 120; tries++) {
    const x = between(area[0], area[1])
    const z = between(area[2], area[3])
    if (!fits(x, z)) continue
    const scale = between(size[0], size[1])
    spots.push({ at: ground(x, z, -sink * scale), turn: between(0, Math.PI * 2), scale, tint: pick(tints) })
  }
  return spots
}

const HEADS = ["#d9a066", "#c98b6b", "#e0b77a", "#b8936e", "#d6a98a", "#e3a77c"]
const BRANCHES = ["#f2a07e", "#f4c36e", "#e67d6a", "#f1b48a", "#ea9a8f"]
const PLATES = ["#c9b07a", "#b89c6e", "#d2b48c", "#c49a7c"]
const FANS = ["#c8473a", "#e0793a", "#e6b445", "#d9603f"]
const SPONGES = ["#e0742f", "#c9503a", "#e8c04c", "#d98a3a"]
const STARS = ["#e0623c", "#e98a3e", "#c94a3a"]
const ROCKS = ["#e8d9c2", "#d9cbb6", "#f0e2cc", "#cdbfa9"]

// The reef's near flank faces the swim, and is where it is thickest.
const flank = (x, z) => reefShare(x, z) > 0.3 && x < reefX(z) + 3
const rocky = (x, z) => Math.max(reefShare(x, z), knollShare(x, z))
const REEF = [4, 50, 68, -50] // the stretch of reef the rides look at
const FAR = [-40, 50, -115, -240] // the sand past the reef, round the wreck and the bell
const knolly = (x, z) => open(x, z) && knollShare(x, z) > 0.3
const headSpots = [
  ...strew(140, (x, z) => open(x, z) && rocky(x, z) > 0.35 && steepAt(x, z) < 0.9, [0.9, 2.3], HEADS, 0.2, REEF),
  ...strew(24, knolly, [0.8, 1.8], HEADS, 0.2, FAR),
]
const stagSpots = strew(140, (x, z) => open(x, z) && flank(x, z) && noise(x / 14, z / 14) > 0.36, [1.3, 2.4], BRANCHES, 0.05, REEF)
const tableSpots = strew(55, (x, z) => open(x, z) && reefShare(x, z) > 0.45 && steepAt(x, z) < 0.5, [1, 1.9], PLATES, 0.05, REEF)
// Fans face across the current, which runs along x: their flat sides face the swim.
const fanSpots = [
  ...strew(80, (x, z) => open(x, z) && flank(x, z), [1.3, 2.4], FANS, 0.05, REEF),
  ...strew(12, knolly, [1.1, 2], FANS, 0.05, FAR),
].map((spot) => ({ ...spot, turn: Math.PI / 2 + between(-0.45, 0.45) }))
const spongeSpots = [
  ...strew(68, (x, z) => open(x, z) && rocky(x, z) > 0.25, [1, 2], SPONGES, 0.05, REEF),
  ...strew(16, knolly, [1, 1.8], SPONGES, 0.05, FAR),
]
// The kelp stands on the rock behind the reef's crest and along the lip of the drop-off, all
// leaning the one way with the current; it rises against the light from the surface.
const KELP = ["#ffffff", "#e8e4cc", "#f4ecd0"]
const kelpSpots = [
  ...strew(46, (x, z) => open(x, z, 4) && clearForKelp(x, z) && x > reefX(z) - 4 && reefAlong(z) > 0.5, [0.8, 1.4], KELP, 0.02, [10, 75, 90, -100]),
  ...strew(40, (x, z) => open(x, z, 4) && clearForKelp(x, z) && lipShare(x, z) > 0.5, [0.8, 1.3], KELP, 0.02, [-36, -10, 90, -240]),
].map((spot) => ({ ...spot, turn: between(-0.3, 0.3) }))
const rockSpots = [
  ...strew(60, (x, z) => open(x, z, 1) && rocky(x, z) > 0.3, [0.5, 1.8], ROCKS, 0.35, REEF),
  ...strew(40, (x, z) => open(x, z, 1) && (knollShare(x, z) > 0.2 || random() < 0.1), [0.3, 1.1], ROCKS, 0.35, [-40, 50, 60, -240]),
  // Boulders along the lip, breaking its line.
  ...strew(30, (x, z) => open(x, z, 1) && lipShare(x, z) > 0.4, [1.2, 3], ROCKS, 0.4, [-36, -10, 90, -240]),
]
const starSpots = strew(36, (x, z) => Math.abs(height(x, z)) < 0.8 && !nearWreck(x, z, 0.5) && bellClear(x, z) > 2.5 && Math.abs(x - SWIM) > 3, [0.8, 1.3], STARS, 0.02)

// Reef round the far side of the bell's clearing, behind it from both places it is seen from.
const SEEN = [[-0.42, 0.91], [1, 0]]
for (let index = 0; index < 60; index++) {
  const a = between(0, Math.PI * 2)
  const [dx, dz] = [Math.cos(a), Math.sin(a)]
  if (dx * SEEN[0][0] + dz * SEEN[0][1] > -0.4 || dx * SEEN[1][0] + dz * SEEN[1][1] > 0.3) continue
  const r = between(8, 16)
  const [x, z] = [BELL.x + dx * r, BELL.z + dz * r]
  if (!clearOfStops(x, z)) continue
  const kind = index % 4
  const scale = between(0.9, 1.8)
  if (kind === 0) headSpots.push({ at: ground(x, z, -0.2 * scale), turn: between(0, 6), scale, tint: pick(HEADS) })
  if (kind === 1) spongeSpots.push({ at: ground(x, z, -0.05 * scale), turn: between(0, 6), scale, tint: pick(SPONGES) })
  if (kind === 2) fanSpots.push({ at: ground(x, z, -0.05 * scale), turn: Math.PI / 2 + between(-0.45, 0.45), scale, tint: pick(FANS) })
  if (kind === 3) rockSpots.push({ at: ground(x, z, -0.35 * scale), turn: between(0, 6), scale, tint: pick(ROCKS) })
}

// The reef has taken the wreck too: corals, fans and sponges on its rail.
for (const [s, v, kind] of [[0.18, 0, "fan"], [0.3, 0, "head"], [0.46, 0, "fan"], [0.24, 1, "sponge"], [0.4, 1, "head"], [0.12, 1, "fan"], [0.52, 0, "sponge"]]) {
  const at = onWreck(hullPoint(s, v, 0.05))
  const spot = { at, turn: between(0, 6), scale: between(0.6, 0.9) }
  if (kind === "fan") fanSpots.push({ ...spot, turn: Math.PI / 2 + between(-0.4, 0.4), tint: pick(FANS) })
  if (kind === "head") headSpots.push({ ...spot, tint: pick(HEADS) })
  if (kind === "sponge") spongeSpots.push({ ...spot, tint: pick(SPONGES) })
}

export const SCATTER = [
  { geometry: heads.geometry(), spots: headSpots },
  { geometry: stag.geometry(), spots: stagSpots },
  { geometry: table.geometry(), spots: tableSpots },
  { geometry: fan.geometry(), spots: fanSpots },
  { geometry: sponge.geometry(), spots: spongeSpots },
  { geometry: kelp.geometry(), spots: kelpSpots },
  { geometry: rock.geometry(), spots: rockSpots },
  { geometry: star.geometry(), spots: starSpots },
]

// No water sheet: the visitor is in the water. What drifts in it is specks sinking slowly and a
// few bubbles on their way up to the light.
export const WATER = []
// What hangs in the water and the bubbles that climb through it part round the visitor's hand;
// and air still leaves the wreck's hold, in a column that turns as it climbs.
const VENT = onWreck([0, 1.2, 1])
export const AIR = [
  { kind: "dust", count: 420, box: [30, 16, 30], size: 0.045, fall: 0.06, drift: 0.35, glow: 0, color: "#d4e6e0", opacity: 0.55, shy: 0.1 },
  { kind: "bubbles", count: 50, box: [26, 20, 26], size: 0.09, fall: -0.9, drift: 0.2, color: "#e6f5f2", opacity: 0.6, shy: 0.14 },
  { kind: "bubbles", count: 130, at: [VENT[0], VENT[1] + 9, VENT[2]], box: [3.6, 18, 3.6], swirl: 0.16, funnel: 0.8, size: 0.2, fall: -1.5, drift: 0.12, color: "#e6f5f2", opacity: 0.7, shy: 0.14 },
]
// The sun comes down through the swell in shafts: a few along the swim and over the reef, the
// wreck and the bell, each from just under the surface to the bed.
export const BEAMS = [
  [SWIM + 9, 44, 5], [SWIM - 6, 22, 3.5], [SWIM + 16, 2, 4.5], [SWIM - 9, -24, 3], [SWIM + 12, -52, 5.5], [SWIM - 4, -82, 3.5],
  [WRECK.x - 6, WRECK.z + 8, 6], [WRECK.x + 5, WRECK.z - 10, 3.5], [SWIM + 4, -158, 4], [BELL.x + 7, BELL.z + 6, 5], [BELL.x - 12, BELL.z - 8, 3.5],
].map(([x, z, wide]) => ({ through: [x, SURFACE - 2, z], roof: true, width: wide, length: SURFACE + 4, color: "#bfeee6", strength: 0.07, fade: 0.9 }))

// One lamp, inside the bell, for the warm pool it throws on the step and the sand.
export const LAMPS = [{ at: [BELL.x, bellFoot + 0.5, BELL.z], color: PAINT.lit, power: 45, reach: 14 }]

// Thick water: the air is eight times the open country's, so things fade to blue within a
// hundred metres. The light comes from high overhead (the theme), so shadows fall straight down;
// they are worked out over the patch the camera sees, with the sun brought in to that size.
export const ASSETS = []
// The reef is nearly all scattered coral, so the shade is told where the swim goes.
export const SETTING = { fog: 8, shadow: [40, 110], sunAt: 160, bias: [-0.0003, 0.08], near: 0.2, shadeBox: [-34, -3, -215, 52, 15, 72] }
