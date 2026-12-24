import { EVERYTHING, HUNG } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// The second page: along the shop to the wall where a dozen prints of the one poster hang to dry,
// each in its own two inks, and then close to one of them.
const beats = [
  { key: "intro", chapter: "line" },
  { key: "more", chapter: "close" },
]
const at = timeline(beats)
const hold = (from, to, yaw, pitch, fov, t0, t1) => [rail(t0, from, bearing(yaw, pitch), fov), rail(t1, to, bearing(yaw, pitch), fov)]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "line", label: "Drying" },
    { id: "close", label: "Close to" },
  ],
  sides: { intro: "right", more: "right" },
  cue: "intro",
  cueText: "scroll closer",
  camera: [
    ...hold([40.6, 2.45, 16.2], [40.7, 2.43, 15.8], 7, -1.5, 40, at("intro", 0), at("intro", 0.75)),
    ...hold([44.86, 1.06, 1.72], [44.72, 1.08, 1.46], -24, 3, 40, at("more", 0.25), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...hold([40.4, 2.6, 17.8], [40.5, 2.58, 17.4], 5.5, 0, 44, at("intro", 0), at("intro", 0.75)),
    ...hold([47.13, 0.34, 7.84], [47.01, 0.35, 7.64], -30, -7.6, 44, at("more", 0.25), at("more", 0.95)),
  ],
  daylight: [[0, 0]],
  lens: { focus: [[0, HUNG[10].at], [at("more", 0.25), [43.0, 0.9, -0.6]]], blur: [[0, 0.7], [at("more", 0.25), 0.9]] },
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
