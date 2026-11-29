import { EVERYTHING, WINDOW } from "../world/world.js"
import { rail, timeline } from "./rig.js"

// A second page: another ride through the same desk. It is the smallest complete journey: copy
// it, with its route and its page, to add one (see README.md here for everything a journey can
// say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// First from straight over the desk, as a plan of it, then down at the back of the desk, looking
// out of the window at the evening the home page only glimpses.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
const above = [-5.0, 20, 3.4]
const sill = [1.4, 3.5, -0.6]
const PLAN = toward(above, [-5.0, 0, -0.8])
// Out of the window, but held short: the scene works its shadows out round the point a view
// looks at, and that should be the desk, not the street.
const out = toward(sill, [2.4, 5.0, -40])
const OUT = out.map((value) => (value * 4) / Math.hypot(...out))

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), above, PLAN, 46),
    rail(at("intro", 0.8), [above[0] + 0.2, above[1] - 0.7, above[2] - 0.3], PLAN, 46),
    rail(at("more", 0.3), sill, OUT, 56),
    rail(at("more", 0.9), [sill[0] + 0.15, sill[1] - 0.05, sill[2] - 0.3], OUT, 56),
  ],
  // Night throughout: the lamp is the light, and the windows across the street are lit.
  daylight: [[0, 0.55]],
  // The sun is the lamp's side of the room, so it stays put whichever way the visitor faces.
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "street", title: "the street outside", detail: "lit windows, three floors down", anchor: [WINDOW.to - 2.0, -40, -175], from: at("more", 0.3), to: at("more", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
