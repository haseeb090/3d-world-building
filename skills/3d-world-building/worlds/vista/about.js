import { ROOM } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const [x, y] = ROOM.at
const eye = (t, [right, up, back], yaw, pitch, fov) => rail(t, [x + right, y + up, back], bearing(yaw, pitch, 1.6), fov)

// The lake's four plates from the side, one behind another; then round to the ring they all face, from
// where they close into one photograph; then into it.
export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Taken apart" }],
  sides: { intro: "left", more: "left" },
  words: { intro: [0, 0.42], more: [0.48, 1] },
  sceneMoves: "ride",
  camera: [
    eye(0, [3.15, 0.44, 1.85], -56, -8, 40),
    eye(at("intro", 0.45), [3, 0.4, 1.95], -54.5, -7.5, 40),
    eye(at("intro", 0.8), [1.7, 0.2, 1.75], -38, -4, 46),
    eye(at("intro", 0.98), [0.5, 0.05, 1.05], -14, 1, 56),
    eye(at("more", 0.12), [0, 0, 0.42], 0, 3.5, 64),
    eye(at("more", 0.23), [0, 0, 0], 0, 4, 67),
    eye(at("more", 0.3), [0, 0, 0], 0, 4, 67),
    eye(at("more", 0.5), [0, 0, 0], 0, 12, 41),
    eye(at("more", 0.95), [0, 0, 0], 0, 12, 40),
  ],
  // A phone stands further off, and goes through the ring straight into the photograph.
  cameraPortrait: [
    eye(0, [3.6, 0.6, 3.2], -39.5, -3, 54),
    eye(at("intro", 0.45), [3.45, 0.55, 3.2], -38.5, -3, 54),
    eye(at("intro", 0.8), [1.6, 0.25, 2.6], -22, 0, 60),
    eye(at("intro", 0.98), [0.45, 0.06, 1.7], -8, 3, 72),
    eye(at("more", 0.14), [0, 0, 0.45], 0.4, 6, 64),
    eye(at("more", 0.32), [0, 0, 0], 0.4, 10.5, 47),
    eye(at("more", 0.95), [0, 0, 0], 0.4, 11.5, 45),
  ],
  // None of the four that are flown through.
  poses: Object.fromEntries(["lake", "gorge", "forest", "ridges"].map((id) => [id, [[0, { show: 0 }]]])),
  // Dark ink, once the photograph's sky fills the window.
  daylight: [[0, 1], [at("more", 0.38), 1], [at("more", 0.47), 0]],
  world: () => 3.9,
}

export const JOURNEYS = [ABOUT]
