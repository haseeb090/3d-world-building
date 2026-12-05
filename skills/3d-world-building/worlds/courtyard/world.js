// A courtyard garden: a captured place. The garden inside the walls is a scan (PLACES, drawn
// by the place kit), and what the scan could not have, the lane outside, the street face of
// the wall and the gate, is built in code round it. It is here as an example of the kind: a
// real cafe, hotel room or garden, captured on a phone, ridden on the same rails as any world.
//
// The package cannot carry a real scan, so this example's make.cjs computes a stand-in when the
// site is made and writes it to public/place/courtyard.spz. Replace that file with the owner's
// own scan (references/places.md says how) and move what is built here to meet it.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The visitor comes down the lane, in at the gate (+z) and walks toward -z.
import * as THREE from "three"
import { createBuilder } from "./build.js"

// The garden's measures, as make.cjs computed it: keep the two in step.
export const COURT = { half: 4.5, cap: 2.45, gate: 0.75 }
export const MAPLE = { x: 2.2, z: -2.0, crown: [2.0, 3.4, -1.9] }
export const LANTERN = { x: 0.55, z: -3.25 }
export const BENCH = { x: 3.75, z: 0.4, seat: 0.445 }
export const EVERYTHING = 4

// The scan. It keeps the light it was captured in (late afternoon, from the left and behind the
// gate), so the theme's sun is set to agree with it; nothing here can relight it.
export const PLACES = [
  {
    splat: "/place/courtyard.spz",
    at: [0, 0, 0],
    turn: 0,
    scale: 1,
    up: "y",
    // Inside the walls and down the lane: the camera never sees the scan from behind.
    walk: [[-4.1, 0.4, -4.1], [4.1, 2.6, 10.5]],
    // A weak machine draws at most this many of its 130,000 splats (Spark's level of detail picks which).
    lite: 50000,
  },
]

// The world's own colours, for what is built: the scan has its own.
const PAINT = {
  paving: "#a29d90", joint: "#7d786d", plaster: "#d3d8cf", stone: "#858077", tile: "#3b4046", timber: "#4b2f20", plank: "#5c3a27",
  iron: "#2c2d2e", sill: "#8f8a80", rain: "#8d958b", moss: "#55663f", paper: "#f3e2b8", hedge: "#3c5a2f", hedgeLight: "#56763c", trunk: "#4a3b30", pine: "#2f4a2c", tray: "#3a1d14", celadon: "#b7c8ae", cushion: "#2f3d58",
}

const STONES = ["#8a857b", "#7c776e", "#938d82"]

const b = createBuilder()

// A soft contact shadow, built: a flat disc darkest at its middle and fading out to the colour
// of what it lies on (`under`), so a thing set down does not float. Shadows from the sun are
// not drawn on a slow machine, and the scan takes none at all.
const shade = new THREE.Color()
function contact(into, at, radius, under, { dark = 0.5, scale = [1, 1] } = {}) {
  const rings = [1, 0.8, 0.6, 0.35, 0].map((r) => [r * radius, 0])
  into.lathe(rings, { at, scale: [scale[0], 1, scale[1]], sides: 24, paint: (x, y, z) => "#" + shade.set(under).multiplyScalar(1 - dark * Math.exp(-((Math.hypot(x, z) / radius) ** 2) * 3.2)).getHexString() })
}

// ---------------------------------------------------------------- the lane
// Paving stones in courses across the lane, their joints a shade darker.
b.slab(18, 6.2, { at: [0, -0.01, COURT.half + 3.4], color: PAINT.joint })
for (let row = 0; row < 11; row++) {
  const z = COURT.half + 0.6 + row * 0.55
  for (let x = -8.6 + (row % 2) * 0.35; x < 8.6; x += 0.7) b.box(0.66, 0.02, 0.51, { at: [x, -0.01, z], color: PAINT.paving })
}

