// Tests for the pure parts of the tools for an owner's pictures: no picture files, no sharp.
//   node --test <skill>/scripts/workshop.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const { pieces, bites, shade, between, foot, BITE } = require("./cutout.cjs")
const { fewer, flare, notches } = require("./profile.cjs")
const { wrapAt, PACKS } = require("./label-check.cjs")

// The product kit's forms, read as they are (shapes.js has no imports; a data URL loads it as a
// module whatever the Node version and the folder's package.json say).
const { readFileSync } = require("fs")
const shapesSource = readFileSync(new URL("../kits/product/files/components/journey/world/shapes.js", import.meta.url), "utf8")
const { SHAPES, roundOf, fitLabel } = await import("data:text/javascript," + encodeURIComponent(shapesSource))

// A mask from rows of text: "#" is the thing, "." is ground (1 in a ground mask).
const draw = (rows) => ({ width: rows[0].length, height: rows.length, cells: rows.join("") })
const groundMask = ({ cells }) => Uint8Array.from(cells, (c) => (c === "." ? 1 : 0))
const thingMask = ({ cells }) => Uint8Array.from(cells, (c) => (c === "#" ? 1 : 0))

test("wrapAt: the label's middle faces front and the seam faces back", () => {
  assert.equal(wrapAt(0, 0.5, 207, 207).u, 0.5)
  assert.ok([0, 1].includes(wrapAt(0, 0, 207, 207).u))
  // The right edge of the body is a quarter of the way round: three quarters across the label.
  assert.ok(Math.abs(wrapAt(1, 0.5, 207, 207).u - 0.75) < 1e-9)
})

test("wrapAt: columns are placed by the arcsine, so the label crowds towards the edges", () => {
  const half = wrapAt(0.5, 0.5, 207, 207).u - 0.5 // asin(0.5) is a twelfth of a turn
  assert.ok(Math.abs(half - 1 / 12) < 1e-9)
  const middle = wrapAt(0.1, 0.5, 207, 207).u - wrapAt(0, 0.5, 207, 207).u
  const edge = wrapAt(1, 0.5, 207, 207).u - wrapAt(0.9, 0.5, 207, 207).u
  assert.ok(edge > 3 * middle)
})

test("wrapAt: a label part of the way round leaves the back bare", () => {
  const { round, wrap } = PACKS.jar
  assert.equal(wrapAt(0, 0.5, round, wrap[0]).onLabel, true)
  assert.equal(wrapAt(0, 0, round, wrap[0]).onLabel, false)
})

test("PACKS and the product kit's SHAPES agree for the forms both have", () => {
  const both = Object.keys(PACKS).filter((name) => SHAPES[name])
  assert.deepEqual(both.sort(), ["bottle", "box", "can", "card", "jar"])
  // A card's face (the kit's card label is its front and back side by side); a box's faces are
  // the owner's own size, so the table gives none.
  assert.deepEqual(PACKS.card.wrap, SHAPES.card.size.slice(0, 2))
  assert.equal(PACKS.box.wrap, undefined)
  for (const name of both.filter((each) => SHAPES[each].kind === "turned")) {
    const pack = PACKS[name]
    const shape = SHAPES[name]
    assert.ok(Math.abs(pack.round - roundOf(shape)) < 1, `${name}: PACKS goes ${pack.round} mm round, shapes.js ${roundOf(shape).toFixed(1)}`)
    assert.deepEqual(pack.wrap, shape.label, `${name}: PACKS's label is ${pack.wrap}, shapes.js's ${shape.label}`)
    // What label-check calls the label's share of the way round is how the site lays it.
    assert.ok(Math.abs(fitLabel(shape, { wrap: pack.wrap }).arc - Math.min(1, pack.wrap[0] / pack.round)) < 0.01, `${name}: laid as far round on the site as label-check draws it`)
  }
})

test("pieces: things joined corner to corner are one, biggest first", () => {
  const picture = draw([
    "##.....",
    "##.....",
    "..#..##",
    ".......",
  ])
  const { pieces: found } = pieces(thingMask(picture), picture.width, picture.height)
  assert.deepEqual(found.map((p) => p.size), [5, 2])
  assert.deepEqual([found[0].left, found[0].top, found[0].right, found[0].bottom], [0, 0, 2, 2])
})

test("fewer: a straight run keeps its ends, a corner keeps its corner", () => {
  assert.deepEqual(fewer([[0, 0], [1, 1], [2, 2], [3, 3]], 0.01), [[0, 0], [3, 3]])
  assert.deepEqual(fewer([[0, 0], [5, 0], [5, 0.5], [5, 5]], 0.1), [[0, 0], [5, 0], [5, 5]])
})

