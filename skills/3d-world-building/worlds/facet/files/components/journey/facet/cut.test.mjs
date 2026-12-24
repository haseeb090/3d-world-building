import assert from "node:assert/strict"
import { test } from "node:test"
import { MELEE, STONE, facets, fours } from "./cut.js"

test("a cut stone is a closed solid, and every facet of it is there", () => {
  for (const [name, stone] of Object.entries({ STONE, MELEE })) {
    const faces = facets(stone)
    const edges = new Map()
    for (const { kind, face, points } of faces) {
      assert.ok(points.length >= 3, `${name}: a ${kind} facet has been cut away`)
      for (const point of points) for (const other of stone) assert.ok(other.face.reduce((sum, value, axis) => sum + value * point[axis], 0) <= other.far + 1e-5, `${name}: a corner stands outside its ${other.kind}`)
      assert.ok(Math.abs(Math.hypot(...face) - 1) < 1e-9)
      points.forEach((point, index) => {
        const key = [point, points[(index + 1) % points.length]].map((corner) => corner.map((value) => (Math.round(value * 1e4) + 0).toString()).join()).sort().join("|")
        edges.set(key, (edges.get(key) || 0) + 1)
      })
    }
    assert.ok([...edges.values()].every((times) => times === 2), `${name}: two facets do not meet along an edge`)
  }
})

test("a few facets and their likes across the stone are all of them", () => {
  for (const stone of [STONE, MELEE]) {
    const few = fours(stone)
    const all = few.flatMap(({ face: [x, y, z], far }) => [[x, y, z, far], [-x, y, z, far], [x, y, -z, far], [-x, y, -z, far]])
    const like = (a, b) => a.every((value, index) => Math.abs(value - b[index]) < 1e-4)
    assert.ok(few.length * 3 < stone.length)
    for (const { face, far } of stone) assert.ok(all.some((other) => like(other, [...face, far])), "a facet is missing")
    for (const other of all) assert.ok(stone.some(({ face, far }) => like(other, [...face, far])), "a facet too many")
  }
})
