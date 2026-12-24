import { EVERYTHING, TABLE } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// A second page, at the other end of the hall: the silks on their rolls, on a long table with the
// hall hanging behind it. One of them runs off its roll toward the visitor.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Bolts" }],
  sides: { intro: "center", more: "center" },
  camera: [
    ...stop([-1.5, 1.42, 26.5], [-1.42, 1.39, 26.35], [0.06, 0.82, 24.05], 36, at("intro", 0), at("intro", 0.7)),
    ...stop([1.2, 1.4, 30.1], [1.15, 1.37, 29.9], [0.05, 0.08, 26.0], 38, at("more", 0.35), at("more", 0.6)),
    ...stop([1.2, 1.45, 31.4], [1.2, 1.46, 31.5], [0.05, -0.42, 26.0], 38, at("more", 0.82), at("more", 0.98)),
  ],
  cameraPortrait: [
    ...stop([-2.7, 2.2, 28.85], [-2.6, 2.15, 28.7], [0.04, 0.58, 24.2], 44, at("intro", 0), at("intro", 0.7)),
    ...stop([0.9, 1.5, 31.6], [0.86, 1.48, 31.4], [0.02, 0.05, 26.2], 44, at("more", 0.35), at("more", 0.6)),
    ...stop([0.9, 1.5, 31.9], [0.9, 1.51, 32.0], [0.02, -0.4, 26.2], 44, at("more", 0.82), at("more", 0.98)),
  ],
  daylight: [[0, 0]],
  world: () => EVERYTHING,
  lens: { focus: [[at("intro", 0.8), [0, TABLE.top, 24.6]], [at("more", 0.3), [0, TABLE.top, 26]]], blur: [[0, 1]] },
  poses: {
    bolt: [[at("intro", 0), { run: 0.42 }], [at("intro", 0.5), { run: 0.8 }], [at("more", 0.45), { run: 3.2 }], [at("more", 0.95), { run: 3.5 }]],
    table: [[0, { drawn: 0, lit: 0.75 }]],
    ...Object.fromEntries(["first", "second", "third", "fourth", "fifth", "sixth", "last"].map((row) => [row, [[0, { lit: 0 }]]])),
    gown: [[0, { lit: 0 }]],
  },
}

export const JOURNEYS = [ABOUT]
