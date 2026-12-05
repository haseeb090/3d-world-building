// Tests for place-check.cjs, on scans made here: no files from outside, no browser.
//   node --test <skill>/scripts/place-check.test.mjs   (from a site, so three.js is found for
//   the check against the kit's own scans.js; without one that test is skipped)
import { test } from "node:test"
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"

const require = createRequire(import.meta.url)
const { read, toWorld, guessUp, squareUp, placesLine, cropMask, write, writeSpz, view, walls, check } = require("./place-check.cjs")
const zlib = require("zlib")
const here = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "place-check-"))
process.on("exit", () => fs.rmSync(tmp, { recursive: true, force: true }))

function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A shop as a phone leaves it: 6.4 x 4.2 m and 2.6 m tall, in units of 1/1.7 m, standing 17
// degrees off the axes, y down, off the origin, with a few strays and a face by the far wall.
const UNITS = 1.7
const TURNED = (17 * Math.PI) / 180
const OFF = [3, -1, 5]
function shop() {
  const random = seeded(7)
  const rows = []
  const add = (X, Y, Z, tag) => {
    const x = X * Math.cos(TURNED) + Z * Math.sin(TURNED)
    const z = -X * Math.sin(TURNED) + Z * Math.cos(TURNED)
    rows.push({ p: [x * UNITS + OFF[0], -Y * UNITS + OFF[1], -z * UNITS + OFF[2]], tag })
  }
  for (let i = 0; i < 6000; i++) add((random() - 0.5) * 6.4, 0, (random() - 0.5) * 4.2, "floor")
  for (let i = 0; i < 3000; i++) {
    const along = random() - 0.5
    const side = Math.floor(random() * 4)
    const Y = random() * 2.6
    if (side < 2) add(along * 6.4, Y, side ? 2.1 : -2.1, "wall")
    else add(side === 2 ? 3.2 : -3.2, Y, along * 4.2, "wall")
  }
  for (let i = 0; i < 400; i++) add((random() - 0.5) * 6.4, 2.6, (random() - 0.5) * 4.2, "ceiling")
  for (let i = 0; i < 60; i++) add(1.5 + random() * 0.2, 1.5 + random() * 0.25, -2.0 + random() * 0.1, "face")
  for (let i = 0; i < 40; i++) add(4 + random() * 3, random() * 3, random() * 2, "stray")
  return rows
}

// Written as a trainer writes a PLY: position, normal, colour as SH, one SH band more, opacity,
// scale and rotation, little-endian floats.
function writePly(rows, file) {
  const names = ["x", "y", "z", "nx", "ny", "nz", "f_dc_0", "f_dc_1", "f_dc_2", "f_rest_0", "opacity", "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3"]
  const head = `ply\nformat binary_little_endian 1.0\nelement vertex ${rows.length}\n${names.map((n) => `property float ${n}`).join("\n")}\nend_header\n`
  const body = Buffer.alloc(rows.length * names.length * 4)
  rows.forEach(({ p }, i) => {
    const values = [...p, 0, 1, 0, 0.4, -0.2, 0.1, 0, 2, -3, -3, -4, 1, 0, 0, 0]
    values.forEach((v, k) => body.writeFloatLE(v, (i * names.length + k) * 4))
  })
  fs.writeFileSync(file, Buffer.concat([Buffer.from(head, "latin1"), body]))
}

const rows = shop()
const plyFile = path.join(tmp, "shop.ply")
writePly(rows, plyFile)
const scan = read(plyFile)

test("up, the walls' direction and the room's size along them", () => {
  assert.equal(scan.count, rows.length)
  const up = guessUp(scan.points)
  assert.equal(up, "-y")
  const square = squareUp(scan.points, up)
  assert.equal(square.round, false)
  const [a, b] = square.size.map((v) => v / UNITS).sort((p, q) => q - p)
  assert.ok(Math.abs(a - 6.4) < 0.2 && Math.abs(b - 4.2) < 0.2, `size along the walls ${a} x ${b}`)
  // Bounds on the file's axes overstate it, which is why the turn matters.
  const flat = Array.from({ length: scan.count }, (_, i) => scan.points[i * 3] / UNITS)
  assert.ok(Math.max(...flat) - Math.min(...flat) > 6.9)
})

