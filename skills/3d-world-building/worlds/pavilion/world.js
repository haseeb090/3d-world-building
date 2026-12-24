// A house by a pool, from one morning to the evening: board-marked concrete, glass and walnut under
// a deep flat roof, in a clearing of birches and pines. It is here as an example of a building (the
// house itself is drawn in house.js), and of a page that goes through one day: the sun crosses it
// from stop to stop, and at the end the light comes from inside.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up
// from the water. The house looks out over the pool toward +z.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { birch } from "./birch.js"
import { bush, fern, grass, grow, leaf, pine, strew } from "./flora.js"
import { FLOOR, OPENING, POOL, ROOM, STEPS, TERRACE, buildHouse } from "./house.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

// The garden's own colours. The theme changes only the light that falls on them.
const PAINT = { lawn: "#566440", meadow: "#6f7046", gold: "#80713f", wood: "#4a4a30", far: "#3f4d34", rock: "#85847b", bed: "#1c2524", water: "#0d2023" }

const noise = createNoise(23)
const mix = (a, b, u) => a + (b - a) * u

// ---------------------------------------------------------------- the clearing
// Level round the house and the pool, then rolling; wooded hills behind, and open low country
// toward the evening sun, so that it can come in under the roof.
const beyond = (x, z) => Math.hypot(Math.max(Math.abs(x) - 20, 0), Math.max(z - 28, -14.5 - z, 0))
const inPool = (x, z) => Math.max(Math.abs(x) - 18.4, z - 26.2, -0.65 - z) < 0
function height(x, z) {
  if (inPool(x, z)) return -1
  const off = beyond(x, z)
  const r = Math.hypot(x, z + 4)
  const behind = 0.5 - (0.5 * (z + 4)) / Math.max(r, 1)
  const hills = smoothstep(34, 300, r) * (6 + 74 * behind ** 1.7) * (0.35 + 1.15 * noise.layered(x / 105 + 3, z / 105, 4))
  const roll = smoothstep(1, 24, off) * (1.7 * noise.layered(x / 19, z / 19, 3) - 0.35)
  return 0.045 + 0.09 * smoothstep(0, 5, off) * noise(x / 2.7, z / 2.7) + roll + hills
}
export const heightAt = height
export const ground = (x, z, up = 0) => [x, height(x, z) + up, z]

// Where the wood stands: all round, but for the clearing and a gap toward the evening sun.
const EVENING = (20 * Math.PI) / 180
const inGap = (x, z) => {
  const [dx, dz] = [x - 3, z + 4]
  let turn = Math.abs(Math.atan2(dx, dz) - EVENING)
  turn = Math.min(turn, Math.PI * 2 - turn)
  return dz > 0 && Math.hypot(dx, dz) * Math.sin(Math.min(turn, 1.5)) < 13 + 0.05 * Math.hypot(dx, dz)
}
const edge = (x, z) => 9 + 7 * noise(x / 13 + 9, z / 13)
const wooded = (x, z) => smoothstep(0, 7, beyond(x, z) - edge(x, z))

export const TERRAIN = createTerrain({
  x: [[-760, 40], [-150, 11], [-40, 2.2], [-18.55, 0.9], [-18.25, 0.3], [-12, 3], [12, 3], [18.25, 0.3], [18.55, 0.9], [40, 2.2], [150, 11], [760, 40]],
  z: [[-760, 40], [-160, 11], [-40, 2.2], [-13, 0.9], [-0.8, 0.9], [-0.5, 0.3], [8, 3], [26.05, 0.3], [26.35, 0.9], [44, 2.2], [150, 11], [560, 40]],
  height,
  is: "turf",
  trod: "soil",
  steep: "rock",
  from: 1.6,
  scale: 1.3,
  paint(x, z, y) {
    if (y < -0.5) return PAINT.bed
    const trees = wooded(x, z)
    const gold = noise(x / 5.3, z / 5.3) * smoothstep(-3, 6, beyond(x, z) - edge(x, z) + 6)
    if (beyond(x, z) > 90) return PAINT.far
    if (trees > 0.5) return [gold > 0.42 ? PAINT.gold : PAINT.wood, 0.7]
    if (gold > 0.5) return [PAINT.gold, 0.35]
    return noise(x / 7, z / 7) > 0.55 ? PAINT.meadow : PAINT.lawn
  },
})
const { lieAt } = TERRAIN

// ---------------------------------------------------------------- the house
const b = createBuilder({ edge: 0.003 })
buildHouse(b)
export const BUILT = b.geometry()

