import { from } from "./home.js"
import { stop, timeline } from "./rig.js"

const beats = [
  { key: "intro", chapter: "band" },
  { key: "more", chapter: "claws" },
]
const at = timeline(beats)

// The ring rolled over in its cleft, so that its small stones run across the picture; then up out of it
// and on end, with the black let down behind it, seen from just under its head.
const ROLLED = { at: [0, 0.56, 0], turn: [0.6, -0.1, -0.5], open: 0 }
const [BAND, HEAD] = [[0.19, 1.36, 0.5], [0, 2.44, 0]]
const SMALL = [-0.21, 1.39, 0.55] // the middle of the row of small stones, as the ring lies then

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "band", label: "Band" },
    { id: "claws", label: "Claws" },
  ],
  sides: { intro: "center", more: "center" },
  camera: [
    ...stop(from(BAND, 3.45, 31, -0.16), from(BAND, 3.3, 31, -0.13), BAND, 24, at("intro", 0), at("intro", 0.8)),
    ...stop(from(HEAD, 4.45, -8), from(HEAD, 4.3, -8), HEAD, 24, at("more", 0.35), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop(from([0.36, 1, 0.5], 6.8, 31, -0.16), from([0.36, 1, 0.5], 6.5, 31, -0.13), [0.36, 1, 0.5], 30, at("intro", 0), at("intro", 0.8)),
    ...stop(from([0.03, 2.32, 0], 6.1, -5), from([0.03, 2.32, 0], 5.9, -5), [0.03, 2.32, 0], 30, at("more", 0.35), at("more", 0.95)), // the words stand within the ring
  ],
  daylight: [[0, 0]],
  world: () => 4,
  lens: { focus: [[0, SMALL], [at("intro", 0.9), SMALL], [at("more", 0.3), [0, 2.54, 0.3]]], blur: [[0, 1], [at("intro", 0.8), 1], [at("more", 0.25), 0]] },
  // It sets off after the camera, so that its stone stays in the picture all the way up, and is well
  // clear of the slate before that has gone dark: it would look bitten off.
  ring: [
    [at("intro", 0.9), ROLLED],
    [at("more", 0.35), { at: [0, 1.5, 0], turn: [0.1, 0.5, 0] }],
  ],
  cloth: [[at("intro", 0.9), { down: 0 }], [at("more", 0.17), { down: 1 }]],
}

export const JOURNEYS = [ABOUT]
