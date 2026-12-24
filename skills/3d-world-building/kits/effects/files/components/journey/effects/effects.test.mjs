// The effects kit's tests: what is pure in it. Run by `npm test` (node --test) with the site's own.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import test from "node:test"

import { samplePath } from "../path.js"
import { takenHref } from "../passage/clicks.js"
import { dolly, sizeOnScreen } from "./dolly.js"
import { DROPS, RIPPLE, canvasBox, coverCrop, leanToward, lensOpen, lensRadius, lensStep, nextDrop, rippling, showing, wiped } from "./figures.js"
import { ARRIVALS, LINES, insetAt, overAfter, wordSize } from "../arrival/arrive.js"
import { lensAt, lensOn } from "../world/focus.js"
import { tiltOf } from "./tilts.js"

const near = (a, b, within = 1e-9) => Math.abs(a - b) <= within

test("a figure's box lies in the canvas where it lies on the page", () => {
  // The whole window is the canvas: its top left corner is (-1, 1), its far corner (1, -1).
  assert.deepEqual(canvasBox({ left: 0, top: 0, width: 1280, height: 720 }, 1280, 720), [-1, 1, 2, 2])
  const [x, y, w, h] = canvasBox({ left: 640, top: 180, width: 320, height: 360 }, 1280, 720)
  assert.ok(near(x, 0) && near(y, 0.5) && near(w, 0.5) && near(h, 1))
  assert.equal(showing({ left: 0, top: 0, width: 100, height: 100 }, 1280, 720), 1)
  assert.equal(showing({ left: 0, top: 670, width: 100, height: 100 }, 1280, 720), 0.5)
  assert.equal(showing({ left: 0, top: 800, width: 100, height: 100 }, 1280, 720), 0)
})

test("the scene shows the part of the image the page shows", () => {
  // A square image in a tall box is cut at the sides, a wide one in a square box too.
  assert.deepEqual(coverCrop(1000, 1000, 400, 800), [250, 0, 500, 1000])
  assert.deepEqual(coverCrop(1600, 900, 300, 300), [350, 0, 900, 900])
  // The same shape is not cut at all.
  assert.deepEqual(coverCrop(800, 1000, 400, 500), [0, 0, 800, 1000])
})

test("ripples and the lean come to rest", () => {
  assert.equal(nextDrop(DROPS), 0)
  const drops = [[10, 10, 1, 1]]
  assert.ok(rippling(drops, 1 + RIPPLE / 2))
  assert.ok(!rippling(drops, 1 + RIPPLE + 0.01), "flat once its drops have run")
  assert.ok(!rippling([[0, 0, 0, 0]], 0.1), "an empty place in the ring is no drop")
  assert.equal(wiped(-1), 0)
  assert.equal(wiped(5), 1)
  // A scroll leans the picture; once the scroll stops, the lean dies away to nothing, not to a hair.
  let lean = 0
  for (let frame = 0; frame < 30; frame++) lean = leanToward(lean, 2000, 1 / 60)
  assert.ok(lean > 0.5 && lean <= 1)
  let frames = 0
  while (lean !== 0 && frames < 600) {
    lean = leanToward(lean, 0, 1 / 60)
    frames++
  }
  assert.equal(lean, 0, "the lean comes to rest")
  assert.ok(frames < 60, "within a second")
  // A held picture (delta 0) moves nothing.
  assert.equal(leanToward(0.4, 0, 0), 0.4)
})

