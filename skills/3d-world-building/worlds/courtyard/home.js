import { BENCH, DOOR, GATE } from "../world/world.js"
import { hinge } from "../world/moves.js"
import PLAN from "../world/plan.cjs"
import { k, stop, timeline } from "./rig.js"

// The home journey: up the wet lane to the open gate, in under its roof, across the raked gravel
// to the bench, and round to the gate again. On foot and at eye height all the way, and always
// inside the place's walk box (world.js PLACES): the scan is never seen from behind.
const beats = [
  { key: "hero", chapter: "lane" },
  { key: "scan", chapter: "garden" },
  { key: "built", chapter: "garden" },
  { key: "gate", chapter: "lane" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "lane", label: "Lane" },
    { id: "garden", label: "Garden" },
  ],
  sides: { hero: "left", scan: "left", built: "left", gate: "left" },
  // The doors stand open, and swing a little wider as the visitor goes through.
  poses: {
    doorLeft: hinge(at("hero", 0.4), at("scan", 0.1), DOOR.open, { axis: "y", from: DOOR.left }),
    doorRight: hinge(at("hero", 0.4), at("scan", 0.1), -DOOR.open, { axis: "y", from: -DOOR.right }),
  },
  camera: [
    // In the lane, the gate right of the middle and the maple through it.
    ...stop([-0.9, 1.42, 8], [-0.8, 1.42, 7.5], [0.1, 0.82, 0], 47, at("hero", 0), at("hero", 0.8)),
    k(at("scan", 0.06), [0, 1.45, 5.6], [-0.1, 1.42, -2], 48),
    // Across the gravel to the basin, the tree standing over it.
    ...stop([0.62, 1.4, 3.3], [0.5, 1.4, 2.95], [-1.35, 1.12, -1], 52, at("scan", 0.32), at("scan", 0.88)),
    // Down by the bench, on the wall the sun gets to.
    ...stop([1.75, 1.18, 1.9], [1.85, 1.16, 1.8], [BENCH.x + 0.1, 0.62, BENCH.z - 0.15], 44, at("built", 0.32), at("built", 0.88)),
    // Round under the leaves to face the way in.
    ...stop([1, 1.45, -1.4], [0.95, 1.45, -1.05], [-0.1, 1.55, GATE.z + 1], 54, at("gate", 0.34), at("gate", 0.94)),
  ],
  cameraPortrait: [
    ...stop([0.05, 1.45, 9.6], [0.05, 1.45, 9.1], [0, 0.95, 0], 62, at("hero", 0), at("hero", 0.8)),
    k(at("scan", 0.06), [0, 1.45, 5.6], [-0.1, 1.2, -2], 62),
    ...stop([0.35, 1.45, 3.4], [0.25, 1.45, 3.1], [-1.1, 0.7, -1], 64, at("scan", 0.32), at("scan", 0.88)),
    ...stop([2.3, 1.3, 2.35], [2.35, 1.28, 2.2], [BENCH.x - 0.1, 0.2, BENCH.z], 58, at("built", 0.32), at("built", 0.88)),
    ...stop([0.7, 1.45, -1.5], [0.65, 1.45, -1.15], [0, 1.2, GATE.z + 1], 62, at("gate", 0.34), at("gate", 0.94)),
  ],
  // Where along the theme's light the page stands: the late sun the scan was taken in.
  daylight: [[0, 1]],
  sunSpin: () => PLAN.SPIN,
  labels: [],
}

export const JOURNEYS = [HOME]
