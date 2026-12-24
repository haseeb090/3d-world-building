import { k, stop, timeline } from "./rig.js"
import { poseTrack } from "../world/pose.js"

// The home journey: the bicycle stands side on before its wall; it comes apart in the air and flies
// together again; it is chosen; and it is wheeled along the pavement to the sea wall.
const beats = [
  { key: "hero", chapter: "whole" },
  { key: "apart", chapter: "apart" },
  { key: "order", chapter: "order" },
  { key: "road", chapter: "road" },
]
const at = timeline(beats)

// Its way along the pavement, from where it was chosen to the sea wall: `u` 0 to 1. A bicycle goes
// where it points, so its heading is worked out from the path.
const [FROM, TO] = [[-0.06, 0.46], [3.78, -0.226]]
export function road(u) {
  const long = TO[0] - FROM[0]
  return {
    at: [FROM[0] + long * u, 0, FROM[1] + (TO[1] - FROM[1]) * u * u * (3 - 2 * u)],
    yaw: Math.atan2((FROM[1] - TO[1]) * 6 * u * (1 - u), long),
  }
}
const track = poseTrack([
  [at("hero", 0.55), { out: 0, apart: 0, own: 0, yaw: 0, gone: 0, lean: 0 }],
  [at("apart", 0.22), { apart: 1 }],
  [at("apart", 0.52), { apart: 1, out: 0 }],
  [at("order", 0.12), { apart: 0, out: 1 }],
  [at("order", 0.3), { own: 1 }],
  [at("order", 0.72), { own: 1 }],
  [at("order", 0.86), { own: 0, gone: 0 }],
  [at("road", 0.34), { gone: 1, lean: 0 }],
  [at("road", 0.46), { lean: -0.165 }],
])
function bike(t) {
  const { out, apart, own, gone, lean } = track(t)
  const pose = gone > 0 ? road(gone) : { at: [FROM[0] * out, 0, FROM[1] * out], yaw: 0 }
  return { ...pose, apart, own, lean, pedalled: 0 }
}
const shadow = poseTrack([
  [at("hero", 0.4), { at: [0.12, 0.5, -0.2, 1.72] }],
  [at("apart", 0.3), { at: [0.16, 0.62, -0.2, 2.15] }],
  [at("apart", 0.6), { at: [0.16, 0.62, -0.2, 2.15] }],
  [at("order", 0.2), { at: [0.3, 0.5, -0.1, 1.8] }],
  [at("order", 0.8), { at: [0.3, 0.5, -0.1, 1.8] }],
  [at("road", 0.4), { at: [3.9, 0.6, -0.4, 1.8] }],
])

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "whole", label: "Whole" },
    { id: "apart", label: "Apart" },
    { id: "order", label: "Yours" },
    { id: "road", label: "Away" },
  ],
  cue: "hero",
  cueText: "scroll to take it apart",
  sides: { hero: "left", apart: "left", order: "left", road: "left" },
  camera: [
    ...stop([0.1, 0.84, 3.86], [0.1, 0.84, 3.84], [0.1, 0.405, 0], 23.5, at("hero", 0), at("hero", 0.3)),
    // With no words to leave room for, the picture is the bicycle's alone: nearer, and in the middle.
    k(at("hero", 0.6), [0.1, 0.86, 3.5], [0.1, 0.5, 0], 23.5),
    ...stop([0.12, 0.95, 4.46], [0.12, 0.95, 4.36], [0.12, 0.68, 0], 24.5, at("apart", 0.22), at("apart", 0.6)),
    k(at("apart", 0.84), [0.5, 0.94, 4.05], [0.06, 0.53, 0.1], 24),
    ...stop([1.72, 1.0, 4.1], [1.68, 1.0, 4.04], [-0.13, 0.47, 0.46], 24, at("order", 0.3), at("order", 0.74)),
    k(at("road", 0.08), [2.5, 1.02, 3.75], [1.85, 0.54, 0.15], 24),
    ...stop([3.27, 1.22, 4.4], [3.27, 1.22, 4.3], [3.27, 0.43, 0], 24.5, at("road", 0.36), at("road", 0.9)),
  ],
  // A tall window sees it from nearer its front wheel, high in the picture, with the pavement under it
  // for the words.
  cameraPortrait: [
    ...stop([3.04, 1.02, 3.32], [3.02, 1.02, 3.3], [0.255, 0.15, 0.1], 36, at("hero", 0), at("hero", 0.3)),
    k(at("hero", 0.6), [2.84, 1.1, 3.85], [0.2, 0.52, 0.05], 36),
    ...stop([0.3, 1.4, 6.3], [0.3, 1.4, 6.2], [0.02, 0.54, 0], 34, at("apart", 0.22), at("apart", 0.6)),
    k(at("apart", 0.84), [2.44, 1.28, 5.4], [0.01, 0.76, 0.1], 35),
    ...stop([3.03, 1.13, 3.77], [2.99, 1.13, 3.73], [0.105, 0.03, 0.475], 36, at("order", 0.3), at("order", 0.74)),
    k(at("order", 0.88), [3.06, 1.17, 3.83], [0.12, 0.54, 0.46], 36),
    k(at("road", 0.1), [4.9, 1.4, 4.75], [1.93, 0.64, 0.1], 36),
    k(at("road", 0.22), [5.95, 1.55, 4.4], [3.36, 0.42, -0.15], 36),
    ...stop([6.24, 1.7, 4.3], [6.2, 1.7, 4.26], [3.935, -0.06, -0.25], 36, at("road", 0.36), at("road", 0.9)),
  ],
  daylight: [[0, 0], [at("order", 0.8), 0], [at("road", 0.4), 1]],
  // It is all sharp but the far shore, and the wall a little soft behind it at the end.
  lens: { focus: [[0, [0, 0.5, 0.05]], [at("order", 0.9), [0, 0.5, 0.05]], [at("road", 0.4), [3.7, 0.5, -0.2]]], blur: [[0, 0], [at("order", 0.9), 0], [at("road", 0.4), 0.4]] },
  bike,
  shadow: (t) => shadow(t).at,
}

export const JOURNEYS = [HOME]
