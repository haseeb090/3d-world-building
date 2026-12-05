import { GATE, HALL, POND } from "../world/world.js"
import { stop, timeline } from "./rig.js"

// The home journey: through the gate, down the lantern path, past the pond, to the hall. On
// foot all the way, at eye height, so nothing here is seen from above: the place is met as a
// visitor meets it. Everything stands from the start, so this journey builds nothing.
const beats = [
  { key: "hero", chapter: "gate" },
  { key: "path", chapter: "approach" },
  { key: "pond", chapter: "approach" },
  { key: "hall", chapter: "hall" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "gate", label: "Gate" },
    { id: "approach", label: "Approach" },
    { id: "hall", label: "Hall" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to walk in",
  camera: [
    ...stop([-3.2, 2.0, 30], [-3.0, 2.0, 22], [-7, 4.2, GATE.z], 50, at("hero", 0), at("hero", 0.85)),
    // The stops stand between lanterns, never beside one: a thing a metre from the lens fills the view.
    ...stop([-1.4, 1.9, -19], [-1.4, 1.9, -24.5], [0.6, 2.4, -70], 52, at("path", 0.25), at("path", 0.85)),
    ...stop([1.0, 2.2, -33], [1.5, 2.2, -36.5], [POND.x - 14, 0.4, POND.z + 2], 50, at("pond", 0.25), at("pond", 0.85)),
    ...stop([-9, 2.4, -92], [-8, 2.4, -99], [4, HALL.floor + 6.5, HALL.z], 48, at("hall", 0.3), at("hall", 0.9)),
  ],
  // Where along the theme's light the page stands: late light at the gate, full day at the hall.
  daylight: [[0, 0.58], [at("pond", 0), 0.72], [at("hall", 0.4), 0.92]],
  labels: [
    { id: "gate", title: "the gate", detail: "eight boxes and two posts", anchor: [3.3, 7.4, GATE.z], from: at("hero", 0.2), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "lanterns", title: "one lantern", detail: "set down eighteen times", anchor: [5.6, 2.8, -44], from: at("path", 0.15), to: at("path", 0.98), side: "right", kind: "lead" },
    { id: "bridge", title: "a railing along a curve", anchor: [POND.x - 3, 2.3, POND.z + 2], from: at("pond", 0.15), to: at("pond", 0.98), side: "right", kind: "lead" },
    { id: "roof", title: "a swept roof", detail: "one call to the builder", anchor: [10, HALL.floor + 9.5, HALL.z + 6], from: at("hall", 0.15), to: at("hall", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
