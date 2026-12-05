// A temple approach: a gate, a path of stone lanterns, a pond with a bridge, a hall and a pagoda.
// It is here as an example of a place of buildings and gardens, made with nothing but the
// builder: swept roofs (`roof`), turned shapes (`lathe`: lantern posts, an urn), a railing run
// along a curve (`tube`), and the same lantern set down many times (SCATTER).
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The home journey walks toward -z, from the gate to the hall.
import { createBuilder, seeded } from "./build.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  vermilion: "#c9462f", timber: "#4a3426", plaster: "#efe8d6", tile: "#3a444c", stone: "#aaa79d", stoneDark: "#8b887f",
  moss: "#7f9c63", mossDeep: "#6a8a55", gravel: "#dbd4c0", sand: "#cbbf9e", gold: "#e3b250", glow: "#ffe2a3",
  maple: "#cf5630", mapleDeep: "#a93d27", pine: "#2f5d48", pineLight: "#3f7257", trunk: "#5b4030", bronze: "#6f6a52", water: "#5d9296",
}

const random = seeded(20261129)
const noise = createNoise(11)
const between = (low, high) => low + (high - low) * random()

// The places the journeys name. The path runs down x = 0.
export const GATE = { z: -10 }
export const POND = { x: 27, z: -62, radius: 15 }
export const HALL = { z: -142, floor: 1.5 }
export const PAGODA = { x: -36, z: -150 }
export const EVERYTHING = 3.9

// Level ground where people walk, wooded hills behind and to the sides, and a hollow for the pond.
function height(x, z) {
  const off = Math.max(Math.abs(x) - 48, -z - 178, z - 34, 0)
  const hills = smoothstep(0, 150, off) * (26 + 22 * noise.layered(x / 120, z / 120, 3))
  const hollow = -1.7 * (1 - smoothstep(POND.radius - 6, POND.radius, Math.hypot(x - POND.x, z - POND.z)))
  return hills + hollow + 0.14 * (noise(x / 5, z / 5) - 0.5)
}
const WATER_LEVEL = -0.5

export const TERRAIN = createTerrain({
  centre: [0, -80],
  size: [420, 440],
  cell: 3,
  height,
  paint(x, z, y) {
    if (y < WATER_LEVEL + 0.15) return PAINT.sand
    // The gravel court before the hall.
    if (Math.abs(x) < 24 && z < -98 && z > -170) return PAINT.gravel
    return noise(x / 14, z / 14) > 0.5 ? PAINT.moss : PAINT.mossDeep
  },
})
export const heightAt = height

const b = createBuilder()

// ---------------------------------------------------------------- the gate
b.group({ at: [0, 0, GATE.z] }, () => {
  for (const side of [-1, 1]) {
    b.cylinder(0.72, 0.8, 0.5, { at: [side * 3.3, 0, 0], color: PAINT.stoneDark, sides: 12 })
    b.cylinder(0.4, 0.46, 6.3, { at: [side * 3.3, 0.5, 0], color: PAINT.vermilion })
    // The top lintel turns up at its ends.
    b.box(2.2, 0.56, 0.74, { at: [side * 5.2, 6.72, 0], turn: [0, 0, side * 0.2], color: PAINT.vermilion })
    b.box(2.3, 0.2, 0.98, { at: [side * 5.25, 7.3, 0], turn: [0, 0, side * 0.2], color: PAINT.timber })
  }
  b.box(8.4, 0.5, 0.44, { at: [0, 5.0, 0], color: PAINT.vermilion })
  b.box(8.6, 0.56, 0.74, { at: [0, 6.5, 0], color: PAINT.vermilion })
  b.box(8.8, 0.2, 0.98, { at: [0, 7.06, 0], color: PAINT.timber })
  b.box(0.5, 1.0, 0.3, { at: [0, 5.5, 0], color: PAINT.vermilion })
})

// ---------------------------------------------------------------- the path
for (let z = 26; z > -104; z -= 1.7) {
  const stone = Math.round(z / 1.7)
  b.box(between(1.7, 2.1), 0.08, 1.52, { at: [(stone % 2 ? 0.16 : -0.16), 0.02, z], turn: between(-0.03, 0.03), color: stone % 3 ? PAINT.stone : PAINT.stoneDark })
}

// A bronze urn where the path meets the court: a profile turned about the vertical.
b.lathe([[0.0, 0], [0.62, 0], [0.5, 0.18], [0.34, 0.5], [0.62, 0.86], [0.86, 1.25], [0.8, 1.52], [0.92, 1.6], [0.86, 1.68], [0.0, 1.66]], { at: [0, 0, -106], color: PAINT.bronze, sides: 20 })

