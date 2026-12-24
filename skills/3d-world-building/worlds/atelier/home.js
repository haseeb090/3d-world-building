import { FORM, TABLE } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The home journey: the pieces on the table, seen from above like a drawing; then the form, with the
// pieces closing round it; close to, while the seams are sewn; and the finished coat in the light of
// the window. The camera holds still while the copy is read: what moves is the cloth.
const beats = [
  { key: "hero", chapter: "cut" },
  { key: "rise", chapter: "cut" },
  { key: "stitch", chapter: "sewn" },
  { key: "finish", chapter: "worn" },
]
const at = timeline(beats)
const [x, , z] = FORM.at
const [tx, tz] = TABLE.lay

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "cut", label: "Cut" },
    { id: "sewn", label: "Sewn" },
    { id: "worn", label: "Worn" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to sew",
  camera: [
    ...stop([tx - 0.54, 3.68, tz + 0.63], [tx - 0.54, 3.62, tz + 0.61], [tx - 0.54, TABLE.top, tz + 0.01], 36, at("hero", 0), at("hero", 0.6)),
    ...stop([x - 0.2, 1.06, z + 3.3], [x - 0.2, 1.06, z + 3.22], [x - 0.53, 0.99, z], 36, at("rise", 0.3), at("rise", 0.85)),
    ...stop([x + 0.16, 1.27, z + 1.34], [x + 0.15, 1.26, z + 1.3], [x - 0.29, 1.13, z], 36, at("stitch", 0.3), at("stitch", 0.85)),
    ...stop([x - 0.2, 0.85, z + 3.06], [x - 0.2, 0.85, z + 2.98], [x - 0.5, 0.845, z], 34, at("finish", 0.35), at("finish", 0.95)),
  ],
  lens: {
    focus: [[at("hero", 0.6), [tx - 1, TABLE.top, tz]], [at("rise", 0.3), [x, 1, z + 0.2]], [at("stitch", 0.3), [x, 1.1, z + 0.14]], [at("finish", 0.3), [x, 1, z + 0.14]]],
    blur: [[at("hero", 0.6), 0.7], [at("rise", 0.3), 0.9], [at("stitch", 0.3), 0.8], [at("finish", 0.3), 1.1]],
  },
  cameraPortrait: [
    // (From the end of the table: the paper is under the words, the pieces beyond it, then the form.)
    ...stop([tx - 3.58, 2.56, tz + 0.11], [tx - 3.53, 2.54, tz + 0.11], [tx - 0.17, 0.8, tz], 52, at("hero", 0), at("hero", 0.6)),
    ...stop([x + 0.2, 1.4, z + 4.8], [x + 0.2, 1.4, z + 4.7], [x + 0.03, 0.52, z], 47, at("rise", 0.3), at("rise", 0.85)),
    ...stop([x + 0.2, 1.36, z + 1.76], [x + 0.2, 1.33, z + 1.71], [x, 0.94, z], 45, at("stitch", 0.3), at("stitch", 0.85)),
    // (It sinks a little at the end, where the words come up with the foot of the page.)
    ...stop([x + 0.2, 1.22, z + 3.7], [x + 0.2, 1.05, z + 3.62], [x, 0.46, z], 45, at("finish", 0.35), at("finish", 0.95)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => 1.86,
  labels: [],
}

export const JOURNEYS = [HOME]