// ---------------------------------------------------------------- the wall's street face
// The outside of what the scan shows from within: a course of stone blocks, lime plaster, a
// cap of tiles. The opening is the gate's.
const face = COURT.half + 0.18
// The gateposts stand just inside the scan's opening, so they frame it from both sides and hide
// its soft edge.
const POST = COURT.gate - 0.07
b.wall([-8, face], [8, face], 2.2, {
  thick: 0.3,
  openings: [{ at: 8 - POST + 0.08, width: 2 * POST - 0.16, sill: 0, head: 2.2 }],
  color: PAINT.plaster,
})
// Its plaster is limewash, weathered: rain run down from the cap in streaks and a damp band
// right under it, moss in patches at the foot, a faint mottle. The blocks are the plinth's only.
const tone = new THREE.Color()
const LIME = new THREE.Color(PAINT.plaster)
const RAIN = new THREE.Color(PAINT.rain)
const MOSS = new THREE.Color(PAINT.moss)
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const weathered = (x, y) => {
  const mottle = Math.sin(x * 2.1 + Math.sin(x * 0.7) * 3) * Math.sin(y * 3.3 + x) * 0.04
  const streak = Math.max(0, Math.sin(x * 5.3) * Math.sin(x * 1.7 + 1)) ** 2 * clamp01((y - 0.7) / 1.48) * 0.95
  const damp = 0.55 * Math.exp(-(2.18 - y) / 0.16)
  const moss = Math.exp(-(y - 0.54) / 0.18) * (0.5 + 0.5 * Math.sin(x * 3.1 + Math.sin(x * 1.3) * 2))
  return "#" + tone.copy(LIME).lerp(RAIN, clamp01(streak + damp + mottle + 0.05)).lerp(MOSS, clamp01(moss * 0.85)).getHexString()
}
for (const [from, to] of [[-8, -POST - 0.08], [POST + 0.08, 8]]) {
  const width = to - from
  const sheet = new THREE.PlaneGeometry(width, 1.64, Math.ceil(width * 5), 12).translate((from + to) / 2, 0.54 + 0.82, 0)
  b.add(sheet, { at: [0, 0, face + 0.152], paint: (x, y) => weathered(x, y) })
}
b.box(16, 0.54, 0.03, { at: [0, 0, face + 0.15], color: PAINT.joint })
b.box(16, 0.05, 0.22, { at: [0, -0.02, face + 0.25], color: PAINT.sill })
for (let course = 0; course < 2; course++) {
  for (let x = -8 + (course % 2) * 0.3; x < 7.9; x += 0.6) {
    const from = Math.max(x, -8)
    const to = Math.min(x + 0.57, 8)
    if (to > -POST - 0.1 && from < POST + 0.1) continue
    b.box(to - from - 0.02, 0.25, 0.035, { at: [(from + to) / 2, course * 0.27 + 0.01, face + 0.165], color: STONES[Math.floor(((x * 13 + course * 7) % 3 + 3) % 3)] })
  }
}
b.box(16, 0.05, 0.05, { at: [0, 2.12, face + 0.16], color: PAINT.timber })
for (const [from, to] of [[-8.1, -COURT.gate - 0.2], [COURT.gate + 0.2, 8.1]]) {
  // A ridged coping, two slopes the length of the wall (a hipped roof this long and thin would
  // peak in the middle, and its edges show against the sky as slivers).
  const at = (from + to) / 2
  for (const side of [1, -1]) b.box(to - from, 0.04, 0.43, { at: [at, 2.36, face + side * 0.19], turn: [side * 0.49, 0, 0], color: PAINT.tile })
  b.box(to - from, 0.07, 0.09, { at: [at, 2.465, face], color: PAINT.tile })
  // Bedded on mortar, and high enough that the scan's own cap behind it never shows over it.
  b.box(to - from, 0.14, 0.3, { at: [at, 2.2, face], color: PAINT.joint })
}
// A worn stone sill in the gateway.
b.box(1.7, 0.08, 0.5, { at: [0, 0, face], color: PAINT.sill })

