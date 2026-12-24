import { CLOSE, DOOR, HALL, SUN_ROOM, work } from "../world/world.js"
import { k, stop, timeline } from "./rig.js"

const beats = [
  { key: "hero", chapter: "hall" },
  { key: "closer", chapter: "paint" },
  { key: "forms", chapter: "forms" },
  { key: "door", chapter: "dark" },
]
const at = timeline(beats)

// Tide hangs facing the way the visitor came. A place on it, `out` metres off the canvas.
const tide = work(CLOSE.id)
const [wide, high] = tide.size
const over = ([x, y], out) => [tide.at[0] - out, tide.at[1] + high / 2 - y, tide.at[2] - wide / 2 + x]
// Looking up the canvas from there, so that it lies under the eye like land: `down` degrees below
// straight up. The way in and the way out keep to the one upright plane, or the horizon would tip.
const along = (t, place, out, down, fov) => {
  const pos = over(place, out)
  const a = (down * Math.PI) / 180
  return k(t, pos, [pos[0] + Math.sin(a) * 2, pos[1] + Math.cos(a) * 2, pos[2]], fov)
}
const [x, y] = CLOSE.foot
const hall = [-2.6, 1.62, 0]
const down = [SUN_ROOM.x[1] - 2.5, 2.49, 0] // through the two doors, to the light behind the last
const last = [SUN_ROOM.x[1] + 1, 1.6, DOOR.at]

// The last of the day's own keys: by it the light in the dark room is worked out again as its colour
// changes (world/Works.js). The theme's last two lights differ only in what no one sees, the ground outside.
const late = [at("door", 0.2), 1]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster), taken with the title off the wall
  // (ASSETS in world.js): the page's own stands on it there.
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "hall", label: "Hall" },
    { id: "paint", label: "Paint" },
    { id: "forms", label: "Bronze" },
    { id: "dark", label: "Dark room" },
  ],
  cue: "hero",
  cueText: "scroll to come closer",
  sides: { closer: "right", forms: "right" },
  words: { closer: [0.41, 0.64] },
  camera: [
    ...stop(hall, [-2.4, 1.62, 0], down, 42, at("hero", 0), at("hero", 0.85)),
    along(at("closer", 0.12), [x, 1.5], 3.4, 88, 42),
    along(at("closer", 0.24), [x, y - 0.1], 0.62, 42, 42),
    along(at("closer", 0.35), [x, y], 0.2, 13, 40),
    along(at("closer", 0.62), [x, y - 0.16], 0.12, 11, 40),
    along(at("closer", 0.73), [x, y - 0.3], 0.7, 46, 40),
    along(at("closer", 0.82), [x, 1.5], 3, 88, 38),
    ...stop([0.1, 1.6, 5.5], [-0.1, 1.6, 5.5], [tide.at[0], 1.72, 5.5], 36, at("closer", 0.92), at("forms", 0.03)),
    // Past the end of the bench, and through the door.
    k(at("forms", 0.14), [4.3, 1.6, 1.3], [9.6, 1.6, -1], 40),
    k(at("forms", 0.24), [7.4, 1.6, 0.4], [12.4, 1.62, -1.7], 42),
    k(at("forms", 0.32), [9.3, 1.57, 0.9], [12.8, 1.65, -2.6], 42),
    ...stop([10.35, 1.55, 1.7], [10.45, 1.55, 1.55], [12.94, 1.68, -2.6], 42, at("forms", 0.42), at("forms", 0.88)),
    ...stop([11, 1.6, 1.2], [11.3, 1.6, 1.1], [SUN_ROOM.x[1], 1.75, 0.1], 42, at("door", 0.3), at("door", 0.95)),
  ],
  // Held upright: from the back of the hall, for the title and the doors to stand side by side; and
  // everything the words are about in the upper part of the picture, for they stand at its foot.
  cameraPortrait: [
    ...stop([-4.5, 1.62, 0], [-4.2, 1.62, 0], [HALL.x[1], 1.62, -2.56], 68, at("hero", 0), at("hero", 0.85)),
    along(at("closer", 0.12), [x, 1.5], 3.4, 88, 56),
    along(at("closer", 0.24), [x, y - 0.1], 0.62, 44, 56),
    along(at("closer", 0.35), [x, y - 0.05], 0.34, 30, 57),
    along(at("closer", 0.62), [x, y - 0.12], 0.22, 26, 57),
    along(at("closer", 0.72), [x, y - 0.3], 0.7, 52, 54),
    along(at("closer", 0.8), [x, 1.5], 3, 88, 54),
    ...stop([-1.5, 1.6, 3.95], [-1.7, 1.6, 3.95], [tide.at[0], 1.5, 3.95], 60, at("closer", 0.91), at("forms", 0.05)),
    k(at("forms", 0.16), [4.3, 1.6, 1.3], [9.6, 1.6, 0], 58),
    k(at("forms", 0.26), [7.6, 1.6, 0.2], [12.4, 1.6, -0.9], 60),
    k(at("forms", 0.34), [8.5, 1.57, -0.35], [12.4, 1.3, -1.9], 64),
    ...stop([8.95, 1.55, -1], [9.07, 1.55, -1.05], [13.45, 0.77, -3.18], 76, at("forms", 0.44), at("forms", 0.88)),
    ...stop([10.4, 1.6, 0.95], [10.7, 1.6, 0.9], [SUN_ROOM.x[1], 0.85, 0.05], 60, at("door", 0.3), at("door", 0.95)),
  ],
  // The day goes in while the paint is looked at, so that the one low light is seen to cross it.
  daylight: [[at("closer", 0.12), 1], [at("closer", 0.32), 0.5], [at("closer", 0.64), 0.5], [at("closer", 0.79), 0.8], [at("closer", 0.86), 1], [at("door", 0), 1], late],
  relit: (tick) => {
    late[1] = 1 - tick * 0.02
  },
  // That light (world/Works.js): when, the way it comes from round the canvas and how low it stands
  // at the ends and at the middle (radians), and its power.
  raking: { from: at("closer", 0.2), to: at("closer", 0.74), turn: [3.5, 1.05], low: [0.17, 0.3], power: 9 },
  lens: {
    focus: [[at("closer", 0.3), over([x, 1.6], 0.005)], [at("closer", 0.62), over([x, 1.35], 0.005)]],
    blur: [[at("closer", 0.26), 0], [at("closer", 0.36), 0.8], [at("closer", 0.62), 0.8], [at("closer", 0.7), 0]],
  },
  // The label beside it on the wall.
  labels: [{
    id: "tide", title: "Tide", detail: "316 strokes and drips, laid one over another by a script. The paint stands up to 21 millimetres off the canvas.",
    anchor: [tide.at[0], 1.02, tide.at[2] + wide / 2 + 0.22], from: at("closer", 0.9), to: at("forms", 0.12), side: "right", kind: "lead", wide: true,
  }],
  // Through the last door from where it is in sight; from anywhere else on the way one is facing (world/Works.js).
  leave: { by: "push", toward: last, door: last, seen: (t) => t < at("hero", 0.9) || t > at("door", 0.1) },
}

export const JOURNEYS = [HOME]
