import assert from "node:assert/strict"
import test from "node:test"
import { HOME } from "./journeys/home.js"
import { LONG, strike } from "./world/strike.js"
import { LAMPS, SHOPS } from "./world/world.js"

test("a tube catches twice at the most, then holds, and its shop is lit", () => {
  let [caught, before] = [0, 0]
  for (let ms = 0; ms <= LONG * 1000; ms += 5) {
    const [tube, bulb] = strike(ms / 1000)
    assert.ok(tube >= 0 && tube <= 1 && bulb >= 0 && bulb <= 1)
    if (tube > 0.5 && before <= 0.5) caught++
    before = tube
  }
  assert.ok(caught <= 2, `${caught} flashes`)
  assert.deepEqual(strike(0), [0, 0])
  assert.deepEqual(strike(LONG), [1, 1])
})

test("the shops light in the order they are come to, all of them by the middle of their beat", () => {
  assert.equal(HOME.lit.length, SHOPS.length)
  HOME.lit.forEach((moment, shop) => assert.ok(!shop || moment > HOME.lit[shop - 1]))
  assert.ok(HOME.lit.at(-1) < 1.5)
  LAMPS.forEach(({ shop }) => assert.ok(shop === undefined || SHOPS[shop]))
})