// ---------------------------------------------------------------- the pond's bridge
b.group({ at: [POND.x - 3, 0, POND.z + 2], turn: 0.5 }, () => {
  const arch = (x) => 1.55 - 0.028 * x * x
  for (let step = -6; step <= 6; step++) {
    const x = step * 1.2
    b.box(1.3, 0.18, 2.5, { at: [x, arch(x) - 0.45, 0], turn: [0, 0, -Math.atan(-0.056 * x)], color: PAINT.vermilion })
  }
  for (const side of [-1, 1]) {
    b.tube([-7.4, -6, -3, 0, 3, 6, 7.4].map((x) => [x, arch(x) + 0.55, side * 1.15]), 0.07, { color: PAINT.vermilion })
    for (const x of [-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2]) b.cylinder(0.07, 0.07, 1.0, { at: [x, arch(x) - 0.4, side * 1.15], color: PAINT.vermilion, sides: 6 })
  }
})

// ---------------------------------------------------------------- the hall
b.group({ at: [0, 0, HALL.z] }, () => {
  // A stone platform, and steps up to it from the court.
  b.box(31, HALL.floor, 21, { color: PAINT.stone })
  for (let step = 0; step < 5; step++) b.box(10, 0.3, 0.55, { at: [0, step * 0.3, 10.5 + (4 - step) * 0.55 + 0.27], color: PAINT.stoneDark })
  // Timber columns round a plastered hall with doors of vermilion.
  for (const x of [-12, -7.2, -2.4, 2.4, 7.2, 12]) for (const z of [-8, 8]) b.cylinder(0.3, 0.33, 4.7, { at: [x, HALL.floor, z], color: PAINT.timber, sides: 12 })
  for (const z of [-2.7, 2.7]) for (const x of [-12, 12]) b.cylinder(0.3, 0.33, 4.7, { at: [x, HALL.floor, z], color: PAINT.timber, sides: 12 })
  b.box(21.6, 3.9, 13, { at: [0, HALL.floor, 0], color: PAINT.plaster })
  for (const x of [-4.8, 0, 4.8]) b.box(3.4, 3.3, 0.2, { at: [x, HALL.floor, 6.56], color: PAINT.vermilion })
  for (const x of [-9.4, 9.4]) b.box(2.4, 1.5, 0.16, { at: [x, HALL.floor + 1.5, 6.56], color: PAINT.timber })
  b.box(25.6, 0.5, 17.4, { at: [0, HALL.floor + 4.7, 0], color: PAINT.timber })
  // Two swept roofs, one above the other.
  b.roof(33, 25, 5.4, { at: [0, HALL.floor + 5.2, 0], flare: 0.3, color: PAINT.tile })
  b.box(14, 1.7, 9.4, { at: [0, HALL.floor + 8.3, 0], color: PAINT.plaster })
  b.roof(21, 15.5, 4.6, { at: [0, HALL.floor + 10, 0], flare: 0.34, color: PAINT.tile })
  b.box(7.5, 0.4, 0.5, { at: [0, HALL.floor + 14.4, 0], color: PAINT.timber })
  for (const x of [-3.75, 3.75]) b.ball(0.42, { at: [x, HALL.floor + 14.9, 0], color: PAINT.gold, detail: 2 })
})

// ---------------------------------------------------------------- the pagoda
b.group({ at: [PAGODA.x, 0, PAGODA.z] }, () => {
  b.box(11, 0.9, 11, { color: PAINT.stone })
  let y = 0.9
  for (let tier = 0; tier < 4; tier++) {
    const width = 7 - tier * 1.15
    b.box(width, 3.1, width, { at: [0, y, 0], color: PAINT.plaster })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.34, 3.1, 0.34, { at: [(sx * width) / 2, y, (sz * width) / 2], color: PAINT.vermilion })
    b.roof(width + 5.2, width + 5.2, 2.1, { at: [0, y + 3.1, 0], flare: 0.4, color: PAINT.tile })
    y += 4.5
  }
  b.cylinder(0.1, 0.2, 4.6, { at: [0, y + 0.2, 0], color: PAINT.gold, sides: 8 })
  for (let ring = 0; ring < 4; ring++) b.cylinder(0.5 - ring * 0.08, 0.5 - ring * 0.08, 0.1, { at: [0, y + 1.1 + ring * 0.7, 0], color: PAINT.gold, sides: 14 })
})

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down many times
// A stone lantern: a post, a table, a box for the light, a roof of its own.
const lantern = createBuilder()
lantern.cylinder(0.5, 0.58, 0.22, { color: PAINT.stoneDark, sides: 6 })
lantern.lathe([[0.2, 0], [0.16, 0.5], [0.2, 1.05], [0.3, 1.16]], { at: [0, 0.22, 0], color: PAINT.stone, sides: 10 })
lantern.cylinder(0.5, 0.42, 0.16, { at: [0, 1.38, 0], color: PAINT.stone, sides: 6 })
lantern.box(0.5, 0.5, 0.5, { at: [0, 1.54, 0], color: PAINT.glow, glow: 0.9 })
lantern.roof(1.36, 1.36, 0.6, { at: [0, 2.04, 0], flare: 0.28, color: PAINT.stoneDark })
lantern.ball(0.12, { at: [0, 2.72, 0], color: PAINT.stone, detail: 1 })