// ---------------------------------------------------------------- the gate
// Two posts on stone footings, a beam, a roof of its own, a lamp beside it, and two leaves: a
// frame of dark timber, boards below, an open lattice above. The leaves are the moving kit's
// (MOVING, below): shut when the visitor comes down the lane, swung open as the ride walks up.
const LEAF = POST - 0.08 // each leaf closes half the opening, from its hinge to the middle
const leaf = (b, side) => {
  const wide = LEAF
  const x = (along) => -side * along
  for (const along of [0.035, wide - 0.035]) b.box(0.07, 2.0, 0.06, { at: [x(along), 0, 0], color: PAINT.timber })
  for (const [y, h] of [[0.04, 0.12], [1.22, 0.08], [1.92, 0.08]]) b.box(wide - 0.14, h, 0.06, { at: [x(wide / 2), y, 0], color: PAINT.timber })
  b.box(wide - 0.14, 1.06, 0.03, { at: [x(wide / 2), 0.16, 0], color: PAINT.plank })
  for (let groove = 1; groove < 4; groove++) b.box(0.012, 1.06, 0.034, { at: [x(0.07 + groove * 0.115), 0.16, 0], color: PAINT.timber })
  for (let slat = 0; slat < 5; slat++) b.box(0.024, 0.62, 0.03, { at: [x(0.12 + slat * 0.09), 1.3, 0], color: PAINT.plank })
  b.cylinder(0.02, 0.02, 0.04, { at: [x(wide - 0.1), 1.02, 0.05], turn: [Math.PI / 2, 0, 0], color: PAINT.iron, sides: 8 })
}
b.group({ at: [0, 0, face] }, () => {
  for (const side of [-1, 1]) {
    b.box(0.26, 0.12, 0.3, { at: [side * POST, 0, 0], color: PAINT.sill })
    b.box(0.17, 2.36, 0.2, { at: [side * POST, 0.1, 0], color: PAINT.timber })
    // A soft shadow where each post stands on the paving.
    contact(b, [side * POST, 0.001, 0.02], 0.3, PAINT.paving)
  }
  b.box(2 * POST + 0.3, 0.12, 0.22, { at: [0, 2.05, 0], color: PAINT.timber })
  b.box(2.5, 0.1, 0.18, { at: [0, 2.37, 0], color: PAINT.timber })
  b.group({ at: [0, 2.46, 0] }, () => b.roof(2.6, 1.15, 0.5, { flare: 0.22, color: PAINT.tile }))
  // Boarded underneath: a roof is a shell, and from the lane below its far corner would be open sky.
  b.box(2.56, 0.03, 1.11, { at: [0, 2.47, 0], color: PAINT.timber })
  // A lamp on a bracket beside the gate, on the side away from the hero copy.
  b.box(0.04, 0.04, 0.3, { at: [1.8, 1.98, 0.22], color: PAINT.iron })
  b.cylinder(0.006, 0.006, 0.12, { at: [1.8, 1.86, 0.34], color: PAINT.iron, sides: 5 })
  b.lathe([[0, 0], [0.07, 0.02], [0.08, 0.1], [0.05, 0.16], [0, 0.17]], { at: [1.8, 1.69, 0.34], color: PAINT.paper, glow: 0.8, sides: 12 })
})

// The leaves, each its own part hinged at its post. Open, each has swung out to the lane and
// back nearly flat against the wall's face.
export const GATE_OPEN = Math.PI - 0.45
const leaves = [-1, 1].map((side) => {
  const one = createBuilder()
  leaf(one, side)
  return { id: side < 0 ? "leafLeft" : "leafRight", geometry: one.geometry(), at: [side * LEAF, 0.05, face + 0.14] }
})

// ---------------------------------------------------------------- across the lane
// A clipped hedge and three pines: what the gate opens onto, seen on the way out.
const across = COURT.half + 6.9
b.box(17, 1.25, 0.9, { at: [0, 0, across], color: PAINT.hedge })
for (let x = -8; x <= 8; x += 0.8) b.ball(0.46, { at: [x, 1.2, across + ((x * 7) % 3) * 0.04], scale: [1, 0.55, 1], color: x % 1.6 ? PAINT.hedgeLight : PAINT.hedge, detail: 1 })
for (const [x, tall] of [[-5.2, 4.6], [1.6, 5.4], [6.3, 4.2]]) {
  b.cylinder(0.12, 0.17, tall * 0.55, { at: [x, 0, across + 1.6], color: PAINT.trunk, sides: 7 })
  for (let tier = 0; tier < 3; tier++) b.cone(1.25 - tier * 0.3, tall * 0.32, { at: [x, tall * (0.38 + tier * 0.17), across + 1.6], color: PAINT.pine, sides: 9 })
}

