// A carton of whole-leaf tea on a low riser, a cup of it poured beside it, on a sweep of paper in
// the blend's own colour: a product photographer's set. It is here as an example of a product page
// for a box. The carton is not modelled: it is the product kit's folding carton
// (components/journey/world/forms.js), six panels and their flaps hinged as a real one's are,
// dressed in one flat picture of its net, the sheet a printer gets, with the foil and the
// embossing of that sheet as maps. Its top opens on its tuck, the inner bag comes up, and it
// unfolds into the sheet. The riser, the cup, the tea in it and the leaves and blossom strewn
// about are the set's (the kit's Set.js): each takes its colour from the theme's `variants`, so a
// change of blend changes the paper, the tea in the cup and what lies about.
//
// Built at ten times life, like the can: the carton stands 1.48 m tall. Plain data, with three.js
// used only for geometry, so the tests can load it in Node. Metres of the world, y up, the floor
// at y = 0; the visitor looks toward -z.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { ARTWORK } from "./artwork.js"
import { createBuilder } from "./build.js"
import { boxFlaps, shapeOf } from "./shapes.js"

const FORM = ARTWORK.form || "box"
// The carton, mm: 82 wide, 148 tall, 54 deep. Another form (`--form bottle`) stands as tall as
// the carton would, so every view of the journeys still holds it.
const SIZE = [82, 148, 54]
export const RISER = { at: [0.95, 0, 0], radius: 0.8, top: 0.1 }
const [wide, tall, deep] = FORM === "box" ? SIZE : shapeOf(FORM).size
export const CARTON = { at: [0.95, RISER.top, 0], height: 1.48, width: (1.48 * wide) / tall, depth: (1.48 * deep) / tall }
// The carton's sheet, unfolded (forms.js box), in metres: `across` wide and `up` tall, standing
// in the plane of the front, its front over the carton's own place, lifted by the base flap and
// its tuck. Each panel's middle, for the notes that name them.
const mm = CARTON.height / tall
const [W, H, D] = [wide * mm, tall * mm, deep * mm]
const flaps = boxFlaps([wide, tall, deep])
const lift = D + flaps.tuck * mm
export const NET = {
  size: [W, H, D],
  z: CARTON.at[2] + D / 2,
  across: 2 * W + 2 * D + flaps.glue * mm,
  up: H + 2 * D + 2 * flaps.tuck * mm,
  left: CARTON.at[0] - W / 2 - D,
  foot: CARTON.at[1],
  faces: {
    front: [CARTON.at[0], CARTON.at[1] + lift + H / 2],
    left: [CARTON.at[0] - W / 2 - D / 2, CARTON.at[1] + lift + H / 2],
    right: [CARTON.at[0] + W / 2 + D / 2, CARTON.at[1] + lift + H / 2],
    back: [CARTON.at[0] + W + D, CARTON.at[1] + lift + H / 2],
    top: [CARTON.at[0] + W + D, CARTON.at[1] + lift + H + D / 2],
    base: [CARTON.at[0], CARTON.at[1] + lift - D / 2],
    dust: [CARTON.at[0] - W / 2 - D / 2, CARTON.at[1] + lift + H + flaps.dust * mm * 0.5],
    glue: [CARTON.at[0] + 1.5 * W + D + flaps.glue * mm * 0.5, CARTON.at[1] + lift + H / 2],
  },
}
// The cup beside it, in front and to the right, on a coaster of dark slate.
const COASTER = 0.04
export const CUP = { at: [2.02, COASTER, 0.82], radius: 0.36, height: 0.5 }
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
// The same numbers every time, so two builds of the set are the same set.
let seed = 20261
const random = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

// ---------------------------------------------------------------- the sweep
// One sheet of paper bent from the floor up into the wall, as a photographer hangs it: no corner
// to see. Its light is a soft pool behind the carton, falling away to the sides and toward the
// eye, so the paper is deepest at the frame's edges.
const FRONT = 16
const BEND = -3.4
const CURVE = 3.6
const TOP = 16
const floorRun = FRONT - BEND
const curveRun = (Math.PI / 2) * CURVE
const run = floorRun + curveRun + (TOP - CURVE)
const sweep = new THREE.PlaneGeometry(60, 1, 120, 150)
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
const pool = (x, y, z) => {
  const across = (x - CARTON.at[0] - 0.5) / 7.5
  const up = (y - 2.2) / 5.5
  const forward = Math.max(0, z - 1.5) / 11
  const fall = Math.min(1, Math.hypot(across, up) + forward * 0.7)
  return 0.6 + 0.52 * (1 - smooth(fall, 0.04, 0.96))
}

