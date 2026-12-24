import { DARK_ROOM, DOOR, EVERYTHING, FIELD } from "../world/world.js"
import { k, stop, timeline } from "./rig.js"

const beats = [
  { key: "intro", chapter: "dark" },
  { key: "more", chapter: "dark" },
]
const at = timeline(beats)
const [x, y, z] = FIELD.at
const [near, far] = DARK_ROOM.x
const out = [near - 1, 1.6, DOOR.at]
// Facing the field, the day behind is as faint as it is to an eye used to the dark; turned round to
// the door, it is day. Each of the two is a pair of the theme's lights that differ only in what no one
// sees, the ground outside: going from one to the other and back has the light in the room worked out
// again as its colour changes (world/Works.js).
const hour = [[at("intro", 0.85), 0], [at("more", 0.3), 0.2]]

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "dark", label: "Dark room" }],
  camera: [
    ...stop([near + 1, 1.5, 3.6], [near + 1.3, 1.5, 3.45], [x, y - 0.55, z - 2.1], 42, at("intro", 0), at("intro", 0.85)),
    ...stop([near + 5.7, 1.55, -0.1], [near + 5.85, 1.55, -0.15], [near, 1.74, 1.95], 44, at("more", 0.3), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([near + 0.9, 1.5, -0.9], [near + 1.2, 1.5, -0.9], [x, 0.98, -0.9], 60, at("intro", 0), at("intro", 0.85)),
    // Round the end of the bench, by the wall the light lies along.
    k(at("intro", 0.98), [near + 4.4, 1.52, -2.7], [far, 1.3, -4.9], 60),
    k(at("more", 0.12), [far - 1.3, 1.54, -2.9], [far - 4.6, 1, -5.9], 63),
    ...stop([far - 0.5, 1.55, -0.1], [far - 0.4, 1.55, -0.12], [near, -1.2, 0.1], 70, at("more", 0.3), at("more", 0.95)),
  ],
  daylight: hour,
  relit: (tick) => {
    hour.forEach((key, one) => (key[1] = one * 0.2 + tick * 0.02))
  },
  world: () => EVERYTHING,
  // Out by the door once one has turned round to it (world/Works.js).
  leave: { by: "push", toward: out, door: out, seen: (t) => t > at("more", 0.2) },
}

export const JOURNEYS = [ABOUT]
