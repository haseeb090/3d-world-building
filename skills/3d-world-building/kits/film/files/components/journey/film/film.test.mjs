// The film kit's own checks (node --test): no browser. Where the film stands along the ride, the
// order its frames are fetched in, which decoded frames are kept, how a frame is laid over the
// window, and that every journey with a film is well formed.
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import test from "node:test"

import { checkFilm, cover, cropAt, filmStep, fitTop, frameAt, frameCount, frameUrl, keepFor, letGo, nearest, nextFetch, onScreen, passOf, stopFrames } from "./frames.js"

const AT = [[0, 0], [0.7, 0], [1.3, 40], [1.85, 40], [2.3, 80], [2.85, 80], [3.3, 119], [4, 119]]

test("the film holds on a frame while the visitor reads and runs evenly between", () => {
  assert.equal(frameAt(AT, 0), 0)
  assert.equal(frameAt(AT, 0.5), 0, "held at the opening")
  assert.equal(frameAt(AT, 1), 20, "half way through the run, half way between the frames")
  assert.equal(frameAt(AT, 1.5), 40, "held at the second stop")
  assert.equal(frameAt(AT, 9), 119, "held after the last key")
  assert.equal(frameAt(AT, -1), 0)
  assert.deepEqual(stopFrames(AT, 4), [0, 40, 80, 119], "the frame at the middle of each beat, and the top")
  assert.equal(frameUrl("/film/home/{n}.webp", 7), "/film/home/0007.webp")
  assert.equal(frameUrl(["/a.webp", "/b.webp"], 1), "/b.webp")
})

test("frames are fetched stops first, then every 8th, 4th, 2nd and the rest, nearest the visitor first", () => {
  const stops = [0, 40]
  assert.deepEqual([0, 40, 16, 12, 6, 5].map((n) => passOf(n, stops)), [0, 0, 1, 2, 3, 4])
  const taken = new Set()
  const order = []
  for (let n = nextFetch(48, taken, 30, stops); n >= 0; n = nextFetch(48, taken, 30, stops)) {
    taken.add(n)
    order.push(n)
  }
  assert.equal(order.length, 48, "every frame, once")
  assert.deepEqual(order.slice(0, 2), [40, 0], "the stops, the nearer first")
  assert.deepEqual(order.slice(2, 6), [32, 24, 16, 8], "then every 8th, nearest first")
  assert.ok(order.indexOf(31) > order.indexOf(2), "a frame of the last pass after every frame of the one before it")
  const still = new Set()
  const shown = []
  for (let n = nextFetch(48, still, 30, stops, true); n >= 0; n = nextFetch(48, still, 30, stops, true)) {
    still.add(n)
    shown.push(n)
  }
  assert.deepEqual(shown, [40, 0], "reduced motion fetches the stops alone")
})

test("the decoded frames kept are the nearest, as many as a budget allows", () => {
  assert.equal(keepFor(1920, 1080), 24)
  assert.equal(keepFor(960, 540), 48)
  assert.equal(keepFor(3840, 2160), 8)
  assert.deepEqual(letGo([1, 2, 3], 2, 4), [], "under the budget, none")
  assert.deepEqual(letGo([0, 10, 20, 30, 40], 22, 3).sort((a, b) => a - b), [0, 40], "the furthest go")
  assert.equal(nearest([0, 10, 20], 14), 10)
  assert.equal(nearest([10, 20], 15, 1), 10, "a tie goes to the frame already passed")
  assert.equal(nearest([10, 20], 15, -1), 20)
  assert.equal(nearest([], 3), -1)
})

test("the film keeps its pace when the scroll runs ahead", () => {
  assert.equal(filmStep(0, 0.5, 1 / 60), 0.5, "a small step is taken whole")
  const step = filmStep(0, 40, 1 / 60, 40)
  assert.ok(step > 0.6 && step < 2, `held to about its pace: ${step.toFixed(2)} frames`)
  assert.ok(filmStep(0, 400, 1 / 60, 40) - 0 > 10, "and faster the further behind")
  assert.ok(filmStep(40, 0, 1 / 60, 40) < 40, "either way")
})

