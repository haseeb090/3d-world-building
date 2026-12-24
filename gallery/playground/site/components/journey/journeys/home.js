import { stop, timeline } from "./rig.js"

// The playground is one page that does not scroll the scene. Its journey is only a clock for the
// product: a new label is laid on over the first beat, and stays on through the second
// (components/playground/Studio.js, which also frames the product and hangs up the paper).
const beats = [
  { key: "lay", chapter: "studio" },
  { key: "laid", chapter: "studio" },
]
export const at = timeline(beats)

export const HOME = {
  id: "home",
  beats,
  chapters: [{ id: "studio", title: "Drop your label" }],
  camera: stop([0, 0.86, 3.6], [0, 0.86, 3.6], [0, 0.5, 0], 30, 1, 2),
  cameraPortrait: stop([0, 0.86, 4.6], [0, 0.86, 4.6], [0, 0.5, 0], 44, 1, 2),
  daylight: [[0, 0], [2, 0]],
  parallax: 0.12,
}

export const JOURNEYS = [HOME]
