import { dolly } from "../effects/dolly.js"
import { DOOR, SCULPTURE, workAt } from "../world/world.js"
import { k, rail, stop, timeline, toward } from "./rig.js"

// The home journey: in at the door of the hall, where the piece on the plinth holds its size
// while the room stretches away behind it (a dolly zoom); along the east wall, where the lens
// pulls focus from one frame to the next; to a work on the west wall that is also in the page;
// and round to the doorway at the far end, which is the way to the second page (`leave`).
const beats = [
  { key: "hero", chapter: "hall" },
  { key: "focus", chapter: "hall" },
  { key: "pictures", chapter: "works" },
  { key: "door", chapter: "beyond" },
]
const at = timeline(beats)

// The ends of the hall's dolly zoom: a long lens at the door, a wide one by the plinth.
const ENTRY = [0, 1.55, 7.4]
const DOWN_THE_HALL = [0, 1.5, -10]
const NEAR_FRAME = workAt("horizon")
const FAR_FRAME = workAt("cutouts")
const PICTURE = workAt("orbits")
// What the way out walks toward: just through the doorway.
const THROUGH = [DOOR.x, 1.5, DOOR.z - 0.6]

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "hall", label: "Hall" },
    { id: "works", label: "Works" },
    { id: "beyond", label: "Beyond" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to walk in",
  camera: [
    rail(at("hero", 0), ENTRY, toward(ENTRY, DOWN_THE_HALL), 30),
    ...dolly(at("hero", 0.3), at("focus", 0.08), ENTRY, SCULPTURE, 30, 66, DOWN_THE_HALL),
    ...stop([3.0, 1.6, 3.0], [2.95, 1.6, 2.8], [3.0 + Math.sin(0.14) * 8, 1.55, 3.0 - Math.cos(0.14) * 8], 46, at("focus", 0.3), at("focus", 0.88)),
    // Turned toward the hall's near end, so the work on the wall stands at the right of the
    // screen, clear of the copy and of the page's own large picture of it between them.
    ...stop([-0.6, 1.55, -3.2], [-0.45, 1.55, -3.3], [-4.4, 1.6, -2.75], 50, at("pictures", 0.32), at("pictures", 0.88)),
    ...stop([-1.3, 1.6, -4.2], [-1.2, 1.6, -4.5], [-1.0, 1.5, -12], 50, at("door", 0.3), at("door", 0.92)),
  ],
  // A phone sees a narrow slice: each subject stands in the middle, in the upper half of the
  // screen, above the sheet of copy.
  cameraPortrait: [
    rail(at("hero", 0), [1.0, 1.7, 7.6], toward([1.0, 1.7, 7.6], [1.2, 0.45, 1.0]), 40),
    ...dolly(at("hero", 0.3), at("focus", 0.08), [1.0, 1.7, 7.6], SCULPTURE, 40, 72, [1.2, 0.45, 1.0]),
    ...stop([2.6, 1.6, 6.0], [2.55, 1.6, 5.8], [2.6 + Math.sin(0.223) * 6, 0.6, 6.0 - Math.cos(0.223) * 6], 55, at("focus", 0.3), at("focus", 0.88)),
    // Back across the hall, so the work on the wall sits left and clear of the page's picture of it.
    ...stop([3.7, 1.45, -4.8], [3.6, 1.45, -4.8], [-4.4, -0.7, -5.6], 55, at("pictures", 0.32), at("pictures", 0.88)),
    ...stop([0, 1.5, -2.6], [0, 1.5, -2.9], [0, 0.5, -10], 55, at("door", 0.3), at("door", 0.92)),
  ],
  // A bright day overhead, the whole way.
  daylight: [[0, 1]],
  // The lens: sharp for the opening and its dolly, then soft round whatever the copy is about.
  // At the east wall it holds on the near frame, then pulls to the far one as the page goes on.
  lens: {
    focus: [
      [at("focus", 0.2), NEAR_FRAME],
      [at("focus", 0.42), NEAR_FRAME],
      [at("focus", 0.72), FAR_FRAME],
      [at("pictures", 0.25), PICTURE],
      [at("door", 0.25), [DOOR.x, 1.5, DOOR.z]],
    ],
    blur: [
      [at("hero", 0.9), 0],
      [at("focus", 0.25), 0.85],
      [at("pictures", 0.1), 0.85],
      [at("pictures", 0.3), 0.45],
      [at("door", 0.3), 0.35],
    ],
  },
  // Through the doorway to the next room: the camera walks on toward it as the light comes up.
  leave: { by: "push", toward: THROUGH },
  labels: [
    { id: "skylight", title: "a skylight the length of the room", anchor: [0, 4.5, -3], from: at("hero", 0.1), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "near", title: "in focus first", anchor: [NEAR_FRAME[0], 1.75, NEAR_FRAME[2] + 0.72], from: at("focus", 0.3), to: at("focus", 0.55), side: "right", kind: "lead" },
    { id: "far", title: "then this one", anchor: [FAR_FRAME[0], 2.45, FAR_FRAME[2]], from: at("focus", 0.62), to: at("focus", 0.98), side: "below", kind: "note" },
    { id: "wall", title: "the same work, on the wall", anchor: [PICTURE[0], 2.45, PICTURE[2] - 0.5], from: at("pictures", 0.35), to: at("pictures", 0.98), side: "right", kind: "lead" },
    { id: "door", title: "the next room", anchor: [DOOR.x + 0.5, 2.7, DOOR.z], from: at("door", 0.35), to: at("door", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
