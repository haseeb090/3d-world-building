import { ANSWER, CORE, DEVICE, EXCHANGE, GATEWAY } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// The home journey: one message followed from the device it leaves, out at the edge of the
// network, along its links through the hubs, to the node where it is answered. The route is
// picked out as the page is scrolled (world.js builds it in pieces, each with its moment on this
// timeline). A network has no hour, so the light does not change; the theme ("ember") gives one
// look for the whole page.
const beats = [
  { key: "hero", chapter: "edge" },
  { key: "edge", chapter: "edge" },
  { key: "hubs", chapter: "hubs" },
  { key: "answer", chapter: "answer" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a short drift apart with the one view. The copy stands on the left, so the
// camera keeps to the left of the route and looks across it to the right.
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}
const HIGH = [-36, 30, 74]
const WHOLE = toward(HIGH, [22, 4, -62])
const up = (point, rise) => [point[0], point[1] + rise, point[2]]
// A phone is tall and narrow, with the copy as a sheet over its lower half: the same stops seen
// from where the subject stands in the middle of the view, the view tipped down so it sits in
// the upper half.
const degrees = (radians) => (radians * 180) / Math.PI
const tall = (from, to, target, t0, t1) => {
  const [x, y, z] = toward(from, target)
  const view = bearing(degrees(Math.atan2(x, -z)), degrees(Math.atan2(y, Math.hypot(x, z))) - 12, Math.hypot(x, y, z))
  return [rail(t0, from, view, 60), rail(t1, to, view, 60)]
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "edge", label: "Edge" },
    { id: "hubs", label: "Hubs" },
    { id: "answer", label: "Answer" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to follow it",
  camera: [
    rail(at("hero", 0), HIGH, WHOLE, 46),
    rail(at("hero", 0.9), [HIGH[0] + 12, HIGH[1] - 7, HIGH[2] - 22], WHOLE, 46),
    ...stop([-12, 8, 42], [-11, 8, 37], [13, 3, -6], 50, at("edge", 0.25), at("edge", 0.85)),
    ...stop([-4, 20, -12], [-4, 20, -18], [40, 15, -72], 50, at("hubs", 0.25), at("hubs", 0.85)),
    ...stop([-6, 13, -120], [-5, 13, -126], [30, 9, -154], 48, at("answer", 0.3), at("answer", 0.9)),
  ],
  cameraPortrait: [
    ...tall([-30, 30, 80], [-24, 26, 62], [14, 2, 4], at("hero", 0), at("hero", 0.9)),
    ...tall([-8, 9, 46], [-7, 9, 41], GATEWAY, at("edge", 0.25), at("edge", 0.85)),
    ...tall([-6, 18, 2], [-6, 18, -4], [36, 16, -58], at("hubs", 0.25), at("hubs", 0.85)),
    ...tall([-6, 14, -112], [-5, 14, -118], ANSWER.at, at("answer", 0.3), at("answer", 0.9)),
  ],
  daylight: [[0, 0]],
  labels: [
    { id: "message", title: "one message", detail: "about to leave its device", anchor: up(DEVICE, 1.2), from: at("hero", 0), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "hop", title: "the first hop", detail: "built as the page scrolls", anchor: up(GATEWAY, 2.8), from: at("edge", 0.15), to: at("edge", 0.98), side: "right", kind: "lead" },
    { id: "core", title: "a cage of struts", detail: "120 of them, one loop", anchor: up(CORE.at, CORE.radius), from: at("hubs", 0.15), to: at("hubs", 0.98), side: "right", kind: "lead" },
    { id: "exchange", title: "a hub", detail: "lit from inside", anchor: up(EXCHANGE.at, 7), from: at("hubs", 0.3), to: at("hubs", 0.98), side: "right", kind: "note" },
    { id: "answer", title: "your next step", detail: "answered here", anchor: up(ANSWER.at, ANSWER.radius + 0.6), from: at("answer", 0.15), to: at("answer", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
