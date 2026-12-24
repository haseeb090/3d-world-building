import assert from "node:assert/strict"
import { test } from "node:test"
import { FLAT, createSheet } from "./sheet.js"

const SIZE = { wide: 3.2, high: 4.3, thick: 0.009, across: 24, along: 32 }
const poses = Array.from({ length: 60 }, (_, step) => ({ lift: step * 0.11, aim: 0.7 * (1 - step / 59), bend: 1.2 + step / 100, round: 0.42, bow: 0.05 }))

test("the sheet is bent and never stretched: neighbours keep their distance in every pose", () => {
  const sheet = createSheet(SIZE)
  sheet.set(FLAT)
  // Measured half way through the sheet, between its two faces.
  const middle = (at) => [0, 1, 2].map((axis) => (sheet.position[at * 3 + axis] + sheet.position[(sheet.points + at) * 3 + axis]) / 2)
  const row = SIZE.across + 1
  const pairs = []
  for (let j = 1; j < SIZE.along - 1; j += 3) for (let i = 1; i < SIZE.across - 1; i += 3) pairs.push([j * row + i, j * row + i + 1], [j * row + i, (j + 1) * row + i])
  const lay = pairs.map(([a, b]) => Math.hypot(...middle(a).map((value, axis) => value - middle(b)[axis])))
  for (const pose of poses) {
    sheet.set(pose)
    pairs.forEach(([a, b], k) => {
      const apart = Math.hypot(...middle(a).map((value, axis) => value - middle(b)[axis]))
      // (Straight across a bend is a hair shorter than along it.)
      assert.ok(apart < lay[k] * 1.002 && apart > lay[k] * 0.97, `lift ${pose.lift.toFixed(2)}: ${apart} for ${lay[k]}`)
    })
  }
})

test("it is flat until it is lifted, comes away without a jump, and nothing is lost", () => {
  const sheet = createSheet(SIZE)
  sheet.set(FLAT)
  assert.ok(sheet.position.every((value, at) => at % 3 !== 1 || (value >= -1e-6 && value < SIZE.thick + 1e-6)))
  let before = sheet.position.slice()
  for (const pose of poses) {
    sheet.set(pose)
    assert.ok(sheet.position.every(Number.isFinite) && sheet.normal.every(Number.isFinite))
    assert.ok(Math.min(...sheet.position.filter((_, at) => at % 3 === 1)) > -1e-6, "never through what it lies on")
    let most = 0
    for (let at = 0; at < before.length; at++) most = Math.max(most, Math.abs(sheet.position[at] - before[at]))
    assert.ok(most < 0.45, `moves ${most} in one step at ${pose.lift}`)
    before = sheet.position.slice()
  }
})
