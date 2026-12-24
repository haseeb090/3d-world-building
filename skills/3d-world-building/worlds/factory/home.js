import { k, ramp, stop, timeline } from "./rig.js"

const beats = [
  { key: "hero", chapter: "light" },
  { key: "line", chapter: "line" },
  { key: "machines", chapter: "line" },
  { key: "dock", chapter: "dock" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "light", label: "First light" },
    { id: "line", label: "Line" },
    { id: "dock", label: "Dock" },
  ],
  camera: [
    ...stop([-1.3, 1.2, 7.0], [-1.3, 1.2, 6.6], [-0.9, 1.55, -8], 34, at("hero", 0), at("hero", 0.6)),
    ...stop([0.9, 3.15, 11.2], [0.9, 3.05, 10.1], [-0.72, 2.45, 1.32], 38, at("line", 0.15), at("line", 0.85)),
    ...stop([5.75, 1.55, 4.55], [5.6, 1.53, 4.35], [-2.2, 1.4, -1.55], 32, at("machines", 0.3), at("machines", 0.8)),
    // Round the head of the line, clear of the wires, and down the aisle beside it.
    k(at("machines", 0.95), [1.6, 2.7, 7.6], [-3.6, 2.1, 0], 38),
    k(at("dock", 0.05), [-4.7, 2.9, 1.6], [-5.6, 2.1, -16], 42),
    k(at("dock", 0.2), [-5.7, 2.2, -22], [-6.8, 1.9, -42], 41),
    ...stop([-5, 1.6, -46.2], [-5.05, 1.56, -48], [-8.99, 1.88, -55.37], 36, at("dock", 0.42), at("dock", 0.95)),
  ],
  // A tall window: each subject in the upper half, over its words, and the line seen down its middle.
  // Between the stops there are no words, so it looks up, and the hall fills it.
  cameraPortrait: [
    ...stop([-1.9, 1.15, 7.6], [-1.9, 1.15, 7.3], [1.24, -0.14, -1.81], 46, at("hero", 0), at("hero", 0.6)),
    k(at("hero", 0.86), [0.5, 2.15, 9.85], [2.2, 1.6, 0], 50),
    ...stop([3.2, 3.3, 12.7], [3.2, 3.22, 12], [3.2, 1.03, 2.96], 56, at("line", 0.15), at("line", 0.85)),
    k(at("machines", 0.07), [0.92, 2.42, 8.72], [3.42, 1.55, -0.96], 50),
    ...stop([-1.5, 1.6, 5.5], [-1.44, 1.59, 5.35], [3.5, -0.27, -2.95], 44, at("machines", 0.3), at("machines", 0.8)),
    k(at("dock", 0.05), [-4.7, 2.7, 1.6], [-5.6, 1.9, -12], 50),
    k(at("dock", 0.2), [-5.7, 2.2, -22], [-6.8, 1.4, -36], 50),
    ...stop([-5.4, 1.55, -48.2], [-5.42, 1.54, -48.9], [-7.89, -0.13, -57.74], 52, at("dock", 0.42), at("dock", 0.95)),
  ],
  daylight: [[0, 0], [at("line", 0.1), 0], [at("line", 0.5), 0.5], [at("machines", 0.9), 0.5], [at("dock", 0.4), 1]],
  // The sun comes from ahead on the left; by the time the dock is open it has gone round.
  sunSpin: (t) => ramp([[0, 4.52], [at("machines", 0.9), 4.52], [at("dock", 0.4), 3.3]], t),
  // How far the line has woken (world/Line.js).
  shift: {
    lamps: [[at("hero", 0.95), 19], [at("line", 0.42), -64]],
    crane: [[at("line", 0.12), -16.5], [at("line", 0.44), -60]],
    work: [[at("line", 0.2), 0], [at("line", 0.46), 9]],
    trolley: [[at("line", 0.3), -17], [at("line", 0.95), -34], [at("dock", 0), -45], [at("dock", 0.3), -57]],
    door: [[at("machines", 0.95), 0], [at("dock", 0.42), 1]],
  },
}

export const JOURNEYS = [HOME]
