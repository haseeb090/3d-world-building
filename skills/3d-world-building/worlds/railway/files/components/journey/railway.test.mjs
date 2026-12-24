// The train as it runs on both pages: on the rails, in one piece, and never into the eye.
import assert from "node:assert/strict"
import test from "node:test"
import { ABOUT } from "./journeys/about.js"
import { HOME } from "./journeys/home.js"
import { samplePath } from "./path.js"
import { nearLine } from "./world/line.js"
import { CARS, COACH, LOCO, TRAIN, standing } from "./world/train.js"
import { SCATTER } from "./world/world.js"

const cars = (nose) => CARS.map((back, index) => ({ ...standing(nose - back, (index ? COACH : LOCO).pivots), long: (index ? COACH : LOCO).long }))
const end = ({ x, z, turn, long }, way) => [x + (way * Math.cos(turn) * long) / 2, z - (way * Math.sin(turn) * long) / 2]
// Every page, wide and tall, a step at a time: where the eye is and where the train's nose.
function* rides() {
  for (const page of [HOME, ABOUT]) {
    for (const [shape, rail] of [["wide", page.camera], ["tall", page.cameraPortrait]]) {
      const last = rail.at(-1).t
      for (let step = 0; step <= 600; step++) {
        const [t, eye] = [(last * step) / 600, [0, 0, 0]]
        samplePath(rail, t, eye, [0, 0, 0])
        yield { where: `${page.id}, ${shape}, at ${t.toFixed(2)}`, eye, nose: page.nose(t) }
      }
    }
  }
}

test("the cars stand on the rails and hold together round every curve", () => {
  for (let nose = TRAIN - 90; nose < 340; nose += 1.5) {
    const all = cars(nose)
    all.forEach((car, index) => {
      // How far the middle of a car lies inside the curve: no more than its overhang allows.
      assert.ok(Math.abs(nearLine(car.x, car.z).off) < 0.25, `car ${index} is off the line with the nose at ${nose}`)
      if (!index) return
      const [[ax, az], [bx, bz]] = [end(all[index - 1], -1), end(car, 1)]
      const gap = Math.hypot(ax - bx, az - bz)
      assert.ok(gap > 0.4 && gap < 0.75, `${gap.toFixed(2)} m between cars ${index - 1} and ${index} with the nose at ${nose}`)
    })
  }
})

test("the train runs one way and nothing comes at the eye", () => {
  let before = { nose: -Infinity, page: "" }
  const trees = SCATTER.filter(({ geometry }) => geometry.userData.needles).flatMap(({ spots }) => spots.filter(({ scale }) => scale > 3))
  for (const { where, eye, nose } of rides()) {
    const page = where.split(", at")[0]
    if (page === before.page) assert.ok(nose >= before.nose - 1e-6, `${where}: the train backs`)
    before = { nose, page }
    for (const { x, z, turn, long } of cars(nose)) {
      const [dx, dz] = [eye[0] - x, eye[2] - z]
      const [along, across] = [Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)) - long / 2, Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)) - 1.4]
      assert.ok(Math.hypot(Math.max(0, along), Math.max(0, across), Math.max(0, eye[1] - 3.7)) > 1.6, `${where}: the eye is in the way of a car`)
    }
    for (const { at: [x, y, z], scale } of trees) {
      const up = (eye[1] - y) / scale
      if (up > -0.05 && up < 1) assert.ok(Math.hypot(eye[0] - x, eye[2] - z) > 0.2 * (1 - up) * scale + 0.5, `${where}: in the boughs of a tree at ${x.toFixed(1)}, ${z.toFixed(1)}`)
    }
  }
})
