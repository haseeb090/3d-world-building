import { BENCH, PALM, POOL } from "../world/world.js"
import { rail, timeline } from "./rig.js"

const beats = [
  { key: "hero", chapter: "arrive" },
  { key: "water", chapter: "grow" },
  { key: "propagate", chapter: "grow" },
  { key: "canopy", chapter: "canopy" },
]
const at = timeline(beats)
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const stop = (from, to, target, lens, first, last) => {
  const view = toward(from, target)
  return [rail(first, from, view, lens), rail(last, to, view, lens)]
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "arrive", label: "Arrive" },
    { id: "grow", label: "Grow" },
    { id: "canopy", label: "Canopy" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll through the glasshouse",
  camera: [
    ...stop([-1.3, 3.0, 23], [-1.3, 3.0, 18.5], [1.8, 4.4, -1], 50, at("hero", 0), at("hero", 0.85)),
    ...stop([-1.3, 2.5, -1], [-1.1, 2.5, -3.3], [POOL.x + 0.3, 0.8, POOL.z], 54, at("water", 0.25), at("water", 0.85)),
    ...stop([-6.2, 2.15, -14], [-6.0, 2.15, -16.2], [BENCH.x + 0.5, 1.4, BENCH.z], 55, at("propagate", 0.25), at("propagate", 0.85)),
    ...stop([-1.4, 3.0, -13], [-1.2, 3.0, -15], [PALM.x, 4.7, PALM.z], 50, at("canopy", 0.3), at("canopy", 0.9)),
  ],
  cameraPortrait: [
    ...stop([0, 3.4, 22], [0, 3.4, 18], [0, 4.5, -1], 60, at("hero", 0), at("hero", 0.85)),
    ...stop([0.4, 3.4, -1.5], [0.4, 3.4, -3.8], [POOL.x, 0.6, POOL.z], 62, at("water", 0.25), at("water", 0.85)),
    ...stop([-1.5, 3.2, -14], [-1.5, 3.2, -16], [BENCH.x, 1.2, BENCH.z], 62, at("propagate", 0.25), at("propagate", 0.85)),
    ...stop([0, 3.4, -13], [0.2, 3.4, -15], [PALM.x, 4.2, PALM.z], 60, at("canopy", 0.3), at("canopy", 0.9)),
  ],
  daylight: [[0, 0.7], [at("water", 0), 0.82], [at("canopy", 0.4), 0.94]],
  labels: [
    { id: "ribs", title: "an iron rhythm", detail: "one open bay, repeated", anchor: [0, 9.7, 7], from: at("hero", 0.2), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "lilies", title: "a pond inside", detail: "stone, water and nine lilies", anchor: [POOL.x, 0.8, POOL.z], from: at("water", 0.15), to: at("water", 0.98), side: "right", kind: "lead" },
    { id: "bench", title: "seed drawers and trays", anchor: [BENCH.x, 1.3, BENCH.z], from: at("propagate", 0.15), to: at("propagate", 0.98), side: "right", kind: "lead" },
    { id: "palm", title: "end under the canopy", anchor: [PALM.x, 6.8, PALM.z], from: at("canopy", 0.15), to: at("canopy", 1), side: "right", kind: "lead" },
  ],
}
export const JOURNEYS = [HOME]