// ---------------------------------------------------------------- built inside the scan
// A tray set out on the scanned bench: a pot and two cups, and a cushion. Built in code, so lit
// by the theme, where the bench under them keeps its captured light.
b.group({ at: [BENCH.x - 0.02, BENCH.seat, BENCH.z - 0.3] }, () => {
  b.box(0.34, 0.018, 0.48, { color: PAINT.tray })
  contact(b, [0, 0.0185, 0.1], 0.1, PAINT.tray, { dark: 0.6 })
  for (const [x, z] of [[-0.07, -0.1], [0.07, -0.15]]) contact(b, [x, 0.0185, z], 0.05, PAINT.tray, { dark: 0.6 })
  b.lathe([[0, 0], [0.06, 0], [0.078, 0.04], [0.074, 0.085], [0.04, 0.105], [0, 0.11]], { at: [0, 0.018, 0.1], color: PAINT.iron, sides: 16 })
  b.tube([[0.06, 0.07, 0.1], [0.11, 0.1, 0.1], [0.13, 0.13, 0.1]], 0.009, { color: PAINT.iron })
  b.tube([[-0.05, 0.11, 0.1], [0, 0.17, 0.1], [0.05, 0.11, 0.1]], 0.006, { color: PAINT.iron })
  for (const [x, z] of [[-0.07, -0.1], [0.07, -0.15]]) b.lathe([[0, 0], [0.026, 0], [0.036, 0.05], [0.033, 0.052], [0, 0.046]], { at: [x, 0.018, z], color: PAINT.celadon, sides: 14 })
})
// A cushion, soft at its edges: a ball pressed flat, with its shadow on the bench under it.
b.ball(0.2, { at: [BENCH.x, BENCH.seat + 0.03, BENCH.z - 0.79], scale: [1, 0.2, 1.1], color: PAINT.cushion, detail: 3 })
// Where the tray and the cushion lie on the bench, for make.cjs: the scan's bench is shaded
// round them (a shadow on a scanned surface has to be in the scan).
export const ON_BENCH = [
  { x: BENCH.x - 0.02, z: BENCH.z - 0.3, w: 0.34, d: 0.48 },
  { x: BENCH.x, z: BENCH.z - 0.79, w: 0.4, d: 0.44 },
]

export const BUILT = b.geometry()

// A maple leaf that comes down onto the tray by the cups once the visitor is there: the moving
// kit's, posed by the home journey (journeys/home.js).
const fallen = createBuilder()
const lobes = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2
  const r = 0.034 * (0.55 + 0.45 * Math.abs(Math.cos(angle * 2.5)))
  return [Math.cos(angle) * r, Math.sin(angle) * r * 0.9]
})
fallen.extrude(lobes, 0.003, { color: "#b23a1e" })
fallen.box(0.004, 0.002, 0.03, { at: [0, 0.003, -0.045], color: "#6b3a1c" })
export const LEAF_REST = [BENCH.x - 0.15, BENCH.seat + 0.019, BENCH.z - 0.33]

export const MOVING = [...leaves, { id: "fallen", geometry: fallen.geometry(), at: LEAF_REST, turn: 0.5 }]

// Maple leaves falling from the crown and a few blown toward the gate, and steam off the spout:
// a few soft wisps rising slowly (held still in reduced motion, as everything in the air is).
export const AIR = [
  { kind: "leaves", count: 14, at: [0.4, 1.5, 3.2], box: [3, 3, 2.4], color: "#b8361d", size: 0.07, fall: 0.25, drift: 0.6, shy: 0.12 },
  // A few come over the wall into the lane, across the shut gate.
  { kind: "leaves", count: 10, at: [0.6, 1.9, 6.4], box: [5, 3.6, 3], color: "#b8361d", size: 0.07, fall: 0.22, drift: 0.7, shy: 0.12 },
  { kind: "leaves", count: 80, at: [MAPLE.crown[0], 2.2, MAPLE.crown[2]], box: [5, 4.4, 4.6], color: "#a8271c", size: 0.07, fall: 0.32, drift: 0.45, shy: 0.12 },
  { kind: "dust", count: 26, at: [BENCH.x + 0.12, BENCH.seat + 0.3, BENCH.z - 0.2], box: [0.1, 0.3, 0.1], color: "#f2f4f0", size: 0.035, fall: -0.05, drift: 0.04, glow: 0, opacity: 0.42, maxPx: 70, shy: 0.1 },
]

// A small open-air place: shadows worked out over a few metres with hardly any offset, a camera
// that can stand close to things, and clear air.
export const SETTING = { sun: 1, ambient: 1.25, fog: 1, shadow: [10, 18], sunAt: 40, bias: [-0.0003, 0.02], near: 0.05 }

// A world file names all eight things the scene takes: the scan stands for most of them.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const LAMPS = []
export const ASSETS = []
