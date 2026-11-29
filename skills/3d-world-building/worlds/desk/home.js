import { LAMP, LAPTOP, NOTEBOOK, PLANT, SHELF, STACK } from "../world/world.js"
import { k, rail, timeline } from "./rig.js"

// The home journey: from above the lamp, down across the things on the desk, to the open
// notebook under it. The world is built at ten times life, so these are the heights of a person
// a few centimetres tall: from a metre and a half above the desk at the start to a few
// centimetres above the page at the end. Each chapter is one object, and the evening in the
// window deepens as the visitor comes down.
const beats = [
  { key: "hero", chapter: "lamp" },
  { key: "books", chapter: "desk" },
  { key: "screen", chapter: "desk" },
  { key: "notebook", chapter: "page" },
]
const at = timeline(beats)
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a short drift apart with the one view. The copy stands in a column on the
// left, so every view is taken from left of its subject, looking a little to the right.
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "lamp", label: "Lamp" },
    { id: "desk", label: "Desk" },
    { id: "page", label: "Page" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to come down",
  camera: [
    ...stop([-13.2, 8.2, 5.0], [-12.8, 7.9, 4.6], [-0.4, 2.4, -1.6], 50, at("hero", 0), at("hero", 0.85)),
    // Out and over the front of the desk, clear of the lamp, on the way down to the books.
    k(at("books", 0.05), [-3.6, 7.4, 7.6], [2.6, 1.2, -1.8], 50),
    ...stop([4.4, 3.8, 4.6], [4.55, 3.65, 4.25], [5.4, 1.4, -2.6], 50, at("books", 0.3), at("books", 0.85)),
    ...stop([-2.2, 2.9, 5.0], [-1.95, 2.8, 4.6], [LAPTOP.at[0] - 0.3, 1.1, LAPTOP.at[2] - 0.95], 50, at("screen", 0.3), at("screen", 0.85)),
    ...stop([-2.2, 4.4, 6.9], [-2.0, 4.1, 6.5], [NOTEBOOK.at[0] + 0.8, 0.2, NOTEBOOK.at[2] - 0.95], 44, at("notebook", 0.3), at("notebook", 0.9)),
  ],
  // Where along the theme's light the page stands: the blue hour at the top, night by the end.
  daylight: [[0, 1], [at("notebook", 0.6), 0.4]],
  labels: [
    { id: "lamp", title: "a lamp that lights it", detail: "one real light, and the sun brought to its side", anchor: LAMP.head, from: at("hero", 0.2), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "books", title: `one book, set down ${COUNT[SHELF.count]} times`, detail: "each its own size and cloth", anchor: [(SHELF.from + SHELF.to) / 2, 2.5, SHELF.z + 0.8], from: at("books", 0.3), to: at("books", 0.98), side: "right", kind: "lead" },
    { id: "plant", title: "a pilea", anchor: [PLANT.at[0] - 0.4, 2.9, PLANT.at[2] + 0.4], from: at("books", 0.4), to: at("books", 0.98), side: "left", kind: "note", wide: true },
    { id: "stack", title: "glasses on the pile", anchor: [STACK.at[0], STACK.top + 0.05, STACK.at[2] + 0.1], from: at("books", 0.45), to: at("books", 0.98), side: "below", kind: "note", wide: true },
    { id: "screen", title: "a screen lit from within", detail: "light of its own, strongest at night", anchor: LAPTOP.screen, from: at("screen", 0.3), to: at("screen", 0.98), side: "right", kind: "lead" },
    { id: "page", title: "your next step", anchor: [NOTEBOOK.at[0] + 1.1, NOTEBOOK.top, NOTEBOOK.at[2] + 0.6], from: at("notebook", 0.35), to: at("notebook", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
