// A forge at night, at ten times life: a bar of steel three metres long on an anvil six across. It is
// here as an example of a product that is made in front of the visitor: one mesh is drawn out from
// a billet to a kitchen knife (forging.js holds its shapes, temper.js how it is drawn in the fire and
// after it, Forge.js moves them), and this file is all that stands still round it.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. The anvil's face
// and the water on the slate are both at y = 0: one level, so one mirror serves them both. The steel
// lies along x, its tip to the right; the visitor stands on the +z side of it throughout.
import { createBuilder, seeded } from "./build.js"
import { KNIFE } from "./forging.js"
import { createNoise } from "./terrain.js"

const TAU = Math.PI * 2
const mix = (a, b, x) => a + (b - a) * x
const noise = createNoise(7)

// Where the steel lies: on the anvil, and at the end on the slate, leaning on a step of the stone
// with its edge toward the visitor and the tip a little nearer than the handle.
export const BENCH = [0, 0, 9]
export const LEAN = 0.38 // radians it is tipped toward the visitor, about its edge
export const REST = { at: [0, 0.022 + KNIFE.edge * Math.sin(LEAN), BENCH[2]], turn: [LEAN, 0, 0] }

// What things are made of.
const IRON = { color: "#26262a", is: "cast", size: 3.2, rough: 0.58, metal: 0.5, bump: 0.8 }
const BRASS = { color: "#c6a562", metal: 1, rough: 0.3 }
const BLACK = { color: "#0d0d0f", rough: 0.42 }

// ---------------------------------------------------------------- the anvil
// Its face, horn and step are drawn worn and bright (temper.js); the body under them is black iron.
const ring = (count, make) => Array.from({ length: count }, (_, index) => make((index / count) * TAU))
// A rounded oblong, `x0` to `x1` and as deep as `z` each way, for the body's rows.
const oblong = (x0, x1, y, z, power = 5) => ring(44, (a) => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const out = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power)
  return [(x0 + x1) / 2 + c * out * ((x1 - x0) / 2), y, s * out * z]
})
const face = createBuilder({ edge: 0.02 })
// The outline of the face: straight at a glance, and never quite.
const outline = () => {
  const [x0, x1, z] = [-1.36, 1.95, 0.5]
  const points = []
  const along = (from, to, steps) => {
    for (let step = 0; step < steps; step++) {
      const [x, y] = [mix(from[0], to[0], step / steps), mix(from[1], to[1], step / steps)]
      const worn = 0.028 * (noise(x * 1.7 + 9, y * 1.7 + 4) - 0.5)
      points.push([x + (from[1] === to[1] ? 0 : worn), y + (from[1] === to[1] ? worn : 0)])
    }
  }
  along([x0, -z], [x1, -z], 60)
  along([x1, -z], [x1, z], 18)
  along([x1, z], [x0, z], 60)
  along([x0, z], [x0, -z], 18)
  return points
}
const hole = (x, z, r, sides, turn = 0) => ring(sides, (a) => [x + Math.cos(a + turn) * r, z + Math.sin(a + turn) * r])
face.extrude(outline().reverse(), 0.3, { at: [0, -0.3, 0], edge: 0.03, holes: [hole(1.58, 0, 0.19, 4, Math.PI / 4), hole(1.32, -0.24, 0.07, 24)] })
// The step below it, where iron is cut, and the horn, round for bending round.
face.box(0.62, 0.34, 0.94, { at: [-1.52, -0.5, 0], edge: 0.035 })
const HORN = [
  // x, middle of it, how far up and down, how far to each side
  [-1.0, -0.8, 0.5, 0.4], [-1.3, -0.72, 0.5, 0.44], [-1.62, -0.6, 0.43, 0.455], [-1.86, -0.52, 0.375, 0.445], [-2.2, -0.45, 0.33, 0.41], [-2.7, -0.375, 0.285, 0.345], [-3.2, -0.3, 0.225, 0.265], [-3.65, -0.235, 0.155, 0.18], [-3.95, -0.195, 0.095, 0.108], [-4.12, -0.178, 0.045, 0.05], [-4.17, -0.174, 0.008, 0.009],
]
face.skin(HORN.map(([x, y, high, wide]) => ring(36, (a) => [x, y + high * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.86, wide * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.9])), { closed: true, caps: true, fine: [5, 1] })
const b = createBuilder({ edge: 0.02 })
const BODY = [
  // height, from x, to x, half as deep
  [-0.285, -1.7, 1.9, 0.47], [-0.4, -1.72, 1.86, 0.475], [-0.62, -1.56, 1.5, 0.455], [-0.88, -1.2, 1.12, 0.41], [-1.15, -1.0, 0.98, 0.375], [-1.5, -0.95, 0.98, 0.37], [-1.85, -1.06, 1.1, 0.43], [-2.12, -1.34, 1.4, 0.56], [-2.34, -1.6, 1.68, 0.72], [-2.42, -1.66, 1.74, 0.76], [-2.75, -1.7, 1.78, 0.78], [-2.8, -1.66, 1.74, 0.75],
]
const body = (to, more) => to.skin(BODY.map(([y, x0, x1, z]) => oblong(x0, x1, y, z, 6)), { closed: true, caps: true, fine: [5, 1], ...more })
body(face, { color: "#404040" }) // dark, which says it is iron and not the steel of the face
export const FACE = face.geometry()
// The light and the shade are worked out from a plain copy that stands just inside it.
b.group({ at: [0.004, -0.008, 0], scale: [0.99, 0.996, 0.96] }, () => {
  body(b, IRON)
  b.box(2.56, 0.28, 1, { at: [-0.08, -0.3, 0], edge: 0.03, color: "#8f8f92", rough: 0.4, metal: 1 }) // as far as the holes
  b.skin(HORN.map(([x, y, high, wide]) => ring(16, (a) => [x, y + high * Math.sin(a), wide * Math.cos(a)])), { closed: true, caps: true, fine: 1, ...IRON })
})
// Down in the holes it is dark: these take no light at all (Forge.js).
const dark = createBuilder()
dark.extrude(hole(1.58, 0, 0.205, 4, Math.PI / 4), 0.01, { at: [0, -0.15, 0] })
dark.extrude(hole(1.32, -0.24, 0.078, 24), 0.01, { at: [0, -0.09, 0] })
export const HOLES = dark.geometry()
// The stump it stands on, an iron band round it.
b.lathe([[1.98, -6.5], [1.94, -4.4], [1.9, -2.85], [1.82, -2.8], [0.01, -2.8]], { sides: 48, color: "#241a13", is: "bark", size: 2, rough: 0.9 })
b.lathe([[1.93, -3.5], [2.0, -3.5], [2.0, -3.2], [1.93, -3.2]], { sides: 64, edge: 0.02, ...IRON })