test("a footprint with no walls is said to be too round", () => {
  const random = seeded(3)
  const points = new Float32Array(3 * 4000)
  for (let i = 0; i < 4000; i++) {
    const u = random() * Math.PI * 2
    const r = Math.sqrt(random()) * 3
    points.set([Math.cos(u) * r, i % 5 ? 0 : random() * 2, Math.sin(u) * r], i * 3)
  }
  assert.equal(squareUp(points, "y").round, true)
})

test("the PLACES line agrees with the kit's scans.js, and squares and centres the room", async (t) => {
  let THREE
  let threeUrl
  try {
    const three = createRequire(path.join(process.cwd(), "package.json")).resolve("three")
    threeUrl = pathToFileURL(path.join(path.dirname(three), "three.module.js")).href
    THREE = await import(threeUrl)
  } catch {
    return t.skip("three.js not found from here: run from a site")
  }
  // scans.js as the kit ships it, with its import of three pointed at the one found.
  const source = fs.readFileSync(path.join(here, "..", "kits", "place", "files", "components", "journey", "world", "scans.js"), "utf8")
  const copy = path.join(tmp, "scans.mjs")
  fs.writeFileSync(copy, source.replace(/from "three"/, `from ${JSON.stringify(threeUrl)}`))
  const { scanMatrix } = await import(pathToFileURL(copy))
  const up = guessUp(scan.points)
  const turn = squareUp(scan.points, up).turn
  const scale = 1 / UNITS
  const { at, walk } = placesLine(scan.points, { up, scale, turn })
  const matrix = scanMatrix({ at, turn, scale, up })
  const world = []
  for (let i = 0; i < scan.count; i += 7) {
    const p = [scan.points[i * 3], scan.points[i * 3 + 1], scan.points[i * 3 + 2]]
    const mine = toWorld(p, { up, scale, turn, at })
    const theirs = new THREE.Vector3(...p).applyMatrix4(matrix)
    assert.ok(mine.every((v, a) => Math.abs(v - theirs.getComponent(a)) < 1e-4), `point ${i}: ${mine} against ${theirs.toArray()}`)
    if (rows[i].tag !== "stray") world.push(mine)
  }
  // Squared: the room's 6.4 x 4.2 m lies along the world's axes, its floor at 0, its middle at 0.
  const extent = (a) => Math.max(...world.map((p) => p[a])) - Math.min(...world.map((p) => p[a]))
  const [wide, deep] = [extent(0), extent(2)].sort((p, q) => q - p)
  assert.ok(Math.abs(wide - 6.4) < 0.1 && Math.abs(deep - 4.2) < 0.1, `squared: ${wide} x ${deep}`)
  assert.ok(Math.abs(Math.min(...world.map((p) => p[1]))) < 0.05, "floor at 0")
  assert.ok(Math.abs(Math.max(...world.map((p) => p[0])) + Math.min(...world.map((p) => p[0]))) < 0.2, "centred")
  assert.ok(walk[0].every((v, a) => v < walk[1][a]) && walk[1][1] <= 2.6)
})

