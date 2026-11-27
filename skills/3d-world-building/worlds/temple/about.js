import { EVERYTHING, PAGODA } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey:
// copy it, with its route and its page, to add one (see README.md here for everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// The pagoda, from the court: first whole, then from near its foot, looking up.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const far = [-4, 2.6, -112]
const near = [-22, 2.2, -132]
const WHOLE = toward(far, [PAGODA.x + 9, 11, PAGODA.z])
const UP = toward(near, [PAGODA.x + 4, 13, PAGODA.z])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), far, WHOLE, 48),
    rail(at("intro", 0.8), [far[0] - 2, far[1], far[2] - 3], WHOLE, 48),
    rail(at("more", 0.3), near, UP, 52),
    rail(at("more", 0.9), [near[0] - 1, near[1], near[2] - 1.5], UP, 52),
  ],
  daylight: [[0, 0.8]],
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "pagoda", title: "four roofs", detail: "the same call, four sizes", anchor: [PAGODA.x, 19, PAGODA.z], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
