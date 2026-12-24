// node --test
import assert from "node:assert/strict"
import { test } from "node:test"
import { ABOUT } from "../journeys/about.js"
import { HOME } from "../journeys/home.js"
import { natural } from "./bay.js"
import { FLEET } from "./fleet.js"
import { TIDE, bedOf, levelAt, lies, slack } from "./tide.js"

const levels = (journey) => Array.from({ length: 401 }, (_, step) => levelAt(journey, (step / 400) * journey.beats.length))

test("the sea only comes in on the home page, and only goes out on the second", () => {
  const [home, about] = [levels(HOME), levels(ABOUT)]
  assert.ok(home.every((level, index) => !index || level >= home[index - 1] - 1e-9) && home[0] === TIDE.low && home.at(-1) === TIDE.high)
  assert.ok(about.every((level, index) => !index || level <= about[index - 1] + 1e-9) && about[0] === TIDE.high)
})

test("every boat floats clear of the bottom, but the one that is left dry, which lies along it", () => {
  for (const boat of FLEET) {
    const [{ at: [x, z], turn, draws, ground }, bed] = [boat, bedOf(boat, natural)]
    const [high, low] = [TIDE.high, TIDE.low].map((level) => lies({ ...boat, bed }, level))
    assert.equal(high.afloat, 1, `${boat.at} is aground at high water`)
    assert.equal(low.afloat, ground ? 0 : 1, `${boat.at} at low water`)
    if (!ground) continue
    for (const along of [-1.3, 0, 1.3]) {
      const out = along * Math.cos(low.pitch) + draws * Math.sin(low.pitch)
      const gap = low.y + along * Math.sin(low.pitch) - draws * Math.cos(low.pitch) - natural(x + Math.cos(turn) * out, z - Math.sin(turn) * out)
      assert.ok(Math.abs(gap) < 0.06, `her keel is ${gap.toFixed(2)} m off the ground ${along} m along`)
    }
  }
})

test("a mooring is as long as it was cut, however slack it hangs", () => {
  for (const [long, apart] of [[6, 6], [6.2, 6], [7, 6.4]]) {
    const fall = slack(long, apart)
    const at = Array.from({ length: 201 }, (_, step) => [(step / 200) * apart, 4 * fall * (step / 200) * (1 - step / 200)])
    const run = at.slice(1).reduce((sum, [x, y], index) => sum + Math.hypot(x - at[index][0], y - at[index][1]), 0)
    assert.ok(Math.abs(run - long) < 0.05, `${run} m of rope for ${long}`)
  }
})
