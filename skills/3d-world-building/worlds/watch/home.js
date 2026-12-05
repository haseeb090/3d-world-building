import { LID, POINTS, TICKET, TRAIN } from "../world/world.js"
import { apart, hinge, track, train } from "../world/moves.js"
import { k, stop, timeline } from "./rig.js"

// The home journey: the watch closed on the bench, its lid opening as the page begins; close on
// the dial while the hands turn; back and down while it comes apart in layers, its wheels turning;
// then back together, lid shut, beside its ticket. The camera holds each view while the copy is
// read: everything that happens at a stop is the watch moving, never the view.
const beats = [
  { key: "hero", chapter: "watch" },
  { key: "face", chapter: "watch" },
  { key: "apart", chapter: "movement" },
  { key: "together", chapter: "ticket" },
]
const at = timeline(beats)

// What the watch does along the ride (moves.js): the lid's hinge, the one number that takes the
// layers apart and back, and the train, turned by its minute hand.
const poses = {
  lid: track(hinge(at("hero", 0.04), at("hero", 0.42), LID.open), hinge(at("together", 0.3), at("together", 0.48), 0, { from: LID.open })),
  watch: track(apart(at("apart", 0), at("apart", 0.42)), apart(at("together", 0), at("together", 0.32), 0, { from: 1 })),
  ...train(TRAIN, [[at("face", 0.05), 0], [at("face", 0.95), -1 / 6], [at("apart", 0.05), -1 / 6], [at("apart", 0.95), -1 / 6 - 1 / 30, "linear"]], { by: "minute" }),
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "watch", label: "Watch" },
    { id: "movement", label: "Movement" },
    { id: "ticket", label: "Ticket" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to open it",
  camera: [
    ...stop([-2.5, 3.6, 4.6], [-2.71, 3.45, 4.24], [0.22, 0.75, -0.77], 40, at("hero", 0), at("hero", 0.85)),
    ...stop([-2.08, 3.01, 2.56], [-2.03, 2.91, 2.46], [-0.77, 0.22, -0.37], 40, at("face", 0.3), at("face", 0.85)),
    ...stop([-3.57, 4.77, 4.6], [-3.51, 4.7, 4.48], [-1.23, 1.72, -0.65], 40, at("apart", 0.3), at("apart", 0.85)),
    ...stop([-1.4, 3.7, 3.8], [-1.32, 3.58, 3.64], [0.35, 0.05, -0.45], 40, at("together", 0.3), at("together", 0.9)),
  ],
  // A phone sees the same stops from further back, the watch in the upper half of the screen.
  cameraPortrait: [
    ...stop([0.1, 5.6, 6.2], [0.1, 5.4, 5.95], [0.1, 0.45, 1.5], 46, at("hero", 0), at("hero", 0.85)),
    ...stop([0.05, 3.3, 2.9], [0.05, 3.2, 2.8], [0.05, 0.36, -0.45], 46, at("face", 0.3), at("face", 0.85)),
    // From well above, so each layer shows its face: seen level, the layers are thin lines.
    ...stop([0.2, 4.75, 6.9], [0.2, 4.62, 6.7], [0.15, -0.1, -0.5], 46, at("apart", 0.3), at("apart", 0.85)),
    ...stop([1.0, 6.2, 6.0], [1.0, 6.0, 5.78], [1.0, -1.5, -0.5], 56, at("together", 0.3), at("together", 0.9)),
  ],
  daylight: [[0, 0]],
  poses,
  labels: [
    { id: "lid", title: "a lid on its hinge", detail: "one part, turned by the scroll", anchor: POINTS.lid, from: at("hero", 0.3), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "hands", title: "hands driven by the train", anchor: [0.4, POINTS.dial[1] + 0.03, -0.55], from: at("face", 0.3), to: at("face", 0.95), side: "right", kind: "lead" },
    // One note for the stop, on what is moving, led off to the right over the bench: the copy
    // already says one number lifts the layers, and a second note lay across the dial.
    { id: "wheels", title: "wheels meshed by their teeth", anchor: POINTS.train, from: at("apart", 0.45), to: at("apart", 0.95), side: "right", kind: "lead" },
    { id: "ticket", title: "your next step", anchor: [TICKET.at[0] + 0.3, 0.02, TICKET.at[2]], from: at("together", 0.45), to: at("together", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
