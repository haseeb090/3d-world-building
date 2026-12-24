import { EVERYTHING } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The bunch with all seven kinds in it (bouquet/Shop.js), as near as a face would come: first as it stands on
// the counter, then in its vase with the sun behind it.
const beats = [{ key: "intro", chapter: "about" }, { key: "more", chapter: "about" }]
const at = timeline(beats)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  words: { intro: [0, 0.1] },
  camera: [
    ...stop([0.0, 2.75, 4.2], [-0.05, 2.7, 4.05], [-0.28, 1.74, 0.7], 30, at("intro", 0), at("intro", 0.75)),
    ...stop([10.75, 2.3, 3.4], [10.7, 2.28, 3.25], [10.42, 2.02, -0.1], 28, at("more", 0.35), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...phoneStop([0.3, 1.72, 0.75], 4.9, 0.34, 1.1, at("intro", 0), at("intro", 0.75)),
    ...phoneStop([10.9, 2.0, -0.1], 4.7, 0.34, 0.5, at("more", 0.35), at("more", 0.95)),
  ],
  lens: {
    focus: [[0, [0.3, 1.8, 1.4]], [0.8, [0.3, 1.8, 1.4]], [0.95, [3.5, 1.4, -0.3]], [1.2, [7.7, 0.8, -0.3]], [1.35, [10.9, 2.1, 0.62]]],
    blur: [[0, 0.8], [0.8, 0.8], [0.95, 0.5], [1.2, 0.5], [1.35, 1]],
  },
  daylight: [[0, 0], [0.8, 0], [1.3, 1]],
  world: () => EVERYTHING,
  // From the side, and then from behind.
  sunSpin: (t) => 1.95 + 1.0 * Math.min(1, Math.max(0, (t - 0.8) / 0.5)),
}
export const JOURNEYS = [ABOUT]
