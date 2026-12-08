import { EYE, plate } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// The home journey: four photographs in depth. At each beat the camera stands where that
// photograph was taken and drifts a little to one side and in while the copy is read, so the
// near things slide across the far ones; then it pushes on into the photograph, which dissolves
// into the next as the near things pass. The first photograph comes up out of a flat print as
// the page begins, and pulls focus from the rocks to the peaks.
const beats = [
  { key: "hero", chapter: "lake" },
  { key: "gorge", chapter: "gorge" },
  { key: "forest", chapter: "forest" },
  { key: "ridges", chapter: "ridges" },
]
const at = timeline(beats)
const KEYS = beats.map((beat) => beat.key)
const PLATE_OF = { hero: "lake", gorge: "gorge", forest: "forest", ridges: "ridges" }

// A beat's hold: from where the photograph was taken, a little left, to a little right and in.
// It starts at the photograph's own place, never behind it, where its edges would show.
// How far is set by its nearest thing: a fern a metre and a half away slides far for every step,
// and one sheet stretches if it slides too far. The lens is a little longer than the
// photograph's own, so it fills a wide screen.
function hold(key, t0, t1) {
  const p = plate(PLATE_OF[key])
  const fov = p.fov * 0.8
  const drift = Math.min(1, p.near / 3)
  return [rail(at(key, t0), [-0.3 * drift, EYE + 0.05, p.at], [0.03, 0, -1], fov), rail(at(key, t1), [0.3 * drift, EYE - 0.05, p.at - 0.6 * drift], [-0.03, 0, -1], fov)]
}
// A phone sees the middle of each photograph, from the same places, through the photograph's
// own lens: a tall screen keeps its height and loses its sides.
function holdPortrait(key, t0, t1) {
  const p = plate(PLATE_OF[key])
  return [rail(at(key, t0), [-0.12, EYE, p.at], [0.012, 0, -1], p.fov * 0.98), rail(at(key, t1), [0.14, EYE, p.at - 0.5], [-0.014, 0, -1], p.fov * 0.98)]
}

// Between two holds the camera pushes on a metre and a half into the photograph. The next was
// taken from where the push ends, so it comes up only in the last of the push, when the camera
// is all but there (from further back its edges would show). It is drawn over the one it
// replaces (the kit draws later photographs over earlier ones), which stays whole under it
// until it is whole too: a true dissolve, with no air showing through the middle of it.
function showTrack(index) {
  const stops = []
  if (index > 0) stops.push([at(KEYS[index], 0.08), { show: 0 }], [at(KEYS[index], 0.22), { show: 1 }])
  else stops.push([0, { show: 1 }])
  if (index < KEYS.length - 1) stops.push([at(KEYS[index + 1], 0.22), { show: 1 }], [at(KEYS[index + 1], 0.24), { show: 0 }])
  return stops
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "lake", label: "Lake" },
    { id: "gorge", label: "Gorge" },
    { id: "forest", label: "Forest" },
    { id: "ridges", label: "Ridges" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to step in",
  camera: KEYS.flatMap((key) => hold(key, key === "hero" ? 0 : 0.25, 0.85)),
  cameraPortrait: KEYS.flatMap((key) => holdPortrait(key, key === "hero" ? 0 : 0.25, 0.85)),
  poses: {
    // Flat as a print at first; it stands up into its depth as the page begins, then the focus
    // moves from the rocks and the larch to the peaks while the copy is read, and is sharp again to go in.
    lake: [
      [at("hero", 0), { show: 1, rise: 0, focus: 0.85, blur: 0 }],
      ...showTrack(0).slice(1),
      [at("hero", 0.3), { rise: 1, blur: 0.75 }],
      [at("hero", 0.45), { focus: 0.85 }],
      [at("hero", 0.75), { focus: 0.08 }],
      [at("hero", 0.82), { blur: 0 }],
    ].sort((a, b) => a[0] - b[0]),
    gorge: showTrack(1),
    // The ferns sharp first, then the trunks and the light behind them.
    // (Set from its first stop: a focus eased in from "all of it" would sweep through every depth.)
    forest: [
      ...showTrack(2).map(([t, pose], index) => [t, index ? pose : { ...pose, focus: 0.9, blur: 0.7 }]),
      [at("forest", 0.75), { focus: 0.15 }],
    ].sort((a, b) => a[0] - b[0]),
    ridges: showTrack(3),
  },
  daylight: [[0, 0]],
}

export const JOURNEYS = [HOME]