// ---------------------------------------------------------------- the riser
// A low round block of the paper's own colour, a shade deeper: the carton stands on it.
const lip = 0.022
const disc = [[0, RISER.top], [RISER.radius - lip, RISER.top]]
for (let step = 1; step <= 6; step++) {
  const angle = (step / 6) * (Math.PI / 2)
  disc.push([RISER.radius - lip + lip * Math.sin(angle), RISER.top - lip + lip * Math.cos(angle)])
}
disc.push([RISER.radius, 0])
// (A profile is listed from the bottom up, so its faces look outward.)
const riser = new THREE.LatheGeometry(disc.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 128).translate(...RISER.at)

// ---------------------------------------------------------------- the cup
// A small stoneware cup with no handle, thrown a little uneven at the lip, and the tea in it.
const R = CUP.radius
const wall = [[0, 0.03], [R * 0.5, 0.03], [R * 0.56, 0], [R * 0.6, 0], [R * 0.64, 0.035], [R * 0.82, 0.16], [R * 0.95, 0.33], [R, CUP.height - 0.02], [R * 0.99, CUP.height], [R * 0.955, CUP.height], [R * 0.94, CUP.height - 0.03], [R * 0.9, 0.33], [R * 0.76, 0.17], [R * 0.5, 0.075], [0, 0.065]]
const cup = new THREE.LatheGeometry(wall.map(([r, y]) => new THREE.Vector2(r, y)), 96).translate(...CUP.at)
cup.computeVertexNormals()
const tea = new THREE.CircleGeometry(R * 0.925, 64).rotateX(-Math.PI / 2).translate(CUP.at[0], CUP.at[1] + CUP.height - 0.085, CUP.at[2])

// ---------------------------------------------------------------- what lies about
// Dried leaves, each a strip rolled along its length and bent, as whole-leaf tea is; and a few
// blossoms lying where they fell.
function leafOf(length, width) {
  const leaf = new THREE.PlaneGeometry(length, width, 8, 3).rotateX(-Math.PI / 2)
  const at = leaf.attributes.position
  const curl = 0.5 + random() * 1.1
  const bend = (random() - 0.5) * 0.9
  const twisted = (random() - 0.5) * 5
  for (let index = 0; index < at.count; index++) {
    const along = at.getX(index) / length
    const acrossIt = at.getZ(index) / width
    const taper = 1 - Math.pow(Math.abs(along) * 2, 2.2)
    const z = acrossIt * width * Math.max(0.12, taper)
    // Rolled across its width, twisted along its length as a dried leaf is, and lifted at its
    // two ends.
    const roll = Math.abs(z) * curl * 0.9
    const twist = along * twisted
    at.setXYZ(index, at.getX(index), 0.014 + roll * Math.cos(twist) + Math.abs(z * Math.sin(twist)) + along * along * length * 0.35 * Math.abs(bend), z * Math.cos(twist) + along * along * length * bend * 0.5)
  }
  leaf.computeVertexNormals()
  return leaf
}
function strew(count, spots, make) {
  const made = []
  for (let index = 0; index < count; index++) {
    const [cx, cz, spread] = spots[index % spots.length]
    const angle = random() * Math.PI * 2
    const far = Math.sqrt(random()) * spread
    made.push(make().rotateY(random() * Math.PI * 2).translate(cx + Math.cos(angle) * far, 0, cz + Math.sin(angle) * far))
  }
  return mergeGeometries(made)
}
// A spill of it in front of the riser, thick at its middle and thinning out, a pinch by the cup,
// and a few leaves far out toward the eye.
const SPOTS = [[0.3, 1.12, 0.12], [0.3, 1.12, 0.22], [0.3, 1.12, 0.4], [0.4, 1.18, 0.2], [0.3, 1.12, 0.3], [2.62, 0.62, 0.2], [-0.5, 2.0, 0.5], [1.9, 2.5, 0.6]]
const leaves = strew(150, SPOTS, () => leafOf(0.09 + random() * 0.09, 0.022 + random() * 0.016))
// A blossom as it falls from the stem: five narrow petals, cupped, no two lying alike.
function bloomOf(size) {
  const parts = []
  for (let petal = 0; petal < 5; petal++) {
    const turn = (petal / 5) * Math.PI * 2 + (random() - 0.5) * 0.3
    parts.push(new THREE.SphereGeometry(1, 12, 8).scale(size * 0.15, size * 0.03, size * 0.4).translate(0, 0, size * 0.42).rotateX(-0.32 - random() * 0.3).rotateY(turn))
  }
  return mergeGeometries(parts).translate(0, size * 0.1, 0)
}
// Where they lie, [x, z, size]: two on the riser at the carton's foot, the rest about the floor.
const BLOOMS = [[1.38, 0.5, 0.125], [0.42, 0.48, 0.11], [0.62, 1.34, 0.14], [1.5, 1.42, 0.12], [2.74, 0.98, 0.13], [-0.2, 1.72, 0.13], [0.98, 2.1, 0.15]]
const lies = (index) => (index < 2 ? RISER.top : 0)
const blooms = mergeGeometries(BLOOMS.map(([x, z, size], index) => bloomOf(size).rotateY(index * 1.3).translate(x, lies(index), z)))
const hearts = mergeGeometries(BLOOMS.map(([x, z, size], index) => new THREE.SphereGeometry(size * 0.075, 10, 8).scale(1, 0.7, 1).translate(x, lies(index) + size * 0.09, z)))

