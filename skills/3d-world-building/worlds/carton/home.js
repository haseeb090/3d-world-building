import { CARTON, TUMBLER } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: the carton and a glass of what is in it, on wet slate with the light behind; the
// lid lifted; hot water on dry leaves; the three blends; and the carton in the box the page keeps
// for it beside the next step.
const beats = [
  { key: "hero", chapter: "tea" },
  { key: "inside", chapter: "tea" },
  { key: "pour", chapter: "pour" },
  { key: "blends", chapter: "blends" },
  { key: "yours", chapter: "yours" },
]
const at = timeline(beats)
const [cx, foot, cz] = CARTON.at
const [gx, , gz] = TUMBLER.at
const middle = foot + CARTON.height / 2
const top = foot + CARTON.height
const ease = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from))) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (t - from) / (to - from))))
const TURN = CARTON.turn

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "tea", label: "The tea" },
    { id: "pour", label: "The glass" },
    { id: "blends", label: "Blends" },
    { id: "yours", label: "Yours" },
  ],
  sides: { hero: "right", inside: "right", pour: "right", blends: "right", yours: "right" },
  cue: "hero",
  cueText: "scroll",
  camera: [
    ...stop([0.5, 1.12, 6.3], [0.44, 1.1, 6.1], [0.5, 0.69, 0], 27, at("hero", 0), at("hero", 0.6)),
    ...stop([-0.35, 2.95, 2.3], [-0.37, 2.9, 2.22], [cx + 0.56, 1.32, cz - 0.02], 30, at("inside", 0.3), at("inside", 0.86)),
    // The wordmark falls on the plain side of the carton, clear of the lines round its front.
    ...stop([gx + 0.5, 0.95, 4.2], [gx + 0.46, 0.93, 4.05], [gx + 0.62, 0.6, gz], 24, at("pour", 0.3), at("pour", 0.86)),
    ...stop([0.5, 1.15, 6.6], [0.46, 1.12, 6.4], [0.72, 0.74, 0], 27, at("blends", 0.3), at("blends", 0.86)),
    ...stop([cx + 2.3, 1.2, 5.3], [cx + 2.24, 1.18, 5.15], [0.3, middle, cz], 28, at("yours", 0.32), at("yours", 0.95)),
  ],
  // A phone's words come up from the foot of the page: each stop begins once they have all come.
  cameraPortrait: [
    ...phoneStop([-0.2, 0.7, cz], 6.6, 0.32, 0.4, at("hero", 0), at("hero", 0.6)),
    ...phoneStop([cx, top - 0.1, cz], 4.4, 0.34, 1.6, at("inside", 0.24), at("inside", 0.88)),
    ...phoneStop([gx, 0.6, gz], 3.7, 0.34, 0.35, at("pour", 0.24), at("pour", 0.88)),
    ...phoneStop([-0.2, 0.7, cz], 6.8, 0.42, 0.45, at("blends", 0.32), at("blends", 0.9)),
    // From the right, as on a wide page: there the gold of the print faces its lamp.
    ...stop([cx + 2.42, 1.04, 6.2], [cx + 2.35, 1.04, 6], [cx + 0.3, -0.72, cz], 44, at("yours", 0.4), at("yours", 0.95)),
  ],
  // One gesture, one beat: the page comes to rest where each is read, clear of the copy.
  stops: true,
  arrive: { by: "type", word: "WRENFOLD" },
  leave: { by: "wipe" },
  daylight: [[0, 0], [at("yours", 0.5), 1]],
  parallax: 0.16,
  lens: {
    focus: [[at("hero", 0), [gx, 0.6, gz]], [at("inside", 0.2), [cx, top, cz]], [at("pour", 0.2), [gx, 0.6, gz]], [at("blends", 0.2), [0, 0.6, 0.3]]],
    blur: [[at("hero", 0), 0.4], [at("yours", 0.5), 0.4]],
  },
  poses: {
    carton: [
      [at("hero", 0), { turn: TURN, variant: "oolong", drag: 0, pick: 0, open: 0 }],
      [at("inside", 0.05), { turn: TURN, open: 0 }],
      [at("inside", 0.42), { turn: TURN + 0.1, open: 1 }],
      [at("inside", 0.86), { turn: TURN + 0.1, open: 1 }],
      [at("pour", 0.25), { turn: TURN, open: 0 }],
      [at("blends", 0.05), { turn: TURN, pick: 0 }],
      [at("blends", 0.3), { turn: TURN, variant: "jasmine", pick: 1 }],
      [at("yours", 0.1), { variant: "breakfast", drag: 0 }],
      [at("yours", 0.32), { turn: -0.1, drag: 1 }],
    ],
    // The glass's own track, read by tea/Shoot.js: full and glowing, off the table while the carton is
    // opened, back with dry leaves in it, then the pour, which plays while the page rests on it (`run`).
    tea: [
      [at("hero", 0), { water: 1, steep: 1, open: 1, steam: 1, run: 0 }],
      [at("hero", 0.66), { steam: 1, away: 0 }],
      [at("inside", 0.12), { water: 1, steep: 1, open: 1, steam: 0, away: 1 }],
      [at("inside", 0.4), { water: 0, steep: 0, open: 0 }],
      [at("inside", 0.88), { away: 1 }],
      [at("pour", 0.18), { away: 0, steam: 0, run: 0 }],
      [at("pour", 0.34), { run: 1, steam: 1 }],
      [at("pour", 0.86), { water: 0, steep: 0, open: 0, run: 1 }],
      [at("blends", 0.2), { water: 1, steep: 1, open: 1, steam: 1, run: 0 }],
    ],
  },
  stand: { amount: (t) => ease(t, at("yours", 0.05), at("yours", 0.32)), eye: [cx + 2.3, 1.2, 5.3], foot: CARTON.at, height: CARTON.height, width: CARTON.size[0] * 1.2 },
  labels: [],
}

export const JOURNEYS = [HOME]