test("a frame is laid over the window as object-fit: cover lays it, and its points follow", () => {
  assert.deepEqual(cover([1920, 1080], [1280, 720]), [0, 0, 1280, 720], "the same shape: exactly")
  const [x, y, w, h] = cover([1920, 1080], [390, 844], [0.6, 0.5])
  assert.equal(h, 844, "a tall window: full height")
  assert.ok(Math.abs(w - 1500.44) < 0.01)
  assert.ok(Math.abs(x - (390 - w) * 0.6) < 1e-9 && y === 0, "the focus placed as object-position places it")
  const box = cover([1920, 1080], [1280, 720])
  assert.deepEqual(onScreen([0.5, 0.25], box), [640, 180])
  const crop = [0.4, 0, 0.7, 1]
  const tall = cover([600, 1080], [390, 844])
  const [u] = onScreen([0.55, 0.5], tall, crop)
  assert.ok(Math.abs(u - (tall[0] + 0.5 * tall[2])) < 1e-9, "a point of the full frame, on a portrait set cut from it")
})

test("a phone cut that follows its subject keeps a note on it", () => {
  // A cut 0.25 of the frame wide that pans with a subject from u 0.8 to 0.6 over frames 0 to 40,
  // then a cut to another shot at frame 41 (neighbouring keys: a jump).
  const crop = [[0, 0.675, 0, 0.925, 1], [40, 0.475, 0, 0.725, 1], [41, 0.1, 0, 0.35, 1]]
  assert.deepEqual(cropAt(crop, 0), [0.675, 0, 0.925, 1])
  assert.deepEqual(cropAt(crop, 20).map((x) => +x.toFixed(4)), [0.575, 0, 0.825, 1], "straight between keys")
  assert.deepEqual(cropAt(crop, 41), [0.1, 0, 0.35, 1], "a jump between neighbouring frames")
  assert.deepEqual(cropAt(crop, 99), [0.1, 0, 0.35, 1], "held after the last key")
  assert.deepEqual(cropAt([0.4, 0, 0.7, 1], 7), [0.4, 0, 0.7, 1], "one crop for every frame")
  // The subject at frame n stands at u = 0.8 - 0.005 n, in the middle of the cut: on a phone the
  // note's point is the middle of the screen at every frame of the shot.
  const box = cover([450, 1080], [390, 844])
  for (const n of [0, 13, 40]) {
    const [x] = onScreen([0.8 - 0.005 * n, 0.5], box, cropAt(crop, n))
    assert.ok(Math.abs(x - 195) < 1e-6, `frame ${n}: ${x}`)
  }
  // A short picture laid at the top of a phone, the rest left to the theme's night.
  assert.deepEqual(fitTop([720, 900], [390, 844]).map((x) => +x.toFixed(6)), [0, 0, 390, 487.5])
  assert.deepEqual(fitTop([720, 900], [390, 400]).map((x) => +x.toFixed(6)), [35, 0, 320, 400], "too tall for the window: as tall as it allows, centred")
  const journey = { id: "y", beats: [{ key: "a" }], film: { frames: "/f/{n}.webp", count: 10, size: [16, 9], poster: "/f/0000.webp", at: [[0, 0], [1, 9]], portrait: { frames: "/f/p/{n}.webp", size: [4, 5], crop: [[0, 0.1, 0, 0.5, 1], [9, 0.5, 0, 0.9, 1]], fit: "top", poster: "/f/p/0000.webp" } } }
  assert.deepEqual(checkFilm(journey), [], "a keyed crop and fit top are well formed")
})

