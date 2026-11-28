import { JETTIES, LIGHTHOUSE, QUAY, SHORE } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// The home journey: from over the bay down onto the quay, along it past the jetties and their
// boats, to where the breakwater runs out to the lighthouse. Everything stands from the start.
const beats = [
  { key: "hero", chapter: "bay" },
  { key: "quay", chapter: "quay" },
  { key: "boats", chapter: "quay" },
  { key: "light", chapter: "light" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a short walk apart with the one view. The copy stands on the left, so the
// camera keeps to the land and looks out to the right, over the water.
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}
const EYE = QUAY.top + 1.8
const DOWN = bearing(24, -22)

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "bay", label: "Bay" },
    { id: "quay", label: "Quay" },
    { id: "light", label: "Light" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to walk the quay",
  camera: [
    rail(at("hero", 0), [-30, 96, 150], DOWN, 46),
    rail(at("hero", 0.9), [-20, 58, 92], DOWN, 46),
    ...stop([SHORE - 9, EYE, 24], [SHORE - 9, EYE, 16], [SHORE + 26, 1.0, JETTIES[0] - 8], 52, at("quay", 0.25), at("quay", 0.85)),
    // Between two jetties, on the quay: the boats of the next one are thirty metres off, not three.
    ...stop([SHORE - 4, EYE, -96], [SHORE - 4, EYE, -102], [SHORE + 28, 0.6, JETTIES[2]], 50, at("boats", 0.25), at("boats", 0.85)),
    // On the root of the breakwater, which leads the eye out to the light.
    ...stop([SHORE + 6, 4.4, -233], [SHORE + 10, 4.4, -236], [LIGHTHOUSE.x, 11, LIGHTHOUSE.z], 46, at("light", 0.3), at("light", 0.9)),
  ],
  // Early morning over the bay, full day by the light.
  daylight: [[0, 0.55], [at("quay", 0), 0.72], [at("light", 0.4), 0.95]],
  labels: [
    { id: "shore", title: "one function", detail: "hills, quay, sea bed and the far headland", anchor: [160, 0, -120], from: at("hero", 0.3), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "jetty", title: "a jetty on posts", anchor: [SHORE + 26, 1.5, JETTIES[0]], from: at("quay", 0.15), to: at("quay", 0.98), side: "right", kind: "lead" },
    { id: "boats", title: "one boat", detail: "set down fourteen times", anchor: [SHORE + 31, 3.5, JETTIES[2] - 4.4], from: at("boats", 0.15), to: at("boats", 0.98), side: "right", kind: "lead" },
    { id: "light", title: "stripes painted point by point", anchor: [LIGHTHOUSE.x, 14, LIGHTHOUSE.z], from: at("light", 0.15), to: at("light", 1), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
