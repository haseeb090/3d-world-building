// A can of sparkling water on a studio sweep, the other two flavours standing behind it. It is
// here as an example of a product page, for a made-up drink (Sollund): the can is not modelled,
// it is built by the product kit from the outline of a real 330 ml can and one flat picture of
// its label, wrapped round it (components/journey/world/forms.js), and lit by a studio of its own
// (studio.js). The world round it is a photographer's set in the flavour on show: a painted
// sweep that curves from the floor into the wall washed pale in it, the floor a deeper tone, a
// low riser and a white plate for the can to stand on, and the light that water throws over it all
// (the kit's Set.js colours the sweep from the theme's `variants`, and cross-fades it with the
// label). The life of the set is what the drink is made of: fruit, ice and drops, near the can
// and soft in the air far behind it.
//
// Built at ten times life, like the desk: the can stands 1.15 m tall, so the camera, the fog and
// the shadows of the engine suit it as they suit a room. Plain data, with three.js used only for
// geometry, so the tests can load it in Node. Metres of the world, y up, the floor at y = 0;
// the visitor looks toward -z.
import * as THREE from "three"
import { ARTWORK } from "./artwork.js"
import { createBuilder } from "./build.js"
import { shapeOf } from "./shapes.js"

const FORM = ARTWORK.form || "can"
// The disc the can stands on, and the can: its real height, ten times over. Another form
// (`--form bottle`) stands as tall as the can would, so every view of the journeys still holds it.
export const STAGE = { at: [0.9, 0, 0], radius: 0.86, top: 0.09 }
const PLATE = { radius: 0.5, top: 0.026 }
const [wide, tall] = shapeOf(FORM).size
export const CAN = { at: [0.9, STAGE.top + PLATE.top, 0], height: 1.152, radius: (1.152 * wide) / tall / 2 }
// The other two flavours, on the floor behind it: one near on the right, one far on the left.
export const BEHIND = [
  { at: [3.05, 0, -2.2], turn: 0.5 },
  { at: [0.1, 0, -3.1], turn: -0.25 },
]
export const EVERYTHING = 4

// A piece of the set: its light and shade (red, 1 the tone itself) and how far it runs from its
// first tone to its second (green), worked out point by point (Set.js).
function tinted(geometry, shade) {
  // Rounded while its points are still shared: split first, a curve would be shaded in flats.
  geometry.computeVertexNormals()
  const built = geometry.index ? geometry.toNonIndexed() : geometry
  const points = built.attributes.position
  const colours = new Float32Array(points.count * 3)
  for (let index = 0; index < points.count; index++) {
    const [light, blend] = shade(points.getX(index), points.getY(index), points.getZ(index))
    colours.set([light, blend, 0], index * 3)
  }
  built.setAttribute("color", new THREE.BufferAttribute(colours, 3))
  return built
}
const smooth = THREE.MathUtils.smoothstep

// ---------------------------------------------------------------- the sweep
// One sheet bent from the floor into the wall, so there is no corner for the eye to find: the
// floor in the deeper tone, washing pale up the curve. Its light is what a photographer would
// put on it: a soft pool behind the can, falling away to the sides and toward the front.
const FRONT = 16
const BEND = -4.2
const CURVE = 5
const TOP = 22
const floorRun = FRONT - BEND
const curveRun = (Math.PI / 2) * CURVE
const wallRun = TOP - CURVE
const run = floorRun + curveRun + wallRun
const sweep = new THREE.PlaneGeometry(52, 1, 104, 140)
const points = sweep.attributes.position
for (let index = 0; index < points.count; index++) {
  const along = (points.getY(index) + 0.5) * run
  let y
  let z
  if (along < floorRun) {
    y = 0
    z = FRONT - along
  } else if (along < floorRun + curveRun) {
    const angle = (along - floorRun) / CURVE
    y = CURVE - CURVE * Math.cos(angle)
    z = BEND - CURVE * Math.sin(angle)
  } else {
    y = CURVE + (along - floorRun - curveRun)
    z = BEND - CURVE
  }
  points.setXYZ(index, points.getX(index), y, z)
}
const light = (x, y, z) => {
  const across = (x - CAN.at[0] - 0.6) / 9
  const up = (y - 2.2) / 7
  const forward = Math.max(0, z - 2) / 12
  const fall = Math.min(1, Math.hypot(across, up * 0.9) + forward * 0.8)
  return 1 - 0.2 * smooth(fall, 0.3, 1.1)
}
export const SET = [
  // The floor's tone round the disc and toward the eye, washing out behind it and up the curve.
  // Painted, not printed: its tone clouds a little, as a rolled backdrop's does.
  { geometry: tinted(sweep, (x, y, z) => [light(x, y, z), (1 - smooth(y, 0, 1.1)) * (1 - smooth(-z, 1.2, 4.2))]), tones: ["wash", "floor"], shadow: false, mottle: [0.06, 0.4] },
]

