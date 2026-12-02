import { EVERYTHING } from "../world/world.js"
import { rail, timeline } from "./rig.js"

function stop(at, key, start, finish, focus, lens, first = 0.18) {
  const bearing = focus.map((value, i) => value - start[i])
  return [rail(at(key, first), start, bearing, lens), rail(at(key, 0.87), finish, bearing, lens)]
}

const beats = [
  { key: "intro", chapter: "river" },
  { key: "more", chapter: "line" },
]
const at = timeline(beats)
export const ABOUT = {
  id: "about",
  beats,
  chapters: [
    { id: "river", label: "River" },
    { id: "line", label: "Line" },
  ],
  world: () => EVERYTHING,
  daylight: [[0, 0.73]],
  sunSpin: () => 1.45,
  camera: [...stop(at, "intro", [65, 8, -22], [62, 8, -24], [0, 23, -7], 52, 0), ...stop(at, "more", [68, 61, -83], [65, 60, -81], [0, 35, -7], 49)],
  cameraPortrait: [
    ...stop(at, "intro", [83, 13, -30], [79, 13, -31], [0, 21, -18], 61, 0),
    ...stop(at, "more", [63, 61, -91], [60, 60, -89], [0, 33, -25], 58),
  ],
  labels: [
    { id: "river", title: "the river bend", anchor: [6.5, -7, -17], from: at("intro", 0.23), to: at("intro", 0.9), side: "right", kind: "lead" },
    { id: "line", title: "five stone arches", anchor: [3.7, 39.9, -18], from: at("more", 0.23), to: at("more", 0.9), side: "right", kind: "lead" },
  ],
}
export const JOURNEYS = [ABOUT]
