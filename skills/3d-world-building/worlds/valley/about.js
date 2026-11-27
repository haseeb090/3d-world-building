import { CABIN, EVERYTHING } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same world, which is standing finished when the
// visitor arrives. It is the smallest complete journey: copy it, with its route and its page,
// to add one (see README.md here for everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From above the far bank, looking back up the valley the home page came down. Facing this way
// the cabin is on the right of the view only from beyond it.
const high = [CABIN.x + 34, CABIN.y + 30, CABIN.z - 74]
const low = [CABIN.x + 16, CABIN.y + 9, CABIN.z - 30]
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const BACK = toward(high, [CABIN.x - 46, CABIN.y, CABIN.z + 70])
const CLOSE = toward(low, [CABIN.x - 22, CABIN.y + 2, CABIN.z + 34])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), high, BACK, 46),
    rail(at("intro", 0.8), [high[0], high[1] - 3, high[2] + 8], BACK, 46),
    rail(at("more", 0.3), low, CLOSE, 50),
    rail(at("more", 0.9), [low[0], low[1] - 0.6, low[2] + 4], CLOSE, 50),
  ],
  daylight: [[0, 0.9]],
  // This page looks back the way the home page travelled, so the sun is brought round with it.
  sunSpin: () => Math.PI,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "back", title: "the way you came", anchor: [CABIN.x - 40, CABIN.y + 4, CABIN.z + 90], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
