import { CATWALK, CELL, EVERYTHING, LINE, OPEN } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same hall. It is the smallest complete journey: copy
// it, with its route and its page, to add one (see README.md here for everything a journey can
// say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From the clear lane in front of the open dock door, looking back up the line the home page came
// down; then up on the catwalk over the weld cell. Facing back, left and right swap: the camera
// stands on the world's +x side of the line so that the line falls on the right of the view.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const door = [OPEN + 0.2, 2.5, -66.4]
// Half way between two trusses, so no hanger of the catwalk stands in front of the lens.
const over = [CATWALK.x, CATWALK.deck + 1.7, CELL.z + 9.85]
const BACK = toward(door, [LINE.x - 2.5, 1.9, -25])
const DOWN = toward(over, [LINE.x + 1.5, 0.6, CELL.z - 4])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), door, BACK, 56),
    rail(at("intro", 0.8), [door[0], door[1], door[2] + 1.4], BACK, 56),
    rail(at("more", 0.3), over, DOWN, 52),
    rail(at("more", 0.9), [over[0], over[1], over[2] - 2.4], DOWN, 52),
  ],
  daylight: [[0, 0.9]],
  // The sun comes in through the roof and the windows, so it stays where it is whichever way the
  // visitor faces. Every other page says how much of the world stands, as a moment of the home
  // journey.
  world: () => EVERYTHING,
  labels: [
    { id: "back", title: "the way you came", anchor: [LINE.x, 2.4, -40], from: at("intro", 0.1), to: at("intro", 0.95), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
