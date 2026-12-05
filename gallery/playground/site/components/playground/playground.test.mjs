// The playground's plain side: run by `node --test` in the site, with the kit's own tests.
import assert from "node:assert/strict"
import test from "node:test"
import { FINISHES, FORMS, commandFor, dominant, fitOf, takesCold, washOf } from "./label.js"
import { FINISH_NAMES } from "../journey/world/finish.js"
import { SHAPES } from "../journey/world/shapes.js"

test("every form has finishes the kit knows", () => {
  for (const { id } of FORMS) {
    assert.ok(FINISHES[id]?.length, id)
    for (const { finish } of FINISHES[id]) for (const spec of Object.values(finish)) assert.ok(FINISH_NAMES.includes(typeof spec === "string" ? spec : spec.kind), `${id}: ${JSON.stringify(spec)}`)
  }
  assert.ok(takesCold("can") && takesCold("jar") && !takesCold("card"))
})

test("the fit says what the kit's setup says", () => {
  const [w, h] = SHAPES.can.label
  // The can's own shape: all the way round, sharp at 10 px a mm.
  const right = fitOf([w * 10, h * 10], "can")
  assert.equal(right.own, true)
  assert.match(right.note, /^laid all the way round/)
  assert.equal(right.soft, false)
  // A square on a can: never stretched, a front label part of the way round.
  const square = fitOf([1200, 1200], "can")
  assert.equal(square.own, false)
  assert.match(square.note, /of the way round: a front label/)
  // On a card the whole picture covers the face: the stretch is named, as the setup words it.
  const [cw, ch] = SHAPES.card.label
  const card = fitOf([1200, 1200], "card")
  assert.equal(card.turned, false)
  assert.equal(card.way, "stretched")
  assert.equal(card.by, Math.round(Math.abs(1 / (cw / ch) - 1) * 100))
  assert.equal(card.soft, 1200 / cw < 8)
  assert.deepEqual(fitOf([700, 1400], "phone").worth, [Math.round(SHAPES.phone.label[0] * 10), Math.round(SHAPES.phone.label[1] * 10)])
})

test("the stage's colour comes from the picture's leading colour", () => {
  const pixels = (list) => Uint8Array.from(list.flatMap((rgba) => rgba))
  // Mostly blue with a little white: blue leads, white is not counted.
  const blue = dominant(pixels([...Array(30).fill([31, 79, 168, 255]), ...Array(50).fill([255, 255, 255, 255]), ...Array(5).fill([245, 211, 59, 255])]))
  assert.ok(blue[2] > blue[0] && blue[2] > 150)
  assert.equal(dominant(pixels(Array(10).fill([120, 120, 120, 255]))), null)
  assert.match(washOf(blue).light, /^hsl\(2\d\d /)
  assert.match(washOf(null).light, /^hsl\(205 /)
})

test("the command names the form and a plain file name", () => {
  assert.equal(commandFor("bottle", "art.png"), "npx 3d-world-building new my-site --kind product --form bottle --label art.png")
  assert.equal(commandFor("can", "my label (1).png"), "npx 3d-world-building new my-site --kind product --form can --label my-label.png")
})
