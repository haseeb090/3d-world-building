import { DRESS } from "../world/world.js"
import { k, stop, timeline } from "./rig.js"

// The home journey: down a black hall hung with silk. The rows draw aside as the visitor comes to
// them; one length is seen close to; and at the end stands a dress cut from the crimson.
const beats = [
  { key: "hero", chapter: "hall" },
  { key: "part", chapter: "part" },
  { key: "close", chapter: "cloth" },
  { key: "dress", chapter: "dress" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "hall", label: "Hall" },
    { id: "part", label: "Walk" },
    { id: "cloth", label: "Cloth" },
    { id: "dress", label: "Dress" },
  ],
  sides: { hero: "center", part: "center", close: "center", dress: "left" },
  cue: "hero",
  cueText: "scroll to walk in",
  camera: [
    ...stop([0, 1.35, 16.6], [0, 1.35, 15.4], [0, 2.6, -2], 52, at("hero", 0), at("hero", 0.7)),
    ...stop([0, 1.35, 3.7], [0, 1.35, 2.6], [0, 1.85, -2], 54, at("part", 0.2), at("part", 0.7)),
    // The cloth fills the picture from edge to edge, and still does as the camera comes up to eye
    // height behind it: when it is drawn off the dress, the whole of the dress is there.
    ...stop([-3.1, 0.66, -11.02], [-3.08, 0.62, -11.0], [-3.1, 0.56, -11.5], 34, at("close", 0.08), at("close", 0.2)),
    ...stop([-3.06, 0.36, -10.25], [-3.0, 0.32, -10.1], [-3.06, 0.117, -11.5], 36, at("close", 0.46), at("close", 0.85)),
    k(at("close", 0.98), [-2.5, 0.9, -10.72], [-2.0, 0.83, -16.5], 34),
    ...stop([-0.3, 1.3, -12.2], [-0.26, 1.28, -12.32], [-0.36, 0.76, DRESS[2]], 30, at("dress", 0.3), at("dress", 0.62)),
    ...stop([-0.24, 1.26, -12.36], [-0.23, 1.25, -12.4], [-0.32, 0.73, DRESS[2]], 30, at("dress", 0.86), at("dress", 0.98)),
  ],
  cameraPortrait: [
    ...stop([0, 1.5, 20.4], [0, 1.5, 19.0], [0, 0.55, -2], 62, at("hero", 0), at("hero", 0.7)),
    ...stop([0, 1.5, 6.2], [0, 1.5, 5.0], [0, 0.9, -8], 52, at("part", 0.2), at("part", 0.7)),
    ...stop([-2.95, 0.62, -10.7], [-2.8, 0.64, -10.42], [-2.95, 0.2, -11.5], 44, at("close", 0.25), at("close", 0.8)),
    k(at("close", 0.98), [-2.5, 1.1, -10.85], [0.1, 0.62, -16.5], 44), // (turned to it already)
    ...stop([0.4, 1.4, -10.45], [0.4, 1.38, -10.6], [0.52, 0.28, DRESS[2]], 44, at("dress", 0.3), at("dress", 0.62)),
    ...stop([0.4, 1.4, -10.5], [0.4, 1.4, -10.45], [0.5, 0.0, DRESS[2]], 44, at("dress", 0.86), at("dress", 0.98)),
  ],
  daylight: [[0, 0]],
  lens: {
    focus: [[at("part", 0.25), [0, 1.8, -2]], [at("part", 0.55), DRESS], [at("part", 0.75), DRESS], [at("close", 0.06), [-3.06, 0.5, -11.5]], [at("close", 0.85), [-3.06, 0.5, -11.5]], [at("dress", 0.04), DRESS]],
    blur: [[at("hero", 0), 0.5], [at("part", 0.25), 0.6], [at("part", 0.55), 0.35], [at("part", 0.75), 0.35], [at("close", 0.06), 1.2], [at("close", 0.85), 1.2], [at("dress", 0.3), 1]],
  },
  labels: [
    { id: "hem", title: "the hem comes last", detail: "it follows its rail a moment late", anchor: [-2.72, 0.01, -11.45], from: at("close", 0.47), to: at("close", 0.98), side: "below", kind: "lead", loose: true, wide: true },
  ],
  parallax: 0.14,
  poses: {
    first: [[at("hero", 0.3), { drawn: 0, lit: 0.75 }], [at("part", 0), { drawn: 1 }]],
    second: [[at("hero", 0.5), { drawn: 0, lit: 1.1 }], [at("part", 0.15), { drawn: 1 }]],
    // The crimson hides the rest of the hall, and the light comes up behind it as it goes.
    third: [[at("part", 0.14), { drawn: 0, lit: 1 }], [at("part", 0.5), { drawn: 1, lit: 0.95 }]],
    fourth: [[at("part", 0.12), { drawn: 0, lit: 0 }], [at("part", 0.42), { lit: 1 }], [at("part", 0.6), { drawn: 0 }], [at("close", 0.05), { drawn: 1 }]],
    fifth: [[at("part", 0.8), { drawn: 0, lit: 0 }], [at("close", 0.1), { drawn: 0.45, lit: 0.95, band: 2.4 }], [at("close", 0.85), { drawn: 0.45, band: -1.2 }], [at("close", 0.96), { drawn: 0.45 }], [at("dress", 0.22), { drawn: 1 }]],
    last: [[at("part", 0.12), { drawn: 0, lit: 0 }], [at("part", 0.45), { lit: 1 }], [at("part", 0.8), { lit: 1 }], [at("close", 0.2), { lit: 0.7 }]],
    sixth: [[at("part", 0.5), { drawn: 0.5, lit: 0 }], [at("part", 0.8), { lit: 0.5 }], [at("part", 0.95), { lit: 0.5 }], [at("close", 0.08), { lit: 0 }], [at("close", 0.85), { lit: 0 }], [at("dress", 0.15), { lit: 0.5 }]],
    table: [[0, { lit: 0 }]],
    gown: [[at("part", 0.12), { lit: 0, turn: -1.3 }], [at("part", 0.45), { lit: 0.3 }], [at("close", 0.1), { lit: 0.9, turn: -1.3 }], [at("dress", 0.3), { lit: 1, turn: -1.05 }], [at("dress", 0.98), { turn: -0.5 }]],
  },
}

export const JOURNEYS = [HOME]
