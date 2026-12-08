import { CLOUD } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: the word, made of beads; it streams into a galaxy that turns; the galaxy
// winds itself into a double helix; the helix opens into a photograph made of its own dust; and
// the dust gathers into a globe at the end. Each change runs across the cloud as a wave and
// takes most of a beat; the camera moves only to see each shape well.
const beats = [
  { key: "hero", chapter: "word" },
  { key: "galaxy", chapter: "forms" },
  { key: "helix", chapter: "forms" },
  { key: "photo", chapter: "photo" },
  { key: "end", chapter: "end" },
]
const at = timeline(beats)
const O = CLOUD.at
const TURN = Math.PI * 2
// On a wide screen the copy stands on the left, so every view looks a little left of the cloud
// and the cloud stands on the right: a point `by` metres to the left of [x, y, z].
const left = ([x, y, z], by = 3.4) => [x - by, y, z]

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "word", label: "Word" },
    { id: "forms", label: "Forms" },
    { id: "photo", label: "Photograph" },
    { id: "end", label: "Globe" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to stir it",
  camera: [
    // The word stands clear of the heading, between it and the chapter marks.
    ...stop(left([0.3, 0.4, 17], 4.2), left([0, 0.3, 16], 4.2), left([0, 0.2, 0], 4.2), 40, at("hero", 0), at("hero", 0.6)),
    // From above and in front, so a galaxy that lies level shows its arms.
    ...stop(left([0, 13, 15], 2.8), left([0.6, 12, 14], 2.8), left(O, 2.8), 42, at("galaxy", 0.35), at("galaxy", 0.85)),
    ...stop(left([6.2, 0.6, 14], 2.4), left([5.6, 0.2, 13.4], 2.4), left([0, 0, 0], 2.4), 44, at("helix", 0.35), at("helix", 0.85)),
    ...stop(left([0, 0.2, 14], 2.2), left([0.3, 0.1, 13.2], 2.2), left(O, 2.2), 40, at("photo", 0.3), at("photo", 0.85)),
    ...stop(left([0, 0.4, 12.5], 2.3), left([0.2, 0.3, 11.5], 2.3), left(O, 2.3), 40, at("end", 0.3), at("end", 0.95)),
  ],
  // A phone docks the copy over the lower half, so each shape stands in the upper half of the
  // screen (phoneStop: how far back, how high on the screen, how far above), seen from further
  // back so a wide one still fits the narrow screen.
  cameraPortrait: [
    ...phoneStop(O, 24, 0.42, 0.5, at("hero", 0), at("hero", 0.6), 46),
    ...phoneStop(O, 22, 0.4, 18, at("galaxy", 0.35), at("galaxy", 0.85), 50),
    ...phoneStop(O, 17, 0.3, 0.5, at("helix", 0.35), at("helix", 0.85), 46),
    ...phoneStop(O, 27, 0.42, 0.2, at("photo", 0.3), at("photo", 0.85), 46),
    ...phoneStop(O, 20, 0.42, 0.4, at("end", 0.3), at("end", 0.95), 46),
  ],
  poses: {
    swarm: [
      [at("hero", 0.65), { shape: 0, turn: 0 }],
      [at("galaxy", 0.3), { shape: 1, turn: 0.6 }],
      [at("galaxy", 0.75), { shape: 1, turn: 1.6 }, "linear"],
      [at("helix", 0.3), { shape: 2, turn: 2.6 }],
      [at("helix", 0.75), { shape: 2, turn: 3.6 }, "linear"],
      // Back round to face the front as the photograph forms.
      [at("photo", 0.3), { shape: 3, turn: TURN }],
      [at("photo", 0.75), { shape: 3, turn: TURN }],
      [at("end", 0.3), { shape: 4, turn: TURN + 0.6 }],
      [at("end", 1), { shape: 4, turn: TURN + 1.4 }, "linear"],
    ],
  },
  daylight: [[0, 0]],
}

export const JOURNEYS = [HOME]
