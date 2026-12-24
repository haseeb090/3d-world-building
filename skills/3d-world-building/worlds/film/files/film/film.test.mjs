// The example's own films (node --test): the pages count on the frames the script draws, nothing
// jumps between one frame and the next, and a shadow falls away from the light. When frames of your
// own take their place, delete the folder film/ and this goes with it.
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import test from "node:test"

import { ABOUT } from "../components/journey/journeys/about.js"
import { HOME } from "../components/journey/journeys/home.js"

const require = createRequire(import.meta.url)
const sharp = require("sharp")
const { FILMS, momentOf, countOf } = require("./draw.cjs")
const { grain, press, expose } = require("./paper.cjs")
const { drawing, box } = require("./cut.cjs")

test("each page holds on the pictures its film comes to rest on", () => {
  for (const [id, journey] of [["home", HOME], ["about", ABOUT]]) {
    assert.equal(journey.film.count, countOf(FILMS[id]), `${id}: as many frames as the script draws`)
    const held = [...new Set(journey.film.at.map(([, frame]) => frame))]
    assert.deepEqual(held.map((frame) => momentOf(FILMS[id], frame)), held.map((_, k) => k), `${id}: the frames held are its pictures`)
  }
})

test("nothing jumps from one frame to the next", async () => {
  // A sheet's name stands in for the sheet: only the places are asked for.
  const pressed = new Proxy({}, { get: (_, name) => ({ name }) })
  for (const [id, film] of Object.entries(FILMS)) for (const [name, S] of Object.entries(film.stages)) {
    const stage = { ...S, list: film.sheets({ ...S }) }
    let before = null
    for (let n = 0; n < countOf(film); n++) {
      const { leaves } = await film.picture(momentOf(film, n), stage, pressed, async (part) => ({ name: part }))
      const now = new Map(leaves.map(({ sheet, at = [0, 0], cam }) => [sheet.name, [at[0] + cam[0], at[1] + cam[1]]]))
      for (const [part, [x, y]] of before ? now : []) if (before.has(part)) {
        const [u, v] = before.get(part)
        assert.ok(Math.hypot(x - u, y - v) < 48, `${id}, ${name}: ${part} moves ${Math.round(Math.hypot(x - u, y - v))} pixels at frame ${n}`)
      }
      before = now
    }
  }
})

test("a shadow falls away from the light, and further from a sheet that stands higher", async () => {
  const [W, H] = [240, 120]
  const surface = grain()
  const cut = (...at) => {
    const sheet = drawing(0, 0, W, H)
    sheet.piece(box(...at), "#ffffff")
    return press(sharp, sheet.svg(), { w: W, h: H, tooth: 0 }, surface)
  }
  const [card, patch] = [await cut(0, 0, W, H), await cut(100, 40, 40, 40)]
  // How light the card is at x, beside the patch, with a lamp there and the patch that far in front.
  const beside = (lampX, z) => {
    const key = { x: lampX, y: 60, z: 600, r: 10, reach: 2000, colour: [1, 1, 1] }
    const light = { keys: [key], backs: [], ambient: [0, 0, 0], air: [0, 0, 0], exposure: 0.5 }
    const out = expose({ W, H }, [{ sheet: card, z: 0 }, { sheet: patch, z }], light, Buffer.alloc(W * H * 3))
    return (x) => out[(60 * W + x) * 3]
  }
  const [fromLeft, fromRight, lower] = [beside(-600, 40), beside(840, 40), beside(-600, 15)]
  assert.ok(fromLeft(172) < fromLeft(68) * 0.7, "lit from the left, it lies to the right")
  assert.ok(fromRight(68) < fromRight(172) * 0.7, "lit from the right, to the left")
  assert.ok(fromLeft(172) < lower(172) * 0.7, "and a sheet that stands lower throws a shorter one")
})
