import { EVERYTHING, EYE, plate } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// A second page: the lake from the side, coming apart into the four sheets it was cut into
// (scripts/depth-layers.cjs), each carrying what the sheet in front of it hid. Seen from where
// it was taken, the photograph is whole; from here, it is a paper theatre. Each sheet lies flat
// as it comes apart (rise 0): a sheet in its full depth, seen this far round, is streaks.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const LAKE = plate("lake")
const MIDDLE = [0, EYE, LAKE.at - 20]
// From the right, where the larch stands nearest: its sheet comes away furthest.
const SIDE = [11, EYE + 3, LAKE.at - 3]
const FRONT = [0, EYE, LAKE.at]

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    // It lies flat while the camera holds where it was taken (the picture does not change), and
    // only then does the camera go round; on the way back, the same the other way.
    rail(at("intro", 0), FRONT, toward(FRONT, MIDDLE), 44),
    rail(at("intro", 0.3), FRONT, toward(FRONT, MIDDLE), 44),
    rail(at("intro", 0.85), SIDE, toward(SIDE, MIDDLE), 40),
    rail(at("more", 0.2), [SIDE[0] - 2, SIDE[1] - 0.5, SIDE[2] - 2], toward(SIDE, MIDDLE), 40),
    rail(at("more", 0.7), FRONT, toward(FRONT, MIDDLE), 44),
  ],
  poses: {
    lake: [
      [at("intro", 0.05), { apart: 0, rise: 1 }],
      [at("intro", 0.3), { rise: 0 }],
      [at("intro", 0.85), { apart: 1 }],
      [at("more", 0.2), { apart: 1 }],
      [at("more", 0.7), { apart: 0 }],
      [at("more", 0.95), { rise: 1 }],
    ],
    gorge: [[0, { show: 0 }]],
    forest: [[0, { show: 0 }]],
    ridges: [[0, { show: 0 }]],
  },
  daylight: [[0, 0]],
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
