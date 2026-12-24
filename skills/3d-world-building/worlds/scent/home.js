import { phoneStop, stop, timeline } from "./rig.js"

const beats = [
  { key: "hero", chapter: "bottle" },
  { key: "stopper", chapter: "stopper" },
  { key: "notes", chapter: "notes" },
  { key: "yours", chapter: "yours" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "bottle", label: "Bottle" },
    { id: "stopper", label: "Stopper" },
    { id: "notes", label: "Notes" },
    { id: "yours", label: "Yours" },
  ],
  sides: { hero: "none", stopper: "right", notes: "center", yours: "center" },
  // The first words stand under the stones and the title, which do not move with the page: they go as soon
  // as it is moved, before they come to either.
  words: { hero: [0, 0.04] },
  cue: "hero",
  cueText: "scroll to open it",
  camera: [
    ...stop([0, 2.0, 6.9], [0, 1.96, 6.72], [0, 0.62, 0], 37, at("hero", 0), at("hero", 0.75)),
    ...stop([1.8, 2.25, 3.19], [1.75, 2.24, 3.08], [0.56, 1.74, -0.2], 34, at("stopper", 0.3), at("stopper", 0.85)),
    ...stop([8.38, 0.88, 5.95], [8.38, 0.87, 5.75], [8.38, 0.8, 0], 33, at("notes", 0.3), at("notes", 0.8)),
    ...stop([18.9, 3.3, 9.0], [18.9, 3.25, 8.8], [18.9, 1.75, -0.75], 34, at("yours", 0.35), at("yours", 0.92)),
  ],
  cameraPortrait: [
    ...stop([0, 2.6, 10.2], [0, 2.56, 10.0], [0, 0.97, 0], 44, at("hero", 0), at("hero", 0.75)),
    ...phoneStop([0.18, 1.72, 0], 6.4, 0.4, 0.5, at("stopper", 0.3), at("stopper", 0.85)),
    ...stop([4.4, 1.42, 7.1], [4.491, 1.377, 6.927], [8.327, -0.092, 0.13], 48, at("notes", 0.3), at("notes", 0.8)),
    ...phoneStop([18.9, 1.3, -0.75], 7.2, 0.3, 1.5, at("yours", 0.35), at("yours", 0.92)),
  ],
  daylight: [[0, 0], [at("notes", 0.1), 0], [at("notes", 0.8), 1]],
  sunSpin: () => 4.02,
  // Where the bottle stands, and when its title does.
  stands: (t) => (t < at("notes", 0.5) ? "water" : "stone"),
  letters: [[at("hero", 0.5), 1], [at("hero", 0.8), 0]],
  // When the drop under the stopper is let go, back into the bottle.
  falls: at("stopper", 0.88),
  lens: {
    focus: [[at("hero", 0.75), [0, 0.7, 0.3]], [at("stopper", 0.3), [0, 1.6, 0.1]], [at("stopper", 0.85), [0, 1.6, 0.1]], [at("notes", 0.3), [8, 0.3, 0.5]], [at("notes", 0.8), [8, 0.3, 0.5]], [at("yours", 0.35), [18.9, 0.9, -0.4]]],
    blur: [[at("stopper", 0.85), 0.9], [at("notes", 0.3), 0.5], [at("notes", 0.8), 0.5], [at("yours", 0.35), 0.9]],
  },
  // It is drawn straight up out of the neck, and then to one side.
  poses: {
    stopper: [
      [at("stopper", 0), { at: [0, 0, 0], turn: [0, 0, 0] }],
      [at("stopper", 0.35), { at: [0, 0.5, 0], turn: [0, -0.4, 0] }, "in"],
      [at("stopper", 0.65), { at: [0.17, 0.66, 0], turn: [0, -0.8, -0.34] }, "out"],
      [at("notes", 0.2), { at: [0.17, 0.66, 0], turn: [0, -0.8, -0.34] }],
      [at("notes", 0.5), { at: [0, 0, 0], turn: [0, 0, 0] }],
    ],
  },
  labels: [
    { id: "lime", title: "Lime", anchor: [8.02, 0.82, -0.05], from: at("notes", 0.34), to: at("notes", 0.92), side: "right", kind: "lead", wide: true },
    { id: "stone", title: "Wet stone", anchor: [8.45, 0.33, -0.42], from: at("notes", 0.42), to: at("notes", 0.92), side: "right", kind: "note", wide: true },
    { id: "fig", title: "Fig leaf", anchor: [9.46, 1.04, -0.5], from: at("notes", 0.5), to: at("notes", 0.92), side: "left", kind: "note", wide: true },
  ],
}

export const JOURNEYS = [HOME]
