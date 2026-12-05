import { EVERYTHING, LANTERN, MAPLE } from "../world/world.js"
import { rail, timeline, toward } from "./rig.js"

// A second page: another ride through the same garden. From the bench, across the moss to the
// lantern and the rocks, then under the maple looking up.
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

const bench = [3.05, 1.3, 2.75]
const under = [0.35, 1.15, -0.55]
// Looking down a little across the garden, so the far walls' tiled cap runs above the opening
// copy and the words stand on limewash and gravel.
const ACROSS = toward(bench, [-1.6, -0.2, -3.4])
const UP = toward(under, [MAPLE.crown[0] + 0.5, 2.9, MAPLE.crown[2] - 0.6])
// On a wide screen, up past the crown's edge: the leaves on the left, the sky on the right.
const UP_WIDE = toward(under, [4.3, 3.3, -1.0])
// On a phone the copy covers the lower half: look down past the lantern, so it stands high.
const LANTERN_LOW = toward(bench, [LANTERN.x - 0.6, -2.2, LANTERN.z])

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), bench, ACROSS, 54),
    rail(at("intro", 0.8), [bench[0] - 0.35, bench[1], bench[2] - 0.25], ACROSS, 54),
    rail(at("more", 0.3), under, UP_WIDE, 60),
    rail(at("more", 0.9), [under[0] - 0.3, under[1], under[2] + 0.3], UP_WIDE, 60),
  ],
  cameraPortrait: [
    rail(at("intro", 0), bench, LANTERN_LOW, 62),
    rail(at("intro", 0.8), [bench[0] - 0.35, bench[1], bench[2] - 0.25], LANTERN_LOW, 62),
    rail(at("more", 0.3), under, UP, 66),
    rail(at("more", 0.9), [under[0] - 0.3, under[1], under[2] + 0.3], UP, 66),
  ],
  daylight: [[0, 1]],
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "moss", title: "moss, rocks, a lantern", detail: "all one scan", anchor: [LANTERN.x - 1.3, 0.55, LANTERN.z + 0.3], from: at("intro", 0.1), to: at("intro", 0.95), side: "right", kind: "lead" },
    // On the crown's edge where the sky shows past it, so the words stand on sky, not on leaves.
    { id: "crown", title: "seen from below", anchor: [MAPLE.crown[0] + 1.1, 3.3, MAPLE.crown[2] + 2.05], from: at("more", 0.35), to: at("more", 0.98), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
