import { bearing, rail, timeline } from "./rig.js"

// The home journey: one flight through four photographs. In each the camera rests, drifting a
// little, while the words are read; then it goes on into the photograph, past its nearest things,
// and the next is there behind them. Three passages, each through something else:
//   the lake to the gorge    past the trunk of the larch, which crosses the view close to the lens
//   the gorge to the forest  up the river and into its mist, which thins on the forest
//   the forest to the ridges down through the ferns, and out under them into the evening
const beats = [
  { key: "hero", chapter: "lake" },
  { key: "gorge", chapter: "gorge" },
  { key: "forest", chapter: "forest" },
  { key: "ridges", chapter: "ridges" },
]
const at = timeline(beats)
// Where the camera is in a photograph's own metres, and how far right and up of its middle it looks.
const eye = (t, pos, yaw, pitch) => rail(t, pos, bearing(yaw, pitch, 10))

// The rail of the world has nothing to look at: it carries the lens, which never sees more across than
// the photograph coming up has, and its length sets how long each passage takes at the least, however
// hard the page is thrown.
const go = (t, z, fov) => rail(t, [0, 0, -z], [0, 0, -10], fov)

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "lake", label: "Lake" },
    { id: "gorge", label: "Gorge" },
    { id: "forest", label: "Forest" },
    { id: "ridges", label: "Ridges" },
  ],
  sides: { hero: "center", gorge: "left", forest: "left", ridges: "left" },
  // While the camera rests. The way between two photographs is left to the pictures.
  words: { hero: [0, 0.44], gorge: [0.32, 0.64], forest: [0.32, 0.64], ridges: [0.36, 1] },
  sceneMoves: "ride",
  cue: "hero",
  cueText: "scroll to go in",
  camera: [
    go(0, 0, 43.5), go(at("hero", 0.5), 4, 43.5),
    go(at("gorge", 0.35), 200, 48), go(at("gorge", 0.62), 204, 48),
    go(at("forest", 0.08), 353, 38.4), go(at("forest", 0.35), 440, 37.6), go(at("forest", 0.62), 444, 37.6),
    go(at("ridges", 0.05), 580, 27.2), go(at("ridges", 0.35), 650, 26.6), go(at("ridges", 0.95), 654, 26.6),
  ],
  // A phone sees a tall slice of each photograph, and no more of its height than there is.
  cameraPortrait: [
    go(0, 0, 52), go(at("hero", 0.5), 4, 52),
    go(at("gorge", 0.35), 200, 58), go(at("gorge", 0.62), 204, 58), go(at("gorge", 0.9), 330, 48),
    go(at("forest", 0.35), 440, 44), go(at("forest", 0.62), 444, 44),
    go(at("ridges", 0.05), 580, 38), go(at("ridges", 0.35), 650, 37), go(at("ridges", 0.95), 654, 37),
  ],
  eyes: {
    lake: [
      eye(0, [0, 0, 0], -1, 14),
      eye(at("hero", 0.5), [0.02, -0.15, -0.35], -0.5, 13.5),
      eye(at("hero", 0.72), [0.35, -0.4, -0.85], 9, 8),
      eye(at("hero", 0.9), [1.2, -0.45, -1.5], 22, 6),
      eye(at("gorge", 0.08), [2.15, -0.5, -2.4], 28, 4),
      eye(at("gorge", 0.25), [2.9, -0.5, -3.6], 30, 4),
    ],
    gorge: [
      eye(at("hero", 0.6), [-0.42, 0, 0.28], -26, 4),
      eye(at("hero", 0.72), [-0.35, 0, 0.22], -21, 4),
      eye(at("hero", 0.9), [-0.17, 0, 0.04], -8, 4),
      // (By the time the trunk has gone by, the photograph's own edge is out of the window on the left.)
      eye(at("gorge", 0.03), [-0.01, 0, -0.1], -3.5, 4),
      eye(at("gorge", 0.35), [0.04, 0, -0.15], -3.5, 4),
      eye(at("gorge", 0.62), [0.1, 0.02, -0.32], -3.5, 4),
      // Up the river, a man's height over it: it rises as it goes from where the photograph was taken.
      eye(at("gorge", 0.8), [0.25, 0.25, -4], 1, 4),
      eye(at("gorge", 0.92), [0.55, 0.6, -9], 2, 3.5),
      eye(at("forest", 0.04), [0.9, 1, -15.5], 2, 3.5),
      eye(at("forest", 0.16), [1.05, 1.4, -21], 2, 3.5),
      eye(at("forest", 0.24), [1.1, 1.65, -25], 2, 3.5),
    ],
    forest: [
      eye(at("gorge", 0.74), [-0.1, 0, 1.2], 7, 1),
      eye(at("forest", 0.02), [-0.1, 0.1, 0.75], 5, 1.5),
      eye(at("forest", 0.12), [-0.07, 0.08, 0.5], 0.5, 2),
      eye(at("forest", 0.24), [-0.03, 0.03, 0.2], 0, 2.6),
      eye(at("forest", 0.38), [0, 0, 0], 0, 3),
      eye(at("forest", 0.62), [0.1, -0.05, -0.15], 0, 3),
      // Down through the ferns, and out under them.
      eye(at("forest", 0.78), [0.12, -0.42, -0.4], 0, 1),
      eye(at("forest", 0.92), [0.16, -1.15, -0.68], 0, -2),
      eye(at("ridges", 0.02), [0.2, -1.75, -0.82], 0, -3),
      eye(at("ridges", 0.14), [0.24, -2.45, -0.92], 0, -3),
      eye(at("ridges", 0.29), [0.28, -3.15, -1], 0, -2),
    ],
    ridges: [
      eye(at("forest", 0.98), [-0.1, 0.75, 0.1], 0, 7),
      eye(at("ridges", 0.2), [-0.05, 0.15, 0.05], 0, 6),
      eye(at("ridges", 0.42), [0, -0.25, 0], 0, 4),
      eye(at("ridges", 0.95), [0.25, -0.2, -0.3], 0, 4),
    ],
  },
  eyesPortrait: {
    lake: [
      eye(0, [0, 0, 0], 3, 12),
      eye(at("hero", 0.5), [0.02, -0.15, -0.35], 3.5, 11.5),
      eye(at("hero", 0.72), [0.35, -0.4, -0.85], 11, 8),
      eye(at("hero", 0.9), [1.2, -0.45, -1.5], 22, 6),
      eye(at("gorge", 0.08), [2.15, -0.5, -2.4], 28, 4),
      eye(at("gorge", 0.25), [2.9, -0.5, -3.6], 30, 4),
    ],
    forest: [
      eye(at("gorge", 0.74), [-0.1, 0, 1.2], 7, -3),
      eye(at("forest", 0.04), [-0.1, 0.1, 0.7], 7, -3),
      eye(at("forest", 0.2), [-0.05, 0.05, 0.3], 7, -1.5),
      eye(at("forest", 0.38), [0, 0, 0], 7, 0),
      eye(at("forest", 0.62), [0.1, -0.05, -0.15], 7, 0),
      eye(at("forest", 0.78), [0.12, -0.42, -0.4], 4, -1),
      eye(at("forest", 0.92), [0.16, -1.15, -0.68], 0, -3),
      eye(at("ridges", 0.02), [0.2, -1.75, -0.82], 0, -3),
      eye(at("ridges", 0.14), [0.24, -2.45, -0.92], 0, -3),
      eye(at("ridges", 0.29), [0.28, -3.15, -1], 0, -2),
    ],
    ridges: [
      eye(at("forest", 0.98), [-0.1, 0.75, 0.1], 2.5, 6),
      eye(at("ridges", 0.2), [-0.05, 0.15, 0.05], 2.5, 5),
      eye(at("ridges", 0.42), [0, -0.25, 0], 2.5, 3.5),
      eye(at("ridges", 0.95), [0.25, -0.2, -0.3], 2.5, 3.5),
    ],
  },
  poses: {
    lake: [
      [0, { show: 1, focus: 0.6, blur: 0.36, mist: 0.05 }],
      [at("hero", 0.32), { focus: 0.1, blur: 0.2 }],
      [at("hero", 0.5), { blur: 0.25 }],
      [at("hero", 0.8), { blur: 1 }],
      [at("gorge", 0.24), { show: 1 }],
      [at("gorge", 0.25), { show: 0 }],
    ],
    gorge: [
      [at("hero", 0.6), { show: 0, focus: 0.4, blur: 1, mist: 0.07 }],
      [at("hero", 0.61), { show: 1 }],
      [at("gorge", 0.1), { focus: 0.4 }],
      [at("gorge", 0.4), { focus: 0.1, blur: 0.25 }],
      [at("gorge", 0.62), { mist: 0.1, blur: 0.3 }],
      [at("gorge", 0.85), { mist: 0.3, blur: 1 }],
      [at("forest", 0.2), { show: 1 }],
      [at("forest", 0.24), { show: 0 }],
    ],
    forest: [
      [at("gorge", 0.7), { show: 0, focus: 0.1, blur: 0.5, mist: 0.5 }],
      [at("gorge", 0.82), { show: 1, mist: 0.19 }],
      [at("gorge", 0.92), { mist: 0.14, focus: 0.1 }],
      [at("forest", 0.16), { mist: 0.1, focus: 0.56 }],
      [at("forest", 0.36), { mist: 0.06, focus: 0.56, blur: 0.6 }],
      [at("forest", 0.54), { focus: 0.15, blur: 0.35 }],
      [at("forest", 0.64), { focus: 0.15, blur: 0.35 }],
      [at("forest", 0.88), { focus: 0.72, blur: 0.55 }],
      [at("ridges", 0.02), { focus: 0.72, blur: 0.55 }],
      [at("ridges", 0.2), { focus: 0.1, blur: 1 }],
      [at("ridges", 0.28), { show: 1 }],
      [at("ridges", 0.29), { show: 0 }],
    ],
    ridges: [
      [at("forest", 0.99), { show: 0, focus: 0.02, blur: 1, mist: 0.05 }],
      [at("ridges", 0.01), { show: 1 }],
      [at("ridges", 0.26), { dawn: 0 }],
      [at("ridges", 0.4), { focus: 0.5, blur: 0.1 }],
      [at("ridges", 0.82), { dawn: 1 }],
    ],
  },
  // Dark words on the lake's pale sky, pale words on everything after it (theme.js).
  daylight: [[0, 0], [at("hero", 0.66), 0], [at("hero", 0.8), 1]],
}

export const JOURNEYS = [HOME]
