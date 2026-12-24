import { PLACES } from "../world/world.js"
import { k, phoneStop, stop, timeline } from "./rig.js"

// The home journey: a sheet of paper on a table folds pleat by pleat, stands up, closes round its
// stand, and is lit. The room goes dark for it.
const beats = [
  { key: "hero", chapter: "sheet" },
  { key: "crease", chapter: "fold" },
  { key: "gather", chapter: "turn" },
  { key: "light", chapter: "light" },
]
const at = timeline(beats)
export const TURN = 0.62

// How the sheet stands, moment by moment (world/pleats.js REST says what each number is). Every
// part of the move has a stretch of the page of its own, and runs into the next.
const eased = (from, to) => (t) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return x * x * (3 - 2 * x)
}
const parts = {
  curl: (t) => 1 - eased(at("hero", 0.2), at("hero", 0.95))(t),
  // Each pleat eases by itself, so the wave of them goes along evenly.
  pleat: (t) => Math.min(1, Math.max(0, (t - at("crease", 0.02)) / 0.8)),
  tip: eased(at("crease", 0.86), at("gather", 0.22)),
  move: eased(at("crease", 0.96), at("gather", 0.38)),
  roll: eased(at("gather", 0.1), at("gather", 0.76)),
  lift: (t) => 0.34 * (1 - eased(at("gather", 0.68), at("gather", 0.94))(t)),
  turn: (t) => TURN * eased(at("gather", 0.62), at("gather", 0.96))(t),
  lamp: eased(at("light", 0.28), at("light", 0.58)),
}
const poses = {
  sheet: Array.from({ length: 101 }, (_, step) => {
    const t = at("hero", 0.2) + (step / 100) * (at("light", 0.6) - at("hero", 0.2))
    return [t, Object.fromEntries(Object.entries(parts).map(([part, value]) => [part, value(t)])), "linear"]
  }),
}
const { lies, stands } = PLACES
const middle = [stands[0], stands[1] + 1.3, stands[2]]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "sheet", label: "Sheet" },
    { id: "fold", label: "Fold" },
    { id: "turn", label: "Turn" },
    { id: "light", label: "Light" },
  ],
  sides: { gather: "right" },
  // The opening's go with the first turn of the wheel; the third wait until the strip has gone by.
  words: { hero: [0, 0.12], gather: [0.32, 0.92] },
  cue: "hero",
  cueText: "scroll to fold it",
  camera: [
    ...stop([-0.75, 4.3, 9.1], [-0.7, 4.15, 8.7], [0.2, 0.3, -1.2], 34, at("hero", 0), at("hero", 0.8)),
    ...stop([-0.7, 1.66, 4.75], [-0.5, 1.58, 4.45], [-0.12, 0.3, -0.4], 34, at("crease", 0.22), at("crease", 0.74)),
    ...stop([3.1, 4.7, 4.4], [2.9, 4.5, 4.1], [middle[0] + 0.75, 2.0, middle[2]], 36, at("gather", 0.17), at("gather", 0.88)),
    ...stop([-0.6, 2.9, 6.45], [-0.5, 2.82, 6.0], [middle[0] - 1.25, 2.33, middle[2]], 38, at("light", 0.35), at("light", 0.95)),
  ],
  // Between two stops, with no words at its foot, a tall picture has to be full by itself: it is taken
  // in over the table before the pleats, and close to the shade before the lamp comes on.
  cameraPortrait: [
    ...phoneStop([1.75, 0.35, 0.2], 11.8, 0.2, 5, at("hero", 0), at("hero", 0.15), 42),
    k(at("hero", 0.6), [0.2, 3.7, 7.4], [0.764, 0.03, 0.35], 42),
    ...phoneStop([-0.35, 0.3, 0.5], 4.5, 0.27, 2.2, at("crease", 0.22), at("crease", 0.74), 42),
    ...stop([2.6, 5.6, 6.2], [2.5, 5.4, 5.9], [middle[0], 1.0, middle[2]], 42, at("gather", 0.17), at("gather", 0.86)),
    k(at("light", 0.04), [1.65, 4.0, 4.75], [middle[0], 1.35, middle[2]], 42),
    ...phoneStop([middle[0], 1.85, middle[2]], 10.6, 0.34, 1.2, at("light", 0.35), at("light", 0.95), 42),
  ],
  // Day, and then the evening the lamp is for.
  daylight: [[at("crease", 0.02), 0], [at("crease", 0.34), 0.2], [at("crease", 0.9), 0.2], [at("gather", 0.35), 0.08], [at("gather", 0.94), 0.08], [at("light", 0.26), 0.55], [at("light", 0.55), 0.9]],
  sunSpin: () => -0.5,
  lens: {
    focus: [[at("hero", 0.8), [lies[0], 0, 0.9]], [at("crease", 0.3), [-0.4, 0.15, 1.3]], [at("gather", 0.35), middle]],
    // (Once it stands before the wall everything is sharp, as in a picture taken for a catalogue.)
    blur: [[0, 0.7], [at("crease", 0.3), 0.9], [at("crease", 0.85), 0.9], [at("gather", 0.35), 0]],
  },
  parallax: 0.12,
  poses,
}

export const JOURNEYS = [HOME]
