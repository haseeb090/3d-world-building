// Run with `npm test` (node --test): no browser. These hold the form of every journey, the
// world's geometry, the theme's legibility and the rules for how often the scene is drawn, and
// that nothing listed in NEVER (data/site.js) is in the site's words. Add the site's own guards
// here too.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import test from "node:test"

import { k, reading, rests, stop } from "./journeys/rig.js"
import { pacePath, samplePath } from "./path.js"
import { atPace, drawDue, drawEvery, drawGap, fitMachine, framePeriod, getRide, holdsStill, newFrames, paceOf, setFlags, setJourney, setTarget, stepRide, stirScene } from "./store.js"
import * as THREE from "three"
import { DEFAULT_THEME, HOURS, THEMES, button, contrast, hours, onAccent, themeCss } from "./theme.js"
import { beamGeometry } from "./world/beam.js"
import { HAND, KNOCK, handPush, moveHand } from "./world/hand.js"
import { createBuilder, eased, edgedBox, skinned } from "./world/build.js"
import { filterUniforms, leaning, newFilter, setFilter, stepFilter } from "./world/filter.js"
import { bush, fern, flowers, grass, pine, reeds, strew, tree } from "./world/flora.js"
import { write } from "./world/letters.js"
import { place } from "./world/place.js"
import { applyPose, checkTrack, poseTrack } from "./world/pose.js"
import { atRest, springStep } from "./spring.js"
import { noteMarks } from "./notes.js"
import { sideOf, standNote } from "./placeNote.js"
import { frameStand, widen } from "./standView.js"
import { SHADE, bakeShade, setShade } from "./world/shade.js"
import { SURFACES, surfaceOf } from "./world/surface.js"
import { STUFF } from "./world/surfaces.js"
import { createNoise, createTerrain } from "./world/terrain.js"
import { leavesOf, wanted } from "./world/thin.js"
import * as world from "./world/world.js"

