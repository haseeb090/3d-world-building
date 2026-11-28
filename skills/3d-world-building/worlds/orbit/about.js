import { EVERYTHING, HUB, RING } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey:
// copy it, with its route and its page, to add one (see README.md here for everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From above and beyond the station's back, looking forward along it toward its front port.
// Facing back the way the home page flew in, the station is on the right of the view from its
// starboard side.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const far = [70, 40, -190]
const near = [58, 20, -128]
const WHOLE = toward(far, [-6, -4, -50])
const FRONT = toward(near, [-10, -2, HUB.from - 30])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), far, WHOLE, 46),
    rail(at("intro", 0.8), [far[0] - 6, far[1] - 3, far[2] + 10], WHOLE, 46),
    rail(at("more", 0.3), near, FRONT, 52),
    rail(at("more", 0.9), [near[0] - 2, near[1], near[2] + 5], FRONT, 52),
  ],
  daylight: [[0, 0]],
  // Seen from beyond its back the station would be lit from behind, all shadow: the sun is
  // brought round to the visitor's side, as on any page that looks back.
  sunSpin: () => Math.PI,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "ring", title: "the same ring", detail: "from the other side", anchor: [-RING.radius * 0.7, RING.radius * 0.7, RING.z], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
