import { AXIS, IRIS, POINTS, bladeTurn } from "../world/world.js"
import { apart, track } from "../world/moves.js"
import { stop, timeline } from "./rig.js"

// The home journey: the lens from the front, its iris opening as the page begins; over its shoulder
// while the rings turn; round and back while it draws apart, a beam of light going through; then
// face to face with it, whole again, as the iris shuts to a point.
const beats = [
  { key: "hero", chapter: "lens" },
  { key: "barrel", chapter: "barrel" },
  { key: "apart", chapter: "glass" },
  { key: "together", chapter: "yours" },
]
const at = timeline(beats)

// The hole the blades leave, moment by moment: every blade makes the same turn on its own pin.
const HOLE = [[at("hero", 0), 0.1], [at("hero", 0.5), 0.5], [at("together", 0.12), 0.5], [at("together", 0.6), 0.055]]
const blades = Object.fromEntries(Array.from({ length: IRIS.blades }, (_, blade) => [`blade${blade}`, HOLE.map(([t, radius]) => [t, { turn: [0, bladeTurn(radius), 0] }])]))

const poses = {
  ...blades,
  lens: track(apart(at("apart", 0), at("apart", 0.44)), apart(at("apart", 0.92), at("together", 0.28), 0, { from: 1 })),
  focus: [[at("hero", 0.9), { turn: [0, 0.5, 0] }], [at("barrel", 0.9), { turn: [0, -0.55, 0] }]],
  stops: [[at("barrel", 0.1), { turn: [0, 0.55, 0] }], [at("barrel", 0.75), { turn: [0, -0.33, 0] }]],
}

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "lens", label: "Lens" },
    { id: "barrel", label: "Barrel" },
    { id: "glass", label: "Glass" },
    { id: "yours", label: "Yours" },
  ],
  sides: { barrel: "right" },
  cue: "hero",
  cueText: "scroll to open it",
  camera: [
    ...stop([-2.7, 1.75, 4.9], [-2.5, 1.68, 4.5], [-0.95, 1.0, 0.2], 34, at("hero", 0), at("hero", 0.85)),
    ...stop([-1.66, 3.05, -2.95], [-1.56, 2.95, -2.8], [-0.97, 1.3, 0.05], 34, at("barrel", 0.3), at("barrel", 0.85)),
    ...stop([-4.6, 2.75, 9.3], [-4.5, 2.68, 9.0], [-1.0, 1.42, 1.0], 38, at("apart", 0.34), at("apart", 0.85)),
    ...stop([-0.5, 1.12, 5.7], [-0.5, 1.1, 5.3], [-0.72, 1.06, 0.9], 34, at("together", 0.32), at("together", 0.92)),
  ],
  // A phone sees the lens above the words, and stands further back while it is apart.
  cameraPortrait: [
    ...stop([-2.1, 2.2, 6.1], [-2.0, 2.1, 5.8], [-0.1, 0.35, 0], 40, at("hero", 0), at("hero", 0.85)),
    ...stop([-1.0, 4.1, -3.6], [-0.95, 4.0, -3.5], [0, 0.55, -0.35], 40, at("barrel", 0.3), at("barrel", 0.85)),
    ...stop([-4.6, 6.2, 13.4], [-4.5, 6.1, 13.1], [0, -0.7, 0.2], 40, at("apart", 0.34), at("apart", 0.85)),
    ...stop([-0.3, 1.5, 6.2], [-0.3, 1.45, 5.9], [0, 0.4, 0.9], 40, at("together", 0.32), at("together", 0.92)),
  ],
  // Not the hour but the beam: it comes up as the lens draws apart.
  daylight: [[0, 0], [at("apart", 0.2), 0], [at("apart", 0.45), 1], [at("apart", 0.9), 1], [at("together", 0.2), 0]],
  lens: {
    focus: [[at("hero", 0.8), [-0.2, 1.1, 1.0]], [at("barrel", 0.3), [0, AXIS[1] + 0.9, -0.2]], [at("barrel", 0.88), [0, AXIS[1] + 0.9, -0.2]], [at("apart", 0.34), [0, 1.2, 2.2]], [at("together", 0.32), [0, 1.1, 0.95]]],
    blur: [[0, 1.5], [at("barrel", 0.4), 1.5], [at("barrel", 0.88), 1.5], [at("apart", 0.34), 0.5], [at("together", 0.4), 1.3]],
  },
  poses,
  labels: [
    { id: "iris", title: "nine blades", anchor: POINTS.iris, from: at("apart", 0.5), to: at("apart", 0.88), side: "right", kind: "lead" },
    { id: "thread", title: "brass, sixteen threads", anchor: POINTS.thread, from: at("apart", 0.55), to: at("apart", 0.88), side: "left" },
  ],
}

export const JOURNEYS = [HOME]
