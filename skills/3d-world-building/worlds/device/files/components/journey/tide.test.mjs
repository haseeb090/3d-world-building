// The night's one promise (node --test, no browser): what the phone says of the sea, the sea does.
import assert from "node:assert/strict"
import test from "node:test"

import { HOME } from "./journeys/home.js"
import { stone } from "./world/basalt.js"
import { poseTrack } from "./world/pose.js"
import { HIGH, LOWS, SEA, clock, doing, heightAt, levelAt, wetTo } from "./world/tide.js"
import { COLUMNS, FAR_COLUMNS, LAPTOP, PHONE, TABLET } from "./world/world.js"

test("the water in the set stands as high as the curve on the screen says", () => {
  const [low, high] = [heightAt(LOWS[0]), heightAt(HIGH)]
  for (let hour = LOWS[0]; hour <= LOWS[1]; hour += 0.25) {
    const share = (heightAt(hour) - low) / (high - low)
    assert.ok(Math.abs((levelAt(hour) - SEA.low) / (SEA.high - SEA.low) - share) < 1e-9, `${clock(hour)}: the two part`)
  }
  assert.deepEqual([doing(LOWS[0]), doing(HIGH - 3), doing(HIGH), doing(HIGH + 3)], ["low water", "rising", "high water", "falling"])
})

test("high water touches the phone's foot, and nothing else that stands there", () => {
  const over = levelAt(HIGH) - PHONE.at[1]
  assert.ok(over > 0 && over < 0.03, `the sea stands ${over} m over the phone's foot`)
  assert.ok(COLUMNS.some(({ x, z, height }) => height === PHONE.at[1] && Math.hypot(x, z) < 0.5), "the phone stands on stone")
  for (const { at } of [LAPTOP, TABLET]) assert.ok(at[1] > levelAt(HIGH) + 0.02, "the laptop and the tablet stay dry")
})

test("no stone hangs in the air when the sea goes down", () => {
  const tallest = FAR_COLUMNS.reduce((a, b) => (b.height > a.height ? b : a))
  const { array } = stone([tallest]).attributes.position
  assert.ok(Math.min(...array.filter((_, index) => index % 3 === 1)) < SEA.low, "the foot of the tallest shows")
})

test("the scroll takes the night one way, and the stone stays wet behind the water", () => {
  const track = poseTrack(HOME.poses.tide, { hour: 0 })
  const now = {}
  let [hour, wet, highest] = [0, -9, -9]
  for (let t = 0; t <= HOME.beats.length; t += 0.02) {
    const next = track(t, now).hour
    assert.ok(next >= hour - 1e-9, `the hour runs back at ${t.toFixed(2)}`)
    assert.ok(wetTo(next) >= wet - 1e-9, `the stone dries at ${t.toFixed(2)}`)
    ;[hour, wet, highest] = [next, wetTo(next), Math.max(highest, levelAt(next))]
  }
  assert.ok(SEA.high - highest < 0.002, "the scroll passes high water")
  assert.ok(levelAt(hour) < SEA.low + 0.03, "and ends with the sea gone down again")
})
