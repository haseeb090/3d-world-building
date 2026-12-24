// The place kit's tests (node --test): every place is well formed, its file is there, no ride
// leaves the boxes its camera may move in, and what was taken out of a scan stays out. Outside
// the walk a scan shows its holes and the backs of its walls, and nothing on a still frame of
// the start of a page gives that away.
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import test from "node:test"
import { gunzipSync } from "node:zlib"
import * as THREE from "three"

import { samplePath } from "./path.js"
import { UPRIGHT, inWalk, scanMatrix, walkBoxes } from "./world/scans.js"
import * as world from "./world/world.js"

const places = { ...world }.PLACES || []
const journeys = []
for (const file of readdirSync(new URL("./journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`./journeys/${file}`, import.meta.url))).JOURNEYS)
}
const isBox = (box) => Array.isArray(box) && box.length === 2 && box.every((corner) => Array.isArray(corner) && corner.length === 3 && corner.every(Number.isFinite))

test("every place is well formed", () => {
  for (const place of places) {
    assert.match(place.splat, /^\/.+\.(spz|ply|splat|ksplat|sog)$/i, `${place.splat}: a file under public/, of a kind Spark reads`)
    assert.ok(UPRIGHT[place.up || "y"], `${place.splat}: up is one of ${Object.keys(UPRIGHT).join(", ")}`)
    assert.ok(!place.scale || place.scale > 0, `${place.splat}: scale is a positive number`)
    assert.ok(walkBoxes(place).length && walkBoxes(place).every(isBox), `${place.splat}: walk is a box, [[x, y, z], [x, y, z]], or a list of them, that the camera keeps inside`)
    assert.ok(place.crop == null || isBox(place.crop), `${place.splat}: crop is a box, [[x, y, z], [x, y, z]]`)
    assert.ok(place.cut == null || (Array.isArray(place.cut) && place.cut.every(isBox)), `${place.splat}: cut is a list of boxes, [[[x, y, z], [x, y, z]], ...]`)
    scanMatrix(place)
  }
})

test("every place's file is in public/, and a phone can carry it", () => {
  for (const place of places) {
    const file = new URL(`../../public${place.splat}`, import.meta.url)
    assert.ok(existsSync(file), `${place.splat} is missing from public/`)
    // Past this, a phone waits too long for its first picture: make it smaller (references/places.md).
    assert.ok(statSync(file).size < 40e6, `${place.splat} is ${(statSync(file).size / 1e6).toFixed(1)} MB`)
  }
})

// The middles of a file's splats, in the file's own frame: SPZ (versions 1 to 3, gzipped) and
// PLY (binary little-endian or ASCII, its vertices first). Others (.splat, .ksplat, .sog, SPZ 4)
// are not read here: null.
function middles(bytes) {
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const data = gunzipSync(bytes)
    const version = data.readUInt32LE(4)
    if (data.readUInt32LE(0) !== 0x5053474e || version < 1 || version > 3) return null
    const count = data.readUInt32LE(8)
    const out = new Float64Array(count * 3)
    for (let i = 0; i < count * 3; i++) {
      if (version > 1) out[i] = data.readIntLE(16 + i * 3, 3) / (1 << data[13])
      else {
        const h = data.readUInt16LE(16 + i * 2)
        const e = (h >> 10) & 31
        out[i] = (h & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + (h & 1023) / 1024) : 2 ** -14 * ((h & 1023) / 1024))
      }
    }
    return out
  }
  const end = bytes.indexOf("end_header")
  if (bytes.subarray(0, 3).toString("latin1") !== "ply" || end < 0) return null
  const start = bytes.indexOf("\n", end) + 1
  const lines = bytes.subarray(0, start).toString("latin1").split(/\r?\n/).map((line) => line.trim().split(/\s+/))
  const format = lines.find((word) => word[0] === "format")?.[1]
  if (format !== "ascii" && format !== "binary_little_endian") return null
  const SIZE = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }
  let count = 0
  let vertex = false
  const props = []
  for (const word of lines) {
    if (word[0] === "element") (vertex = word[1] === "vertex"), vertex && (count = Number(word[2]))
    else if (word[0] === "property" && vertex) props.push(word)
  }
  const at = ["x", "y", "z"].map((name) => props.findIndex((word) => word[2] === name))
  if (at.includes(-1)) return null
  const out = new Float64Array(count * 3)
  if (format === "ascii") {
    const rows = bytes.subarray(start).toString("latin1").split("\n")
    for (let i = 0; i < count; i++) {
      const row = rows[i].trim().split(/\s+/)
      for (let a = 0; a < 3; a++) out[i * 3 + a] = Number(row[at[a]])
    }
    return out
  }
  let stride = 0
  const offset = props.map((word) => ((stride += SIZE[word[1]] || 4), stride - (SIZE[word[1]] || 4)))
  for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) {
    const type = props[at[a]][1]
    const where = start + i * stride + offset[at[a]]
    out[i * 3 + a] = type === "double" || type === "float64" ? bytes.readDoubleLE(where) : bytes.readFloatLE(where)
  }
  return out
}

