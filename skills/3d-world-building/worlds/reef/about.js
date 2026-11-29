import { BELL_AT, EVERYTHING, STOPS, onWreck } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey:
// copy it, with its route and its page, to add one (see README.md here for everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// Low on the sand beyond the wreck, looking back the way the home page swam with the mast against
// the water, then on to the bell from the side the home page never saw. Facing back, left and
// right swap: what should stand on the right of the view is kept to the camera's west.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const [far, farOn] = STOPS.wreckFar
const [near, nearOn] = STOPS.bellSide
const WRECK = onWreck([0, 2.5, 0])
const BACK = toward(far, [WRECK[0] + 17, 6.5, WRECK[2] - 7])
const BELL = toward(near, [BELL_AT[0] + 1, BELL_AT[1] + 1.4, BELL_AT[2] + 5])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), far, BACK, 48),
    rail(at("intro", 0.8), farOn, BACK, 48),
    rail(at("more", 0.3), near, BELL, 48),
    rail(at("more", 0.9), nearOn, BELL, 48),
  ],
  daylight: [[0, 0]],
  // This page looks back the way the home page swam, so the sun is brought round with it.
  sunSpin: () => Math.PI,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "wreck", title: "the same wreck", detail: "from the side it lists away on", anchor: onWreck([0, 6, -4]), from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
