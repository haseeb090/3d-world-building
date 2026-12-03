// A harbour: a quay of warehouses, jetties on posts, boats at their moorings, a breakwater out to
// a lighthouse, and a town on the hill behind. It is here as an example of a world where land
// meets water: one terrain whose height runs from hills to sea bed, one sheet of water over it,
// a quay wall built where the two meet, and the same boat set down a dozen times.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The home journey walks south along the quay (toward -z), with the bay on the right.
import { createBuilder, seeded } from "./build.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  quay: "#d6cfbf", stone: "#c4baa6", stoneDark: "#9c927f", road: "#a9a59b", grass: "#8db56f", grassDark: "#74a05c",
  rock: "#9a958a", sand: "#dccb9f", seabed: "#a9a184", water: "#3f8fb0",
  walls: ["#e9c46a", "#c8553d", "#6f98b4", "#f1ede4", "#8aa77a", "#e8a07a"], roof: "#59636c", roofWarm: "#a5483a",
  timber: "#7a5638", timberDark: "#4f3a2a", lit: "#ffe2a6", glass: "#9cc9db",
  crane: "#e8a23a", craneDark: "#3d4a52", hull: "#f4f1ea", antifoul: "#b8473a", deck: "#b0845a", buoy: "#ff8c42",
  red: "#d24b3c", white: "#f6f4ee", lamp: "#fff1b8", leaf: "#5f9a55", leafLight: "#7db464", trunk: "#6b4a34",
}

const random = seeded(20261201)
const noise = createNoise(23)
const between = (low, high) => low + (high - low) * random()

// The quay's edge runs down x = SHORE: land to the left of it, the bay to the right.
export const SHORE = 12
export const QUAY = { top: 1.4, from: 60, to: -240 }
export const JETTIES = [-8, -78, -132]
export const LIGHTHOUSE = { x: 80, z: -300 }
export const EVERYTHING = 3.9

function height(x, z) {
  const hills = smoothstep(-40, -220, x)
  const land = QUAY.top + hills * (30 + 26 * noise.layered(x / 140, z / 140, 3)) + hills * 6 * (noise.layered(x / 30, z / 30, 3) - 0.5)
  // The sea bed shelves away from the quay, and rises again to a far headland across the bay.
  const sea = -5 - 9 * smoothstep(SHORE, 260, x) + 44 * smoothstep(250, 330, x) * (0.7 + 0.5 * noise.layered(x / 90, z / 90, 2))
  const toSea = smoothstep(SHORE - 2, SHORE + 5, x)
  return land * (1 - toSea) + sea * toSea
}
const steepAt = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2

export const TERRAIN = createTerrain({
  centre: [40, -120],
  size: [760, 760],
  cell: 5,
  height,
  paint(x, z, y, steep) {
    if (y < -0.6) return PAINT.seabed
    if (y < 0.9) return PAINT.sand
    if (x > SHORE - 30 && x < SHORE + 2 && z < QUAY.from && z > QUAY.to) return x > SHORE - 22 ? PAINT.quay : PAINT.road
    if (steep > 0.9) return PAINT.rock
    return noise(x / 30, z / 30) > 0.5 ? PAINT.grass : PAINT.grassDark
  },
})
export const heightAt = height
export const ground = (x, z, up = 0) => [x, height(x, z) + up, z]

const b = createBuilder()

// ---------------------------------------------------------------- the quay
// Its wall is built, not left to the terrain: a cliff one metre wide is finer than the terrain's
// cells can draw.
const QUAY_LENGTH = QUAY.from - QUAY.to
b.box(2.4, 6.6, QUAY_LENGTH, { at: [SHORE, -5.2, (QUAY.from + QUAY.to) / 2], color: PAINT.stone })
b.box(2.8, 0.25, QUAY_LENGTH, { at: [SHORE, QUAY.top, (QUAY.from + QUAY.to) / 2], color: PAINT.stoneDark })
for (let z = QUAY.from - 6; z > QUAY.to; z -= 12) b.cylinder(0.28, 0.32, 0.7, { at: [SHORE - 0.7, QUAY.top, z], color: PAINT.craneDark, sides: 10 })

// ---------------------------------------------------------------- warehouses
// A row along the quay, each a different colour, doors and windows facing the water. Their
// windows give a little light of their own, which shows as the day goes.
for (let index = 0, z = 44; z > -205; index++, z -= between(21, 25)) {
  if (index === 7) continue // a lane down to the water
  const h = between(7, 11)
  const x = SHORE - 24
  b.box(14, h, 18, { at: [x, QUAY.top, z], color: PAINT.walls[index % PAINT.walls.length] })
  b.roof(14.8, 18.8, between(3, 5), { at: [x, QUAY.top + h, z], flare: 0, color: index % 3 ? PAINT.roof : PAINT.roofWarm })
  b.box(0.2, 4.4, 6, { at: [x + 7.05, QUAY.top, z], color: PAINT.timber })
  for (const across of [-6.5, -3.8, 3.8, 6.5]) b.box(0.14, 1.5, 1.5, { at: [x + 7.06, QUAY.top + h - 3.4, z + across], color: PAINT.lit, glow: 0.8 })
}

