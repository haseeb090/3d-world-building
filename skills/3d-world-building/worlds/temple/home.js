import { GATE, HALL, PAGODA } from "../world/world.js"
import { k, ramp, stop, timeline } from "./rig.js"

// The home journey, on foot all the way: before the gate; through it, low over the wet stones,
// while the lanterns ahead come on; aside to the pond; and to the foot of the hall's steps.
const beats = [
  { key: "hero", chapter: "gate" },
  { key: "path", chapter: "path" },
  { key: "pond", chapter: "pond" },
  { key: "hall", chapter: "hall" },
]
const at = timeline(beats)

// When each lantern comes on, by its place in LANTERNS (world.js): two pairs burn as the page
// opens, and the rest light a few steps ahead of the visitor, the left of a pair before the right.
const ON = [
  ...[-1, -1, at("hero", 0.06), at("hero", 0.3), at("hero", 0.5), at("hero", 0.72), at("path", 0.28), at("path", 0.4), at("path", 0.52)].flatMap((t) => [t, t + 0.03]),
  at("path", 0.93), at("pond", 0.15), at("pond", 0.05), at("hall", 0.02), at("hall", 0.26),
]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "gate", label: "Gate" },
    { id: "path", label: "Path" },
    { id: "pond", label: "Pond" },
    { id: "hall", label: "Hall" },
  ],
  sides: { hero: "right", path: "right", pond: "right", hall: "right" },
  // (Once the near lantern has gone by, out of the picture behind them.)
  words: { path: [0.27, 0.87] },
  cue: "hero",
  cueText: "scroll to walk in",
  sunSpin: () => 3.42,
  lanterns: (index, t) => ramp([[ON[index], 0], [ON[index] + 0.08, 1]], t),
  camera: [
    ...stop([-0.5, 1.2, 9.5], [-0.45, 1.2, 7.9], [3.2, 2.3, GATE.z], 42, at("hero", 0), at("hero", 0.85)),
    // Squarely through the gate, the hall in the middle of it.
    k(at("path", 0.05), [0.1, 1.12, -8.4], [0.4, 2.1, -60], 44),
    ...stop([0.9, 1.0, -19.5], [0.9, 1.0, -21.2], [8.4, 2.6, -52], 42, at("path", 0.25), at("path", 0.85)),
    ...stop([-15.1, 1.25, -28.1], [-15.4, 1.2, -29.0], [PAGODA.x - 4, 5.8, PAGODA.z], 44, at("pond", 0.3), at("pond", 0.85)),
    ...stop([-2.3, 1.3, -51.5], [-2.0, 1.3, -53], [5.6, 5.0, HALL.z], 46, at("hall", 0.35), at("hall", 0.95)),
  ],
  // A phone sees an avenue: the gate, the path and the door each square ahead, above the words.
  cameraPortrait: [
    ...stop([0, 1.35, 12.5], [0, 1.3, 11], [0, -2.5, GATE.z], 62, at("hero", 0), at("hero", 0.85)),
    k(at("path", 0.05), [0.1, 1.12, -8.4], [0.2, -2, -60], 62),
    ...stop([-0.1, 1.05, -19.5], [-0.1, 1.05, -21.2], [0, -4.7, HALL.z], 62, at("path", 0.25), at("path", 0.85)),
    ...stop([-15.1, 1.25, -28.1], [-15.4, 1.2, -29.0], [PAGODA.x + 1.5, 6.6, PAGODA.z], 58, at("pond", 0.3), at("pond", 0.85)),
    ...stop([-1.2, 1.3, -49], [-1.1, 1.3, -50.6], [0, -0.2, HALL.z], 62, at("hall", 0.35), at("hall", 0.95)),
  ],
  daylight: [[0, 0]],
  // One a stop, each on how the thing is made, and all of them left of the words.
  labels: [
    { id: "lights", title: "the lights walk with you", detail: "a few, always at the nearest lanterns", anchor: [2.98, 0.25, -25.35], from: at("path", 0.3), to: at("path", 0.84), side: "right", kind: "lead" },
    { id: "stones", title: "eleven stones, three shapes", detail: "each turned and sized to be its own", anchor: [-18.74, 0.15, -32.45], from: at("pond", 0.34), to: at("pond", 0.84), side: "right", kind: "lead" },
    { id: "roof", title: "a roof from ten numbers", detail: "its width, its rise, its lift", anchor: [6.1, 11.1, HALL.z - 3], from: at("hall", 0.4), to: at("hall", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
