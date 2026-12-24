import { ROUTES } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The home journey: low over the board toward its processor, as over a city at night; down beside
// one light on its trace; up over the processor as its lid lifts from the lit die; and round to the
// memory, whose answer runs home.
const beats = [
  { key: "hero", chapter: "skyline" },
  { key: "trace", chapter: "trace" },
  { key: "processor", chapter: "processor" },
  { key: "memory", chapter: "memory" },
]
const at = timeline(beats)

// The trace the camera goes along, one of those that lead from the gold fingers to the processor. The
// light it goes beside stays in focus: `beside` is metres along the trace, and the lens has the same
// places as points on the board.
const FOLLOWED = ROUTES[8]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "skyline", label: "Skyline" },
    { id: "trace", label: "Trace" },
    { id: "processor", label: "Processor" },
    { id: "memory", label: "Memory" },
  ],
  cue: "hero",
  cueText: "scroll to fly in",
  // (On a phone they rise with the page, and are gone before they reach the processor.)
  words: { hero: [0, 0.2] },
  camera: [
    ...stop([-6.2, 2.7, 15.4], [-5.9, 2.5, 14.5], [-1.2, 1.45, 0], 24, at("hero", 0), at("hero", 0.7)),
    ...stop([-2.68, 0.52, 8.1], [-2.78, 0.48, 7.1], [-1.5, 0.2, 4.9], 32, at("trace", 0.25), at("trace", 0.85)),
    ...stop([-4.45, 3.35, 8.4], [-4.3, 3.25, 8.0], [-0.85, 1.42, 0], 32, at("processor", 0.38), at("processor", 0.9)),
    ...stop([-11.8, 3.7, 8.6], [-11.4, 3.5, 8.2], [-3.3, 0.75, 0.2], 27, at("memory", 0.4), at("memory", 1)),
  ],
  // On a phone each subject stands in the upper half, clear of the words.
  cameraPortrait: [
    ...stop([-6.8, 4.4, 15.5], [-6.5, 4.2, 14.8], [-0.3, -1.6, 0], 36, at("hero", 0), at("hero", 0.7)),
    ...stop([-2.68, 1.5, 8.4], [-2.78, 1.45, 7.35], [-0.95, -0.7, 5.5], 40, at("trace", 0.25), at("trace", 0.85)),
    ...stop([-4.5, 5.1, 11.9], [-4.35, 4.95, 11.5], [0.08, -0.65, 0], 36, at("processor", 0.38), at("processor", 0.9)),
    ...stop([-11.9, 5.2, 6.7], [-11.6, 5.0, 6.4], [-2.8, -2.0, 0.2], 44, at("memory", 0.4), at("memory", 1)),
  ],
  daylight: [[0, 0]],
  // The light comes from behind and to the left, low.
  sunSpin: () => -2.05,
  lens: {
    focus: [
      [at("hero", 0.7), [0.1, 0.4, 1.2]],
      [at("trace", 0.25), [-1.46, 0, 5.6]],
      [at("trace", 0.85), [-1.46, 0, 4.5]],
      [at("processor", 0.38), [0, 0.25, 0.5]],
      [at("processor", 0.9), [0, 0.25, 0.5]],
      [at("memory", 0.4), [-5.4, 0, 2.6]],
    ],
    blur: [[at("hero", 0.7), 1.7], [at("trace", 0.25), 2.4], [at("trace", 0.85), 2.4], [at("processor", 0.38), 1.5], [at("processor", 0.9), 1.5], [at("memory", 0.4), 1.8]],
  },
  board: {
    route: FOLLOWED.group,
    beside: [[at("trace", 0), 0], [at("trace", 0.25), 4.7], [at("trace", 0.85), 5.8], [at("processor", 0.2), 9]],
    busy: [[at("hero", 0.7), 0.5], [at("trace", 0.25), 0.3], [at("trace", 0.85), 0.3], [at("processor", 0.3), 0.5]],
    home: [[at("processor", 0.9), 0.2], [at("memory", 0.4), 1]],
    lit: [[at("processor", 0.95), 0], [at("memory", 0.5), 0.8]],
    open: [[at("processor", 0.04), 0], [at("processor", 0.36), 1]],
  },
  // The lid lifts straight until it is clear of what it covers, tips back, and turns its lit side to
  // the camera again on the way to the memory.
  poses: {
    lid: [
      [at("processor", 0.02), { at: [0, 0, 0], turn: [0, 0, 0] }],
      [at("processor", 0.18), { at: [0, 0.42, -0.05], turn: [-0.05, 0, 0] }],
      [at("processor", 0.46), { at: [0, 1.05, -0.35], turn: [-0.5, 0, 0] }],
      [at("processor", 0.9), { at: [0, 1.05, -0.35], turn: [-0.5, 0, 0] }],
      [at("memory", 0.4), { at: [0, 1.45, -0.3], turn: [-0.35, 0, -0.22] }],
    ],
  },
}

export const JOURNEYS = [HOME]
