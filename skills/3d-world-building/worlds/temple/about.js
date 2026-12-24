import { EVERYTHING, HALL } from "../world/world.js"
import { k, rail, timeline, toward } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey: copy it,
// with its route and its page, to add one (README.md here has everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// Along the veranda, past the lit screens; then down the steps to the path, and back towards the gate.
const porch = [-9.0, HALL.floor + 1.5, HALL.z + 1.0]
const low = [-1.2, 0.62, -40.2]
const ALONG = toward(porch, [6, HALL.floor + 1.75, HALL.z + 4.6])
const NEAR = toward(low, [-2.2, 1.0, -36.4])

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Veranda" }],
  sides: { intro: "right", more: "right" },
  camera: [
    rail(at("intro", 0), porch, ALONG, 46),
    rail(at("intro", 0.5), [porch[0] + 0.7, porch[1], porch[2] + 0.1], ALONG, 46),
    k(at("intro", 0.84), [-1.4, HALL.floor + 1.4, HALL.z + 2], [4, 2.2, HALL.z + 14], 46),
    k(at("more", 0.04), [-0.3, 1.1, -54], [-0.9, 1.3, -40], 44),
    rail(at("more", 0.32), low, NEAR, 40),
    rail(at("more", 0.9), [low[0] - 0.05, low[1], low[2] + 0.12], NEAR, 40),
  ],
  // Upright, the screens stand close on the left and the rail runs out below them.
  cameraPortrait: [
    k(at("intro", 0), porch, [6, 0.66, HALL.z + 1.0], 62),
    k(at("intro", 0.5), [porch[0] + 0.7, porch[1], porch[2]], [6.7, 0.66, HALL.z + 1.0], 62),
    k(at("intro", 0.84), [-1.4, HALL.floor + 1.4, HALL.z + 2], [4, 0.4, HALL.z + 14], 60),
    k(at("more", 0.04), [-0.3, 1.1, -54], [-0.9, -0.8, -40], 58),
    k(at("more", 0.32), [-1.0, 1.0, -41.1], [-2.11, 0.21, -36.5], 58),
    k(at("more", 0.9), [-1.05, 1.0, -40.98], [-2.16, 0.21, -36.38], 58),
  ],
  // The eye rests on the near lantern, and the gate behind it goes a little soft. The lens is moved
  // from the one thing to the other while all is sharp.
  lens: {
    focus: [[at("intro", 0), [-3.42, 3.9, HALL.z + 1.05]], [at("intro", 0.8), [-3.42, 3.9, HALL.z + 1.05]], [at("more", 0.1), [-2.5, 1.5, -36.4]], [at("more", 1), [-2.5, 1.5, -36.4]]],
    blur: [[at("intro", 0), 0.3], [at("intro", 0.5), 0.3], [at("intro", 0.8), 0], [at("more", 0.1), 0], [at("more", 0.34), 0.8]],
  },
  daylight: [[0, 0]],
  sunSpin: () => 0.9,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [],
}

export const JOURNEYS = [ABOUT]