// The places the journeys name.
export { LEAVES } from "./house.js"
export const PLACES = {
  birch: [(OPENING.x[0] + OPENING.x[1]) / 2, FLOOR, (OPENING.z[0] + OPENING.z[1]) / 2],
  steps: STEPS, room: ROOM, terrace: TERRACE, pool: POOL,
}
export const EVERYTHING = 3.9

// ---------------------------------------------------------------- what grows
const stones = (seed) => {
  const rock = createBuilder()
  rock.ball(1, { color: PAINT.rock, detail: 4, is: "rock", size: 0.7, scale: [1.35, 0.72, 1] })
  const built = rock.geometry()
  const points = built.attributes.position
  for (let index = 0; index < points.count; index++) {
    const [x, y, z] = [points.getX(index), points.getY(index), points.getZ(index)]
    const push = 0.76 + 0.42 * noise.layered(x * 1.1 + seed * 5 + y, z * 1.1 + y * 0.8, 3)
    points.setXYZ(index, x * push, y * push, z * push)
  }
  built.computeVertexNormals()
  return built
}
const GOLDEN = ["#66742a", "#c9b440", "#e9c94f"]
const GREEN = ["#536a2a", "#a7b148", "#d6bf4c"]
const tints = ["#ffffff", "#eef0d6", "#fff1cf", "#e2e8c8"]
const clear = (x, z) => beyond(x, z) > 1.5
const wood = (x, z) => wooded(x, z) > 0.4 && !inGap(x, z)
const spot = (x, z, scale = 1, turn = x * 3.7) => ({ at: [x, lieAt(x, z) - 0.12, z], turn, scale })

// Birches along the edge of the wood, near enough to know one from another, set down by hand.
const random = seeded(77)
const EDGE = [
  [-25.5, -9.5], [-28.4, -15.2], [-22.6, -18.6], [-31.5, -7.2], [-17.2, -22.4], [-11.4, -21.2], [-6.2, -25.6], [-1.4, -21.8], [4.6, -24.4], [9.4, -20.6], [15.2, -23.2], [20.4, -18.8],
  [24.8, -12.6], [27.2, -6.4], [31.6, -14.8], [29.2, 1.8], [33.8, 6.6], [-29.8, 1.4], [-34.2, 7.8], [-28.2, 13.6], [-31.4, 21.6], [30.6, 14.4], [-24.2, 33.6], [-13.8, 37.4], [-3.4, 36.2], [6.8, 39.6],
]
const nearBirches = [1, 2, 3].map((seed) => ({
  geometry: birch({ seed, height: [11.5, 10, 12.5][seed - 1], stems: [1, 2, 1][seed - 1], spread: [4.6, 5, 4.4][seed - 1], leaves: 2700, leaf: 0.26, fine: 0.4, colors: seed === 2 ? GREEN : GOLDEN }),
  lite: birch({ seed, height: [11.5, 10, 12.5][seed - 1], stems: [1, 2, 1][seed - 1], spread: [4.6, 5, 4.4][seed - 1], leaves: 1600, leaf: 0.32, fine: 0.1, colors: seed === 2 ? GREEN : GOLDEN }),
  spots: EDGE.filter((_, index) => index % 3 === seed - 1).map(([x, z]) => ({ ...spot(x, z, mix(0.82, 1.12, random())), tint: tints[Math.floor(random() * 4)] })),
}))
const all = { ground: lieAt, tints, sink: 0.15 }
const farBirches = [4, 5].map((seed) => ({
  geometry: birch({ seed, height: 12, leaves: 300, leaf: 0.78, fine: 0, colors: seed === 4 ? GOLDEN : GREEN }),
  lite: birch({ seed, height: 12, leaves: 260, leaf: 0.85, fine: 0, colors: seed === 4 ? GOLDEN : GREEN }),
  spots: strew({ ...all, count: 1500, within: [-170, -210, 170, 110], keep: (x, z) => wood(x, z) && beyond(x, z) > 17 && noise(x / 24 + 4, z / 24) > 0.46 && (beyond(x, z) < 60 || z < -40) && 0.25, size: [0.75, 1.3], seed: 30 + seed, apart: 3.4 }),
}))
const pines = (seed, count, within, keep, look, size) => ({ geometry: pine({ seed, height: 15, colors: ["#16291e", "#4d6b40"], ...look }), lite: pine({ seed, height: 15, colors: ["#16291e", "#4d6b40"], tiers: 7, spread: look.spread }), spots: strew({ ...all, count, within, keep, size, seed: 10 + seed, apart: 3 }) })

