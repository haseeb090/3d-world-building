import { EVERYTHING, PROSCENIUM } from "../world/world.js"
import { rail, timeline } from "./rig.js"

const beats = [
  { key: "intro", chapter: "balcony" },
  { key: "more", chapter: "curtain" },
]
const at = timeline(beats)
function view(key, start, finish, focus, fov, first = 0.18) {
  const direction = focus.map((coordinate, i) => coordinate - start[i])
  return [rail(at(key, first), start, direction, fov), rail(at(key, 0.86), finish, direction, fov)]
}

export const ABOUT = {
  id: "about",
  beats,
  chapters: [
    { id: "balcony", label: "Balcony" },
    { id: "curtain", label: "Curtain" },
  ],
  camera: [
    ...view("intro", [2.45, 10.5, 8.1], [2.4, 10.45, 7.55], [-4.8, 3.95, -14.6], 56, 0),
    ...view("more", [4.85, 7.6, -3.5], [4.6, 7.65, -4.2], [1.0, 8.55, -17.5], 54),
  ],
  cameraPortrait: [
    ...view("intro", [3.3, 11.25, 8.2], [3.26, 11.2, 7.65], [0, 3.08, -14.0], 64, 0),
    ...view("more", [1.5, 7.35, -0.9], [1.4, 7.35, -1.5], [4.5, 7.3, -17.2], 65),
  ],
  daylight: [[0, 0.17]],
  world: () => EVERYTHING,
  labels: [
    {
      id: "aisle",
      title: "the floor steps down",
      anchor: [2.2, 1.38, -2.0],
      from: at("intro", 0.22),
      to: at("intro", 0.92),
      side: "right",
      kind: "lead",
    },
    { id: "fan", title: "a fan above the curtain", anchor: PROSCENIUM.at, from: at("more", 0.22), to: at("more", 0.96), side: "right", kind: "lead" },
  ],
}
export const JOURNEYS = [ABOUT]
