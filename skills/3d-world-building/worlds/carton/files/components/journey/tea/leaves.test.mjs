import assert from "node:assert/strict"
import test from "node:test"
import { POT } from "../world/world.js"
import { FULL, LEAVES, LONG, placeLeaves, poured, settledLeaves } from "./leaves.js"

const GLASS = { radius: 0.34, floor: 0.115 }
const dot = (a, b) => a.reduce((sum, value, k) => sum + value * b[k], 0)
const each = (out) => Array.from({ length: LEAVES }, (_, i) => {
  const four = (k) => Array.from(out.slice(i * 16 + k * 4, i * 16 + k * 4 + 3))
  return { at: four(0), along: four(1), up: four(2) }
})
const at = (seconds) => placeLeaves(new Float64Array(LEAVES * 16), { ...GLASS, ...poured(seconds), seconds })

test("all through the pour every leaf is in the glass: inside its wall, off its floor, under the water", () => {
  for (let seconds = 0; seconds < LONG + 10; seconds += 0.2) {
    const out = at(seconds)
    assert.ok(out.every(Number.isFinite), `${seconds} s`)
    const top = GLASS.floor + Math.max(0.09, poured(seconds).water * FULL - 0.1) * GLASS.radius
    for (const { at: [x, y, z], along, up } of each(out)) {
      assert.ok(Math.hypot(x, z) <= 0.7401 * GLASS.radius && y > GLASS.floor && y < top + 1e-6, `${seconds} s`)
      // The shader takes these two for a square corner.
      assert.ok(Math.abs(dot(along, up)) < 1e-6 && Math.abs(dot(up, up) - 1) < 1e-6, `${seconds} s`)
    }
  }
})

test("a moment of the pour is the same each time it is come to", () => assert.deepEqual(at(7.3), at(7.3)))

test("the leaves in the pot lie in its tea", () => {
  const floor = 0.055
  for (const { at: [x, y, z] } of each(settledLeaves(new Float64Array(LEAVES * 16), { radius: POT.radius - 0.05, floor }))) assert.ok(y > floor && y < POT.level && Math.hypot(x, z) < 0.6 * POT.radius)
})