// ---------------------------------------------------------------- jetties
for (const z of JETTIES) {
  b.box(36, 0.35, 3.6, { at: [SHORE + 18, 1.0, z], color: PAINT.timber })
  for (let x = SHORE + 4; x < SHORE + 36; x += 6) for (const side of [-1.6, 1.6]) b.cylinder(0.2, 0.2, 6.3, { at: [x, -5.2, z + side], color: PAINT.timberDark, sides: 8 })
}

// ---------------------------------------------------------------- cranes
const crane = (z) => b.group({ at: [SHORE - 7, QUAY.top, z] }, () => {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.8, 12, 0.8, { at: [sx * 3.5, 0, sz * 3.5], color: PAINT.crane })
  b.box(8.6, 1.0, 8.6, { at: [0, 12, 0], color: PAINT.crane })
  b.box(4, 3, 3.6, { at: [-1, 13, 0], color: PAINT.craneDark })
  // The jib is tipped up toward the water: a turn about z lifts its far end.
  b.box(30, 1.0, 1.4, { at: [3, 14.6, 0], turn: [0, 0, 0.2], color: PAINT.crane })
  b.tube([[-1, 16, 0], [4, 22, 0], [26, 20.5, 0]], 0.08, { color: PAINT.craneDark })
})
crane(-160)
crane(-186)

// ---------------------------------------------------------------- the breakwater and the light
// Stones laid along a curve from the end of the quay out to the lighthouse.
const curve = (t) => {
  const [a, c, d] = [[SHORE + 1, -236], [44, -236], [LIGHTHOUSE.x, LIGHTHOUSE.z]]
  const u = 1 - t
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * d[0], u * u * a[1] + 2 * u * t * c[1] + t * t * d[1]]
}
const STEPS = 16
for (let step = 0; step < STEPS; step++) {
  const [x0, z0] = curve(step / STEPS)
  const [x1, z1] = curve((step + 1) / STEPS)
  b.box(Math.hypot(x1 - x0, z1 - z0) + 0.8, 7.6, 6.5, { at: [(x0 + x1) / 2, -5.2, (z0 + z1) / 2], turn: -Math.atan2(z1 - z0, x1 - x0), color: step % 2 ? PAINT.stone : PAINT.stoneDark })
}
b.group({ at: [LIGHTHOUSE.x, 0, LIGHTHOUSE.z] }, () => {
  b.cylinder(7, 8, 8.4, { at: [0, -5.2, 0], color: PAINT.stoneDark, sides: 18 })
  // Stripes, painted point by point on the tower's own height.
  b.lathe([[3.1, 0], [2.3, 16], [0, 16]], { at: [0, 3.2, 0], sides: 24, paint: (x, y) => (Math.floor(y / 2.7) % 2 ? PAINT.red : PAINT.white) })
  b.cylinder(3.1, 3.1, 0.35, { at: [0, 19.2, 0], color: PAINT.craneDark, sides: 24 })
  b.cylinder(1.6, 1.6, 2.4, { at: [0, 19.55, 0], color: PAINT.lamp, glow: 1, sides: 16 })
  b.cone(2.1, 1.9, { at: [0, 21.95, 0], color: PAINT.red, sides: 16 })
  b.ball(0.3, { at: [0, 24.0, 0], color: PAINT.craneDark })
})

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down many times
// A boat, built once, pointing along +x. Its hull is painted below the waterline.
const boat = createBuilder()
boat.extrude([[-4.2, -1.4], [3, -1.4], [5.2, 0], [3, 1.4], [-4.2, 1.4]], 1.5, { flat: true, paint: (x, y) => (y < 0.55 ? PAINT.antifoul : PAINT.hull) })
boat.extrude([[-4, -1.2], [2.9, -1.2], [4.8, 0], [2.9, 1.2], [-4, 1.2]], 0.08, { at: [0, 1.5, 0], color: PAINT.deck })
boat.box(2.4, 1.5, 2.0, { at: [-1.6, 1.58, 0], color: PAINT.hull })
boat.box(2.6, 0.15, 2.2, { at: [-1.6, 3.08, 0], color: PAINT.roofWarm })
boat.box(0.1, 0.6, 1.4, { at: [-0.38, 2.2, 0], color: PAINT.glass })
boat.cylinder(0.07, 0.09, 5.5, { at: [0.9, 1.5, 0], color: PAINT.craneDark, sides: 6 })

