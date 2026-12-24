// The playground's plain side: run by `node --test` in the site, with the kit's own tests.
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import test from "node:test"
import { contrast } from "../journey/theme.js"
import { FINISH_NAMES } from "../journey/world/finish.js"
import { checkProducts } from "../journey/world/goods.js"
import { SHAPES } from "../journey/world/shapes.js"
import EXAMPLES from "./examples.js"
import { FINISHES, FORMS, commandFor, dominant, dressOf, fitOf, rowColour, takesCold } from "./label.js"
import { INK, READS, STAGES, inkOn, paperOf, readable, stageOf, standOf } from "./set.js"

const pixels = (...list) => Uint8Array.from(list.flatMap(([count, rgba]) => Array(count).fill(rgba).flat()))

test("every form stands in the studio in every finish, as the kit takes a product", () => {
  for (const { id } of FORMS) {
    assert.ok(FINISHES[id]?.length, id)
    const { height, open, turn } = standOf(id)
    assert.ok(height > 0 && height <= 1 && Number.isFinite(turn), id)
    for (const finish of FINISHES[id]) {
      const dress = dressOf(id, finish, EXAMPLES[id])
      assert.deepEqual(checkProducts([{ id: "one", form: id, label: EXAMPLES[id].url, at: [0, 0, 0], height, open, ...dress }]), [], `${id} ${finish.id}`)
      for (const spec of Object.values(dress.finish)) assert.ok(FINISH_NAMES.includes(typeof spec === "string" ? spec : spec.kind), `${id}: ${JSON.stringify(spec)}`)
    }
  }
  assert.ok(takesCold("can") && takesCold("jar") && !takesCold("card"))
})

test("every form has an example of its own shape", () => {
  for (const { id } of FORMS) {
    assert.equal(fitOf(EXAMPLES[id].size, id).own, true, id)
    assert.ok(existsSync(new URL(`../../public${EXAMPLES[id].url}`, import.meta.url)), EXAMPLES[id].url)
  }
})

test("the fit says what the kit's setup says", () => {
  // The can's own shape: all the way round, sharp at 10 px a mm.
  const [w, h] = SHAPES.can.label
  const right = fitOf([w * 10, h * 10], "can")
  assert.match(right.note, /^laid all the way round/)
  assert.deepEqual([right.own, right.soft, Math.round(right.arc * 100)], [true, false, 100])
  // A square on a can: never stretched, a front label part of the way round.
  const square = fitOf([1200, 1200], "can")
  assert.match(square.note, /of the way round: a front label/)
  assert.ok(!square.own && square.arc < 0.6)
  // On a flat face it keeps its shape too: as wide as it is tall, wherever it lies.
  for (const form of ["card", "box", "phone"]) {
    const { rect, own } = fitOf([1200, 1200], form)
    const [across, down] = SHAPES[form].label
    assert.ok(Math.abs(((rect[2] - rect[0]) * across) / ((rect[3] - rect[1]) * down) - 1) < 0.01 && !own, form)
  }
  assert.equal(fitOf([300, 300], "box").soft, true)
})

test("the paper is the leading colour's, deep, and the ink always reads on it", () => {
  // Mostly blue with a little white: blue leads, white is not counted.
  const blue = dominant(pixels([30, [31, 79, 168, 255]], [50, [255, 255, 255, 255]], [5, [245, 211, 59, 255]]))
  assert.ok(blue[2] > blue[0] && blue[2] > 150)
  assert.equal(dominant(pixels([10, [120, 120, 120, 255]])), null)
  const papers = [paperOf(null), ...STAGES.map(({ id }) => stageOf(id, { lead: blue, own: "#808080" }).paper)]
  for (let hue = 0; hue < 360; hue += 5) {
    for (const [low, high] of [[20, 90], [40, 160], [30, 250], [170, 245]]) {
      const at = (shift) => Math.round(high - (high - low) * Math.max(0, Math.min(1, Math.min((shift + hue / 60) % 6, 4 - ((shift + hue / 60) % 6)))))
      const paper = paperOf([at(5), at(3), at(1)])
      const rgb = [1, 3, 5].map((from) => parseInt(paper.slice(from, from + 2), 16))
      assert.ok(1 - Math.min(...rgb) / Math.max(...rgb) > 0.35, `${paper} is a pastel (hue ${hue})`)
      papers.push(paper, readable(paper))
    }
  }
  for (const paper of papers) assert.ok(contrast(INK[inkOn(paper)], paper) >= READS, paper)
})

test("the plain parts of a pack take the label's own edge", () => {
  const flecked = pixels([50, [200, 30, 20, 255]], [14, [255, 255, 255, 255]])
  assert.equal(rowColour(flecked, 64, 0), "#c81e14")
  assert.equal(rowColour(pixels([40, [0, 0, 0, 0]], [24, [200, 30, 20, 255]]), 64, 0), null)
  const read = { colour: [200, 30, 20], top: "#c81e14", foot: "#101010" }
  assert.equal(dressOf("tube", FINISHES.tube[0], read).finish.seal.color, "#c81e14")
  assert.equal(dressOf("pouch", FINISHES.pouch[0], read).finish.body.color, "#101010")
  // Water in frosted glass, whatever the label: a red drink in it is a dusty pink.
  const frosted = FINISHES.bottle.find(({ id }) => id === "frosted")
  assert.equal(dressOf("bottle", frosted, read).liquid, dressOf("bottle", frosted, { ...read, colour: [30, 60, 200] }).liquid)
})

test("the command names the form and a plain file name", () => {
  assert.equal(commandFor("bottle", "art.png"), "npx 3d-world-building new my-site --kind product --form bottle --label art.png")
  assert.equal(commandFor("can", "my label (1).png"), "npx 3d-world-building new my-site --kind product --form can --label my-label.png")
})
