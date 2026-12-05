import { EVERYTHING, MERIDIAN } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// The second page: the room beyond the doorway, with one long work under a skylight of its own.
// It is reached by walking through the door (the home page's `leave`), and left by a wipe.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

const inside = [-1.5, 1.6, -11.0]
const closer = [-2.0, 1.55, -12.0]
const WORK = MERIDIAN.at
const ROOM = toward(inside, [WORK[0] - 1.6, 1.7, WORK[2]])
// Held left of the work so it sits clear of the page's own picture of it.
const LONG = toward(closer, [WORK[0] - 2.2, 1.6, WORK[2]])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), inside, ROOM, 54),
    rail(at("intro", 0.8), [inside[0] + 0.15, inside[1], inside[2] - 0.3], ROOM, 54),
    rail(at("more", 0.3), closer, LONG, 50),
    rail(at("more", 0.9), [closer[0] + 0.3, closer[1], closer[2] - 0.15], LONG, 50), // across more than in, so the bench stays whole
  ],
  cameraPortrait: [
    rail(at("intro", 0), [0, 1.6, -10.8], toward([0, 1.6, -10.8], [0, 0.2, WORK[2]]), 58),
    rail(at("intro", 0.8), [0, 1.6, -11.1], toward([0, 1.6, -10.8], [0, 0.2, WORK[2]]), 58),
    rail(at("more", 0.3), [0, 1.5, -12.6], toward([0, 1.5, -12.6], [0, 0.4, WORK[2]]), 58),
    rail(at("more", 0.9), [0, 1.5, -12.9], toward([0, 1.5, -12.6], [0, 0.4, WORK[2]]), 58),
  ],
  daylight: [[0, 1]],
  world: () => EVERYTHING,
  lens: { focus: [[0, WORK]], blur: [[at("intro", 0.6), 0], [at("more", 0.3), 0.4]] },
  // Back to the hall under a wipe in the theme's colours.
  leave: { by: "wipe" },
  labels: [
    { id: "long", title: "one long work", detail: "four metres of it, and a skylight of its own", anchor: [WORK[0] + 1.2, WORK[1] + 1.05, WORK[2]], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
