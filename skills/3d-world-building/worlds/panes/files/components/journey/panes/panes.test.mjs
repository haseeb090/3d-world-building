// The glass app's own tests (node --test, no browser). A layer is drawn in one go and seen through
// only by the next, so what matters is that the slabs of a layer keep clear of each other, that each
// stands in front of the one it lies on however far the app is drawn apart, and that the one shape
// they are all made of is whole.
import assert from "node:assert/strict"
import test from "node:test"

import * as THREE from "three"
import { HOME } from "../journeys/home.js"
import { ABOUT } from "../journeys/about.js"
import { slabGeometry } from "./glass.js"
import { shelve } from "./prints.js"
import { PLUGS, SCREENS, SLAB } from "./screens.js"
import { HOLES, LAYERS, PASSES, REST, STUFF, clear, forward, placeSlab } from "./slabs.js"

const name = (slab) => `${slab.board} ${slab.stuff} at ${slab.at.map((n) => n.toFixed(2))}`

test("the slabs of a layer keep clear of each other", () => {
  for (const { slabs } of SCREENS) {
    slabs.forEach((one, index) => slabs.slice(index + 1).filter((two) => two.layer === one.layer).forEach((two) => {
      if (one.bend || two.bend) return // (an arc is laid out as the long slab it is bent from)
      const apart = [0, 1].some((axis) => Math.abs(one.at[axis] - two.at[axis]) >= one.half[axis] + two.half[axis] - 1e-6)
      assert.ok(apart, `${name(one)} runs into ${name(two)}`)
    }))
  }
})

test("a slab lies inside the one behind it, and in front of it, shut or drawn apart", () => {
  for (const { slabs } of SCREENS) {
    for (const slab of slabs) {
      assert.ok(STUFF[slab.stuff], `${name(slab)}: made of something known`)
      if (!slab.layer) continue
      assert.ok(slab.under, `${name(slab)}: lies on something`)
      if (!slab.bend) [0, 1].forEach((axis) => assert.ok(Math.abs(slab.at[axis] - slab.under.at[axis]) + slab.half[axis] <= slab.under.half[axis] + 1e-6, `${name(slab)}: hangs over the edge`))
      let before = 0
      for (const apart of [0, 0.25, 0.5, 0.75, 1]) {
        const gap = clear(slab, apart)
        assert.ok(gap > before - 1e-9 && gap > 0.004, `${name(slab)}: ${gap} from the one behind it at ${apart}`)
        before = gap
      }
    }
  }
})

test("a screen that may stand in front of another is drawn after all of it", () => {
  let before = -1
  for (const { slabs } of SCREENS) {
    const passes = slabs.map((slab) => slab.pass)
    assert.ok(Math.min(...passes) > before && Math.max(...passes) < PASSES, `${slabs[0].board}: ${passes}`)
    for (const slab of slabs) assert.ok(!slab.under || slab.pass >= slab.under.pass, `${name(slab)}: before the one it lies on`)
    before = Math.max(...passes)
  }
})

test("the plugs go through the holes that are drilled for them", () => {
  const { holes, half, bevel } = SLAB.slabs[0]
  assert.ok(SLAB.slabs.length === 1 && holes.length === PLUGS.length && holes.length <= HOLES)
  PLUGS.forEach(({ slabs: [plug] }, index) => {
    const [x, y, r] = holes[index]
    assert.ok(Math.hypot(plug.at[0] - x, plug.at[1] - y) < 1e-6 && plug.half[0] < r, `${plug.stuff} fits`)
    assert.ok(Math.abs(x) + r + bevel < half[0] && Math.abs(y) + r + bevel < half[1], `the hole for ${plug.stuff} stays inside the edge`)
  })
})

test("everything has come to its place before the page ends", () => {
  // A phone cannot scroll the last beat past 0.59 of it (journey-start and journey-beat, in site.css and journey.css).
  for (const { beats, boards, boardsPortrait } of [HOME, ABOUT]) {
    for (const [board, keys] of Object.entries({ ...boards, ...boardsPortrait })) {
      const [last] = keys.at(-1)
      assert.ok(last <= beats.length - 1 + 0.58, `${board} is still on its way at ${last}`)
    }
  }
})

test("the one shape is closed, and faces outward", () => {
  for (const kind of [undefined, { round: 8, rim: 3, long: 72 }]) {
    const { position, aOut, aLean } = slabGeometry(kind).attributes
    const index = slabGeometry(kind).index.array
    // As the vertex shader sizes it (glass.js): half 2 by 1 by 0.3, corner 0.5, edge 0.1.
    const at = (i) => {
      const lean = [aLean.getX(i), aLean.getY(i)]
      const flat = [0, 1].map((axis) => position.getComponent(i, axis) * ([2, 1][axis] - 0.5) + aOut.getComponent(i, axis) * (0.5 - 0.1 * (1 - lean[0])))
      return new THREE.Vector3(...flat, position.getZ(i) * (0.3 - 0.1 * (1 - lean[1])))
    }
    const points = Array.from({ length: position.count }, (_, i) => at(i))
    let volume = 0
    const sides = new Map()
    const key = (p) => p.toArray().map((n) => Math.round(n * 1e5)).join()
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [points[index[i]], points[index[i + 1]], points[index[i + 2]]]
      volume += a.dot(b.clone().cross(c)) / 6
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        if (key(p) === key(q)) continue
        const [there, back] = [`${key(p)} ${key(q)}`, `${key(q)} ${key(p)}`]
        if (sides.get(back)) sides.set(back, sides.get(back) - 1)
        else sides.set(there, (sides.get(there) || 0) + 1)
      }
    }
    assert.ok(points.every((p) => p.toArray().every(Number.isFinite)))
    assert.ok(volume > 4.1 && volume < 4.8, `it holds ${volume}`) // 4 x 2 x 0.6, less its corners and edge
    assert.equal([...sides.values()].filter(Boolean).length, 0, "every side of a face meets another")
  }
})

test("a slab goes where its board stands, turned with it", () => {
  const slab = SCREENS[0].slabs.find((one) => one.layer === 2 && !one.bend)
  const [x, y] = slab.at
  const rows = placeSlab(slab, { ...REST, at: [1, 2, 3], turn: Math.PI / 2, apart: 1 }, [0, 0, 0.1], [])
  const z = forward(slab, 1) + 0.1
  ;[1 + z, 2 + y, 3 - x].forEach((want, row) => assert.ok(Math.abs(rows[row * 4 + 3] - want) < 1e-9, `row ${row}`))
  assert.ok(LAYERS.every(({ deep }) => deep > 0))
})

test("no two prints share a piece of the picture", () => {
  const boxes = [[300, 40], [120, 200], [500, 90], [80, 80], [410, 12], [200, 200]]
  const { places, high } = shelve(boxes, 600)
  boxes.forEach(([w, h], i) => {
    const [x, y] = places[i]
    assert.ok(x + w <= 600 && y + h <= high)
    places.slice(i + 1).forEach(([u, v], j) => assert.ok(x + w <= u || u + boxes[i + 1 + j][0] <= x || y + h <= v || v + boxes[i + 1 + j][1] <= y, `${i} and ${i + 1 + j}`))
  })
})
