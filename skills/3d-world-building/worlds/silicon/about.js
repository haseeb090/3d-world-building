import { EVERYTHING } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// A second page: the whole board from straight above, its traces lit as a map; then the die, which
// is a map of its own. It is the smallest complete journey: copy it, with its route and its page, to
// add one (README.md here has everything a journey can say).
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
  chapters: [{ id: "about", label: "Map" }],
  // (On a phone they rise with the page, and are gone before they reach the board.)
  words: { intro: [0, 0.2] },
  // The map stands beside its words. When they go it comes over and fills the picture by itself, and
  // then the camera goes down to the die.
  camera: [
    ...stop([-7.4, 30.8, 0.3], [-7.4, 30.3, 0.3], [-7.4, 0, 0], 44, at("intro", 0), at("intro", 0.2)),
    ...stop([-0.5, 18.4, 0.6], [-0.5, 17.6, 0.6], [-0.5, 0, 0], 44, at("intro", 0.55), at("intro", 0.85)),
    ...stop([-1.62, 5.4, 2.18], [-1.62, 5.25, 2.12], [-1.52, 0.2, 0], 40, at("more", 0.35), at("more", 1)),
  ],
  cameraPortrait: [
    ...stop([-1.2, 43, 9.1], [-1.2, 42.5, 9.1], [-1.2, 0, 7.0], 50, at("intro", 0), at("intro", 0.2)),
    ...stop([-0.7, 21.6, 1.6], [-0.7, 20.6, 1.6], [-0.7, 0, 0.6], 46, at("intro", 0.55), at("intro", 0.85)),
    ...stop([-0.3, 10.4, 3.6], [-0.3, 10.2, 3.55], [0, 0.2, 1.6], 40, at("more", 0.35), at("more", 1)),
  ],
  daylight: [[at("intro", 0.85), 1], [at("more", 0.35), 0]],
  sunSpin: () => -2.05,
  world: () => EVERYTHING,
  // Over the die the board goes quiet, so that the words can stand on it.
  board: {
    busy: [[at("intro", 0.85), 0.8], [at("more", 0.35), 0.35]],
    home: [[at("intro", 0.85), 0.9], [at("more", 0.35), 0.3]],
    lit: [[at("intro", 0.85), 1], [at("more", 0.35), 0]],
    open: [[0, 1]],
  },
  // (The lid is put away, far behind.)
  poses: { lid: [[0, { at: [0, 9, -30], turn: [0, 0, 0] }]] },
}

export const JOURNEYS = [ABOUT]
