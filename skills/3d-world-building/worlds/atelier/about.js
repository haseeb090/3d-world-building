import { FORM } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The second page: the coat without its belt, thrown open as the visitor comes; then its pocket, close
// to; and then closer still, to the wool, a button and a stitched edge.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "pocket", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const [x, , z] = FORM.at

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    ...stop([x + 0.83, 1.05, z + 1.94], [x + 0.8, 1.05, z + 1.88], [x - 0.43, 1.03, z], 34, at("intro", 0), at("intro", 0.6)),
    ...stop([x + 0.21, 1.1, z + 0.87], [x + 0.2, 1.1, z + 0.85], [x - 0.37, 1, z + 0.13], 26, at("pocket", 0.3), at("pocket", 0.85)),
    ...stop([x + 0.045, 0.84, z + 0.7], [x + 0.045, 0.84, z + 0.685], [x + 0.04, 0.8, z + 0.12], 15.5, at("more", 0.3), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([x + 1.42, 1.1, z + 2.25], [x + 1.38, 1.1, z + 2.19], [x - 0.04, 0.88, z], 40, at("intro", 0), at("intro", 0.6)),
    ...stop([x + 0.36, 1.1, z + 0.94], [x + 0.35, 1.1, z + 0.92], [x - 0.25, 0.88, z + 0.13], 40, at("pocket", 0.3), at("pocket", 0.85)),
    ...stop([x + 0.1, 0.84, z + 0.7], [x + 0.1, 0.84, z + 0.685], [x + 0.09, 0.76, z + 0.12], 24, at("more", 0.3), at("more", 0.95)),
  ],
  lens: {
    focus: [[at("intro", 0.6), [x, 1, z + 0.15]], [at("pocket", 0.3), [x - 0.27, 1, z + 0.15]], [at("more", 0.3), [x + 0.08, 0.8, z + 0.12]]],
    blur: [[at("intro", 0.6), 1], [at("pocket", 0.3), 1.1], [at("more", 0.3), 0.9]],
  },
  daylight: [[0, 0]],
  sunSpin: () => 1.86,
  coat: () => 2.985,
  open: () => 1,
  labels: [],
}

export const JOURNEYS = [ABOUT]
