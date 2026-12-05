// A botanical glasshouse cut open to the sky on one side. It is an interior with the long view
// and rhythm of a garden: iron structure, wet planting beds, and small working things.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

const PAINT = {
  paving: "#b5ad94", pavingDark: "#8d8876", iron: "#25434a", ironLight: "#41666b",
  glass: "#b9d9d2", stone: "#77766a", water: "#397f88",
  soil: "#4d3827", terracotta: "#a95e38", bench: "#9c6941", drawer: "#d8a25c",
  leaf: "#27654d", leafLight: "#70a96b", leafDark: "#174235", flower: "#e8c45c",
  brass: "#b98b42", sky: "#d5eee8",
}

export const HOUSE = { width: 18, depth: 40, eave: 6.2, ridge: 10.4 }
export const POOL = { x: 2.8, z: -7.5 }
export const BENCH = { x: -3.9, z: -19.5 }
export const PALM = { x: 3.8, z: -20.2 }
export const EVERYTHING = 3.9

const b = createBuilder()

// A pale path makes the house readable even in a bright look.
b.slab(32, 64, { at: [0, -0.04, -4], color: PAINT.sky })
b.slab(HOUSE.width, HOUSE.depth, { at: [0, 0, -4], color: PAINT.paving })
// The end of the house opens onto a walled garden, so the glass does not frame an empty white
// horizon. It is deliberately quieter than the planting inside.
b.slab(70, 56, { at: [0, -0.06, -50], color: "#8db477" })
b.wall([-30, -32], [30, -32], 1.35, { color: "#a89173", thick: 0.38 })
for (const [x, z, size] of [[-23, -40, 2.2], [-14, -44, 1.6], [-5, -39, 1.9], [11, -43, 2.3], [22, -38, 1.7]]) {
  b.cylinder(0.18 * size, 0.26 * size, 2.6 * size, { at: [x, 0, z], color: "#4c7145", sides: 8 })
  b.ball(1.2 * size, { at: [x, 2.6 * size, z], scale: [0.85, 1.2, 0.85], color: "#5f8e54", detail: 1, flat: true })
}
for (let z = -23; z < 16; z += 2.1) b.slab(HOUSE.width - 1.1, 0.065, { at: [0, 0.008, z], color: PAINT.pavingDark })
for (let x = -7.2; x < 7.4; x += 2.25) b.slab(0.06, HOUSE.depth - 0.9, { at: [x, 0.012, -4], color: PAINT.pavingDark })

// Iron is all solid, and the glass is suggested by the open, repeated bays: the cutaway keeps
// the copy and the plants clear while the roof still reads as a conservatory. The ribs bow from
// the eaves to a high crown, making the silhouette recognisably Victorian rather than a shed.
const roofHeight = (x) => HOUSE.eave + (HOUSE.ridge - HOUSE.eave) * (1 - (Math.abs(x) / (HOUSE.width / 2)) ** 1.75)
const arch = (z, lift = 0) => [
  [-HOUSE.width / 2, HOUSE.eave + lift, z],
  [-HOUSE.width * 0.42, roofHeight(HOUSE.width * 0.42) + lift, z],
  [-HOUSE.width * 0.25, roofHeight(HOUSE.width * 0.25) + lift, z],
  [0, HOUSE.ridge + lift, z],
  [HOUSE.width * 0.25, roofHeight(HOUSE.width * 0.25) + lift, z],
  [HOUSE.width * 0.42, roofHeight(HOUSE.width * 0.42) + lift, z],
  [HOUSE.width / 2, HOUSE.eave + lift, z],
]
const bay = (z) => {
  for (const x of [-HOUSE.width / 2, HOUSE.width / 2]) {
    b.cylinder(0.095, 0.12, HOUSE.eave, { at: [x, 0, z], color: PAINT.iron, sides: 8 })
  }
  b.box(HOUSE.width + 0.35, 0.14, 0.14, { at: [0, HOUSE.eave, z], color: PAINT.iron })
  b.tube(arch(z), 0.095, { color: PAINT.ironLight, sides: 8 })
  b.tube(arch(z, 0.12), 0.025, { color: PAINT.glass, sides: 6 })
}
for (let z = 16; z >= -24; z -= 5) bay(z)
for (const x of [-HOUSE.width / 2, -6, -3, 0, 3, 6, HOUSE.width / 2]) {
  b.tube([[x, roofHeight(x), 16], [x, roofHeight(x), -24]], 0.055, { color: PAINT.iron, sides: 8 })
}
for (const z of [16, -24]) {
  b.tube(arch(z), 0.12, { color: PAINT.iron, sides: 8 })
}
for (const x of [-9, 9]) {
  b.box(0.38, 0.72, HOUSE.depth, { at: [x, 0, -4], color: "#997658" })
  b.box(0.45, 0.1, HOUSE.depth, { at: [x, 0.72, -4], color: PAINT.stone })
  for (const y of [2.45, 4.35]) b.box(0.065, 0.065, HOUSE.depth, { at: [x, y, -4], color: PAINT.ironLight })
}
// A slim ridge crest breaks the long roof line. It is kept simple enough to survive the broad
// middle-distance views of the ride.
b.tube([[0, HOUSE.ridge, 16.4], [0, HOUSE.ridge + 0.32, 6], [0, HOUSE.ridge + 0.32, -24.4]], 0.05, { color: PAINT.brass, sides: 7 })
for (const z of [11, 1, -9, -19]) {
  b.cylinder(0.045, 0.045, 0.42, { at: [0, HOUSE.ridge + 0.32, z], color: PAINT.brass, sides: 7 })
  b.ball(0.13, { at: [0, HOUSE.ridge + 0.75, z], color: PAINT.brass, detail: 1 })
}