export const SET = [
  // The paper: the wall's tone above, the floor's round the riser and toward the eye.
  // A painted backdrop: its colour clouded a little, as a canvas one is.
  { geometry: tinted(sweep, (x, y, z) => [pool(x, y, z), (1 - smooth(y, 0, 1.6)) * (1 - smooth(-z, 1.2, 4.2))]), tones: ["wash", "floor"], shadow: false, mottle: [0.075, 0.42] },
  { geometry: tinted(riser, () => [1, 0]), tones: ["riser"], mottle: [0.035, 2.4], gobo: false },
  { geometry: cup, tones: ["cup"], finish: { kind: "gloss" } },
  { geometry: tea, tones: ["tea"], finish: { kind: "liquid", still: true }, shadow: false },
  { geometry: leaves, tones: ["leaf"], finish: { kind: "matte" }, shadow: false },
  { geometry: blooms, tones: ["bloom"], finish: { kind: "paper" } },
  { geometry: hearts, tones: ["heart"], finish: { kind: "matte" }, shadow: false },
]

// ---------------------------------------------------------------- the product
// The carton: the kit folds it from the net and dresses each panel from the one picture. The
// owner's own artwork (`--label a.png,b.png,c.png`) takes the blends' places, and the example's
// foil and embossing are then left off: theirs are made with scripts/finish.cjs.
const own = Boolean(ARTWORK.label)
export const PRODUCTS = [
  {
    id: "carton",
    form: FORM,
    size: SIZE,
    at: CARTON.at,
    turn: 0.55,
    height: CARTON.height,
    ground: "#143b2c",
    drag: true,
    accent: true,
    bag: true,
    // It leans a little to the pointer, and rocks on its riser when it is clicked.
    tilt: 0.1,
    knock: true,
    // Board the colour of unbleached card inside and on the flaps; an inner bag of matt foil.
    finish: { body: { kind: "card", color: "#c9c0aa" }, bag: { kind: "plastic", color: "#c2b9a2", gloss: 0.5, metal: 0.6 } },
    maps: own ? undefined : { roughness: "/product/carton.roughness.png", metalness: "/product/carton.metalness.png", normal: "/product/carton.normal.png" },
    variants: [
      { id: "green", label: ARTWORK.label || "/product/carton-green.webp" },
      { id: "dusk", label: ARTWORK.labels[1] || "/product/carton-dusk.webp" },
      { id: "marigold", label: ARTWORK.labels[2] || "/product/carton-marigold.webp" },
    ],
  },
]

