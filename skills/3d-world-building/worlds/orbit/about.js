import { k, stop, timeline } from "./rig.js"

// The second page: from high above, over a coast and a storm; then down on to a wing, at the edge of the night.
const beats = [
  { key: "intro", chapter: "above" },
  { key: "more", chapter: "along" },
]
const at = timeline(beats)
const degrees = Math.PI / 180

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "above", label: "From above" },
    { id: "along", label: "Along a wing" },
  ],
  sides: { intro: "left", more: "left" },
  camera: [
    ...stop([20, 78, 48], [19.4, 74, 46], [1, 0, 9], 42, at("intro", 0), at("intro", 0.7)),
    k(at("intro", 1.06), [21, 33, 35], [3.6, 2.2, 3.6], 43),
    ...stop([19, 8.9, 17.4], [18.5, 8.75, 16.6], [6, 4.4, -1], 44, at("more", 0.38), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([38, 72, 40], [36.8, 69, 38.6], [10, 0, 19.5], 56, at("intro", 0), at("intro", 0.7)),
    k(at("intro", 1.06), [28, 32, 32], [6, 0.5, 5], 56),
    ...stop([20.5, 9.4, 19.4], [20, 9.25, 18.6], [4, 1, -2], 56, at("more", 0.38), at("more", 0.95)),
  ],
  daylight: [[0, 0.75], [at("intro", 0.7), 0.74], [at("more", 0.38), 0.56], [at("more", 1), 0.55]],
  sunSpin: () => 3.8203 + 40 * degrees,
  orbit: {
    track: [[0, 0.6], [at("intro", 0.7), 0.605], [at("more", 1), 0.63]],
    high: 900,
    tilt: [[at("intro", 0.6), 0.4], [at("more", 0.42), 0]],
    nose: [[at("intro", 0.6), 0.2], [at("more", 0.42), 0.6]],
    wings: [[0, 3.3], [at("intro", 0.6), 3.26], [at("more", 0.4), 3.06], [at("more", 1), 3.02]],
    reach: 1,
  },
}

export const JOURNEYS = [ABOUT]
