import { EVERYTHING, SUN_TURN } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The second page: from the gallery, looking down over the crowns, and then close to the ironwork.
const beats = [
  { key: "intro", chapter: "house" },
  { key: "more", chapter: "house" },
]
const at = timeline(beats)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "house", label: "The house" }],
  sides: { intro: "center", more: "center" },
  camera: [
    ...stop([-3.0, 7.0, 1.4], [-2.95, 6.95, 0.8], [1.1, 3.9, -9], 52, at("intro", 0), at("intro", 0.8)),
    ...stop([1.0, 4.3, -4.0], [1.05, 4.32, -4.2], [3.75, 5.0, -7.4], 42, at("more", 0.3), at("more", 0.9)),
  ],
  sunSpin: () => SUN_TURN,
  daylight: [[0, 0.4]],
  world: () => EVERYTHING,
  mist: [[0, 0.35]],
}

export const JOURNEYS = [ABOUT]
