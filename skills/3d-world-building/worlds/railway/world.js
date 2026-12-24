// A valley in the high alps in autumn, and the railway that crosses it: a stone viaduct over the
// gorge, a tunnel at one end and a timber halt at the other. It is here as an example of scale:
// ten kilometres of mountains, and one small red train.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up, the heads of the rails at 0. The ground is relief.js, the line line.js, the stonework
// viaduct.js; the train and what the mountains are painted with are drawn by Alps.js.
import { createBuilder, seeded } from "./build.js"
import { strew } from "./flora.js"
import { VIADUCT, nearLine, onLine, yaw } from "./line.js"
import { RIVER, height, washAt } from "./relief.js"
import { ASHLAR, CRAG, CROWNS, DRESSED, RIVETED } from "./stonework.js"
import { SURFACES, useSurface } from "./surface.js"
import { STUFF } from "./surfaces.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"
import { BufferAttribute } from "three"
import { CLIFFS, LEDGES, onWalls } from "./cliffs.js"
import { meadow, shingle } from "./meadow.js"
import { HOUSE, barrow, cases, halt, onDeck, platform, post, seat, signpost, trough, tub } from "./halt.js"
import { portal } from "./portal.js"
import { MASTS, MAST_OFF, SLEEPERS, mast, track } from "./track.js"
import { posts, viaduct } from "./viaduct.js"
import { DARK, GOLD, conifer, shrub, spire } from "./woods.js"

const noise = createNoise(5)

// Five stuffs of this world's own, which stonework.js draws: squared stone laid in courses, one stone
// dressed with a hammer, riveted plate, the mountains' rock, and a wood seen from above. (The last
// two are read by land.js alone.)
SURFACES.ashlar = { span: 9.6, rough: 0.9, vary: 0.08, bump: 1, dark: 0.62, light: 1.2, with: 0.5, laid: true }
SURFACES.crag = SURFACES.crowns = { span: 1, rough: 0.9, vary: 0, bump: 1, dark: 1, light: 1 }
SURFACES.dressed = { span: 1.5, rough: 0.92, vary: 0.06, bump: 1, dark: 0.66, light: 1.16, laid: true }
SURFACES.riveted = { span: 1, rough: 0.3, vary: 0.1, bump: 1, dark: 0.55, light: 1.04, laid: true }
Object.assign(STUFF, { ashlar: ASHLAR, crag: CRAG, crowns: CROWNS, dressed: DRESSED, riveted: RIVETED })
for (const name of ["crag", "crowns", "rock", "turf"]) useSurface(name)

// The net first and its heights after: createTerrain asks for five round every point, to know how
// steep it is, and this ground's material reads that for itself.
const flat = createTerrain({
  x: [[-4800, 130], [-1500, 48], [-420, 17], [-130, 4.2], [130, 4.2], [420, 14], [1500, 48], [4800, 130]],
  z: [[-7000, 160], [-5900, 44], [-4300, 44], [-1500, 27], [-420, 8.5], [-230, 4], [80, 4], [320, 16], [900, 56], [2400, 130]],
  height: () => 0,
  paint: () => "#ffffff",
})
const { places } = flat.grid
for (let index = 0; index < places.length; index += 3) places[index + 1] = height(places[index], places[index + 2])
flat.geometry.computeVertexNormals()
flat.geometry.computeBoundingSphere()
export const TERRAIN = { ...flat, heightAt: height }
const { lieAt } = TERRAIN

const b = createBuilder()
viaduct(b, lieAt)
posts(b)
portal(b)
track(b, lieAt)
platform(b)
onDeck(b, HOUSE.s, HOUSE.off, 0, () => halt(b))
onDeck(b, 317.5, 3.7, 0, () => post(b))
onDeck(b, 321.6, 6.2, 0.35, () => barrow(b))
onDeck(b, 319.1, 4.2, 1.9, () => cases(b))
onDeck(b, 317.2, 11.2, 0.12, () => trough(b))
onDeck(b, 319.5, 7.6, 0, () => tub(b))
onDeck(b, 332.5, 7.6, 0, () => tub(b))
onDeck(b, 314.6, 11.9, Math.PI + 0.5, () => signpost(b))
onDeck(b, 293, 11.2, 0, () => seat(b))
export const BUILT = b.geometry()

