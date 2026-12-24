// Run with `npm test`. The steel is one mesh from the billet to the knife, its colour is the colour
// of hot steel, and what the journeys ask of it is in order.
import assert from "node:assert/strict"
import test from "node:test"

import { ABOUT } from "../journeys/about.js"
import { HOME } from "../journeys/home.js"
import { KNIFE, heatLight, rise, steelGeometry } from "./forging.js"
import { ONIONS } from "./world.js"

test("the bar of steel is drawn out into the knife, lying on its anvil all the while", () => {
  const { attributes, morphAttributes, index } = steelGeometry()
  const stages = [attributes.position, ...morphAttributes.position]
  assert.equal(stages.length, 5)
  assert.ok(index.array.every((point) => point < attributes.position.count))
  let long = 0
  for (const stage of stages) {
    assert.equal(stage.count, attributes.position.count)
    let [low, from, to] = [Infinity, Infinity, -Infinity]
    for (let point = 0; point < stage.count; point++) {
      const [x, y, z] = [stage.getX(point), stage.getY(point), stage.getZ(point)]
      assert.ok(Number.isFinite(x + y + z))
      low = Math.min(low, y)
      from = Math.min(from, x)
      to = Math.max(to, x)
    }
    assert.ok(Math.abs(low) < 0.012, `a stage stands ${low} off the anvil`)
    assert.ok(to - from > long - 0.02, "a stage is shorter than the one before it, by more than the grinding takes")
    long = to - from
  }
  assert.ok(Math.abs(long - (KNIFE.tip - KNIFE.butt)) < 0.01)
})

test("steel goes from black through red and orange to yellow, and is brighter the hotter it is", () => {
  let was = [0, 0, 0]
  for (let heat = 0; heat <= 1.2; heat += 0.01) {
    const now = heatLight(heat)
    assert.ok(now[0] >= now[1] && now[1] >= now[2])
    now.forEach((part, index) => assert.ok(part >= was[index]))
    was = now
  }
  assert.deepEqual(heatLight(0), [0, 0, 0])
})

test("what a journey asks of the steel is in the order it happens", () => {
  for (const { id, steel, blows = [] } of [HOME, ABOUT]) {
    for (const [name, stops] of Object.entries({ ...steel, blows })) {
      for (let stop = 1; stop < stops.length; stop++) assert.ok(stops[stop][0] > stops[stop - 1][0], `${id}: ${name} goes back in time at stop ${stop}`)
    }
  }
})

test("the onions lie on the stone, clear of the blade", () => {
  for (const { at, tall, size } of Object.values(ONIONS)) for (const [x, z] of [at, tall]) {
    assert.ok(rise(x, z) > 0)
    assert.ok(z + size * 0.5 < KNIFE.spine)
  }
})
