import PLAN from "../world/plan.cjs"
import { EVERYTHING } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// A second page, in the same garden: over all of it from the corner by the gate, then close to the
// moss and the lantern, where the garden comes apart into the points it is made of.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

const CORNER = [3.22, 2.48, 3.28]
const OVER = toward(CORNER, [-1.75, 0.1, -2.05])
const LOW = [1.9, 1.15, 0.6]
const LANTERN = toward(LOW, [0.2, 0.75, -3.2])

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), CORNER, OVER, 56),
    rail(at("intro", 0.8), [CORNER[0] - 0.25, CORNER[1] - 0.05, CORNER[2] - 0.3], OVER, 56),
    rail(at("more", 0.3), LOW, LANTERN, 54),
    rail(at("more", 0.9), [LOW[0] - 0.1, LOW[1], LOW[2] - 0.25], LANTERN, 54),
  ],
  daylight: [[0, 1]],
  // How much of the garden is gathered: it goes back to points as the page ends (Garden.js). It has
  // by the middle of the beat, which is where the page stands with reduced motion.
  gathered: [[at("more", 0.16), 1], [at("more", 0.5), 0.34], [at("more", 1), 0.3]],
  sunSpin: () => PLAN.SPIN,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [],
}

export const JOURNEYS = [ABOUT]
