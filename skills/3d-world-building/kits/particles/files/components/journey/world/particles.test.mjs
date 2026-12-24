// The particles kit's tests: the forms a cloud takes, the order its points are put in, the
// clouds the world lists as PARTICLES, and every journey's tracks for them. No browser:
// node --test (words, pictures and models are read in the browser; here small ones are made by hand).
import assert from "node:assert/strict"
import { existsSync, readdirSync } from "node:fs"
import test from "node:test"
import { poseTrack } from "./pose.js"
import { inTurn, kinOf, makerOf } from "./making.js"
import * as shapes from "./grains.js"
import * as world from "./world.js"

// Everything that makes does it in pieces (grains.js); here each is run to its end.
const { FORMS, THREAD, atOnce, glowByte } = shapes
const [finish, formShape, heaped, pictureShape, reorder, threadShape, untangle, wind] = ["finish", "formShape", "heaped", "pictureShape", "reorder", "threadShape", "untangle", "wind"].map((name) => (...given) => atOnce(shapes[name](...given)))
const CLOUDS = world.PARTICLES || []
const journeys = []
for (const file of readdirSync(new URL("../journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`../journeys/${file}`, import.meta.url))).JOURNEYS)
}
const served = (url) => new URL(`../../../public${url}`, import.meta.url)
const KINDS = ["text", "image", "photo", "model", "geometry", "form"]

test("every form makes as many points as asked, in real places, each with its turn to go", () => {
  for (const form of Object.keys(FORMS)) {
    const { places, colors } = formShape({ form, color: "#ff8000" }, 3000, [1, 0, 0], 5)
    assert.equal(places.length, 3000 * 4, form)
    assert.equal(colors.length, 3000 * 4, form)
    assert.ok(places.every(Number.isFinite), `${form}: no point is lost`)
    for (let index = 3; index < places.length; index += 4) assert.ok(places[index] >= 0 && places[index] <= 1, `${form}: a turn from 0 to 1`)
    assert.equal(colors[3], 255, `${form}: shaded as a bead unless asked`)
  }
  assert.equal(finish(heaped(1, () => [0, 0, 0, 0]), 1, { round: 0.3 }).colors[3], 77, "round is kept in the fourth byte")
})

test("points are put in the same order in every shape, and half of them still make the whole", () => {
  for (const form of ["grid", "sphere", "galaxy", "helix", "flower"]) {
    const { places } = formShape({ form }, 4000, [1, 0, 0], 3)
    const some = (from, to, k) => Array.from({ length: to - from }, (_, index) => places[(from + index) * 4 + k])
    const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length
    const spread = (values) => Math.sqrt(mean(values.map((value) => value ** 2)) - mean(values) ** 2)
    // The first half (what a weak machine draws) is spread as far as all of it.
    for (let k = 0; k < 3; k++) {
      const whole = spread(some(0, 4000, k))
      assert.ok(Math.abs(spread(some(0, 2000, k)) - whole) <= whole * 0.06, `${form}: half the points still fill the shape`)
    }
    // Within each half, low in the shape first, then high; a flower is dealt petal by petal.
    if (form !== "flower") for (const half of [0, 2000]) assert.ok(mean(some(half, half + 1000, 1)) < mean(some(half + 1000, half + 2000, 1)), `${form}: in order`)
  }
})

test("a glow keeps how bright each grain is, and what is hidden from where it is seen is dim", () => {
  assert.equal(glowByte(-1), 0, "a grain that hides light")
  assert.ok(glowByte(0) === 1 && glowByte(0.01) < glowByte(0.5) && glowByte(9) === 255)
  const { places, colors } = formShape({ form: "sphere", glow: true, seenFrom: [0, 0, 12] }, 60000, [1, 0, 0])
  const lit = (side) => {
    const own = Array.from({ length: 60000 }, (_, index) => index * 4).filter((at) => places[at + 2] * side > 1.5)
    return own.filter((at) => colors[at + 3] === glowByte(1)).length / own.length
  }
  assert.ok(lit(1) > 0.99 && lit(-1) < 0.1, "the near side is lit and the far side, but for its gaps, is not")
})

test("a galaxy's grains, wound up, end on the helix each where it belongs", () => {
  const galaxy = { form: "galaxy", radius: 7, twist: 1.3, start: -1 }
  const helix = { form: "helix", radius: 1.25, height: 16, turns: 3 }
  const count = 4000
  const [from, to] = [galaxy, helix].map((shape) => formShape(shape, count, [1, 0, 0]))
  wind(from, galaxy, to, helix, count)
  for (let at = 0; at < count * 4; at += 4) {
    // What the shader does with it, all the way: round by what wind() found, then up the rope.
    const [x, , z, round] = from.places.subarray(at, at + 4)
    const [tx, ty, tz] = to.places.subarray(at, at + 3)
    const off = Math.atan2(z, x) + round - (ty * helix.turns * Math.PI * 2) / helix.height - Math.atan2(tz, tx)
    assert.ok(Math.abs(Math.sin(off / 2)) < 1e-3, "on its strand")
    assert.ok(Math.abs(round) < Math.PI * 2 * 4, "in a few turns")
  }
})

test("threads change places so that their ways run side by side, and no grain is lost", () => {
  const count = THREAD * 40
  const at = [1, 0, 0]
  const from = formShape({ form: "sphere" }, count, at, 1)
  const next = [0, 1].map((open) => formShape({ form: "flower", open }, count, at, 2))
  const tag = (shape) => Array.from({ length: count }, (_, index) => `${shape.places.subarray(index * 4, index * 4 + 4)}`).sort()
  const way = () => Array.from({ length: count }, (_, index) => Math.hypot(...[0, 1, 2].map((k) => from.places[index * 4 + k] - next[0].places[index * 4 + k]))).reduce((sum, value) => sum + value, 0)
  const before = { tags: next.map(tag), way: way(), bud: next[0].places.slice(), flower: next[1].places.slice() }
  const takes = untangle(from, next[0], count)
  for (const shape of next) reorder(shape, takes, count)
  assert.deepEqual(next.map(tag), before.tags)
  assert.ok(way() < before.way * 0.95, "shorter ways, taken together")
  // The bud and its flower are dealt alike: the same grain is still the same place on the petal.
  const was = new Map(Array.from({ length: count }, (_, index) => [`${before.bud.subarray(index * 4, index * 4 + 3)}`, `${before.flower.subarray(index * 4, index * 4 + 3)}`]))
  for (let index = 0; index < count; index++) assert.equal(`${next[1].places.subarray(index * 4, index * 4 + 3)}`, was.get(`${next[0].places.subarray(index * 4, index * 4 + 3)}`))
})

test("a mark is written in threads that keep to its strokes, but for those that come loose", () => {
  // One upright bar, 20 px wide in a picture of 100 by 100: 2 m of 10.
  const pixels = new Uint8ClampedArray(100 * 100 * 4)
  for (let index = 0; index < 100 * 100; index++) if (Math.abs((index % 100) - 49.5) < 10 && Math.abs(Math.floor(index / 100) - 49.5) < 40) pixels[index * 4 + 3] = 255
  const picture = { pixels, width: 100, height: 100 }
  const across = (threads) => {
    const { places } = threadShape(picture, THREAD * 60, { width: 10, threads }, [1, 0, 0], { keep: (r, g, b, a) => a > 127 })
    assert.ok(places.every(Number.isFinite))
    return Array.from({ length: THREAD * 60 }, (_, index) => Math.abs(places[index * 4])).filter((x) => x > 1.2).length / (THREAD * 60)
  }
  assert.ok(across(0) < 0.02, "on the bar")
  assert.ok(across(1) > 0.3, "carried off it")
  assert.throws(() => threadShape({ ...picture, pixels: pixels.fill(0) }, THREAD, {}, [1, 0, 0], { keep: (r, g, b, a) => a > 127 }), /no pixels/)
})

test("a photograph's grains lie as thick as it is bright", () => {
  // Its left half three times as bright as its right.
  const pixels = new Uint8ClampedArray(64 * 64 * 4).map((_, at) => (Math.floor(at / 4) % 64 < 32 ? 240 : 80))
  const { places } = pictureShape({ pixels, width: 64, height: 64 }, 4000, { width: 4, depth: 2 }, [1, 0, 0], { keep: (r, g, b, a) => a, near: (x) => x })
  const left = Array.from({ length: 4000 }, (_, index) => places[index * 4]).filter((x) => x < 0).length
  assert.ok(Math.abs(left - 3000) < 40, `${left} of 4000`)
  for (let at = 0; at < places.length; at += 4) assert.ok(Math.abs(places[at + 2] - places[at] / 2) < 0.05, "as near as its depth map says")
})

test("a globe drawn from a map has its land, coasts, towns and seas where the map has them", () => {
  // The eastern half is land, with one town in it; the western is sea.
  const [width, height] = [128, 64]
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < width * height; index++) pixels.set([index % width >= 64 ? 200 : 0, index % width < 64 ? 120 : 0, index === 32 * width + 96 ? 20 : 0, 255], index * 4)
  // Each kind is told by its red; the air and the lights, which are mixed, by having more of it.
  const colors = ["#010000", "#020000", "#030000", "#400000", "#050000", "#400000"]
  const { places, colors: bytes } = formShape({ form: "globe", radius: 2, colors, picture: { pixels, width, height } }, 20000, [1, 0, 0])
  const seen = {}
  for (let at = 0; at < places.length; at += 4) {
    const [x, y, z] = places.subarray(at, at + 3)
    const [r, east] = [Math.hypot(x, y, z), Math.atan2(-z, x)]
    const kind = bytes[at]
    seen[kind] = (seen[kind] || 0) + 1
    if (kind === 1) assert.ok(r < 2.01 && east > -0.06, "land in the east")
    if (kind === 3) assert.ok(Math.hypot(east - Math.PI / 2, y / 2) < 0.12, "the town where it is")
    if (kind === 5) assert.ok(east < 0.06 || east > 3.08, "sea in the west")
    if (kind === 2) assert.ok(Math.min(Math.abs(Math.sin(east)), 1) * Math.hypot(x, z) < 0.12, "the coast between them")
    if (r > 2.045) assert.ok(y > 1, "the lights stand over the pole")
  }
  assert.ok([1, 2, 3, 5].every((kind) => seen[kind] > 500), "some of each")
})

test("shapes are made in the order the scroll meets them, each page's own first", () => {
  assert.deepEqual(inTurn(7, 0, 0, 4), [0, 1, 2, 3, 4, 5, 6], "the first page, from its top")
  assert.deepEqual(inTurn(7, 5, 5, 6), [5, 6, 0, 1, 2, 3, 4], "the second")
  assert.deepEqual(inTurn(7, 2, 0, 4), [2, 3, 4, 1, 0, 5, 6], "the first, opened half way down")
})

test("a shape met before its turn is finished at once, and is the same as if it had not been", () => {
  const list = [{ form: "sphere" }, { form: "galaxy" }, { form: "helix", by: "wind" }, { form: "flower", open: 0 }, { form: "flower", open: 1, by: "open" }, { form: "torus" }]
  assert.deepEqual(kinOf(list), [0, 1, 1, 3, 3, 5])
  const count = THREAD * 24
  const as = (at) => shapes.formShape(list[at], count, [1, 0, 0], 7)
  const tags = (...of) => Array.from({ length: count }, (_, index) => of.map(({ places }) => `${places.subarray(index * 4, index * 4 + 4)}`).join()).sort()
  // `slowly`: a few pieces of each of the others in between, as when the scroll jumps from one to
  // another; `late`: one that is left just as it is being handed on, and taken up again at the end.
  const all = (order, slowly, late) => {
    const told = []
    const sent = []
    let handing = false
    const maker = makerOf(list, count, as, function* (at, { places }) {
      handing = at === late
      yield
      told.push(at)
      sent[at] = places.slice()
    })
    while (late !== undefined && !handing) maker.step(late)
    for (const at of late === undefined ? order : [...order.filter((at) => at !== late), late]) {
      if (slowly) for (const other of order) for (let piece = 0; piece < 3; piece++) maker.step(other)
      maker.finish(at)
      assert.ok(maker.made[at] && told.includes(at), `${at} is there once it is finished`)
    }
    maker.made.forEach(({ places }, at) => assert.deepEqual(sent[at], places, `${at} is shown as it was at the last`))
    return { made: maker.made, told }
  }
  const plain = all([0, 1, 2, 3, 4, 5])
  assert.deepEqual(plain.told, [0, 1, 1, 2, 3, 4, 5], "the galaxy is shown first, and again once it can be wound up")
  for (const [order, slowly, late] of [[[0, 1, 2, 3, 4, 5], true], [[2, 3, 4, 5, 1, 0]], [[4, 3, 5, 2, 1, 0], true], [[5, 0, 1, 2, 3, 4]], [[0, 2, 3, 4, 5, 1], false, 1], [[1, 0, 3, 4, 5, 2], false, 2]]) {
    const { made } = all(order, slowly, late)
    for (const at of [0, 5]) assert.deepEqual(tags(made[at]), tags(plain.made[at]), `${at}: the same grains`)
    // A helix and a flower are still, grain for grain, what they are wound and opened out of.
    for (const at of [1, 3]) assert.deepEqual(tags(made[at], made[at + 1]), tags(plain.made[at], plain.made[at + 1]), `${at} and what comes of it`)
  }
})

test("every cloud's shapes are of a kind the kit makes, and their files are there", () => {
  for (const cloud of CLOUDS) {
    assert.ok(cloud.id, "a cloud has an id")
    assert.ok(cloud.shapes?.length > 0, `${cloud.id}: has shapes`)
    for (const shape of cloud.shapes) {
      const kinds = KINDS.filter((kind) => shape[kind] !== undefined)
      assert.equal(kinds.length, 1, `${cloud.id}: a shape is one of ${KINDS.join(", ")}`)
      if (shape.form) assert.ok(FORMS[shape.form], `${cloud.id}: no form called ${shape.form}`)
      for (const file of [shape.image, shape.photo, shape.photo && shape.depth, shape.model, shape.map].filter((value) => typeof value === "string")) {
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
