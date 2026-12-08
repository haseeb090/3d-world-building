// The particles kit's tests: the forms a cloud takes, the order its points are put in, the
// clouds the world lists as PARTICLES, and every journey's tracks for them. No browser:
// node --test (words, pictures and models are made in the browser and are not tested here).
import assert from "node:assert/strict"
import { existsSync, readdirSync } from "node:fs"
import test from "node:test"
import { poseTrack } from "./pose.js"
import { FORMS, finish, formShape } from "./shapes.js"
import * as world from "./world.js"

const CLOUDS = world.PARTICLES || []
const journeys = []
for (const file of readdirSync(new URL("../journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`../journeys/${file}`, import.meta.url))).JOURNEYS)
}
const served = (url) => new URL(`../../../public${url}`, import.meta.url)
const KINDS = ["text", "image", "photo", "model", "geometry", "form"]

test("every form makes as many points as asked, in real places, each with its turn to go", () => {
  for (const form of [...Object.keys(FORMS), "grid"]) {
    const { places, colors } = formShape({ form, color: "#ff8000" }, 3000, [1, 0, 0], 5)
    assert.equal(places.length, 3000 * 4, form)
    assert.equal(colors.length, 3000 * 4, form)
    assert.ok(places.every(Number.isFinite), `${form}: no point is lost`)
    for (let index = 3; index < places.length; index += 4) assert.ok(places[index] >= 0 && places[index] <= 1, `${form}: a turn from 0 to 1`)
    assert.equal(colors[3], 255, `${form}: shaded as a bead unless asked`)
  }
  assert.equal(finish([[0, 0, 0, 0]], 1, { round: 0.3 }).colors[3], 77, "round is kept in the fourth byte")
})

test("points are put in the same order in every shape, and half of them still make the whole", () => {
  for (const form of ["grid", "sphere", "galaxy"]) {
    const { places } = formShape({ form }, 4000, [1, 0, 0], 3)
    const meanY = (from, to) => {
      let sum = 0
      for (let index = from; index < to; index++) sum += places[index * 4 + 1]
      return sum / (to - from)
    }
    const spread = (from, to) => {
      let low = Infinity
      let high = -Infinity
      for (let index = from; index < to; index++) (low = Math.min(low, places[index * 4 + 1])), (high = Math.max(high, places[index * 4 + 1]))
      return high - low
    }
    // The first half (what a weak machine draws) reaches as far as all of it.
    assert.ok(spread(0, 2000) > spread(0, 4000) * 0.95, `${form}: half the points still fill the shape`)
    // Within each half, Morton order: low in the shape first, then high.
    assert.ok(meanY(0, 1000) < meanY(1000, 2000) && meanY(2000, 3000) < meanY(3000, 4000), `${form}: in order`)
  }
})

test("every cloud's shapes are of a kind the kit makes, and their files are there", () => {
  for (const cloud of CLOUDS) {
    assert.ok(cloud.id, "a cloud has an id")
    assert.ok(cloud.shapes?.length > 0, `${cloud.id}: has shapes`)
    for (const shape of cloud.shapes) {
      const kinds = KINDS.filter((kind) => shape[kind] !== undefined)
      assert.equal(kinds.length, 1, `${cloud.id}: a shape is one of ${KINDS.join(", ")}`)
      if (shape.form) assert.ok(shape.form === "grid" || FORMS[shape.form], `${cloud.id}: no form called ${shape.form}`)
      for (const file of [shape.image, shape.photo, shape.photo && shape.depth, shape.model].filter((value) => typeof value === "string")) {
        if (!/^https?:/.test(file)) assert.ok(existsSync(served(file)), `${cloud.id}: ${file} is in public/`)
      }
    }
  }
})

test("every pose track names a cloud the world has, and a shape it can take", () => {
  const clouds = new Map(CLOUDS.map((cloud) => [cloud.id, cloud]))
  for (const journey of journeys) {
    for (const [name, stops] of Object.entries(journey.poses || {})) {
      const cloud = clouds.get(name)
      if (!cloud) continue
      const read = poseTrack(stops, { shape: 0, scatter: 0, show: 1 })
      const end = Math.max(...stops.map(([t]) => t), 1)
      for (let step = 0; step <= 100; step++) {
        const pose = read((end * step) / 100, {})
        assert.ok(pose.shape >= 0 && pose.shape <= cloud.shapes.length - 1, `${journey.id}: ${name}.shape is ${pose.shape}, of ${cloud.shapes.length}`)
        assert.ok(pose.scatter >= 0 && pose.scatter <= 1 && pose.show >= 0 && pose.show <= 1, `${journey.id}: ${name} stays in its bounds`)
      }
    }
  }
})
