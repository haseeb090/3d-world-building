import { EVERYTHING } from "../world/world.js"
import { k, stop, timeline } from "./rig.js"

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
  chapters: [{ id: "about", label: "Panels" }],
  camera: [
    ...stop([2.7, 1.4, 8.8], [2.7, 1.38, 8.2], [-0.05, 1.45, -0.7], 30, at("intro", 0), at("intro", 0.65)),
    // Round the end of the guard rail.
    k(at("more", 0), [-3.6, 1.9, 3.4], [-7.4, 1.5, -5.6], 36),
    ...stop([-7.6, 1.4, -12.6], [-7.85, 1.38, -12.9], [-15.4, 1.35, -18.8], 36, at("more", 0.35), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([1.3, 1.5, 8.2], [1.3, 1.49, 7.9], [2.2, -0.14, -1.62], 54, at("intro", 0), at("intro", 0.65)),
    k(at("more", 0), [-3.6, 1.9, 3.4], [-7.4, 1.4, -5.6], 50),
    ...stop([-7.6, 1.4, -12.6], [-7.72, 1.39, -12.75], [-13.62, -0.37, -20.39], 48, at("more", 0.35), at("more", 0.95)),
  ],
  daylight: [[0, 0.5]],
  // Here the sun comes from the right, so that it falls along the wall the racks stand by.
  sunSpin: () => 3.2,
  world: () => EVERYTHING,
  shift: { lamps: [[0, -64]], crane: [[0, -50]], work: [[0, 9]], trolley: [[0, -34]], door: [[0, 0]] },
}

export const JOURNEYS = [ABOUT]
