import { CLOUD, SHAPE } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: a word in light; it streams away into a galaxy seen low across its disc; the
// galaxy winds itself up into a double helix; and the helix gathers into a bud that opens.
const beats = [
  { key: "hero", chapter: "word" },
  { key: "galaxy", chapter: "galaxy" },
  { key: "helix", chapter: "helix" },
  { key: "flower", chapter: "flower" },
]
const at = timeline(beats)
const O = CLOUD.at

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "word", label: "Word" },
    { id: "galaxy", label: "Galaxy" },
    { id: "helix", label: "Helix" },
    { id: "flower", label: "Flower" },
  ],
  cue: "hero",
  cueText: "scroll to stir it",
  // The helix's words are up while it winds: it is what they tell of.
  words: { helix: [0.2, 0.74] },
  camera: [
    ...stop([-1.2, -0.4, 14.5], [-1.0, -0.3, 13.8], [-0.6, -0.7, 0], 40, at("hero", 0), at("hero", 0.6)),
    ...stop([-3.4, 3.4, 11.4], [-2.8, 3.2, 11.0], [-1.6, -0.7, 0], 42, at("galaxy", 0.35), at("galaxy", 0.72)),
    ...stop([1.6, 1.0, 9.6], [2.2, 0.8, 9.2], [-1.6, -0.1, 0], 42, at("helix", 0.46), at("helix", 0.72)),
    ...stop([-0.7, 5.8, 9.2], [-0.5, 5.6, 8.9], [-1.0, 0.6, 0], 42, at("flower", 0.4), at("flower", 0.95)),
  ],
  cameraPortrait: [
    ...phoneStop(O, 34, 0.38, 0.5, at("hero", 0), at("hero", 0.88), 46),
    ...phoneStop(O, 14.5, 0.3, 11, at("galaxy", 0.35), at("galaxy", 0.72), 50),
    ...phoneStop(O, 15, 0.3, 0.5, at("helix", 0.46), at("helix", 0.72), 46),
    ...phoneStop([0.15, 0, 0], 18.8, 0.3, 14, at("flower", 0.4), at("flower", 0.95), 46),
  ],
  poses: {
    [CLOUD.id]: [
      [at("hero", 0.5), { shape: SHAPE.word, turn: [0, 0.12, 0], blur: 0.05, focus: 0 }],
      [at("galaxy", 0.42), { shape: SHAPE.galaxy, turn: [0, 0, -0.3], blur: 0.035, focus: -1.5 }],
      [at("galaxy", 0.68), { shape: SHAPE.galaxy, turn: [0, 0, -0.3] }],
      [at("helix", 0.5), { shape: SHAPE.helix, turn: [0.34, 0, -0.34], blur: 0.08, focus: 0 }, "linear"],
      [at("helix", 0.7), { shape: SHAPE.helix, turn: [0.34, 0, -0.34] }],
      [at("flower", 0.1), { shape: SHAPE.bud, turn: [0, 0, 0], blur: 0.03, focus: 0 }],
      [at("flower", 0.5), { shape: SHAPE.flower, turn: [0, 0, 0] }],
    ],
  },
  daylight: [[0, 0]],
}

export const JOURNEYS = [HOME]
