import { LAPTOP, PHONE } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: the phone at three-quarter view, turning; a screen a turn, the page's accent
// following; the phone come apart into body, glass and screen, the app's tab bar and a notice
// lifting off it, and closed again; a laptop opening beside it with the same app laid out wide;
// and into the box the page keeps for it beside the next step. The camera holds a view at each
// stop; what moves is the devices, by their own tracks (`poses`), and the cut-outs round them.
const beats = [
  { key: "hero", chapter: "phone" },
  { key: "screens", chapter: "phone" },
  { key: "layers", chapter: "layers" },
  { key: "wide", chapter: "wide" },
  { key: "yours", chapter: "yours" },
]
const at = timeline(beats)
const TURN = Math.PI * 2
const [cx, foot, cz] = PHONE.at
const middle = foot + PHONE.height / 2
const [lx, , lz] = LAPTOP.at
const both = [(cx + lx) / 2 - 0.3, 1.0, (cz + lz) / 2]
const ease = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from))) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (t - from) / (to - from))))

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.jpg",
  beats,
  chapters: [
    { id: "phone", label: "The app" },
    { id: "layers", label: "Notices" },
    { id: "wide", label: "On a desk" },
    { id: "yours", label: "Yours" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll",
  camera: [
    // A little above the screen, the phone on the right of the copy.
    ...stop([-1.0, 1.6, 4.7], [-0.92, 1.58, 4.48], [cx - 1.1, middle + 0.08, cz], 30, at("hero", 0), at("hero", 0.85)),
    // Closer, square to the screen as it comes round.
    ...stop([-0.75, 1.35, 4.3], [-0.68, 1.33, 4.1], [cx - 0.95, middle + 0.04, cz], 32, at("screens", 0.12), at("screens", 0.9)),
    // From the side the layers part toward, so the gaps between them show.
    ...stop([-1.0, 1.75, 4.6], [-0.92, 1.72, 4.4], [cx - 1.05, middle + 0.05, cz], 32, at("layers", 0.12), at("layers", 0.92)),
    // Back and up, the phone and the open laptop together.
    ...stop([-1.6, 2.7, 8.0], [-1.48, 2.66, 7.7], [both[0] - 1.35, both[1], both[2]], 36, at("wide", 0.12), at("wide", 0.92)),
    ...stop([-0.6, 1.5, 4.5], [-0.52, 1.48, 4.3], [cx - 0.8, middle + 0.05, cz], 34, at("yours", 0.2), at("yours", 0.95)),
  ],
  // A phone: the whole device (or both), large, in the room the docked card leaves.
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 5.0, 0.34, 0.6, at("hero", 0), at("hero", 0.85)),
    ...phoneStop([cx, middle, cz], 4.4, 0.3, 0.5, at("screens", 0.12), at("screens", 0.9)),
    ...phoneStop([cx, middle, cz], 5.0, 0.32, 0.6, at("layers", 0.12), at("layers", 0.92)),
    // Aimed at the middle of what is really there, the riser's left edge to the open laptop's
    // right corner, and far enough back for all of it.
    ...phoneStop([2.5, both[1], both[2]], 14.5, 0.25, 0.9, at("wide", 0.12), at("wide", 0.92)),
    ...phoneStop([cx, middle, cz], 4.8, 0.3, 0.5, at("yours", 0.2), at("yours", 0.95)),
  ],
  // One gesture, one beat: the page comes to rest where each is read, the phone clear of the copy.
  stops: true,
  // A visit opens in a circle from the mark, and a change of page is made under a field of dots.
  arrive: { by: "iris" },
  leave: { by: "dots" },
  // The view shifts a little with the pointer, so the phone, the signs round it and the ones
  // far behind part from one another.
  parallax: 0.2,
  // Focus on the phone's glass, the night behind it soft; on both devices where there are two.
  lens: {
    focus: [
      [at("hero", 0), [cx, middle, cz + 0.05]],
      [at("layers", 0.9), [cx, middle, cz + 0.05]],
      [at("wide", 0.3), [both[0] + 0.3, both[1], both[2]]],
      [at("wide", 0.92), [both[0] + 0.3, both[1], both[2]]],
      [at("yours", 0.3), [cx, middle, cz + 0.05]],
    ],
    blur: [[at("hero", 0), 0.55], [at("layers", 0.9), 0.55], [at("wide", 0.3), 0.2], [at("wide", 0.92), 0.2], [at("yours", 0.3), 0.45]],
  },
  daylight: [[0, 0], [at("yours", 0.5), 1]],
  poses: {
    // Rocking slowly to and fro while the page rests at the top (never round to its back: a
    // screen is there to be read); a screen a turn, each changed in
    // the middle of a fast spin and held either side; turned to its edge, apart, held, closed;
    // back to face the laptop's way; and a spin home to the tide, where the visitor may turn it.
    // Each move is done by the middle of its beat, where reduced motion holds the page.
    phone: [
      [at("hero", 0), { turn: -0.5, apart: 0, variant: "tide", drag: 0, pick: 0, rock: 0.3 }],
      [at("hero", 0.15), { turn: -0.5 }],
      [at("hero", 0.6), { rock: 0.3 }],
      [at("hero", 0.9), { turn: -0.3, rock: 0 }],
      [at("screens", 0.08), { turn: -0.3 }],
      [at("screens", 0.2), { turn: -0.3 + TURN / 2, variant: "weather", pick: 0 }],
      // From here the visitor's own choice of screen is the one shown (the buttons in the copy).
      [at("screens", 0.32), { turn: -0.3 + TURN, pick: 1 }],
      [at("screens", 0.64), { turn: -0.3 + TURN, flip: 0 }],
      // The second change is a tumble, end over end once: the screen changes while its back is
      // to the visitor.
      [at("screens", 0.88), { flip: TURN, variant: "shore" }],
      [at("layers", 0.08), { turn: -0.3 + TURN, apart: 0 }],
      [at("layers", 0.24), { turn: -1.05 + TURN }],
      [at("layers", 0.44), { apart: 1 }],
      [at("layers", 0.66), { apart: 1 }],
      [at("layers", 0.92), { apart: 0, turn: -1.05 + TURN }],
      [at("wide", 0.1), { turn: -0.45 + TURN }],
      [at("yours", 0.08), { turn: -0.45 + TURN }],
      [at("yours", 0.24), { turn: -0.45 + 1.5 * TURN, variant: "tide" }],
      [at("yours", 0.4), { turn: -0.45 + 2 * TURN, drag: 0 }],
      [at("yours", 0.55), { drag: 1 }],
    ],
    // The laptop is not there until its beat: it grows in shut, then its lid opens.
    laptop: [
      [0, { scale: 0, open: 0 }],
      [at("wide", 0.04), { scale: 0 }],
      [at("wide", 0.26), { scale: 1, open: 0 }],
      [at("wide", 0.48), { open: 1 }],
      // Shut and gone again as the phone goes to its box beside the last step.
      [at("yours", 0.04), { open: 1, scale: 1 }],
      [at("yours", 0.18), { open: 0 }],
      [at("yours", 0.32), { scale: 0 }],
    ],
    tablet: [[0, { scale: 0 }]],
    // The app's signs: the screen's own round the phone, most while the screens change.
    chips: [
      [at("hero", 0), { amount: 0.6 }],
      [at("screens", 0.2), { amount: 1 }],
      [at("layers", 0.2), { amount: 0.35 }],
      [at("wide", 0.2), { amount: 0.25 }],
      [at("yours", 0.3), { amount: 0.8 }],
    ],
    drift: [
      [at("hero", 0), { amount: 0.6 }],
      [at("layers", 0.2), { amount: 0.4 }],
      [at("wide", 0.2), { amount: 0.7 }],
    ],
  },
  // At the end the phone leaves the rail for the box the page keeps beside the next step.
  stand: { amount: (t) => ease(t, at("yours", 0.12), at("yours", 0.45)), eye: [cx - 1.0, 1.4, 4.4], foot: PHONE.at, height: PHONE.height, width: Math.hypot(PHONE.width, PHONE.depth) },
  labels: [
    // On the notice itself, lifted half a metre off the glass toward the eye.
    { id: "apart", title: "a notice", detail: "when the tide turns", anchor: [cx - 0.55, foot + PHONE.height * 0.5, cz + 0.12], from: at("layers", 0.42), to: at("layers", 0.7), side: "left", kind: "lead" },
    { id: "wide", title: "three screens", detail: "side by side", anchor: [lx, LAPTOP.height + 0.03, lz], from: at("wide", 0.4), to: at("wide", 0.98), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
