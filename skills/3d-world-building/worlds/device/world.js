// A phone on a low riser in a night studio, a laptop beside it and a tablet off to the left. It is
// here as an example of a product page for an app: the devices are not modelled, they are the
// product kit's (components/journey/world/forms.js), each dressed in one screenshot of a made-up
// tide-and-weather app, lit from within. The set is a photographer's at night: a sweep in deep
// ink-blue curving from the floor into the wall, a pool of light behind the phone, a rim of cool
// light along the metal (the kit's Set.js colours the sweep from the theme's `variants`, and
// cross-fades it with the screen on show). The cut-outs round the phone are the app's own signs:
// sun and cloud, waves and drops, pins and leaves.
//
// Built at ten times life: the phone stands 1.47 m tall. Plain data, with three.js used only for
// geometry, so the tests can load it in Node. Metres of the world, y up, the floor at y = 0; the
// visitor looks toward -z.
//
// The owner's screenshots (`--label a.png,b.png,c.png`) take the phone's three screens in order; a
// fourth is the laptop's and a fifth the tablet's. With the owner's own, the example's floating
// layer (its tab bar and notice) is left off.
import * as THREE from "three"
import { ARTWORK } from "./artwork.js"
import { createBuilder } from "./build.js"
import { shapeOf } from "./shapes.js"

const FORM = ARTWORK.form || "phone"
// The riser the phone stands on, and the phone: its real height, ten times over. Another form
// stands as tall as the phone would, so every view of the journeys still holds it.
export const RISER = { at: [0.9, 0, 0.2], radius: 0.8, top: 0.09 }
export const PHONE = { at: [0.9, RISER.top, 0.2], height: 1.467 }
const [pw, ph, pd] = shapeOf(FORM).size
PHONE.width = (PHONE.height * pw) / ph
PHONE.depth = (PHONE.height * pd) / ph
// The laptop beside it, behind and to the right, and the tablet to the left (the second page's).
const laptop = shapeOf("laptop").size
export const LAPTOP = { at: [3.1, 0, -1.1], height: (laptop[1] * 10) / 1000, width: (laptop[0] * 10) / 1000, depth: (laptop[2] * 10) / 1000 }
const tablet = shapeOf("tablet").size
export const TABLET = { at: [-1.35, 0, -0.55], height: (tablet[1] * 10) / 1000, width: (tablet[0] * 10) / 1000 }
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
// One sheet bent from the floor into the wall. Its light is a soft pool behind the phone, rising
// up the curve, the rest falling away into the night's own tone.
const FRONT = 16
const BEND = -4.6
const CURVE = 5
const TOP = 22
const floorRun = FRONT - BEND
const curveRun = (Math.PI / 2) * CURVE
const wallRun = TOP - CURVE
const run = floorRun + curveRun + wallRun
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
  // Where the phone is seen against it from the rail: right of the phone and low on the curve.
  const across = (x - PHONE.at[0] - 3.4) / 6.5
  const up = (y - 2.0) / 5
  const forward = Math.max(0, z - 1) / 10
  const fall = Math.min(1, Math.hypot(across, up) + forward)
  return 0.32 + 0.68 * (1 - smooth(fall, 0.05, 0.95))
}
export const SET = [
  // The floor's tone round the riser and toward the eye, the wash in the pool up the curve.
  // Painted, not printed: its tone clouds a little, which is all the texture the night needs.
  { geometry: tinted(sweep, (x, y, z) => [pool(x, y, z), (1 - smooth(y, 0, 1.4)) * (1 - smooth(-z, 1.5, 4.6))]), tones: ["wash", "floor"], shadow: false, mottle: [0.09, 0.42] },
]

// ---------------------------------------------------------------- the riser
// A low disc with a rounded lip, a shade lighter than the floor, so the phone's foot reads on it.
const b = createBuilder()
const lip = 0.03
const disc = [[0, RISER.top], [RISER.radius - lip, RISER.top]]
for (let step = 1; step <= 6; step++) {
  const angle = (step / 6) * (Math.PI / 2)
  disc.push([RISER.radius - lip + lip * Math.sin(angle), RISER.top - lip + lip * Math.cos(angle)])
}
disc.push([RISER.radius, 0])
b.lathe(disc.slice().reverse(), { at: RISER.at, color: "#1d3557", sides: 160 })
export const BUILT = b.geometry()

