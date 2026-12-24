import { inHub } from "../world/grove.js"
import { k, stop, timeline } from "./rig.js"

// The home journey: one message through a forest of glass. It is waiting in the first tree; it runs
// down a bundle beside the visitor, a little ahead; it goes up into the hub, which lights; and it
// leaves by every bough at once, to the lamps at their ends.
const beats = [
  { key: "hero", chapter: "leaves" },
  { key: "edge", chapter: "way" },
  { key: "hubs", chapter: "hub" },
  { key: "answer", chapter: "lamps" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "leaves", label: "Message" },
    { id: "way", label: "Way" },
    { id: "hub", label: "Hub" },
    { id: "lamps", label: "Lamps" },
  ],
  cue: "hero",
  cueText: "scroll to send it",
  // Between the stops there are no words, and the picture is the visitor's alone: closer to the
  // message where it waits, and then on ahead of it, to see where it is bound.
  camera: [
    ...stop([0.35, 1.3, 9.2], [0.32, 1.31, 9.0], [0.8, 1.95, 4.6], 38, at("hero", 0), at("hero", 0.3)),
    k(at("hero", 0.62), [0.55, 1.6, 7.9], [1.45, 2.05, 4.7], 36),
    k(at("hero", 0.94), [-0.05, 1.5, 6.7], [1.45, 2.1, 2.9], 38),
    ...stop([-1.12, 1.5, 0.75], [-1.07, 1.5, 0.55], [1.13, 1.66, -1.45], 34, at("edge", 0.34), at("edge", 0.7)),
    k(at("hubs", 0), [-0.95, 1.85, -2.2], [1.3, 1.72, -7.2], 36),
    ...stop([-0.6, 1.45, -7.0], [-0.55, 1.46, -7.2], [0.95, 2.3, -10.4], 36, at("hubs", 0.27), at("hubs", 0.86)),
    ...stop([-1.95, 2.6, -4.5], [-2.0, 2.65, -4.7], [0.6, 3.35, -10.6], 41, at("answer", 0.36), at("answer", 0.94)),
  ],
  // On a phone each thing stands in the upper half, over the words, and has the whole height between.
  cameraPortrait: [
    ...stop([0.6, 1.6, 10.6], [0.61, 1.6, 10.4], [1.72, 0.86, 4.8], 42, at("hero", 0), at("hero", 0.3)),
    k(at("hero", 0.62), [0.95, 1.35, 8.7], [1.8, 1.95, 4.8], 42),
    k(at("hero", 0.94), [-0.4, 1.6, 6.6], [1.6, 2.3, 2.9], 44),
    ...stop([-2.2, 2.0, 1.4], [-2.15, 2.0, 1.2], [1.68, 1.02, -1.5], 42, at("edge", 0.32), at("edge", 0.66)),
    k(at("edge", 0.8), [-1.3, 2.2, 0.35], [1.65, 2.1, -3.4], 44),
    k(at("hubs", 0), [0.3, 2.5, -1.6], [1.65, 2, -9], 46),
    ...stop([0.2, 1.8, -4.7], [0.22, 1.8, -4.9], [1.66, 1.62, -10.6], 40, at("hubs", 0.27), at("hubs", 0.86)),
    ...stop([-0.9, 2.6, -1.4], [-0.92, 2.62, -1.6], [1.7, 2.3, -10.6], 46, at("answer", 0.36), at("answer", 0.94)),
  ],
  // Where the pool of light in the haze lies: behind what each view is of.
  pool: [[at("hero", 0.7), [3.5, 4, -40]], [at("edge", 0.34), [30, 6, -25]], [at("edge", 0.74), [30, 6, -25]], [at("hubs", 0.24), [24, 6, -46]], [at("answer", 0.4), [20, 6, -46]]],
  // How far along its route the message is: [moment, share of the way to the hub; past 1 it is in the boughs].
  message: [[at("hero", 0), 0.13], [at("hero", 0.64), 0.155], [at("edge", 0.1), 0.4], [at("edge", 0.34), 0.475], [at("edge", 0.7), 0.52], [at("hubs", 0.06), 0.88], [at("hubs", 0.3), 1], [at("hubs", 0.7), 1.24], [at("answer", 0.5), 1.4]],
  daylight: [[0, 0], [at("hubs", 0.28), 0], [at("hubs", 0.36), 1]],
  lens: {
    // On the message while it runs, and on the hub from the moment that comes into view.
    focus: [
      [at("hero", 0.64), [1.85, 1.8, 4.85]], [at("hero", 0.8), [1.83, 2.8, 3.6]], [at("edge", 0), [1.74, 2.5, 1.6]], [at("edge", 0.16), [1.64, 2.1, 0.2]], [at("edge", 0.34), [1.6, 1.85, -1]], [at("edge", 0.7), [1.6, 1.85, -1]],
      [at("edge", 0.8), [1.65, 1.45, -3.6]], [at("edge", 0.96), [1.75, 2.35, -10.15]], [at("hubs", 0.86), [1.75, 2.35, -10.15]], [at("answer", 0.36), [1.75, 3.35, -10.2]],
    ],
    blur: [[0, 0.7], [at("edge", 0.34), 0.9], [at("hubs", 0.8), 0.8]],
  },
  labels: [
    { id: "drum", title: "a lighthouse lens", anchor: inHub(0.33, -0.05, 0.31), from: at("hubs", 0.5), to: at("hubs", 0.86), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