// What was taken out stays out: a place with `crop` or `cut` (world metres, as place-check.cjs
// prints them with its PLACES line) has every splat of the file in public/ inside its crop and
// outside every cut, where the scene puts it. A later export dropped in over the cropped one,
// with the person or the neighbour's door back in it, fails here.
test("what was cropped or cut out of a scan stays out", () => {
  const SLACK = 0.005 // metres: a cropped file's positions are stored to a fraction of a millimetre
  const inside = (p, [lo, hi], by) => [0, 1, 2].every((a) => p[a] >= Math.min(lo[a], hi[a]) - by && p[a] <= Math.max(lo[a], hi[a]) + by)
  for (const place of places.filter((p) => p.crop || p.cut?.length)) {
    const points = middles(readFileSync(new URL(`../../public${place.splat}`, import.meta.url)))
    assert.ok(points, `${place.splat}: its crop and cut are checked in SPZ (versions 1 to 3) or PLY only. Ship one of those (place-check.cjs --out room.spz writes SPZ 2)`)
    const matrix = scanMatrix(place)
    const p = new THREE.Vector3()
    let outside = 0
    const within = (place.cut || []).map(() => 0)
    for (let i = 0; i < points.length / 3; i++) {
      p.set(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]).applyMatrix4(matrix)
      const at = [p.x, p.y, p.z]
      if (place.crop && !inside(at, place.crop, SLACK)) outside++
      ;(place.cut || []).forEach((box, k) => inside(at, box, -SLACK) && within[k]++)
    }
    assert.equal(outside, 0, `${place.splat}: ${outside} splats stand outside its crop: the file in public/ is not the cropped one`)
    within.forEach((count, k) => assert.equal(count, 0, `${place.splat}: ${count} splats stand inside cut ${k + 1} (${JSON.stringify(place.cut[k])}): what was cut out is back`))
  }
})

test("every ride keeps inside a place's walk", () => {
  if (!places.length) return
  const position = [0, 0, 0]
  const look = [0, 0, 0]
  for (const journey of journeys) {
    if (journey.film) continue
    for (const rail of [journey.camera, journey.cameraPortrait].filter(Boolean)) {
      const start = rail[0].t
      const end = rail[rail.length - 1].t
      for (let step = 0; step <= 400; step++) {
        const t = start + ((end - start) * step) / 400
        samplePath(rail, t, position, look)
        assert.ok(inWalk(position, places), `${journey.id}: the camera at t ${t.toFixed(2)} (${position.map((value) => value.toFixed(2)).join(", ")}) is outside every walk box of every place`)
      }
    }
    if (journey.stand) assert.ok(inWalk(journey.stand.eye, places), `${journey.id}: the stand's eye is outside every place's walk`)
  }
})
