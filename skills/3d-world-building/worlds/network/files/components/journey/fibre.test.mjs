import assert from "node:assert/strict"
import test from "node:test"
import { bundle, filled, knit } from "./world/fibre.js"
import { FERRULES, HUB, grow, inHub } from "./world/grove.js"

const { bundles } = grow()
const point = ({ at }, step) => at.subarray(step * 3, step * 3 + 3)
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
// How many pairs of strands do more than touch at a step of the way.
const crowded = (strands, step) => strands.reduce((sum, a, index) => sum + strands.slice(0, index).filter((b) => apart(point(a, step), point(b, step)) < (a.radius + b.radius) * 0.9).length, 0)

test("every strand is a line of real points", () => {
  for (const { at, radius } of bundles.flatMap((one) => one.strands)) assert.ok(radius > 0 && at.every(Number.isFinite))
})

test("the strands of a bundle run beside one another, also where it parts", () => {
  const { strands } = bundle({ points: [[0, 0, 0], [0, 2, 0], [0, 4, 0]], radius: 0.3, ...filled(91), strand: 0.0095, open: [[2, 0.95, 0.7]], stray: 0 })
  for (let step = 0; step < strands[0].at.length / 3; step++) assert.equal(crowded(strands, step), 0)
})

test("the route comes up inside the first tree, in seats of its own", () => {
  // The route, and after its three boughs the three heads of the first tree. (A strand in twenty strays.)
  const trunk = [bundles[0], ...bundles.slice(4, 7)].flatMap((one) => one.strands).filter((one) => point(one, 0)[1] < 0)
  assert.equal(trunk.length, 273)
  assert.ok(crowded(trunk, 0) < 6)
})

test("the route has a strand for each ferrule of the hub, and ends in it", () => {
  const ends = bundles[0].strands.map((one) => point(one, one.at.length / 3 - 1))
  assert.equal(ends.length, FERRULES.length)
  for (const [x, z] of FERRULES) assert.ok(ends.some((end) => apart(end, inHub(x, HUB.under, z)) < 0.001))
})

test("it is no more than a graphics card can be asked to draw", () => {
  const [full, lite] = [bundles, grow(true).bundles].map((some) => knit(some).index.count / 3)
  assert.ok(full < 450000, `${full} triangles`)
  assert.ok(lite < full * 0.7, `${lite} of ${full}`)
})