// Scale: the black flakes that hammering knocks off hot steel lie round it where they fell.
const random = seeded(31)
for (let flake = 0; flake < 190; flake++) {
  const [round, far] = [random() * TAU, 0.24 + 0.7 * random() ** 1.6]
  const [x, z] = [0.15 + Math.cos(round) * (0.75 + far), Math.sin(round) * far * 0.62]
  if (Math.abs(z) > 0.44 || x < -1.28 || x > 1.88 || (Math.abs(z) < 0.26 && Math.abs(x) < 0.76) || (x > 1.18 && z > -0.4 && z < 0.2)) continue
  const wide = mix(0.007, 0.034, random() ** 2.4)
  b.extrude(ring(7, (a) => [Math.cos(a) * wide * mix(0.55, 1.15, random()), Math.sin(a) * wide * mix(0.4, 0.9, random())]), mix(0.002, 0.004, random()), { at: [x, 0.001, z], turn: [0.1 * (random() - 0.5), random() * TAU, 0.1 * (random() - 0.5)], edge: 0.001, color: "#202228", rough: 0.42, metal: 0.55 })
}

// ---------------------------------------------------------------- the hearth, a long way behind
export const HEARTH = [-7.4, -1.3, -8.6]
b.group({ at: HEARTH }, () => {
  // The iron pan the coals lie in, on its brick, and the back it is built against.
  b.lathe([[2.75, -0.3], [2.95, 0.12], [2.86, 0.14], [2.64, -0.2]].map(([r, y]) => [r, y]), { sides: 56, scale: [1, 1, 0.46], edge: 0.02, ...IRON })
  b.box(6.4, 3.6, 3.3, { at: [0, -3.95, 0], color: "#2b211c", is: "brick", with: "#191512", size: 1.4 })
  b.box(7.4, 7.5, 0.5, { at: [0, -3.9, -2.1], color: "#33261f", is: "brick", with: "#1c1714", size: 1.4 })
  // Its hood, no higher than is seen: any more of it would stand before the window in the water.
  b.skin([[-3.1, 1.75, 1.35], [-3.0, 1.95, 1.3], [-1.35, 3.6, 0.1], [-0.95, 6.4, -0.6]].map(([x, y, z]) => [[x, y, -1.85], [x, y, z], [-x, y, z], [-x, y, -1.85]]), { fine: 1, thick: 0.06, color: "#1d1c1e", is: "patina", with: "#3a2318", size: 2.4, rough: 0.66, metal: 0.3 })
})
// The far wall, only just there.
b.box(44, 30, 0.6, { at: [0, -7, -14.4], color: "#2c2826", is: "brick", with: "#1d1b1a", size: 1.6 })
// The window high in it, which the visitor only ever sees in the water.
export const WINDOW = { at: [7.4, 7.4, -14.05], size: [15, 15] }

