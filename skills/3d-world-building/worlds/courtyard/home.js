import { BENCH, COURT, GATE_OPEN, MAPLE } from "../world/world.js"
import { hinge, slide, spin, track } from "../world/moves.js"
import { k, stop, timeline } from "./rig.js"

// The home journey: down the lane to the gate, in under its roof, up to the maple, across to
// the bench, and round to face the gate again. On foot and at eye height all the way, and
// always inside the place's walk box (world.js PLACES): the scan is never seen from behind.
const beats = [
  { key: "hero", chapter: "lane" },
  { key: "scan", chapter: "garden" },
  { key: "built", chapter: "garden" },
  { key: "gate", chapter: "visit" },
]
const at = timeline(beats)

const gateZ = COURT.half + 0.18
// What the bench stop looks at: just left of the tray, so the tray stands right of the copy.
const TRAY_VIEW = [BENCH.x - 0.33, 0.5, BENCH.z - 0.37]

// What moves (the moving kit's parts, world.js MOVING). The gate is shut when the visitor comes
// down the lane and swings open as the ride walks up to it; at the bench a maple leaf comes
// down by the cups. Both are done by the middle of their beat, which is where reduced motion
// holds the page.
const LEAF_FROM = [0.25, 1.2, -0.3]
const poses = {
  leafLeft: hinge(at("hero", 0.55), at("scan", 0.03), -GATE_OPEN, { axis: "y" }),
  leafRight: hinge(at("hero", 0.55), at("scan", 0.03), GATE_OPEN, { axis: "y" }),
  fallen: track(
    [[at("built", 0.1), { at: LEAF_FROM, scale: 0 }], [at("built", 0.12), { at: LEAF_FROM, scale: 1 }]],
    slide(at("built", 0.12), at("built", 0.46), [0, 0, 0], { from: LEAF_FROM }),
    spin(at("built", 0.12), at("built", 0.46), 0.6),
  ),
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "lane", label: "Lane" },
    { id: "garden", label: "Garden" },
    { id: "visit", label: "Visit" },
  ],
  sides: { hero: "left" },
  poses,
  cue: "hero",
  cueText: "scroll to go in",
  camera: [
    // In the lane, at the shut gate, a little below eye height and looking a touch down: the
    // tiled cap runs above the hero copy, which stands on the limewash, never across the cap.
    ...stop([-1.6, 1.15, 9.4], [-1.45, 1.15, 8.95], [-1.0, 0.92, -1.5], 46, at("hero", 0), at("hero", 0.8)),
    // Through the gate, square to it, clear of both posts.
    k(at("scan", 0.06), [-0.3, 1.6, gateZ + 1.6], [0.3, 1.65, 0], 52),
    k(at("scan", 0.14), [-0.15, 1.56, gateZ - 0.9], [0.9, 1.7, -2], 54),
    // Up to the maple: close enough to see that a scan is soft points of colour.
    ...stop([-0.65, 1.5, 1.25], [-0.4, 1.5, 0.85], [MAPLE.x + 0.15, 2.0, MAPLE.z - 0.3], 56, at("scan", 0.32), at("scan", 0.88)),
    // Across to the bench, a little over a metre from the tray, three-quarters on: built things
    // carry the close-ups, where a scan goes soft.
    ...stop([3.05, 1.02, 1.25], [2.98, 1.0, 1.12], TRAY_VIEW, 44, at("built", 0.3), at("built", 0.88)),
    // Out from under the maple to face the gate, the trunk left behind the camera: seen from
    // behind it, the trunk stood as a dark bar across the picture. The open gate across the
    // gravel, right of the copy, the lane lit beyond. The way back out is the visitor's next step.
    ...stop([1.85, 1.15, -1.5], [1.7, 1.15, -1.2], [1.52, 1.9, gateZ + 2], 56, at("gate", 0.32), at("gate", 0.92)),
  ],
  // A phone docks the copy over the lower half: the same stops, each subject brought to the
  // middle of the view and set a little high, with a wider lens.
  cameraPortrait: [
    // Back down the lane, looking a little down: the gate's roof and the maple's crown over the
    // wall stand in the clear band above the opening card, and the leaves come out from under
    // the card as it scrolls away. Closer, the band held only the underside of the roof.
    ...stop([0, 1.2, 9.6], [0, 1.2, 9.1], [0, 0.72, gateZ], 60, at("hero", 0), at("hero", 0.8)),
    k(at("scan", 0.06), [-0.2, 1.6, gateZ + 1.6], [0.1, 1.45, 0], 62),
    k(at("scan", 0.14), [-0.1, 1.56, gateZ - 0.9], [0.9, 1.5, -2], 62),
    ...stop([-0.65, 1.5, 1.25], [-0.4, 1.5, 0.85], [MAPLE.x, 1.55, MAPLE.z - 0.3], 64, at("scan", 0.32), at("scan", 0.88)),
    ...stop([3.0, 1.25, 1.35], [2.95, 1.22, 1.2], [BENCH.x - 0.13, 0.25, BENCH.z - 0.4], 60, at("built", 0.3), at("built", 0.88)),
    ...stop([0.9, 1.45, 0.5], [0.75, 1.45, 1.0], [-0.3, 1.15, gateZ + 3], 62, at("gate", 0.32), at("gate", 0.92)),
  ],
  // Where along the theme's light the page stands: the afternoon the scan was captured in.
  daylight: [[0, 1]],
  labels: [
    // On the trunk seen through the opened gate, the words to its left on the lane's plaster: right
    // of it, or higher, they would cross the open leaf, the gate roof or the wall's dark cap. Not
    // before the gate opens: reduced motion holds the hero with the gate shut, and shows none.
    { id: "scanned", title: "a scanned garden", anchor: [MAPLE.crown[0] - 0.3, 2.3, MAPLE.crown[2] + 0.3], from: at("hero", 0.6), to: at("hero", 0.95), side: "left", kind: "lead" },
    // On the limewash right of the trunk, where the words stand on the wall, not on the crown's
    // red: the wall is soft points of colour too.
    { id: "leaves", title: "soft points of colour", detail: "the wall, the moss, the leaves", anchor: [COURT.half - 0.1, 1.0, -3.0], from: at("scan", 0.36), to: at("scan", 0.98), side: "right", kind: "lead" },
    { id: "tray", title: "built in code", detail: "lit by the theme", anchor: [BENCH.x - 0.02, BENCH.seat + 0.16, BENCH.z - 0.2], from: at("built", 0.34), to: at("built", 0.98), side: "left", kind: "lead" },
    { id: "bench", title: "scanned", detail: "the bench and the wall", anchor: [BENCH.x, 0.85, BENCH.z + 1.15], from: at("built", 0.45), to: at("built", 0.98), side: "right", kind: "note" },
    // On the ridge of the gate roof, so the words stand on the sky above it, wide and on a phone.
    { id: "out", title: "the way in", anchor: [0, 2.95, gateZ], from: at("gate", 0.36), to: at("gate", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
