// The door's own tests: its bolts come back in turn and all of them before it stirs, and the
// visitor goes round it and through it, never into it. No browser: node --test.
import assert from "node:assert/strict"
import test from "node:test"

import { ABOUT } from "../journeys/about.js"
import { HOME } from "../journeys/home.js"
import { samplePath } from "../path.js"
import { BOLTS, CENTRE, DEEP, HINGE, WHEEL, drawOf } from "./door.js"
import { poseTrack } from "./pose.js"
import { SWING } from "./world.js"

const read = (journey, name) => {
  const track = poseTrack(journey.door[name].map(([t, v, ease]) => [t, { v }, ease]))
  return (t) => track(t).v
}
const steps = (journey, step = 0.005) => Array.from({ length: Math.floor(journey.beats.length / step) }, (_, index) => index * step)
const all = Array.from({ length: BOLTS }, (_, index) => index)

test("the bolts draw back one after another, from the top round", () => {
  for (const index of all) assert.deepEqual([drawOf(index, 0), drawOf(index, 1)], [0, 1], `bolt ${index} goes all the way`)
  const inTurn = [...all].sort((a, b) => ((((0.25 - a / BOLTS) % 1) + 1) % 1) - ((((0.25 - b / BOLTS) % 1) + 1) % 1))
  for (const run of [0.2, 0.5, 0.8]) inTurn.slice(1).forEach((bolt, place) => assert.ok(drawOf(bolt, run) <= drawOf(inTurn[place], run), `at ${run}, bolt ${bolt} is no further than the one before it`))
})

test("the door does not stir until every bolt is back", () => {
  for (const journey of [HOME, ABOUT]) {
    const [drawn, swing] = [read(journey, "drawn"), read(journey, "swing")]
    for (const t of steps(journey)) if (swing(t) > 0) assert.ok(all.every((bolt) => drawOf(bolt, drawn(t)) === 1), `${journey.id}: a bolt still holds at ${t.toFixed(2)}`)
  }
})

test("the visitor keeps clear of the door and of the wall round it", () => {
  for (const journey of [HOME, ABOUT]) {
    const swing = read(journey, "swing")
    for (const rail of [journey.camera, journey.cameraPortrait]) {
      for (const t of steps(journey)) {
        const pos = [0, 0, 0]
        samplePath(rail, t, pos, [0, 0, 0])
        // Where the camera is as the door sees it: turned back about the pin.
        const [px, pz] = [pos[0] - CENTRE[0] - HINGE[0], pos[2] - HINGE[1]]
        const turn = swing(t) * SWING
        const across = px * Math.cos(turn) - pz * Math.sin(turn) + HINGE[0]
        const off = px * Math.sin(turn) + pz * Math.cos(turn) + HINGE[1]
        const inside = off > -DEEP - 0.15 && off < WHEEL + 0.25 && Math.hypot(across, pos[1] - CENTRE[1]) < 1.65
        assert.ok(!inside, `${journey.id}: the camera is in the door at ${t.toFixed(2)}`)
        if (Math.abs(pos[2] + DEEP / 2) < 0.6) assert.ok(Math.hypot(pos[0] - CENTRE[0], pos[1] - CENTRE[1]) < 1, `${journey.id}: the camera is too near the edge of the opening at ${t.toFixed(2)}`)
      }
    }
  }
})
