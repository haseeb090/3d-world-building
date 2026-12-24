// The writing, checked without a picture: the pen goes over the page as a hand moves it, and what it
// writes lies on the paper it is drawn on.
import assert from "node:assert/strict"
import { test } from "node:test"
import { write } from "./script.js"
import { BOOK, EARLIER, LETTER_WORDS, SENTENCE, TITLE, WET, sentence } from "./page.js"
import { LETTER } from "./plan.js"

test("the pen never jumps, and is off the paper only from one stroke to the next", () => {
  const { strokes, long, at } = sentence()
  const [first, last] = [strokes[0][0], strokes.at(-1).at(-1)]
  assert.ok(Math.hypot(at(0).x - first[0], at(0).y - first[1]) < 1e-6)
  assert.ok(Math.hypot(at(long).x - last[0], at(long).y - last[1]) < 1e-6)
  const step = long / 6000
  let [before, lifted] = [at(0), 0]
  for (let t = step; t <= long; t += step) {
    const now = at(t)
    assert.ok(Math.hypot(now.x - before.x, now.y - before.y) < step * 3, `a jump at ${t.toFixed(3)}`)
    assert.ok(now.down ? now.lift === 0 : now.lift >= 0)
    if (before.down && !now.down) lifted++
    before = now
  }
  assert.equal(lifted, strokes.length - 1)
})

test("strokes are inked one after another, each thicker and thinner as a nib makes it", () => {
  const { strokes, long } = sentence()
  let clock = 0
  for (const stroke of strokes) for (const [x, y, half, when] of stroke) {
    assert.ok([x, y, half, when].every(Number.isFinite) && half > 0 && when >= clock && when <= long)
    clock = when
  }
  const wide = strokes.flat().map((point) => point[2])
  assert.ok(Math.max(...wide) > 2.5 * Math.min(...wide))
})

test("all that is written lies on its paper", () => {
  const spread = ({ lines, at, set }) => {
    const points = write(lines, set).strokes.flat()
    const [xs, ys] = [0, 1].map((axis) => points.map((point) => point[axis] + at[axis]))
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  }
  const inside = (name, box, [left, top, right, foot]) => {
    const [x0, y0, x1, y1] = spread(box)
    assert.ok(x0 > left && y0 > top && x1 < right && y1 < foot, `${name}: ${[x0, y0, x1, y1].map((value) => value.toFixed(2))}`)
  }
  const [wide, down] = [BOOK.wide, BOOK.high / 2]
  inside("the sentence", SENTENCE, [WET[0], WET[1], WET[0] + WET[2], WET[1] + WET[3]])
  inside("the heading", TITLE, [0, -down, wide, down])
  inside("the left page", EARLIER, [-wide, -down, 0, down])
  inside("the letter", LETTER_WORDS, [-LETTER.wide / 2, -LETTER.high / 2, LETTER.wide / 2, LETTER.high / 2])
})