test("crop and cut in world metres; PLY rows kept as they were, SPZ written", () => {
  const up = guessUp(scan.points)
  const turn = squareUp(scan.points, up).turn
  const frame = { up, scale: 1 / UNITS, turn }
  const { at } = placesLine(scan.points, frame)
  const world = rows.map(({ p }) => toWorld(p, { ...frame, at }))
  const face = world.filter((_, i) => rows[i].tag === "face")
  const lo = [0, 1, 2].map((a) => Math.min(...face.map((p) => p[a])) - 0.02)
  const hi = [0, 1, 2].map((a) => Math.max(...face.map((p) => p[a])) + 0.02)
  const mask = cropMask(scan.points, { ...frame, at }, [[-3.6, -0.2, -2.6], [3.6, 2.8, 2.6]], [[lo, hi]])
  rows.forEach(({ tag }, i) => {
    if (tag === "stray" || tag === "face") assert.equal(mask[i], 0, `${tag} ${i} removed`)
    else assert.equal(mask[i], 1, `${tag} ${i} kept`)
  })
  const kept = mask.reduce((sum, on) => sum + on, 0)

  const plyOut = path.join(tmp, "shop-clean.ply")
  fs.writeFileSync(plyOut, write(scan, mask, plyOut).bytes)
  const again = read(plyOut)
  assert.equal(again.count, kept)
  const original = fs.readFileSync(plyFile)
  const cropped = fs.readFileSync(plyOut)
  const stride = 18 * 4
  const first = mask.indexOf(1)
  assert.deepEqual(cropped.subarray(cropped.indexOf("end_header\n") + 11, cropped.indexOf("end_header\n") + 11 + stride), original.subarray(original.indexOf("end_header\n") + 11 + first * stride, original.indexOf("end_header\n") + 11 + (first + 1) * stride))

  const spzOut = path.join(tmp, "shop-clean.spz")
  const written = write(scan, mask, spzOut)
  assert.match(written.dropped, /spherical harmonics/)
  fs.writeFileSync(spzOut, written.bytes)
  const spz = read(spzOut)
  assert.equal(spz.count, kept)
  let j = 0
  for (let i = 0; i < scan.count; i++) {
    if (!mask[i]) continue
    for (let a = 0; a < 3; a++) assert.ok(Math.abs(spz.points[j * 3 + a] - scan.points[i * 3 + a]) < 1 / 4096 + 1e-6)
    j++
  }
})

test("an SPZ cropped stays an SPZ of the same splats", () => {
  const random = seeded(11)
  const list = Array.from({ length: 500 }, () => ({ p: [random() * 4 - 2, random() * 2, random() * 4 - 2], colour: [0.6, 0.3, 0.2], alpha: 0.9, scale: [0.02, 0.02, 0.005], q: [0, 0, 0, 1] }))
  const file = path.join(tmp, "small.spz")
  fs.writeFileSync(file, writeSpz(list))
  const small = read(file)
  const mask = Uint8Array.from(list, ({ p }) => (p[0] > 0 ? 1 : 0))
  const out = path.join(tmp, "small-half.spz")
  fs.writeFileSync(out, write(small, mask, out).bytes)
  const half = read(out)
  assert.equal(half.count, mask.reduce((sum, on) => sum + on, 0))
  for (let i = 0; i < half.count; i++) assert.ok(half.points[i * 3] > 0)
  assert.throws(() => write(small, mask, path.join(tmp, "x.ply")), /written as \.spz/)
})

test("a .splat file crops to .splat and to .spz", () => {
  const n = 300
  const bytes = Buffer.alloc(n * 32)
  for (let i = 0; i < n; i++) {
    const o = i * 32
    ;[i / 100 - 1.5, 0.5, 0].forEach((v, a) => bytes.writeFloatLE(v, o + a * 4))
    ;[0.02, 0.02, 0.01].forEach((v, a) => bytes.writeFloatLE(v, o + 12 + a * 4))
    bytes.set([200, 120, 60, 255, 255, 128, 128, 128], o + 24)
  }
  const file = path.join(tmp, "row.splat")
  fs.writeFileSync(file, bytes)
  const row = read(file)
  assert.equal(row.count, n)
  const mask = Uint8Array.from({ length: n }, (_, i) => (i < 150 ? 1 : 0))
  const same = path.join(tmp, "row-half.splat")
  fs.writeFileSync(same, write(row, mask, same).bytes)
  assert.deepEqual(fs.readFileSync(same), bytes.subarray(0, 150 * 32))
  const spzOut = path.join(tmp, "row-half.spz")
  fs.writeFileSync(spzOut, write(row, mask, spzOut).bytes)
  const spz = read(spzOut)
  assert.equal(spz.count, 150)
  assert.ok(Math.abs(spz.points[149 * 3] + 0.01) < 0.001)
})

