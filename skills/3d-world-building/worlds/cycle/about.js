import { stop, timeline } from "./rig.js"

// The second page goes up to the bicycle: the chain running over its teeth, then along the down tube
// to where the tubes meet at the head.
const beats = [
  { key: "intro", chapter: "drive" },
  { key: "joint", chapter: "joint" },
]
const at = timeline(beats)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [
    { id: "drive", label: "Drive" },
    { id: "joint", label: "Joint" },
  ],
  sides: { intro: "none", joint: "left" },
  cue: "intro",
  cueText: "scroll to look closer",
  camera: [
    ...stop([-0.02, 0.74, 1.2], [-0.02, 0.72, 1.16], [-0.14, 0.13, 0], 27, at("intro", 0), at("intro", 0.45)),
    ...stop([-0.04, 1.04, 0.92], [-0.02, 1.04, 0.88], [0.23, 0.815, 0], 21, at("joint", 0.4), at("joint", 0.9)),
  ],
  cameraPortrait: [
    ...stop([0.36, 0.8, 1.34], [0.34, 0.78, 1.3], [-0.1, 0.14, 0.04], 38, at("intro", 0), at("intro", 0.45)),
    ...stop([0.1, 1.1, 1.3], [0.12, 1.1, 1.26], [0.35, 0.93, 0], 38, at("joint", 0.4), at("joint", 0.9)),
  ],
  daylight: [[0, 0]],
  lens: { focus: [[0, [-0.1, 0.27, 0.05]], [at("intro", 0.45), [-0.1, 0.27, 0.05]], [at("joint", 0.36), [0.37, 0.78, 0]]], blur: [[0, 0.7], [at("joint", 0.36), 0.9]] },
  // It is pedalled backward, slowly: the chain runs, and the wheel stands still on its ratchet.
  bike: (t, seconds) => ({ at: [0, 0, 0], yaw: 0, lean: 0, apart: 0, pedalled: -t * 0.9 - seconds * 0.05 }),
  shadow: () => [0.15, 0.45, -0.1, 1.3],
}

export const JOURNEYS = [ABOUT]
