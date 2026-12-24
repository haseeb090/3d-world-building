import { COUNTER, MACHINE, SERVED, SUN_SPIN } from "../bar/room.js"
import { GROUPS, underGroup } from "../bar/machine.js"
import { k, stop, timeline } from "./rig.js"

// The home journey: the room with the sun across it; along the counter to what was baked; close
// under the machine while a cup is poured; and that cup on the table by the window.
const beats = [
  { key: "hero", chapter: "room" },
  { key: "counter", chapter: "counter" },
  { key: "pour", chapter: "pour" },
  { key: "window", chapter: "window" },
]
const at = timeline(beats)

// The cup under the right-hand group.
const CUP = underGroup(GROUPS[1], MACHINE, 0.115)
const near = (point, by) => point.map((value, axis) => value + by[axis])
// The lens rests on one thing for a while.
const hold = (key, from, to, point) => [[at(key, from), point], [at(key, to), point]]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "room", label: "Morning" },
    { id: "counter", label: "Counter" },
    { id: "pour", label: "Pour" },
    { id: "window", label: "Window" },
  ],
  sides: { hero: "right", counter: "right", pour: "right", window: "left" },
  cue: "hero",
  cueText: "scroll",
  camera: [
    ...stop([1.42, 1.48, 2.05], [1.38, 1.475, 2.0], [-0.7, 1.62, -0.72], 32, at("hero", 0), at("hero", 0.7)),
    ...stop([0.84, 1.4, 0.72], [0.81, 1.395, 0.685], [0.22, 1.23, -0.36], 32, at("counter", 0.3), at("counter", 0.8)),
    ...stop(near(CUP, [0.07, 0.125, 0.385]), near(CUP, [0.067, 0.122, 0.37]), near(CUP, [0.04, 0.026, 0]), 31, at("pour", 0.25), at("pour", 0.85)),
    // Round by the windows, to the table under them.
    k(at("window", 0.05), [-1.75, 1.32, 1.05], [-3.6, 1.1, 1.0], 32),
    ...stop([-3.225, 0.935, 0.07], [-3.24, 0.93, 0.1], [-3.287, 0.84, 0.656], 28, at("window", 0.3), at("window", 0.9)),
  ],
  // On a phone each thing stands over its words.
  cameraPortrait: [
    ...stop([-0.62, 1.56, 2.05], [-0.627, 1.55, 2.0], [-0.979, 1.189, -0.556], 44, at("hero", 0), at("hero", 0.7)),
    ...stop([1.2, 1.62, 0.25], [1.17, 1.61, 0.235], [0.144, 1.052, -0.316], 46, at("counter", 0.3), at("counter", 0.8)),
    // (Past the lever as it is drawn down.)
    k(at("pour", 0.07), [-0.04, 1.5, 0.34], [-0.72, 1.36, -0.42], 44),
    ...stop([-0.66, 1.36, 0.05], [-0.665, 1.35, 0.03], [-0.733, 1.143, -0.439], 40, at("pour", 0.25), at("pour", 0.85)),
    k(at("window", 0.05), [-1.75, 1.32, 1.05], [-3.6, 1.1, 1.0], 44),
    ...stop([-3.24, 1.0, -0.02], [-3.245, 0.99, 0.0], [-3.338, 0.734, 0.614], 40, at("window", 0.3), at("window", 0.9)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => SUN_SPIN,
  lens: {
    focus: [
      ...hold("hero", 0, 0.7, near(MACHINE.at, [0.1, 0.5, 0.2])),
      ...hold("counter", 0.25, 0.85, [0.12, COUNTER.high + 0.1, -0.28]),
      ...hold("pour", 0.2, 0.9, CUP),
      // (On the way round the room is seen as a whole, the name on its windows with it.)
      [at("window", 0.05), [-3.8, 1.2, 0.9]],
      ...hold("window", 0.25, 1, near(SERVED, [0, 0.03, 0])),
    ],
    blur: [[0, 0.8], [at("counter", 0.3), 1], [at("counter", 0.8), 1], [at("pour", 0.2), 1.4], [at("pour", 0.86), 1.4], [at("pour", 0.95), 0.4], [at("window", 0.1), 0.4], [at("window", 0.3), 1.2]],
  },
  labels: [],
  // Metres round the view that the sun's shadows are worked out for (bar/Bar.js): the closer the
  // view, the finer they are.
  shadows: [[at("hero", 0.7), 6.6], [at("counter", 0.3), 3.4], [at("pour", 0.2), 2.5], [at("pour", 0.85), 2.5], [at("window", 0), 3.4], [at("window", 0.3), 3]],
}

export const JOURNEYS = [HOME]