// A room 3.97 x 2.60 (file units) and 2.4 tall, turned 23 degrees, whose window on its +z side
// lets in the street: a strip of pavement and the far facade, running 4.1 on past the wall.
function roomWithStreet(share, seed = 5) {
  const random = seeded(seed)
  const turn = (23 * Math.PI) / 180
  const rows = []
  const add = (X, Y, Z, tag) => rows.push({ p: [X * Math.cos(turn) + Z * Math.sin(turn), Y, -X * Math.sin(turn) + Z * Math.cos(turn)], tag })
  const W = 3.97
  const D = 2.6
  const room = 20000
  for (let i = 0; i < room * 0.45; i++) add((random() - 0.5) * W, 0, (random() - 0.5) * D, "room")
  for (let i = 0; i < room * 0.15; i++) add((random() - 0.5) * W, 2.4, (random() - 0.5) * D, "room")
  for (let i = 0; i < room * 0.4; i++) {
    const side = Math.floor(random() * 4)
    const along = random() - 0.5
    const Y = random() * 2.4
    if (side < 2) add(along * W, Y, side ? D / 2 : -D / 2, "room")
    else add(side === 2 ? W / 2 : -W / 2, Y, along * D, "room")
  }
  const street = Math.round((room * share) / (1 - share))
  for (let i = 0; i < street; i++) {
    if (random() < 0.6) add(-1 + random() * 2.4, 0.1, D / 2 + 0.2 + random() * 3.9, "street")
    else add(-2 + random() * 4.4, random() * 3, D / 2 + 4.1, "street")
  }
  return { rows, turn, points: Float32Array.from(rows.flatMap(({ p }) => p)) }
}

test("a room is measured by its dense body; a street through its window is a tail", () => {
  for (const share of [0, 0.01, 0.02, 0.05, 0.1]) {
    const { rows, turn, points } = roomWithStreet(share)
    const square = squareUp(points, "y")
    assert.ok(Math.abs(square.turn + turn) < 0.03 || Math.abs(square.turn + turn - Math.PI / 2) < 0.03 || Math.abs(square.turn + turn + Math.PI / 2) < 0.03, `turn ${square.turn} with ${share}`)
    const frame = { up: "y", scale: 1, turn: -turn }
    const line = placesLine(points, frame)
    assert.ok(Math.abs(line.size[0] - 3.97) < 0.1 && Math.abs(line.size[1] - 2.6) < 0.1, `room ${line.size} with a tail of ${share}`)
    assert.ok(Math.abs(line.at[0]) < 0.08 && Math.abs(line.at[2]) < 0.08, `centred on the room: ${line.at}`)
    if (!share) {
      assert.deepEqual(line.tails, [], "no tail where there is none")
      continue
    }
    assert.equal(line.tails.length, 1, JSON.stringify(line.tails))
    const [tail] = line.tails
    assert.ok(tail.axis === "z" && tail.side === 1, `tail on +z: ${JSON.stringify(tail)}`)
    assert.ok(Math.abs(tail.runs - 4.1) < 0.4 && Math.abs(tail.share - share) < share * 0.25, JSON.stringify(tail))
    // The suggested crop keeps the room and takes the street.
    const mask = cropMask(points, { ...frame, at: line.at }, line.crop, [])
    const kept = (tag) => rows.filter((row, i) => row.tag === tag && mask[i]).length / rows.filter((row) => row.tag === tag).length
    assert.ok(kept("room") > 0.999 && kept("street") < 0.08, `kept ${kept("room")} of the room and ${kept("street")} of the street`)
  }
})

test("--view draws the scan, the boxes and what they remove", () => {
  const { points, turn, rows } = roomWithStreet(0.05, 9)
  const scan = { count: rows.length, points, colours: new Uint8Array(rows.length * 3).fill(200) }
  const frame = { up: "y", scale: 1, turn: -turn }
  const line = placesLine(points, frame)
  const cut = [[-0.5, 0, -0.5], [0.5, 1, 0.5]]
  const mask = cropMask(points, { ...frame, at: line.at }, line.crop, [cut])
  const bytes = view(scan, { ...frame, at: line.at }, { walk: line.walk, crop: line.crop, cuts: [cut], mask })
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
  const width = bytes.readUInt32BE(16)
  const height = bytes.readUInt32BE(20)
  const raw = zlib.inflateSync(bytes.subarray(bytes.indexOf("IDAT") + 4, bytes.indexOf("IEND") - 8))
  assert.equal(raw.length, (width * 3 + 1) * height)
  const seen = (r, g, b) => {
    let found = 0
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const at = y * (width * 3 + 1) + 1 + x * 3
      if (raw[at] === r && raw[at + 1] === g && raw[at + 2] === b) found++
    }
    return found
  }
  assert.ok(seen(40, 90, 255) > 50, "what the boxes remove, in blue")
  assert.ok(seen(250, 210, 40) > 50, "the crop box")
  assert.ok(seen(255, 140, 0) > 50, "the cut box")
  assert.ok(seen(200, 200, 200) > 500, "the kept splats in their own colour")
})

