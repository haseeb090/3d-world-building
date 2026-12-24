import { EVERYTHING, LID, POINTS, TRAIN } from "../world/world.js"
import { ratios } from "../world/moves.js"
import { rail, timeline, toward } from "./rig.js"

// A second page: inside the movement, held apart. The camera stands between the plates, by the
// balance wheel; the balance swings by the scene's clock, and the escape wheel and the train
// behind it step on each time it passes its middle. It is the smallest complete journey: copy
// it, with its route and its page, to add one (README.md here has everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// The escape wheel steps half a tooth each time the balance passes its middle; every other gear
// steps by its share of that (moves.js `ratios`, from the teeth).
const speed = ratios(TRAIN)
const STEP = (Math.PI * 2) / 15 / 2
const ticks = Object.fromEntries(Object.keys(speed).filter((id) => id !== "escape").map((id) => [id, [[0, { tick: (STEP * speed[id]) / speed.escape }]]]))

// Close by the balance, then round to the escape wheel. Each view looks a little left of its
// subject, so the subject stands clear of the copy on the left.
const near = [-1.07, 1.31, 0.97]
const wide = [-0.05, 1.36, 1.53]
const BALANCE = toward(near, [POINTS.balance[0] - 0.16, POINTS.balance[1] - 0.02, POINTS.balance[2] - 0.12])
const TRAINS = toward(wide, [POINTS.escape[0] - 0.24, POINTS.escape[1], POINTS.escape[2] + 0.06])

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), near, BALANCE, 44),
    rail(at("intro", 0.8), [near[0] + 0.03, near[1] - 0.02, near[2] - 0.05], BALANCE, 44),
    rail(at("more", 0.3), wide, TRAINS, 44),
    rail(at("more", 0.9), [wide[0] - 0.02, wide[1] - 0.02, wide[2] - 0.06], TRAINS, 44),
  ],
  daylight: [[0, 0]],
  // Everything stands: the watch is held apart, its lid open, and the clock does the rest.
  world: () => EVERYTHING,
  poses: {
    lid: [[0, { turn: [LID.open, 0, 0] }]],
    watch: [[0, { apart: 1 }]],
    balance: [[0, { swing: 2.2 }]],
    pallet: [[0, { swing: 0.12 }]],
    escape: [[0, { tick: STEP }]],
    ...ticks,
  },
  labels: [
    { id: "balance", title: "the balance, swinging by the clock", anchor: POINTS.balance, from: at("intro", 0.3), to: at("intro", 0.95), side: "right", kind: "lead" },
    { id: "escape", title: "the escape wheel steps with it", anchor: POINTS.escape, from: at("more", 0.3), to: at("more", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
