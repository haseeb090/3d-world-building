import { EVERYTHING, PLACES, ROOM } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// A second page in the same room: two stops. Replace them with the page's own.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const walk = PLACES[0]?.walk ? (typeof PLACES[0].walk[0][0] === "number" ? PLACES[0].walk : PLACES[0].walk[0]) : [[-2.6, 0.4, -1.6], [2.6, 2.4, 1.6]]
const [lo, hi] = walk
const x = (f) => lo[0] + (hi[0] - lo[0]) * f
const z = (f) => lo[2] + (hi[2] - lo[2]) * f
const eye = Math.min(1.5, hi[1] - 0.1)

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    ...stop([x(0.8), eye, z(0.8)], [x(0.75), eye, z(0.72)], [-ROOM.width / 2, eye - 0.4, -ROOM.depth / 2], 56, at("intro", 0), at("intro", 0.8)),
    ...stop([x(0.2), eye, z(0.3)], [x(0.25), eye, z(0.35)], [ROOM.width / 2, eye - 0.4, ROOM.depth / 2], 56, at("more", 0.3), at("more", 0.9)),
  ],
  daylight: [[0, 1]],
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
