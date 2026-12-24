import { CLOUD, EVERYTHING, SHAPE } from "../world/world.js"
import { phoneStop, rail, timeline, toward } from "./rig.js"

// A second page: the earth at night, and then a photograph made of its own dust.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const GLOBE = [-1.3, 1.2, 9.4]
const FOREST = [-1.2, 0.2, 13.5]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Earth" }],
  camera: [
    rail(at("intro", 0), GLOBE, toward(GLOBE, [-2.1, 1.3, 0]), 42),
    rail(at("intro", 0.7), [-1.0, 1.1, 9.1], toward(GLOBE, [-2.1, 1.3, 0]), 42),
    rail(at("more", 0.4), FOREST, toward(FOREST, [-1.0, -0.4, 0]), 42),
    rail(at("more", 0.95), [-0.6, 0.1, 13.1], toward(FOREST, [-1.0, -0.4, 0]), 42),
  ],
  // On a phone the earth's middle stands a little to the right, and the forest is seen where the
  // light comes through it.
  cameraPortrait: [
    ...phoneStop([-0.5, 0, 0], 13.4, 0, 1.5, at("intro", 0), at("intro", 0.7), 46),
    ...phoneStop([2.3, 0, 0], 12.5, 0.14, 0.4, at("more", 0.4), at("more", 0.95), 46),
  ],
  poses: {
    [CLOUD.id]: [
      [at("intro", 0.6), { shape: SHAPE.globe, turn: [0.62, 0, -0.3], blur: 0.02, focus: -3 }],
      [at("more", 0.45), { shape: SHAPE.photo, turn: [0, 0, 0], focus: 0 }],
    ],
  },
  daylight: [[0, 0]],
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