// ---------------------------------------------------------------- the riser and the plate
// The can stands on a low round block in the set's own colour, a shade off the floor, and on it
// a thin white plate: the one thing on the set that does not take the flavour, so the can's foot
// reads against it. Fine round, so their edges read as curves in the lighter picture too.
// (A profile is listed from the bottom up, so its faces look outward.)
const rounded = (radius, top, lip, base = 0) => {
  const profile = [[radius, base]]
  for (let step = 6; step >= 0; step--) {
    const angle = (step / 6) * (Math.PI / 2)
    profile.push([radius - lip + lip * Math.sin(angle), top - lip + lip * Math.cos(angle)])
  }
  profile.push([0, top])
  return profile
}
const riser = new THREE.LatheGeometry(rounded(STAGE.radius, STAGE.top, 0.03).map(([r, y]) => new THREE.Vector2(r, y)), 128).translate(...STAGE.at)
SET.push({ geometry: tinted(riser, () => [1, 0]), tones: ["riser"], mottle: [0.03, 2.2], gobo: false })
const b = createBuilder()
b.lathe(rounded(PLATE.radius, STAGE.top + PLATE.top, 0.012, STAGE.top), { at: [CAN.at[0], 0, CAN.at[2]], color: "#f6f6f2", sides: 128 })

export const BUILT = b.geometry()

// ---------------------------------------------------------------- the product
// The can: the kit builds it from the form and wraps each flavour's flat picture round it. The
// owner's own label (`--label`) takes the first flavour's place. The two behind are the same
// can, each showing a flavour the one in front is not (`beside`), so the three are always the
// whole range.
const can = {
  form: FORM,
  height: CAN.height,
  // Ink on bare metal. Another form (`--form bottle`) keeps its own finishes.
  finish: FORM === "can" ? { body: "aluminium", lid: "aluminium", label: { kind: "gloss", metal: 0.25 } } : undefined,
  cold: true,
  variants: [
    { id: "citrus", label: ARTWORK.label || "/product/citrus.webp" },
    { id: "mint", label: ARTWORK.labels[1] || "/product/mint.webp" },
    { id: "berry", label: ARTWORK.labels[2] || "/product/berry.webp" },
  ],
}
export const PRODUCTS = [
  { ...can, id: "can", at: CAN.at, turn: -0.35, drag: true, accent: true, knock: true, tilt: 0.14 },
  { ...can, id: "second", at: BEHIND[0].at, turn: BEHIND[0].turn, beside: ["can", 0] },
  { ...can, id: "third", at: BEHIND[1].at, turn: BEHIND[1].turn, beside: ["can", 1] },
]

