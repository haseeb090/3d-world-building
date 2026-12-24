import { EVERYTHING, PHONE } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"
import { lightFrom } from "./home.js"

const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const [cx, foot, cz] = PHONE.at
const middle = foot + PHONE.height / 2

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "How it knows" }],
  camera: [
    ...stop([-0.75, 1.2, 2.6], [-0.73, 1.18, 2.5], [cx - 0.52, 1.0, cz], 34, at("intro", 0), at("intro", 0.85)),
    ...stop([-0.9, 0.5, 1.9], [-0.87, 0.48, 1.82], [cx - 0.35, 0.1, cz], 36, at("more", 0.2), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 3.6, 0.3, 0.3, at("intro", 0), at("intro", 0.85)),
    ...phoneStop([cx, 0.2, cz], 2.4, 0.3, 0.5, at("more", 0.2), at("more", 0.95)),
  ],
  daylight: [[0, 0.16]],
  sunSpin: () => lightFrom(14),
  parallax: 0.12,
  world: () => EVERYTHING,
  poses: {
    tide: [[0, { hour: 30.2 }]],
    phone: [[0, { turn: 2.6, apart: 0, variant: "tide", drag: 0 }], [at("intro", 0.9), { turn: 2.6 }], [at("more", 0.2), { turn: -0.2 }]],
    laptop: [[0, { scale: 0 }]],
    tablet: [[0, { scale: 0 }]],
  },
}

export const JOURNEYS = [ABOUT]
