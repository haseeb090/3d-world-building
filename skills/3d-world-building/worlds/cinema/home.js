import { MARQUEE, SCREEN } from "../world/world.js"
import { rail, timeline } from "./rig.js"

const beats = [
  { key: "hero", chapter: "house" },
  { key: "marquee", chapter: "tickets" },
  { key: "auditorium", chapter: "auditorium" },
  { key: "screen", chapter: "screen" },
]
const at = timeline(beats)
function view(key, start, finish, focus, fov, first = 0.18) {
  const direction = focus.map((coordinate, i) => coordinate - start[i])
  return [rail(at(key, first), start, direction, fov), rail(at(key, 0.86), finish, direction, fov)]
}

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "house", label: "Picture palace" },
    { id: "tickets", label: "Box office" },
    { id: "auditorium", label: "Auditorium" },
    { id: "screen", label: "Screen" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "step inside",
  camera: [
    ...view("hero", [-4.8, 5.9, 45.6], [-4.4, 5.75, 43.8], [-3.8, 7.35, 19.5], 53, 0),
    ...view("marquee", [1.3, 3.7, 27.0], [1.6, 3.65, 26.4], [5.6, 3.05, 19.9], 55),
    ...view("auditorium", [-1.0, 5.2, 4.25], [-1.0, 5.12, 3.65], [-5.35, 5.92, -17.45], 54),
    ...view("screen", [-2.05, 4.36, -3.45], [-2.0, 4.37, -3.9], [-3.85, 6.54, -18.0], 53),
  ],
  cameraPortrait: [
    ...view("hero", [-1.1, 5.8, 49.4], [-0.95, 5.72, 47.6], [0, 4.5, 19.5], 63, 0),
    ...view("marquee", [3.35, 4.0, 29.4], [3.6, 4.0, 28.8], [7.58, 2.35, 19.8], 61),
    ...view("auditorium", [-0.55, 5.1, 6.6], [-0.55, 5.06, 6.05], [0, 5.15, -17.55], 67),
    ...view("screen", [-0.35, 5.3, 1.4], [-0.35, 5.24, 0.86], [0.25, 4.89, -17.95], 65),
  ],
  daylight: [[0, 0.17]],
  labels: [
    { id: "sign", title: "the evening show", anchor: MARQUEE.at, from: at("hero", 0.2), to: at("hero", 0.92), side: "right", kind: "lead" },
    {
      id: "ticket",
      title: "the ticket window",
      anchor: [8.15, 2.3, 20.5],
      from: at("marquee", 0.22),
      to: at("marquee", 0.91),
      side: "right",
      kind: "lead",
    },
    {
      id: "balcony",
      title: "a rake toward the screen",
      anchor: [5.35, 2.28, 2.35],
      from: at("auditorium", 0.24),
      to: at("auditorium", 0.9),
      side: "right",
      kind: "lead",
    },
    {
      id: "frame",
      title: "moon over the river",
      anchor: [3.92, 7.75, SCREEN.at[2]],
      from: at("screen", 0.26),
      to: at("screen", 0.92),
      side: "right",
      kind: "lead",
    },
  ],
}
export const JOURNEYS = [HOME]
