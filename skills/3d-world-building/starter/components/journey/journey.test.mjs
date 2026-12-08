// Run with `npm test` (node --test): no browser. These hold the form of every journey, the
// world's geometry, the theme's legibility and the rules for how often the scene is drawn, and
// that nothing listed in NEVER (data/site.js) is in the site's words. Add the site's own guards
// here too.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import test from "node:test"

import { pacePath, samplePath } from "./path.js"
import { atPace, drawDue, drawEvery, drawGap, fitMachine, framePeriod, getRide, holdsStill, newFrames, paceOf, setFlags, setJourney, setTarget, stepRide } from "./store.js"
import * as THREE from "three"
import { DEFAULT_THEME, THEMES, button, contrast, onAccent, themeCss } from "./theme.js"
import { beamGeometry } from "./world/beam.js"
import { HAND, KNOCK, handPush, moveHand } from "./world/hand.js"
import { createBuilder } from "./world/build.js"
import { place } from "./world/place.js"
import { applyPose, checkTrack, poseTrack } from "./world/pose.js"
import { atRest, springStep } from "./spring.js"
import { frameStand } from "./standView.js"
import { SHADE, bakeShade, setShade } from "./world/shade.js"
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
  // A world may be photographs in depth or a cloud of points alone (the depth and particles kits).
  assert.ok(world.TERRAIN || world.BUILT || world.DEPTHS?.length || world.PARTICLES?.length, "the world has ground, something built, a photograph in depth or a cloud")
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
    assert.ok(contrast(theme.ink, theme.paper) >= 7, `${id}: copy reads on a light panel`)
    assert.ok(contrast(theme.paper, theme.night) >= 7, `${id}: copy reads on the page's own background`)
    assert.ok(["matte", "faceted", "toon"].includes(theme.style), `${id}: names a style the scene has`)
    assert.ok(theme.light.length >= 1 && theme.light.every(([u, look], index) => u >= 0 && u <= 1 && (!index || u > theme.light[index - 1][0]) && look.skyTop && look.ui !== undefined), `${id}: its light is a run of looks`)
    assert.ok(!themeCss(theme).includes("undefined") && !themeCss(theme).includes("NaN"), `${id}: every variable has a value`)
  }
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

test("a journey's poster is a picture the site has", () => {
  // The still shown where WebGL cannot run (`poster`; `scripts/shoot.cjs --poster` takes it).
  for (const journey of journeys.filter((item) => item.poster)) {
    assert.match(journey.poster, /^\/.+\.(jpe?g|png|webp|avif)$/, `${journey.id}: its poster is a picture in public/, named from the site's root`)
    assert.doesNotThrow(() => readFileSync(new URL(`../../public${journey.poster}`, import.meta.url)), `${journey.id}: public${journey.poster} is not there`)
  }
})