// Two planting beds retain the aisle. Their plants are layered, from low rosettes through ferns
// to broad leaves, so the house reads as a garden rather than furniture set on bare soil.
const bed = (x, z, w, d) => {
  b.box(w, 0.52, d, { at: [x, 0, z], color: PAINT.stone })
  b.box(w - 0.24, 0.13, d - 0.24, { at: [x, 0.52, z], color: PAINT.soil })
}
bed(-5.6, -1.8, 4.8, 27)
bed(7.4, -5.7, 2.8, 34)

// A leaf has a folded spine and two curved blades. Both faces are visible from the aisle
// and from beneath the crown. The small leaflets need only two sections.
function blade(builder, at, turn, length, width, lift, drop, color, sections = 5) {
  const points = []
  let previous
  for (let step = 0; step <= sections; step++) {
    const t = step / sections
    const spread = width * Math.sin(Math.PI * t)
    const y = lift * Math.sin(t * Math.PI * 0.75) - drop * t * t
    const row = [[-spread, y - 0.24 * spread, length * t], [0, y, length * t], [spread, y - 0.32 * spread, length * t]]
    if (previous) {
      for (let j = 0; j < 2; j++) {
        const [a, b, c, d] = [previous[j], previous[j + 1], row[j], row[j + 1]]
        for (const vertex of [a, c, b, b, c, d, b, c, a, d, c, b]) points.push(...vertex)
      }
    }
    previous = row
  }
  const leaf = new THREE.BufferGeometry()
  leaf.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  leaf.computeVertexNormals()
  builder.add(leaf, { at, turn, color })
}

