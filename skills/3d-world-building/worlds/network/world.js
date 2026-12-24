// A forest of glass fibre, and the hub that stands at the fork of one of its trees. The strands are
// grown in fibre.js by the plan in grove.js, and drawn by Forest.js; what is here is all that was
// turned and drilled: the lantern of copper, brass, ceramic and glass, and the cuffs that hold the
// trunks together. Plain data, with three.js used only for geometry, so the tests can load it in Node.
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { FERRULES, HUB, NEAR, PORT, PORTS, forkOf, waist } from "./grove.js"

const TAU = Math.PI * 2
const COPPER = { color: "#bc7a38", is: "brushed", size: 0.8, rough: 0.24 }
const BRASS = { color: "#c9983f", metal: 1, rough: 0.2 }
const STEEL = { color: "#b9bfbf", metal: 1, rough: 0.24 }
const CERAMIC = { color: "#cfcabb", rough: 0.42 }
const MIRROR = { color: "#c7b78a", is: "brushed", size: 0.8, rough: 0.3 }

// A ring with walls. `outside` runs from its foot to its top.
const ring = (b, outside, bore, options) => {
  const profile = [[bore, outside[0][1]], ...outside, [bore, outside[outside.length - 1][1]]]
  b.lathe([...profile, profile[0]], { sides: 112, ...options })
}
// A turned face with grooves cut in it, each a flat land and a narrow valley: up a side, or across a face.
const grooved = (from, to, count, point, deep = 0.004) => Array.from({ length: count }, (_, cut) => {
  const at = (share) => from + ((to - from) * (cut + share)) / count
  return [[at(0.06), 0], [at(0.12), deep], [at(0.2), deep], [at(0.26), 0], [at(0.6), 0], [at(0.98), 0]].map(([along, down]) => point(along, down))
}).flat()
const turned = (from, to, r, count, deep) => grooved(from, to, count, (y, down) => [r - down, y], deep)
const faced = (from, to, y, count, up = 1) => grooved(from, to, count, (r, down) => [r, y - down * up], 0.003)
const teeth = (radius, count, deep) => Array.from({ length: count * 2 }, (_, index) => {
  const a = (index / (count * 2)) * TAU
  const r = radius - (index % 2) * deep
  return [Math.cos(a) * r, Math.sin(a) * r]
})
const bore = (radius, count = 96) => Array.from({ length: count }, (_, index) => [Math.cos((index / count) * TAU) * radius, Math.sin((index / count) * TAU) * radius])
const round = (count, radius, make, from = 0) => {
  for (let index = 0; index < count; index++) {
    const a = from + (index / count) * TAU
    make([Math.cos(a) * radius, Math.sin(a) * radius], a, index)
  }
}
const screw = (b, x, y, z, turn, size = 1, up = true) => b.group({ at: [x, y, z], turn: up ? 0 : [Math.PI, 0, 0], scale: size }, () => {
  b.round(0.019, 0.008, { sides: 24, ...STEEL, edge: 0.003 })
  b.box(0.029, 0.002, 0.004, { at: [0, 0.0066, 0], turn, color: "#101312", edge: 0 })
})
// What a strand goes into: a flanged brass sleeve.
const ferrule = (b, x, y, z, size = 1) => b.lathe([[0.027, 0], [0.027, 0.01], [0.021, 0.013], [0.0195, 0.05], [0.0145, 0.052], [0.0145, 0.03]], { at: [x, y, z], scale: size, sides: 12, ...BRASS })

const b = createBuilder({ edge: 0.004 })

// ---------------------------------------------------------------- the hub
// The glass of its drum, as a lighthouse has it: a belt that bulges, and above and below it rings,
// each a little further in, that send the light of the heart out level. Each is a lens of its own and
// meets the next in a plain groove: a ledge there would be seen along its face, as a line too thin
// to draw that breaks into dashes.
export const CUT = [0.133, 0.082] // where the rings begin, up or down from the middle, and how tall each is
const wall = (y) => 0.455 * Math.sqrt(1 - (y / 0.92) ** 2)
const lens = (from, to, deep, steps, r = wall) => Array.from({ length: steps + 1 }, (_, step) => {
  const y = from + ((to - from) * step) / steps
  return [r(y) - deep * ((step / steps) * 2 - 1) ** 2, y]
})
export const DRUM = Array.from({ length: 11 }, (_, index) => {
  const [n, way] = [Math.abs(index - 5), Math.sign(index - 5)]
  if (!n) return lens(-CUT[0], CUT[0], 0.045, 14, () => 0.482)
  const [low, high] = [CUT[0] + (n - 1) * CUT[1], CUT[0] + n * CUT[1]]
  return way > 0 ? lens(low, high, 0.012, 6) : lens(-high, -low, 0.012, 6)
})
const drum = createBuilder()
drum.group({ at: HUB.at, turn: HUB.turn }, () => {
  for (const one of DRUM) drum.lathe(one, { sides: 64, color: "#ffffff" })
})
export const GLASS = [{ geometry: drum.geometry(), color: "#cfeee2", deep: 0.9, thick: 0.09, bend: 1.5, rough: 0.06 }]