test("--view --extent frames what it is given and leaves the street out", () => {
  const { points, turn, rows } = roomWithStreet(0.05, 9)
  const colours = new Uint8Array(rows.length * 3).fill(200)
  rows.forEach((row, i) => row.tag === "street" && colours.set([17, 34, 51], i * 3))
  const scan = { count: rows.length, points, colours }
  const frame = { up: "y", scale: 1, turn: -turn }
  const line = placesLine(points, frame)
  const street = (bytes) => {
    const width = bytes.readUInt32BE(16)
    const raw = zlib.inflateSync(bytes.subarray(bytes.indexOf("IDAT") + 4, bytes.indexOf("IEND") - 8))
    let found = 0
    for (let at = 0; at + 2 < raw.length; at++) if (at % (width * 3 + 1) !== 0 && raw[at] === 17 && raw[at + 1] === 34 && raw[at + 2] === 51) found++
    return found
  }
  const whole = view(scan, { ...frame, at: line.at }, { walk: line.walk, suggested: line.crop })
  const framed = view(scan, { ...frame, at: line.at }, { walk: line.walk, extent: [-2.1, -1.4, 2.1, 1.4] })
  assert.ok(street(whole) > 20, "without --extent the street is in the picture")
  assert.equal(street(framed), 0, "with --extent round the room the street is not")
})

test("--room gives the scale from the floor as measured, and warns when its sides disagree", () => {
  const sides = check(plyFile, { room: "6.4x4.2" })
  assert.ok(Math.abs(sides.place.scale - 1 / UNITS) < 0.01, `scale ${sides.place.scale}`)
  assert.ok(sides.say.some((line) => /scale from the room: .* using /.test(line)), sides.say.join("\n"))
  assert.deepEqual(sides.warn.filter((line) => /sides give scales/.test(line)), [])
  // Either way round: the longer measured side goes with the longer scanned one.
  assert.equal(check(plyFile, { room: "4.2x6.4" }).place.scale, sides.place.scale)
  assert.ok(check(plyFile, { room: "6.4x4.7" }).warn.some((line) => /sides give scales/.test(line)))
  assert.throws(() => check(plyFile, { room: "6.4x4.2", scale: 2 }), /--room or --scale/)
  assert.throws(() => check(plyFile, { room: "6.4 by 4.2" }), /--room is/)
})

test("the PLACES line carries the crop and the cuts it was given", () => {
  const crop = "-3.3,-0.2,-2.2,3.3,2.8,2.2"
  const cut = "1.4,1.3,-2.2,1.9,2,-1.7"
  const { say, place } = check(plyFile, { room: "6.4x4.2", crop, cuts: [cut] })
  const line = say.find((text) => text.trim().startsWith("{ splat:"))
  assert.ok(line.includes(`crop: [[-3.3,-0.2,-2.2],[3.3,2.8,2.2]]`) && line.includes(`cut: [[[1.4,1.3,-2.2],[1.9,2,-1.7]]]`), line)
  assert.deepEqual(place.cut, [[[1.4, 1.3, -2.2], [1.9, 2, -1.7]]])
  assert.ok(!say.some((text) => text.startsWith("crop to the room")), "no suggested crop once one is given")
})

