import { CAN, EVERYTHING } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The second page: how it is made. The can faces the front, its label peels away and lies flat
// beside it (the picture as the owner gave it), then the can comes apart: lid up, body, picture.
const beats = [
  { key: "intro", chapter: "made" },
  { key: "label", chapter: "made" },
  { key: "parts", chapter: "made" },
]
const at = timeline(beats)
const [cx, foot, cz] = CAN.at
const middle = foot + CAN.height / 2
// The flat label stands to the right of the can, as wide as the can is round.
const sheet = cx + CAN.radius + 0.06 + Math.PI * CAN.radius

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "made", label: "How it is made" }],
  camera: [
    ...stop([-1.3, 1.4, 4.6], [-1.15, 1.36, 4.35], [cx - 1.3, middle, cz], 34, at("intro", 0), at("intro", 0.85)),
    ...stop([-0.55, 1.4, 4.6], [-0.45, 1.37, 4.35], [sheet - 1.2, middle - 0.03, cz], 36, at("label", 0.15), at("label", 0.9)),
    ...stop([-0.5, 1.75, 5.2], [-0.42, 1.72, 4.95], [sheet - 1.24, middle + 0.36, cz], 36, at("parts", 0.15), at("parts", 0.9)),
  ],
  // A phone: the can, then the can and its flat label side by side, small, above the copy.
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 4.7, 0.3, 0.35, at("intro", 0), at("intro", 0.85)),
    // The can and its sheet together span from the can's left edge to the sheet's right one;
    // the camera stands on their middle, far enough back to hold both whole.
    ...phoneStop([cx + 1.05, middle, cz], 9.8, 0.16, 0.5, at("label", 0.15), at("label", 0.9)),
    ...phoneStop([cx + 1.05, middle, cz], 11.8, 0.3, 0.6, at("parts", 0.15), at("parts", 0.9)),
  ],
  daylight: [[0, 1]],
  stops: true,
  // A visit opens through the name on the can, and a change of page tears the night across.
  arrive: { by: "type", word: "SOLLUND" },
  leave: { by: "rift" },
  parallax: 0.22,
  // Soft behind the can as the page opens; sharp from edge to edge while the flat label is read.
  lens: {
    focus: [[0, [cx, middle, cz + CAN.radius]]],
    blur: [[at("intro", 0), 0.5], [at("intro", 0.9), 0.5], [at("label", 0.2), 0]],
  },
  world: () => EVERYTHING,
  poses: {
    // This page is about one can: the two behind are not on it.
    second: [[0, { scale: 0 }]],
    third: [[0, { scale: 0 }]],
    // The fruit and the ice go under as the label comes off, so nothing stands before it.
    props: [[0, { amount: 1 }], [at("intro", 0.72), { amount: 1 }], [at("intro", 0.74), { amount: 0 }]],
    can: [
      [at("intro", 0), { turn: -0.35, peel: 0, apart: 0, variant: "citrus", drag: 0 }],
      [at("intro", 0.9), { turn: 0 }],
      // Each move is done by the middle of its beat, where reduced motion holds the page.
      [at("label", 0.08), { peel: 0 }],
      [at("label", 0.46), { peel: 1 }],
      [at("parts", 0.08), { apart: 0 }],
      [at("parts", 0.42), { apart: 1 }],
    ],
  },
  labels: [
    { id: "flat", title: "one picture", detail: "208 by 100 millimetres", anchor: [sheet, foot + 0.02, cz + 0.05], from: at("label", 0.42), to: at("label", 0.98), side: "below", kind: "lead" },
    { id: "front", title: "the front", anchor: [sheet, foot + CAN.height * 0.9, cz + 0.05], from: at("label", 0.46), to: at("label", 0.98), side: "above", kind: "note", wide: true },
    { id: "lid", title: "the lid", detail: "seamed on after filling", anchor: [cx, foot + CAN.height * 1.64, cz + 0.1], from: at("parts", 0.38), to: at("parts", 0.98), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
