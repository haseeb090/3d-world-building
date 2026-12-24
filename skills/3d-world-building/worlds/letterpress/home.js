import { HIGH } from "../world/type.js"
import { DRUM, ROLLER, SLAB } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// The home journey: one poster printed by hand. Over the locked forme, the brayer's two passes, the
// sheet laid down and rolled, and the peel. The camera holds a view at each stop, always from the
// reader's side; what moves is the press.
const beats = [
  { key: "hero", chapter: "forme" },
  { key: "ink", chapter: "ink" },
  { key: "pull", chapter: "pull" },
  { key: "print", chapter: "print" },
]
const at = timeline(beats)
// A stop: the camera drifts from one place to another looking the one way.
const hold = (from, to, yaw, pitch, fov, t0, t1) => [rail(t0, from, bearing(yaw, pitch), fov), rail(t1, to, bearing(yaw, pitch), fov)]

// What rolls turns by as much as it goes on.
// The brayer goes across the bed, its handle behind it: from the slab where it is charged, over the
// far half of the forme, back through the air, over the near half, and home. [t, x, metres off the
// type, z, how far the handle is tipped, ease, how far round it is turned]
const [FAR, NEAR] = [-0.55, 0.95]
const [START, END] = [-1.78, 1.74]
const PASS = [[at("ink", 0.2), at("ink", 0.6)], [at("ink", 0.7), at("ink", 0.86)]]
const SLAB_UP = SLAB.at[1] - HIGH
const AWAY = 0.7
const BRAYER = [
  [0, -4.5, SLAB_UP, -3.7, 0.12, "smooth", AWAY],
  [at("hero", 0.75), -4.5, SLAB_UP, -3.7, 0.12, "smooth", AWAY],
  [at("ink", 0.12), -2.6, 0.6, -0.9, -0.1],
  [PASS[0][0], START, 0, FAR, 0],
  [PASS[0][1], END, 0, FAR, 0, "linear"],
  [at("ink", 0.63), 1.3, 0.5, -0.1, -0.1],
  [at("ink", 0.68), -1.9, 0.4, NEAR, -0.1],
  [PASS[1][0], START, 0, NEAR, 0],
  [PASS[1][1], END, 0, NEAR, 0, "linear"],
  [at("ink", 0.89), 1.5, 0.6, NEAR, -0.1],
  [at("ink", 0.97), -2.4, 1.3, -1.6, -0.1],
  [at("pull", 0.05), -4.5, SLAB_UP, -3.7, 0.12, "smooth", AWAY],
]
const brayer = (tipped) => BRAYER.map(([t, x, up, z, tip, ease, away = 0]) => [t, { at: [x, HIGH + ROLLER.radius + 0.004 + up, z], turn: [tipped ? tip : -x / ROLLER.radius, -Math.PI / 2 - away, 0] }, ease])