const journeys = []
for (const file of readdirSync(new URL("./journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  const module = await import(new URL(`./journeys/${file}`, import.meta.url))
  assert.ok(Array.isArray(module.JOURNEYS), `${file} exports JOURNEYS`)
  journeys.push(...module.JOURNEYS)
}

test("every journey is well formed", () => {
  assert.ok(journeys.length > 0)
  const ids = new Set()
  for (const journey of journeys) {
    assert.ok(!ids.has(journey.id), `${journey.id}: an id of its own`)
    ids.add(journey.id)
    const last = journey.beats.length
    const chapters = new Set(journey.chapters.map((chapter) => chapter.id))
    journey.beats.forEach((beat) => assert.ok(chapters.has(beat.chapter), `${journey.id}: beat ${beat.key} is in a chapter the page has`))
    assert.equal(new Set(journey.beats.map((beat) => beat.key)).size, last, `${journey.id}: beat keys are its own`)
    // A page of the scene rides a rail. A page whose backdrop is a film (the film kit) has none.
    assert.ok(journey.camera || journey.film, `${journey.id}: has a camera rail, or is a film`)
    for (const [id, track] of Object.entries(journey.poses || {})) {
      assert.deepEqual(checkTrack(track, last), [], `${journey.id}: the pose track of ${id}`)
    }
    for (const rail of [journey.camera, journey.cameraPortrait].filter(Boolean)) {
      assert.ok(rail.length >= 2, `${journey.id}: a rail has at least two keys`)
      rail.forEach((key, index) => {
        if (index) assert.ok(key.t > rail[index - 1].t, `${journey.id}: camera keys run forward in time (key ${index})`)
        assert.ok(key.t >= 0 && key.t <= last, `${journey.id}: camera key ${index} is on the timeline`)
        assert.ok([...key.pos, ...key.look].every(Number.isFinite), `${journey.id}: camera key ${index} is a real place`)
        // Where the world has ground that rises and falls, the camera stays above it.
        if (world.TERRAIN) assert.ok(key.pos[1] > world.TERRAIN.heightAt(key.pos[0], key.pos[2]) + 0.5, `${journey.id}: the camera stays above the ground (key ${index})`)
      })
    }
    // The page reads its tone from the light at the top, so every journey must say its light.
    assert.ok(Array.isArray(journey.daylight) && journey.daylight.length > 0, `${journey.id}: says its daylight`)
    journey.daylight.forEach(([t, u]) => assert.ok(t >= 0 && t <= last && u >= 0 && u <= 1, `${journey.id}: daylight stops are on the timeline, 0 to 1`))
    const leads = new Map()
    for (const label of journey.labels || []) {
      assert.ok(label.from < label.to && label.from >= 0 && label.to <= last, `${journey.id}: note ${label.id} is on the timeline`)
      assert.ok(label.anchor.every(Number.isFinite), `${journey.id}: note ${label.id} is pinned to a real place`)
      if (label.kind === "lead") {
        const beat = Math.floor(label.from)
        assert.ok(!leads.has(beat), `${journey.id}: one lead note a beat (${label.id})`)
        leads.set(beat, label.id)
      }
    }
    if (journey.cue) assert.ok(journey.beats.some((beat) => beat.key === journey.cue), `${journey.id}: the cue is on one of its beats`)
  }
})

test("a beat's words are up while the camera rests there, and gone before it leaves", () => {
  const beats = [{ key: "a" }, { key: "b" }, { key: "c" }, { key: "d" }]
  const camera = [...stop([0, 1, 0], [0, 1, 1], [0, 0, 9], 40, 0, 0.85), ...stop([5, 1, 0], [5, 1, 1], [5, 0, 9], 40, 1.3, 1.85), k(2.5, [9, 1, 0], [9, 0, 9]), ...stop([7, 1, 0], [7, 1, 1], [9, 0, 9], 40, 3.4, 3.9)]
  assert.deepEqual(rests(camera), [[0, 0.85], [1.3, 1.85], [3.4, 3.9]])
  assert.deepEqual(reading({ beats }, camera), [[0, 0.3], [1.25, 1.85], [2, 3], [3.35, 4]], "a beat with no stop keeps its words throughout, and the last keeps them to the end")
  assert.deepEqual(reading({ beats, words: { a: [0, 0.5], b: [0.4, 0.6] } }, camera).slice(0, 2), [[0, 0.5], [1.4, 1.6]], "a journey may time them itself")
  assert.deepEqual(reading({ beats: beats.slice(0, 1) }, camera), [[0, 1]], "a page of one screen keeps its words")
  for (const journey of journeys) {
    for (const rail of [journey.camera, journey.cameraPortrait].filter(Boolean)) {
      reading(journey, rail).forEach(([from, to], index, all) => assert.ok(from < to && (!index || from >= all[index - 1][1]), `${journey.id}: the words of beat ${index} are up for a while, after the last ones have gone`))
    }
    for (const key of Object.keys(journey.words || {})) assert.ok(journey.beats.some((beat) => beat.key === key), `${journey.id}: words are timed for "${key}", which is no beat of its own`)
  }
})

test("the filter behind the words comes with them, and never crosses the picture in sight", () => {
  const filter = newFilter()
  const [one, two] = [{ beat: 0, x: 0.2, depth: 0.7, head: 0.5 }, { beat: 1, x: 0.8, depth: 0.7, head: 0.5 }]
  for (let frame = 0; frame < 120; frame++) stepFilter(filter, one, 1 / 60)
  assert.ok(Math.abs(filter.depth - 0.7) < 0.01 && filter.copy === one)
  let clear = 0
  for (let frame = 0; frame < 240; frame++) {
    const [was, depth] = [filter.copy, filter.depth]
    stepFilter(filter, two, 1 / 60)
    if (filter.copy !== was) clear = depth
  }
  assert.ok(filter.copy === two && clear < 0.02 && Math.abs(filter.depth - 0.7) < 0.01)
  stepFilter(filter, { ...one, depth: 0, head: 0 }, 1 / 60, true)
  assert.deepEqual([filter.depth, filter.head], [0, 0])
  // A grey leans nowhere; a blue lets the blue through.
  const told = filterUniforms()
  setFilter(told, { copy: { x: 300, y: 200, wide: 500, high: 400, edge: -1, tint: [90, 90, 90] }, depth: 0.5, head: 0.2, reach: 100 }, { width: 1000, height: 800 })
  assert.deepEqual([told.uWhere.value, told.uDeep.value], [[0.3, 0.75, 2, 2], [0.5, 0.2, 8, -1]])
  assert.ok(leaning([90, 90, 90]).every((share) => Math.abs(share - 1) < 1e-6))
  const [red, , blue] = leaning([10, 20, 60])
  assert.ok(blue > 1 && red < 1)
})

test("a note is written where nothing else is", () => {
  const size = { tx: 42, ty: 46, across: 240, tall: 90 }
  const [right, left] = [{ side: "right" }, { side: "left" }]
  const window = { width: 1200, height: 700, bar: 60, taken: [] }
  assert.equal(sideOf(right, size, [400, 400], window).side, "right", "its own side, where that is free")
  assert.equal(sideOf(right, size, [1100, 400], window).side, "left", "the other, at the window's edge")
  assert.equal(sideOf(left, size, [400, 400], { ...window, taken: [[80, 330, 340, 350]] }).side, "right", "or where words are up")
  assert.equal(sideOf(left, size, [400, 400], { ...window, taken: [[80, 500, 340, 520]] }).side, "left", "words below it are not in its way")
  assert.ok(!sideOf(left, size, [400, 400], { ...window, taken: [[80, 330, 340, 350], [460, 320, 700, 340]] }).free, "and it waits where neither side is")
  assert.ok(!sideOf(left, size, [400, 400], { ...window, width: 600, taken: [[80, 330, 340, 350]] }).free, "or the other runs off the window")
  assert.equal(standNote("right", size, [400, 20], window).y, 160, "clear of the header")
  // A phone: it slides along to stay in the window.
  assert.equal(standNote("right", size, [300, 300], { ...window, width: 390 }).x, 122)
})

test("a note's line is as long as it says, so the page can draw it out to the words", () => {
  for (const journey of journeys) {
    for (const { id, title, kind } of journey.labels || []) {
      const { rule, long } = noteMarks(id, title, kind)
      if (!long) continue
      const [from, to] = [...rule.matchAll(/[ML](-?[\d.]+)/g)].map((move) => Number(move[1]))
      assert.ok(Math.abs(to - from - long) < 0.01, `${journey.id}: the line under "${title}" is ${to - from} px long, and notes.js says ${long}`)
    }
  }
})

test("the camera holds its bearing through every stop", () => {
  // A stop is two keys with the same bearing, a short walk apart: the visitor reads there.
  const position = [0, 0, 0]
  const look = [0, 0, 0]
  const bearingAt = (rail, t) => {
    samplePath(rail, t, position, look)
    return Math.atan2(look[0] - position[0], -(look[2] - position[2]))
  }
  for (const journey of journeys) {
    // The phone's own rail, where a page has one, is held to the same.
    for (const rail of [journey.camera, journey.cameraPortrait].filter(Boolean)) {
      rail.forEach((key, index) => {
        const next = rail[index + 1]
        if (!next) return
        const same = (a, b) => Math.abs(a - b) < 1e-6
        const held = [0, 1, 2].every((axis) => same(key.look[axis] - key.pos[axis], next.look[axis] - next.pos[axis]))
        if (!held || Math.hypot(next.pos[0] - key.pos[0], next.pos[2] - key.pos[2]) > 20) return
        const from = bearingAt(rail, key.t)
        for (let step = 1; step <= 4; step++) assert.ok(Math.abs(bearingAt(rail, key.t + ((next.t - key.t) * step) / 4) - from) < 0.002, `${journey.id}: the view does not turn between keys ${index} and ${index + 1}`)
      })
      assert.ok(pacePath(rail).rate(0.5) >= 0, `${journey.id}: the rail can be paced`)
    }
  }
})

test("the camera keeps clear of what is built", () => {
  // Anything built nearer the camera than its near plane is cut open on screen. The ground is
  // held above; this holds the rest, on every rail, for worlds with no ground as much as any.
  // (It tests the corners of what is built, so a broad face passing close is not caught.)
  if (!world.BUILT) return
  const points = world.BUILT.attributes.position.array
  const position = [0, 0, 0]
  const look = [0, 0, 0]
  for (const journey of journeys) {
    for (const rail of [journey.camera, journey.cameraPortrait].filter(Boolean)) {
      const end = rail[rail.length - 1].t
      for (let step = 0; step <= 160; step++) {
        const t = rail[0].t + ((end - rail[0].t) * step) / 160
        samplePath(rail, t, position, look)
        // As the scene sets it: nearer the higher the camera, never under the world's own.
        const near = Math.min(Math.max(position[1] * 0.04, world.SETTING?.near ?? 0.3), 24)
        let nearest = Infinity
        for (let at = 0; at < points.length; at += 3) {
          const d = (points[at] - position[0]) ** 2 + (points[at + 1] - position[1]) ** 2 + (points[at + 2] - position[2]) ** 2
          if (d < nearest) nearest = d
        }
        assert.ok(Math.sqrt(nearest) > near, `${journey.id}: the camera at ${t.toFixed(2)} comes within its near plane (${near.toFixed(2)} m) of something built`)
      }
    }
  }
})

test("the world is whole", () => {
  const whole = (geometry, name) => {
    assert.ok(geometry.attributes.position.count > 0, `${name} has something in it`)
    assert.ok(geometry.attributes.position.array.every(Number.isFinite), `${name}: no point is lost`)
    assert.ok(geometry.attributes.color, `${name} carries its colours`)
  }
  // A site of films alone draws no world: its world file is there only for the scene to read.
  if (journeys.every((journey) => journey.film)) return
  // A world may be a product's set, photographs in depth or a cloud of points alone (its kits').
  assert.ok(world.TERRAIN || world.BUILT || world.SET?.length || world.DEPTHS?.length || world.PARTICLES?.length, "the world has ground, something built, a set, a photograph in depth or a cloud")
  if (world.TERRAIN) whole(world.TERRAIN.geometry, "the terrain")
  if (world.BUILT) whole(world.BUILT, "what is built")
  for (const [index, set] of (world.SCATTER || []).entries()) {
    whole(set.geometry, `scattered thing ${index}`)
    assert.ok(set.spots.length > 0 && set.spots.every((spot) => spot.at.every(Number.isFinite)), `scattered thing ${index} is set down in real places`)
  }
})

test("what moves in the air and the water is well formed", () => {
  for (const [index, set] of (world.AIR || []).entries()) {
    assert.ok(typeof set.kind === "string" || set.count > 0, `air ${index} names a kind or gives a count`)
    if (set.count !== undefined) assert.ok(set.count > 0 && set.count <= 5000, `air ${index}: a count the GPU will not notice`)
    if (set.box) assert.ok(set.box.length === 3 && set.box.every((side) => side > 0), `air ${index}: a box with three sides`)
    if (set.band) assert.ok(set.band[1] > set.band[0], `air ${index}: a band from low to high`)
    if (set.at) assert.ok(set.at.length === 3 && set.at.every(Number.isFinite), `air ${index}: held at a real place`)
    if (set.swirl) assert.ok(set.at && Math.abs(set.swirl) <= 1.5, `air ${index}: a whirl stands at a place, and turns slowly enough to follow`)
    if (set.funnel !== undefined) assert.ok(set.funnel >= 0 && set.funnel <= 1, `air ${index}: a funnel between a column and a point`)
    if (set.shy !== undefined) assert.ok(set.shy > 0 && set.shy <= 0.3, `air ${index}: shy of the pointer by a part of the view, not all of it`)
  }
  for (const [index, sheet] of (world.WATER || []).entries()) {
    assert.ok(sheet.at.length === 3 && sheet.size.length === 2, `water ${index}: a place and a size`)
    if (sheet.waves !== undefined) assert.ok(sheet.waves >= 0 && sheet.waves <= 3, `water ${index}: waves between still and open sea`)
  }
})

test("shade is found where things meet, and none in the open or from what is not yet built", () => {
  // A floor ten metres square, a wall standing on it, and a second wall that grows in later.
  const b = createBuilder()
  b.box(10, 0.2, 10, { at: [0, -0.2, 0] })
  b.box(0.3, 3, 6, { at: [2, 0, 0] })
  b.at(0.5)
  b.box(0.3, 3, 6, { at: [-2, 0, 0] })
  const baked = bakeShade({ built: b.geometry(), box: [-5, -0.2, -5, 5, 4, 5], cells: 60000 })
  const [nx, ny] = baked.dims
  const filled = (x, y, z) => baked.data[Math.floor((x - baked.min[0]) / baked.voxel) + nx * (Math.floor((y - baked.min[1]) / baked.voxel) + ny * Math.floor((z - baked.min[2]) / baked.voxel))]
  assert.ok(baked.dims.every((side) => side >= 4 && side <= 256), "a block of a size a phone can hold")
  assert.equal(baked.data.length, baked.dims[0] * baked.dims[1] * baked.dims[2])
  assert.ok(filled(2.01, 1.5, 0) > 0, "the wall is in it")
  assert.ok(filled(0, -0.01, 0) > 0, "and the floor")
  assert.equal(filled(0, 2, 0), 0, "open air is empty")
  assert.equal(filled(-1.9, 1.5, 0), 0, "a wall that grows in later shades nothing before it stands")
  // Ground that rises: solid below its surface, empty above.
  const hill = bakeShade({ built: b.geometry(), terrain: { heightAt: (x) => 1 + x * 0.1 }, box: [-5, -0.2, -5, 5, 4, 5], cells: 60000 })
  const under = (x, y) => hill.data[Math.floor((x - hill.min[0]) / hill.voxel) + hill.dims[0] * (Math.floor((y - hill.min[1]) / hill.voxel) + hill.dims[1] * Math.floor((0 - hill.min[2]) / hill.voxel))]
  assert.equal(under(-4, 0.2), 255, "under the ground is solid")
  assert.equal(under(-4, 2.5), 0, "above it is not")
  // A pixel looks no further than a few metres, however coarse the block.
  for (const voxel of [0.1, 0.7, 2.5]) {
    setShade({ ...baked, voxel }, 1)
    const reach = SHADE.reach.value.toArray().map((cells) => cells * voxel)
    assert.ok(reach[3] <= Math.max(6.5, 2 * voxel) + 1e-6 && reach.every((metres, index) => index === 0 || metres >= reach[index - 1] - 1e-6), `looks reach ${reach.map((n) => n.toFixed(1))} m at ${voxel} m a cell`)
    assert.ok(SHADE.weigh.value.toArray().every((weigh) => weigh > 0 && weigh <= 0.6))
  }
  // And where a cell is metres across there is no block at all.
  assert.equal(setShade({ ...baked, voxel: 4 }, 1), null)
  assert.equal(SHADE.taps, 0)
  SHADE.taps = 4
  // The world's own: worked out without a hitch, and something found.
  if (world.BUILT) {
    const whole = bakeShade({ built: world.BUILT, terrain: world.TERRAIN, scatter: world.SCATTER || [], box: world.SETTING?.shadeBox })
    assert.ok(whole.data.some((cell) => cell > 0), "the world's shade has the world in it")
    assert.ok(whole.dims.every((side) => side <= 256) && whole.voxel > 0, "and is a size a phone can hold")
  }
})

test("shade knows the colour of what stands there, so the light that comes off it is that colour", () => {
  const b = createBuilder()
  b.box(4, 0.2, 4, { at: [0, -0.2, 0], color: "#ffffff" })
  b.box(0.3, 2, 4, { at: [1.5, 0, 0], color: "#ff0000" })
  const { tint, wide, min, voxel } = bakeShade({ built: b.geometry(), box: [-2, -0.2, -2, 2, 2, 2], cells: 30000 })
  const at = (...place) => {
    const [x, y, z] = place.map((value, axis) => Math.floor((value - min[axis]) / (voxel * 2)))
    return [...tint.slice((x + wide[0] * (y + wide[1] * z)) * 4, (x + wide[0] * (y + wide[1] * z)) * 4 + 4)]
  }
  const [wall, floor] = [at(1.36, 1, 0), at(-1, -0.1, 0)]
  assert.ok(wall[0] > 250 && wall[1] < 5 && wall[2] < 5 && wall[3] > 0, "a red wall gives red light")
  assert.ok(floor.slice(0, 3).every((channel) => channel > 250), "and a white floor white")
})

// How a shape's faces lie: the room it holds (as great as it should be only when every face looks
// outward), and how many of its points are lit from the other side than their face.
const solid = (geometry) => {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry
  const { position, normal } = plain.attributes
  const [a, b, c, own, face] = Array.from({ length: 5 }, () => new THREE.Vector3())
  let room = 0
  let turned = 0
  for (let at = 0; at < position.count; at += 3) {
    ;[a, b, c].forEach((corner, index) => corner.fromBufferAttribute(position, at + index))
    room += a.dot(face.crossVectors(b, c)) / 6
    face.crossVectors(b.sub(a), c.sub(a))
    if (face.length() > 1e-10) for (let corner = 0; corner < 3; corner++) if (face.dot(own.fromBufferAttribute(normal, at + corner)) < 0) turned++
  }
  return { room, turned, box: new THREE.Box3().setFromBufferAttribute(position) }
}
const about = (value, wanted, within, message) => assert.ok(Math.abs(value - wanted) <= within, `${message}: ${value.toFixed(4)}, not ${wanted}`)

test("an eased box, a turned profile and a skin are whole, to size, and face outward", () => {
  const box = solid(edgedBox(2, 1, 0.5, 0.02))
  about(box.room, 1, 0.01, "a box loses nothing but its edges")
  assert.equal(box.turned, 0)
  assert.deepEqual([...box.box.min.toArray(), ...box.box.max.toArray()].map((n) => +n.toFixed(5)), [-1, 0, -0.25, 1, 1, 0.25], "and stands on its spot")

  const profile = eased([[0, 0], [1, 0], [1, 2], [0, 2]], 0.05)
  assert.deepEqual([profile[0], profile[profile.length - 1]], [[0, 0], [0, 2]], "a profile keeps its ends")
  assert.ok(profile.every(([x, y]) => x <= 1 && y >= 0 && y <= 2) && !profile.some(([x, y]) => x === 1 && y === 0), "and has its corners taken off, not added to")

  const ring = (y) => Array.from({ length: 16 }, (_, index) => [Math.cos((index / 16) * 2 * Math.PI), y, Math.sin((index / 16) * 2 * Math.PI)])
  const drum = solid(skinned([ring(0), ring(1), ring(2)], { closed: true, caps: true }))
  about(drum.room, 2 * Math.PI, 0.15, "a skin closed round rings holds what they do")
  assert.equal(drum.turned, 0)
  const sheet = solid(skinned([[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]]], { thick: 0.1, flip: true }))
  about(Math.abs(sheet.room), 0.1, 0.001, "a sheet with a thickness is solid")
  assert.equal(sheet.turned, 0)
})

test("a mirrored part faces outward, and what is painted on it stays where it was painted", () => {
  const [plain, mirrored] = [1, -1].map((scale) => {
    const b = createBuilder({ sway: true })
    const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed()
    const { array } = box.attributes.position
    b.group({ at: [2, 0, 0], scale: [scale, 1, 1] }, () => b.add(box, { paint: (x, y) => (x > 0 ? (y > 0 ? "#ff0000" : "#00ff00") : "#0000ff"), sways: Array.from({ length: 36 }, (_, index) => (array[index * 3 + 2] > 0 ? 1 : 0)) }))
    return b.geometry()
  })
  for (const [built, side] of [[plain, 1], [mirrored, -1]]) {
    const { position, normal, color, aSway } = built.attributes
    const [a, b, c, out] = Array.from({ length: 4 }, () => new THREE.Vector3())
    for (let index = 0; index < position.count; index++) {
      const right = (position.getX(index) - 2) * side > 0
      const up = position.getY(index) > 0
      assert.deepEqual([color.getX(index), color.getY(index), color.getZ(index)].map(Math.round), right ? (up ? [1, 0, 0] : [0, 1, 0]) : [0, 0, 1])
      assert.equal(aSway.getX(index), position.getZ(index) > 0 ? 1 : 0)
      if (index % 3) continue
      a.fromBufferAttribute(position, index), b.fromBufferAttribute(position, index + 1), c.fromBufferAttribute(position, index + 2)
      out.copy(b.sub(a).cross(c.sub(a)))
      assert.ok(out.dot(a.fromBufferAttribute(normal, index)) > 0, "a face looks inward")
    }
  }
})

test("letters sawn from one piece are as deep as asked, face the reader and keep their holes", () => {
  const cut = (word) => {
    const b = createBuilder()
    const long = write(b, word, { size: 1, weight: 0.2, deep: 0.3, edge: 0.03, color: "#ffffff" })
    return { long, ...solid(b.geometry()) }
  }
  const [o, i] = [cut("O"), cut("I")]
  for (const letter of [o, i]) {
    assert.equal(letter.turned, 0)
    about(letter.box.max.z - letter.box.min.z, 0.3, 0.002, "as deep as asked")
    about(letter.box.max.y - letter.box.min.y, 1.2, 0.05, "as high, and half a stroke over at each end")
  }
  assert.ok(o.room < (o.box.max.x - o.box.min.x) * 1.2 * 0.3 * 0.75, "an O is hollow")
  assert.ok(cut("OIO").long > o.long * 2, "a word is as long as its letters and the room between them")
  assert.ok(cut("OIO").long < cut("OLO").long, "an I takes no more room than its one stroke")
})

test("a sawn letter has all its corners, whatever its size", () => {
  const room = (letter, size, weight) => {
    const b = createBuilder()
    write(b, letter, { size, weight, deep: size * 0.4, edge: size * 0.02, color: "#ffffff" })
    return solid(b.geometry()).room / size ** 3
  }
  for (const letter of "LTEFHDPRBNijk4&") for (const weight of [0.18, 0.25, 0.3]) {
    const rooms = [0.37, 0.8, 1].map((size) => room(letter, size, weight))
    assert.ok(Math.max(...rooms) < Math.min(...rooms) * 1.03, `${letter} at a weight of ${weight} is not the same letter at every size: ${rooms.map((value) => value.toFixed(4))}`)
  }
})

test("plants stand on their spot, to size, with no point lost, and are the same on every load", () => {
  const kinds = { tree: [tree, 8], pine: [pine, 12], bush: [bush, 1], grass: [grass, 0.4], reeds: [reeds, 1.7], flowers: [flowers, 0.35] }
  for (const [name, [make, height]] of Object.entries(kinds)) {
    const [one, again] = [make({ seed: 3 }), make({ seed: 3 })]
    assert.ok(one.attributes.position.array.every(Number.isFinite) && one.attributes.normal.array.every(Number.isFinite), `${name}: no point is lost`)
    assert.deepEqual(one.attributes.position.array.slice(0, 90), again.attributes.position.array.slice(0, 90), `${name}: the same again`)
    one.computeBoundingBox()
    assert.ok(one.boundingBox.max.y > height * 0.55 && one.boundingBox.max.y < height * 1.6, `${name}: ${one.boundingBox.max.y.toFixed(2)} m tall, and asked for ${height}`)
    assert.ok(one.boundingBox.min.y > -height * 0.35, `${name}: grows up, not down`)
  }
  assert.ok(fern({ length: 0.7 }).attributes.position.array.every(Number.isFinite))
  const spots = strew({ count: 400, within: [-10, -10, 10, 10], ground: (x) => x * 0.1, keep: (x) => x > 0, apart: 1, seed: 2 })
  assert.ok(spots.length > 20 && spots.every(({ at: [x, y, z] }) => x > 0 && x <= 10 && Math.abs(z) <= 10 && Math.abs(y - x * 0.1) < 1e-9), "set down only where they are let, and on the ground")
  assert.ok(spots.every((one, index) => spots.every((other, at) => at === index || Math.hypot(one.at[0] - other.at[0], one.at[2] - other.at[2]) >= 1 - 1e-9)), "as far apart as asked")
})

test("what is set down on a terrain stands on its mesh", () => {
  const noise = createNoise(4)
  const height = (x, z) => noise.layered(x * 0.05, z * 0.05, 3) * 9
  const ground = createTerrain({ size: [60, 60], cell: 1.5, along: (z) => Math.sin(z * 0.1) * 2, height, paint: () => "#446633" })
  const ray = new THREE.Raycaster()
  const mesh = new THREE.Mesh(ground.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  for (const [x, z] of [[0, 0], [7.3, -11.9], [-14.6, 3.2], [20.1, 20.4], [-3.75, 18.02]]) {
    ray.set(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0))
    about(ground.lieAt(x, z), ray.intersectObject(mesh)[0].point.y, 1e-4, `at ${x}, ${z}`)
    about(ground.lieAt(x, z), height(x, z), 0.35, "and close to the height the world gave")
  }
})

test("every surface a part can be made of is drawn, and says what it is", () => {
  assert.deepEqual(Object.keys(STUFF).sort(), Object.keys(SURFACES).sort(), "each has its line in surface.js and its drawing in surfaces.js")
  for (const [name, kind] of Object.entries(SURFACES)) {
    assert.ok(kind.span > 0 && kind.rough >= 0 && kind.rough <= 1 && kind.dark > 0 && kind.dark <= kind.light && kind.light <= 1.7, `${name}: numbers that can be drawn`)
    assert.match(STUFF[name][1], /\bh = .*\bt = .*\br = |two\(/s, `${name}: sets its height, its tone and its roughness`)
  }
  assert.throws(() => surfaceOf({ is: "wod" }), /no surface called "wod"/)
})

test("a beam of light runs from its source to where it lands", () => {
  const round = beamGeometry([{ from: [0, 5, 0], to: [0, 0, 0], width: [0.2, 4] }])
  round.computeBoundingBox()
  assert.deepEqual(round.boundingBox.min.toArray().map(Math.round), [-2, 0, -2])
  assert.deepEqual(round.boundingBox.max.toArray().map(Math.round), [2, 5, 2])
  const square = beamGeometry([{ from: [0, 3, 0], to: [4, 3, 0], size: [1, 2], grow: 1 }])
  square.computeBoundingBox()
  assert.deepEqual(square.boundingBox.max.toArray().map((n) => +n.toFixed(2)), [4, 4, 0.5], "a window's shaft keeps the window's size")
  assert.equal(beamGeometry([{ from: [1, 1, 1], to: [1, 1, 1] }]).attributes.position.count, 0, "a beam of no length draws nothing")
  // Sunlight through a window stands in the window: the scene carries it along the sun's line.
  const sunlit = beamGeometry([{ through: [0, 2, 5], size: [2, 1], length: 4 }])
  sunlit.computeBoundingBox()
  assert.deepEqual([sunlit.boundingBox.min.toArray(), sunlit.boundingBox.max.toArray()], [[-1, 1.5, 5], [1, 2.5, 5]])
  assert.ok(Array.from({ length: sunlit.attributes.aSetting.count }, (_, index) => sunlit.attributes.aSetting.getZ(index)).every((length) => length === 4), "and says how far it is seen")
  for (const [index, beam] of (world.BEAMS || []).entries()) {
    const ends = beam.through ? [beam.through] : [beam.from, beam.to]
    assert.ok(ends.every((end) => end?.length === 3 && end.every(Number.isFinite)), `beam ${index}: from a place to a place, or through one`)
    if (beam.through) assert.ok(beam.size?.length === 2 || beam.width > 0, `beam ${index}: sunlight needs the size of its window, or its width if it is round`)
    assert.ok(beam.size ? beam.size.length === 2 : true, `beam ${index}: a window's width and height`)
    assert.ok(["night", "day", "always", undefined].includes(beam.when), `beam ${index}: shown at night, by day or always`)
    assert.ok((beam.strength ?? 0.3) > 0 && (beam.strength ?? 0.3) <= 1, `beam ${index}: lit air, never a solid cone`)
  }
  assert.ok(beamGeometry(world.BEAMS || []).attributes.position.array.every(Number.isFinite), "no point of a beam is lost")
})

// The button's text on the button, and a link on either kind of panel, at 4.5:1. The CSS takes
// its colours from themeCss, so they are read back from there.
const readsWell = (theme) => {
  const vars = Object.fromEntries(themeCss(theme).split(";").map((pair) => pair.split(/:(.*)/s).slice(0, 2)))
  return contrast(vars["--j-on-button"], vars["--j-button"]) >= 4.5 && contrast(vars["--j-accent-deep"], theme.paper) >= 4.5 && contrast(vars["--j-accent-light"], vars["--j-ink-2"]) >= 4.5
}

test("every theme can be read", () => {
  for (const [id, theme] of Object.entries(THEMES)) {
    assert.ok(readsWell(theme), `${id}: the button and links read`)
    const taken = themeCss({ ...theme, page: undefined })
    assert.ok(Object.keys(theme.page || {}).every((name) => /^[a-z][a-z0-9-]*$/.test(name) && !taken.includes(`--j-${name}:`)), `${id}: the page's own colours have names of their own`)
    assert.ok(contrast(theme.ink, theme.paper) >= 7, `${id}: copy reads on a light panel`)
    assert.ok(contrast(theme.paper, theme.night) >= 7, `${id}: copy reads on the page's own background`)
    assert.ok(["matte", "faceted", "toon"].includes(theme.style), `${id}: names a style the scene has`)
    assert.ok(theme.light.length >= 1 && theme.light.every(([u, look], index) => u >= 0 && u <= 1 && (!index || u > theme.light[index - 1][0]) && look.skyTop && look.ui !== undefined), `${id}: its light is a run of looks`)
    assert.ok(!themeCss(theme).includes("undefined") && !themeCss(theme).includes("NaN"), `${id}: every variable has a value`)
  }
})

test("a run of hours starts at 0, ends at 1, and takes a theme's own touches", () => {
  const [first, last] = hours("morning", ["dusk", { fog: "#112233" }])
  assert.deepEqual([first[0], last[0]], [0, 1])
  assert.deepEqual([first[1].fog, last[1].fog, last[1].key], [HOURS.morning.fog, "#112233", HOURS.dusk.key])
  assert.equal(hours("noon")[0][0], 0, "one hour alone stands at 0")
  const looks = Object.values(HOURS).map((look) => Object.keys(look).join())
  assert.equal(new Set(looks).size, 1, "every hour gives every number, or the scene cannot go from one to another")
})

// Families a device brings, and CSS's own words. A brand's face is not among them: it is loaded
// with next/font or an @font-face (references/owner-material.md, "Type"), or every visitor is
// quietly shown the fallback and nobody is told.
const BROUGHT = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "-apple-system", "blinkmacsystemfont", "segoe ui", "roboto", "helvetica neue", "helvetica", "arial", "arial narrow", "verdana", "tahoma", "trebuchet ms", "georgia", "times new roman", "times", "iowan old style", "palatino linotype", "palatino", "book antiqua", "baskerville", "garamond", "didot", "bodoni mt", "bahnschrift", "franklin gothic medium", "din alternate", "avenir", "avenir next", "futura", "gill sans", "optima", "sfmono-regular", "sf mono", "menlo", "monaco", "consolas", "cascadia code", "cascadia mono", "courier new", "courier", "liberation mono", "dejavu sans mono"])

