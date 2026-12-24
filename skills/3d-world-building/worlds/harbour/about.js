import { SUN } from "../world/bay.js"
import { ramp, stop, timeline } from "./rig.js"

// A second page: the harbour from the hill at high water, then down on the shingle, where the page
// lets the tide out again. The sun goes round with it, from behind the visitor to over the sea.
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
  tide: [[at("intro", 0.4), 1], [at("more", 0.62), 0.08]],
  camera: [
    ...stop([25.4, 22.9, 18.2], [24.4, 22.1, 17], [-13.4, 4, -23.5], 46, at("intro", 0), at("intro", 0.8)),
    ...stop([0.2, 2.75, -12.9], [0.9, 2.55, -13.4], [11.4, 0.9, -22.6], 48, at("more", 0.3), at("more", 0.7)),
  ],
  cameraPortrait: [
    ...stop([-2, 20, 10], [-2.1, 19.4, 8.8], [-3, 2, -42], 56, at("intro", 0), at("intro", 0.8)),
    ...stop([0.7, 3.2, -10.2], [1.4, 3.05, -10.9], [9.6, -0.9, -21], 56, at("more", 0.3), at("more", 0.7)),
  ],
  daylight: [[0, 0]],
  sunSpin: (t) => ramp([[at("intro", 0.7), 0.35], [at("more", 0.3), SUN[0].spin]], t),
  labels: [],
}

export const JOURNEYS = [ABOUT]
