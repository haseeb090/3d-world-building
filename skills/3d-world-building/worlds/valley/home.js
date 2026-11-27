import { BRIDGE, CABIN, ground, river } from "../world/world.js"
import { bearing, rail, timeline } from "./rig.js"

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
// The view from one point toward another, as `rail` wants it: used twice, it makes a stop.
const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]

// The copy stands in a column on the left, so the camera keeps to the left bank and looks a
// little right of straight down the valley: the river and what stands on it fill the right.
const DOWN = bearing(6, -26)
const WALK = bearing(15, -5)
const cabinFrom = onPath(CABIN.z + 46, 2.6)
const CABIN_VIEW = toward(cabinFrom, [CABIN.x, CABIN.y + 2.4, CABIN.z])

export const HOME = {
  id: "home",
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
    rail(at("hero", 0), [-10, 150, 170], DOWN, 46),
    rail(at("hero", 0.9), [-14, 44, 40], DOWN, 46),
    // Each place gets a stop: two keys with the same bearing, so the view holds while it is read.
    rail(at("river", 0.3), onPath(-58), WALK, 50),
    rail(at("river", 0.85), onPath(-70), WALK, 50),
    rail(at("bridge", 0.3), onPath(BRIDGE.z + 44, 2.8), bearing(20, -6), 50),
    rail(at("bridge", 0.85), onPath(BRIDGE.z + 36, 2.8), bearing(20, -6), 50),
    rail(at("cabin", 0.3), cabinFrom, CABIN_VIEW, 42),
    rail(at("cabin", 0.9), [cabinFrom[0] + CABIN_VIEW[0] * 0.08, cabinFrom[1], cabinFrom[2] + CABIN_VIEW[2] * 0.08], CABIN_VIEW, 42),
  ],
  // Where along the theme's light the page stands: before dawn at the top, full day by the cabin.
  daylight: [[0, 0.36], [at("river", 0), 0.6], [at("bridge", 0.5), 0.8], [at("cabin", 0.4), 1]],
  // Notes pinned to places. One lead a beat, a few words, lower case.
  labels: [
    { id: "valley", title: "the valley", detail: "one mesh, a height for every point", anchor: ground(river(-120), -120, 3), from: at("hero", 0.3), to: at("hero", 0.95), side: "right", kind: "lead" },
    { id: "woods", title: "five hundred pines", detail: "one draw call", anchor: ground(river(-130) + 70, -130, 9), from: at("river", 0.15), to: at("river", 0.98), side: "right", kind: "lead" },
    { id: "bridge", title: "built as you arrive", anchor: [BRIDGE.x, 2.4, BRIDGE.z], from: at("bridge", 0.15), to: at("bridge", 0.98), side: "right", kind: "lead" },
    { id: "cabin", title: "the far bank", anchor: [CABIN.x, CABIN.y + 7, CABIN.z], from: at("cabin", 0.15), to: at("cabin", 1), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
