import { EVERYTHING, LAPTOP, PHONE, TABLET } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The second page: how it is made. The phone alone, then the tablet and the laptop beside it, each in the
// screenshot made for its own screen; then the tablet turns to face the visitor and spins into
// the phone's screenshot, which stands whole inside its screen on the tablet's ground.
const beats = [
  { key: "intro", chapter: "made" },
  { key: "set", chapter: "made" },
  { key: "shape", chapter: "made" },
]
const at = timeline(beats)
const TURN = Math.PI * 2
const [cx, foot, cz] = PHONE.at
const middle = foot + PHONE.height / 2
const [tx, , tz] = TABLET.at
const tablet = TABLET.height / 2
const [lx, , lz] = LAPTOP.at
const all = [(tx + lx) / 2, 1.1, cz - 0.4]

// A note on each device while the three stand together, pinned at its top.
const note = (id, title, anchor, side) => ({ id, title, anchor, from: at("set", 0.4), to: at("set", 0.94), side, kind: "note" })

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.jpg",
  beats,
  chapters: [{ id: "made", label: "Every screen" }],
  camera: [
    ...stop([-1.1, 1.7, 5.2], [-1.0, 1.67, 4.95], [cx - 1.15, middle + 0.08, cz], 32, at("intro", 0), at("intro", 0.85)),
    // The three stand clear of the copy: the tablet's left edge to the right of the card.
    ...stop([-1.6, 2.5, 10.8], [-1.5, 2.46, 10.55], [all[0] - 2.3, all[1] - 0.25, all[2]], 38, at("set", 0.15), at("set", 0.9)),
    ...stop([-3.6, 1.6, 5.6], [-3.5, 1.58, 5.35], [tx - 1.45, tablet, tz], 34, at("shape", 0.15), at("shape", 0.9)),
  ],
  // A phone: the phone, then all three, then the tablet, above the copy.
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 5.0, 0.32, 0.6, at("intro", 0), at("intro", 0.85)),
    // From the tablet's left edge to the open laptop's right corner, centred.
    ...phoneStop([1.4, all[1], all[2]], 21.5, 0.22, 0.9, at("set", 0.15), at("set", 0.9)),
    ...phoneStop([tx, tablet, tz], 8.6, 0.3, 0.6, at("shape", 0.15), at("shape", 0.9)),
  ],
  daylight: [[0, 1]],
  stops: true,
  // A visit opens in a circle from the mark, and a change of page is made under a field of dots.
  arrive: { by: "iris" },
  leave: { by: "dots" },
  parallax: 0.2,
  world: () => EVERYTHING,
  poses: {
    phone: [[0, { turn: -0.5, apart: 0, variant: "tide", drag: 0 }]],
    laptop: [
      [0, { scale: 0, open: 0 }],
      [at("set", 0.04), { scale: 0 }],
      [at("set", 0.26), { scale: 1, open: 0 }],
      [at("set", 0.4), { open: 1 }],
    ],
    tablet: [
      // Not there with the phone alone; it grows in beside the others.
      [0, { scale: 0, turn: 0.42, variant: "own" }],
      [at("set", 0.04), { scale: 0 }],
      [at("set", 0.3), { scale: 1 }],
      // Each move is done by the middle of its beat, where reduced motion holds the page.
      [at("shape", 0.08), { turn: -0.25 }],
      [at("shape", 0.22), { turn: -0.25 + TURN / 2, variant: "tall" }],
      [at("shape", 0.36), { turn: -0.25 + TURN }],
    ],
    // The sharp signs leave as the other two devices come in: nothing floats across a screen.
    chips: [[0, { amount: 0.3 }], [at("set", 0.04), { amount: 0.3 }], [at("set", 0.26), { amount: 0 }]],
    drift: [
      [at("intro", 0), { amount: 0.5 }],
      [at("set", 0.2), { amount: 0.3 }],
    ],
  },
  labels: [
    { id: "one", title: "one app", detail: "a layout a screen", anchor: [cx, foot + 0.02, cz + 0.05], from: at("set", 0.4), to: at("set", 0.94), side: "below", kind: "lead" },
    note("phone", "phone", [cx, foot + PHONE.height + 0.03, cz], "left"),
    note("tablet", "tablet", [tx, TABLET.height + 0.03, tz], "left"),
    note("laptop", "laptop", [lx, LAPTOP.height + 0.03, lz], "right"),
    { id: "whole", title: "the tall layout", detail: "whole, on its ground", anchor: [tx, 0.02, tz + 0.05], from: at("shape", 0.4), to: at("shape", 0.98), side: "below", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
