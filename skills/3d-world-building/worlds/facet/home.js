import { PLACES } from "../world/world.js"
import { rail, stop, timeline, toward } from "./rig.js"

const beats = [
  { key: "hero", chapter: "ring" },
  { key: "cut", chapter: "cut" },
  { key: "through", chapter: "inside" },
  { key: "worn", chapter: "light" },
]
const at = timeline(beats)
const { sin, cos, PI } = Math
const plus = (a, b, by = 1) => a.map((value, axis) => value + b[axis] * by)
// The view from `far` off, so many degrees up and round.
export const from = (target, far, up, round = 0) => plus(target, [sin(round) * cos((up * PI) / 180), sin((up * PI) / 180), cos(round) * cos((up * PI) / 180)], far)

// In the slate the ring stands a little back. On the pale stone it lies as a ring does, on the edge
// of its head and the back of its band, so its stone looks out and a little up.
const TIP = 0.185
const HEADING = -0.42
const STANDS = { at: [0, 0.6, 0], turn: [0.593, 0.3, 0], open: 0 }
const LIES = { at: [PLACES.pale[0], 0.286, -0.6], turn: [PI / 2 - TIP, HEADING, 0], open: 0 }
const AXIS = [sin(HEADING) * cos(TIP), sin(TIP), cos(HEADING) * cos(TIP)]
const RISEN = [0, 1.3, 0] // the ring, clear of the slate: left in it, it would look bitten off once that is dark
const FREE = plus(RISEN, [0, 2.12, 0.2]) // the stone, clear of its claws
const LIFT = plus(FREE, [-0.5, -0.52, 0]) // and what is looked at then: the ring to the right, the words beside it
const TALL = plus(FREE, [-0.08, -0.78, 0]) // and on a tall window, the words within the ring
const SEAT = plus(LIES.at, AXIS, 1.5) // and home again, on the pale stone

