// A phone standing in the sea at the blue hour. The app on it (Neap, made up for this example)
// draws one night's tide, and the sea round it stands where the app says it does: tide.js holds the
// numbers, the journeys say the hour, and Coast.js moves the water. The phone, the laptop and the
// tablet are the product kit's (forms.js), each dressed in one flat picture; handset.js gives the
// phone its frame, its lenses and what is inside it.
//
// Built at ten times life: the phone stands 1.47 m tall. Plain data, with three.js used only for
// geometry, so the tests can load it in Node. Metres of the world, y up; y = 0 is the top of the
// stone the phone stands on, which the sea just covers at high water. The visitor looks toward -z.
//
// The owner's screenshots (`--label a.png,b.png,c.png`) take the phone's three screens in order; a
// fourth is the laptop's and a fifth the tablet's. The example's own moving point and its notice
// belong to its own screens, and are left off an owner's.
import * as THREE from "three"
import { ARTWORK } from "./artwork.js"
import { crag, noise } from "./basalt.js"
import { createBuilder } from "./build.js"
import { BRIGHT } from "./glow.js"
import { shapeOf } from "./shapes.js"
import { softboxes } from "./studio.js"
import { useSurface } from "./surface.js"

const FORM = ARTWORK.form || "phone"
export const OWN = Boolean(ARTWORK.label) // the owner's screens, and not the example's
export const HANDSET = FORM === "phone" // handset.js dresses the kit's phone; another form stands as the kit makes it
const sized = (form) => shapeOf(form).size.map((side) => (side * 10) / 1000)
const [pw, ph, pd] = shapeOf(FORM).size

// Another form stands as tall as the phone would, so every view of the journeys still holds it.
export const PHONE = { at: [0, 0, 0], height: 1.467, width: (1.467 * pw) / ph, depth: (1.467 * pd) / ph }
const [lw, lh, ld] = sized("laptop")
export const LAPTOP = { at: [2.82, 0.06, -3.8], width: lw, height: lh, depth: ld }
const [tw, th] = sized("tablet")
export const TABLET = { at: [-1.75, 0.1, -3.3], width: tw, height: th }
export const EVERYTHING = 5

// ---------------------------------------------------------------- the stones
// Each crag is a crowd of basalt columns (basalt.js); `top` says how high they stand, place by
// place. The phone's falls away in steps, lowest in front, so that the sea has a way to climb.
const smooth = THREE.MathUtils.smoothstep
const step = (value, by = 0.055) => Math.round(value / by) * by
export const COLUMNS = [
  ...crag({
    at: [0, 0], reach: 2.75, seed: 21,
    top: (x, z, own) => {
      if (Math.abs(x) < 0.52 && Math.abs(z) < 0.27) return 0
      const d = Math.hypot(x * 0.95, z)
      const fall = -0.05 - 0.5 * smooth(d, 0.45, 2.3) - 0.4 * smooth(-z, 1.0, 1.7)
      const behind = smooth(-z, 0.3, 0.9) * smooth(x, 0.55, 1.5) * 0.5
      return step(fall + behind + (own - 0.5) * 0.17)
    },
  }),
  // The laptop's and the tablet's: flat where the thing stands, broken round it.
  ...crag({
    at: [LAPTOP.at[0], LAPTOP.at[2]], reach: 2.9, seed: 5, round: 22,
    top: (x, z, own) => {
      if (Math.abs(x) < 1.75 && Math.abs(z) < 1.25) return LAPTOP.at[1]
      const d = Math.hypot(x * 0.82, z)
      return d > 2.4 ? null : step(0.02 - 0.55 * smooth(d, 1.4, 2.3) - 0.22 * own + (z < -1.2 ? 0.42 * own : 0) + smooth(x, 1.7, 2.6) * 0.5)
    },
  }),
  ...crag({
    at: [TABLET.at[0], TABLET.at[2]], reach: 1.75, seed: 9, round: 22,
    top: (x, z, own) => (Math.abs(x) < 1.1 && Math.abs(z) < 0.32 ? TABLET.at[1] : step(-0.08 - 0.3 * own - 0.25 * smooth(Math.hypot(x, z), 0.8, 1.7))),
  }),
]
// Skerries further out.
// Each is a low ridge, higher toward one end, that the sea has broken into.
const skerry = ([x0, z0], reach, high, seed, wide = 0.6) => crag({
  at: [x0, z0], reach, seed, step: wide, round: 14,
  top: (x, z, own) => {
    const along = x / reach
    const ridge = Math.max(0, 1 - Math.abs(z + x * 0.25) / (reach * 0.42)) ** 0.7
    const run = smooth(along, -1, 0.35) * (1 - smooth(along, 0.45, 1))
    return high * ridge * run * (0.35 + 0.65 * (0.5 + 0.5 * noise(x * 0.9, seed, z * 0.9)) + 0.25 * (own - 0.5)) - 0.34
  },
})
// Stacks beyond them: what is left of a cliff. Each stands sheer on one side and goes down to the sea
// in steps on the other (`way` 1: to the right). The side of it that is never seen is left out.
const stack = ([x0, z0], reach, high, seed, way = 1) => crag({
  at: [x0, z0], reach, seed, step: 0.66, round: 10, loose: 0.32,
  top: (x, z, own) => {
    if (z < -0.3 * reach) return null
    const along = (x * way) / reach
    const ridge = Math.max(0, 1 - Math.abs(z) / (reach * 0.55)) ** 0.45
    const run = smooth(along, -0.86, -0.5) * (1 - 0.86 * smooth(along, -0.2, 0.95))
    return step(high * ridge * run * (0.72 + 0.4 * noise(x * 0.5, seed, z * 0.5)) + (own - 0.5) * 0.4, 0.07) - 0.34
  },
})
export const FAR_COLUMNS = [
  ...skerry([-7.5, -10.5], 2.8, 0.66, 31, 0.5),
  ...skerry([9.4, -14], 3.6, 0.62, 32, 0.5),
  ...stack([-15, -31], 5, 1.7, 33, -1),
  ...stack([20.5, -44], 7, 3.4, 41),
  ...stack([33, -52], 3.4, 2.4, 52),
]

