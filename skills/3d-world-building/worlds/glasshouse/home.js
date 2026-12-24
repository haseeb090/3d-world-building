import { BENCH, LILY, ORCHID, POND, STAIR, SUN_TURN } from "../world/world.js"
import { rail, stop, timeline, toward } from "./rig.js"

// The home journey: in at the front of the palm house, to the bench where new plants are raised, up
// past the stair to the crowns under the roof, and on to the pond, where the mist comes on and a
// white lily opens (Palmhouse.js moves both with the ride).
const beats = [
  { key: "hero", chapter: "arrive" },
  { key: "propagate", chapter: "grow" },
  { key: "canopy", chapter: "canopy" },
  { key: "water", chapter: "water" },
]
const at = timeline(beats)

// In at the door, and up the middle of the walk, clear of the leaves that lean over it.
const path = [
  ...stop([0.1, 1.36, 4.6], [0.05, 1.4, 3.7], [-0.05, 2.75, -6], 50, at("hero", 0), at("hero", 0.8)),
  rail(at("propagate", 0.02), [-0.62, 1.38, -0.4], toward([-0.62, 1.38, -0.4], [-2.2, 1.5, -5.4]), 43),
]
const bench = ([x, y, z], fov) => stop([BENCH[0] + x, y, BENCH[2] + z], [BENCH[0] + x - 0.06, y - 0.01, BENCH[2] + z - 0.09], [ORCHID[0] + 0.05, 1.22, ORCHID[2]], fov, at("propagate", 0.25), at("propagate", 0.85))
const canopy = stop([-0.9, 1.5, -5.4], [-0.85, 1.55, -5.75], [STAIR[0] - 1.1, 4.4, STAIR[2] - 0.6], 50, at("canopy", 0.25), at("canopy", 0.85))
const stairs = [STAIR[0] - 0.5, 3.5, STAIR[2]]
const pond = (aside, fov) => stop([0.3 + aside, 0.46, POND[2] + 3.06], [0.34 + aside, 0.44, POND[2] + 2.92], [0.52 + aside, -0.12, POND[2] - 0.1], fov, at("water", 0.22), at("water", 0.95))

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "arrive", label: "Arrive" },
    { id: "grow", label: "Bench" },
    { id: "canopy", label: "Canopy" },
    { id: "water", label: "Pond" },
  ],
  sides: { hero: "center", propagate: "center", canopy: "center", water: "center" },
  cue: null,
  camera: [...path, ...bench([1, 1.3, 0.95], 36), ...canopy, ...pond(0, 42)],
  // A phone is narrow: both sprays want more room, and the lily stands in the middle.
  cameraPortrait: [...path, ...bench([1.25, 1.4, 1.2], 46), ...canopy, ...pond(0.13, 48)],
  // The sun stands ahead and well to the left: leaves are lit from behind, the ironwork from the side.
  sunSpin: () => SUN_TURN,
  daylight: [[0, 0], [at("water", 0.05), 0], [at("water", 0.35), 1]],
  // What Palmhouse.js moves: how thick the mist is, and how far the lily has opened.
  mist: [[0, 0.1], [at("water", 0), 0.1], [at("water", 0.32), 1]],
  lily: [[at("water", 0.2), 0], [at("water", 0.5), 1]],
  lens: {
    // It is on the next thing before the camera is, so that the way there is as clear as the stop.
    focus: [[at("hero", 0.8), [0, 2, -12]], [at("propagate", 0.04), ORCHID], [at("propagate", 0.85), ORCHID], [at("propagate", 0.96), stairs], [at("canopy", 0.95), stairs], [at("water", 0.05), LILY]],
    blur: [[0, 0.32], [at("hero", 0.8), 0.32], [at("propagate", 0.25), 1.4], [at("propagate", 0.85), 1.4], [at("propagate", 0.96), 0.4], [at("water", 0.05), 0.4], [at("water", 0.22), 0.55]],
  },
}

export const JOURNEYS = [HOME]
