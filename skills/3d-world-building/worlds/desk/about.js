import { LAMP } from "../desk/plan.js"
import { EVERYTHING } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// A second page: close to the rain on the window, then back into the room and up to the lamp.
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
  sides: { intro: "right", more: "right" },
  camera: [
    ...stop([1.2, 2.7, -1.6], [1.25, 2.7, -1.75], [1.95, 2.32, -5.6], 42, at("intro", 0), at("intro", 0.8)),
    ...stop([0.5, 2.35, 3.5], [0.42, 2.36, 3.35], [-0.75, 2.74, -1], 40, at("more", 0.35), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([1.2, 2.7, -0.9], [1.2, 2.72, -1.05], [1.5, 2.2, -5.6], 48, at("intro", 0), at("intro", 0.8)),
    ...stop([-0.9, 0.68, 5.98], [-0.9, 0.7, 5.78], [-1.52, 0.86, -1], 56, at("more", 0.35), at("more", 0.95)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => Math.PI,
  lens: { focus: [[at("more", 0.04), [1.8, 2.7, -5.55]], [at("more", 0.35), [LAMP.shade[0], LAMP.shade[1], LAMP.shade[2] + 0.6]]], blur: [[0, 0.8], [at("more", 0.4), 1]] },
  sceneMoves: "ride",
  world: () => EVERYTHING,
  labels: [],
}

export const JOURNEYS = [ABOUT]
