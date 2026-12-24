import { EVERYTHING } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The second page: the same door from inside, shut, its works behind glass; then close to the
// three clocks that keep it. It is the smallest complete journey: copy it, with its route and its
// page, to add one (README.md here has everything a journey can say).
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
  chapters: [{ id: "about", label: "Works" }],
  camera: [
    ...stop([0.75, 1.75, -5.7], [0.65, 1.75, -5.4], [0, 1.52, -0.64], 40, at("intro", 0), at("intro", 0.75)),
    ...stop([0.62, 2.1, -2.15], [0.56, 2.09, -2.07], [0.02, 1.74, -0.7], 40, at("more", 0.3), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([0.7, 1.9, -4.6], [0.65, 1.9, -4.4], [0.0, 1.1, -0.64], 46, at("intro", 0), at("intro", 0.75)),
    ...stop([0.3, 2.1, -2.85], [0.28, 2.1, -2.8], [0.0, 1.55, -0.7], 44, at("more", 0.3), at("more", 0.95)),
  ],
  daylight: [[0, 0]],
  works: true, // lit for the works in the door's back (world.js WORKS)
  world: () => EVERYTHING,
  door: {
    wheel: [[at("intro", 0.1), 0], [at("more", 0.9), 1.2]],
    drawn: [[at("intro", 0.1), 0], [at("more", 0.9), 1, "linear"]],
    swing: [[0, 0]],
  },
  lens: { focus: [[at("intro", 0.75), [0, 1.97, -0.7]], [at("more", 0.3), [0.05, 1.97, -0.75]]], blur: [[at("intro", 0.75), 0.5], [at("more", 0.3), 0.8]] },
}

export const JOURNEYS = [ABOUT]
