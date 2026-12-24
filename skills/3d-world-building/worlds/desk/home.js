import { nibAt } from "../desk/page.js"
import { CUP, LAPTOP, onLetter } from "../desk/plan.js"
import { stop, timeline } from "./rig.js"

// The home journey: the whole desk under its lamp; the letter at the left with the spectacles on it;
// the notebook, where the pen writes a line as the page is scrolled; and the laptop, which opens on
// this very page. The view is still while the words are read. What moves then is the pen.
const beats = [
  { key: "hero", chapter: "desk" },
  { key: "glass", chapter: "desk" },
  { key: "writing", chapter: "writing" },
  { key: "page", chapter: "page" },
]
const at = timeline(beats)
const glasses = onLetter(0.02, 0.28, 0.1)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "desk", label: "Desk" },
    { id: "writing", label: "Writing" },
    { id: "page", label: "Page" },
  ],
  sides: { hero: "right", glass: "right", writing: "right", page: "right" },
  words: { writing: [0.26, 0.9] }, // the pen sets off alone
  cue: "hero",
  cueText: "scroll, and it writes",
  camera: [
    ...stop([1.9, 2.72, 8.2], [1.86, 2.66, 7.95], [0.5, 1.0, -1], 41, at("hero", 0), at("hero", 0.8)),
    ...stop([-3.3, 1.45, 4.5], [-3.32, 1.42, 4.38], [-3.66, 0.45, -0.2], 38, at("glass", 0.3), at("glass", 0.82)),
    ...stop([0.8, 1.12, 3.94], [0.8, 1.1, 3.9], [1.1, 0.1, 1.8], 34, at("writing", 0.12), at("writing", 0.9)),
    ...stop([3.0, 1.55, 3.0], [3.02, 1.52, 2.9], [5.86, 1.0, -1.75], 40, at("page", 0.42), at("page", 0.95)),
  ],
  cameraPortrait: [
    ...stop([4.1, 2.3, 8.6], [4.0, 2.28, 8.4], [-0.62, 0.14, 0], 46, at("hero", 0), at("hero", 0.8)),
    ...stop([-3.75, 2.5, 6.6], [-3.76, 2.45, 6.45], [-4.33, -0.15, 0.6], 44, at("glass", 0.3), at("glass", 0.82)),
    ...stop([0.35, 2.9, 5.3], [0.36, 2.86, 5.24], [0.81, -0.5, 1.35], 42, at("writing", 0.12), at("writing", 0.9)),
    ...stop([2.1, 2.3, 4.7], [2.14, 2.27, 4.58], [4.85, -0.15, -1.75], 60, at("page", 0.42), at("page", 0.95)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => Math.PI,
  lens: {
    focus: [[0, [0, 0.3, 0.9]], [at("glass", 0.25), glasses], [at("glass", 0.5), glasses], [at("glass", 0.8), [CUP.at[0], 0.6, -0.6]], [at("writing", 0.1), nibAt(0.05)], [at("writing", 0.9), nibAt(0.9)], [at("page", 0.28), [LAPTOP.at[0], 1, LAPTOP.at[2] - 0.6]]],
    blur: [[at("hero", 0.6), 0.32], [at("glass", 0.3), 0.85], [at("writing", 0.2), 1], [at("page", 0.4), 0.75]],
  },
  sceneMoves: "ride",
  labels: [],
}

export const JOURNEYS = [HOME]
