import { CATWALK, CELL, LINE, OPEN, TORCH } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// The home journey: from the catwalk high in the roof, down to the floor beside the presses,
// along the line past the weld cell, to the loading dock, where a door stands open to the yard.
// The camera keeps to the pedestrian aisle on the left of the line and looks across it to the
// right, so the copy's column on the left falls on the aisle and the wall, never on a machine.
// The pallet by the packer is stacked as the visitor walks past it, and the one on the wrapper
// is wrapped as they reach the dock (`b.at(...)` in the world file).
const beats = [
  { key: "hero", chapter: "roof" },
  { key: "line", chapter: "line" },
  { key: "machines", chapter: "line" },
  { key: "dock", chapter: "dock" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}
const EYE = CATWALK.deck + 1.7

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "roof", label: "Roof" },
    { id: "line", label: "Line" },
    { id: "dock", label: "Dock" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to go down",
  camera: [
    // In the front corner of the landing at the head of the catwalk, leaning over its rails (both
    // fall below and beside the view), looking down the length of the hall.
    ...stop([CATWALK.landing[1] - 0.4, EYE, CATWALK.landing[2] + 0.6], [CATWALK.landing[1] - 0.4, EYE, CATWALK.landing[2] + 0.4], [LINE.x + 3, 0.5, -26], 54, at("hero", 0), at("hero", 0.8)),
    // Over the rail and down, between the rows of lamps, to the floor beside the parts waiting
    // for the presses.
    rail(at("hero", 1.05), [-7.8, EYE - 0.9, 11], toward([-7.8, EYE - 0.9, 11], [LINE.x, 1.4, -14]), 54),
    ...stop([-4.4, 2.3, 9.0], [-4.4, 2.3, 7.0], [LINE.x - 1.0, 0.8, -12], 56, at("line", 0.3), at("line", 0.85)),
    ...stop([-3.0, 1.85, CELL.z + 7.6], [-3.0, 1.85, CELL.z + 6.0], [TORCH[0], 1.45, TORCH[2] - 0.6], 52, at("machines", 0.3), at("machines", 0.85)),
    ...stop([-1.4, 1.8, -64.4], [-1.1, 1.8, -66.4], [OPEN + 0.3, 1.6, -78], 52, at("dock", 0.3), at("dock", 0.92)),
  ],
  // Where along the theme's light the page stands: high daylight, a little warmer at the dock.
  daylight: [[0, 0.95], [at("machines", 0.5), 0.9], [at("dock", 0.6), 0.82]],
  labels: [
    { id: "hall", title: "a shed of steel", detail: "frames, trusses, skylights: one geometry", anchor: [10, EYE + 1.6, -20], from: at("hero", 0), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "parts", title: "set down by the hundred", detail: "one part, many places", anchor: [-1.2, 1.05, 2.0], from: at("line", 0.35), to: at("line", 0.98), side: "right", kind: "lead" },
    { id: "robot", title: "built in code", detail: "cylinders and boxes, posed by hand", anchor: [LINE.x - 1.4, 2.5, CELL.z + 0.15], from: at("machines", 0.35), to: at("machines", 0.98), side: "right", kind: "lead" },
    { id: "door", title: "the way out", detail: "daylight beyond", anchor: [OPEN, 3.2, -76], from: at("dock", 0.35), to: at("dock", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
