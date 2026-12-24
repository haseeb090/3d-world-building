// The light is traced through the bottle by its numbers, and a wrong one is seen only as a strange
// picture. So: the glass is a closed solid, its well lies inside it with glass all round, and the
// collar and the stopper stand on it.
import assert from "node:assert/strict"
import test from "node:test"
import { HOME } from "../journeys/home.js"
import { BODY, COLLAR, DRIP, HEAD, dripAt, solid } from "./bottle.js"

const most = ({ faces }, point) => Math.max(...faces.map(([x, y, z, far]) => x * point[0] + y * point[1] + z * point[2] - far))

test("the glass its planes shut in is closed, and as tall as it says", () => {
  for (const part of [BODY, HEAD]) {
    const { array } = solid(part).attributes.position
    const edges = new Map()
    const key = (index) => [0, 1, 2].map((axis) => Math.round(array[index * 3 + axis] * 1e4) + 0).join()
    let [low, high] = [Infinity, -Infinity]
    for (let index = 0; index < array.length / 3; index++) {
      assert.ok(most(part, [array[index * 3], array[index * 3 + 1], array[index * 3 + 2]]) < 1e-5, "no corner outside a plane")
      low = Math.min(low, array[index * 3 + 1])
      high = Math.max(high, array[index * 3 + 1])
      const next = index % 3 === 2 ? index - 2 : index + 1
      if (key(index) !== key(next)) edges.set(`${key(index)} ${key(next)}`, (edges.get(`${key(index)} ${key(next)}`) || 0) + 1)
    }
    assert.ok(Math.abs(low) < 1e-5 && Math.abs(high - part.height) < 1e-5, "it stands on its foot and reaches its height")
    for (const [edge, count] of edges) assert.equal(edges.get(edge.split(" ").reverse().join(" ")), count, `the two sides of the edge ${edge} meet`)
  }
})

test("the well lies inside the glass, over a thick base", () => {
  const { wide, deep, floor, sag, roof, dome } = BODY.hollow
  for (let a = 0; a < 48; a++) {
    for (let up = -12; up <= 12; up++) {
      const [turn, lift] = [(a / 48) * Math.PI * 2, (up / 12) * (Math.PI / 2)]
      const point = [Math.cos(turn) * Math.cos(lift) * wide, up < 0 ? floor + sag * Math.sin(lift) : roof + dome * Math.sin(lift), Math.sin(turn) * Math.cos(lift) * deep]
      assert.ok(most(BODY, point) < -0.05, `glass round ${point.map((value) => value.toFixed(2))}`)
    }
  }
  assert.ok(floor - sag > 0.25, "a thick base")
  assert.ok(BODY.level > floor && BODY.level < roof, "the scent stands between the well's straight walls")
})

test("the collar stands on the glass, and the stopper on the collar", () => {
  assert.ok(COLLAR.from < BODY.height && COLLAR.from > BODY.height - 0.02)
  assert.ok(most({ faces: BODY.faces.filter((face) => face[1] < 0.99) }, [COLLAR.radius, BODY.height, 0]) < 0, "on its flat top")
  assert.ok(HEAD.at >= COLLAR.to && HEAD.at - COLLAR.to < 0.05)
})

test("the drop under the stopper hangs over the open neck, and falls into the bottle", () => {
  const held = HOME.poses.stopper.filter(([t]) => t <= HOME.falls).at(-1)[1]
  const [x, y, z] = dripAt(held)
  assert.ok(Math.hypot(x, z) + DRIP.round < COLLAR.mouth, "clear of the collar on its way down")
  assert.ok(y - DRIP.middle - DRIP.round > COLLAR.to + 0.03, "and over it until then")
})
