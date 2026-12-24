import { LAPTOP, PHONE, TABLET } from "../world/world.js"
import { phoneStop, stop, timeline } from "./rig.js"

// The home journey: the phone on its stone at low water, at dusk; the whole night's tide run
// through by the scroll, the sea climbing to the phone's foot and drawing back; the phone come
// apart in the air; its three screens to choose between; and the same app on a laptop and a tablet
// on the stones beside it. The camera holds a view at each stop: what moves is the sea, by the
// `tide` track, and the devices, by their own.
const beats = [
  { key: "hero", chapter: "app" },
  { key: "tide", chapter: "tide" },
  { key: "apart", chapter: "phone" },
  { key: "screens", chapter: "screens" },
  { key: "yours", chapter: "yours" },
]
const at = timeline(beats)
const [cx, foot, cz] = PHONE.at
const middle = foot + PHONE.height / 2

// The last light lies on the horizon behind the phone: the way to it, degrees right of straight
// ahead, as the turn the engine's sun takes from its own place.
export const lightFrom = (degrees) => Math.atan2(-0.5, -0.62) - (degrees * Math.PI) / 180

// Over the top of the picture, a phone's too, which is the taller.
const above = ({ at: [x, , z] }) => [x, 6.2, z]

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "app", label: "Neap" },
    { id: "tide", label: "One night" },
    { id: "phone", label: "Inside" },
    { id: "screens", label: "Screens" },
    { id: "yours", label: "Yours" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll",
  camera: [
    ...stop([-1.15, 0.8, 4.15], [-1.1, 0.78, 3.98], [cx - 0.82, 0.56, cz], 34, at("hero", 0), at("hero", 0.85)),
    ...stop([-1.0, 0.92, 3.75], [-0.97, 0.9, 3.65], [cx - 0.72, 0.42, cz], 36, at("tide", 0.15), at("tide", 0.9)),
    ...stop([-1.08, 1.05, 3.95], [-1.04, 1.03, 3.8], [cx - 0.42, 0.72, cz], 36, at("apart", 0.15), at("apart", 0.9)),
    ...stop([-0.8, 0.86, 3.2], [-0.77, 0.85, 3.1], [cx - 0.62, 0.68, cz], 34, at("screens", 0.15), at("screens", 0.9)),
    ...stop([-1.4, 1.2, 7.0], [-1.36, 1.18, 6.8], [cx - 1.18, 0.45, -1.4], 36, at("yours", 0.25), at("yours", 0.95)),
  ],
  cameraPortrait: [
    ...phoneStop([cx, middle, cz], 4.85, 0.4, 0.3, at("hero", 0), at("hero", 0.85)),
    ...phoneStop([cx, middle, cz], 3.9, 0.28, 0.42, at("tide", 0.15), at("tide", 0.9)),
    ...phoneStop([cx + 0.3, middle, cz], 5.5, 0.32, 0.5, at("apart", 0.15), at("apart", 0.9)),
    ...phoneStop([cx, middle, cz], 4.0, 0.36, 0.3, at("screens", 0.15), at("screens", 0.9)),
    ...phoneStop([cx + 0.68, 0.9, -1.5], 18.5, 0.36, 1.8, at("yours", 0.25), at("yours", 0.95)),
  ],
  // Dusk, the dark at high water, and first light once the sea has gone down again. The last stop
  // follows the screen the visitor chooses (world/Coast.js): each has an hour of its own.
  daylight: [[at("hero", 0), 0.5], [at("hero", 0.95), 0.5], [at("tide", 0.44), 1], [at("tide", 0.56), 0.95], [at("tide", 0.86), 0.16], [at("screens", 0), 0.16], [at("screens", 0.2), 0.16]],
  lightOf: { tide: 0.16, shore: 0.5, week: 1 },
  sunSpin: () => lightFrom(14),
  parallax: 0.16,
  poses: {
    // The hour of the night, which is the height of the sea (world/tide.js).
    tide: [
      [at("hero", 0), { hour: 18.7 }],
      [at("hero", 0.95), { hour: 19.1 }, "linear"],
      [at("tide", 0.12), { hour: 19.3 }, "linear"],
      [at("tide", 0.47), { hour: 24.4 }],
      [at("tide", 0.51), { hour: 24.4 }],
      [at("tide", 0.86), { hour: 30.2 }],
    ],
    phone: [
      [at("hero", 0), { turn: -0.2, apart: 0, variant: "tide", drag: 0, pick: 0 }],
      [at("tide", 0.1), { turn: -0.12 }],
      [at("apart", 0.05), { turn: -0.12, apart: 0 }],
      [at("apart", 0.45), { turn: 0.78, apart: 1 }],
      [at("apart", 0.8), { turn: 0.78, apart: 1 }],
      [at("screens", 0.1), { turn: -0.1, apart: 0 }],
      [at("screens", 0.2), { pick: 1 }],
      [at("yours", 0.4), { turn: -0.15, drag: 1 }],
    ],
    // The notice comes down over the screen, then lifts off the glass (world/live.js).
    notice: [
      [at("tide", 0.97), { show: 0, off: 0 }],
      [at("apart", 0.1), { show: 1, off: 0 }],
      [at("apart", 0.4), { show: 1, off: 1 }],
      [at("apart", 0.8), { show: 1, off: 1 }],
      [at("screens", 0.02), { show: 0, off: 0.6 }],
    ],
    // The other two are set down on their stones from over the top of the picture, once it is still:
    // the laptop open, and tipped so that it shows its screen and not its underside.
    tablet: [[0, { scale: 0, at: above(TABLET) }], [at("yours", 0.08), { scale: 0 }], [at("yours", 0.1), { scale: 1 }], [at("yours", 0.38), { at: TABLET.at }, "out"]],
    laptop: [[0, { scale: 0, at: above(LAPTOP), turn: [0.75, -0.3, 0] }], [at("yours", 0.14), { scale: 0 }], [at("yours", 0.16), { scale: 1 }], [at("yours", 0.46), { at: LAPTOP.at, turn: [0, -0.3, 0] }, "out"]],
  },
}

export const JOURNEYS = [HOME]
