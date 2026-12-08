import { CLOUD, EVERYTHING } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// A second page: the globe, blown apart into a loose cloud and gathered again, seen from the
// side. Every page shares one cloud; this one only holds it at its last shape.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const O = CLOUD.at
// Each view looks a little left of the cloud, so it stands clear of the copy on the left.
const LOOK = [O[0] - 2.4, O[1], O[2]]
const NEAR = [5, 2, 11]
const FAR = [13, 6, 22]

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), NEAR, toward(NEAR, LOOK), 42),
    rail(at("intro", 0.8), FAR, toward(FAR, LOOK), 42),
    rail(at("more", 0.3), FAR, toward(FAR, LOOK), 42),
    rail(at("more", 0.9), NEAR, toward(NEAR, LOOK), 42),
  ],
  poses: {
    swarm: [
      [at("intro", 0.1), { shape: 4, scatter: 0, turn: 0 }],
      [at("intro", 0.75), { scatter: 1, turn: 0.8 }],
      [at("more", 0.35), { scatter: 1, turn: 1.4 }, "linear"],
      [at("more", 0.85), { scatter: 0, turn: 2 }],
    ],
  },
  daylight: [[0, 0]],
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