// What the engine works its light out from (shade.js, bounce.js): the same stones, plain and a
// little smaller, so that they stand out of sight inside the ones that are drawn.
const b = createBuilder()
for (const { x, z, height, sides } of COLUMNS) {
  const reach = Math.min(...sides.map(([, far]) => far)) * 0.86
  b.cylinder(reach, reach, height + 1.0, { at: [x, -1.04, z], color: "#1c2126", sides: 6 })
}
export const BUILT = b.geometry()
// Coast.js draws with these: the stone's breaks, its worn cups and its pits, and the water's ripples.
for (const name of ["rock", "hammered", "cast", "ripple"]) useSurface(name)

// ---------------------------------------------------------------- the devices
// Every screen is the screenshot as made, laid at its own shape on the glass (never stretched); a
// screenshot of another shape stands whole inside the screen on the device's own ground.
const GROUND = "#0b1f30"
const DARK = { body: { kind: "aluminium", color: "#4b5b66" }, pad: { kind: "plastic", color: "#1a252d", metal: 0, gloss: 0.3 }, screen: { kind: "screen", bright: BRIGHT } }
export const PRODUCTS = [
  {
    id: "phone",
    form: FORM,
    at: PHONE.at,
    turn: 0,
    height: PHONE.height,
    ground: GROUND,
    drag: true,
    accent: true,
    shadow: 0,
    // (The body's colour is handset.js's own, for a page that draws the phone flat.)
    finish: { ...(HANDSET && { body: { kind: "aluminium", color: "#2b4a5b" } }), screen: { kind: "screen", bright: BRIGHT } },
    // The hour and the point, where nothing draws them live: a page with no WebGL, another form.
    layers: OWN ? [] : ["/product/still.webp"],
    variants: [
      { id: "tide", label: ARTWORK.label || "/product/tide.webp" },
      { id: "shore", label: ARTWORK.labels[1] || "/product/shore.webp" },
      { id: "week", label: ARTWORK.labels[2] || "/product/week.webp" },
    ],
  },
  { id: "laptop", form: "laptop", at: LAPTOP.at, turn: -0.3, height: LAPTOP.height, open: 1, ground: GROUND, shadow: 0, finish: DARK, label: ARTWORK.labels[3] || "/product/laptop.webp" },
  { id: "tablet", form: "tablet", at: TABLET.at, turn: 0.22, height: TABLET.height, ground: GROUND, shadow: 0, finish: DARK, label: ARTWORK.labels[4] || "/product/tablet.webp" },
]
// Where each one's picture is, in the form's own millimetres: its width and height, the height of
// its middle, and how far forward it stands. The stone and the water are lit from there.
const slab = (form) => {
  const { size, label } = shapeOf(form)
  return [label[0], label[1], size[1] / 2, size[2] / 2 + 0.3]
}
const { base, label: wide, size: open } = shapeOf("laptop")
export const SCREENS = [
  { id: "phone", picture: ["phone", "tablet"].includes(FORM) ? slab(FORM) : slab("phone") },
  { id: "laptop", picture: [wide[0], wide[1], base + open[2] / 2 + 4, -open[2] / 2 + 0.5] },
  { id: "tablet", picture: slab("tablet") },
]

// The metal's light: tall soft boxes round the phone, a little cold.
export const PANELS = softboxes(PHONE.at, PHONE.height, { colour: "#d3e6f5", key: 1.5, edge: 1.2, top: 1.0, fill: 0.9 })

export const SETTING = {
  sun: 1, ambient: 1, fog: 1.4, mist: 1.6, mistTop: 5, sunHaze: 0.25, floor: -0.5,
  shadow: [7, 9], sunAt: 24, bias: [-0.0004, 0.02], near: 0.05, rim: 0, soft: 1.6,
  shadeBox: [-3.2, -1, -3, 3.2, 2.2, 3],
  picture: { contrast: 1.08, colour: 1.06, bloom: 0.45, vignette: 0.2, corners: 0.6, reach: 0.16 },
}

// A world file names all eight things the scene takes. The sea and the far shore are Coast.js's.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