// Close over its table the picture is all stone. There, unseen, camera and stone go together from
// the one place to the other (`carry`, read by facet/Jewel.js), and the ring is put down round it.
const INSIDE = plus(FREE, AXIS, 1.02)
const OUTSIDE = plus(SEAT, AXIS, 1.02)
const inward = toward(INSIDE, FREE)
const TABLE = [PLACES.pale[0] + 0.1, 0, 0.42]
const BACK = [15.45, 3.95, 5.6]
const [LEAVES, LANDS] = [at("worn", -0.08), at("worn", 0.06)]
const INWARD = [
  rail(at("through", 0.3), plus(INSIDE, AXIS, 0.17), inward, 24),
  rail(LEAVES, INSIDE, inward, 24),
  rail(LANDS, OUTSIDE, inward, 24),
]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "ring", label: "Ring" },
    { id: "cut", label: "Cut" },
    { id: "inside", label: "Inside" },
    { id: "light", label: "Light" },
  ],
  sides: { hero: "center", cut: "left", through: "center", worn: "center" },
  cue: "hero",
  cueText: "scroll",
  camera: [
    ...stop(from([-0.29, 0.71, 0], 6.55, 37), from([-0.29, 0.66, 0], 6.4, 37), [-0.29, 0.66, 0], 24, at("hero", 0), at("hero", 0.8)),
    ...stop(from(LIFT, 5.05, 8), from(LIFT, 4.85, 8), LIFT, 24, at("cut", 0.34), at("cut", 0.85)),
    ...INWARD,
    ...stop(from(TABLE, 7.5, 39), from(TABLE, 7.2, 39), TABLE, 24, at("worn", 0.42), at("worn", 0.95)),
  ],
  // On a tall window the ring stands above its words, and comes down to the middle as they go. Out of
  // the stone again the camera keeps to it until there is room for the ring.
  cameraPortrait: [
    ...stop(from([0.05, 0.1, 0.5], 9.2, 37), from([0.05, 0.52, 0.17], 8.8, 37), [0.05, 0.08, 0.5], 30, at("hero", 0), at("hero", 0.8)),
    ...stop(from(TALL, 5.85, 8), from(TALL, 5.6, 8), TALL, 30, at("cut", 0.34), at("cut", 0.85)),
    ...INWARD,
    rail(at("worn", 0.26), BACK, toward(BACK, [15.58, 0.3, 0.95]), 27),
    ...stop(from([15.93, 0, 1.15], 9.6, 41), from([15.93, 0, 1.15], 9.3, 41), [15.93, 0, 1.15], 30, at("worn", 0.42), at("worn", 0.95)),
  ],
  daylight: [[0, 0]],
  lens: { focus: [[0, [0, 2.0, 0.6]], [at("cut", 0), [0, 2.0, 0.6]], [at("cut", 0.35), FREE], [at("through", 0), FREE], [at("through", 0.3), 0.85], [LANDS, 0.85], [LANDS + 0.01, SEAT]], blur: [[0, 0.8], [at("hero", 0.9), 0.8], [at("cut", 0.2), 0], [LANDS, 0], [at("worn", 0.4), 0.7]] },
  carry: { from: LEAVES, to: LANDS, start: INSIDE, by: toward(FREE, SEAT) },
  // Where the ring is, and how far its claws are open.
  ring: [
    [0, STANDS],
    [at("hero", 0.8), { turn: [0.593, 0.37, 0] }],
    [at("cut", -0.1), { open: 0 }],
    [at("cut", 0.3), { at: RISEN, turn: [0.08, -0.42, 0], open: 1 }],
    [(LEAVES + LANDS) / 2, { open: 1 }],
    [(LEAVES + LANDS) / 2 + 0.001, LIES],
  ],
  // The black behind it.
  cloth: [[at("cut", 0.02), { down: 0 }], [at("cut", 0.24), { down: 1 }]],
  // `free` 0 in its claws, 1 where it says; `spin` turns it about its own middle line.
  stone: [
    [at("cut", 0.02), { free: 0, at: FREE, turn: [0.34, 0, 0], spin: 0 }],
    [at("cut", 0.42), { free: 1, spin: 0.5 }],
    [at("cut", 0.85), { spin: 0.9 }],
    [at("through", 0.28), { turn: [PI / 2 - TIP, HEADING, 0], spin: 1.6 }],
    [LEAVES - 0.02, { spin: PI }],
  ],
  // Which way round the lamp stands (radians from the front), how high, how far off, how bright; and
  // how much there is of the blue one along the slate.
  lamp: [
    [at("hero", 0.7), { round: -2.31, high: 0.62, far: 11.4, power: 280, blue: 1 }],
    [at("cut", 0.3), { power: 8, blue: 0 }],
    [LEAVES, { power: 8 }],
    [LANDS, { round: -2.1, high: 0.5, far: 7.6, power: 0, blue: 0 }],
    [at("worn", 0.3), { power: 205 }],
    [at("worn", 0.98), { round: -3.1 }, "linear"],
  ],
  labels: [
    { id: "crown", title: "Crown", detail: "Where light comes in", anchor: plus(FREE, [0.29, 0.02, 0.22]), from: at("cut", 0.4), to: at("cut", 0.86), side: "right", kind: "lead", wide: true },
    { id: "table", title: "Table", detail: "The flat top", anchor: plus(FREE, [-0.21, 0.12, 0.2]), from: at("cut", 0.43), to: at("cut", 0.86), side: "left", kind: "note", loose: true },
    { id: "girdle", title: "Girdle", detail: "The edge the claws hold", anchor: plus(FREE, [-0.45, -0.02, 0.04]), from: at("cut", 0.46), to: at("cut", 0.86), side: "left", kind: "note", loose: true, wide: true },
    { id: "pavilion", title: "Pavilion", detail: "Where light is turned back", anchor: plus(FREE, [0.1, -0.22, 0.07]), from: at("cut", 0.49), to: at("cut", 0.86), side: "below", kind: "note" },
  ],
}

export const JOURNEYS = [HOME]