// ---------------------------------------------------------------- the woods
const slope = (x, z) => Math.hypot(lieAt(x + 4, z) - lieAt(x - 4, z), lieAt(x, z + 4) - lieAt(x, z - 4)) / 8
function wooded(x, z, y, steepness = slope(x, z)) {
  if (y < RIVER + 5) return 0
  if (Math.abs(x) < 76 && z > -48 && z < 22) return 0
  // None within reach of the line, nor on the bank the eye keeps to on its way to the halt.
  if (x > 60 && x < 150 && z > -760 && z < 30) {
    const { away, off, s } = nearLine(x, z)
    if (away < 7 || (off > 0 && off < 15 && s > 130 && s < 264)) return 0
  }
  // The halt stands open, and the sun comes to it over the shoulder of the hill.
  if (x > 100 && x < 178 && z > -216 && z < -110) {
    const [along, across] = [(x - 112) * 0.704 + (z + 187) * 0.71, Math.abs((x - 112) * 0.71 - (z + 187) * 0.704)]
    if (along > -14 && along < 48 && across < 21) return 0
  }
  const clear = smoothstep(0.42, 0.6, noise.layered(x / 170, z / 170, 3))
  const high = 1 - smoothstep(330, 520, y + 160 * (noise(x / 240, z / 240) - 0.5))
  const steep = 1 - smoothstep(0.95, 1.5, steepness)
  const floor = y < 22 && steepness < 0.25 ? 0.35 : 1
  return clear * high * steep * floor
}
const golden = (x, z, y) => smoothstep(0.34, 0.62, noise.layered(x / 120 + 30, z / 120, 3) + 0.0004 * y)
const wood = (gold, within, share, count, size, apart, seed) => strew({
  count, within, size, seed, apart, sink: 0.4, ground: lieAt,
  keep: (x, z, y, random) => (random() < (gold ? golden(x, z, y) : 1 - golden(x, z, y))) && wooded(x, z, y) * share(x, z),
  tints: gold ? ["#ffffff", "#fff3d0", "#ffe2ae", "#f3eeb0", "#ffd9a0", "#e4eeb0"] : ["#ffffff", "#c8dcc8", "#e8f0d0", "#b8ccc8"],
})
const isNear = (x, z) => Math.hypot(x - 20, z - 40) < 340 || Math.hypot(x - 90, z + 250) < 210
const isClose = (x, z) => Math.hypot(x - 106, z - Math.min(-55, Math.max(-235, z))) < 52 || Math.hypot(x - 45, z) < 60 || Math.hypot(x - 92, z - 92) < 46
const isMiddling = (x, z) => Math.hypot(x - 20, z - 40) < 190 || Math.hypot(x - 90, z + 250) < 120
const ledges = (gold, share, size, where) => {
  const random = seeded(gold ? 71 : 72)
  // (None where the words of the close view stand before the wall.)
  return LEDGES.filter(() => random() < share).filter(([x, , z]) => where(x, z) && !(x > 50 && z > -46 && z < 14)).map(([x, y, z]) => ({ at: [x, y - 0.5, z], turn: random() * 6.28, scale: size[0] + random() ** 2 * (size[1] - size[0]), tint: gold ? "#ffeab8" : "#d8e4d0" }))
}
// Larches set down by hand: young ones along the brow over the viaduct's end, and on the bank behind
// the platform four whose shadows lie across it.
const beside = [[156, 13.5, 5], [159, 16, 7.5], [162.5, 14.5, 4], [151, 17, 6.5], [165, 19, 9.5], [172, 21, 10.5], [169, 17, 5.5], [270, 17.5, 16], [277, 15.5, 13], [283.5, 16.5, 14.5], [299, 15, 9]].map(([s, off, tall]) => {
  const [x, , z] = onLine(s, off)
  return { at: [x, lieAt(x, z) - 0.4, z], turn: s, scale: tall, tint: "#fff3d0" }
})
// And two mountain pines on the brow, where the head of the wall comes through the grass.
const brow = [[67.8, -3.2, -11.4, 2.5], [68.7, -1.9, -14.8, 2.2]].map(([x, y, z, scale]) => ({ at: [x, y, z], turn: z, scale, tint: "#ffffff" }))
const far = [-1500, -2300, 1500, 420]
const near = [-330, -470, 350, 390]
// What each point of the ground carries to its material: how thickly it is wooded, how golden, and
// how much water comes down it, and on the cliffs how far it lies back between what stands out.
for (const geometry of [TERRAIN.geometry, ...CLIFFS]) {
  const { position, normal } = geometry.attributes
  const land = new Uint8Array(position.count * 4)
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)]
    const up = Math.max(0.1, normal.getY(index))
    const high = y < 640 ? wooded(x, z, y, Math.sqrt(1 - up * up) / up) : 0
    land[index * 4] = high * 255
    land[index * 4 + 1] = high && golden(x, z, y) * 255
    land[index * 4 + 2] = washAt(x, z) * 255
    land[index * 4 + 3] = (geometry.userData.hollow?.[index] ?? 0) * 255
  }
  geometry.setAttribute("aLand", new BufferAttribute(land, 4, true))
}
const sleeper = createBuilder({ edge: 0.012 })
sleeper.box(0.23, 0.15, 1.9, { color: "#6b5240", is: "wood" })
const pole = createBuilder()
mast(pole)
export const SCATTER = [
  { geometry: sleeper.geometry(), spots: SLEEPERS },
  { geometry: pole.geometry(), spots: MASTS.map((s) => ({ at: onLine(s, MAST_OFF), turn: yaw(s) })) },
  // Beside the line and the eye with their twigs, further off plainer, and further yet plainer still.
  ...[[isClose, 3, { twigs: 9 }], [(x, z) => isMiddling(x, z) && !isClose(x, z), 1, {}], [(x, z) => isNear(x, z) && !isMiddling(x, z) && !isClose(x, z), 2, { boughs: 58 }]].flatMap(([where, seed, how]) => [
    { geometry: conifer({ seed, colors: GOLD, airy: true, spread: 0.175, clear: 0.08, ...(how.twigs && { boughs: 210 }), ...how }), spots: [...wood(true, near, where, 6800, [9, 21], 4, 10 + seed), ...ledges(true, 0.06, [3, 12], where), ...(how.twigs ? beside : [])] },
    { geometry: conifer({ seed: seed + 5, colors: DARK, spread: 0.155, ...(how.twigs && { boughs: 160 }), ...how }), spots: [...wood(false, near, where, 6800, [9, 23], 4, 20 + seed), ...ledges(false, 0.05, [3, 12], where)] },
  ]),
  { geometry: spire({ seed: 1, colors: GOLD, spread: 0.18 }), spots: wood(true, far, (x, z) => !isNear(x, z), 24000, [9, 21], 6, 31) },
  { geometry: spire({ seed: 2, colors: DARK }), spots: wood(false, far, (x, z) => !isNear(x, z), 24000, [10, 25], 6, 32) },
  // Mountain pine and young birch on the walls of the gorge, in drifts, wherever it is not sheer.
  ...[[["#0f1f14", "#5c7440"], 0.62, 4400, 0, [0.8, 2.3], ["#ffffff", "#d8e8c8", "#c4d8cc"]], [["#5c4310", "#dfae40"], 0.45, 2200, 30, [0.7, 1.8], ["#ffffff", "#ffe6b0", "#e6ecb0"]]].flatMap(([colors, full, count, from, size, tints], kind) => {
    const spots = onWalls(count, 7 + kind, ([x, y, z], up) => (y > RIVER + 7 && nearLine(x, z).away > 5.5 ? smoothstep(0.3, 0.62, up) * smoothstep(0.42, 0.6, noise.layered(x / 21 + from, (z + y) / 21, 2)) : 0)).map(([x, y, z], index) => ({ at: [x, y - 0.12, z], turn: index * 2.4, scale: size[0] + ((index * 0.618) % 1) ** 2 * (size[1] - size[0]), tint: tints[index % tints.length] }))
    // Those on the brow the eye passes over are made of finer stuff.
    const close = ({ at: [x, y, z] }) => Math.hypot(x - 62, y + 4, z + 2) < 44
    return [
      { geometry: shrub({ seed: 3 + kind, colors, full }), spots: spots.filter((spot) => !close(spot)) },
      { geometry: shrub({ seed: 3 + kind, colors, full, many: 700, fine: 0.42 }), spots: [...spots.filter(close), ...(kind ? [] : brow)] },
    ]
  }),
  ...meadow(lieAt),
  ...shingle(),
]