test("a picture's lens is sized to the picture, opens past its size and shuts to nothing", () => {
  // A fixed share of the shorter side, unless the page asks; never more than 0.45 of it.
  assert.ok(near(lensRadius(400, 500), 112, 1e-9))
  assert.ok(near(lensRadius(500, 400), 112, 1e-9))
  assert.equal(lensRadius(400, 500, 150), 150)
  assert.ok(near(lensRadius(400, 500, 300), 180, 1e-9))
  assert.ok(near(lensRadius(400, 500, NaN), 112, 1e-9), "no `lens` on the figure is the default")
  const lens = { x: 0, v: 0 }
  assert.ok(!lensOpen(lens))
  let most = 0
  for (let frame = 0; frame < 60; frame++) most = Math.max(most, lensStep(lens, 112, 1 / 60))
  assert.ok(lensOpen(lens))
  assert.ok(most > 112 && most < 112 * 1.2, "it opens a touch past its size")
  let frames = 0
  while (lensOpen(lens) && frames < 600) {
    lensStep(lens, 0, 1 / 60)
    frames++
  }
  assert.ok(frames < 30, "shut within half a second")
  // And it comes to rest, so nothing keeps the scene drawing for it.
  for (let frame = 0; frame < 120; frame++) lensStep(lens, 0, 1 / 60)
  assert.deepEqual(lens, { x: 0, v: 0 })
})

test("a card leans toward the pointer, by its most at a corner", () => {
  const rect = { left: 100, top: 50, width: 200, height: 100 }
  assert.deepEqual(tiltOf(rect, 200, 100, 7), { x: 0, y: 0, sx: 50, sy: 50 })
  // The top right corner: its top tips away (positive about X), its right turns away (positive about Y).
  assert.deepEqual(tiltOf(rect, 300, 50, 7), { x: 7, y: 7, sx: 100, sy: 0 })
  assert.deepEqual(tiltOf(rect, 100, 150, 7), { x: -7, y: -7, sx: 0, sy: 100 })
  // Past the card is the same as at its edge.
  assert.deepEqual(tiltOf(rect, 900, -400, 7), { x: 7, y: 7, sx: 100, sy: 0 })
  const half = tiltOf(rect, 250, 125, 10)
  assert.ok(near(half.y, 5) && near(half.x, -5) && near(half.sx, 75) && near(half.sy, 75))
})

test("every way a block can open is drawn shut until it is shown", () => {
  const css = readFileSync(new URL("./effects.css", import.meta.url), "utf8")
  for (const by of ["wipe", "iris", "blinds", "rise", "curtain"]) {
    assert.ok(css.includes(`[data-journey-reveal="${by}"][data-armed] {`), `${by}: shut while armed`)
    assert.ok(css.includes(`[data-journey-reveal="${by}"][data-armed][data-shown] {`), `${by}: open once shown`)
  }
  // A block shut by its own clip is never "in view" to an IntersectionObserver: it is measured.
  assert.ok(!readFileSync(new URL("./Reveal.js", import.meta.url), "utf8").includes("new IntersectionObserver"))
})

test("the lens holds its stops and pulls focus evenly between them", () => {
  const lens = { focus: [[1, 2], [2, 8]], blur: [[0, 0], [1, 0.6]] }
  assert.deepEqual(lensAt(lens, 0.5), { focus: 2, blur: 0.3 })
  assert.equal(lensAt(lens, 1).focus, 2)
  assert.equal(lensAt(lens, 2).focus, 8)
  assert.equal(lensAt(lens, 3).focus, 8)
  // Half way through the pull it is half way in dioptres: 1 / ((1/2 + 1/8) / 2) = 3.2 m.
  assert.ok(near(lensAt(lens, 1.5).focus, 3.2, 1e-9))
  // A point is measured from where the camera stands.
  assert.equal(lensAt({ focus: [[0, [1, 2, 3]]], blur: [[0, 1]] }, 0, () => 7).focus, 7)
  // No lens, no pass; and none on a weak machine or for reduced motion.
  assert.deepEqual(lensAt(undefined, 2), { focus: 10, blur: 0 })
  assert.ok(lensOn(0.5, {}))
  assert.ok(!lensOn(0, {}))
  for (const flag of ["lite", "light", "still"]) assert.ok(!lensOn(0.5, { [flag]: true }), `no pass when ${flag}`)
})