// The same tree for the hill, where a hundred stand behind one another: ragged skirts and no more.
const farPine = (seed) => {
  const dice = seeded(seed)
  const wide = (y) => 0.25 + 3.2 * (1 - y / 15) ** 0.85
  const points = []
  for (let tier = 0; tier < 7; tier++) {
    const hem = 15 * (0.05 + 0.125 * tier)
    const top = Math.min(15, hem + 4.4 - 0.2 * tier)
    const rim = Array.from({ length: 10 }, (_, at) => {
      const turn = ((at + 0.35 * dice() + tier * 0.4) / 10) * Math.PI * 2
      const r = wide(hem) * (at % 2 ? 0.5 : 0.85 + 0.35 * dice())
      return [Math.cos(turn) * r, hem + (at % 2 ? 0.75 : 0.5 * dice()), Math.sin(turn) * r]
    })
    rim.forEach((from, at) => points.push(0, top, 0, ...rim[(at + 1) % 10], ...from))
  }
  const skirts = new THREE.BufferGeometry()
  skirts.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  skirts.computeVertexNormals()
  const tree = createBuilder()
  tree.add(skirts, { rough: 0.95, paint: (x, y, z) => (Math.hypot(x, z) < 0.1 ? "#16291e" : Math.hypot(x, z) > wide(y) * 0.75 ? "#48663c" : "#2a4230") })
  return tree.geometry()
}
const hill = (seed, count, within, keep, size) => ({ geometry: farPine(seed), shadow: false, spots: strew({ ...all, count, within, keep, size, seed: 50 + seed, apart: 3.2 }) })

