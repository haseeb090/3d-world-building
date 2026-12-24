import { EVERYTHING } from "../world/world.js"
import { MACHINE, SUN_SPIN } from "../bar/room.js"
import { stop, timeline } from "./rig.js"

// The second page: up close to the machine's face and crest, then back to the tables, from where the
// whole of the bar is seen.
const beats = [
  { key: "intro", chapter: "machine" },
  { key: "more", chapter: "counter" },
]
const at = timeline(beats)
const [x, y, z] = MACHINE.at

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "machine", label: "Machine" },
    { id: "counter", label: "Counter" },
  ],
  sides: { intro: "right", more: "right" },
  world: () => EVERYTHING,
  camera: [
    ...stop([x + 0.85, y + 0.68, z + 1.0], [x + 0.83, y + 0.67, z + 0.97], [x + 0.17, y + 0.62, z - 0.18], 35, at("intro", 0), at("intro", 0.75)),
    ...stop([-1.9, 1.32, 4.4], [-1.82, 1.32, 4.35], [0.42, 1.2, -1.0], 36, at("more", 0.35), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([-0.2, 1.72, 0.6], [-0.22, 1.71, 0.57], [-0.978, 1.452, -0.557], 44, at("intro", 0), at("intro", 0.75)),
    ...stop([-0.5, 1.4, 4.4], [-0.505, 1.4, 4.34], [-0.62, 0.386, -0.481], 50, at("more", 0.35), at("more", 0.95)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => SUN_SPIN,
  lens: { focus: [[at("intro", 0.75), [x + 0.1, y + 0.6, z + 0.15]], [at("more", 0.35), [-0.2, 1.1, 0]]], blur: [[0, 1], [at("more", 0.35), 0.5]] },
  labels: [],
  shadows: [[at("intro", 0.75), 3.4], [at("more", 0.35), 6.6]],
}

export const JOURNEYS = [ABOUT]
