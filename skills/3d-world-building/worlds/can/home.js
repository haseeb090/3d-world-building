import { BEHIND, CAN } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: the can standing in the drink's name, then close on the back of its label,
// down onto its lid as the tab lifts and the fizz comes up, back out as the other two flavours
// rise out of the water for the visitor to choose between, and into the box the page keeps for it
// beside the next step. The camera holds a view at each stop; what moves is the can, by its own
// track (`poses`), the set, which turns the flavour's colour, and the fruit, which changes with it.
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
// This turn brings the front of the label to face the camera, the fruit on it a little round. The
// back panel (the story and the small print) is a third of the way round from there.
const FRONT = -0.12
const BACK = FRONT - 0.385 * TURN

export const HOME = {
  id: "home",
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
    ...stop([0.3, 0.8, 3.86], [0.18, 0.78, 3.62], [cx, 0.74, cz], 31, at("hero", 0), at("hero", 0.85)),
    // Close to, but the whole can, lid and all, clear of the header.
    ...stop([-1.05, 0.86, 2.62], [-0.98, 0.84, 2.5], [cx - 0.34, middle + 0.05, cz], 32, at("back", 0.15), at("back", 0.9)),
    // From above, onto the lid.
    ...stop([-0.7, top + 1.25, 2.1], [-0.64, top + 1.2, 1.98], [cx - 0.52, top - 0.32, cz], 32, at("open", 0.15), at("open", 0.9)),
    ...stop([-0.5, 0.92, 4.9], [-0.44, 0.9, 4.66], [cx - 0.62, 0.8, cz], 33, at("flavours", 0.12), at("flavours", 0.92)),
    ...stop([-0.7, 1.1, 3.9], [-0.62, 1.08, 3.7], [cx - 0.75, middle, cz], 36, at("yours", 0.2), at("yours", 0.95)),
  ],
  // A phone: the whole can, large, in the room the copy leaves above it (`n`, -1 to 1 up the
  // screen, is where its middle stands; `far` sets its size).
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 4.55, 0.38, 0.24, at("hero", 0), at("hero", 0.85)),
    ...phoneStop([cx, middle, cz], 3.15, 0.34, 0.18, at("back", 0.15), at("back", 0.9)),
    ...phoneStop([cx, top - 0.25, cz], 3.2, 0.3, 1.5, at("open", 0.15), at("open", 0.9)),
    ...phoneStop([cx, middle, cz], 4.7, 0.5, 0.25, at("flavours", 0.12), at("flavours", 0.92)),
    ...phoneStop([cx, middle, cz], 5.2, 0.54, 0.22, at("yours", 0.2), at("yours", 0.95)),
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
    // The other two flavours: under the water until the range is asked for, then up through it.
    ...Object.fromEntries(["second", "third"].map((id, index) => {
      const [x, , z] = BEHIND[index].at
      const [from, to] = [at("flavours", 0.1 + index * 0.06), at("flavours", 0.4 + index * 0.06)]
      return [id, [[0, { at: [x, -1.3, z], scale: 0 }], [from - 0.02, { scale: 0 }], [from, { scale: 1, at: [x, -1.3, z] }], [to, { at: [x, 0, z] }], [at("yours", 0.05), { at: [x, 0, z] }], [at("yours", 0.3), { at: [x, -1.3, z], scale: 1 }], [at("yours", 0.32), { scale: 0 }]]]
    })),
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
    { id: "back", title: "two calories", detail: "and no added sugar", anchor: [cx + CAN.radius * 0.9, middle + 0.2, cz + CAN.radius * 0.4], from: at("back", 0.38), to: at("back", 0.97), side: "right", kind: "lead", wide: true },
    { id: "open", title: "open it cold", detail: "the fizz lasts longer", anchor: [cx + CAN.radius * 0.8, top + 0.02, cz], from: at("open", 0.44), to: at("open", 0.97), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
