import { BEHIND, CAN } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: the can on its stage with the other two flavours behind it, then close on
// the back of its label, down onto its lid as the tab lifts and the fizz comes up, back out for
// three flavours the visitor can choose between, and into the box the page keeps for it beside
// the next step. The camera holds a view at each stop; what moves is the can, by its own track
// (`poses`), and the fruit, ice and light round it.
const beats = [
  { key: "hero", chapter: "can" },
  { key: "back", chapter: "can" },
  { key: "open", chapter: "can" },
  { key: "flavours", chapter: "flavours" },
  { key: "yours", chapter: "yours" },
]
const at = timeline(beats)
const TURN = Math.PI * 2
const [cx, foot, cz] = CAN.at
const middle = foot + CAN.height / 2
const top = foot + CAN.height
const ease = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from))) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (t - from) / (to - from))))
// The camera stands left of the can: this turn brings the front of the label to face it. The
// back panel (the story and the small print) is a third of the way round from there.
const FRONT = -0.42
const BACK = FRONT - 0.33 * TURN

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.jpg",
  beats,
  chapters: [
    { id: "can", label: "The can" },
    { id: "flavours", label: "Flavours" },
    { id: "yours", label: "Yours" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll",
  camera: [
    ...stop([-1.1, 1.22, 3.65], [-0.98, 1.18, 3.42], [cx - 1.15, middle + 0.02, cz], 34, at("hero", 0), at("hero", 0.85)),
    // Close to, but the whole can, lid and all, clear of the header.
    ...stop([-0.4, middle + 0.14, 3.15], [-0.34, middle + 0.12, 3.0], [cx - 0.25, middle + 0.07, cz], 31, at("back", 0.15), at("back", 0.9)),
    // From above, onto the lid.
    ...stop([-0.55, top + 1.35, 2.5], [-0.5, top + 1.3, 2.36], [cx - 0.55, top - 0.2, cz], 32, at("open", 0.15), at("open", 0.9)),
    ...stop([-1.0, 1.65, 4.6], [-0.9, 1.6, 4.35], [cx - 1.2, middle + 0.05, cz], 36, at("flavours", 0.12), at("flavours", 0.92)),
    ...stop([-0.7, 1.3, 3.9], [-0.62, 1.28, 3.7], [cx - 0.75, middle, cz], 36, at("yours", 0.2), at("yours", 0.95)),
  ],
  // A phone: the whole can, large, in the room the docked sheet leaves above it (`n`, -1 to 1 up
  // the screen, is where its middle stands; `far` sets its size).
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 4.3, 0.36, 0.3, at("hero", 0), at("hero", 0.85)),
    ...phoneStop([cx, middle, cz], 2.95, 0.22, 0.18, at("back", 0.15), at("back", 0.9)),
    ...phoneStop([cx, top - 0.25, cz], 3.4, 0.3, 1.5, at("open", 0.15), at("open", 0.9)),
    ...phoneStop([cx, middle, cz], 3.6, 0.22, 0.25, at("flavours", 0.12), at("flavours", 0.92)),
    ...phoneStop([cx, middle, cz], 3.4, 0.25, 0.22, at("yours", 0.2), at("yours", 0.95)),
  ],
  // One gesture, one beat: the page comes to rest where each is read, the can clear of the copy.
  stops: true,
  // A visit opens through the name on the can, and a change of page tears the night across.
  arrive: { by: "type", word: "SOLLUND" },
  leave: { by: "rift" },
  daylight: [[0, 0], [at("yours", 0.5), 1]],
  // The view shifts a little with the pointer, so the can, the range behind it and the fruit in
  // the air part from one another.
  parallax: 0.22,
  // Focus on the can, the range and the backdrop soft behind it: more so close to.
  lens: {
    focus: [
      [at("hero", 0), [cx, middle, cz + CAN.radius]],
      [at("open", 0.1), [cx, middle, cz + CAN.radius]],
      [at("open", 0.4), [cx, top, cz]],
      [at("open", 0.9), [cx, top, cz]],
      [at("flavours", 0.3), [cx, middle, cz + CAN.radius]],
    ],
    blur: [[at("hero", 0), 0.55], [at("back", 0.3), 0.8], [at("open", 0.4), 0.5], [at("flavours", 0.3), 0.45], [at("yours", 0.3), 0.4]],
  },
  // The can's own track: a slow turn by the clock at the top of the page, round to the back of
  // its label, the tab lifted, a fast spin into the next flavour (the picture changes at the
  // fastest point), then the visitor's own choice, and a view to rest on where they may turn it.
  poses: {
    can: [
      [at("hero", 0), { turn: FRONT, variant: "citrus", drag: 0, pick: 0, open: 0, rock: 0, spin: 0.22 }],
      [at("hero", 0.8), { turn: FRONT, spin: 0.22 }],
      [at("hero", 0.95), { spin: 0 }],
      [at("back", 0.1), { turn: FRONT }],
      // The back held still, light sliding over it, from a third of the way to the end.
      [at("back", 0.34), { turn: BACK, rock: 0.14 }],
      [at("back", 0.9), { turn: BACK, rock: 0.14 }],
      [at("open", 0.12), { turn: FRONT - TURN, rock: 0, open: 0 }],
      [at("open", 0.24), { open: 0 }],
      [at("open", 0.42), { open: 1 }],
      [at("open", 0.92), { open: 1, turn: FRONT - TURN }],
      [at("flavours", 0.1), { open: 0, turn: FRONT - TURN, pick: 0 }],
      // Mint from a third of the way on, so the stop in the middle has it however the page gets
      // there; from here the visitor's own choice is the one shown.
      [at("flavours", 0.34), { turn: FRONT - 2 * TURN, variant: "mint", pick: 1 }],
      [at("flavours", 0.95), { turn: FRONT - 2 * TURN }],
      [at("yours", 0.16), { turn: FRONT - 3 * TURN + 0.2, variant: "berry", drag: 0 }],
      [at("yours", 0.3), { turn: FRONT - 3 * TURN + 0.2, drag: 1 }],
    ],
    // The fruit and ice round it: some at the top of the page, none while the label is read
    // close to or the lid is looked down on, all of it for the flavours.
    bits: [
      [at("hero", 0), { amount: 0.7 }],
      [at("hero", 0.8), { amount: 0.7 }],
      [at("back", 0.15), { amount: 0 }],
      [at("flavours", 0.08), { amount: 0 }],
      [at("flavours", 0.25), { amount: 1 }],
      [at("yours", 0.1), { amount: 1 }],
      [at("yours", 0.3), { amount: 0.3 }],
    ],
    // The fizz: up as the tab lifts, gone again as the can is left.
    fizz: [
      [at("open", 0.3), { amount: 0 }],
      [at("open", 0.46), { amount: 1 }],
      [at("open", 0.94), { amount: 1 }],
      [at("flavours", 0.1), { amount: 0 }],
    ],
  },
  // At the end the can leaves the rail for the box the page keeps beside the next step.
  stand: { amount: (t) => ease(t, at("yours", 0.12), at("yours", 0.45)), eye: [cx - 1.0, 1.25, 3.4], foot: CAN.at, height: CAN.height, width: CAN.radius * 2 },
  labels: [
    { id: "back", title: "two calories", detail: "and no added sugar", anchor: [cx + CAN.radius * 0.9, middle - 0.12, cz + CAN.radius * 0.4], from: at("back", 0.38), to: at("back", 0.97), side: "right", kind: "lead" },
    { id: "open", title: "open it cold", detail: "the fizz lasts longer", anchor: [cx + CAN.radius * 0.8, top + 0.02, cz], from: at("open", 0.44), to: at("open", 0.97), side: "right", kind: "lead" },
    { id: "others", title: "the other two", detail: "wait behind it", anchor: [BEHIND[1].at[0], CAN.height + 0.04, BEHIND[1].at[2]], from: at("flavours", 0.4), to: at("flavours", 0.98), side: "above", kind: "lead", wide: true },
  ],
}

export const JOURNEYS = [HOME]
