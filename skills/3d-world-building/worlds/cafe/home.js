import { COUNTER, SEATS, SHELVES } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// The home journey: in at the door, up to the counter, round to the seats in the window, and
// back to the shelves. A room is small, so the ride is short moves and turns at eye height,
// with a wider lens than open country wants. The cups on the counter are set out as the
// visitor reaches it (`b.at(...)` in the world file).
const beats = [
  { key: "hero", chapter: "door" },
  { key: "counter", chapter: "inside" },
  { key: "window", chapter: "inside" },
  { key: "shelves", chapter: "order" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a step apart with the one view. The copy stands in a column on the left, so
// every view is taken from left of its subject, looking a little to the right.
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "door", label: "Door" },
    { id: "inside", label: "Inside" },
    { id: "order", label: "Order" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to come in",
  camera: [
    ...stop([-4.3, 1.6, 3.5], [-3.9, 1.6, 3.0], [COUNTER.x - 1.6, 1.25, COUNTER.z], 62, at("hero", 0), at("hero", 0.85)),
    ...stop([0.2, 1.5, 0.7], [0.5, 1.5, 0.3], [COUNTER.x - 1.0, 1.3, COUNTER.z], 56, at("counter", 0.25), at("counter", 0.85)),
    ...stop([2.6, 1.45, -0.9], [2.3, 1.45, -0.5], [SEATS.x - 1.6, 0.95, 4.0], 60, at("window", 0.3), at("window", 0.85)),
    ...stop([0.0, 1.6, 0.0], [0.3, 1.6, -0.5], [SHELVES.x + 0.2, 2.0, SHELVES.z], 54, at("shelves", 0.3), at("shelves", 0.9)),
  ],
  // Where along the theme's light the page stands: a bright morning throughout.
  daylight: [[0, 0.86], [at("window", 0.5), 1]],
  labels: [
    { id: "room", title: "a room", detail: "walls with openings, a floor, a ceiling", anchor: [3.4, 2.9, -4.3], from: at("hero", 0.2), to: at("hero", 0.95), side: "left", kind: "lead" },
    { id: "cups", title: "set out as you arrive", anchor: [COUNTER.x + 0.5, COUNTER.top + 0.18, COUNTER.z + 0.36], from: at("counter", 0.3), to: at("counter", 0.98), side: "right", kind: "lead" },
    { id: "light", title: "light through the openings", anchor: [-1.2, 0.6, 2.2], from: at("window", 0.2), to: at("window", 0.98), side: "right", kind: "lead" },
    { id: "jars", title: "a shelf of jars", detail: "one short loop", anchor: [SHELVES.x + 1.2, 2.3, SHELVES.z], from: at("shelves", 0.2), to: at("shelves", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
