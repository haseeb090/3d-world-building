import { CEILING, FLOOR, OPENING, SLOT } from "../world/house.js"
import { EVERYTHING, LEAVES } from "../world/world.js"
import { k, ramp, stop, timeline } from "./rig.js"

// A second page: the house from over its pool, as high as the hill behind it, then under the edge of
// its roof, along the row of columns. It is the smallest complete journey: copy
// it, with its route and its page, to add one (README.md here has everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)
const shut = Object.fromEntries(["door", "pool"].map((leaf) => [leaf, [[0, { at: LEAVES[leaf].at }]]]))

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "Above" }],
  sides: { intro: "right", more: "right" },
  camera: [
    ...stop([7, 21, 41], [6.6, 20.4, 40], [1.3, 0, 5], 34, at("intro", 0), at("intro", 0.75)),
    k(at("more", 0.12), [13.6, 2.6, 11.5], [4, 1.9, -0.6], 40),
    ...stop([12.55, 1.32, -0.4], [12.15, 1.32, -0.42], [3, 2.0, -0.2], 46, at("more", 0.38), at("more", 0.95)),
  ],
  cameraPortrait: [
    ...stop([-3, 34, 60], [-3.1, 33.2, 58.6], [-2.6, 0, 9], 35, at("intro", 0), at("intro", 0.75)),
    k(at("intro", 0.97), [4.6, 23, 27], [0.4, 1.4, -3], 42),
    k(at("more", 0.12), [13.6, 2.6, 11.5], [4, 1.2, -0.6], 50),
    ...stop([12.55, 1.32, -0.15], [12.15, 1.32, -0.17], [3, 0.5, 0.1], 58, at("more", 0.38), at("more", 0.95)),
  ],
  daylight: [[0, 0.56], [at("intro", 0.8), 0.57], [at("more", 0.3), 0.6], [at("more", 0.95), 0.625]],
  world: () => EVERYTHING,
  sunSpin: (t) => (ramp([[at("intro", 0.8), -52], [at("more", 0.25), 38], [at("more", 0.95), 32]], t) * Math.PI) / 180 + 0.6787,
  shadows: [[at("intro", 0.8), 30], [at("more", 0.3), 16]],
  poses: shut,
  lens: { focus: [[0, [0, 2, 0]], [at("more", 0.4), [5.2, 2.6, 0.6]]], blur: [[0, 0.1], [at("more", 0.4), 0.25]] },
  labels: [
    { id: "birch", title: "open to the sky for the birch", anchor: [OPENING.x[1], CEILING + 0.4, OPENING.z[1]], from: at("intro", 0.02), to: at("intro", 0.8), side: "right", kind: "lead" },
    { id: "slot", title: "the slot that lights the wall", anchor: [SLOT.x[1] - 0.9, CEILING + 0.4, (SLOT.z[0] + SLOT.z[1]) / 2], from: at("intro", 0.06), to: at("intro", 0.8), side: "right", wide: true },
    { id: "cross", title: "a cross of steel", anchor: [5.2, FLOOR + 1, 0.6], from: at("more", 0.42), to: at("more", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