// ---------------------------------------------------------------- the devices
// The phone leads: its screen changes on a turn and the page's accent follows it. Every screen
// is the screenshot as made, laid at its own shape on the glass (never stretched); a screenshot
// of another shape stands whole inside the screen on the device's own ground.
const GROUND = "#1b2a44"
export const PRODUCTS = [
  {
    id: "phone",
    form: FORM,
    at: PHONE.at,
    turn: -0.5,
    height: PHONE.height,
    ground: GROUND,
    drag: true,
    accent: true,
    // It leans to the pointer and takes a knock; and under the pointer a lens shows what is
    // behind the glass (the example's own drawing: an owner's screenshots bring none).
    tilt: 0.12,
    knock: true,
    under: ARTWORK.label ? undefined : "/product/screen-inside.svg",
    lens: 0.2,
    variants: [
      { id: "tide", label: ARTWORK.label || "/product/screen-tide.svg" },
      { id: "weather", label: ARTWORK.labels[1] || "/product/screen-weather.svg" },
      { id: "shore", label: ARTWORK.labels[2] || "/product/screen-shore.svg" },
    ],
    // What floats above the app (its tab bar and a notice), lifted further than the screen when
    // the phone comes apart.
    layers: ARTWORK.label ? [] : ["/product/screen-layer.svg"],
    layerGap: 30,
  },
  { id: "laptop", form: "laptop", at: LAPTOP.at, turn: -0.55, height: LAPTOP.height, ground: GROUND, label: ARTWORK.labels[3] || "/product/screen-wide.svg" },
  {
    id: "tablet",
    form: "tablet",
    at: TABLET.at,
    turn: 0.42,
    height: TABLET.height,
    ground: GROUND,
    variants: [
      { id: "own", label: ARTWORK.labels[4] || "/product/screen-tablet.svg" },
      // The second page's: the phone's screenshot on the tablet, whole inside it.
      { id: "tall", label: ARTWORK.label || "/product/screen-tide.svg" },
    ],
  },
]

// The app's signs (public/product/chips.svg, row by row: sun, cloud, wave / pin, drop, leaf), a
// set for each screen round the phone, and the same out of focus (public/product/chips-soft.webp)
// drifting slowly behind it, a few at mid distance and a few far off by the wall: they give the
// night its depth.
const ATLAS = { atlas: "/product/chips.svg", grid: [3, 2] }
const SOFT = { atlas: "/product/chips-soft.webp", grid: [3, 2] }
// Behind the phone and to its left, never across its glass or the laptop's: a screen is there to
// be read. The laptop stands turned to the visitor, so its screen's left end is its far end, and
// whatever floats right of the phone and nearer than that end is seen across it from the rail.
const near = (variant, use) => ({ id: `${variant}-near`, ...ATLAS, use, count: 8, move: "float", at: [PHONE.at[0] - 0.65, 0, PHONE.at[2] - 1.35], radius: 0.9, rise: [0.3, 2.0], size: 0.2, speed: 0.28, spin: 0.3, shy: 0.14, variant, track: "chips" })
export const SPRITES = [
  near("tide", [2, 4]),
  near("weather", [0, 1]),
  near("shore", [3, 5]),
  // The soft ones keep behind the laptop's far end (z -3.4 with its lean), up the curve of the
  // sweep: nothing drifts across a screen.
  { id: "drift", ...SOFT, count: 8, move: "float", at: [PHONE.at[0] + 0.9, 0, -4.9], radius: 1.3, rise: [0.6, 3.0], size: 0.42, speed: 0.3, spin: 0.12, track: "drift" },
  { id: "far", ...SOFT, count: 7, move: "float", at: [PHONE.at[0] + 0.4, 0, -5.6], radius: 2.0, rise: [1.2, 4.4], size: 0.8, speed: 0.2, spin: 0.08, track: "drift" },
]

// The rim: a cool strip behind the phone on the right, and a sea-green one low on the left, so
// the metal's edges read against the night.
export const LAMPS = [
  { at: [1.9, 2.1, -0.9], color: "#cfe0ff", power: 7, reach: 7 },
  { at: [-0.6, 1.2, -1.2], color: "#8fe3ff", power: 2.2, reach: 6 },
]

// A studio at night: no sky shows, the air is clear, the soft box above the left shoulder is
// low, the shadows worked out over the set.
export const SETTING = { sun: 0.55, ambient: 0.7, fog: 0.4, evenFog: true, shadow: [7, 14], sunAt: 9, bias: [-0.0003, 0.02], near: 0.05, sunY: 1.05 }
// The set a little darker under and close round the riser, so it sits on the floor.
export const STUDIO = { turn: 0, contact: [{ at: [RISER.at[0], 0, RISER.at[2]], radius: 1.25, strength: 0.4 }] }

// A world file names all eight things the scene takes. A studio has no terrain, water, air,
// scattered things or loaded files.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