test("a dolly zoom keeps its subject the same size, and in the same place, the whole way", () => {
  const pos = [0, 0, 0]
  const look = [0, 0, 0]
  // Straight at the subject, and with the subject off to one side of a view down a hall.
  for (const [subject, toward] of [[[0, 1.4, 0], undefined], [[1.2, 1.5, 1], [0, 1.5, -10]]]) {
    const from = [0, 1.6, 7.4]
    const keys = dolly(1, 2, from, subject, 28, 70, toward)
    assert.equal(keys[0].fov, 28)
    assert.equal(keys[keys.length - 1].fov, 70)
    keys.forEach((key, index) => index && assert.ok(key.t > keys[index - 1].t, "keys run forward"))
    // Played through the rail's own spline, the subject's size and place hold within a percent
    // and a half.
    const rail = [{ t: 0, pos: from, look: keys[0].look, fov: 28 }, ...keys, { t: 3, pos: keys[keys.length - 1].pos, look: keys[0].look, fov: 70 }]
    const seen = (t) => {
      const fov = samplePath(rail, t, pos, look)
      const view = look.map((value, axis) => value - pos[axis])
      const reach = Math.hypot(...view)
      const ahead = view.map((value) => value / reach)
      const depth = ahead.reduce((sum, value, axis) => sum + value * (subject[axis] - pos[axis]), 0)
      const side = Math.hypot(...subject.map((value, axis) => value - pos[axis] - ahead[axis] * depth))
      return [sizeOnScreen(depth, fov), side * sizeOnScreen(depth, fov)]
    }
    const [size0, place0] = seen(1)
    for (let step = 0; step <= 200; step++) {
      const t = 1 + step / 200
      const [size, place] = seen(t)
      assert.ok(Math.abs(size / size0 - 1) < 0.015, `the size holds at ${t.toFixed(3)} (${(size / size0).toFixed(4)})`)
      assert.ok(Math.abs(place - place0) < 0.01, `the place holds at ${t.toFixed(3)}`)
    }
    // And the room behind did change: the camera came in.
    assert.ok(Math.hypot(...keys[keys.length - 1].pos.map((value, axis) => value - from[axis])) > 3)
  }
  assert.throws(() => dolly(0, 1, [0, 0, 10], [0, 0, 0], 20, 80, [0, 0, 8]), /passes|pass/)
})

test("a change of page takes only a plain click to another page of the site", () => {
  const here = { href: "https://example.com/", origin: "https://example.com", pathname: "/", search: "" }
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false }
  assert.equal(takenHref(click, { href: "/about" }, here), "/about")
  assert.equal(takenHref(click, { href: "https://example.com/about?x=1" }, here), "/about?x=1")
  for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) assert.equal(takenHref({ ...click, [key]: true }, { href: "/about" }, here), null, key)
  assert.equal(takenHref({ ...click, button: 1 }, { href: "/about" }, here), null, "the middle button")
  assert.equal(takenHref({ ...click, defaultPrevented: true }, { href: "/about" }, here), null, "already handled")
  assert.equal(takenHref(click, { href: "/about", target: "_blank" }, here), null, "a new tab")
  assert.equal(takenHref(click, { href: "/about", target: "_self" }, here), "/about")
  assert.equal(takenHref(click, { href: "/brochure.pdf", download: true }, here), null, "a download")
  assert.equal(takenHref(click, { href: "https://elsewhere.org/" }, here), null, "off the site")
  assert.equal(takenHref(click, { href: "#works" }, here), null, "a hash")
  assert.equal(takenHref(click, { href: "/about#team" }, here), null, "a hash on another page")
  assert.equal(takenHref(click, { href: "/" }, here), null, "this page")
  assert.equal(takenHref(click, { href: "mailto:someone@example.com" }, here), null, "mail")
  assert.equal(takenHref(click, null, here), null, "not a link")
  // Served under a sub-path: the router adds it, so what it is given is without.
  const under = { href: "https://example.com/name/", origin: "https://example.com", pathname: "/name/", search: "" }
  assert.equal(takenHref(click, { href: "/name/about/" }, under, "/name"), "/about/")
  assert.equal(takenHref(click, { href: "/name" }, { ...under, pathname: "/name/about/" }, "/name"), "/", "its own first page")
  assert.equal(takenHref(click, { href: "/" }, under, "/name"), null, "the site above it")
  assert.equal(takenHref(click, { href: "/names/about" }, under, "/name"), null, "another site beside it")
})