// Paired leaflets follow the arched spine. Ferns on the ground and the overhead palm use
// the same anatomy at different scales.
function crown(builder, y, length, fronds, colors) {
  for (let frond = 0; frond < fronds; frond++) {
    const turn = frond * 2.4
    const reach = length * (0.75 + 0.25 * (frond % 3) / 2)
    const height = reach * (0.46 + 0.08 * (frond % 2))
    const spine = (t) => [0, height * Math.sin(Math.PI * t) - reach * 0.17 * t, reach * t]
    builder.group({ at: [0, y, 0], turn }, () => {
      builder.tube([spine(0), spine(0.32), spine(0.65), spine(1)], 0.012 * reach, { sides: 4, color: colors[0] })
      for (let pair = 1; pair <= 8; pair++) {
        const t = pair / 9
        const leafLength = reach * (0.09 + 0.24 * Math.sin(Math.PI * t))
        for (const side of [-1, 1]) {
          blade(builder, spine(t), side * (1.05 - t * 0.45), leafLength, leafLength * 0.16,
            leafLength * 0.22, leafLength * 0.34, colors[(pair + frond) % colors.length], 2)
        }
      }
    })
  }
}
const fernPlant = createBuilder()
crown(fernPlant, 0.27, 1.2, 8, ["#285841", "#47814b", "#6f9e56"])
const broadPlant = createBuilder()
for (let leaf = 0; leaf < 8; leaf++) {
  const angle = leaf * 2.4
  const length = 1.25 + 0.23 * (leaf % 3)
  blade(broadPlant, [0, 0, 0], angle, length, 0.32, 1.5 + 0.35 * (leaf % 3), 0.04,
    ["#266f52", "#4a9656", "#85b15b"][leaf % 3])
}
const flowerSpike = createBuilder()
for (let flower = 0; flower < 4; flower++) {
  const x = Math.sin(flower * 2.4) * 0.22
  const z = Math.cos(flower * 2.4) * 0.22
  const y = 0.6 + 0.12 * flower
  flowerSpike.tube([[0, 0, 0], [x, y * 0.6, z], [x, y, z]], 0.016, { color: PAINT.leaf, sides: 4 })
  for (let petal = 0; petal < 5; petal++) {
    blade(flowerSpike, [x, y, z], petal * 2 * Math.PI / 5, 0.17, 0.078, 0.08, 0, "#ed865b", 3)
  }
  flowerSpike.ball(0.045, { at: [x, y + 0.04, z], color: "#ffd374", detail: 0 })
}

const random = seeded(6733)
const ferns = [], broadLeaves = [], flowers = []
for (const [side, zStart, zEnd] of [[-1, -14, 10.6], [1, -21, 10.6]]) {
  for (let z = zStart; z < zEnd; z += 0.92) {
    const x = side < 0 ? -4.8 : 7.05
    ferns.push({ at: [x + random() * 0.6, 0.66, z + random() * 0.4], turn: random() * 6.28, scale: 0.85 + random() * 0.4 })
    flowers.push({ at: [x - side * 0.65, 0.66, z], turn: random() * 6.28, scale: 0.68 + random() * 0.55 })
  }
  for (let z = zStart; z < zEnd; z += 1.75) {
    broadLeaves.push({ at: [side < 0 ? -6.6 : 8.1, 0.66, z + random() * 0.4], turn: random() * 6.28, scale: 0.9 + random() * 0.52 })
  }
}

// A round pond with an actual lip: the shallow water sits visibly inside the stone ring instead
// of reading as a single solid cylinder. Lilies float just above the water surface.
b.cylinder(3.15, 3.15, 0.28, { at: [POOL.x, 0, POOL.z], color: PAINT.stone, sides: 36 })
b.cylinder(2.82, 2.82, 0.07, { at: [POOL.x, 0.28, POOL.z], color: PAINT.water, sides: 36 })
const pondRim = Array.from({ length: 25 }, (_, index) => {
  const angle = (index / 24) * Math.PI * 2
  return [POOL.x + Math.cos(angle) * 3.03, 0.45, POOL.z + Math.sin(angle) * 3.03]
})
b.tube(pondRim, 0.17, { color: PAINT.stone, sides: 9, closed: true })
for (let lily = 0; lily < 9; lily++) {
  const a = lily * 2.4
  const r = 0.8 + (lily % 3) * 0.47
  const x = POOL.x + Math.cos(a) * r
  const z = POOL.z + Math.sin(a) * r
  const pad = [[0, 0]]
  for (let edge = 0; edge <= 18; edge++) {
    const theta = 0.23 + edge * (Math.PI * 2 - 0.46) / 18
    pad.push([0.54 * Math.cos(theta), 0.46 * Math.sin(theta)])
  }
  b.extrude(pad, 0.026, { at: [x, 0.375, z], turn: a, color: lily % 2 ? "#79a251" : "#629455" })
  if (lily % 3 === 0) {
    for (let petal = 0; petal < 10; petal++) {
      blade(b, [x, 0.412, z], petal * 2.4, petal % 2 ? 0.25 : 0.2, 0.09, 0.16, 0,
        petal % 2 ? "#fff0d5" : "#eea7a0", 4)
    }
    b.ball(0.075, { at: [x, 0.47, z], color: PAINT.flower, detail: 1 })
  }
}

