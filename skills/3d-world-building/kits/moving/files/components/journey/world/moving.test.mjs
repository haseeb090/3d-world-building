// The moving kit's tests: the helpers that write pose stops, the parts the world lists as
// MOVING, and every journey's tracks for them. No browser: node --test.
import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import test from "node:test"
import * as THREE from "three"
import { samplePath } from "../path.js"
import { apart, clockTurn, hinge, partMatrix, ratios, slide, spin, track, train } from "./moves.js"
import { poseTrack } from "./pose.js"
import * as world from "./world.js"

const PARTS = world.MOVING || []
const journeys = []
for (const file of readdirSync(new URL("../journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`../journeys/${file}`, import.meta.url))).JOURNEYS)
}
const REST = { at: [0, 0, 0], turn: [0, 0, 0], scale: 1, swing: 0, tick: 0 }
const near = (a, b, within = 1e-9) => Math.abs(a - b) < within

test("the moves write the stops a journey reads", () => {
  const lid = poseTrack(hinge(1, 2, -1.8), REST)
  assert.deepEqual(lid(0).turn, [0, 0, 0], "shut before it opens")
  assert.ok(near(lid(2).turn[0], -1.8) && near(lid(5).turn[0], -1.8), "open, and held open")
  assert.ok(Math.abs(lid(1.25).turn[0]) < 1.8 / 4, "eased away from the stop")
  assert.ok(near(poseTrack(hinge(0, 1, 1, { axis: "z" }), REST)(1).turn[2], 1), "about another axis")

  const drawer = poseTrack(slide(0, 1, [0, 0, 0.5]), REST)
  assert.deepEqual(drawer(1).at, [0, 0, 0.5])

  const wheel = poseTrack(spin(0, 2, 3), REST)
  for (const t of [0.5, 1, 1.5]) assert.ok(near(wheel(t).turn[1], (t / 2) * 3 * Math.PI * 2, 1e-6), `an even pace at ${t}`)
  const after = poseTrack(track(spin(0, 1, 1), spin(1, 2, -1, { from: 1 })), REST)
  assert.ok(near(after(2).turn[1], 0, 1e-9), "one turn on, one turn back")

  const layers = poseTrack(track(apart(1, 2), apart(3, 4, 0, { from: 1 })), { apart: 0 })
  assert.deepEqual([layers(0).apart, layers(2.5).apart, layers(4).apart], [0, 1, 0], "apart, held, together")

  const joined = track([[1, { at: [1, 0, 0] }]], [[1, { turn: 1 }, "linear"]], [[0, { at: [0, 0, 0] }]])
  assert.deepEqual(joined, [[0, { at: [0, 0, 0] }], [1, { at: [1, 0, 0], turn: 1 }, "linear"]], "in order of time, one stop a moment")
})

test("a train turns each gear by its teeth, and hands with their arbors", () => {
  const gears = [
    { id: "centre", teeth: 60 },
    { id: "minute", on: "centre" },
    { id: "hour", on: "centre", times: 1 / 12 },
    { id: "third", teeth: 50, pinion: 12 },
    { id: "fourth", teeth: 48, pinion: 10 },
  ]
  const speed = ratios(gears)
  assert.equal(speed.centre, 1)
  assert.equal(speed.minute, 1)
  assert.ok(near(speed.hour, 1 / 12))
  assert.equal(speed.third, -5, "the other way, sixty teeth on a pinion of twelve")
  assert.equal(speed.fourth, 25)
  // Where two gears mesh, their rims move together: turns times teeth agree.
  assert.ok(near(speed.centre * 60, -speed.third * 12) && near(speed.third * 50, -speed.fourth * 10))
  const tracks = train(gears, [[0, 0], [1, -0.25, "linear"]])
  assert.ok(near(tracks.third[1][1].turn[1], -0.25 * -5 * Math.PI * 2), "the track of a gear down the train")
  assert.equal(tracks.fourth[1][2], "linear")
  assert.throws(() => ratios([{ id: "hand", on: "nothing" }]))
})

test("what the clock moves swings and steps, and holds when the clock does", () => {
  assert.equal(clockTurn({}, 1, 3.3), 0, "nothing asked, nothing moves")
  assert.ok(near(clockTurn({ swing: 1 }, 1, 0.25), 1), "a quarter of a swing out")
  assert.ok(near(clockTurn({ swing: 1 }, 2, 0.5), 0, 1e-9), "and through the middle")
  // Two steps a swing, each where the swing passes its middle.
  const steps = [0, 0.03, 0.25, 0.45, 0.6].map((seconds) => clockTurn({ tick: 1 }, 1, seconds))
  assert.equal(steps[0], 0)
  assert.ok(near(steps[1], 0.5, 1e-6), "a step is a quick move, not a jump")
  assert.ok(near(steps[2], 1) && near(steps[3], 1), "and then it holds")
  assert.ok(near(steps[4], 2), "on to the next step")
})

test("a part posed is moved about its pivot, along its away, from where the world puts it", () => {
  const part = { at: [10, 0, 0], pivot: [0, 0, -1], away: [0, 2, 0] }
  const point = (pose, amount = 0) => new THREE.Vector3(0, 0, 1).applyMatrix4(partMatrix(part, pose, amount)).toArray().map((value) => Math.round(value * 1e6) / 1e6)
  assert.deepEqual(point({}), [10, 0, 1], "at rest, where it was built")
  assert.deepEqual(point({ turn: [-Math.PI / 2, 0, 0] }), [10, 2, -1], "a lid hinged at its back edge stands up")
  assert.deepEqual(point({}, 0.5), [10, 1, 1], "half way along its away")
  assert.deepEqual(point({ at: [1, 0, 0] }), [11, 0, 1])
})

test("every moving part is whole", () => {
  const ids = new Set()
  for (const part of PARTS) {
    assert.ok(typeof part.id === "string" && !ids.has(part.id), `${part.id}: an id of its own`)
    ids.add(part.id)
    const points = part.geometry?.attributes.position
    assert.ok(points && points.count > 0, `${part.id} has something in it`)
    assert.ok(points.array.every(Number.isFinite), `${part.id}: no point is lost`)
    assert.ok(part.geometry.attributes.color, `${part.id} carries its colours`)
    for (const name of ["at", "pivot", "away"]) if (part[name] !== undefined) assert.ok(part[name].length === 3 && part[name].every(Number.isFinite), `${part.id}: ${name} is a real place`)
    for (const words of part.text || []) assert.ok(words.text && (words.at || [0, 0, 0]).every(Number.isFinite), `${part.id}: its words are placed`)
  }
})

test("every pose track names a part or a set the world has", () => {
  const names = new Set([...PARTS.map((part) => part.id), ...PARTS.map((part) => part.set).filter(Boolean)])
  for (const journey of journeys) {
    for (const name of Object.keys(journey.poses || {})) assert.ok(names.has(name), `${journey.id}: poses.${name} moves nothing in MOVING`)
  }
})

test("no moving part comes within the camera's near plane, at any point of any ride", () => {
  const sets = new Set(PARTS.map((part) => part.set).filter(Boolean))
  const position = [0, 0, 0]
  const look = [0, 0, 0]
  const matrix = new THREE.Matrix4()
  const point = new THREE.Vector3()
  for (const journey of journeys) {
    if (!PARTS.length || !journey.camera) continue
    const given = journey.poses || {}
    const own = PARTS.map((part) => poseTrack(given[part.id], REST))
    const apartOf = Object.fromEntries([...sets].map((name) => [name, poseTrack(given[name], { apart: 0 })]))
    for (const rail of [journey.camera, journey.cameraPortrait].filter(Boolean)) {
      const end = rail[rail.length - 1].t
      for (let step = 0; step <= 80; step++) {
        const t = rail[0].t + ((end - rail[0].t) * step) / 80
        samplePath(rail, t, position, look)
        const least = Math.min(Math.max(position[1] * 0.04, world.SETTING?.near ?? 0.3), 24)
        PARTS.forEach((part, index) => {
          partMatrix(part, own[index](t), part.set ? apartOf[part.set](t).apart : 0, 0, matrix)
          const points = part.geometry.attributes.position
          const stride = Math.max(1, Math.floor(points.count / 1500))
          for (let at = 0; at < points.count; at += stride) {
            point.fromBufferAttribute(points, at).applyMatrix4(matrix)
            const gap = Math.hypot(point.x - position[0], point.y - position[1], point.z - position[2])
            assert.ok(gap > least, `${journey.id}: ${part.id} comes within ${gap.toFixed(3)} m of the camera at ${t.toFixed(2)}`)
          }
        })
      }
    }
  }
})
