import { EVERYTHING } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same room. It is the smallest complete journey: copy
// it, with its route and its page, to add one (see README.md here for everything a journey can
// say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From behind the counter, looking out across the room to the window and the street.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const behind = [5.2, 1.65, -3.5]
const closer = [3.0, 1.5, -1.2]
const ROOM = toward(behind, [-4.6, 1.0, 1.4])
const STREET = toward(closer, [-3.4, 1.2, 4.4])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), behind, ROOM, 62),
    rail(at("intro", 0.8), [behind[0] - 0.4, behind[1], behind[2] + 0.2], ROOM, 62),
    rail(at("more", 0.3), closer, STREET, 58),
    rail(at("more", 0.9), [closer[0] - 0.4, closer[1], closer[2] + 0.4], STREET, 58),
  ],
  daylight: [[0, 0.95]],
  // The sun is where the street is, so it stays put: a room's light comes through its windows
  // whichever way the visitor faces. (Outdoors a page that turns round brings the sun with it.)
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "street", title: "a street outside", detail: "enough to be somewhere", anchor: [-1, 2.2, 4.5], from: at("intro", 0.1), to: at("intro", 0.95), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