// The propagation bench has drawers, trays and labelled pots instead of generic decoration.
b.group({ at: [BENCH.x, 0, BENCH.z] }, () => {
  b.box(5.2, 0.12, 1.25, { at: [0, 1.08, 0], color: PAINT.bench })
  for (const x of [-2.25, 2.25]) for (const z of [-0.48, 0.48]) b.box(0.11, 1.08, 0.11, { at: [x, 0, z], color: PAINT.iron })
  for (let x = -1.5; x <= 1.5; x += 1.5) {
    b.box(1.15, 0.38, 0.9, { at: [x, 0.44, 0], color: PAINT.drawer })
    b.box(0.12, 0.07, 0.04, { at: [x, 0.58, 0.48], color: PAINT.brass })
    b.box(0.28, 0.095, 0.018, { at: [x, 0.67, 0.458], color: "#eee5c4" })
  }
  b.box(4.5, 0.06, 0.7, { at: [0, 1.2, 0], color: PAINT.iron })
  for (let x = -1.7; x < 2; x += 0.68) {
    b.lathe([[0, 0], [0.11, 0], [0.14, 0.2], [0.1, 0.26], [0, 0.25]], { at: [x, 1.26, 0], color: PAINT.terracotta, sides: 10 })
    b.box(0.018, 0.33, 0.018, { at: [x, 1.44, 0], color: PAINT.leafDark })
    b.ball(0.11, { at: [x + 0.09, 1.55, 0], scale: [1.6, 0.2, 0.8], color: PAINT.leafLight, flat: true })
  }
})

// A tall palm closes the house while still standing inside its last bay. Each arched rachis
// carries many tapered leaflets, so it reads as a palm at the distance of the final beat.
b.group({ at: [PALM.x, 0, PALM.z] }, () => {
  b.cylinder(0.23, 0.34, 5.1, { color: PAINT.leafDark, sides: 10 })
  for (let scar = 0; scar < 12; scar++) {
    b.cylinder(0.255, 0.27, 0.045, { at: [0, 1.2 + scar * 0.32, 0], color: "#62764b", sides: 10 })
  }
  crown(b, 5, 3.3, 15, ["#1c6549", "#39824e", "#73a657"])
})

// A half-round iron fanlight marks the entrance without closing the sightline down the aisle.
for (const x of [-2.5, 2.5]) {
  b.box(0.14, 4.7, 0.18, { at: [x, 0, 16], color: PAINT.iron })
}
b.box(5.15, 0.12, 0.18, { at: [0, 4.65, 16], color: PAINT.iron })
const fan = []
for (let spoke = 0; spoke <= 12; spoke++) {
  const angle = spoke * Math.PI / 12
  const end = [2.5 * Math.cos(angle), 4.73 + 1.8 * Math.sin(angle), 16]
  fan.push(end)
  if (spoke % 2) b.tube([[0, 4.73, 16], end], 0.033, { color: PAINT.ironLight, sides: 5 })
}
b.tube(fan, 0.072, { color: PAINT.iron, sides: 6 })

export const BUILT = b.geometry()
export const TERRAIN = null
export const SCATTER = [
  { geometry: fernPlant.geometry(), spots: ferns },
  { geometry: broadPlant.geometry(), spots: broadLeaves },
  { geometry: flowerSpike.geometry(), spots: flowers },
]
export const WATER = []
export const LAMPS = []
export const AIR = [{
  kind: "dust", count: 170, box: [20, 11, 42], band: [0.2, 9.5],
  size: 0.025, drift: 0.15, fall: -0.012, color: "#fff4ca", shy: 0.1,
}]
export const ASSETS = []
export const SETTING = { sun: 0.82, ambient: 1.58, fog: 0.05, shadow: [18, 26], sunAt: 55, bias: [-0.0003, 0.018], near: 0.08 }
