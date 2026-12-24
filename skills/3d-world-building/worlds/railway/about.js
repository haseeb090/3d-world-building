import { EVERYTHING, SUN_TURN } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

const beats = [
  { key: "intro", chapter: "river" },
  { key: "more", chapter: "far" },
]
const at = timeline(beats)
const RIVERSIDE = [[6, -63, 71], [0, -1, -22]]
const BEND = [[-60, -14, 124], [17, -15, -38]]
const TALL = [[[30, -52, 70], [-22, 9.5, -16]], [[-58, -14, 124], [6, -3, -20]]]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "river", label: "River" },
    { id: "far", label: "Bend" },
  ],
  sides: { intro: "center", more: "right" },
  camera: [
    rail(at("intro", 0), RIVERSIDE[0], toward(...RIVERSIDE), 56),
    rail(at("intro", 0.9), [5.4, -62.6, 69], toward(...RIVERSIDE), 56),
    rail(at("more", 0.35), BEND[0], toward(...BEND), 48),
    rail(at("more", 0.95), [-59, -14.4, 121], toward(...BEND), 48),
  ],
  cameraPortrait: [
    rail(at("intro", 0), TALL[0][0], toward(...TALL[0]), 64),
    rail(at("intro", 0.9), [29, -51.6, 68], toward(...TALL[0]), 64),
    rail(at("more", 0.35), TALL[1][0], toward(...TALL[1]), 56),
    rail(at("more", 0.95), [-57, -14.4, 121], toward(...TALL[1]), 56),
  ],
  nose: (t) => 82 + 10 * t,
  arrives: 40,
  shadows: () => 145,
  daylight: [[0, 0]],
  sunSpin: () => SUN_TURN,
  world: () => EVERYTHING,
}

export const JOURNEYS = [ABOUT]