b.group({ at: HUB.at, turn: HUB.turn }, () => {
  // Below: the ceramic plate with its ferrules, in a copper ring.
  b.lathe([[0.00001, HUB.under], [0.455, HUB.under], [0.455, HUB.under + 0.07], [0.00001, HUB.under + 0.07]], { sides: 128, edge: 0.006, ...CERAMIC })
  for (const [x, z] of FERRULES) b.group({ at: [x, HUB.under + 0.004, z], turn: [Math.PI, 0, 0] }, () => ferrule(b, 0, 0, 0))
  ring(b, [...faced(0.47, 0.6, HUB.under - 0.022, 5, -1), [0.604, HUB.under - 0.022], [0.618, HUB.under - 0.012], [0.622, HUB.under - 0.002], ...turned(HUB.under + 0.006, HUB.under + 0.116, 0.622, 5), [0.618, HUB.under + 0.124], [0.604, HUB.under + 0.134]], 0.452, COPPER)
  b.extrude(teeth(0.578, 150, 0.009), 0.036, { at: [0, HUB.under + 0.134, 0], holes: [bore(0.44)], ...BRASS, edge: 0.003 })
  b.lathe([[0.3, HUB.under + 0.17], [0.53, HUB.under + 0.17], [0.53, HUB.under + 0.186], [0.525, HUB.under + 0.19], [0.3, HUB.under + 0.19]], { sides: 112, ...MIRROR })
  round(12, 0.545, ([x, z], a) => screw(b, x, HUB.under - 0.022, z, a * 5, 1, false), 0.13)

  // Above: the same ring, a spun copper dome, and the three ports that stand in it.
  const top = HUB.over - 0.2
  b.lathe([[0.2, top - 0.04], ...faced(0.21, 0.52, top - 0.05, 9, -1), [0.53, top - 0.046], [0.53, top - 0.036], [0.2, top - 0.036]], { sides: 112, ...MIRROR })
  b.extrude(teeth(0.578, 150, 0.009), 0.036, { at: [0, top - 0.036, 0], holes: [bore(0.44)], ...BRASS, edge: 0.003 })
  ring(b, [[0.604, top], [0.618, top + 0.008], [0.622, top + 0.016], ...turned(top + 0.02, top + 0.1, 0.622, 4), [0.618, top + 0.108], [0.604, top + 0.118], ...faced(0.6, 0.5, top + 0.12, 4)], 0.44, COPPER)
  b.lathe([[0.5, top + 0.1], [0.485, top + 0.135], [0.42, top + 0.175], [0.3, top + 0.21], [0.12, top + 0.23], [0.00001, top + 0.234]], { sides: 128, ...COPPER, rough: 0.26 })
  round(12, 0.548, ([x, z], a) => screw(b, x, top + 0.12, z, a * 3), 0.13)
  b.lathe([[0.05, top + 0.22], [0.05, top + 0.262], [0.032, top + 0.28], [0.032, top + 0.31], [0.00001, top + 0.33]], { sides: 32, edge: 0.004, ...BRASS })
  for (const { at, round: a, lean } of PORTS) {
    b.group({ at, turn: [0, -a, 0] }, () => b.group({ turn: [0, 0, -lean] }, () => {
      ring(b, [[0.196, -0.2], [0.196, -0.05], ...turned(-0.046, 0.004, 0.205, 3), [0.196, 0.016]], 0.166, COPPER)
      ring(b, [[0.212, -0.072], [0.212, -0.052]], 0.18, BRASS)
      b.lathe([[0.17, -0.03], [0.17, 0], [0.00001, 0]], { sides: 64, edge: 0.003, ...CERAMIC })
      for (const [x, z] of PORT) ferrule(b, x, -0.004, z, 0.74)
    }))
  }

  // Six brass pins hold the two ends apart, outside the glass, each with its nuts. (Few sides: at the
  // edge of a thin round thing the many are narrower than a pixel, and sparkle.)
  round(6, 0.553, ([x, z], a) => {
    b.cylinder(0.0125, 0.0125, top - HUB.under - 0.16, { at: [x, HUB.under + 0.15, z], sides: 12, ...BRASS, rough: 0.34 })
    for (const y of [HUB.under + 0.17, top - 0.066]) b.cylinder(0.026, 0.026, 0.03, { at: [x, y, z], turn: a, sides: 6, flat: true, ...BRASS })
  }, 0.26)

  // The heart: a stem of brass from each end, ribbed ceramic, and between them the mantle that lights.
  for (const way of [1, -1]) {
    b.group({ turn: way > 0 ? 0 : [Math.PI, 0, 0] }, () => {
      const end = way > 0 ? -(HUB.under + 0.17) : top - 0.05
      b.lathe([[0.15, -end], [0.15, -end + 0.02], [0.07, -end + 0.05], [0.044, -end + 0.09], [0.036, -0.34], [0.062, -0.325], [0.062, -0.305], [0.04, -0.295]], { sides: 48, edge: 0.004, ...BRASS, color: "#cfae54", rough: 0.34 })
      b.lathe([[0.04, -0.297], ...[0, 1, 2].flatMap((rib) => [[0.078, -0.29 + rib * 0.04], [0.082, -0.28 + rib * 0.04], [0.078, -0.27 + rib * 0.04], [0.05, -0.262 + rib * 0.04]]), [0.05, -0.17], [0.00001, -0.168]], { sides: 48, ...CERAMIC })
    })
  }
  b.lathe([[0.00001, -0.17], [0.045, -0.166], [0.072, -0.12], [0.084, -0.05], [0.084, 0.05], [0.072, 0.12], [0.045, 0.166], [0.00001, 0.17]], { sides: 40, color: "#ffe49c", glow: 4 })
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) b.tube([[Math.cos(a * TAU / 8) * 0.06, -0.18, Math.sin(a * TAU / 8) * 0.06], [Math.cos(a * TAU / 8) * 0.098, 0, Math.sin(a * TAU / 8) * 0.098], [Math.cos(a * TAU / 8) * 0.06, 0.18, Math.sin(a * TAU / 8) * 0.06]], 0.0035, { steps: 14, sides: 6, color: "#1a1409", metal: 1, rough: 0.6 })
})