const maple = createBuilder()
maple.tube([[0, 0, 0], [0.15, 1.4, 0.05], [-0.1, 2.6, 0.2]], 0.16, { color: PAINT.trunk, sides: 6 })
maple.ball(1.7, { at: [-0.1, 3.6, 0.2], scale: [1.25, 0.72, 1.2], color: PAINT.maple })
maple.ball(1.2, { at: [1.3, 3.1, -0.3], scale: [1.2, 0.7, 1.1], color: PAINT.mapleDeep })
maple.ball(1.1, { at: [-1.4, 3.0, 0.7], scale: [1.2, 0.7, 1.1], color: PAINT.maple })

// A pine in flat layers of needles, as they are pruned in a garden.
const pine = createBuilder()
pine.tube([[0, 0, 0], [0.3, 2.2, 0], [-0.1, 4.4, 0.2], [0.2, 6.4, 0]], 0.2, { color: PAINT.trunk, sides: 6 })
for (const [x, y, z, size] of [[0.9, 3.1, 0.2, 1.5], [-1.0, 4.3, -0.3, 1.7], [0.6, 5.5, 0.4, 1.5], [0.1, 6.7, 0, 1.3]]) pine.ball(size, { at: [x, y, z], scale: [1.3, 0.36, 1.2], color: size > 1.5 ? PAINT.pine : PAINT.pineLight })

const rock = createBuilder()
rock.ball(1, { color: PAINT.stoneDark, detail: 0, flat: true, scale: [1.2, 0.75, 1] })

const lanterns = []
// Set well back from the path: a lantern a couple of metres from the walker fills the view.
for (let z = 8; z > -96; z -= 13) for (const side of [-1, 1]) lanterns.push({ at: [side * 5.6, 0, z], turn: 0 })
for (const x of [-15, 15]) lanterns.push({ at: [x, 0, -112], turn: 0, scale: 1.25 })

const onGround = (x, z, sink = 0.1) => [x, height(x, z) - sink, z]
// Clear of the path, the court, the hall, the pagoda and the pond.
const clear = (x, z) => Math.abs(x) > 7 && !(Math.abs(x) < 27 && z < -96) && Math.hypot(x - PAGODA.x, z - PAGODA.z) > 12 && Math.hypot(x - POND.x, z - POND.z) > POND.radius + 2
function strew(count, where, size) {
  const spots = []
  for (let tries = 0; spots.length < count && tries < count * 60; tries++) {
    const [x, z] = where()
    if (clear(x, z)) spots.push({ at: onGround(x, z), turn: between(0, Math.PI * 2), scale: between(size[0], size[1]) })
  }
  return spots
}
const pondside = []
for (let stone = 0; stone < 22; stone++) {
  const angle = between(0, Math.PI * 2)
  const reach = POND.radius + between(-2.6, 0.6)
  pondside.push({ at: onGround(POND.x + Math.cos(angle) * reach, POND.z + Math.sin(angle) * reach, 0.25), turn: between(0, 6), scale: between(0.5, 1.5) })
}

export const SCATTER = [
  { geometry: lantern.geometry(), spots: lanterns },
  { geometry: maple.geometry(), spots: strew(34, () => [between(-46, 46), between(-176, 30)], [0.9, 1.6]) },
  { geometry: pine.geometry(), spots: strew(150, () => [between(-190, 190), between(-280, 110)], [1.0, 2.2]) },
  { geometry: rock.geometry(), spots: pondside },
]

// A still pond: the faintest stir.
export const WATER = [{ at: [POND.x, WATER_LEVEL, POND.z], size: [POND.radius * 2 + 2, POND.radius * 2 + 2], color: PAINT.water, waves: 0.25 }]

// Maple leaves coming down over the approach.
export const AIR = [{ kind: "leaves", count: 220, color: PAINT.maple, size: 0.24, shy: 0.12 }]

// The two great lanterns before the hall give light of their own, which shows as the day goes.
export const LAMPS = [-15, 15].map((x) => ({ at: [x, 2.3, -112], color: PAINT.glow, power: 40, reach: 22 }))

// Low, warm light: shadows worked out closer in than open country wants.
export const ASSETS = []
// The morning's mist still lies on the lawns and the pond, in banks that drift.
export const SETTING = { shadow: [40, 300], mist: 3.5, mistTop: 6 }