test("a page's poster is the frame it opens on", () => {
  const journey = { id: "z", beats: [{ key: "a" }, { key: "b" }], film: { frames: "/f/{n}.webp", count: 200, size: [16, 9], poster: "/f/0000.webp", at: [[0, 90], [2, 199]] } }
  assert.match(checkFilm(journey).join(), /not the frame the page opens on \(90/)
  assert.deepEqual(checkFilm({ ...journey, film: { ...journey.film, poster: "/f/0090.webp" } }), [])
})

// Every journey of the site with a film.
const journeys = []
for (const file of readdirSync(new URL("../journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`../journeys/${file}`, import.meta.url))).JOURNEYS)
}

test("every film journey is well formed", () => {
  for (const journey of journeys.filter((entry) => entry.film)) {
    assert.deepEqual(checkFilm(journey), [])
    // A note is pinned to a point of one frame: it is shown while the film holds on it.
    for (const label of journey.labels || []) {
      const [from, to] = [frameAt(journey.film.at, label.from), frameAt(journey.film.at, label.to - 0.12)]
      assert.equal(Math.round(from), Math.round(to), `${journey.id}: note ${label.id} stands on one frame while it is shown`)
    }
    // Each stop (the middle of a beat) lands on a hold, so the visitor reads over a still frame.
    for (let beat = 0; beat < journey.beats.length; beat++) {
      const t = beat + 0.5
      assert.equal(frameAt(journey.film.at, t - 0.05), frameAt(journey.film.at, t + 0.05), `${journey.id}: the film holds at the middle of beat ${journey.beats[beat].key}`)
    }
  }
})

test("a film's frames and poster are in public/ where its addresses say", () => {
  // Checked where an address is the site's own ("/film/..."): the first and last frame of each
  // set, and the posters. A count that does not match the frames made shows here.
  const root = new URL("../../../public/", import.meta.url)
  for (const journey of journeys.filter((entry) => entry.film)) {
    const last = frameCount(journey.film) - 1
    for (const set of [journey.film, journey.film.portrait].filter(Boolean)) {
      const files = [set.frames, set.half].filter(Boolean).flatMap((frames) => [frameUrl(frames, 0), frameUrl(frames, last)])
      for (const address of [...files, set.poster].filter((file) => typeof file === "string" && file.startsWith("/"))) {
        assert.ok(existsSync(new URL("." + address, root)), `${journey.id}: public${address} is there`)
      }
      // film-frames.cjs writes film.json beside its posters, with the frame they were made from.
      if (typeof set.poster === "string" && set.poster.startsWith("/")) {
        const folder = set.poster.slice(0, set.poster.lastIndexOf("/"))
        for (const place of [folder, folder.slice(0, folder.lastIndexOf("/"))]) {
          const manifest = new URL("." + place + "/film.json", root)
          if (!existsSync(manifest)) continue
          const made = JSON.parse(readFileSync(manifest, "utf8"))
          if ((made.poster === set.poster || made.portrait?.poster === set.poster) && Number.isInteger(made.posterFrame)) {
            assert.equal(made.posterFrame, Math.round(frameAt(journey.film.at, 0)), `${journey.id}: ${set.poster} was made from frame ${made.posterFrame} (film.json), but the page opens on frame ${Math.round(frameAt(journey.film.at, 0))}: make it with film-frames.cjs --poster ${Math.round(frameAt(journey.film.at, 0))}, or name that frame's own file`)
          }
        }
      }
    }
  }
})

test("a film that is not well formed is told so", () => {
  const journey = { id: "x", beats: [{ key: "a" }, { key: "b" }], labels: [{ id: "n", anchor: [0.5, 2] }], film: { frames: "/f/x.webp", count: 10, size: [16, 9], poster: "/p.webp", at: [[0, 0], [3, 12]], portrait: { frames: "/p/{n}.webp", size: [9, 16], crop: [0.5, 0, 0.4, 1] } } }
  const problems = checkFilm(journey).join("\n")
  for (const words of ["{n}", "key 1 is on the timeline", "names a frame", "crop", "note n"]) assert.ok(problems.includes(words), `says: ${words}`)
})
