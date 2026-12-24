import assert from "node:assert/strict"
import test from "node:test"
import { POTS } from "../world/world.js"
import { arrange, BRINGS, deepest, GREENS, shelf, STEMS } from "./bunch.js"
import { KINDS } from "./flowers.js"
import { CM } from "./plant.js"
import { sheet } from "./wrap.js"

const kinds = Object.keys(BRINGS)
const choices = Array.from({ length: 2 ** kinds.length }, (_, bits) => new Set(kinds.filter((_, index) => bits & (1 << index))))

test("whatever is chosen, every stem has its place and no flower stands in another", () => {
  for (const chosen of choices) {
    const { places, stems, wide } = arrange(chosen)
    const named = [...chosen].join(", ") || "none"
    assert.deepEqual(STEMS.filter((stem) => places.has(stem)), STEMS.filter(({ kind }) => kind in GREENS || chosen.has(kind)), named)
    for (const { at, tilt, way, turn, slide } of places.values()) assert.ok([...at, tilt, way, turn, slide].every(Number.isFinite), named)
    // Each is given a little more room than it fills: up to here petals touch, and none is through another.
    assert.ok(deepest(stems) < 0.18, `${named}: flowers in one another`)
    assert.ok(wide < 1.05, `${named}: the bunch falls open`)
  }
})

test("in the buckets they stand clear too, those of one bucket and of the next", () => {
  const stems = shelf(POTS, CM)
  assert.equal(stems.length, POTS.reduce((sum, { count }) => sum + count, 0))
  const flowers = stems.filter(({ kind }) => KINDS[kind].blooms).map(({ kind, way, place }) => ({ ...place, kind, way, lean: [place.tilt * Math.cos(place.way), place.tilt * Math.sin(place.way)] }))
  assert.ok(deepest(flowers) < 0.1)
})

test("the paper stays over the counter from flat to wrapped, for a small bunch and a wide one", () => {
  for (const open of [0, 1]) for (const shut of [0, 0.25, 0.5, 0.75, 1]) {
    const points = sheet(shut, undefined, open)
    assert.ok(points.every(Number.isFinite))
    for (let at = 1; at < points.length; at += 3) assert.ok(points[at] > 0)
  }
})
