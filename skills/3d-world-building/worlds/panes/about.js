import { EVERYTHING } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The second page: one slab, close to, to show how a pane is made. Its edge is cut and polished round,
// its back is etched all but the type, and four holes are drilled through it. Then a plug of coloured
// glass goes into each, and the light on the floor takes its colour.
const beats = [
  { key: "intro", chapter: "cut" },
  { key: "more", chapter: "drilled" },
]
const at = timeline(beats)
const STANDS = [0, 0.79, 0]

// Where a plug is: out in front of its hole, then in it. (All are in by 0.55: a phone's page ends at 0.59.)
const plug = (out, from) => [
  [at("more", from), { at: [STANDS[0], STANDS[1], out], turn: 0, apart: 0 }],
  [at("more", from + 0.13), { at: [STANDS[0], STANDS[1], 0.07], turn: 0, apart: 0 }],
]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "cut", label: "Cut" },
    { id: "drilled", label: "Drilled" },
  ],
  sides: { intro: "center", more: "center" },
  words: { more: [0.36, 1] }, // (sooner, they would still be on their way up, over the glass)
  camera: [
    ...stop([1.9, 2.0, 5], [1.84, 1.98, 4.9], [-0.1, 0.97, 0.25], 34, at("intro", 0), at("intro", 0.6)),
    ...stop([-1.7, 1.95, 4], [-1.65, 1.92, 3.92], [0.42, 0.98, 0.5], 36.5, at("more", 0.35), at("more", 0.9)),
  ],
  cameraPortrait: [
    ...stop([1.45, 2.6, 6], [1.4, 2.57, 5.9], [0.02, 0.74, 0.3], 46, at("intro", 0), at("intro", 0.6)),
    ...stop([1.75, 3.1, 5.3], [1.7, 3.06, 5.2], [0.12, 0.92, 0.55], 50, at("more", 0.35), at("more", 0.9)),
  ],
  daylight: [[0, 0]],
  parallax: 0.16,
  sunSpin: () => -1.852,
  boards: {
    slab: [[0, { at: STANDS, turn: 0, apart: 0 }]],
    cobalt: plug(0.8, 0.12),
    tangerine: plug(0.7, 0.22),
    leaf: plug(0.6, 0.32),
    lemon: plug(0.5, 0.42),
  },
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
