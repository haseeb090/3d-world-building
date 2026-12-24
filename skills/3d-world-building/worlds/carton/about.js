import { CARTON, EVERYTHING } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The second page: the carton opened out into the one flat sheet it is cut from, then turned to its
// other side, which is foil, and beginning to fold.
const beats = [
  { key: "intro", chapter: "made" },
  { key: "foil", chapter: "made" },
]
const at = timeline(beats)
const [cx, foot, cz] = CARTON.at
const middle = foot + CARTON.height / 2
// Laid out flat it hangs clear of the table, with the glass before its empty corner. Turned, the sheet
// runs the other way from its front, so it hangs further to the right.
const HUNG = [cx, foot + 0.36, cz]
const TURNED = [0.25, foot + 0.42, cz - 0.25]

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "made", label: "How it is made" }],
  sides: { intro: "right", foil: "right" },
  camera: [
    ...stop([1.12, 1.62, 7.25], [1.09, 1.6, 7.1], [1.12, 1.44, 0], 30, at("intro", 0), at("intro", 0.85)),
    ...stop([1.05, 1.4, 6.6], [1.02, 1.39, 6.45], [1.05, 1.3, 0], 30, at("foil", 0.32), at("foil", 0.95)),
  ],
  cameraPortrait: [
    ...phoneStop([-0.25, 1.5, cz], 8.4, 0.34, 0.4, at("intro", 0), at("intro", 0.85)),
    ...phoneStop([-0.05, 1.6, TURNED[2]], 8.8, 0.36, 0.4, at("foil", 0.36), at("foil", 0.95)),
  ],
  daylight: [[0, 1]],
  stops: true,
  arrive: { by: "type", word: "WRENFOLD" },
  leave: { by: "wipe" },
  parallax: 0.16,
  lens: { focus: [[0, [cx, middle, cz]]], blur: [[0, 0.2]] },
  world: () => EVERYTHING,
  poses: {
    carton: [
      [at("intro", 0), { at: HUNG, turn: 0, variant: "oolong", drag: 0, peel: 1, open: 0 }],
      [at("intro", 0.85), { at: HUNG, turn: 0, peel: 1, open: 0 }],
      // Up over the glass and the pot as it comes round.
      [at("foil", 0.1), { at: [-0.25, foot + 0.85, cz], turn: -Math.PI / 2, peel: 0.9 }],
      [at("foil", 0.36), { at: TURNED, turn: -Math.PI, peel: 0.66, open: 0 }],
    ],
    tea: [[0, { water: 1, steep: 1, steam: 0, front: 1, flat: 1 }]],
  },
  labels: [],
}

export const JOURNEYS = [ABOUT]
