// What the line at work must hold to: no arc may flash, a torch is where it welds, and a page asked to
// hold still shows the arcs burning. Run with the site's other tests: `node --test`.
import assert from "node:assert/strict"
import { test } from "node:test"
import * as THREE from "three"
import { ARM, reachFor } from "./world/robot.js"
import { STILL, TURN, arcAt, tipAt, turnOf } from "./world/weld.js"
import { ROBOTS } from "./world/world.js"

const STEP = 1 / 60
const placed = (robot) => robot.seams.map((seam) => seam.map((at) => new THREE.Vector3(...at).applyMatrix4(robot.panel).toArray()))

test("an arc comes up and dies away slowly, and the line has far fewer than three flashes a second", () => {
  const lines = [0, 0.5].map((late) => Array.from({ length: Math.round((TURN * 4) / STEP) }, (_, i) => arcAt(turnOf(i * STEP, late)[0])))
  for (const levels of lines) for (let i = 1; i < levels.length; i++) assert.ok(Math.abs(levels[i] - levels[i - 1]) / STEP < 3.2, `the light changes too fast at ${(i * STEP).toFixed(2)} s`)
  const rises = lines.flatMap((levels) => levels.flatMap((level, i) => (i && level >= 0.5 && levels[i - 1] < 0.5 ? [i * STEP] : []))).sort((a, b) => a - b)
  for (const from of rises) assert.ok(rises.filter((at) => at >= from && at < from + 1).length <= 1)
  assert.equal(arcAt(STILL), 1)
})

test("a torch goes from seam to seam without a jump, and is on its seam while the arc burns", () => {
  for (const robot of ROBOTS.slice(0, 2)) {
    const seams = placed(robot)
    let last = null
    for (let clock = 0; clock < TURN * 5; clock += STEP) {
      const [into, done] = turnOf(clock)
      const tip = new THREE.Vector3(...tipAt(seams, robot.off, into, done))
      if (last) assert.ok(tip.distanceTo(last) < 0.03, `it jumps ${tip.distanceTo(last).toFixed(3)} m at ${clock.toFixed(2)} s`)
      last = tip
      if (arcAt(into) < 0.5) continue
      const [from, to] = seams[done % seams.length].map((at) => new THREE.Vector3(...at))
      assert.ok(new THREE.Line3(from, to).closestPointToPoint(tip, true, new THREE.Vector3()).distanceTo(tip) < 1e-6)
    }
  }
})

test("every robot reaches every seam it is given", () => {
  const turned = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
  for (const robot of ROBOTS) for (const [x, y, z] of placed(robot).flat()) {
    const out = Math.hypot(x - robot.at[0], z - robot.at[2])
    const pose = reachFor(out, y, robot.down)
    const parts = [turned([0, ARM.upper], pose.upper), turned(ARM.fore, pose.fore), turned(ARM.tip, pose.wrist)]
    const tip = parts.reduce(([u, v], [du, dv]) => [u + du, v + dv], [ARM.shoulder[0], ARM.turn + ARM.shoulder[1]])
    assert.ok(Math.hypot(tip[0] - out, tip[1] - y) < 0.005, `station ${robot.station} stops short of ${[x, y, z].map((v) => v.toFixed(2))}`)
  }
})