// A room 6 x 4 m and 2.6 tall in metres, y up, square to the axes: someone standing in it, a
// table, a shelf against a wall, a dense ball of fuzz hanging in the air and a thin cloud of it.
function furnished(seed = 11) {
  const random = seeded(seed)
  const rows = []
  const add = (x, y, z, tag) => rows.push({ p: [x, y, z], tag })
  const per = 700 // splats a square metre of surface
  const area = (m2, f) => { for (let i = 0; i < m2 * per; i++) f() }
  area(24, () => add((random() - 0.5) * 6, 0, (random() - 0.5) * 4, "room"))
  area(24, () => add((random() - 0.5) * 6, 2.6, (random() - 0.5) * 4, "room"))
  area(52, () => {
    const along = random() - 0.5
    const side = Math.floor(random() * 4)
    const y = random() * 2.6
    if (side < 2) add(along * 6, y, side ? 2 : -2, "room")
    else add(side === 2 ? 3 : -3, y, along * 4, "room")
  })
  // A person 1.75 m tall at (1.2, 0.6): a body a little wider than deep.
  area(2.2, () => {
    const a = random() * Math.PI * 2
    add(1.2 + Math.cos(a) * 0.22, random() * 1.75, 0.6 + Math.sin(a) * 0.16, "person")
  })
  // A table 1.2 x 0.8 at 0.75 m: its top and four legs.
  area(1, () => add(-1 + (random() - 0.5) * 1.2, 0.75, -0.3 + (random() - 0.5) * 0.8, "table"))
  for (const [x, z] of [[-1.55, -0.65], [-0.45, -0.65], [-1.55, 0.05], [-0.45, 0.05]]) area(0.15, () => add(x + random() * 0.04, random() * 0.75, z + random() * 0.04, "table"))
  // A shelf 1.9 m tall standing against the -x wall.
  area(3, () => add(-2.8 + random() * 0.2, random() * 1.9, -1 + random() * 1.6, "shelf"))
  // A dense ball of fuzz under the ceiling, and a thin cloud of it in the other corner.
  for (let i = 0; i < 400; i++) add(0.2 + (random() - 0.5) * 0.18, 1.9 + (random() - 0.5) * 0.18, -1.2 + (random() - 0.5) * 0.18, "fuzz")
  for (let i = 0; i < 120; i++) add(2.2 + (random() - 0.5) * 0.6, 2.0 + (random() - 0.5) * 0.5, -1.4 + (random() - 0.5) * 0.5, "cloud")
  return rows
}

test("a person standing clear of the walls is pointed out, and a table and a shelf are not", () => {
  const file = path.join(tmp, "furnished.ply")
  writePly(furnished(), file)
  const out = path.join(tmp, "furnished-walls.png")
  const { say } = check(file, { up: "y", turn: 0, scale: 1, walls: out })
  const boxes = say.filter((line) => line.startsWith("possibly a person")).map((line) => line.match(/in the box "([^"]+)"/)[1].split(",").map(Number))
  assert.equal(boxes.length, 1, say.join("\n"))
  const [x0, y0, z0, x1, y1, z1] = boxes[0]
  assert.ok(x0 < 1.2 && x1 > 1.2 && z0 < 0.6 && z1 > 0.6 && y0 < 0.2 && y1 > 1.7, `the box ${boxes[0]} holds the person`)
  assert.ok(x1 - x0 < 1 && z1 - z0 < 1, `and not much more: ${boxes[0]}`)
  // The fuzz: the dense ball can be cut alone; the thin cloud is reported too.
  const floaters = say.filter((line) => line.startsWith("floater:"))
  const ball = floaters.find((line) => /small dense cloud/.test(line))
  assert.ok(ball && /--cut "/.test(ball), floaters.join("\n"))
  const [bx0, by0, bz0, bx1, by1, bz1] = ball.match(/in the box "([^"]+)"/)[1].split(",").map(Number)
  assert.ok(bx0 < 0.2 && bx1 > 0.2 && by0 < 1.9 && by1 > 1.9 && bz0 < -1.2 && bz1 > -1.2, ball)
  assert.ok(floaters.some((line) => /thin cloud/.test(line) && /"(1\.|2\.)/.test(line)), floaters.join("\n"))
  // --walls: one picture, the room's walls and a slice, with what to look at in cyan.
  const bytes = fs.readFileSync(out)
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
  const width = bytes.readUInt32BE(16)
  const raw = zlib.inflateSync(bytes.subarray(bytes.indexOf("IDAT") + 4, bytes.indexOf("IEND") - 8))
  let cyan = 0
  for (let at = 0; at + 2 < raw.length; at++) if (at % (width * 3 + 1) !== 0 && raw[at] === 0 && raw[at + 1] === 220 && raw[at + 2] === 255) cyan++
  assert.ok(cyan > 50, "the hints outlined in cyan")
})
