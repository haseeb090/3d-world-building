import { AWAY, AXIS, EVERYTHING, IRIS, bladeTurn } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// A second page: in among the parts, held apart, close to the iris. It is the smallest complete
// journey: copy it, with its route and its page, to add one (README.md here has everything a
// journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

const middle = [0, AXIS[1], AWAY.iris + IRIS.at]
const near = [-1.55, 1.42, middle[2] + 1.75]
const over = [-2.4, 2.4, middle[2] + 1.0]
const FACE = toward(near, [-0.62, 1.05, middle[2]])
const SIDE = toward(over, [-0.55, 1.0, middle[2] - 0.7])
const HOLE = [[at("intro", 0), 0.16], [at("intro", 0.9), 0.36], [at("more", 0.2), 0.36], [at("more", 0.9), 0.08]]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Iris" }],
  camera: [
    rail(at("intro", 0), near, FACE, 40),
    rail(at("intro", 0.8), [near[0] + 0.05, near[1] - 0.03, near[2] - 0.12], FACE, 40),
    rail(at("more", 0.3), over, SIDE, 40),
    rail(at("more", 0.9), [over[0] + 0.05, over[1] - 0.04, over[2] - 0.08], SIDE, 40),
  ],
  daylight: [[0, 1]],
  world: () => EVERYTHING,
  lens: { focus: [[0, middle]], blur: [[0, 1.6]] },
  poses: {
    lens: [[0, { apart: 1 }]],
    ...Object.fromEntries(Array.from({ length: IRIS.blades }, (_, blade) => [`blade${blade}`, HOLE.map(([t, radius]) => [t, { turn: [0, bladeTurn(radius), 0] }])])),
  },
  labels: [
    { id: "blade", title: "each on its own pin", anchor: [Math.cos(-0.9) * 0.7, AXIS[1] - Math.sin(-0.9) * 0.7, middle[2]], from: at("intro", 0.3), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
