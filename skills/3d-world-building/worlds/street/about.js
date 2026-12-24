import { EVERYTHING } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// A second page: the same street from the iron stair, with every shop lit, and then close to the
// bookseller's window. It is the smallest complete journey: copy it, with its route and its page,
// to add one (README.md here has everything a journey can say).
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
  chapters: [{ id: "about", label: "About" }],
  camera: [
    ...stop([3.6, 5.2, 5.2], [3.5, 5.1, 4.6], [-2.2, 1.6, -9], 44, at("intro", 0), at("intro", 0.8)),
    ...stop([-1.9, 1.6, -5.9], [-2.1, 1.6, -6.2], [-7.2, 0.95, -7.3], 48, at("more", 0.35), at("more", 0.95)),
  ],
  // A tall window sees further up the street, and the shop's window over the words.
  cameraPortrait: [
    ...stop([3.5, 5.0, 6.4], [3.4, 4.9, 5.8], [-1.4, 2.6, -9], 54, at("intro", 0), at("intro", 0.8)),
    ...stop([-1.6, 1.6, -5.9], [-1.8, 1.6, -6.2], [-7.2, 1.0, -7.3], 54, at("more", 0.35), at("more", 0.95)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => Math.PI,
  world: () => EVERYTHING,
  labels: [],
}

export const JOURNEYS = [ABOUT]
