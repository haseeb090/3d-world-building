import { stop, timeline } from "./rig.js"

// The home journey: an app, seen as any app is; the same app from the side, where it is a stack of
// glass; one card of it close to; and the app at three sizes.
const beats = [
  { key: "hero", chapter: "app" },
  { key: "apart", chapter: "glass" },
  { key: "card", chapter: "card" },
  { key: "sizes", chapter: "sizes" },
]
const at = timeline(beats)
const STANDS = 1.1 // how high the middle of the wide app is

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "app", label: "App" },
    { id: "glass", label: "Glass" },
    { id: "card", label: "Card" },
    { id: "sizes", label: "Sizes" },
  ],
  sides: { hero: "center", apart: "center", card: "center", sizes: "center" },
  words: { apart: [0.38, 0.84] }, // (sooner, they would still be on their way up, over the glass)
  cue: "hero",
  cueText: "scroll",
  camera: [
    ...stop([-1.75, 1.36, 6.4], [-1.72, 1.36, 6.29], [0.2, 1.33, 0], 38.2, at("hero", 0), at("hero", 0.6)),
    ...stop([-2.48, 1.92, 4.75], [-2.36, 1.88, 4.65], [0.04, 1.14, 0.45], 40.5, at("apart", 0.35), at("apart", 0.84)),
    ...stop([1.95, 1.5, 1.62], [1.9, 1.49, 1.57], [1.06, 1.86, 0.05], 40, at("card", 0.38), at("card", 0.85)),
    ...stop([-1.4, 2.0, 6.8], [-1.38, 1.98, 6.68], [0.26, 1.2, 0], 35.2, at("sizes", 0.4), at("sizes", 0.95)),
  ],
  // A tall window has the tablet's screen on the stage (`boardsPortrait`), which it can show whole: far
  // enough to the right that its list is where the wide one's is, and the lens finds either. It is seen
  // from the other side, from where its light falls toward the visitor and not out of the picture.
  cameraPortrait: [
    ...stop([3.5, 1.75, 5.6], [3.45, 1.74, 5.5], [1.45, 1.56, 0], 40, at("hero", 0), at("hero", 0.6)),
    ...stop([4.15, 2.45, 4.5], [4.08, 2.41, 4.4], [1.44, 0.99, 0.1], 46.5, at("apart", 0.35), at("apart", 0.84)),
    ...stop([2, 1.5, 1.85], [1.97, 1.5, 1.8], [1.18, 1.52, 0.2], 46, at("card", 0.38), at("card", 0.85)),
    ...stop([3.3, 3.8, 7.6], [3.27, 3.75, 7.48], [1.84, 1.02, 0], 54, at("sizes", 0.4), at("sizes", 0.95)),
  ],
  daylight: [[0, 0]],
  parallax: 0.2, // the glass answers the pointer: what is behind it shifts, and the light slides
  // The sun comes in from behind the app, over its left shoulder.
  sunSpin: () => -1.852,
  // Where each screen stands, and how far its layers are apart (panes/slabs.js).
  boards: {
    wide: [
      [at("hero", 0.6), { at: [0, STANDS, 0], turn: 0, apart: 0 }],
      [at("apart", 0.42), { apart: 1 }],
      [at("apart", 0.82), { apart: 1 }],
      [at("card", 0.36), { apart: 0.1 }],
      [at("card", 0.88), { at: [0, STANDS, 0], apart: 0.1 }],
      [at("sizes", 0.36), { at: [-0.95, STANDS, -0.35], apart: 0 }],
    ],
    tablet: [[at("card", 0.9), { at: [16, 0.97, 0.35], turn: -0.1, apart: 0 }], [at("sizes", 0.42), { at: [1.05, 0.97, 0.35] }, "out"]],
    phone: [[at("card", 0.94), { at: [17.5, 0.8, 0.68], turn: -0.2, apart: 0 }], [at("sizes", 0.46), { at: [1.96, 0.8, 0.68] }, "out"]],
  },
  boardsPortrait: {
    tablet: [
      [at("hero", 0.6), { at: [1.4, 0.97, 0], turn: 0, apart: 0 }],
      [at("apart", 0.42), { apart: 1 }],
      [at("apart", 0.82), { apart: 1 }],
      [at("card", 0.36), { apart: 0.1 }],
      [at("card", 0.88), { at: [1.4, 0.97, 0], turn: 0, apart: 0.1 }],
      [at("sizes", 0.36), { at: [0.9, 0.97, 0.7], turn: 0.1, apart: 0 }],
    ],
    wide: [[at("card", 0.9), { at: [-14, 1.15, -1.7], turn: 0, apart: 0 }], [at("sizes", 0.42), { at: [1.5, 1.15, -1.7] }, "out"]],
    phone: [[at("card", 0.94), { at: [14, 0.8, 1.7], turn: 0.2, apart: 0 }], [at("sizes", 0.46), { at: [2.35, 0.8, 1.7] }, "out"]],
  },
  ticks: at("card", 0.39),
  lens: {
    focus: [[at("hero", 0.6), [0.2, 1, 0.1]], [at("apart", 0.35), [0.3, 1, 0.3]], [at("apart", 0.9), [0.3, 1, 0.3]], [at("card", 0.3), [1.25, 1.55, 0.15]], [at("card", 0.88), [1.25, 1.55, 0.15]], [at("sizes", 0.4), [1.2, 1, 0.2]]],
    blur: [[at("hero", 0.6), 0.25], [at("apart", 0.35), 0.5], [at("apart", 0.9), 0.5], [at("card", 0.38), 1.2], [at("card", 0.88), 1.2], [at("sizes", 0.15), 0.15]],
  },
}

export const JOURNEYS = [HOME]
