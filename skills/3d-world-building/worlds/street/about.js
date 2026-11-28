import { EVERYTHING, VENUE } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey:
// copy it, with its route and its page, to add one (see README.md here for everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From the venue's doorstep, looking back up the street the home page walked down. Facing back,
// the left-hand pavement of the walk is on the right of the view.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const step = [4, 2.2, VENUE.z + 10]
const up = [3, 7, VENUE.z + 22]
const BACK = toward(step, [-8.5, 3, VENUE.z + 60])
const ALONG = toward(up, [-6, 4, VENUE.z + 120])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), step, BACK, 54),
    rail(at("intro", 0.8), [step[0], step[1], step[2] + 4], BACK, 54),
    rail(at("more", 0.3), up, ALONG, 50),
    rail(at("more", 0.9), [up[0], up[1], up[2] + 5], ALONG, 50),
  ],
  daylight: [[0, 0.05]],
  sunSpin: () => Math.PI,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "back", title: "the way you came", anchor: [-3, 2, VENUE.z + 80], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