// ---------------------------------------------------------------- the cuffs
// At its waist each of the near trees is held by a cuff: a round-faced copper band between two beads
// of brass. (The last has none: it stands behind the drum, whose glass bends what is turned but not
// what is grown, and a cuff would hang there by itself.)
for (const one of NEAR.slice(0, -1)) {
  const { at, way } = forkOf(one)
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...way)), "YXZ")
  b.group({ at, turn: [turn.x, turn.y, turn.z], scale: waist(one.radius) / 0.15 }, () => {
    b.lathe([[0.15, -0.07], [0.177, -0.07], [0.186, -0.062], [0.194, -0.042], [0.198, -0.016], [0.198, 0.016], [0.194, 0.042], [0.186, 0.062], [0.177, 0.07], [0.15, 0.07]], { sides: 48, ...COPPER, rough: 0.3 })
    for (const y of [-0.079, 0.079]) b.lathe([[0.15, y - 0.009], [0.182, y - 0.009], [0.19, y - 0.004], [0.19, y + 0.004], [0.182, y + 0.009], [0.15, y + 0.009]], { sides: 48, ...BRASS })
  })
}
export const BUILT = b.geometry()

// ---------------------------------------------------------------- the light
const near = (x, y, z) => [HUB.at[0] + x, HUB.at[1] + y, HUB.at[2] + z]
// What the copper and the glass give back: a tall cool strip behind on each side, a warm one before.
export const PANELS = [
  { at: near(-3.4, 0.6, -1.6), to: HUB.at, size: [0.9, 4.2], color: "#cdf3e6", power: 3.6 },
  { at: near(3.6, 0.8, 0.8), to: HUB.at, size: [0.7, 4], color: "#ffdca6", power: 2.6 },
  { at: near(0, 4.2, 0.5), to: HUB.at, size: [3, 3], color: "#a9d9cb", power: 0.9 },
  { at: near(-2.2, 0.4, 5.5), to: HUB.at, size: [4, 2.2], color: "#7fae9f", power: 0.35 },
  // And one a long way off on the left, as large as a barn door, for the cuffs on the trees.
  { at: [-15, 4.5, 5], to: [2, 3, -6], size: [6, 10], color: "#d8efdf", power: 1.6 },
]
export const LAMPS = [
  { at: near(-3.2, 3.4, 3.6), aim: [3.2, -3.4, -3.6], wide: 0.3, soft: 1, color: "#e6f6ec", power: 120, reach: 14, shadow: true },
]
export const SETTING = {
  sun: 0, ambient: 0.5, fog: 26, shadow: [5, 12], sunAt: 9, bias: [-0.0003, 0.012], near: 0.05, sunY: 1.1, evenFog: true,
  shadeBox: [HUB.at[0] - 1.1, HUB.at[1] - 1.1, HUB.at[2] - 1.1, HUB.at[0] + 1.1, HUB.at[1] + 1.2, HUB.at[2] + 1.1], bounce: 1, rim: 0,
  picture: { exposure: 1.1, contrast: 1.08, colour: 1.06, bloom: 0.5, reach: 0.1, corners: 0.5, vignette: 0.22 },
}
export const AIR = []
export const EVERYTHING = 4
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const ASSETS = []
export { HUB }