const container = createBuilder()
container.box(6, 2.6, 2.4, { color: "#ffffff" })
container.box(6.1, 0.12, 2.5, { at: [0, 2.6, 0], color: "#d8d8d8" })

const house = createBuilder()
house.box(7, 5, 6, { color: "#ffffff" })
house.roof(7.6, 6.6, 2.4, { at: [0, 5, 0], flare: 0, color: "#8c939a" })
house.box(0.1, 1.2, 1.2, { at: [3.52, 2.6, 1.2], color: PAINT.lit, glow: 0.7 })

const tree = createBuilder()
tree.cylinder(0.18, 0.26, 2.4, { color: PAINT.trunk, sides: 6 })
tree.ball(1.8, { at: [0, 3.6, 0], color: PAINT.leaf })
tree.ball(1.2, { at: [0.9, 3.0, 0.4], color: PAINT.leafLight })

const rock = createBuilder()
rock.ball(1, { color: PAINT.rock, detail: 0, flat: true, scale: [1.3, 0.8, 1] })

const buoy = createBuilder()
buoy.cylinder(0.6, 0.7, 1.0, { color: PAINT.buoy, sides: 10 })
buoy.cone(0.45, 1.1, { at: [0, 1.0, 0], color: PAINT.buoy, sides: 10 })

const HULLS = ["#ffffff", "#d6ebf5", "#fbe3c4", "#e0f0d8", "#f6d9d4", "#e4e0f2"]
const boats = []
JETTIES.forEach((z, row) => {
  ;[10, 21, 31].forEach((x, index) => {
    const side = (index + row) % 2 ? 1 : -1
    boats.push({ at: [SHORE + x, -0.55, z + side * 4.4], turn: index % 2 ? 0 : Math.PI, scale: between(0.9, 1.2), tint: HULLS[(row * 3 + index) % HULLS.length] })
  })
})
for (let index = 0; index < 5; index++) boats.push({ at: [between(70, 190), -0.55, between(-40, -230)], turn: between(0, 6.3), scale: between(0.9, 1.3), tint: HULLS[index % HULLS.length] })

const containers = []
const BOXES = ["#c8553d", "#2f6f8f", "#e9c46a", "#5f7f5f", "#d9d4c8"]
for (let row = 0; row < 3; row++) for (let index = 0; index < 5; index++) {
  const stack = random() < 0.35 ? 2 : 1
  for (let level = 0; level < stack; level++) containers.push({ at: [SHORE - 14 - row * 3, QUAY.top + level * 2.72, -200 - index * 6.6], turn: 0, tint: BOXES[Math.floor(random() * BOXES.length)] })
}

function strew(count, fits, size, tints) {
  const spots = []
  for (let tries = 0; spots.length < count && tries < count * 60; tries++) {
    const x = between(-320, -38)
    const z = between(120, -420)
    if (!fits(x, z)) continue
    spots.push({ at: ground(x, z, -0.2), turn: between(-0.4, 0.4) + (tints ? 0 : between(0, 6)), scale: between(size[0], size[1]), tint: tints ? tints[Math.floor(random() * tints.length)] : undefined })
  }
  return spots
}
const HOUSES = ["#ffffff", "#f6e3c0", "#f3d0c4", "#d9e6ef", "#e7f0dc", "#f1e7d6"]
const along = []
for (let step = 0; step <= STEPS; step++) {
  const [x, z] = curve(step / STEPS)
  for (const side of [-1, 1]) along.push({ at: [x + between(-1, 1), -0.4, z + side * between(3.4, 4.4)], turn: between(0, 6), scale: between(0.9, 1.8) })
}

export const SCATTER = [
  { geometry: boat.geometry(), spots: boats },
  { geometry: container.geometry(), spots: containers },
  { geometry: house.geometry(), spots: strew(170, (x, z) => steepAt(x, z) < 0.55 && height(x, z) > 3, [0.8, 1.2], HOUSES) },
  { geometry: tree.geometry(), spots: strew(220, (x, z) => height(x, z) > 2, [0.8, 1.5]) },
  { geometry: rock.geometry(), spots: along },
  { geometry: buoy.geometry(), spots: [[40, -40], [52, -110], [44, -190], [96, -260]].map(([x, z]) => ({ at: [x, -0.5, z], turn: 0 })) },
]

// The sea, a little lively inside the breakwater.
export const WATER = [{ at: [200, 0, -120], size: [400, 760], color: PAINT.water, waves: 1.3 }]

// Morning on the coast: the sun and the sky do all of it, and the air is clear.
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const SETTING = {}
