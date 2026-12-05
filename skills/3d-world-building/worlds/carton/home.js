import { CARTON, CUP } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey, a product page for a carton of tea: the carton on its riser, turning to and fro;
// its top opened, the inner bag drawn up and the blossom rising out of it; round to the cup beside
// it, the carton showing the side that says how to brew it; the three blends, each with its own
// paper, the visitor's to choose; and into the box the page keeps for it at the end. The camera
// holds a view at each stop; what moves is the carton, by its own track (`poses`), the cut-outs
// and the colour of the set.
const beats = [
  { key: "hero", chapter: "tea" },
  { key: "inside", chapter: "leaf" },
  { key: "cup", chapter: "cup" },
  { key: "blends", chapter: "blends" },
  { key: "yours", chapter: "carton" },
]
const at = timeline(beats)
const TURN = Math.PI * 2
const [cx, foot, cz] = CARTON.at
const middle = foot + CARTON.height / 2
const top = foot + CARTON.height
const ease = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from))) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (t - from) / (to - from))))
// The carton's views: its front to the first camera with the name down its side showing; and
// its brewing side to the camera by the cup.
const FRONT = 0.14
const BREW = -0.6

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.jpg",
  beats,
  chapters: [
    { id: "tea", label: "The tea" },
    { id: "leaf", label: "The leaf" },
    { id: "cup", label: "The cup" },
    { id: "blends", label: "Three blends" },
    { id: "carton", label: "The carton" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to open it",
  camera: [
    // A little above the carton's middle, from the left: its front, the name down its side, the
    // cup beside it and the leaves strewn in front.
    ...stop([-1.25, 1.7, 5.3], [-1.17, 1.68, 5.08], [cx - 0.72, middle - 0.06, cz], 30, at("hero", 0), at("hero", 0.85)),
    // Higher, looking down into the open top and up the blossom rising from it.
    ...stop([-1.25, 3.05, 5.7], [-1.17, 3.01, 5.5], [cx - 0.95, middle + 0.42, cz], 34, at("inside", 0.12), at("inside", 0.9)),
    // Round to the right and down to the cup, the carton behind it.
    ...stop([3.6, 2.0, 4.6], [3.5, 1.97, 4.42], [0.61, 0.63, 0.59], 30, at("cup", 0.12), at("cup", 0.9)),
    // Back to the front, further off, so the paper is as much of the picture as the carton.
    ...stop([-1.3, 1.85, 6.0], [-1.22, 1.83, 5.8], [cx - 0.85, middle + 0.02, cz], 30, at("blends", 0.12), at("blends", 0.9)),
    ...stop([-0.7, 2.1, 4.6], [-0.62, 2.07, 4.4], [cx - 0.75, middle + 0.1, cz], 34, at("yours", 0.2), at("yours", 0.95)),
  ],
  // A phone: the whole carton, large, in the room the docked card leaves; the cup close.
  cameraPortrait: [
    ...phoneStop([cx + 0.12, middle, cz], 6.0, 0.36, 0.9, at("hero", 0), at("hero", 0.85)),
    ...phoneStop([cx, middle + 0.45, cz], 6.8, 0.36, 1.5, at("inside", 0.12), at("inside", 0.9)),
    // From the right, as the wide view is, so the side that says how to brew it faces the phone.
    ...stop([3.2, 2.2, 5.6], [3.12, 2.17, 5.42], [1.45, -0.22, 0.4], 44, at("cup", 0.12), at("cup", 0.9)),
    ...phoneStop([cx + 0.12, middle, cz], 6.2, 0.36, 0.8, at("blends", 0.12), at("blends", 0.9)),
    ...phoneStop([cx, middle, cz], 5.6, 0.32, 0.7, at("yours", 0.2), at("yours", 0.95)),
  ],
  // One gesture, one beat: the page comes to rest where each is read, the carton clear of the copy.
  stops: true,
  // A visit opens on the scene in a small window, which grows to the whole screen.
  arrive: { by: "frame", from: [0.66, 0.5], portrait: [0.5, 0.34] },
  leave: { by: "wipe" },
  // Past the top of the page the scene sits a little in from the screen's edges, a print in a
  // mount of the theme's night; whole again for the last stop.
  inset: [[at("hero", 0.1), 0], [at("inside", 0.3), 0.03], [at("blends", 0.7), 0.03], [at("yours", 0.4), 0]],
  // The view shifts a hand's width with the pointer, so the carton, what hangs behind it and the
  // backdrop part from one another.
  parallax: 0.24,
  // The lens (the effects kit): sharp on the carton, or on the cup while the page is there, and
  // soft behind, as a product is photographed. Not drawn on a weak machine.
  lens: {
    focus: [
      [at("hero", 0), [cx, middle, cz + CARTON.depth / 2]],
      [at("inside", 0.4), [cx, top, cz]],
      [at("cup", 0.1), [cx, top, cz]],
      [at("cup", 0.45), [CUP.at[0], CUP.at[1] + CUP.height, CUP.at[2] + CUP.radius]],
      [at("cup", 0.9), [CUP.at[0], CUP.at[1] + CUP.height, CUP.at[2] + CUP.radius]],
      [at("blends", 0.3), [cx, middle, cz + CARTON.depth / 2]],
    ],
    blur: [[at("hero", 0), 0.6], [at("cup", 0.1), 0.6], [at("cup", 0.45), 0.8], [at("blends", 0.2), 0.6], [at("yours", 0.3), 0.45]],
  },
  daylight: [[0, 0], [at("yours", 0.5), 1]],
  // The carton's own track. Each move is done by the middle of its beat, where the page rests
  // (and where reduced motion holds it).
  poses: {
    carton: [
      // Turning slowly to and fro while the page rests at the top: its front always in view,
      // the name down its side coming round and going, the light running over the foil.
      [at("hero", 0), { turn: FRONT, peel: 0, open: 0, variant: "green", drag: 0, rock: 0.4, pick: 0 }],
      [at("hero", 0.6), { rock: 0.4 }],
      [at("hero", 0.9), { turn: FRONT, rock: 0 }],
      // The top opens on its tuck, the dust flaps part, the inner bag comes up.
      [at("inside", 0.1), { open: 0 }],
      [at("inside", 0.44), { open: 1 }],
      [at("inside", 0.92), { open: 1, turn: FRONT }],
      // Shut again, and round to the side that says how to brew it.
      [at("cup", 0.2), { open: 0 }],
      [at("cup", 0.42), { turn: BREW }],
      [at("cup", 0.9), { turn: BREW, variant: "green", pick: 0 }],
      // A full turn into the second blend (the picture changes at the fastest point), and from
      // there the blend on show is the visitor's to choose (routes/HomeRoute.js).
      [at("blends", 0.4), { turn: FRONT + TURN, variant: "dusk", pick: 1 }],
      [at("blends", 0.9), { turn: FRONT + TURN, variant: "dusk" }],
      // And another into the third, where the visitor may turn it.
      [at("yours", 0.4), { turn: FRONT + 0.3 + 2 * TURN, variant: "marigold", drag: 0 }],
      [at("yours", 0.5), { drag: 1 }],
    ],
    // What rises out of the open carton: nothing until the top is open, all of it by the middle
    // of the beat, gone as it shuts.
    rise: [
      [at("inside", 0.24), { amount: 0 }],
      [at("inside", 0.48), { amount: 1 }],
      [at("cup", 0.04), { amount: 1 }],
      [at("cup", 0.2), { amount: 0 }],
    ],
    // The steam off the cup, thicker while the page is at the cup.
    steam: [
      [at("hero", 0), { amount: 0.55 }],
      [at("cup", 0.1), { amount: 0.55 }],
      [at("cup", 0.45), { amount: 1 }],
      [at("blends", 0.1), { amount: 0.55 }],
    ],
  },
  // At the end the carton leaves the rail for the box the page keeps beside the last words.
  stand: { amount: (t) => ease(t, at("yours", 0.12), at("yours", 0.45)), eye: [cx - 1.0, 2.0, 4.6], foot: CARTON.at, height: CARTON.height, width: Math.hypot(CARTON.width, CARTON.depth) },
  labels: [
    { id: "bag", title: "an inner bag", detail: "keeps the scent in", anchor: [cx + 0.1, top + 0.12, cz], from: at("inside", 0.44), to: at("inside", 0.95), side: "right", kind: "lead" },
    { id: "brew", title: "three minutes", detail: "at eighty degrees", anchor: [CUP.at[0], CUP.at[1] + CUP.height, CUP.at[2] - CUP.radius], from: at("cup", 0.44), to: at("cup", 0.95), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
