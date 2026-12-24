import { stop, timeline } from "./rig.js"

// A second page: the projection room over the doors, first the machine and then the hall seen
// from beside it, down the beam. It is the smallest complete journey: copy it, with its route and
// its page, to add one (README.md here has everything a journey can say).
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
  chapters: [{ id: "about", label: "Projection room" }],
  sides: { intro: "center", more: "center" },
  camera: [
    ...stop([2.0, 6.85, -4.0], [1.97, 6.85, -4.08], [0.5, 6.28, -7.6], 42, at("intro", 0), at("intro", 0.72)),
    ...stop([1.12, 6.42, -6.6], [1.11, 6.42, -6.66], [0.77, 4.85, -26.6], 34, at("more", 0.34), at("more", 0.95)),
  ],
  // A tall window: from further back and from behind the machine, so that it stands beside the whole picture and the cat.
  cameraPortrait: [
    ...stop([1.2, 6.95, -2.2], [1.19, 6.95, -2.28], [0.6, 6.2, -8.0], 56, at("intro", 0), at("intro", 0.72)),
    ...stop([1.61, 6.4, -7.0], [1.6, 6.4, -7.06], [1.09, 3.36, -16.98], 59, at("more", 0.34), at("more", 0.95)),
  ],
  daylight: [[0, 1]],
  world: () => 4,
  show: { coves: [[0, 1]], curtain: [[0, 1]], film: [[0, 1]], moon: [[0, 0.735]] },
  labels: [],
}

export const JOURNEYS = [ABOUT]
