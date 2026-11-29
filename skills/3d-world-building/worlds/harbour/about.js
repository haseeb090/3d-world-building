import { EVERYTHING, LIGHTHOUSE } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey:
// copy it, with its route and its page, to add one (see README.md here for everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From beyond the lighthouse, looking back at the town the home page walked through. Facing
// back up the coast, the town on the hill is on the right of the view.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const far = [LIGHTHOUSE.x + 30, 34, LIGHTHOUSE.z - 60]
const near = [60, 9, -262]
const BACK = toward(far, [-30, 10, -110])
const QUAY = toward(near, [-6, 6, -170])
// On the way in, the camera keeps to the sea side of the lighthouse: the straight line between the
// two stops runs through it.
const wide = [LIGHTHOUSE.x + 24, 24, LIGHTHOUSE.z + 6]
const TURNING = toward(wide, [-20, 8, -150])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), far, BACK, 46),
    rail(at("intro", 0.8), [far[0] - 4, far[1] - 2, far[2] + 6], BACK, 46),
    rail(at("more", 0.05), wide, TURNING, 48),
    rail(at("more", 0.3), near, QUAY, 50),
    rail(at("more", 0.9), [near[0] - 2, near[1], near[2] + 3], QUAY, 50),
  ],
  daylight: [[0, 0.9]],
  // This page looks back the way the home page walked, so the sun is brought round with it.
  sunSpin: () => Math.PI,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "town", title: "a town of one house", detail: "set down a hundred and seventy times", anchor: [-70, 30, -100], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
