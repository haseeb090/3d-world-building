// The depth kit's tests: the photographs the world lists as DEPTHS, their files, how they are cut into
// sheets, and every journey's tracks and rails for them. No browser: node --test.
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import test from "node:test"
import { poseTrack } from "./pose.js"
import { orderOf, sheetsOf } from "./sheets.js"
import * as world from "./world.js"

const PLATES = world.DEPTHS || []
const journeys = []
for (const file of readdirSync(new URL("../journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`../journeys/${file}`, import.meta.url))).JOURNEYS)
}
const REST = { rise: 1, focus: -1, blur: 0, apart: 0, mist: 0, dawn: 0, show: 1 }
const served = (url) => new URL(`../../../public${url}`, import.meta.url)
const placed = (point) => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite)
const ids = new Set(PLATES.map((plate) => plate.id))

test("every photograph in depth is whole, and its files are there", () => {
  assert.equal(ids.size, PLATES.length, "each photograph has an id of its own")
  for (const plate of PLATES) {
    assert.ok(plate.id, "a photograph has an id")
    for (const point of [plate.from, plate.look]) assert.ok(point === undefined || placed(point), `${plate.id}: from and look are points`)
    if (plate.from && plate.look) assert.ok(Math.hypot(...plate.look.map((value, axis) => value - plate.from[axis])) > 0, `${plate.id}: it looks somewhere`)
    const near = plate.near ?? 3
    const far = plate.far ?? 80
    assert.ok(near > 0 && far > near, `${plate.id}: near is nearer than far`)
    assert.ok((plate.fov ?? 50) > 1 && (plate.fov ?? 50) < 120, `${plate.id}: a lens a camera could have`)
    const list = plate.layers && JSON.parse(readFileSync(served(plate.layers), "utf8"))
    const base = plate.layers ? plate.layers.slice(0, plate.layers.lastIndexOf("/") + 1) : ""
    const sheets = sheetsOf(plate, list || undefined)
    assert.ok(sheets.length > 0 && sheets.length <= 16, `${plate.id}: 1 to 16 sheets`)
    for (const { name, image, depth, flow } of sheets) {
      for (const file of [image, depth, flow].filter((file) => file !== undefined)) assert.ok(file && existsSync(served(base + file)), `${plate.id}, ${name}: ${base + file} is in public/`)
    }
    for (const name of plate.front || []) assert.ok(sheets.some((sheet) => sheet.name === name), `${plate.id}: ${name}, which stays in front, is one of its sheets`)
    if (plate.door) {
      const { of, line, shore } = plate.door
      assert.ok(ids.has(of) && of !== plate.id, `${plate.id}: its door is in another photograph (${of})`)
      assert.ok(line.length > 1 && line.every(placed), `${plate.id}: its door is a line of points`)
      const axis = shore ? 0 : 1
      for (let index = 1; index < line.length; index++) assert.ok(line[index][axis] > line[index - 1][axis], `${plate.id}: its door runs ${shore ? "left to right" : "from foot to top"}`)
    }
  }
})

test("a photograph is one sheet, or is cut by the script, or by hand", () => {
  const [one] = sheetsOf({ image: "a.webp", depth: "a.png", near: 2, far: 10, tear: 0.3 })
  assert.deepEqual([one.box, one.near.map((value) => +value.toFixed(3)), one.tears], [[0, 0, 1, 1], [0.5, 0.1, 0.3], 0.3])

  const layer = { image: "a.webp", depth: "a.png" }
  const cut = sheetsOf({ near: 2, far: 10 }, { width: 3, height: 2, cuts: [100], layers: [layer, layer] })
  assert.ok(cut[0].near[2] < cut[1].near[2], "as cards they stand one behind another, the far one first")
  assert.ok(cut[1].tears > 0, "a sheet cut by depth alone is torn where it leaps")

  const [far, near] = sheetsOf({ near: 2, far: 10, past: 0.25, front: ["tree"] }, { width: 3, height: 2, layers: [{ ...layer, name: "sky", box: [0, -0.3, 1, 0.6], near: 5, far: 10 }, { ...layer, name: "tree", box: [0.5, 0, 1, 1], near: 2, far: 3 }] })
  assert.deepEqual([near.front, far.front, near.near[0], far.tears], [true, false, 0.5, 0])
  assert.deepEqual(near.past.map((value) => value > 0), [false, true, true, true], "it is carried on past the photograph's borders, and not where it was cut")
})

test("the next photograph is drawn over the last, but for what stays in front", () => {
  const back = orderOf(1, 15, false)
  assert.ok(orderOf(0, 15, false) < orderOf(1, 0, false) && back < orderOf(3, 0, true))
  assert.ok(orderOf(1, 0, true) < orderOf(0, 0, true) && orderOf(0, 15, true) < 0, "all of it under what the scene draws of its own accord")
})

test("every pose track names a photograph the world has, and stays in its bounds", () => {
  const within = (value, low, high) => typeof value === "number" && value >= low - 1e-9 && value <= high + 1e-9
  for (const journey of journeys) {
    for (const [name, stops] of Object.entries(journey.poses || {})) {
      if (!ids.has(name)) continue
      const read = poseTrack(stops, REST)
      const end = Math.max(...stops.map(([t]) => t), 1)
      for (let step = 0; step <= 100; step++) {
        const pose = read((end * step) / 100, {})
        for (const key of ["rise", "blur", "apart", "mist", "dawn", "show"]) assert.ok(within(pose[key], 0, 1), `${journey.id}: ${name}.${key} is ${pose[key]}`)
        assert.ok(pose.focus === -1 || within(pose.focus, 0, 1), `${journey.id}: ${name}.focus is ${pose.focus}`)
      }
    }
  }
})

test("a photograph's own rail names one the world has, and runs forward", () => {
  for (const journey of journeys) {
    for (const rails of [journey.eyes, journey.eyesPortrait]) {
      for (const [name, keys] of Object.entries(rails || {})) {
        assert.ok(ids.has(name), `${journey.id}: eyes.${name} is a photograph`)
        keys.forEach(({ t, pos, look }, index) => {
          assert.ok(placed(pos) && placed(look), `${journey.id}: eyes.${name} at ${t}`)
          assert.ok(!index || t > keys[index - 1].t, `${journey.id}: eyes.${name} goes back at ${t}`)
        })
      }
    }
  }
})

test("a ride through photographs that fill the view is never without one", () => {
  const filling = PLATES.filter((plate) => plate.fills)
  for (const journey of journeys) {
    const reads = filling.map((plate) => poseTrack(journey.poses?.[plate.id], REST))
    const most = (t) => Math.max(0, ...reads.map((read) => read(t, {}).show))
    if (!most(0)) continue
    for (let t = 0; t <= journey.beats.length; t += 0.01) assert.ok(most(t) > 0.99, `${journey.id}: nothing is wholly there at ${t.toFixed(2)}`)
  }
})
