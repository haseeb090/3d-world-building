import { DRAWN, POINTS } from "../world/world.js"
import { slide } from "../world/moves.js"
import { k, ramp, stop, timeline } from "./rig.js"

// The home journey: the shut door, square on; close under its rim while the wheel turns and the
// bolts run back one after another; away to the left as it swings out and the light follows it
// across the floor; then through the opening to the box that slides open, and the key that stands up in it.
const beats = [
  { key: "hero", chapter: "door" },
  { key: "bolts", chapter: "bolts" },
  { key: "open", chapter: "open" },
  { key: "box", chapter: "boxes" },
]
const at = timeline(beats)

const OUT = [[at("box", 0.24), 0], [at("box", 0.42), 1]] // the drawer: in, and out

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "door", label: "Door" },
    { id: "bolts", label: "Bolts" },
    { id: "open", label: "Light" },
    { id: "boxes", label: "Boxes" },
  ],
  camera: [
    ...stop([0, 1.62, 7.75], [0, 1.62, 7.5], [0, 1.62, 0], 35.6, at("hero", 0), at("hero", 0.6)),
    ...stop([-1.75, 1.35, 3.55], [-1.62, 1.4, 3.4], [0.42, 2.2, 0], 40, at("bolts", 0.2), at("bolts", 0.85)),
    ...stop([-3.4, 1.6, 6.2], [-3.2, 1.58, 6.0], [0.5, 1.57, 0.4], 42, at("open", 0.3), at("open", 0.8)),
    k(at("box", 0), [-1.35, 1.84, 3.7], [0.1, 1.95, -3], 43),
    k(at("box", 0.12), [-0.08, 1.97, 0.7], [0.0, 1.93, -5], 44),
    k(at("box", 0.21), [0.12, 1.98, -1.1], [-0.7, 1.8, -5], 44),
    ...stop([-0.34, 2.03, -2.86], [-0.38, 2.01, -2.9], [-1.6, 1.39, -3.86], 40, at("box", 0.38), at("box", 0.95)),
  ],
  cameraPortrait: [
    ...stop([0, 1.5, 9.1], [0, 1.5, 8.8], [0, 0.7, 0], 46, at("hero", 0), at("hero", 0.6)),
    ...stop([-1.2, 1.4, 4.7], [-1.1, 1.45, 4.5], [0.3, 1.2, 0], 46, at("bolts", 0.2), at("bolts", 0.85)),
    ...stop([-2.4, 2.4, 8.2], [-2.3, 2.4, 8.0], [0.9, 0.8, 0.4], 50, at("open", 0.3), at("open", 0.8)),
    k(at("box", 0), [-1.35, 1.95, 4.2], [0.1, 1.7, -3], 48),
    k(at("box", 0.12), [-0.08, 1.98, 0.7], [0.0, 1.8, -5], 48),
    k(at("box", 0.21), [0.12, 2.0, -1.1], [-0.7, 1.7, -5], 48),
    ...stop([-0.1, 2.05, -2.8], [-0.13, 2.03, -2.83], [-1.6, 1.2, -3.8], 46, at("box", 0.38), at("box", 0.95)),
  ],
  // The gallery's light: 0 with the door shut, 0.5 let out by it, 0.8 in the gallery, and 1 there once
  // it is turned down for the key.
  daylight: [[at("bolts", 0.93), 0], [at("open", 0.28), 0.5], [at("open", 0.9), 0.5], [at("box", 0.18), 0.8], [at("box", 0.3), 0.8], [at("box", 0.5), 1]],
  // From behind the door and a little to its right, so that the pool of light runs clear of it; and
  // further round for the wall of boxes, to rake across them.
  sunSpin: (t) => ramp([[at("open", 0.85), 3.71], [at("box", 0.3), 3.66]], t),
  // What the door does (world/Vault.js): the wheel in turns, the run of the bolts from 0 to 1, how
  // far it has swung from 0 to 1 (SWING, in world.js); then the drawer, and the key in it.
  door: {
    wheel: [[at("hero", 0.62), 0], [at("bolts", 0.92), 1.6]],
    drawn: [[at("bolts", 0), 0], [at("bolts", 0.88), 1, "linear"]],
    swing: [[at("bolts", 0.93), 0], [at("open", 0.3), 0.6], [at("open", 0.85), 0.68], [at("box", 0.06), 1]],
    drawer: [OUT[0], OUT[1]],
    key: [[at("box", 0.38), 0], [at("box", 0.5), 1]],
  },
  poses: { drawer: slide(...OUT.map(([t]) => t), [DRAWN, 0, 0]) },
  lens: {
    focus: [[at("hero", 0.6), POINTS.door], [at("bolts", 0.3), [0.4, 2.5, 0]], [at("open", 0.3), [1.3, 1.97, 2.1]], [at("open", 0.9), [1.3, 1.97, 2.1]], [at("box", 0.1), [0, 1.9, -3]], [at("box", 0.34), POINTS.key]],
    blur: [[0, 0.3], [at("bolts", 0.3), 0.5], [at("open", 0.2), 0.4], [at("box", 0.12), 0.3], [at("box", 0.3), 0.3], [at("box", 0.42), 0.8]],
  },
}

export const JOURNEYS = [HOME]
