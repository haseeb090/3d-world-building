// Run with `npm test` (node --test): no browser. These hold the form of every journey, the
// world's geometry, the theme's legibility and the rules for how often the scene is drawn. Add
// the site's own guards here too: words that must not appear in the copy, claims it must not make.
import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import test from "node:test"

import { pacePath, samplePath } from "./path.js"
import { atPace, drawDue, drawEvery, drawGap, fitMachine, framePeriod, getRide, holdsStill, newFrames, paceOf, setFlags, setJourney, setTarget, stepRide } from "./store.js"
import * as THREE from "three"
import { DEFAULT_THEME, THEMES, button, contrast, onAccent, themeCss } from "./theme.js"
import { place } from "./world/place.js"
import { frameStand } from "./standView.js"
import * as world from "./world/world.js"

const journeys = []
for (const file of readdirSync(new URL("./journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js")) {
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
  assert.ok(world.TERRAIN || world.BUILT, "the world has ground or something built")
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
  }
  for (const [index, sheet] of (world.WATER || []).entries()) {
    assert.ok(sheet.at.length === 3 && sheet.size.length === 2, `water ${index}: a place and a size`)
    if (sheet.waves !== undefined) assert.ok(sheet.waves >= 0 && sheet.waves <= 3, `water ${index}: waves between still and open sea`)
  }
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
    assert.ok(contrast(theme.ink, theme.paper) >= 7, `${id}: copy reads on a light panel`)
    assert.ok(contrast(theme.paper, theme.night) >= 7, `${id}: copy reads on the page's own background`)
    assert.ok(["matte", "faceted", "toon"].includes(theme.style), `${id}: names a style the scene has`)
    assert.ok(theme.light.length >= 1 && theme.light.every(([u, look], index) => u >= 0 && u <= 1 && (!index || u > theme.light[index - 1][0]) && look.skyTop && look.ui !== undefined), `${id}: its light is a run of looks`)
    assert.ok(!themeCss(theme).includes("undefined") && !themeCss(theme).includes("NaN"), `${id}: every variable has a value`)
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

test("reduced motion holds each reading beat and cuts both ways on the next draw", () => {
  const options = { busy: false, focused: true, seen: performance.now() }
  const gap = () => drawGap(performance.now(), options)
  const ride = getRide()
  setJourney({ world: (t) => t + 4 })
  setFlags({ still: true })
  setTarget(0.1)
  assert.equal(gap(), 0)
  stepRide(0, false)
  assert.equal(ride.t, 0.5)
  setTarget(0.95)
  assert.ok(holdsStill(gap()))
  assert.equal(ride.target, 0.95)
  for (const target of [2.1, 3.999, 0.02]) {
    setTarget(target)
    assert.equal(gap(), 0)
    stepRide(0, true)
    assert.equal(ride.t, Math.floor(target) + 0.5)
    assert.equal(ride.world, ride.t + 4)
    assert.equal(ride.speed, 0)
    assert.ok(holdsStill(gap()))
  }
  setFlags({ still: false })
  assert.equal(gap(), 0)
  stepRide(1 / 60, true)
  assert.ok(ride.t > ride.target && ride.t < 0.5)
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
