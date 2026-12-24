import { REST } from "../world/world.js"
import { rail, stop, timeline } from "./rig.js"

// A second page: the finished knife close to, first where it is held and then where it cuts. It is the
// smallest complete journey: copy it, with its route and its page, to add one (README.md here has
// everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const [x, y, z] = REST.at

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Knife" }],
  sides: { intro: "left", more: "left" },
  camera: [
    ...stop([x - 1.38, 0.72, z + 1.75], [x - 1.22, 0.72, z + 1.75], [x - 1.26, -0.02, z + 0.1], 36, at("intro", 0), at("intro", 0.8)),
    ...stop([x + 0.62, 0.52, z + 1.6], [x + 0.76, 0.52, z + 1.6], [x + 0.52, -0.1, z + 0.1], 34, at("more", 0.3), at("more", 0.9)),
    rail(at("more", 0.985), [x + 0.8, 0.52, z + 1.6], [-0.1, -0.665, -1.5], 34), // room for the copy, which the footer pushes up
  ],
  cameraPortrait: [
    ...stop([x - 2.86, 2.22, z + 1.26], [x - 2.8, 2.18, z + 1.24], [x - 1.55, -0.25, z + 0.1], 44, at("intro", 0), at("intro", 0.8)),
    ...stop([x - 0.65, 0.85, z + 1.25], [x - 0.56, 0.85, z + 1.25], [x + 0.42, -0.14, z + 0.02], 44, at("more", 0.3), at("more", 0.9)),
    rail(at("more", 0.985), [x - 0.53, 0.85, z + 1.25], [0.95, -1.15, -1.23], 44),
  ],
  daylight: [[0, 1]],
  sunSpin: () => -1.66,
  world: () => 4,
  lens: { focus: [[at("intro", 0.8), [x - 1.3, y, z + 0.05]], [at("more", 0.3), [x + 0.6, y - 0.05, z + 0.15]]], blur: [[0, 1.2]] },
  steel: { at: [[0, REST.at]], turn: [[0, REST.turn]], wet: [[0, 1]], strip: [[0, 0.35]], lights: [[0, [1, 1, 1, 0.45, 0.8, 1]]], fire: [[0, 0.74]], dawn: [[0, 1]], key: [[0, 1]], onions: [[0, 0]] },
  labels: [],
}

export const JOURNEYS = [ABOUT]