// Each flavour's cut-outs (public/product/fruit.webp, a row a flavour: two of its fruit, an ice
// cube, a drop). Small ones close round the can, passing in front of it; larger ones further
// out. One track (`bits`) brings them in, and they thin out over the copy (Sprites.js).
const FRUIT = { atlas: "/product/fruit.webp", grid: [4, 3] }
const bits = (variant, row) => [
  { id: `${variant}-near`, ...FRUIT, use: [row * 4, row * 4 + 1, row * 4 + 3], count: 6, move: "orbit", around: "can", radius: 0.8, rise: [0.08, 1.05], size: 0.15, speed: 0.3, spin: 0.3, shy: 0.14, variant, track: "bits" },
  { id: `${variant}-out`, ...FRUIT, use: [row * 4, row * 4 + 1], count: 6, move: "orbit", around: "can", radius: 1.6, rise: [-0.05, 1.3], size: 0.27, speed: 0.18, spin: 0.22, shy: 0.14, variant, track: "bits" },
]
// The same out of focus, hanging in the air behind the can (public/product/fruit-soft.webp, a
// row a flavour: its fruit a little soft, then fruit and ice very soft): a few at mid distance,
// a few far off by the backdrop, each drifting slowly where it is. They give the set its depth.
const SOFT = { atlas: "/product/fruit-soft.webp", grid: [4, 3] }
const hanging = (variant, row) => [
  { id: `${variant}-mid`, ...SOFT, use: [row * 4, row * 4 + 1], count: 6, move: "float", at: [CAN.at[0] + 0.6, 0, -1.9], radius: 1.7, rise: [0.5, 2.7], size: 0.38, speed: 0.45, spin: 0.12, variant, track: "air", amount: 1 },
  { id: `${variant}-far`, ...SOFT, use: [row * 4 + 2], count: 7, move: "float", at: [CAN.at[0] + 0.2, 0, -4.3], radius: 2.8, rise: [0.7, 4.2], size: 0.7, speed: 0.3, spin: 0.08, variant, track: "air", amount: 1 },
]
export const SPRITES = [
  ...hanging("citrus", 0),
  ...hanging("mint", 1),
  ...hanging("berry", 2),
  ...bits("citrus", 0),
  ...bits("mint", 1),
  ...bits("berry", 2),
  // The fizz off the opened can (public/product/fizz.webp: bubbles and a drop), up out of its
  // top and fanning out as it climbs.
  { id: "fizz", atlas: "/product/fizz.webp", grid: [2, 2], count: 36, move: "rise", at: [CAN.at[0], CAN.at[1], CAN.at[2] + 0.13], radius: 0.24, rise: [CAN.height, CAN.height + 0.8], size: 0.1, speed: 1.2, upright: true, track: "fizz" },
]

// A strip light behind the can on the right, so its edge reads against the backdrop, and a
// small cool one low in front that lifts the drops on it.
export const LAMPS = [
  { at: [3.6, 2.4, -2.6], color: "#eef4ff", power: 4.5, reach: 9 },
  { at: [2.4, 0.8, 2.6], color: "#f2fbff", power: 1.4, reach: 5 },
]

// A studio: no sky shows, the air is clear and even, the sun is the soft box above the left
// shoulder, brought near so its shadows are worked out over the set, and the camera can come
// close to the can.
export const SETTING = { sun: 0.85, ambient: 0.95, fog: 0.5, evenFog: true, shadow: [6, 12], sunAt: 9, bias: [-0.0003, 0.02], near: 0.05, sunY: 1.05 }
// The studio's own light on the set: the bright threads water throws, stirring slowly over
// floor and backdrop alike, and the set a little darker under each thing that stands on it.
export const STUDIO = {
  turn: 0,
  gobo: { map: "/product/caustics.webp", toward: [0.45, -0.55, -0.7], size: 5, strength: 0.09, sway: 0.012, above: -3 },
  // The two cans behind have the kit's own shadow under them, which leaves with them on the
  // second page; the riser is always there.
  contact: [
    { at: [STAGE.at[0], 0, STAGE.at[2]], radius: 1.34, strength: 0.24 },
    { at: [CAN.at[0], STAGE.top, CAN.at[2]], radius: 0.72, strength: 0.2 },
  ],
}

// A world file names all eight things the scene takes. A studio has no terrain, water, air,
// scattered things or loaded files.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
