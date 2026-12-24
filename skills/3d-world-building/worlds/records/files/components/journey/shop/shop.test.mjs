// The record shop's own rules, held in Node: node --test
import assert from "node:assert/strict"
import { test } from "node:test"
import { CRATE, DECK, STYLUS, armTurn } from "../world/world.js"
import { flicked } from "../journeys/home.js"
import { FEET, LEAN, createFlick, lying, stepFlick } from "./flick.js"
import { LAST, RECORDS, addToBag, choose, getBag, getChoice, scrolledTo } from "./records.js"
import { BACK, SIZE, sleeve } from "./shapes.js"

test("sleeves fall forward one after another, never through each other, and come to rest", () => {
  const crate = createFlick(RECORDS.length)
  let last = 0
  for (const choice of [5, 1, LAST, 0]) {
    let frames = 0
    while (stepFlick(crate, choice, 1 / 60)) {
      crate.angle.forEach((angle, index) => {
        assert.ok(index === 0 || crate.angle[index - 1] >= angle - LEAN.each - 1e-9, `sleeve ${index} went through the one before it`)
        assert.ok(angle >= LEAN.back - 1e-9 && angle <= lying(index) + 1e-9, "a sleeve went through the crate")
      })
      assert.ok(++frames < 400, "the crate never comes to rest")
    }
    crate.angle.forEach((angle, index) => assert.ok(Math.abs(angle - (index < choice ? lying(index) : LEAN.back)) < 1e-9))
    assert.ok(frames > 20 && (last = frames), "it takes a moment")
  }
  stepFlick(crate, 3, 1 / 60, true)
  assert.equal(crate.angle.filter((angle) => angle > 0).length, 3, "with less motion it is done at once")
})

test("those that have fallen lie on the front board and on each other", () => {
  const short = CRATE.deep / 2 - CRATE.wall - FEET.first - (CRATE.low - CRATE.foot) * Math.tan(LEAN.forward)
  assert.ok(short > 0.03 && short < 0.08, `the first stops ${short} short of the board, and it is 0.04 thick there`)
  for (let index = 1; index < LAST; index++) {
    // Two swollen sleeves meet about 2.45 up, where they are 0.06 thick together.
    const apart = FEET.step * Math.cos(lying(index)) - 2.45 * LEAN.each
    assert.ok(apart > 0.06 && apart < 0.075, `sleeve ${index} is ${apart} from the one it lies on`)
  }
})

test("the scroll goes on from what was chosen by hand, inside the crate", () => {
  assert.deepEqual([0, 1.02, 1.5, 3].map(flicked), [0, 0, 5, 5])
  scrolledTo(3)
  assert.equal(getChoice(), 3)
  choose(6)
  assert.equal(getChoice(), 6)
  scrolledTo(5)
  assert.equal(getChoice(), LAST)
  choose(99)
  assert.equal(getChoice(), LAST)
  scrolledTo(0)
  assert.equal(getChoice(), 0)
})

test("the bag keeps what is put in it, in order", () => {
  addToBag("water")
  addToBag("moon")
  addToBag("water")
  assert.deepEqual(getBag(), ["water", "moon", "water"])
})

test("the needle stands in the groove it is sent to", () => {
  for (const radius of [0.7, 1.18, 1.4]) {
    const turn = armTurn(radius)
    const [x, z] = STYLUS.at
    const at = [DECK.arm[0] + x * Math.cos(turn) + z * Math.sin(turn), DECK.arm[1] - x * Math.sin(turn) + z * Math.cos(turn)]
    assert.ok(Math.abs(Math.hypot(...at) - radius) < 1e-6, `asked for ${radius}, stands at ${Math.hypot(...at)}`)
  }
})

test("a sleeve is a square of its size, and shut where it is folded", () => {
  const made = sleeve()
  made.computeBoundingBox()
  const { min, max } = made.boundingBox
  assert.ok(Math.abs(max.y - min.y - SIZE) < 1e-6)
  assert.ok(max.z - min.z > 0.03 && max.z - min.z < 0.08, "as thick as a record in card")
  const { normal, color, uv } = made.attributes
  for (let index = 0; index < color.count; index++) {
    const back = normal.getZ(index) < -0.9
    assert.ok(back || color.getX(index) === 1, "only the back is shaded")
    assert.ok(back ? uv.getY(index) < BACK + 1e-6 : uv.getY(index) > BACK - 1e-6, "the back wears the back's part of the picture, the rest none of it")
  }
})