export const BUILT = b.geometry()

// ---------------------------------------------------------------- the handle
// Eight-sided, a little fuller in the hand. Made along x where the tang is, in the knife's own metres,
// and put on by the journey.
export const MOVING = []
const part = (id, make, more = {}) => {
  const p = createBuilder({ edge: 0.01 })
  make(p)
  MOVING.push({ id, geometry: p.geometry(), at: REST.at, turn: REST.turn, ...more })
}
const AXIS = [0.017, -0.045] // the height and depth of the tang's middle line
const EIGHT = [[-1, -0.44], [-1, 0.44], [-0.5, 1], [0.5, 1], [1, 0.44], [1, -0.44], [0.5, -1], [-0.5, -1]]
// A row of the handle: its eight corners eased and its sides a little crowned, as filing leaves them.
// `high` and `wide` are its half height and half depth.
const eight = (x, high, wide, ease = 0.1) => EIGHT.flatMap(([y, z], index) => {
  const [before, after] = [EIGHT[(index + 7) % 8], EIGHT[(index + 1) % 8]]
  const middle = [((y + after[0]) / 2) * 1.022, ((z + after[1]) / 2) * 1.022]
  return [[mix(y, before[0], ease), mix(z, before[1], ease)], [y * (1 - ease * 0.16), z * (1 - ease * 0.16)], [mix(y, after[0], ease), mix(z, after[1], ease)], middle].map(([py, pz]) => [x, AXIS[0] + py * high, AXIS[1] + pz * wide])
})
export const GRIP = { from: -1.98, to: -0.86, brass: -0.68 }
const grip = createBuilder()
{
  const rows = []
  const [from, to] = [GRIP.from, GRIP.to]
  const shape = (u) => 1 + 0.1 * Math.sin(Math.PI * u) - 0.09 * u // fuller in the middle, finer toward the blade
  for (const [out, less] of [[0, 0.72], [0.004, 0.84], [0.014, 0.94], [0.03, 0.99]]) rows.push(eight(from + out, 0.114 * less, 0.128 * less))
  for (let step = 1; step <= 24; step++) rows.push(eight(mix(from + 0.03, to, step / 24), 0.114 * shape(step / 24), 0.128 * shape(step / 24)))
  grip.skin(rows, { closed: true, caps: true, fine: 1 })
}
export const HANDLE = grip.geometry() // drawn in temper.js, and brought on by the journey's `steel`
part("collar", (p) => {
  // A thin black washer against the wood, then the brass, stepped down to the blade.
  const [from, to] = [GRIP.to, GRIP.brass]
  p.skin([[from, 0.113, 0.127], [from + 0.018, 0.113, 0.127]].map(([x, h, w]) => eight(x, h, w)), { closed: true, caps: true, fine: 1, ...BLACK })
  const brass = [[0.018, 0.108], [0.022, 0.1155], [0.03, 0.1185], [0.112, 0.114], [0.121, 0.111], [0.126, 0.103], [0.129, 0.094], [0.136, 0.0885], [0.168, 0.085], [0.176, 0.081], [0.18, 0.073]]
  p.skin(brass.map(([x, h]) => eight(from + x, h, h * 1.13, 0.14)), { closed: true, caps: true, fine: 1, ...BRASS })
  if (from + 0.18 > to + 1e-6) throw new Error("the collar runs on to the blade")
})
export const PINS = [-1.72, -1.42, -1.12]
PINS.forEach((x, index) => part(`pin${index}`, (p) => {
  const top = AXIS[0] + 0.114 * (1 + 0.1 * Math.sin((Math.PI * (x - GRIP.from)) / (GRIP.to - GRIP.from)) - 0.09 * ((x - GRIP.from) / (GRIP.to - GRIP.from)))
  p.lathe([[0.00001, -0.2], [0.031, -0.2], [0.031, 0.0015], [0.029, 0.0045], [0.016, 0.0065], [0.00001, 0.007]], { at: [x, top, AXIS[1]], sides: 40, ...BRASS, rough: 0.2 })
}, { shadow: false }))