export const WATER = [{ at: [0, RIVER, -200], size: [420, 1500], color: "#1d8f94", shallow: "#8fc9bd", waves: 0.35, clear: 1.5, foam: 0.12, flow: [0, 1.6] }]
// Needles coming off the larches, at the halt and along the ledge before it.
const falling = { kind: "leaves", color: "#e9b23a", size: 0.055, fall: 0.55, drift: 1.1 }
export const AIR = [
  { ...falling, at: onLine(318, 2, 5), box: [44, 12, 44], count: 130 },
  { ...falling, at: onLine(196, 3, 5), box: [50, 12, 50], count: 110 },
]
export const LAMPS = []
export const ASSETS = []
export const SUN_TURN = 1.46 // the sun stands behind the right shoulder of anyone looking up the valley
export const SETTING = {
  sunY: 0.26,
  fog: 0.12, mist: 0, sunHaze: 0.2, floor: 0, shadow: [56, 560], // (Alps.js widens it where the view is wide)
  sunAt: 1500, ambient: 1.3,
  soft: 1.4,
  shadeBox: [-120, -70, -120, 130, 30, 60],
  clouds: { cover: 0.32, tall: 0.42, size: 0.9, soft: 0.28, at: [3.1, 1.7] },
  picture: { exposure: 1, contrast: 1.08, colour: 1.08, bloom: 0.35, reach: 1.4, corners: 0.4 },
}
export { VIADUCT }
export const EVERYTHING = 3.9