test("bites: a clean cut takes nothing from inside the outline; a bitten one does", () => {
  const clean = draw([
    "........",
    ".######.",
    ".######.",
    ".######.",
    "........",
  ])
  assert.equal(bites(groundMask(clean), clean.width, clean.height).share, 0)
  const bitten = draw([
    "........",
    ".######.",
    ".##..##.",
    ".######.",
    "........",
  ])
  // The two pixels are ground joined to nothing; a flood would only take them through a leak,
  // and this measure counts what was taken, however it got there.
  const found = bites(groundMask(bitten), bitten.width, bitten.height)
  assert.ok(found.share > BITE)
  assert.equal(found.from, 2)
  assert.equal(found.to, 2)
})

// RGB data from a function of the pixel.
const paint = (width, height, colour) => {
  const data = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(colour(x, y), (y * width + x) * 3)
  return data
}
const GROUND = [230, 229, 224]
const shadeOf = (k) => GROUND.map((c) => Math.round(c * k))

test("shade: a soft shadow beside the foot is found, and it lies outside the thing's sides", () => {
  const width = 60, height = 40
  // A yellow block standing on the ground, a shadow fading out to either side of its foot.
  const inBlock = (x, y) => x >= 20 && x < 40 && y >= 5 && y < 30
  const data = paint(width, height, (x, y) => {
    if (inBlock(x, y)) return [220, 180, 30]
    const d = Math.hypot((x - 30) / 25, (y - 30) / 4)
    return d < 1 ? shadeOf(0.85 + 0.15 * d) : GROUND
  })
  const ground = Uint8Array.from({ length: width * height }, (_, i) => (data[i * 3] === GROUND[0] && data[i * 3 + 1] === GROUND[1] ? 1 : 0))
  const found = shade(data, width, height, 3, ground, GROUND)
  assert.ok(found.count > 50)
  const all = Uint8Array.from(ground, (v, i) => v | found.mask[i])
  assert.ok(between(all, found.mask, width, height).share <= BITE)
  for (let i = 0; i < found.mask.length; i++) if (found.mask[i]) assert.ok(!inBlock(i % width, (i / width) | 0))
  // Kept, it widens the foot.
  const wide = foot(ground, found.mask, width, height)
  assert.ok(wide && wide.widest > wide.body)
})

test("shade: grey the ground's hue fading up inside the thing is caught by between", () => {
  const width = 40, height = 40
  // A block with a slot up its middle, grey that fades from the ground's colour at the foot.
  const inBlock = (x, y) => x >= 10 && x < 30 && y >= 5 && y < 35
  const inSlot = (x, y) => x >= 17 && x < 23 && y >= 10 && y < 35
  const data = paint(width, height, (x, y) => (inSlot(x, y) ? shadeOf(1 - (35 - y) * 0.01) : inBlock(x, y) ? [220, 180, 30] : GROUND))
  const ground = Uint8Array.from({ length: width * height }, (_, i) => (inBlock(i % width, (i / width) | 0) ? 0 : 1))
  const found = shade(data, width, height, 3, ground, GROUND)
  const all = Uint8Array.from(ground, (v, i) => v | found.mask[i])
  assert.ok(between(all, found.mask, width, height).share > BITE)
})

test("shade: the hard edge of a grey thing stops it", () => {
  const width = 30, height = 30
  const inBlock = (x, y) => x >= 10 && x < 20 && y >= 5 && y < 25
  const data = paint(width, height, (x, y) => (inBlock(x, y) ? shadeOf(0.6) : GROUND)) // grey, the ground's own hue
  const ground = Uint8Array.from({ length: width * height }, (_, i) => (inBlock(i % width, (i / width) | 0) ? 0 : 1))
  assert.equal(shade(data, width, height, 3, ground, GROUND).count, 0)
})

test("flare: a foot wider than the body is found, with the body's radius", () => {
  const body = Array(100).fill(10)
  assert.equal(flare(body), null)
  const flared = [14, 15, 14, 13, 12, ...Array(95).fill(10)]
  const found = flare(flared)
  assert.deepEqual([found.from, found.to, found.widest, found.body], [0, 4, 15, 10])
})

test("notches: a dip narrower than both sides is found; a step to a neck is not", () => {
  const dipped = [...Array(50).fill(20), 8, 9, ...Array(48).fill(20)]
  assert.deepEqual(notches(dipped).map(({ from, to, narrowest }) => [from, to, narrowest]), [[50, 51, 8]])
  const bottle = [...Array(60).fill(20), ...Array(40).fill(6)]
  assert.deepEqual(notches(bottle), [])
})