const fallen = createBuilder()
grow(fallen, leaf({ length: 0.05, width: 0.036, color: "#d9b43c", tip: "#c08a2a", fold: 0.18, curl: 0.25, steps: 1, twice: false }))
export const SCATTER = [
  // The one that stands on the terrace and goes up through the roof.
  { geometry: birch({ seed: 9, height: 9.6, stems: 3, spread: 5.4, clear: 0.42, leaves: 7600, leaf: 0.15, fine: 1, lean: 0.02, trunk: 0.098, colors: GOLDEN }), spots: [{ at: [-7.75, FLOOR - 0.06, -3.3], turn: 0.7, scale: 1 }] },
  ...nearBirches,
  ...farBirches,
  pines(1, 150, [-52, -50, 52, 56], (x, z) => wood(x, z) && beyond(x, z) > 17 && 0.16, { tiers: 14, needles: true, spread: 5.6 }, [0.7, 1.1]),
  pines(4, 420, [-90, -90, 90, 90], (x, z) => wood(x, z) && beyond(x, z) > 30 && 0.6, { tiers: 11, spread: 6 }, [0.7, 1.2]),
  pines(2, 700, [-120, -110, 120, 100], (x, z) => wood(x, z) && beyond(x, z) > 42 && beyond(x, z) < 72 && 0.8, { tiers: 6, spread: 6.6 }, [0.7, 1.35]),
  hill(3, 6400, [-250, -300, 250, -60], (x, z) => wood(x, z) && beyond(x, z) > 72 && Math.abs(x) < 70 - z * 0.75 && 0.8, [0.7, 1.35]),
  hill(4, 1500, [-300, -60, 300, 330], (x, z) => wood(x, z) && beyond(x, z) > 72 && 0.5, [0.6, 1.1]),
  { geometry: bush({ seed: 3, height: 1.1, leaves: 220, colors: ["#3d5226", "#9a9a45"] }), spots: strew({ ...all, count: 420, within: [-70, -60, 70, 70], keep: (x, z) => beyond(x, z) > 9 && wooded(x, z) > 0.1 && !inGap(x, z) && 0.5, size: [0.5, 1.5], seed: 71 }) },
  { geometry: fern({ length: 0.85, colors: ["#3a5427", "#a3a048"] }), near: 60, spots: [
    ...strew({ ...all, sink: 0.02, count: 520, within: [-42, -34, 42, 46], keep: (x, z) => beyond(x, z) > 5 && noise(x / 6, z / 6) > 0.5 && 0.8, size: [0.7, 1.4], seed: 72 }),
    ...[[-8.75, -4.25, 0.72], [-8.3, -4.35, 0.5], [-6.85, -2.4, 0.66], [-8.85, -2.45, 0.5], [-6.95, -4.2, 0.55]].map(([x, z, scale]) => ({ at: [x, FLOOR - 0.06, z], turn: x * 9, scale })),
  ] },
  // Long grass round the clearing, short beside the stone.
  { geometry: grass({ seed: 1, blades: 8, height: 0.4, spread: 0.9, width: 0.034, colors: ["#3d4d20", "#97a049", "#c8b36a"] }), near: 46, shadow: false, spots: strew({ ...all, sink: 0.03, count: 16000, within: [-44, -34, 44, 50], keep: (x, z) => !inPool(x, z) && Math.max(Math.abs(x) - 18.75, z - 26.55, -13 - z) > 0 && mix(0.95, 0.25, smoothstep(6, 26, beyond(x, z))), size: [0.45, 1.25], seed: 73 }) },
  { geometry: grass({ seed: 2, blades: 15, height: 0.75, spread: 0.6, width: 0.02, bend: 0.75, heads: 3, colors: ["#4a5526", "#b0a65a", "#d3bd7e"] }), near: 60, spots: strew({ ...all, sink: 0.03, count: 5200, within: [-40, -30, 40, 46], keep: (x, z) => beyond(x, z) > 1.2 && noise(x / 5 + 7, z / 5) > 0.6 && smoothstep(24, 8, beyond(x, z)), size: [0.7, 1.35], seed: 74 }) },
  { geometry: stones(4), spots: [[-20.6, -3.4, 1.05], [-19.7, -1.9, 0.5], [-23.4, 1.2, 0.72], [20.9, -6.6, 1.25], [19.6, -4.6, 0.6], [22.8, 0.8, 0.8], [20.1, 9.6, 0.55], [-20.3, 12.8, 0.62], [16.9, -13.4, 0.9], [-16.2, 27.8, 0.7]].map(([x, z, scale]) => ({ at: [x, lieAt(x, z) - 0.16 * scale, z], turn: x * 5, scale })).concat([[-7.05, -3.55, 0.24], [-6.8, -3.2, 0.15], [-8.6, -3.0, 0.19]].map(([x, z, scale]) => ({ at: [x, FLOOR - 0.03, z], turn: x * 5, scale }))) },
  // Leaves come down all day: on the paving, on the slabs, on the water.
  { geometry: fallen.geometry(), shadow: false, near: 30, spots: [
    ...strew({ count: 260, within: [TERRACE.x[0] + 0.1, TERRACE.z[0] + 0.2, ROOM.x[0] - 0.2, TERRACE.z[1] - 0.1], ground: () => FLOOR + 0.004, keep: (x, z) => 0.16 + 0.9 * Math.exp(-(((x + 6.6) / 1.9) ** 2) - ((z + 4) / 1.7) ** 2), size: [0.7, 1.3], seed: 81 }),
    ...strew({ count: 150, within: [-11, 1.9, 13, 24], ground: () => 0.004, keep: (x, z) => 0.18 + 0.82 * Math.exp(-(((x + 8) / 5) ** 2) - ((z - 4) / 5) ** 2), size: [0.8, 1.5], seed: 82 }),
    ...Array.from({ length: 22 }, () => ({ at: [STEPS.x + mix(-0.58, 0.58, random()), 0.199, STEPS.from - Math.floor(random() * STEPS.count) * STEPS.pace + mix(-0.5, 0.5, random())], turn: random() * 6.28, scale: mix(0.7, 1.2, random()) })),
  ] },
]

// ---------------------------------------------------------------- water, air and light
export const WATER = [{ at: [0, 0, 12.8], size: [36.5, 26.7], color: PAINT.water, waves: 0, foam: 0, clear: 1, bed: false }]
export const MIRROR = { y: 0, strength: 1, scale: 1, reach: 0.02 }
export const AIR = [
  { kind: "leaves", count: 20, at: [-6.4, 3.6, 0], box: [12, 7, 8], color: "#d8b13a", size: 0.036, fall: 0.3, drift: 0.55 },
]
export const LAMPS = []
export const ASSETS = []
export const SETTING = {
  fog: 2.6, mist: 15, mistTop: 0.85, sunHaze: 0.18, shadow: [24, 30], sunAt: 120, bias: [-0.0003, 0.02], near: 0.06, soft: 1.2,
  shadeBox: [-14.4, -0.1, -12.4, 14.4, 4.2, 3], bounce: 2, wind: 0.8,
  clouds: { cover: 0.34, tall: 0.25, size: 1.3, soft: 0.7 },
  picture: { exposure: 1.05, contrast: 1.07, colour: 1.04, shadows: "#9aa3a6", lights: "#fffaf0", bloom: 0.45, reach: 0.55, corners: 0.7, shafts: 0.12, vignette: 0.16 },
}
