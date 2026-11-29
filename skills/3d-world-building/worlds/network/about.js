import { ANSWER, CORE, EVERYTHING } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world. It is the smallest complete journey:
// copy it, with its route and its page, to add one (see README.md here for everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From beyond the node where the message was answered, looking back along its route toward the
// edge it came from. Facing back the way the home page came, left and right swap: the camera
// keeps to the route's far side, so the route is still on the right of the view.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const far = [84, 30, -224]
const near = [92, 28, -124]
const WHOLE = toward(far, [52, 8, -130])
const BACK = toward(near, [62, 18, -66])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), far, WHOLE, 46),
    rail(at("intro", 0.8), [far[0] - 6, far[1] - 3, far[2] + 10], WHOLE, 46),
    rail(at("more", 0.3), near, BACK, 50),
    rail(at("more", 0.9), [near[0] - 2, near[1], near[2] + 5], BACK, 50),
  ],
  daylight: [[0, 0]],
  // Looking back, the key light is brought round to the visitor's side, as on any page that
  // looks back.
  sunSpin: () => Math.PI,
  // Every other page says how much of the world stands, as a moment of the home journey: here
  // the message has already been answered.
  world: () => EVERYTHING,
  labels: [
    { id: "route", title: "the same route", detail: "from the far end", anchor: [ANSWER.at[0], ANSWER.at[1] + ANSWER.radius + 0.6, ANSWER.at[2]], from: at("intro", 0), to: at("intro", 0.95), side: "right", kind: "lead" },
    { id: "core", title: "the core", detail: "from its other side", anchor: [CORE.at[0], CORE.at[1] + CORE.radius, CORE.at[2]], from: at("more", 0.2), to: at("more", 0.98), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
