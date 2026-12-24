import { EVERYTHING, PLACES, RING } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// A second page: inside the lit shade, looking up through the pleats; then down out of it, under its
// edge, to see what holds it. It is the smallest complete journey: copy it, with its route and its
// page, to add one (README.md here has everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

const [x, y, z] = PLACES.stands
const inside = [x - 0.2, y + 0.02, z + 0.36]
const under = [x - 0.5, y - 0.45, z + 0.95]
const beside = [x - 0.88, 0.3, z + 1.3]
const up = [x - 0.16, y + 2.6, z - 0.2]
const ring = [x - 0.5, RING - 0.14, z + 0.05]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Inside" }],
  sides: { intro: "left" },
  words: { intro: [0, 0.12] },
  // It keeps still until the opening words have gone, then ducks out under the edge.
  camera: [
    rail(at("intro", 0), inside, toward(inside, up), 78),
    rail(at("intro", 0.6), [inside[0] - 0.01, inside[1] - 0.04, inside[2] + 0.02], toward(inside, up), 78),
    rail(at("intro", 0.88), under, toward(under, [x - 0.2, y + 1.3, z]), 64),
    rail(at("more", 0.2), beside, toward(beside, ring), 58),
    rail(at("more", 0.95), [beside[0] + 0.06, beside[1] + 0.03, beside[2] - 0.07], toward(beside, ring), 58),
  ],
  cameraPortrait: [
    rail(at("intro", 0), inside, toward(inside, up), 78),
    rail(at("intro", 0.6), [inside[0] - 0.01, inside[1] - 0.04, inside[2] + 0.02], toward(inside, up), 78),
    rail(at("intro", 0.88), under, toward(under, [x - 0.1, y + 0.7, z]), 74),
    rail(at("more", 0.2), beside, toward(beside, [x - 0.1, y - 0.12, z + 0.05]), 78),
    rail(at("more", 0.95), [beside[0] + 0.05, beside[1] + 0.03, beside[2] - 0.06], toward(beside, [x - 0.1, y - 0.12, z + 0.05]), 78),
  ],
  daylight: [[at("intro", 0.66), 1], [at("intro", 0.84), 0.9]],
  world: () => EVERYTHING,
  lens: { focus: [[at("intro", 0.6), [x, y + 2.2, z - 0.6]], [at("more", 0.2), [x - 0.3, RING, z + 0.5]]], blur: [[0, 0.3], [at("intro", 0.7), 0.3], [at("more", 0.2), 0]] },
  poses: { sheet: [[0, { pleat: 1, tip: 1, roll: 1, move: 1, lift: 0, turn: 0.62, curl: 0, lamp: 0.36 }], [at("intro", 0.62), {}], [at("more", 0.15), { lamp: 0.85 }]] },
}

export const JOURNEYS = [ABOUT]
