import { BENCH, EVERYTHING } from "../world/world.js"
import { rail, timeline } from "./rig.js"

const beats = [
  { key: "intro", chapter: "structure" },
  { key: "more", chapter: "care" },
]
const at = timeline(beats)
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const stop = (from, to, target, lens, first, last) => {
  const view = toward(from, target)
  return [rail(first, from, view, lens), rail(last, to, view, lens)]
}

export const ABOUT = {
  id: "about",
  beats,
  chapters: [
    { id: "structure", label: "Structure" },
    { id: "care", label: "Care" },
  ],
  camera: [
    ...stop([5.8, 4.7, 9], [5.6, 4.7, 6.5], [-1.2, 5.3, -8], 50, at("intro", 0), at("intro", 0.85)),
    ...stop([6.0, 2.4, -17], [5.7, 2.4, -19], [BENCH.x + 0.2, 1.4, BENCH.z], 56, at("more", 0.25), at("more", 0.9)),
  ],
  cameraPortrait: [
    ...stop([0.3, 5.2, 10], [0.3, 5.2, 7], [0, 5.3, -8], 61, at("intro", 0), at("intro", 0.85)),
    ...stop([0.8, 3.5, -17], [0.8, 3.5, -19], [BENCH.x, 1.3, BENCH.z], 62, at("more", 0.25), at("more", 0.9)),
  ],
  daylight: [[0, 0.88]],
  world: () => EVERYTHING,
  labels: [
    { id: "roof", title: "a room with sky", detail: "the roof is a view, not a ceiling", anchor: [0, 9.8, -2], from: at("intro", 0.12), to: at("intro", 0.95), side: "left", kind: "lead" },
    { id: "care", title: "made for tending", anchor: [BENCH.x, 1.25, BENCH.z], from: at("more", 0.15), to: at("more", 1), side: "right", kind: "lead" },
  ],
}
export const JOURNEYS = [ABOUT]
