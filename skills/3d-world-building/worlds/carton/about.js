import { CARTON, EVERYTHING, NET } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The second page: how the carton is made. It turns square on and unfolds into its sheet, each
// panel and flap named where it lies; then it folds up again and the camera comes close to its
// name, the carton turning a little to and fro so the light runs over the foil and the embossing.
const beats = [
  { key: "intro", chapter: "made" },
  { key: "net", chapter: "made" },
  { key: "foil", chapter: "made" },
]
const at = timeline(beats)
const [cx, foot, cz] = CARTON.at
const middle = foot + CARTON.height / 2
const front = cz + CARTON.depth / 2
const netMiddle = NET.foot + NET.up / 2
const netX = NET.left + NET.across / 2
// The name on the front, pressed in foil: a sixth of the way down from the top.
const name = foot + CARTON.height * 0.84

// A note on each part of the sheet, while the sheet is out, pinned at an edge of the part so its
// words stand on the paper beside the sheet and not over its print.
const [W, H, D] = NET.size
const [, rowMiddle] = NET.faces.front
const part = (id, title, anchor, side, wide) => ({ id, title, anchor: [...anchor, NET.z], from: at("net", 0.42), to: at("net", 0.94), side, kind: "note", wide })
const PARTS = [
  part("front", "front", [NET.faces.front[0], rowMiddle + H / 2 - 0.02], "left"),
  part("side", "side", [NET.left + 0.02, rowMiddle], "left", true),
  part("back", "back", [NET.faces.back[0], rowMiddle - H / 2 + 0.02], "below", true),
  part("lid", "lid and tuck", [NET.faces.top[0] + W / 2 - 0.02, NET.faces.top[1]], "right"),
  part("dust", "dust flap", [NET.faces.dust[0], NET.faces.dust[1]], "left", true),
  part("glue", "glue flap", [NET.faces.glue[0], rowMiddle], "right", true),
]

export const ABOUT = {
  id: "about",
  poster: "/posters/about.jpg",
  beats,
  chapters: [{ id: "made", label: "How it is made" }],
  camera: [
    ...stop([-1.1, 2.2, 5.3], [-1.02, 2.17, 5.08], [cx - 0.9, middle + 0.02, cz], 32, at("intro", 0), at("intro", 0.85)),
    // Square to the sheet, all of it, on the right of the copy.
    ...stop([0.35, 1.8, 7.4], [0.42, 1.78, 7.15], [netX - 1.25, netMiddle - 0.05, NET.z], 36, at("net", 0.15), at("net", 0.9)),
    // Close on the name, a little from the left so the foil has a light to catch.
    ...stop([0.1, name + 0.2, 2.5], [0.16, name + 0.19, 2.38], [cx - 0.42, name - 0.14, front], 30, at("foil", 0.15), at("foil", 0.9)),
  ],
  // A phone: the carton, then its whole sheet, then its name close, above the copy.
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 5.8, 0.34, 0.8, at("intro", 0), at("intro", 0.85)),
    ...phoneStop([netX, netMiddle, cz], 9.4, 0.3, 0.5, at("net", 0.15), at("net", 0.9)),
    ...phoneStop([cx, name - 0.2, front], 2.6, 0.34, 0.25, at("foil", 0.15), at("foil", 0.9)),
  ],
  daylight: [[0, 1]],
  stops: true,
  // A visit opens on the scene in a small window, which grows to the whole screen.
  arrive: { by: "frame", from: [0.66, 0.5], portrait: [0.5, 0.34] },
  leave: { by: "wipe" },
  parallax: 0.24,
  // Sharp on the carton and soft behind; all of it sharp while the sheet is out, which is
  // there to be read; and close on the name at the end, the backdrop gone soft.
  lens: {
    focus: [[at("intro", 0), [cx, middle, front]], [at("foil", 0.1), [cx, middle, front]], [at("foil", 0.4), [cx, name, front]]],
    blur: [[at("intro", 0), 0.6], [at("intro", 0.9), 0.6], [at("net", 0.2), 0], [at("net", 0.9), 0], [at("foil", 0.35), 0.85]],
  },
  world: () => EVERYTHING,
  poses: {
    carton: [
      [at("intro", 0), { turn: 0.5, peel: 0, open: 0, variant: "green", drag: 0, rock: 0 }],
      [at("intro", 0.9), { turn: 0 }],
      // Each move is done by the middle of its beat, where the page rests.
      [at("net", 0.08), { peel: 0 }],
      [at("net", 0.42), { peel: 1 }],
      [at("net", 0.84), { peel: 1 }],
      [at("foil", 0.1), { peel: 0, turn: 0, rock: 0 }],
      [at("foil", 0.4), { turn: 0.2, rock: 0.26 }],
    ],
    steam: [[at("intro", 0), { amount: 0.5 }]],
  },
  labels: [
    { id: "flat", title: "one sheet", detail: "printed, cut, creased", anchor: [NET.faces.base[0], NET.foot + 0.02, NET.z], from: at("net", 0.42), to: at("net", 0.94), side: "below", kind: "lead" },
    ...PARTS,
    { id: "name", title: "pressed foil", detail: "shines as it turns", anchor: [cx + CARTON.width / 2 + 0.03, name, front], from: at("foil", 0.44), to: at("foil", 0.98), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
