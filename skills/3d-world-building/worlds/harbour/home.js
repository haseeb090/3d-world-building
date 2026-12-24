import { SUN } from "../world/bay.js"
import { ramp, stop, timeline } from "./rig.js"

// The home journey: across the harbour at low water, up to the wall, in among the boats, and out to
// the light. It takes as long as a tide does: `tide` says how full it is at each moment (0 low, 1
// high), and the harbour's own component (Harbour.js) stands the water and everything afloat where
// that puts them. By high water the sun has gone round over the firth, and the lamp is lit.
// Every stop leaves open water low on the left, where the words are.
const beats = [
  { key: "hero", chapter: "quay" },
  { key: "quay", chapter: "quay" },
  { key: "boats", chapter: "boats" },
  { key: "light", chapter: "light" },
]
const at = timeline(beats)
const evening = [[at("boats", 0.66), 0], [at("light", 0.3), 1]]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "quay", label: "The quay" },
    { id: "boats", label: "The boats" },
    { id: "light", label: "The light" },
  ],
  cue: "hero",
  cueText: "scroll to bring the tide in",
  tide: [[at("hero", 0.1), 0], [at("quay", 0.2), 0.1], [at("quay", 0.95), 0.52], [at("boats", 0.9), 0.88], [at("light", 0.4), 1]],
  // How far the lamp is lit.
  lamp: [[at("boats", 0.9), 0], [at("light", 0.25), 1]],
  camera: [
    ...stop([-7.9, 2.9, 19], [-7.3, 2.75, 17.6], [3.4, 0.93, -14.2], 46, at("hero", 0), at("hero", 0.85)),
    ...stop([-3.7, 3.05, -1.7], [-3.2, 2.95, -2.6], [4.4, 1.0, -9.4], 48, at("quay", 0.28), at("quay", 0.88)),
    ...stop([-7.3, 4.2, -11.9], [-7.8, 4.25, -13], [-5.6, 2.2, -33], 46, at("boats", 0.24), at("boats", 0.8)),
    ...stop([-37, 4.7, -60], [-38.4, 4.6, -62.6], [-25.5, 10, -104], 46, at("light", 0.26), at("light", 0.7)),
  ],
  cameraPortrait: [
    ...stop([-7, 3.6, 36], [-6.7, 3.5, 34.4], [-0.6, 0.2, -14], 56, at("hero", 0), at("hero", 0.85)),
    ...stop([-5.8, 3.65, 2.4], [-5.4, 3.55, 1.6], [4.2, -0.8, -9], 56, at("quay", 0.28), at("quay", 0.88)),
    ...stop([-8.7, 4.35, -8.8], [-8.5, 4.3, -9.8], [-7, 1.2, -28], 58, at("boats", 0.24), at("boats", 0.8)),
    ...stop([-41.4, 5, -52.6], [-42, 5, -54.6], [-19.8, 3.4, -104], 54, at("light", 0.26), at("light", 0.7)),
  ],
  daylight: evening,
  sunSpin: (t) => SUN[0].spin + (SUN[1].spin - SUN[0].spin) * ramp(evening, t),
  labels: [],
}

export const JOURNEYS = [HOME]
