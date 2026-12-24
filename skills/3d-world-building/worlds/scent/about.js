import { EVERYTHING } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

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
  chapters: [{ id: "about", label: "Light" }],
  sides: { intro: "right", more: "right" },
  camera: [
    ...stop([-0.62, 1.35, 2.75], [-0.6, 1.33, 2.67], [0.55, 0.12, 0.25], 36, at("intro", 0), at("intro", 0.8)),
    ...stop([0.95, 2.1, 3.2], [0.94, 2.06, 3.13], [1.0, 0, 1.3], 38, at("more", 0.3), at("more", 0.92)),
  ],
  cameraPortrait: [
    ...phoneStop([0.1, 0.4, 0.3], 4.0, 0.36, 1.2, at("intro", 0), at("intro", 0.8)),
    ...phoneStop([0.15, 0, 0.43], 3.3, 0.34, 3.1, at("more", 0.3), at("more", 0.92)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => 4.02,
  lens: { focus: [[at("intro", 0.8), [0, 0.3, 0.45]], [at("more", 0.3), [0.2, 0, 1.1]]], blur: [[0, 0.9]] },
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
