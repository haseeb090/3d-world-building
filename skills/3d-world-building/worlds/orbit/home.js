import { CAPSULE, PLANET, RING, TRUSS } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// The home journey: in toward the station from far out, past the ring, along the wings of
// panels, to where a capsule waits at the back port. There is no hour in orbit, so the light
// does not change; the theme ("void") gives one look for the whole page.
const beats = [
  { key: "hero", chapter: "approach" },
  { key: "ring", chapter: "station" },
  { key: "panels", chapter: "station" },
  { key: "dock", chapter: "dock" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a short drift apart with the one view. The copy stands on the left, so the
// camera keeps to the station's left and looks across it to the right.
const stop = (from, to, target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}
const FAR = toward([-70, 46, 190], [-38, -6, -40])

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "approach", label: "Approach" },
    { id: "station", label: "Station" },
    { id: "dock", label: "Dock" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to come aboard",
  camera: [
    rail(at("hero", 0), [-70, 46, 190], FAR, 44),
    rail(at("hero", 0.9), [-44, 30, 108], FAR, 44),
    ...stop([-74, 16, 26], [-72, 16, 20], [14, -4, RING.z], 48, at("ring", 0.25), at("ring", 0.85)),
    // Behind the truss and above it, clear of the ring.
    ...stop([-34, 30, -104], [-32, 29, -108], [36, 0, TRUSS.z], 50, at("panels", 0.25), at("panels", 0.85)),
    ...stop([-24, 7, -88], [-22, 7, -93], [5, 0, CAPSULE.z + 3], 46, at("dock", 0.3), at("dock", 0.9)),
  ],
  daylight: [[0, 0]],
  labels: [
    { id: "planet", title: "a planet", detail: "one ball, painted point by point", anchor: [PLANET.at[0] + 900, PLANET.at[1] + PLANET.radius - 80, PLANET.at[2] - 1400], from: at("hero", 0.3), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "ring", title: "a ring", detail: "any shape three.js has", anchor: [RING.radius * 0.7, RING.radius * 0.7, RING.z], from: at("ring", 0.15), to: at("ring", 0.98), side: "right", kind: "lead" },
    { id: "panels", title: "twelve panels", detail: "one loop", anchor: [33, 5.6, TRUSS.z], from: at("panels", 0.15), to: at("panels", 0.98), side: "right", kind: "lead" },
    { id: "capsule", title: "your next step", anchor: [0, 2.6, CAPSULE.z + 2], from: at("dock", 0.15), to: at("dock", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
