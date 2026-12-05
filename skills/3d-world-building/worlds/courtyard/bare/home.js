import { ROOM, PLACES } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The home ride through a bare room: four stops inside the scan's walk box, at standing eye
// height, each looking at one side of the room. A start, laid out from the scan's size alone:
// replace it with the room's own stops (where a visitor would stand, what they would look at),
// read off place-check --walls.
const beats = [
  { key: "hero", chapter: "room" },
  { key: "left", chapter: "room" },
  { key: "right", chapter: "room" },
  { key: "back", chapter: "room" },
]
const at = timeline(beats)

// The walk box (the first, if the walk is a list), and points inside it by fraction.
const walk = PLACES[0]?.walk ? (typeof PLACES[0].walk[0][0] === "number" ? PLACES[0].walk : PLACES[0].walk[0]) : [[-2.6, 0.4, -1.6], [2.6, 2.4, 1.6]]
const [lo, hi] = walk
const x = (f) => lo[0] + (hi[0] - lo[0]) * f
const z = (f) => lo[2] + (hi[2] - lo[2]) * f
const eye = Math.min(1.5, hi[1] - 0.1)
const W = ROOM.width / 2
const D = ROOM.depth / 2

export const HOME = {
  id: "home",
  beats,
  chapters: [{ id: "room", label: "Room" }],
  sides: { hero: "left" },
  camera: [
    // From near the front, across the room to the far wall.
    ...stop([x(0.3), eye, z(0.85)], [x(0.33), eye, z(0.75)], [x(0.6), eye - 0.35, -D], 58, at("hero", 0), at("hero", 0.8)),
    // From the middle, to the left-hand wall.
    ...stop([x(0.62), eye, z(0.55)], [x(0.58), eye, z(0.5)], [-W, eye - 0.25, z(0.35)], 54, at("left", 0.3), at("left", 0.88)),
    // Across, to the right-hand wall.
    ...stop([x(0.38), eye, z(0.45)], [x(0.42), eye, z(0.5)], [W, eye - 0.25, z(0.35)], 54, at("right", 0.3), at("right", 0.88)),
    // From the back, toward the front: the way out, the visitor's next step.
    ...stop([x(0.55), eye, z(0.15)], [x(0.5), eye, z(0.25)], [x(0.4), eye - 0.35, D], 58, at("back", 0.3), at("back", 0.92)),
  ],
  daylight: [[0, 1]],
}

export const JOURNEYS = [HOME]