test("every font a theme names is one the site loads, or one a device brings", () => {
  const root = new URL("../../", import.meta.url)
  let source = ""
  for (const folder of ["app/", "components/"]) {
    for (const name of readdirSync(new URL(folder, root), { recursive: true })) {
      if (/\.(js|jsx|mjs|ts|tsx|css)$/.test(name) && !name.includes(".test.")) source += readFileSync(new URL(folder + name.replaceAll("\\", "/"), root), "utf8") + "\n"
    }
  }
  const set = new Set([...source.matchAll(/variable:\s*["'`](--[\w-]+)["'`]/g)].map((found) => found[1]))
  const faces = new Set([...source.matchAll(/@font-face\s*{[^}]*?font-family:\s*["']?([^;"'}]+)/g)].map((found) => found[1].trim().toLowerCase()))
  for (const [id, theme] of Object.entries(THEMES)) {
    for (const [role, stack] of Object.entries(theme.fonts)) {
      for (const [, variable] of stack.matchAll(/var\(\s*(--[\w-]+)/g)) assert.ok(set.has(variable), `${id}: fonts.${role} reads ${variable}, and no next/font call under app/ or components/ sets it (variable: "${variable}")`)
      for (const family of stack.replace(/var\([^)]*\)/g, "").split(",").map((part) => part.trim().replace(/^["']|["']$/g, "")).filter(Boolean)) {
        assert.ok(BROUGHT.has(family.toLowerCase()) || faces.has(family.toLowerCase()), `${id}: fonts.${role} names "${family}", which the site does not load. Load it with next/font and name its variable here, or add it to BROUGHT above if every device has it`)
      }
    }
  }
})

// React Three Fiber makes a thing again whenever one of its args is not the very one it had. An array, a
// geometry or a material made on the spot is new on every render, so all that was written into the last is lost.
test("nothing in the scene is made again each time it renders", () => {
  const folder = new URL("./", import.meta.url)
  for (const name of readdirSync(folder, { recursive: true }).filter((name) => /\.jsx?$/.test(name))) {
    const source = readFileSync(new URL(name.replaceAll("\\", "/"), folder), "utf8")
    for (const [args] of source.matchAll(/\bargs=\{\[[^\n]*/g)) assert.doesNotMatch(args, /\[\s*new |, new |\[\s*\.\.\.|\bcreate[A-Z]\w*\(/, `${name}: make it once, in a useMemo, and hand that on (${args.slice(0, 80)})`)
  }
})

test("a brand's own mid-tone accent is kept, and its button still reads", () => {
  // A violet neither ink nor paper reads on at 4.5:1: the theme keeps it exact and gives way
  // only on the button and the links.
  const brand = { ...THEMES[DEFAULT_THEME], accent: "#7b6fc4", ink: "#1d1b2b", paper: "#f2f0f7", night: "#15141f" }
  assert.ok(contrast(onAccent(brand), brand.accent) < 4.5, "the case is the hard one")
  const css = themeCss(brand)
  assert.ok(css.includes("--j-accent:#7b6fc4;"), "the accent itself is untouched")
  assert.ok(readsWell(brand), "the button and links read")
  const [fill] = button(brand)
  assert.ok(fill !== brand.accent, "only the button gave way")
})

test("a model from a file stands upright, to size, on its spot", () => {
  // Exported Z-up in centimetres: 40 across, 60 deep, 200 tall, off to one side of its origin.
  const box = new THREE.Mesh(new THREE.BoxGeometry(40, 60, 200).translate(500, 0, 100))
  const placed = place(box, { at: [3, 1, -2], up: "z", height: 2, turn: Math.PI / 2 })
  placed.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(placed)
  const size = bounds.getSize(new THREE.Vector3())
  const near = (a, b) => Math.abs(a - b) < 1e-6
  assert.ok(near(size.y, 2), "stood up and scaled to its height")
  assert.ok(near(bounds.min.y, 1), "its foot on the spot")
  assert.ok(near((bounds.min.x + bounds.max.x) / 2, 3) && near((bounds.min.z + bounds.max.z) / 2, -2), "centred on the spot")
  assert.ok(near(size.x, 0.6) && near(size.z, 0.4), "turned a quarter, so its depth runs across")
  const picture = place(new THREE.Mesh(new THREE.PlaneGeometry(1, 1)), { image: "/a.jpg", at: [0, 2, 0] })
  assert.ok(picture.position.y === 2, "a picture hangs where it is put")
})

test("a pose track eases between its stops, holds outside them and keeps what a stop leaves out", () => {
  const read = poseTrack([[1, { at: [0, 1, 0], turn: 0 }], [2, { turn: Math.PI * 2 }], [3, { turn: [0.2, Math.PI * 4, 0], variant: "mint" }, "linear"]], { at: [5, 5, 5], turn: 0, variant: "citrus", open: 0 })
  const pose = {}
  assert.deepEqual(read(0, pose).at, [0, 1, 0], "held before the first stop, at the first stop")
  assert.ok(Math.abs(read(1.5, pose).turn[1] - Math.PI) < 1e-9, "half way between two stops, half the turn")
  assert.ok(read(1.25, pose).turn[1] < Math.PI / 2, "eased: slower away from a stop than through the middle")
  assert.equal(read(2.25, pose).turn[1], Math.PI * 2.5, "a linear stop is come to at an even pace")
  assert.deepEqual([read(2.4, pose).variant, read(2.6, pose).variant], ["citrus", "mint"], "what is not a number changes at the middle of the move")
  assert.equal(read(9, pose).open, 0, "a name no stop gives keeps its rest")
  assert.equal(read(9, pose).turn[1], Math.PI * 4, "held after the last stop, never wrapped")
  assert.ok(read(2.6, pose) === pose && read(2.7, pose).at === pose.at, "written into what it is handed, nothing made anew")
  const still = poseTrack([], { at: [1, 2, 3], turn: 0.5 })
  assert.deepEqual(still(3), { at: [1, 2, 3], turn: 0.5 }, "no track: the rest pose")
  assert.equal(poseTrack([], { lift: 1 })(3, pose).variant, "mint", "several tracks can write into one pose, each its own names")
  const thing = applyPose(new THREE.Object3D(), { at: [1, 2, 3], turn: 0.5, scale: 2 })
  assert.deepEqual([thing.position.toArray(), thing.rotation.y, thing.scale.x], [[1, 2, 3], 0.5, 2])
  assert.equal(checkTrack([[0, { turn: 0 }], [1, { turn: 1 }]], 4).length, 0)
  assert.equal(checkTrack([[0, { turn: 0 }], [0, { turn: NaN }, "bounce"]], 4).length, 3, "out of order, an unknown ease, not a number")
})

test("what is shy of the hand parts round the pointer, scatters from a click and comes back", () => {
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100)
  camera.position.set(0, 1.6, 6)
  camera.lookAt(0, 1.6, 0)
  camera.updateMatrixWorld()
  const ride = { pointer: [0, 0], pointerLive: true, still: false, click: null }
  for (let frame = 0; frame < 120; frame++) moveHand(camera, ride, frame / 60, 1 / 60)
  assert.ok(HAND.live.value > 0.99, "a mouse on the page is felt")
  const beside = handPush(new THREE.Vector3(0.1, 1.6, 0), 0.1)
  assert.ok(beside.x > 0.05 && Math.abs(beside.y) < 1e-6, "a point beside the line of sight is pushed straight away from it")
  assert.equal(handPush(new THREE.Vector3(0.7, 1.6, 0), 0.1).length(), 0, "past the rim (a tenth of six metres) nothing moves")
  assert.equal(handPush(new THREE.Vector3(0.1, 1.6, 9), 0.1).length(), 0, "nor behind the eye")
  assert.equal(handPush(new THREE.Vector3(0.1, 1.6, 0), 0).length(), 0, "what is not shy never moves")
  ride.pointerLive = false
  for (let frame = 120; frame < 360; frame++) moveHand(camera, ride, frame / 60, 1 / 60)
  assert.ok(handPush(new THREE.Vector3(0.1, 1.6, 0), 0.1).length() < 1e-3, "a finger has no place between touches: nothing parts")
  ride.click = [0, 0]
  moveHand(camera, ride, 6, 1 / 60)
  moveHand(camera, ride, 6.14, 1 / 60)
  const thrown = handPush(new THREE.Vector3(0.6, 1.6, 0), 0.1).x
  assert.ok(thrown > 0.3, "a click throws what is near it outward, further than the pointer parts it")
  moveHand(camera, ride, 6 + KNOCK + 0.01, 1 / 60)
  assert.equal(handPush(new THREE.Vector3(0.6, 1.6, 0), 0.1).length(), 0, "and it is back where it was once the push has died away")
  moveHand(camera, ride, 9, 1 / 60)
  assert.ok(HAND.knockAge.value > 2, "one click is one knock: it is not taken up again")
  ride.still = true
  ride.click = [0.2, 0]
  moveHand(camera, ride, 10, 1 / 60)
  assert.ok(HAND.knockAge.value > 2, "reduced motion: no knock")
})

test("a spring goes past its mark, comes back and comes to rest", () => {
  const state = { x: 0, v: 0 }
  let most = 0
  for (let step = 0; step < 240; step++) most = Math.max(most, springStep(state, 1, 1 / 60, 170, 14))
  assert.ok(most > 1.02 && most < 1.4, "it swings a little past")
  assert.ok(atRest(state, 1), "and is put to rest on its mark, so nothing keeps the scene drawing")
  const slow = { x: 0, v: 0 }
  springStep(slow, 1, 5)
  assert.ok(Number.isFinite(slow.x) && Math.abs(slow.x) < 3, "a long gap between two pictures does not throw it")
  const knocked = { x: 0, v: 3 }
  springStep(knocked, 0, 1 / 60)
  assert.ok(knocked.x > 0, "a knock is a push: it moves off its mark")
  const eased = poseTrack([[0, { open: 0 }], [1, { open: 1 }, "spring"]])
  assert.ok(eased(0.4).open > 1.04 && Math.abs(eased(1).open - 1) < 1e-9 && eased(0).open === 0, "a stop come to on a spring goes past it and ends on it")
})

test("a thing on a table is framed into its box, not the ground under it", () => {
  // A speaker 0.2 m tall on a deck 0.8 m up, framed into the right half of a 1280 by 800 window.
  const camera = new THREE.PerspectiveCamera(50, 1280 / 800, 0.05, 100)
  camera.position.set(0.4, 1.4, 2)
  const stand = { foot: [0, 0.8, 0], height: 0.2, width: 0.12 }
  const box = [700, 200, 1180, 600]
  camera.fov = frameStand(camera, stand, box, 1280, 800)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const toPx = (y) => (1 - new THREE.Vector3(0, y, 0).project(camera).y) * 400
  const [top, bottom] = [toPx(1.0), toPx(0.8)]
  assert.ok(top >= 199 && bottom <= 601, `inside its box: ${top.toFixed(1)} to ${bottom.toFixed(1)}`)
  assert.ok(Math.abs((top + bottom) / 2 - 400) < 2, "centred in it")
})

test("a window squarer than a laptop's sees as far to either side as one does", () => {
  const across = (width, height) => widen(width, height) * (width / height)
  assert.equal(widen(1600, 900), 1)
  assert.equal(widen(1366, 650), 1)
  assert.ok(Math.abs(across(1024, 768) - 1.7) < 1e-9 && Math.abs(across(1180, 820) - 1.7) < 1e-9)
  assert.equal(widen(390, 844), 1, "a phone has a rail of its own")
})

test("the scene is drawn sixty times a second while anyone is at it, thirty left alone, and held when left", () => {
  const ride = getRide()
  setFlags({ lite: false, still: false })
  setTarget(0)
  ride.t = 0
  ride.speed = 0
  const now = performance.now() + 60000
  const calm = drawGap(now, { busy: false, focused: true, seen: now - 1000 })
  assert.ok(Math.abs(calm - 1000 / 60) < 1e-9 && atPace(calm))
  assert.equal(drawGap(now, { busy: true, focused: true, seen: now }), 0)
  const alone = drawGap(now + 30000, { busy: false, focused: true, seen: now })
  assert.ok(Math.abs(alone - 1000 / 30) < 1e-9 && !holdsStill(alone))
  assert.ok(Math.abs(drawGap(now + 5000, { busy: false, focused: false, seen: now + 4000 }) - 1000 / 30) < 1e-9, "out of focus: thirty at once")
  assert.ok(holdsStill(drawGap(now + 400000, { busy: false, focused: false, seen: now })), "out of focus for minutes: held")
  // On the move it is sixty, whatever the focus.
  ride.target = 1
  assert.ok(atPace(drawGap(now + 400000, { busy: false, focused: false, seen: now })))
  ride.target = 0
})

test("the ride comes to rest on its mark, to the last digit", () => {
  const ride = getRide()
  setFlags({ still: false })
  setJourney(null)
  ride.t = 0
  ride.speed = 0
  setTarget(1.7123)
  for (let frame = 0; frame < 240; frame++) stepRide(1 / 60, false)
  assert.equal(ride.t, ride.target)
  assert.equal(ride.speed, 0)
  setTarget(0)
})

test("a plant far off keeps fewer leaves, from all round it, and none of it is lost", () => {
  for (const [name, plant] of Object.entries({ tree: tree({ leaves: 900 }), pine: pine({ needles: true }), bush: bush(), grass: grass() })) {
    const places = ({ attributes: { position } }) => Array.from({ length: position.count }, (_, index) => [position.getX(index), position.getY(index), position.getZ(index)].map((value) => value.toFixed(5)).join()).sort()
    const was = places(plant)
    const leaves = leavesOf(plant)
    const { gone } = leaves
    assert.deepEqual(places(plant), was, `${name}: the same points in another order`)
    assert.ok(gone.every((value, index) => !index || value <= gone[index - 1]), `${name}: what stays longest comes first`)
    assert.equal(wanted(leaves, 0), gone.length, `${name}: all of it close to`)
    const { min, max } = plant.boundingBox
    // As it is seen five hundred dots tall, and sixteen.
    const [near, far] = [500, 16].map((dots) => wanted(leaves, (max.y - min.y) / dots))
    assert.ok(near > gone.length * 0.6 && far < gone.length * 0.6, `${name}: fewer of them far off (${near}, ${far} of ${gone.length})`)
    assert.ok(wanted(leaves, 1000) > gone.length * 0.05, `${name}: and never nothing`)
    // (A pine's boughs are of every size, and each size goes by itself.)
    if (name !== "pine") assert.ok(wanted(leaves, 0, 2.5) < gone.length * 0.8, `${name}: fewer in a mirror and in the shadows`)
    // The leaves that stay stand all round it.
    const middle = (faces) => ["x", "z"].map((axis, k) => {
      let sum = 0
      for (let corner = 0; corner < faces * 3; corner++) sum += plant.attributes.aLeaf.getComponent(corner, k * 2)
      return sum / faces / 3
    })
    const [all, kept] = [middle(gone.length), middle(far)]
    assert.ok(Math.hypot(all[0] - kept[0], all[1] - kept[1]) < 0.1 * Math.max(max.x - min.x, max.z - min.z), `${name}: from all round`)
  }
})

test("reduced motion holds each reading beat and cuts both ways on the next draw", () => {
  const options = { busy: false, focused: true, seen: performance.now() }
  const gap = () => drawGap(performance.now(), options)
  const ride = getRide()
  setJourney({ world: (t) => t + 4 })
  setFlags({ still: true })
  setTarget(0.1)
  assert.equal(gap(), 0)
  stepRide(0, false)
  assert.equal(ride.t, 0, "the opening keeps the view the page opens on")
  setTarget(0.95)
  assert.ok(holdsStill(gap()))
  assert.equal(ride.target, 0.95)
  for (const target of [3.999, 0.02, 2.1]) {
    setTarget(target)
    assert.equal(gap(), 0)
    stepRide(0, true)
    assert.equal(ride.t, Math.floor(target) && Math.floor(target) + 0.5)
    assert.equal(ride.world, ride.t + 4)
    assert.equal(ride.speed, 0)
    assert.ok(holdsStill(gap()))
  }
  stirScene()
  assert.equal(gap(), 0, "a thing chosen or dragged is drawn at once")
  stepRide(0, true)
  assert.ok(holdsStill(gap()))
  setFlags({ still: false })
  assert.equal(gap(), 0)
  stepRide(1 / 60, true)
  assert.ok(ride.t > ride.target && ride.t < 2.5)
  setJourney(null)
})

test("a picture falls on a whole number of the display's frames, or is due by the time gone", () => {
  assert.equal(drawEvery(1000 / 60, 1000 / 180), 3)
  assert.equal(drawEvery(1000 / 60, 1000 / 144), 2)
  assert.equal(drawEvery(1000 / 60, 1000 / 60), 1)
  assert.ok(Math.abs(paceOf(1000 / 240) - 1000 / 60) < 1e-9)
  assert.ok(drawDue(3, 0, 1000 / 60, 1000 / 180), "by count")
  assert.ok(!drawDue(2, 11, 1000 / 60, 1000 / 180))
  assert.ok(drawDue(1, 16, 1000 / 60, 1000 / 180), "by time, where the frames do not all come")
})

test("the display's pace is the least gap seen, and a slow machine is given less and then more", () => {
  const seen = newFrames()
  let period = 0
  for (const gap of [4.2, 4.1, 9, 4.2, 12, 4.15]) period = framePeriod(seen, gap, false)
  assert.ok(Math.abs(period - 4.1) < 1e-9)
  const watch = { dpr: 1.5, top: 1.5, light: false, calm: 0, hold: 4, tried: false }
  fitMachine(watch, 1 / 25, 1 / 60, false)
  assert.ok(watch.light, "the lighter picture first")
  assert.equal(watch.dpr, 1.5, "and the canvas kept")
})

test("a display held to thirty a second is not taken for a slow machine", () => {
  const watch = { dpr: 1.5, top: 1.5, light: false, calm: 0, hold: 4, tried: false }
  for (let second = 0; second < 6; second++) fitMachine(watch, 1 / 30, 1 / 30, second % 2 === 0)
  assert.ok(!watch.light, "the full picture kept")
  assert.equal(watch.dpr, 1.5, "and the canvas")
  // Slower than its own pace is slow, at thirty as at sixty.
  fitMachine(watch, 1 / 18, 1 / 30, false)
  assert.ok(watch.light, "a machine that cannot keep thirty is given less")
})

test("nothing the owner ruled out appears in the site's words", async () => {
  const data = await import("../../data/site.js")
  // The words of each page, where the site keeps them in one file (routes/copy.js).
  const copy = await import("./routes/copy.js").catch(() => ({}))
  const words = []
  const walk = (value) => {
    if (typeof value === "string") words.push(value)
    else if (value && typeof value === "object") Object.values(value).forEach(walk)
  }
  walk([copy, data.site, data.navigation, journeys.map((journey) => [journey.chapters, journey.cueText, (journey.labels || []).map((label) => [label.title, label.detail])]), (world.ASSETS || []).map((asset) => asset.text), (world.MOVING || []).map((part) => (part.text || []).map((line) => line.text))])
  // A phrase counts where it stands as whole words: "from" is not found in "fromage".
  const inWord = (letter) => letter !== undefined && /[\p{L}\p{N}]/u.test(letter)
  const has = (text, phrase) => {
    const [all, want] = [text.toLowerCase(), phrase.toLowerCase()]
    for (let at = all.indexOf(want); at >= 0; at = all.indexOf(want, at + 1)) if (!inWord(all[at - 1]) && !inWord(all[at + want.length])) return true
    return false
  }
  for (const phrase of data.NEVER || []) {
    const found = words.find((text) => has(text, phrase))
    assert.ok(!found, `"${phrase}" must not appear, and does in: ${found}`)
  }
})

test("a file in public/ takes the site's base path, and any other address is left alone", async () => {
  const { asset } = await import("./asset.js")
  assert.equal(asset("/film/0001.webp"), "/film/0001.webp")
  process.env.NEXT_PUBLIC_BASE_PATH = "/name"
  assert.equal(asset("/film/0001.webp"), "/name/film/0001.webp")
  for (const other of ["https://example.com/a.png", "//cdn.example.com/a.png", "blob:abc", "data:image/png;base64,AA", undefined]) assert.equal(asset(other), other)
  delete process.env.NEXT_PUBLIC_BASE_PATH
})

test("no style sheet names a file in public/", () => {
  // Nothing puts the site's base path before an address in a style sheet, so the file would not be found on a
  // site served under one. Name it in the component, `style={{ "--picture": `url("${asset("/a.webp")}")` }}`.
  const root = new URL("../../", import.meta.url)
  for (const folder of ["app/", "components/"]) {
    for (const name of readdirSync(new URL(folder, root), { recursive: true }).filter((name) => name.endsWith(".css"))) {
      const found = readFileSync(new URL(folder + name.replaceAll("\\", "/"), root), "utf8").match(/url\(\s*["']?\/[^/][^)]*\)/)
      assert.equal(found, null, `${folder}${name}: ${found?.[0]}`)
    }
  }
})

test("every page brings its style sheets in one order, the site's own after the engine's", () => {
  // A production build puts the sheets of all the pages into shared files. Where two pages ask for two of them
  // in opposite orders it settles on one by itself, and the site's own rules can come before the engine's and
  // lose: on the built site alone, never under `npm run dev`. The kits' sheets are asked for in kits.js and the
  // engine's in JourneyShell.js, and nowhere else.
  const root = new URL("../../", import.meta.url)
  const read = (url) => {
    try {
      return readFileSync(url, "utf8")
    } catch {
      return null
    }
  }
  const find = (from, name) => {
    const base = name.startsWith("@/") ? new URL(name.slice(2), root) : name.startsWith(".") ? new URL(name, from) : null
    return base && ["", ".js", ".jsx", ".ts", ".tsx", "/index.js"].map((end) => new URL(base.href + end)).find((url) => read(url) !== null)
  }
  // The sheets one file brings, in the order of its imports and theirs. What it asks for with import() comes later,
  // as a list of its own.
  const later = new Set()
  const sheets = (url, seen = new Set()) => {
    if (seen.has(url.href)) return []
    seen.add(url.href)
    if (url.href.endsWith(".css")) return [url.href]
    const source = read(url)
    const asked = (words) => [...source.matchAll(words)].map(([, name]) => find(url, name)).filter(Boolean)
    for (const to of asked(/\bimport\(\s*["']([^"']+)["']/g)) later.add(to.href)
    return asked(/^(?:import|export)\b[^"'`;]*["']([^"']+)["']/gm).flatMap((to) => sheets(to, seen))
  }
  const pages = readdirSync(new URL("app/", root), { recursive: true })
    .map((name) => name.replaceAll("\\", "/"))
    .filter((name) => /(^|\/)(layout|template|page|not-found|error|loading|default)\.(js|jsx|ts|tsx)$/.test(name))
    .map((name) => new URL(`app/${name}`, root).href)
  const short = (href) => decodeURI(href.slice(root.href.length))
  const order = new Map() // "a then b": the file that brings them so
  for (const page of pages) {
    const list = sheets(new URL(page)).map(short)
    list.forEach((a, at) => list.slice(at + 1).forEach((b) => order.set(`${a} then ${b}`, short(page))))
    for (const other of later) if (!pages.includes(other)) pages.push(other)
  }
  for (const [pair, page] of order) {
    const [a, b] = pair.split(" then ")
    const other = order.get(`${b} then ${a}`)
    if (other) assert.fail(`${page} brings ${pair}, and ${other} the other way round`)
  }
  const engine = short(new URL("journey.css", import.meta.url).href)
  assert.ok(!order.has(`app/site.css then ${engine}`), `${order.get(`app/site.css then ${engine}`)} asks for app/site.css before the engine's own sheet`)
})

test("the page and its style agree on which windows are laid out as a phone's", () => {
  // `docked()` in JourneyPage.js places the words that journey.css stands at the foot.
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8")
  const asked = read("./JourneyPage.js").match(/docked = \(\) => window\.matchMedia\("([^"]+)"\)/)?.[1]
  assert.ok(asked, "JourneyPage.js no longer has docked()")
  assert.ok(read("./journey.css").includes(`@media ${asked} {`), `journey.css has no rules for ${asked}`)
})

test("an address that is not there has a page of the site's own, with a way back", async () => {
  const page = readFileSync(new URL("../../app/not-found.js", import.meta.url), "utf8")
  if (!page.includes("journey/Lost")) return // (one made for this site alone)
  const { LOST_COPY = {} } = await import("./routes/copy.js")
  const { title, line, lede, words, action } = LOST_COPY
  assert.ok((title || line)?.length && (lede || words), "LOST_COPY says that there is no such page")
  assert.ok(action?.[0] && action[1]?.startsWith("/"), "LOST_COPY.action leads back into the site")
})

test("a page has a title in words, however its heading is set", async () => {
  const { createPageMetadata } = await import("../../data/site.js")
  const titled = (title) => createPageMetadata({ title, path: "/about" })
  assert.equal(titled(["Hung up", "to dry"]).title, "Hung up to dry")
  assert.equal(titled("A tooth for\nevery link").openGraph.title, "A tooth for every link")
  assert.throws(() => titled(undefined), /no title/)
})

test("a journey's poster is a picture the site has", () => {
  // The still shown where WebGL cannot run (`poster`; `scripts/shoot.cjs --poster` takes it).
  for (const journey of journeys.filter((item) => item.poster)) {
    assert.match(journey.poster, /^\/.+\.(jpe?g|png|webp|avif)$/, `${journey.id}: its poster is a picture in public/, named from the site's root`)
    assert.doesNotThrow(() => readFileSync(new URL(`../../public${journey.poster}`, import.meta.url)), `${journey.id}: public${journey.poster} is not there`)
  }
})
