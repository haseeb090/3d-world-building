// A carton of whole leaf tea, photographed the way tea is: a dark room, wet slate, and one light from
// behind that goes through the glass. It is here as an example of a product page for a boxed product
// (the tea, Wrenfold, is made up). The product kit folds the carton from its size and a flat picture
// of its print, and opens and unfolds it; the glass and what happens in it are this world's own
// (components/journey/tea).
//
// Choose another blend and the print, the tea, the leaves on the slate and the light on the cloth change
// together (tea/light.js).
//
// Built at ten times life: the carton is 140 mm and stands 1.4 m, so the camera, the fog and the
// shadows of the engine suit it as they suit a room. Plain data, with three.js used only for
// geometry, so the tests can load it in Node. The water on the slate lies at y = 0; the visitor looks
// toward -z.
import { ARTWORK } from "./artwork.js"
import { heavyBoard } from "./board.js"
import { createBuilder } from "./build.js"
import { softboxes } from "./studio.js"
import { moss, spill } from "./table.js"

const FORM = ARTWORK.form || "box"
const OWN = Boolean(ARTWORK.label) || FORM !== "box"
const SIZE = [80, 140, 50] // mm
// White, for it is drawn in its own colours; an owner's box keeps the kit's bag, in plain brown paper.
const BAG = { kind: "matte", color: OWN ? "#806b42" : "#ffffff" }
// The lid stands square to the front lamp when it is open: its foil is a shade deeper.
const LID = Object.fromEntries(["top-inside", "tuck", "dust-left", "dust-right"].map((name) => [name, { kind: "card", color: "#7a5820" }]))
export const CARTON = { at: [-0.7, 0.022, -0.12], height: 1.4, size: SIZE.map((side) => side / 100), turn: -0.34 }
export const TUMBLER = { at: [0.36, 0.02, 0.5], tall: 0.98, radius: 0.4 }
// `level`: how high the tea stands in it; `spout`: the way that points (x, z).
export const POT = { at: [-1.5, 0.02, -1.0], radius: 0.54, lip: 0.86, mouth: 0.25, level: 0.58, spout: [-0.86, 0.51] }
export const EVERYTHING = 4
// The window in the front of the board: from the panel's top left, and its radius, mm.
if (!OWN) heavyBoard(SIZE, BAG, { x: 40, y: 78, r: 17.2 })

// ---------------------------------------------------------------- the product
export const PRODUCTS = [
  {
    id: "carton", form: FORM, at: CARTON.at, height: CARTON.height, turn: CARTON.turn, drag: true, accent: true, shadow: 0.35,
    // Another form (`--form pouch`) keeps its own size and finishes, and stands as tall.
    ...(FORM === "box" ? { size: SIZE, bag: BAG, finish: OWN ? undefined : { body: { kind: "card", color: "#a87c35" }, ...LID, name: { kind: "aluminium", color: "#e2b25c" }, leaves: { kind: "matte", color: "#ffffff" }, behind: { kind: "matte", color: "#000000" }, bag: BAG } } : {}),
    variants: [
      { id: "oolong", label: ARTWORK.label || "/product/oolong.webp" },
      { id: "jasmine", label: ARTWORK.labels[1] || "/product/jasmine.webp" },
      { id: "breakfast", label: ARTWORK.labels[2] || "/product/breakfast.webp" },
    ],
  },
]

// ---------------------------------------------------------------- the table
const SPILL = [-0.22, 0.02, 1.06]
// Where the slate is level, for what stands on it, and where it is hollowed and holds water (below 0):
// [x, z, how wide, how high]. The stone itself is made by tea/Slate.js.
export const FEET = [
  [CARTON.at[0], CARTON.at[2], 0.62, CARTON.at[1]], [TUMBLER.at[0], TUMBLER.at[2], 0.5, TUMBLER.at[1]], [POT.at[0], POT.at[2], 0.5, POT.at[1]],
  [SPILL[0], SPILL[2], 0.5, SPILL[1]], [1.7, 1.15, 0.62, -0.03], [-1.5, 1.35, 0.5, -0.025],
]
// The dry tea in front, of the blend on show: the last one sinks away and the next falls in.
export const SET = ["oolong", "jasmine", "breakfast"].map((variant) => ({ geometry: spill(variant), variant, at: SPILL, shadow: true, rough: 0.4 }))
const green = moss([[-2.0, 0.02, 0.52, 0.24, 0.13], [-0.08, -1.02, 0.34, 0.2, 0.12]])
export const SCATTER = [green.shoots]

// ---------------------------------------------------------------- the light
export const PANELS = softboxes(CARTON.at, CARTON.height, { colour: "#fff0dc", key: 0.55, edge: 0.9, top: 0.35, fill: 0.2 })
export const LAMPS = [
  // From behind and to the right, over the wet stone toward the camera: what the picture is lit by.
  { at: [3.4, 4.6, -5.2], aim: [-3.1, -4.4, 5.4], wide: 0.5, soft: 0.9, color: "#ffe2b8", power: 170, reach: 40, shadow: true },
  // A small one from the front left, on the carton's print.
  { at: [-3.4, 3.4, 4.6], aim: [2.8, -2.6, -4.7], wide: 0.3, soft: 1, color: "#fff1dc", power: 95, reach: 30, shadow: true },
]
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.006 }
export const SETTING = {
  sun: 0, ambient: 0.3, fog: 0.4, evenFog: true, shadow: [4.5, 9], sunAt: 9, bias: [-0.0003, 0.012], near: 0.05, sunY: 1.1, rim: 0, soft: 0.9,
  shadeBox: [-3.4, -0.3, -2.6, 2.8, 2.4, 2.8], bounce: 1,
  picture: { exposure: 1.15, contrast: 1.06, colour: 1.05, bloom: 0.45, reach: 0.25, corners: 0.5, vignette: 0.15 },
}
export const STUDIO = {}

// What the light that comes off things is worked out from: the stone, as a plain dark slab. The
// stone that is seen (tea/Slate.js) lies on it.
const slab = createBuilder()
slab.box(24, 0.6, 20, { at: [0, -0.64, -2], color: "#0b0d0e", rough: 0.9, edge: 0 })
slab.keep(green.bed)
export const BUILT = slab.geometry()

export const TERRAIN = null
export const WATER = []
export const AIR = []
export const ASSETS = []
