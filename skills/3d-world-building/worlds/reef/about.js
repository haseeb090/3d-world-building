import { EVERYTHING } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const OVER = bearing(-4, -3, 9)
const LIP = bearing(-27, 2, 4)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  sides: { intro: "center", more: "center" },
  camera: [
    rail(at("intro", 0), [0.3, 1.8, -5.0], OVER, 58),
    rail(at("intro", 0.8), [0.4, 1.65, -5.3], OVER, 58),
    rail(at("more", 0.3), [0.75, 0.85, -5.5], LIP, 50),
    rail(at("more", 0.9), [0.65, 0.8, -5.7], LIP, 50),
  ],
  cameraPortrait: [
    rail(at("intro", 0), [0.3, 1.9, -4.4], bearing(-6, 2, 9), 72),
    rail(at("intro", 0.8), [0.35, 1.75, -4.8], bearing(-6, 2, 9), 72),
    rail(at("more", 0.3), [0.65, 0.85, -5.35], bearing(-36, 8, 4), 70),
    rail(at("more", 0.9), [0.55, 0.8, -5.5], bearing(-36, 8, 4), 70),
  ],
  daylight: [[0, 0]],
  sunSpin: () => 3.24,
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
