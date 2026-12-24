import { BRIDGE, CABIN, ground, JETTY, river } from "../world/world.js"
import { bearing, rail, ramp, timeline, toward } from "./rig.js"

// The home journey: down into the valley at first light and along the river on foot, past the
// footbridge, to the cabin on the far bank. The bridge and the cabin grow in as the visitor
// reaches them (`b.at(...)` in the world file), so this journey gives no `world` of its own:
// the world's clock is its clock.
const beats = [
  { key: "hero", chapter: "arrive" },
  { key: "river", chapter: "walk" },
  { key: "bridge", chapter: "walk" },
  { key: "cabin", chapter: "stay" },
]
const at = timeline(beats)

// Standing on the path, which keeps to the left bank: x for a z, eye height above the ground.
const onPath = (z, eye = 2.3) => ground(river(z) - 15, z, eye)

// The copy stands in a column on the left, so the camera keeps to the left bank and looks a
// little right of straight down the valley: the river and what stands on it fill the right.
const DOWN = bearing(-3, -13)
const WALK = bearing(15, -5)
// The last of it leaves the path and crosses the water, low, to stand off the jetty.
const cabinFrom = [JETTY.x - 13.5, 1.15, JETTY.z + 12.5]
const CABIN_VIEW = toward(cabinFrom, [CABIN.x - 3.5, CABIN.y + 1.6, CABIN.z])

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "arrive", label: "Arrive" },
    { id: "walk", label: "Walk" },
    { id: "stay", label: "Stay" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to walk down",
  camera: [
    // High over the head of the valley, coming down with the same bearing at both ends.
    rail(at("hero", 0), [-34, 92, 128], DOWN, 46),
    rail(at("hero", 0.9), [-30, 40, 34], DOWN, 46),
    // Each place gets a stop: two keys with the same bearing, so the view holds while it is read.
    rail(at("river", 0.3), onPath(-58), WALK, 50),
    rail(at("river", 0.85), onPath(-70), WALK, 50),
    rail(at("bridge", 0.3), onPath(BRIDGE.z + 44, 2.8), bearing(20, -6), 50),
    rail(at("bridge", 0.85), onPath(BRIDGE.z + 36, 2.8), bearing(20, -6), 50),
    rail(at("cabin", 0.06), onPath(-318, 2.6), bearing(14, -5), 48),
    rail(at("cabin", 0.4), cabinFrom, CABIN_VIEW, 44),
    rail(at("cabin", 0.95), [cabinFrom[0] + CABIN_VIEW[0] * 0.09, cabinFrom[1] + 0.1, cabinFrom[2] + CABIN_VIEW[2] * 0.09], CABIN_VIEW, 44),
  ],
  // Where along the theme's light the page stands: first sun at the top, full morning by the cabin.
  daylight: [[0, 0], [at("river", 0.3), 0.3], [at("cabin", 0.4), 1]],
  // The walk is into the light. From above, the sun stands in the gap at the valley's end and runs the
  // length of the river; by the river it has come round behind the trees on the right.
  sunSpin: (t) => ramp([[at("hero", 0.7), 3.9], [at("river", 0.3), 3.42]], t),
  // Notes pinned to places. One lead a beat, a few words, lower case.
  labels: [
    { id: "valley", title: "the valley", detail: "one mesh, a height for every point", anchor: ground(river(-120), -120, 3), from: at("hero", 0.3), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "woods", title: "twenty-four thousand trees", detail: "a handful of shapes, set down over and over", anchor: ground(river(-100) + 38, -100, 4), from: at("river", 0.15), to: at("river", 0.98), side: "right", kind: "lead" },
    { id: "bridge", title: "built as you arrive", anchor: [BRIDGE.x, 2.4, BRIDGE.z], from: at("bridge", 0.15), to: at("bridge", 0.98), side: "right", kind: "lead" },
    { id: "cabin", title: "the far bank", anchor: [CABIN.x, CABIN.y + 7, CABIN.z], from: at("cabin", 0.15), to: at("cabin", 1), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