// The cylinder waits out of sight on the reader's end of the rails, and goes by once.
const CYLINDER = [[0, 9.4], [at("pull", 0.18), 9.4], [at("pull", 0.3), 4.6, "in"], [at("pull", 0.68), -4.6, "linear"], [at("pull", 0.8), -5.4, "out"]]
const LIFTED = 5.35 // metres: all of the sheet, and the curl under it
const HELD = 4.2 // and all but its foot, which the ink still holds

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "forme", label: "Forme" },
    { id: "ink", label: "Ink" },
    { id: "pull", label: "Pull" },
    { id: "print", label: "Print" },
  ],
  sides: { hero: "right", ink: "right", pull: "right", print: "right" },
  cue: "hero",
  cueText: "scroll to print it",
  words: { print: [0, 1] }, // they come with the first corner of the peel, not after it
  camera: [
    ...hold([2.3, 1.18, 3.35], [2.22, 1.14, 3.18], -22.5, -17, 38, at("hero", 0), at("hero", 0.8)),
    ...hold([2.52, 2.24, 4.2], [2.48, 2.18, 4.05], -20, -23, 37, at("ink", 0.2), at("ink", 0.85)),
    // (from well back, so that the cylinder comes by at a distance, and then in after it)
    ...hold([5.6, 4.03, 9.06], [5.5, 3.95, 8.8], -21, -17, 40, at("pull", 0.1), at("pull", 0.27)),
    ...hold([4.5, 3.09, 6.2], [4.38, 2.99, 5.92], -21, -17, 40, at("pull", 0.5), at("pull", 0.85)),
    rail(at("print", 0.1), [4.1, 3.3, 7.0], bearing(-17, -14), 40),
    ...hold([3.1, 3.0, 7.1], [2.95, 2.96, 6.6], -10, -7, 39, at("print", 0.4), at("print", 0.95)),
  ],
  // A phone: the copy has the foot of the screen, and what is printed the rest.
  cameraPortrait: [
    ...hold([1.35, 4.89, 6.75], [1.31, 4.78, 6.6], -12, -45.3, 44, at("hero", 0), at("hero", 0.8)),
    ...hold([1.4, 4.1, 6.05], [1.36, 4.0, 5.9], -14, -38, 44, at("ink", 0.2), at("ink", 0.85)),
    ...hold([4.49, 4.37, 8.02], [4.4, 4.27, 7.83], -24, -30, 44, at("pull", 0.2), at("pull", 0.85)),
    rail(at("print", 0.18), [4, 4.6, 8.9], bearing(-20, -34), 44),
    ...hold([2.6, 4.3, 13.4], [2.55, 4.26, 13.1], -10, -19.4, 44, at("print", 0.44), at("print", 0.95)),
  ],
  daylight: [[0, 0]],
  lens: { focus: [[0, [0, 0.19, 1.0]], [at("pull", 1), [0, 0.3, 0.6]], [at("print", 0.4), [0, 2, -1.9]]], blur: [[0, 0.8]] },
  poses: {
    roller: brayer(false),
    brayer: brayer(true),
    cylinder: CYLINDER.map(([t, z, ease]) => [t, { at: [0, HIGH + DRUM.radius, z], turn: [z / DRUM.radius, 0, 0] }, ease]),
    carriage: CYLINDER.map(([t, z, ease]) => [t, { at: [0, HIGH + DRUM.radius, z] }, ease]),
  },
  // What the press does to the paper and the ink (world/Press.js).
  press: {
    ink: [
      [PASS[0][0], { far: START, near: START, wet: 1 }],
      [PASS[0][1], { far: END }, "linear"],
      [PASS[1][0], { near: START }],
      [PASS[1][1], { near: END }, "linear"],
      [at("pull", 0.3), { wet: 1 }],
      [at("pull", 0.7), { wet: 0.25 }],
    ],
    light: [[0, { key: 2.2 }], [at("ink", 0.9), { key: 2.1 }], [at("pull", 0.3), { key: 1.5 }], [at("print", 0.05), { key: 1.3 }], [at("print", 0.4), { key: 1 }]],
    pressed: CYLINDER.map(([t, z, ease]) => [t, { z }, ease]),
    sheet: [
      [at("ink", 0.92), { shown: 0, lift: LIFTED, aim: 0, bend: 1.6, round: 0.5, bow: 0.03, at: [0, 6, 0], printed: 0 }],
      [at("ink", 0.96), { shown: 1 }],
      [at("pull", 0.1), { at: [0, 0, 0] }, "out"],
      [at("pull", 0.27), { lift: 0, bend: 1.1, round: 0.9 }],
      [at("pull", 0.28), { printed: 1 }],
      [at("print", 0.02), { lift: 0, aim: 0.75, bend: 2.3, round: 0.36, bow: 0 }],
      [at("print", 0.22), { lift: 2.7, aim: 0.5, bend: 2.1, round: 0.42, bow: 0.02 }, "in"],
      [at("print", 0.38), { lift: 4.05, aim: 0.06, bend: 1.76, round: 0.32, bow: 0.03 }, "linear"],
      [at("print", 0.48), { lift: HELD, aim: 0, bend: 1.64, round: 0.28, bow: 0.02 }, "out"],
      [at("print", 0.98), { lift: HELD + 0.05, bend: 1.6 }, "linear"],
    ],
  },
}

export const JOURNEYS = [HOME]
