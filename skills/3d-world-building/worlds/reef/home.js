import { BELL_AT, STOPS, onWreck, reefX } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// The home journey: down from just under the surface, over the lip of the drop-off, onto the reef;
// along the sand channel beside it, past the wreck lying beyond its end, to the bell hung over a
// clearing, lit from within.
// Everything stands from the start. There is no hour under water, so the light does not change;
// the theme ("fathom") gives one look for the whole page.
const beats = [
  { key: "hero", chapter: "descend" },
  { key: "reef", chapter: "reef" },
  { key: "wreck", chapter: "wreck" },
  { key: "bell", chapter: "bell" },
]
const at = timeline(beats)

// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
// A stop: two keys a short swim apart with the one view. The copy stands on the left, so the
// camera keeps to the channel and looks across to the right, at the reef and what lies by it.
// Where it rests is the world's (STOPS), so the scatter keeps clear of it.
const stop = ([from, to], target, lens, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, lens), rail(t1, to, view, lens)]
}
const DOWN = bearing(40, -30)
const BELL = [BELL_AT[0], BELL_AT[1] + 1.6, BELL_AT[2]]
const WRECK = onWreck([0, 3, 2])

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "descend", label: "Descend" },
    { id: "reef", label: "Reef" },
    { id: "wreck", label: "Wreck" },
    { id: "bell", label: "Bell" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to go down",
  camera: [
    // Just under the surface, over the reef, with the deep beyond its lip to the left: sinking
    // with the same bearing at both ends.
    rail(at("hero", 0), STOPS.descent[0], DOWN, 46),
    rail(at("hero", 0.9), STOPS.descent[1], DOWN, 46),
    ...stop(STOPS.reef, [20, 6, -16], 50, at("reef", 0.25), at("reef", 0.85)),
    ...stop(STOPS.wreck, [14, 6.4, -137], 50, at("wreck", 0.25), at("wreck", 0.85)),
    ...stop(STOPS.bell, [BELL[0] - 5, BELL[1], BELL[2] - 1], 46, at("bell", 0.3), at("bell", 0.9)),
  ],
  // On a phone the copy is a sheet over the lower half: the same stops, each subject looked at
  // straight on and aimed below, so it stands in the upper half of a tall, narrow view.
  cameraPortrait: [
    rail(at("hero", 0), STOPS.descent[0], bearing(50, -36), 62),
    rail(at("hero", 0.9), STOPS.descent[1], bearing(50, -36), 62),
    ...stop(STOPS.reef, [17, -1, -14], 62, at("reef", 0.25), at("reef", 0.85)),
    ...stop(STOPS.wreck, [WRECK[0], -3, WRECK[2]], 62, at("wreck", 0.25), at("wreck", 0.85)),
    ...stop(STOPS.bell, [BELL_AT[0], BELL_AT[1] - 2.4, BELL_AT[2]], 62, at("bell", 0.3), at("bell", 0.9)),
  ],
  daylight: [[0, 0]],
  labels: [
    { id: "bed", title: "one function", detail: "sand, reef and the lip of the deep", anchor: [reefX(-8) - 6, 7, -8], from: at("hero", 0.3), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "reef", title: "eight hundred things", detail: "eight kinds, one draw call a kind", anchor: [20, 6, -22], from: at("reef", 0.15), to: at("reef", 0.98), side: "right", kind: "lead" },
    { id: "wreck", title: "a hull from one function", detail: "ribs where the planks have gone", anchor: onWreck([0, 5.5, 11]), from: at("wreck", 0.15), to: at("wreck", 0.98), side: "right", kind: "lead" },
    { id: "bell", title: "your next step", anchor: [BELL_AT[0], BELL_AT[1] + 3.6, BELL_AT[2]], from: at("bell", 0.15), to: at("bell", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