// What comes up out of the open carton (public/product/botanicals.webp, a row a blend: two
// leaves and a blossom), and the steam off the cup (public/product/steam.webp). Each blend's own
// rise while it is the one on show: the nearer ones whirl up round the open top, the outer ones
// rise straight; all of them part round the pointer and scatter from a click.
const ATLAS = { atlas: "/product/botanicals.webp", grid: [3, 3] }
const rising = (variant, row) => [
  { id: `${variant}-near`, ...ATLAS, use: [row * 3, row * 3 + 1, row * 3 + 2], count: 12, move: "whirl", around: "carton", radius: 0.7, rise: [0.9, 2.0], size: 0.24, speed: 1, spin: 0.5, shy: 0.12, variant, track: "rise" },
  { id: `${variant}-out`, ...ATLAS, use: [row * 3, row * 3 + 1, row * 3 + 2], count: 9, move: "rise", around: "carton", radius: 1.5, rise: [0.95, 2.3], size: 0.36, speed: 0.8, spin: 0.35, shy: 0.12, variant, track: "rise" },
]
// What hangs in the air behind the carton, out of focus (public/product/botanicals-soft.webp, a
// row a blend: a leaf and a blossom a little soft, then the same very soft): a few at mid
// distance, a few far off by the backdrop, each drifting slowly where it is. They are what gives
// the set its depth.
const SOFT = { atlas: "/product/botanicals-soft.webp", grid: [4, 3] }
const hanging = (variant, row) => [
  { id: `${variant}-mid`, ...SOFT, use: [row * 4, row * 4 + 1], count: 6, move: "float", at: [CARTON.at[0] + 0.5, 0, -1.7], radius: 1.5, rise: [0.5, 2.6], size: 0.34, speed: 0.5, spin: 0.12, variant, track: "air", amount: 1 },
  { id: `${variant}-far`, ...SOFT, use: [row * 4 + 2, row * 4 + 3], count: 7, move: "float", at: [CARTON.at[0] + 0.3, 0, -4.4], radius: 2.6, rise: [0.7, 4.2], size: 0.62, speed: 0.35, spin: 0.08, variant, track: "air", amount: 1 },
]
export const SPRITES = [
  ...hanging("green", 0),
  ...hanging("dusk", 1),
  ...hanging("marigold", 2),
  ...rising("green", 0),
  ...rising("dusk", 1),
  ...rising("marigold", 2),
  // Thin and slow, close over the cup: steam off a drink is hardly there.
  { id: "steam", atlas: "/product/steam.webp", grid: [2, 2], count: 6, move: "rise", at: [CUP.at[0], CUP.at[1], CUP.at[2]], radius: 0.07, rise: [CUP.height + 0.2, CUP.height + 0.44], size: 0.6, speed: 0.3, upright: true, shy: 0.08, track: "steam", amount: 1 },
]

// A strip light behind the carton on the right, so its edge reads against the paper, and a small
// warm one low in front that lifts the cup.
export const LAMPS = [
  { at: [3.3, 2.5, -1.5], color: "#fff4e0", power: 5.5, reach: 9 },
  { at: [2.6, 0.9, 2.6], color: "#ffe9c4", power: 1.6, reach: 5 },
]

// A studio: no sky shows, the air is clear and even, the sun is a soft box above the left
// shoulder, brought near so its shadows are worked out over the set, with enough left unlit that
// the carton's sides differ and it reads as a solid thing.
export const SETTING = { sun: 1.24, ambient: 0.54, fog: 0.4, evenFog: true, shadow: [6, 12], sunAt: 9, bias: [-0.0003, 0.02], near: 0.05, sunY: 1.05 }
// The studio's own touches (the kit's Set.js): the shadow of a branch held before the lamp,
// falling across the backdrop and stirring a little; and the set a shade darker under and close
// round what stands on it.
export const STUDIO = {
  turn: 0,
  gobo: { map: "/product/gobo.webp", toward: [0.62, -0.5, -0.6], size: 5.2, strength: 0.3, sway: 0.008, above: 0.35 },
  contact: [
    { at: [CARTON.at[0], RISER.top, CARTON.at[2]], radius: 0.74, strength: 0.3 },
    { at: [RISER.at[0], 0, RISER.at[2]], radius: 1.32, strength: 0.22 },
    { at: [CUP.at[0], 0, CUP.at[2]], radius: 0.9, strength: 0.24 },
  ],
}

// The one thing here that keeps its colour whatever the blend: the slate under the cup.
const b = createBuilder()
b.lathe([[0.5, 0], [0.52, 0.012], [0.52, COASTER - 0.01], [0.505, COASTER], [0, COASTER]], { at: [CUP.at[0], 0, CUP.at[2]], color: "#2c3134", sides: 72 })
export const BUILT = b.geometry()

// A world file names all eight things the scene takes. A studio has no terrain, water, air,
// scattered things or loaded files.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
