import { atCabin, BRIDGE, CABIN, EVERYTHING } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

// A second page: another ride through the same world, which is standing finished when the
// visitor arrives. It is the smallest complete journey: copy it, with its route and its page,
// to add one (see README.md here for everything a journey can say).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

// From the cabin's porch, down over the jetty and out on the water, looking back up the valley the
// home page came down.
const porch = atCabin(0.95, 2.62, 3.5)
const steps = atCabin(1.15, 2.6, 6.6)
const shore = atCabin(-6.5, 2.7, 12.6)
const river = [-25.5, 2.3, CABIN.z + 32]
const OUT = bearing(204, -5)
const UP = bearing(188, -5)

export const ABOUT = {
  id: "about",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/about.webp",
  beats,
  chapters: [{ id: "about", label: "About" }],
  camera: [
    rail(at("intro", 0), porch, OUT, 52),
    rail(at("intro", 0.75), [porch[0] + OUT[0] * 0.007, porch[1], porch[2] + OUT[2] * 0.007], OUT, 52),
    rail(at("more", 0), steps, OUT, 52),
    rail(at("more", 0.16), shore, bearing(198, -6), 50),
    rail(at("more", 0.42), river, UP, 48),
    rail(at("more", 0.95), [river[0], river[1], river[2] + 3], UP, 48),
  ],
  // Early, with the sun low up the valley.
  daylight: [[0, 0.2]],
  // This page looks back the way the home page travelled, so the sun is brought round with it.
  sunSpin: () => 0.1,
  // Every other page says how much of the world stands, as a moment of the home journey.
  world: () => EVERYTHING,
  labels: [
    { id: "back", title: "the way you came", anchor: [BRIDGE.x, 2.4, BRIDGE.z], from: at("more", 0.2), to: at("more", 0.98), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