test("every journey's lens and leave are well formed", async () => {
  const folder = new URL("../journeys/", import.meta.url)
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
    const { JOURNEYS = [] } = await import(new URL(file, folder))
    for (const journey of JOURNEYS) {
      const last = journey.beats.length
      if (journey.lens) {
        for (const name of ["focus", "blur"]) {
          const stops = journey.lens[name] || []
          stops.forEach(([t, value], index) => {
            assert.ok(t >= 0 && t <= last && (!index || t > stops[index - 1][0]), `${journey.id}: lens ${name} stops run forward on the timeline`)
            if (name === "blur") assert.ok(value >= 0 && value <= 1, `${journey.id}: blur is 0 to 1`)
            else assert.ok(typeof value === "number" ? value > 0 : value.length === 3 && value.every(Number.isFinite), `${journey.id}: focus is metres or a point`)
          })
        }
      }
      if (journey.leave) {
        assert.ok(["wipe", "iris", "push", "rift", "dots"].includes(journey.leave.by), `${journey.id}: leaves by wipe, iris, push, rift or dots`)
        if (["iris", "push"].includes(journey.leave.by)) assert.ok(journey.leave.toward?.length === 3 && journey.leave.toward.every(Number.isFinite), `${journey.id}: a ${journey.leave.by} goes toward a point`)
      }
      if (journey.arrive) {
        assert.ok(ARRIVALS[journey.arrive.by], `${journey.id}: arrives by ${Object.keys(ARRIVALS).join(", ")}`)
        for (const from of [journey.arrive.from, journey.arrive.portrait]) {
          assert.ok(!from || (from.length === 2 && from.every((part) => part >= 0 && part <= 1)), `${journey.id}: an arrival opens from a point of the window, [0..1, 0..1]`)
        }
        assert.ok(journey.arrive.word === undefined || (typeof journey.arrive.word === "string" && journey.arrive.word.trim()), `${journey.id}: an arrival's word is a word`)
      }
      ;(journey.inset || []).forEach(([t, share], index) => {
        assert.ok(t >= 0 && t <= last && (!index || t > journey.inset[index - 1][0]), `${journey.id}: inset stops run forward on the timeline`)
        assert.ok(share >= 0 && share <= 0.2, `${journey.id}: the scene is drawn in by 0 to 0.2 of the window's shorter side`)
      })
    }
  }
})

test("an arrival outlasts its opening and the hero's lines, and every way of arriving is drawn", () => {
  const css = readFileSync(new URL("../arrival/arrival.css", import.meta.url), "utf8")
  for (const [by, { lead, open }] of Object.entries(ARRIVALS)) {
    assert.ok(css.includes(`.journey-arrival--${by}`), `${by}: arrival.css draws it`)
    assert.ok(overAfter(by) >= open && overAfter(by) >= lead + (LINES.count - 1) * LINES.gap + LINES.takes, `${by}: the sheet goes only once all of it is done`)
  }
})

test("an arrival's word fits the picture it is set across, whatever its length", () => {
  for (let letters = 1; letters <= 40; letters++) {
    const { size, length } = wordSize("M".repeat(letters))
    assert.ok(size > 0 && size <= 450 && length <= 1400, `${letters} letters: ${size}px, ${length} wide`)
  }
  assert.ok(wordSize("NEAP").size > wordSize("WRENFOLD TEA").size, "a short word is set larger than a long one")
})

test("the scene's inset is read off its stops, eased, and never more than a fifth", () => {
  assert.equal(insetAt(undefined, 1), 0)
  const stops = [[0, 0], [1, 0.05], [2, 0.6]]
  assert.equal(insetAt(stops, -1), 0)
  assert.ok(near(insetAt(stops, 0.5), 0.025))
  assert.equal(insetAt(stops, 1), 0.05)
  assert.equal(insetAt(stops, 9), 0.2)
})