// ---------------------------------------------------------------- light and air
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }
// Softboxes: what steel gives back. Two cold strips behind the anvil draw its edges; one long strip
// goes over the blade (Forge.js moves it); a sheet of cool light and the window stand over the slate.
export const PANELS = [
  { at: [-1.4, 3.3, -2.8], to: [-1.4, -0.2, 0], size: [7.6, 0.5], color: "#c2daf2", power: 1.7 },
  { at: [-7.2, 2.4, -5.2], to: [0, -0.4, 0], size: [1.7, 5.4], color: "#8db8e0", power: 2.4 },
  { at: [6.8, 2.8, -4.6], to: [0, -0.4, 0], size: [1.5, 5.2], color: "#a3c6e6", power: 2.0 },
  { at: [0, 2.6, 8.4], to: [0, 0, 9.1], size: [0.8, 3.4], color: "#d3e4f6", power: 1.8 },
  { at: [1.6, 5.2, 5.6], to: [0.4, 0, 9], size: [5.2, 2.6], color: "#bcd4ea", power: 1.2 },
  { at: [-5.6, 3.4, 1.8], to: [0, 0, 9], size: [2.6, 3.6], color: "#a9c9e8", power: 3 },
]
// Where some of them stand once the steel lies on the stone: a soft light in front for the handle and
// the onions, one from behind along their backs, a thin strip that finds the edge; and, of the last,
// only its make: Forge.js hangs it over the handle.
export const STONE = [
  { at: [-0.4, 2.7, 12.6], to: [-0.2, 0.2, 8.6], size: [6.4, 2.4], color: "#fff4e6", power: 1.9 },
  { at: [4.6, 1.9, 4.4], to: [1.5, 0.3, 8], size: [0.9, 2.6], color: "#a3c6e6", power: 2.6 },
  { at: [3.4, 1.7, 13.4], to: [0.6, 0, 9], size: [2.6, 0.5], color: "#d6e6f7", power: 1.6 },
  null,
  null,
  { at: [-2, 2, 8], to: [-1.4, 0, 9], size: [2.6, 0.7], color: "#fff0e0", power: 2.8 },
]
// The onions, on the ledge of the stone behind the blade: where their middles are (x and z), how they
// lie, and how wide they are. The half leans on the whole one, its cut toward the visitor. A tall
// window looks along the knife from its handle, and there they lie at `tall`, clear of the page's name.
export const ONIONS = {
  whole: { at: [1.6, -1.74], tall: [-0.78, -1.22], turn: [0.35, 0.6, -1.12], size: 0.34 },
  half: { at: [1.02, -1.42], tall: [-0.32, -0.74], turn: [0.86, -0.5, 0.34], size: 0.31 },
}
export const LAMPS = []

export const SETTING = {
  sun: 1, ambient: 0.3, fog: 2.2, shadow: [3.6, 5], sunAt: 12, bias: [-0.0004, 0.012], near: 0.05, sunY: 0.3, evenFog: true,
  shadeBox: [-4.4, -2.9, -1.5, 4.4, 1.5, 12], bounce: 1, rim: 0, soft: 1.6,
  picture: { exposure: 1.1, contrast: 1.1, colour: 1.05, bloom: 0.42, reach: 0.22, corners: 0.6, vignette: 0.22 },
}
export const AIR = []
export const EVERYTHING = 4
export const TERRAIN = null
export const SCATTER = []
export const WATER = []

