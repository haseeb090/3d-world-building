import { STRINGS, VENUE } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// The home journey: from above the rooftops down into the street, along it under the lights,
// to the lit doorway at its end. It stays night from start to finish; what changes is how much
// of the sky's last light is left.
const beats = [
  { key: "hero", chapter: "street" },
  { key: "shops", chapter: "street" },
  { key: "lights", chapter: "lights" },
  { key: "door", chapter: "door" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a short walk apart with the one view. The copy stands on the left, so the
// camera keeps to the left pavement and looks across at the right-hand side of the street.
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}
const DOWN = bearing(4, -24)
const EYE = 1.7

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "street", label: "Street" },
    { id: "lights", label: "Lights" },
    { id: "door", label: "Door" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to walk down",
  camera: [
    rail(at("hero", 0), [-2, 34, 70], DOWN, 48),
    rail(at("hero", 0.9), [-2, 20, 42], DOWN, 48),
    ...stop([-6.5, EYE, 4], [-6.5, EYE, -2], [8.5, 2.6, -36], 56, at("shops", 0.25), at("shops", 0.85)),
    ...stop([-4, EYE, STRINGS[1] + 22], [-4, EYE, STRINGS[1] + 16], [3, 5.6, STRINGS[1] - 4], 58, at("lights", 0.25), at("lights", 0.85)),
    ...stop([-3.6, EYE, VENUE.z + 46], [-3.4, EYE, VENUE.z + 38], [2.5, 3.6, VENUE.z], 52, at("door", 0.3), at("door", 0.9)),
  ],
  // The last of the evening at the top, full night by the door.
  daylight: [[0, 0.34], [at("shops", 0.5), 0.2], [at("door", 0.4), 0.06]],
  labels: [
    { id: "glow", title: "light of their own", detail: "a window, a sign, a lamp head", anchor: [8.9, 2, -12], from: at("hero", 0.35), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "signs", title: "lit from within", detail: "glow on a part", anchor: [9.0, 1.9, -30], from: at("shops", 0.15), to: at("shops", 0.98), side: "right", kind: "lead" },
    { id: "strings", title: "a bulb every metre", detail: "one loop", anchor: [2, 5.2, STRINGS[1]], from: at("lights", 0.15), to: at("lights", 0.98), side: "right", kind: "lead" },
    { id: "door", title: "the way in", anchor: [0, 4.4, VENUE.z], from: at("door", 0.15), to: at("door", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
