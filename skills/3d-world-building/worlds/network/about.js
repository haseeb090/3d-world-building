import { FERRULES, HUB, inHub } from "../world/grove.js"
import { k, stop, timeline } from "./rig.js"

// A second page in the same forest, close to the hub: in to the heart through the glass of its drum,
// and then up under the plate that every strand comes in by.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
// The first of the outermost thirty: the one furthest to the right, as the last view has them.
const [x, z] = FERRULES.at(-30)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    ...stop([-0.35, 2.8, -8.1], [-0.33, 2.79, -8.14], [1.2, 2.45, -10.6], 36, at("intro", 0), at("intro", 0.3)),
    k(at("intro", 0.76), [0.55, 1.95, -9], [1.55, 2.45, -10.6], 36),
    ...stop([0, 1.55, -8], [0.05, 1.55, -8.1], [1.2, 1.95, -10.6], 34, at("more", 0.34), at("more", 0.92)),
  ],
  cameraPortrait: [
    ...stop([0.2, 2.6, -5.9], [0.21, 2.59, -5.95], [1.7, 1.8, -10.6], 40, at("intro", 0), at("intro", 0.3)),
    k(at("intro", 0.76), [1.02, 2, -8.1], [1.74, 2.35, -10.6], 38),
    ...stop([0.75, 1.2, -7.1], [0.77, 1.2, -7.2], [1.72, 1.3, -10.6], 42, at("more", 0.34), at("more", 0.92)),
  ],
  // The message has arrived, and lies in the boughs (see home.js).
  message: [[0, 1.4]],
  pool: [[0, [20, 6, -46]]],
  daylight: [[0, 1]],
  lens: { focus: [[at("intro", 0.3), [1.6, 2.5, -10.1]], [at("intro", 0.76), [1.68, 2.4, -10.3]], [at("more", 0.34), [1.65, 2, -10.1]]], blur: [[0, 0.9]] },
  labels: [
    { id: "ferrule", title: "one to a strand", anchor: inHub(x, HUB.under - 0.03, z), from: at("more", 0.42), to: at("more", 1), side: "below", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
