import { DECK, STYLUS, armTurn } from "../world/world.js"
import { k, stop, timeline } from "./rig.js"

// The second page: the wall of shelves from the foot of the ladder, with the wave in the window beside
// it, then the needle in its groove.
const beats = [
  { key: "intro", chapter: "intro" },
  { key: "needle", chapter: "needle" },
]
const at = timeline(beats)

const [dx, dy, dz] = DECK.at
const PLAYED = 1.18
const turn = armTurn(PLAYED)
// Where the point stands on the disc.
const [px, pz] = [
  dx + DECK.arm[0] + Math.sin(turn) * STYLUS.at[1] + Math.cos(turn) * STYLUS.at[0],
  dz + DECK.arm[1] + Math.cos(turn) * STYLUS.at[1] - Math.sin(turn) * STYLUS.at[0],
]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "intro", label: "Shelves" },
    { id: "needle", label: "Needle" },
  ],
  sides: { intro: "right", needle: "right" },
  camera: [
    ...stop([5.6, 15.6, 9.6], [5.0, 15.6, 8.8], [-15, 15.7, -11.5], 44, 0, at("intro", 0.45)),
    // By way of the whole deck, with its lamp and the sleeve beside it.
    k(at("needle", 0), [dx + 1.6, dy + 3.0, dz + 9.0], [dx + 0.7, dy + 1.3, dz], 38),
    ...stop([px + 1.0, dy + 0.95, pz + 2.35], [px + 0.95, dy + 0.9, pz + 2.25], [px + 0.42, dy + 0.12, pz], 24, at("needle", 0.3), at("needle", 0.95)),
  ],
  cameraPortrait: [
    ...stop([4.6, 12.0, 14], [4.2, 12.2, 13.2], [-13, 11.4, -9], 54, 0, at("intro", 0.45)),
    k(at("needle", 0), [dx + 0.9, dy + 3.6, dz + 12.6], [dx + 0.1, dy + 0.2, dz], 46),
    ...stop([px + 0.8, dy + 1.4, pz + 3.1], [px + 0.76, dy + 1.35, pz + 3.0], [px + 0.1, dy - 0.45, pz], 34, at("needle", 0.3), at("needle", 0.95)),
  ],
  daylight: [[0, 0], [2, 0]],
  lens: {
    focus: [[at("intro", 0.45), [-17, 14, -8]], [at("needle", 0), DECK.at], [at("needle", 0.3), [px, dy + 0.06, pz]]],
    blur: [[at("intro", 0.45), 0.3], [at("needle", 0), 0.6], [at("needle", 0.3), 1.6]],
  },
  poses: { arm: [[0, { turn: [0, turn, 0] }], [2, { turn: [0, turn - 0.01, 0] }, "linear"]] },
}

export const JOURNEYS = [ABOUT]
