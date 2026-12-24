import assert from "node:assert/strict"
import { test } from "node:test"
import * as THREE from "three"
import { ABOUT } from "../journeys/about.js"
import { CUT } from "./cut.data.js"
import { EVERYTHING_ON, PIECES, needleAt, poseOf, sew } from "./tailoring.js"
import { FORM, TABLE } from "./world.js"

const coat = sew()
const spot = (sheet, at) => sheet.map((axis) => axis[at])
const apart = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]))

// Wherever a side of one piece and a side of another are the same points of the finished coat: how long
// that seam is on each of the two as they lie on the table, and how far it gapes with the coat open.
const sides = Object.values(coat.grids).flatMap((grid) => Object.entries(grid.sides).map(([name, side]) => ({ id: `${grid.name} ${name}`, grid, side })))
const seams = sides.flatMap((a, index) => sides.slice(index + 1).filter((b) => a.grid !== b.grid).map((b) => {
  const where = new Map(Array.from({ length: b.side.count }, (_, i) => [spot(b.grid.worn, b.side.at(i)).join(), i]))
  const seam = { ids: [a.id, b.id], long: [0, 0], gape: 0 }
  let last
  for (let i = 0; i < a.side.count; i++) {
    const j = where.get(spot(a.grid.worn, a.side.at(i)).join())
    if (j !== undefined && last !== undefined) {
      seam.long[0] += Math.abs(a.side.run[i] - a.side.run[i - 1])
      seam.long[1] += Math.abs(b.side.run[j] - b.side.run[last])
    }
    if (j !== undefined) seam.gape = Math.max(seam.gape, apart(spot(a.grid.open, a.side.at(i)), spot(b.grid.open, b.side.at(j))))
    last = j
  }
  return seam
})).filter(({ long }) => long[0] > 0.02)

test("the pieces share the points of their seams, and were cut to the same length along them", () => {
  assert.ok(seams.reduce((sum, { long }) => sum + long[0], 0) > 11, "eleven metres of seams")
  for (const { ids, long } of seams) {
    // (The head of a sleeve is cut fuller than the armhole it is eased into.)
    const full = /^top. t$/.test(ids[1])
    const share = long[0] / long[1]
    assert.ok(full ? share > 0.9 && share < 0.95 : Math.abs(share - 1) < 0.045, `${ids.join(" to ")}: ${share.toFixed(3)}`)
  }
})

test("thrown open, the coat stays sewn", () => {
  for (const { ids, gape } of seams) assert.ok(gape < 0.0015, `${ids.join(" to ")} gapes ${(gape * 1000).toFixed(1)} mm`)
})

test("every piece starts flat on the table, never goes through it, and ends at its place on the form", () => {
  const [wide, deep] = TABLE.size
  const over = ({ x, z }) => Math.abs(x - TABLE.at[0]) < wide / 2 && Math.abs(z - TABLE.at[2]) < deep / 2
  const home = new THREE.Vector3()
  for (const piece of PIECES) {
    const start = poseOf(piece, 0)
    assert.ok(over(start.at) && start.at.y > TABLE.top && start.at.y < TABLE.top + 0.01 && start.bend === 0, `${piece} at the start`)
    for (let t = 0; t <= 4; t += 0.02) {
      const { at } = poseOf(piece, t)
      assert.ok(!over(at) || at.y > TABLE.top, `${piece} at ${t.toFixed(2)}`)
    }
    const end = poseOf(piece, EVERYTHING_ON)
    home.set(...CUT.pieces[piece].to).applyAxisAngle(new THREE.Vector3(0, 1, 0), FORM.turn).add(new THREE.Vector3(...FORM.at))
    assert.ok(end.at.distanceTo(home) < 1e-6 && end.loose === 0 && Math.abs(end.bend - 1) < 1e-9, `${piece} at the end`)
  }
})

test("the coat has no broken numbers and is not heavier than a phone can carry", () => {
  for (const [name, list] of Object.entries(coat)) if (ArrayBuffer.isView(list)) assert.ok(list.every(Number.isFinite), name)
  assert.ok(coat.index.every((at) => at < coat.count))
  assert.ok(coat.index.length / 3 < 260000, `${coat.index.length / 3} triangles`)
  assert.ok(sew({ fine: 1 }).index.length / 3 < 100000)
})

test("on the second page the coat is sewn and every needle put away", () => {
  const matrix = new THREE.Matrix4()
  for (const line of coat.lines) assert.equal(needleAt(line, ABOUT.coat(0), matrix), 0, line.name)
})
