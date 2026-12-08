// The depth kit's tests: the photographs the world lists as DEPTHS, their files, and every
// journey's tracks for them. No browser: node --test.
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import test from "node:test"
import { poseTrack } from "./pose.js"
import * as world from "./world.js"

const PLATES = world.DEPTHS || []
const journeys = []
for (const file of readdirSync(new URL("../journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`../journeys/${file}`, import.meta.url))).JOURNEYS)
}
const REST = { rise: 1, focus: -1, blur: 0, apart: 0, show: 1 }
const served = (url) => new URL(`../../../public${url}`, import.meta.url)

test("every photograph in depth is whole, and its files are there", () => {
  const ids = new Set()
  for (const plate of PLATES) {
    assert.ok(plate.id && !ids.has(plate.id), `a photograph has an id of its own (${plate.id})`)
    ids.add(plate.id)
    const placed = (point) => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite)
    assert.ok(placed(plate.from) && placed(plate.look), `${plate.id}: from and look are points`)
    assert.ok(Math.hypot(...plate.look.map((value, axis) => value - plate.from[axis])) > 0, `${plate.id}: it looks somewhere`)
    const near = plate.near ?? 3
    const far = plate.far ?? 80
    assert.ok(near > 0 && far > near, `${plate.id}: near is nearer than far`)
    assert.ok((plate.fov ?? 50) > 1 && (plate.fov ?? 50) < 120, `${plate.id}: a lens a camera could have`)
    if (plate.layers) {
      assert.ok(existsSync(served(plate.layers)), `${plate.id}: ${plate.layers} is in public/`)
      const cut = JSON.parse(readFileSync(served(plate.layers), "utf8"))
      const base = plate.layers.slice(0, plate.layers.lastIndexOf("/") + 1)
      assert.ok(cut.layers?.length > 0, `${plate.id}: its layers are listed`)
      for (const layer of cut.layers) for (const file of [layer.image, layer.depth]) assert.ok(existsSync(served(base + file)), `${plate.id}: ${base + file} is in public/`)
    } else {
      for (const file of [plate.image, plate.depth]) assert.ok(file && existsSync(served(file)), `${plate.id}: ${file} is in public/`)
    }
  }
})

test("every pose track names a photograph the world has, and stays in its bounds", () => {
  const ids = new Set(PLATES.map((plate) => plate.id))
  const within = (value, low, high) => typeof value === "number" && value >= low - 1e-9 && value <= high + 1e-9
  for (const journey of journeys) {
    for (const [name, stops] of Object.entries(journey.poses || {})) {
      if (!ids.has(name)) continue
      const read = poseTrack(stops, REST)
      const end = Math.max(...stops.map(([t]) => t), 1)
      for (let step = 0; step <= 100; step++) {
        const pose = read((end * step) / 100, {})
        for (const key of ["rise", "blur", "apart", "show"]) assert.ok(within(pose[key], 0, 1), `${journey.id}: ${name}.${key} is ${pose[key]}`)
        assert.ok(pose.focus === -1 || within(pose.focus, 0, 1), `${journey.id}: ${name}.focus is ${pose.focus}`)
      }
    }
  }
})
