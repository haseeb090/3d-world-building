import { phoneStop, stop, timeline } from "./rig.js"

const beats = ["hero", "choose", "wrap", "done"].map((key) => ({ key, chapter: key }))
const at = timeline(beats)
const smooth = (a, b, t) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [{ id: "hero", label: "Counter" }, { id: "choose", label: "Choose" }, { id: "wrap", label: "Wrap" }, { id: "done", label: "Water" }],
  sides: { hero: "left" },
  // The title stands at the head of the window: it goes before it would rise under the shop's name.
  words: { hero: [0, 0.1] },
  camera: [
    ...stop([1.9, 2.75, 7.9], [1.9, 2.7, 7.7], [2.0, 1.42, -0.4], 30, at("hero", 0), at("hero", 0.6)),
    ...stop([0.3, 2.6, 7.0], [0.3, 2.55, 6.85], [0.38, 1.34, 0.2], 30, at("choose", 0.35), at("choose", 0.8)),
    ...stop([0.0, 2.4, 6.3], [0.0, 2.35, 6.1], [-0.06, 1.3, 0.6], 30, at("wrap", 0.35), at("wrap", 0.75)),
    ...stop([10.24, 2.15, 6.6], [10.24, 2.1, 6.35], [10.24, 1.42, 0], 30, at("done", 0.35), at("done", 0.95)),
  ],
  // Upright, the flowers have the upper half and the words the lower.
  cameraPortrait: [
    ...phoneStop([3.4, 1.55, -0.6], 8.7, 0.36, 1.3, at("hero", 0), at("hero", 0.6)),
    ...phoneStop([0.3, 1.45, 0.75], 6.3, 0.42, 1.0, at("choose", 0.35), at("choose", 0.8)),
    ...phoneStop([0.3, 1.4, 0.75], 6.3, 0.3, 1.0, at("wrap", 0.35), at("wrap", 0.75)),
    ...phoneStop([10.9, 1.4, -0.1], 7.0, 0.29, 0.8, at("done", 0.35), at("done", 0.95)),
  ],
  // The hand's own sharpness: on the front row, on the bunch's foremost flowers (a full bunch reaches
  // half a metre nearer than its middle), on what it goes by, and on the vase.
  lens: {
    focus: [[0, [3.2, 1.4, -0.3]], [0.6, [3.2, 1.4, -0.3]], [1.3, [0.3, 1.7, 1.28]], [2.75, [0.3, 1.6, 1.25]], [2.92, [3.5, 1.4, -0.3]], [3.2, [7.7, 0.8, -0.3]], [3.35, [10.9, 1.5, 0.45]]],
    blur: [[0, 0.45], [1.3, 0.75], [2.75, 0.85], [2.92, 0.5], [3.2, 0.5], [3.35, 0.7]],
  },
  // By the window the sun has come round, and the room is dimmer for it.
  daylight: [[0, 0], [2.7, 0], [3.35, 1]],
  sunSpin: (t) => 1.95 + 0.75 * smooth(2.7, 3.35, t),
}
export const JOURNEYS = [HOME]
