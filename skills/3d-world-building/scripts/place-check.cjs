// Look at a scan before it goes in the world, and crop it: how many splats, how big, which way is
// up, which way its walls run, and the PLACES line to paste into world.js (the place kit;
// references/places.md).
//
//   node place-check.cjs public/place/room.ply [--up -y] [--scale 0.5] [--turn 0.3]
//   node place-check.cjs room.ply --crop "x0,y0,z0,x1,y1,z1" [--cut "..."]... --out public/place/room.spz
//   node place-check.cjs room.ply --room 6.4x4.2 --walls walls.png
//   node place-check.cjs room.ply --cut "..." --view cut.png
//   node place-check.cjs --self-check
//
// --up      which way is up in the file ("y", "-y", "z", "-z"); guessed when not given
// --room    the floor as measured ("6.4x4.2", metres, a lease plan or a tape): the scale is
//           worked out from the room's size along its walls, each side's printed, and a
//           warning given when they disagree by more than 3%
// --scale   world metres per file unit, when there is no measured room (a door is about 2 m)
// --turn    radians about the vertical; by default the turn that squares the walls to the axes
// --crop    keep only what is inside this box; --cut (any number) removes what is inside one.
//           Boxes are in the world's metres of the PLACES line printed (after up, scale, turn
//           and that line's `at`), the frame everything else in the world is placed in.
// --out     where the cropped file goes: .ply from a PLY (its rows as they were), .spz (SPZ
//           version 2, gzipped) from any of them, .splat from a .splat. The splats keep the
//           file's own frame, so the printed line still places them.
// --view    a picture (PNG) from above and from the side in that frame, the boxes drawn and
//           what they remove marked: look at it before believing a box, and again after.
//           It frames the --crop box when there is one, or --extent "x0,z0,x1,z1".
// --walls   a picture (PNG) of each wall of the room's box (the crop box when given) from
//           inside, from the half of the room nearest it, and a slice at standing height
//           from above: where the door and the window are, and anyone in it, read off a grid
//           in the same metres a --cut box is written in.
//
// It also names what to look at: an upright shape a person's height standing clear of the
// walls ("possibly a person"), and clouds of splats in the air ("floater"), with their boxes.
// Hints, wrong both ways: look at each in --walls before cutting or leaving it.
// With --crop or --cut, the PLACES line carries them (crop, cut): the kit's test then fails if
// the file in public/ ever holds a splat outside the crop or inside a cut.
//
// The room is measured by where its splats stand thick, not by its outermost splats: what was
// seen through a window or door runs on thinly beyond a wall, and is reported as a tail.
//
// Reads SPZ (versions 1 to 3, gzipped), binary or ASCII PLY, and .splat. SPZ version 4 (zstd
// streams, SuperSplat's default) is read for its count only: export SPZ 3 or PLY to check it.
const fs = require("fs")
const path = require("path")
const zlib = require("zlib")

// Spark's own LoD budgets (SparkRenderer, dist/spark.module.js): 1M splats drawn on Android,
// 1.5M on iOS, 2.5M on a desktop. A file past the phone's budget is drawn thinned there.
const PHONE = 1000000
const HEAVY_MB = 30
const SH_C0 = 0.28209479177387814
const SH_DIM = [0, 3, 8, 15, 24] // coefficients per colour channel, by degree

// ---------------------------------------------------------------- reading
// Each reader gives the points (file units) and keep(mask), which writes the same file with
// only the splats whose mask is set, and splats(mask), the kept splats as numbers for SPZ.
function read(file) {
  const bytes = fs.readFileSync(file)
  const magic = bytes.readUInt32LE(0)
  if ((magic & 0xffffff) === 0x088b1f) return spz(zlib.gunzipSync(bytes))
  if (magic === 0x5053474e) return { kind: "spz4", format: `SPZ v${bytes.readUInt32LE(4)} (zstd)`, count: bytes.readUInt32LE(8), points: null }
  if (/^ply\r?\n/.test(bytes.subarray(0, 5).toString("latin1"))) return ply(bytes)
  if (path.extname(file).toLowerCase() === ".splat") return splat(bytes)
  throw new Error(`not a format this reads (${path.extname(file) || "no extension"}): export PLY or SPZ`)
}

function spz(data) {
  if (data.readUInt32LE(0) !== 0x5053474e) throw new Error("gzipped, but not SPZ")
  const version = data.readUInt32LE(4)
  const count = data.readUInt32LE(8)
  const degree = data[12]
  const bits = data[13]
  // The arrays one after another: positions, alphas, colours, scales, rotations, SH.
  const sizes = [version === 1 ? 6 : 9, 1, 3, 3, version >= 3 ? 4 : 3, SH_DIM[degree] * 3]
  const starts = []
  let at = 16
  for (const size of sizes) starts.push(at), (at += size * count)
  const points = new Float32Array(count * 3)
  for (let i = 0; i < count * 3; i++) {
    if (version === 1) points[i] = half(data.readUInt16LE(16 + i * 2))
    else points[i] = data.readIntLE(16 + i * 3, 3) / (1 << bits)
  }
  // Base colour, 0 to 255, for --view.
  const colours = new Uint8Array(count * 3)
  for (let i = 0; i < count * 3; i++) colours[i] = Math.max(0, Math.min(255, Math.round(255 * (0.5 + (SH_C0 * (data[starts[2] + i] - 127.5)) / (0.15 * 255)))))
  return {
    kind: "spz",
    format: `SPZ v${version} (gzip)`,
    count,
    points,
    colours,
    convention: "SPZ is y up, so up is usually \"y\"",
    keep(mask) {
      const kept = mask.reduce((sum, on) => sum + on, 0)
      const out = Buffer.alloc(16 + sizes.reduce((sum, size) => sum + size * kept, 0))
      data.copy(out, 0, 0, 16)
      out.writeUInt32LE(kept, 8)
      out[14] &= ~2 // extension records are dropped
      let to = 16
      sizes.forEach((size, part) => {
        for (let i = 0; i < count; i++) if (mask[i]) to += data.copy(out, to, starts[part] + i * size, starts[part] + (i + 1) * size)
      })
      return { bytes: zlib.gzipSync(out, { level: 9 }), dropped: data[14] & 2 ? "extension records" : "" }
    },
  }
}

function half(h) {
  const exp = (h >> 10) & 31
  const frac = h & 1023
  const sign = h & 0x8000 ? -1 : 1
  if (exp === 0) return sign * frac * 2 ** -24
  if (exp === 31) return frac ? NaN : sign * Infinity
  return sign * (1 + frac / 1024) * 2 ** (exp - 15)
}

// shortcut: reads the vertex element only when it comes first, as every splat trainer writes it;
// elements after it are kept as they are.
function ply(bytes) {
  const end = bytes.indexOf("end_header")
  const bodyAt = bytes.indexOf("\n", end) + 1
  const header = bytes.subarray(0, bodyAt).toString("latin1")
  const lines = header.split(/\r?\n/)
  const format = (lines.find((line) => line.startsWith("format")) || "").split(" ")[1]
  const SIZE = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 }
  let count = 0
  let inVertex = false
  const props = []
  for (const line of lines) {
    const word = line.trim().split(/\s+/)
    if (word[0] === "element") (inVertex = word[1] === "vertex"), inVertex && (count = Number(word[2]))
    else if (word[0] === "property" && inVertex) props.push({ type: word[1], name: word[2] })
  }
  const ascii = format === "ascii"
  const little = format !== "binary_big_endian"
  let stride = 0
  for (const prop of props) (prop.offset = stride), (stride += SIZE[prop.type] || 4)
  const index = Object.fromEntries(props.map((prop, i) => [prop.name, i]))
  for (const axis of ["x", "y", "z"]) if (index[axis] == null) throw new Error("PLY without x, y, z")
  const rows = ascii ? bytes.subarray(bodyAt).toString("latin1").split("\n") : null
  const tail = ascii ? rows.slice(count).join("\n") : bytes.subarray(bodyAt + count * stride)
  const value = (i, name) => {
    const prop = props[index[name]]
    if (ascii) return Number(rows[i].trim().split(/\s+/)[index[name]])
    const at = bodyAt + i * stride + prop.offset
    const read = { 1: ["readUInt8", "readUInt8"], 2: ["readUInt16LE", "readUInt16BE"], 4: prop.type.startsWith("float") ? ["readFloatLE", "readFloatBE"] : ["readUInt32LE", "readUInt32BE"], 8: ["readDoubleLE", "readDoubleBE"] }[SIZE[prop.type] || 4]
    return bytes[read[little ? 0 : 1]](at)
  }
  const points = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) points[i * 3 + a] = value(i, "xyz"[a])
  // Base colour for --view: from f_dc (a splat trainer's), red/green/blue (a point cloud's), or grey.
  const colours = new Uint8Array(count * 3).fill(160)
  const dc = index.f_dc_0 != null ? "f_dc_" : index.red != null ? "" : null
  if (dc !== null) for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) colours[i * 3 + c] = dc ? Math.max(0, Math.min(255, Math.round(255 * (0.5 + SH_C0 * value(i, dc + c))))) : value(i, ["red", "green", "blue"][c])
  return {
    kind: "ply",
    format: `PLY (${format})`,
    count,
    points,
    colours,
    convention: "a PLY straight from training is often y down, so up is often \"-y\"",
    keep(mask) {
      const kept = mask.reduce((sum, on) => sum + on, 0)
      const head = Buffer.from(header.replace(/element vertex \d+/, `element vertex ${kept}`), "latin1")
      if (ascii) return { bytes: Buffer.concat([head, Buffer.from(rows.slice(0, count).filter((_, i) => mask[i]).concat(tail).join("\n"), "latin1")]) }
      const body = Buffer.alloc(kept * stride)
      let to = 0
      for (let i = 0; i < count; i++) if (mask[i]) to += bytes.copy(body, to, bodyAt + i * stride, bodyAt + (i + 1) * stride)
      return { bytes: Buffer.concat([head, body, tail]) }
    },
    splats(mask) {
      const need = ["f_dc_0", "f_dc_1", "f_dc_2", "opacity", "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3"]
      const missing = need.filter((name) => index[name] == null)
      if (missing.length) throw new Error(`this PLY has no splat properties (${missing.join(", ")}): write .ply instead`)
      const list = []
      for (let i = 0; i < count; i++) {
        if (!mask[i]) continue
        const q = [value(i, "rot_1"), value(i, "rot_2"), value(i, "rot_3"), value(i, "rot_0")]
        list.push({
          p: [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]],
          colour: [0, 1, 2].map((c) => 0.5 + SH_C0 * value(i, `f_dc_${c}`)),
          alpha: 1 / (1 + Math.exp(-value(i, "opacity"))),
          scale: [0, 1, 2].map((c) => Math.exp(value(i, `scale_${c}`))),
          q,
        })
      }
      return { list, dropped: props.some((prop) => prop.name.startsWith("f_rest_")) ? "view-dependent colour (spherical harmonics)" : "" }
    },
  }
}

function splat(bytes) {
  const count = Math.floor(bytes.length / 32)
  const points = new Float32Array(count * 3)
  const colours = new Uint8Array(count * 3)
  for (let i = 0; i < count; i++) {
    for (let a = 0; a < 3; a++) points[i * 3 + a] = bytes.readFloatLE(i * 32 + a * 4)
    for (let c = 0; c < 3; c++) colours[i * 3 + c] = bytes[i * 32 + 24 + c]
  }
  return {
    kind: "splat",
    format: ".splat",
    count,
    points,
    colours,
    convention: "a .splat file is usually y down, so up is often \"-y\"",
    keep(mask) {
      const out = Buffer.alloc(mask.reduce((sum, on) => sum + on, 0) * 32)
      let to = 0
      for (let i = 0; i < count; i++) if (mask[i]) to += bytes.copy(out, to, i * 32, i * 32 + 32)
      return { bytes: out }
    },
    splats(mask) {
      const list = []
      for (let i = 0; i < count; i++) {
        if (!mask[i]) continue
        const o = i * 32
        const q = [bytes[o + 29], bytes[o + 30], bytes[o + 31], bytes[o + 28]].map((b) => (b - 128) / 128)
        list.push({ p: [0, 1, 2].map((a) => points[i * 3 + a]), scale: [0, 1, 2].map((a) => bytes.readFloatLE(o + 12 + a * 4)), colour: [0, 1, 2].map((c) => bytes[o + 24 + c] / 255), alpha: bytes[o + 27] / 255, q })
      }
      return { list, dropped: "" }
    },
  }
}

// SPZ version 2, gzipped: the same writer as the courtyard's make.cjs, from splats as numbers.
function writeSpz(list) {
  const BITS = 12
  const COLOUR_SCALE = 0.15
  const count = list.length
  const bytes = Buffer.alloc(16 + count * 19)
  bytes.writeUInt32LE(0x5053474e, 0)
  bytes.writeUInt32LE(2, 4)
  bytes.writeUInt32LE(count, 8)
  bytes[13] = BITS
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v)))
  let at = 16
  for (const { p } of list) for (const v of p) bytes.writeIntLE(Math.max(-8388608, Math.min(8388607, Math.round(v * (1 << BITS)))), at, 3), (at += 3)
  for (const { alpha } of list) bytes[at++] = byte(alpha * 255)
  for (const { colour } of list) for (const v of colour) bytes[at++] = byte(((v - 0.5) / SH_C0) * COLOUR_SCALE * 255 + 127.5)
  for (const { scale } of list) for (const v of scale) bytes[at++] = byte((Math.log(Math.max(v, 1e-9)) + 10) * 16)
  for (const { q } of list) {
    const length = Math.hypot(...q) || 1
    const sign = q[3] < 0 ? -1 : 1
    for (let c = 0; c < 3; c++) bytes[at++] = byte((q[c] / length) * sign * 127.5 + 127.5)
  }
  return zlib.gzipSync(bytes, { level: 9 })
}

// ---------------------------------------------------------------- the frame
// A point of the file in the world, as the kit's scans.js sets it: stood upright, scaled,
// turned about the vertical, then moved by `at`.
const UPRIGHT = { y: ([x, y, z]) => [x, y, z], "-y": ([x, y, z]) => [x, -y, -z], z: ([x, y, z]) => [x, z, -y], "-z": ([x, y, z]) => [x, -z, y] }
function toWorld([x, y, z], { up = "y", scale = 1, turn = 0, at = [0, 0, 0] }) {
  const [ux, uy, uz] = UPRIGHT[up]([x, y, z]).map((v) => v * scale)
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  return [ux * c + uz * s + at[0], uy + at[1], -ux * s + uz * c + at[2]]
}

// Percentiles of a list of numbers (sorted once).
function spread(values) {
  const sorted = Float64Array.from(values.filter(Number.isFinite)).sort()
  return (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
}
// Up to `most` points of the file, evenly through it.
function sample(points, most = 200000) {
  const n = points.length / 3
  const step = Math.max(1, Math.floor(n / most))
  const out = []
  for (let i = 0; i < n; i += step) out.push([points[i * 3], points[i * 3 + 1], points[i * 3 + 2]])
  return out
}

// Up is the thinnest way through a room or a garden, pointing away from the floor: a floor is
// scanned densely and a ceiling or the sky thinly, so the denser end is the floor.
function guessUp(points) {
  const sm = sample(points)
  const q = [0, 1, 2].map((a) => spread(sm.map((p) => p[a])))
  const extent = q.map((p) => p(0.98) - p(0.02))
  const vertical = extent.indexOf(Math.min(...extent))
  if (vertical === 0) return null
  const low = q[vertical](0.02)
  const high = q[vertical](0.98)
  const band = (high - low) * 0.1
  const below = sm.filter((p) => p[vertical] < low + band).length
  const above = sm.filter((p) => p[vertical] > high - band).length
  return (below >= above ? "" : "-") + "yz"[vertical - 1]
}

// The dense body of a scan along one axis, and the thin tails either side of it. A room's
// splats stand thick from wall to wall; what was seen through a window or a door runs on
// beyond a wall, thinly. Counted in bins a 48th of the middle half wide: the body is the run of
// bins round the middle that hold at least a third of a typical middle bin (gaps of two bins
// bridged), and the rest are its tails.
function body(values) {
  const q = spread(values)
  const n = values.length
  let width = Math.max((q(0.75) - q(0.25)) / 24, 1e-9)
  // The farthest strays are left out of the count, so one splat a kilometre off costs nothing.
  const lo = q(0.0005)
  const hi = q(0.9995)
  const bins = Math.min(20000, Math.ceil((hi - lo) / width) + 1)
  width = Math.max(width, (hi - lo) / (bins - 1))
  const counts = new Float64Array(bins)
  for (const v of values) if (v >= lo && v <= hi) counts[Math.floor((v - lo) / width)]++
  const bin = (v) => Math.floor((v - lo) / width)
  const middle = Array.from(counts.subarray(bin(q(0.25)), bin(q(0.75)) + 1)).sort((a, b) => a - b)
  const enough = middle[Math.floor(middle.length / 2)] / 3
  const thick = (i) => counts[i] >= enough
  let from = bin(q(0.5))
  let to = from
  while (from > 0 && (thick(from - 1) || thick(from - 2) || thick(from - 3))) from--
  while (to < bins - 1 && (thick(to + 1) || thick(to + 2) || thick(to + 3))) to++
  while (from < to && !thick(from)) from++
  while (to > from && !thick(to)) to--
  // Its ends, to the splat rather than the bin: the outermost thousandth of what the run holds.
  const run = spread(values.filter((v) => v >= lo + from * width && v < lo + (to + 1) * width))
  const range = [run(0.001), run(0.999)]
  // Each side's tail: its share of the splats, and how far beyond the body the most of it runs.
  const tails = [-1, 1].map((side) => {
    const out = values.filter((v) => (side < 0 ? v < range[0] : v > range[1])).map((v) => Math.abs(v - range[side < 0 ? 0 : 1]))
    return { side, share: out.length / n, runs: out.length ? spread(out)(0.98) : 0 }
  })
  return { range, size: range[1] - range[0], tails }
}

// The turn about the vertical that squares the footprint to the axes: the one whose bounding
// rectangle (1st to 99th percentile) is smallest, in half-degree steps. Worked out twice: on
// everything, then on the dense body found at that turn, so a tail does not tilt it.
function squareUp(points, up) {
  let flat = sample(points, 20000).map((p) => UPRIGHT[up](p))
  const along = (turn) => {
    const c = Math.cos(turn)
    const s = Math.sin(turn)
    return [flat.map(([x, , z]) => x * c + z * s), flat.map(([x, , z]) => -x * s + z * c)]
  }
  const best = () => {
    let found = { area: Infinity }
    let worst = 0
    for (let step = -90; step < 90; step++) {
      const turn = (step / 2) * (Math.PI / 180)
      const [w, d] = along(turn).map((values) => {
        const q = spread(values)
        return q(0.99) - q(0.01)
      })
      worst = Math.max(worst, w * d)
      if (w * d < found.area) found = { turn, area: w * d }
    }
    // A footprint that is near enough the same box at every turn has no walls to square to.
    return { ...found, round: found.area / worst > 0.97 }
  }
  const first = best()
  if (first.round) return { ...first, size: along(first.turn).map((values) => body(values).size) }
  const [xs, zs] = along(first.turn)
  const [bx, bz] = [body(xs), body(zs)]
  flat = flat.filter((_, i) => xs[i] >= bx.range[0] && xs[i] <= bx.range[1] && zs[i] >= bz.range[0] && zs[i] <= bz.range[1])
  const found = { ...best(), round: false }
  return { ...found, size: along(found.turn).map((values) => body(values).size) }
}

// The room in the world: its dense body along x and z (after up, scale and turn), the floor at
// 0 and the body's middle at the origin. From it, the PLACES line's `at`, a walk box 0.4 m in
// from its walls and under its top, a crop box round it, and the tails beyond it.
function placesLine(points, frame) {
  const world = sample(points).map((p) => toWorld(p, { ...frame, at: [0, 0, 0] }))
  const [bx, bz] = [0, 2].map((a) => body(world.map((p) => p[a])))
  const inRoom = world.filter(([x, , z]) => x >= bx.range[0] && x <= bx.range[1] && z >= bz.range[0] && z <= bz.range[1])
  const ys = spread(inRoom.map((p) => p[1]))
  const floor = ys(0.02)
  const height = ys(0.98) - floor
  const middle = [bx, bz].map(({ range }) => (range[0] + range[1]) / 2)
  const at = [-middle[0], -floor, -middle[1]].map(round)
  const half = [bx.size / 2, bz.size / 2]
  const walk = [
    [round(-half[0] + 0.4), 0.4, round(-half[1] + 0.4)],
    [round(half[0] - 0.4), round(Math.max(0.6, Math.min(height - 0.2, 2.6))), round(half[1] - 0.4)],
  ]
  const margin = 0.03 * Math.max(bx.size, bz.size)
  const crop = [
    [-half[0] - margin, -margin, -half[1] - margin].map(round),
    [half[0] + margin, ys(0.999) - floor + margin, half[1] + margin].map(round),
  ]
  // A tail worth a word: at least half a percent of the splats, running a tenth of the room on.
  const tails = []
  for (const [axis, { tails: both, size }] of [["x", bx], ["z", bz]]) for (const tail of both) if (tail.share >= 0.005 && tail.runs >= size / 10) tails.push({ axis, ...tail })
  const room = [[-half[0], 0, -half[1]], [half[0], ys(0.999) - floor, half[1]]]
  return { at, walk, height, crop, room, size: [bx.size, bz.size], tails }
}

const round = (v) => Math.round(v * 100) / 100 + 0
const box = (text) => {
  const v = String(text).split(",").map(Number)
  if (v.length !== 6 || v.some((n) => !Number.isFinite(n))) throw new Error(`a box is six numbers, "x0,y0,z0,x1,y1,z1": not "${text}"`)
  return [v.slice(0, 3), v.slice(3)].reduce((lo, hi) => [lo.map((a, i) => Math.min(a, hi[i])), lo.map((a, i) => Math.max(a, hi[i]))])
}
const inside = (p, [lo, hi]) => p.every((v, i) => v >= lo[i] && v <= hi[i])

// Which splats a crop keeps: inside the --crop box (if any), and outside every --cut box.
function cropMask(points, frame, crop, cuts) {
  const n = points.length / 3
  const mask = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const p = toWorld([points[i * 3], points[i * 3 + 1], points[i * 3 + 2]], frame)
    mask[i] = (!crop || inside(p, crop)) && !cuts.some((cut) => inside(p, cut)) ? 1 : 0
  }
  return mask
}

function write(scan, mask, out) {
  const ext = path.extname(out).toLowerCase()
  if (ext === ".spz") {
    if (scan.kind === "spz") return scan.keep(mask)
    const { list, dropped } = scan.splats(mask)
    return { bytes: writeSpz(list), dropped }
  }
  if (ext === "." + scan.kind) return scan.keep(mask)
  throw new Error(`a ${scan.format} file is written as .spz${scan.kind === "spz" ? "" : ` or .${scan.kind}`}, not ${ext}`)
}

// ---------------------------------------------------------------- the pictures (--view, --walls)
// What a box takes, before believing it: the scan from above and from the side, in the world
// frame of the PLACES line, in the splats' own colours, with a grid every metre (world unit),
// the walk box (white), the crop box (yellow; dashed when it is only the suggested one), each
// cut box (orange), what the scan itself suggests looking at (cyan), and every splat a crop or
// cut removes in blue.
// Top: what stands below the top of the walk box, painted from above (a plan, so the ceiling
// does not hide the room). Side: everything, seen through from +z, each pixel the mean colour.
const COLOUR = { ground: [22, 24, 26], grid: [52, 56, 60], zero: [100, 106, 112], text: [210, 214, 218], walk: [255, 255, 255], crop: [250, 210, 40], cut: [255, 140, 0], removed: [40, 90, 255], hint: [0, 220, 255] }
// A 3 x 5 letter, row by row from the top, each row three bits.
const GLYPH = Object.fromEntries(
  "A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 M57755 N65555 O25552 P65644 Q25563 R65655 S34216 T72222 U55557 V55552 W55775 X55255 Y55222 Z71247 075557 126227 261247 361216 455711 574616 634757 771222 875757 975716 -00700 .00002 ,00024 (24442 )21112 +02720 :02020 _00000"
    .split(" ")
    .map((g) => [g[0] === "_" ? " " : g[0], g.slice(1)])
)

// Something to draw on: a dark ground, pixels, lines, boxes and 3 x 5 letters, then a PNG.
function canvas(width, height) {
  width = Math.ceil(width)
  height = Math.ceil(height)
  const rgb = Buffer.alloc(width * height * 3)
  for (let i = 0; i < width * height; i++) rgb.set(COLOUR.ground, i * 3)
  const put = (x, y, c) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < width && y < height) rgb.set(c, (y * width + x) * 3)
  }
  const text = (words, x, y) => {
    for (const ch of String(words).toUpperCase()) {
      const rows = GLYPH[ch] || GLYPH[" "]
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((Number(rows[r]) >> (2 - c)) & 1) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x + c * 2 + dx, y + r * 2 + dy, COLOUR.text)
      x += 8
    }
  }
  // A rectangle two pixels wide, dashed if asked, between two corners in pixels.
  const rect = (xa, ya, xb, yb, c, dashed) => {
    const [x0, x1] = [Math.min(xa, xb), Math.max(xa, xb)].map(Math.round)
    const [y0, y1] = [Math.min(ya, yb), Math.max(ya, yb)].map(Math.round)
    const on = (k) => !dashed || Math.floor(k / 6) % 2 === 0
    for (let x = x0; x <= x1; x++) if (on(x - x0)) for (const y of [y0, y0 + 1, y1, y1 - 1]) put(x, y, c)
    for (let y = y0; y <= y1; y++) if (on(y - y0)) for (const x of [x0, x0 + 1, x1, x1 - 1]) put(x, y, c)
  }
  return { width, height, rgb, put, text, rect, png: () => png(width, height, rgb) }
}

// Grid values: every metre, or every 2, 5, 10... when the span is long.
function ticks(lo, hi) {
  const every = [1, 2, 5, 10, 20, 50, 100].find((e) => (hi - lo) / e <= 30) || 200
  const out = []
  for (let v = Math.ceil(lo / every) * every; v <= hi; v += every) out.push(v)
  return out
}

// A panel's frame: a grid in world metres along two axes, each line labelled, and the panel's
// name above it. `u` and `v` map a world value to a pixel; `us` and `vs` are their ranges.
function frame2d(pic, { name, x0, y0, w, h, u, v, us, vs, uName, vName }) {
  pic.text(name, x0, y0 - 18)
  for (const value of ticks(...us)) {
    for (let y = y0; y < y0 + h; y++) pic.put(u(value), y, value === 0 ? COLOUR.zero : COLOUR.grid)
    pic.text(String(value), u(value) - 4 * String(value).length, y0 + h + 4)
  }
  for (const value of ticks(...vs)) {
    for (let x = x0; x < x0 + w; x++) pic.put(x, v(value), value === 0 ? COLOUR.zero : COLOUR.grid)
    pic.text(String(value), x0 - 8 - 8 * String(value).length, v(value) - 5)
  }
  pic.text(uName, x0 + w + 4, y0 + h + 4)
  pic.text(vName, x0 - 40, y0 - 4)
}

// Every splat in the world frame of the printed line.
function worldOf(scan, frame) {
  const world = new Float32Array(scan.count * 3)
  for (let i = 0; i < scan.count; i++) world.set(toWorld([scan.points[i * 3], scan.points[i * 3 + 1], scan.points[i * 3 + 2]], frame), i * 3)
  return world
}

function view(scan, frame, { walk, crop, suggested, cuts = [], mask, extent: given, hints = [] }) {
  const n = scan.count
  const world = worldOf(scan, frame)
  // What it frames: the crop box when there is one, the --extent asked for, or else nearly every
  // splat and every box (which takes in the tails, and leaves a room small when they run far).
  const step = Math.max(1, Math.floor(n / 50000))
  const extent = [0, 1, 2].map((a) => {
    if (crop) return [crop[0][a] - 0.25, crop[1][a] + 0.25]
    const q = spread(Array.from({ length: Math.ceil(n / step) }, (_, k) => world[k * step * 3 + a]))
    if (given && a !== 1) return a === 0 ? [given[0] - 0.1, given[2] + 0.1] : [given[1] - 0.1, given[3] + 0.1]
    const ends = [q(0.002), q(0.998)]
    for (const box of given ? [] : [walk, suggested, ...cuts]) if (box) (ends[0] = Math.min(ends[0], box[0][a])), (ends[1] = Math.max(ends[1], box[1][a]))
    const pad = Math.max(0.3, (ends[1] - ends[0]) * 0.05)
    return [ends[0] - pad, ends[1] + pad]
  })
  const within = (i) => [0, 1, 2].every((a) => world[i * 3 + a] >= extent[a][0] && world[i * 3 + a] <= extent[a][1])
  const span = extent.map(([lo, hi]) => hi - lo)
  const ppm = Math.min(1100 / span[0], 650 / span[2], 420 / span[1], 400)
  const left = 56
  const title = 26
  const gap = 34
  const pic = canvas(Math.max(420, left + span[0] * ppm + 24), title + span[2] * ppm + gap + title + span[1] * ppm + 30)
  const X = (v) => left + (v - extent[0][0]) * ppm
  const topH = Math.ceil(span[2] * ppm)
  const sideH = Math.ceil(span[1] * ppm)
  const top = { y0: title, h: topH, axis: 2, Y: (v) => title + (v - extent[2][0]) * ppm }
  const side = { y0: title + topH + gap + title, h: sideH, axis: 1 }
  side.Y = (v) => side.y0 + (extent[1][1] - v) * ppm
  const w = Math.ceil(span[0] * ppm)
  frame2d(pic, { name: `top: below y ${walk ? round(walk[1][1]) : "all"}, from above, +z down`, x0: left, y0: top.y0, w, h: top.h, u: X, v: top.Y, us: extent[0], vs: extent[2], uName: "x", vName: "z" })
  frame2d(pic, { name: "side: all of it, seen through from +z", x0: left, y0: side.y0, w, h: side.h, u: X, v: side.Y, us: extent[0], vs: extent[1], uName: "x", vName: "y" })
  // The splats. A dot a couple of centimetres across, at least a pixel.
  const dot = Math.max(1, Math.round(ppm * 0.02))
  const ceiling = walk ? walk[1][1] : Infinity
  const order = Array.from({ length: n }, (_, i) => i).filter((i) => world[i * 3 + 1] <= ceiling && within(i))
  order.sort((a, b) => world[a * 3 + 1] - world[b * 3 + 1])
  for (const i of order) {
    const c = mask && !mask[i] ? COLOUR.removed : scan.colours.subarray(i * 3, i * 3 + 3)
    const x = X(world[i * 3])
    const y = top.Y(world[i * 3 + 2])
    for (let dx = 0; dx < dot; dx++) for (let dy = 0; dy < dot; dy++) pic.put(x + dx, y + dy, c)
  }
  const sum = new Float64Array(pic.width * side.h * 3)
  const count = new Uint32Array(pic.width * side.h)
  const gone = new Uint32Array(pic.width * side.h)
  for (let i = 0; i < n; i++) {
    if (!within(i)) continue
    const x = Math.round(X(world[i * 3]))
    const y = Math.round(side.Y(world[i * 3 + 1]) - side.y0)
    if (x < left || x >= pic.width || y < 0 || y >= side.h) continue
    const p = y * pic.width + x
    for (let c = 0; c < 3; c++) sum[p * 3 + c] += scan.colours[i * 3 + c]
    count[p]++
    if (mask && !mask[i]) gone[p]++
  }
  for (let p = 0; p < pic.width * side.h; p++) {
    if (!count[p]) continue
    const c = [0, 1, 2].map((k) => sum[p * 3 + k] / count[p])
    const mix = gone[p] ? 0.35 + 0.65 * (gone[p] / count[p]) : 0
    pic.rgb.set(c.map((v, k) => Math.round(v + (COLOUR.removed[k] - v) * mix)), ((side.y0 + Math.floor(p / pic.width)) * pic.width + (p % pic.width)) * 3)
  }
  // The boxes; the suggested crop dashed.
  const outline = (box, c, dashed) => {
    pic.rect(X(box[0][0]), top.Y(box[0][2]), X(box[1][0]), top.Y(box[1][2]), c, dashed)
    pic.rect(X(box[0][0]), side.Y(box[0][1]), X(box[1][0]), side.Y(box[1][1]), c, dashed)
  }
  if (walk) outline(walk, COLOUR.walk)
  if (crop) outline(crop, COLOUR.crop)
  else if (suggested) outline(suggested, COLOUR.crop, true)
  for (const cut of cuts) outline(cut, COLOUR.cut)
  for (const hint of hints) outline(hint, COLOUR.hint)
  return pic.png()
}

// ---------------------------------------------------------------- the walls (--walls)
// Finding what the privacy rules say to take out, and the door and window a built front must
// match: each wall of the room's box drawn from inside, from only the splats in the half of the
// room nearest it (the nearest to the eye in front), and one slice through the room at standing
// height seen from above. In the splats' colours, at enough pixels a metre to tell a door, a
// window or a person, on a grid labelled in the world metres a --cut box is written in.
const WALLS = [
  { name: "north wall (-z)", depth: 2, side: 0, across: 0, flip: false },
  { name: "east wall (+x)", depth: 0, side: 1, across: 2, flip: false },
  { name: "south wall (+z)", depth: 2, side: 1, across: 0, flip: true },
  { name: "west wall (-x)", depth: 0, side: 0, across: 2, flip: true },
]
const STANDING = [1.0, 1.9]
function walls(scan, frame, room, { cuts = [], hints = [], mask } = {}) {
  const world = worldOf(scan, frame)
  const n = scan.count
  const span = [0, 1, 2].map((a) => room[1][a] - room[0][a])
  const ppm = Math.round(Math.min(200, Math.max(60, 1300 / (span[0] + span[2]))))
  const dot = Math.max(2, Math.round(ppm * 0.035))
  const left = 70
  const title = 30
  const below = 30
  const cell = (a) => Math.ceil(span[a] * ppm)
  // Two walls to a row (north and east, then south and west), then the slice.
  const colW = [cell(0), cell(2)]
  const rowH = cell(1)
  const width = left + colW[0] + left + colW[1] + 40
  const sliceTop = 2 * (title + rowH + below) + title
  const pic = canvas(width, sliceTop + cell(2) + below + 30)
  const panels = WALLS.map((wall, k) => {
    const x0 = (k % 2 ? left + colW[0] + left : left)
    const y0 = title + Math.floor(k / 2) * (title + rowH + below)
    const [lo, hi] = [room[0][wall.across], room[1][wall.across]]
    const u = (value) => x0 + (wall.flip ? hi - value : value - lo) * ppm
    const v = (value) => y0 + (room[1][1] - value) * ppm
    const face = room[wall.side][wall.depth]
    const slab = Math.min(1.6, span[wall.depth] / 2)
    const axis = "xyz"[wall.across]
    const name = `${wall.name}, from inside: within ${round(slab)} m of it, ${axis} to the ${wall.flip ? "left" : "right"}`
    frame2d(pic, { name, x0, y0, w: cell(wall.across), h: rowH, u, v, us: [lo, hi], vs: [room[0][1], room[1][1]], uName: axis, vName: "y" })
    return { ...wall, x0, y0, w: cell(wall.across), h: rowH, u, v, face, slab }
  })
  for (const panel of panels) {
    // Nearest the eye wins: the eye is inside, so the farthest from the wall within the slab.
    const near = new Float32Array(panel.w * panel.h).fill(-1)
    const best = new Int32Array(panel.w * panel.h).fill(-1)
    for (let i = 0; i < n; i++) {
      const p = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]]
      if (![0, 1, 2].every((a) => p[a] >= room[0][a] && p[a] <= room[1][a])) continue
      const d = Math.abs(p[panel.depth] - panel.face)
      if (d > panel.slab) continue
      const x = Math.round(panel.u(p[panel.across]) - panel.x0)
      const y = Math.round(panel.v(p[1]) - panel.y0)
      for (let dx = 0; dx < dot; dx++) for (let dy = 0; dy < dot; dy++) {
        const px = x + dx - (dot >> 1)
        const py = y + dy - (dot >> 1)
        if (px < 0 || py < 0 || px >= panel.w || py >= panel.h) continue
        const at = py * panel.w + px
        if (d > near[at]) (near[at] = d), (best[at] = i)
      }
    }
    for (let at = 0; at < best.length; at++) if (best[at] >= 0) {
      const i = best[at]
      pic.put(panel.x0 + (at % panel.w), panel.y0 + Math.floor(at / panel.w), mask && !mask[i] ? COLOUR.removed : scan.colours.subarray(i * 3, i * 3 + 3))
    }
    for (const [box, c] of [...cuts.map((b) => [b, COLOUR.cut]), ...hints.map((b) => [b, COLOUR.hint])]) {
      if (Math.max(box[0][panel.depth], room[0][panel.depth]) > Math.min(box[1][panel.depth], room[1][panel.depth])) continue
      pic.rect(panel.u(box[0][panel.across]), panel.v(box[0][1]), panel.u(box[1][panel.across]), panel.v(box[1][1]), c)
    }
  }
  // The slice at standing height, from above: the highest splat in it wins.
  const sx0 = left
  const sy0 = sliceTop
  const X = (value) => sx0 + (value - room[0][0]) * ppm
  const Z = (value) => sy0 + (value - room[0][2]) * ppm
  frame2d(pic, { name: `standing height, y ${STANDING[0]} to ${STANDING[1]}, from above, +z down`, x0: sx0, y0: sy0, w: cell(0), h: cell(2), u: X, v: Z, us: [room[0][0], room[1][0]], vs: [room[0][2], room[1][2]], uName: "x", vName: "z" })
  const high = new Float32Array(cell(0) * cell(2)).fill(-Infinity)
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]]
    if (y < STANDING[0] || y > STANDING[1] || x < room[0][0] || x > room[1][0] || z < room[0][2] || z > room[1][2]) continue
    for (let dx = 0; dx < dot; dx++) for (let dy = 0; dy < dot; dy++) {
      const px = Math.round(X(x) - sx0) + dx - (dot >> 1)
      const py = Math.round(Z(z) - sy0) + dy - (dot >> 1)
      if (px < 0 || py < 0 || px >= cell(0) || py >= cell(2)) continue
      const at = py * cell(0) + px
      if (y > high[at]) (high[at] = y), pic.put(sx0 + px, sy0 + py, mask && !mask[i] ? COLOUR.removed : scan.colours.subarray(i * 3, i * 3 + 3))
    }
  }
  for (const [box, c] of [...cuts.map((b) => [b, COLOUR.cut]), ...hints.map((b) => [b, COLOUR.hint])]) pic.rect(X(box[0][0]), Z(box[0][2]), X(box[1][0]), Z(box[1][2]), c)
  // A metre, to measure by.
  const barY = pic.height - 16
  for (let x = sx0; x <= sx0 + ppm; x++) for (const y of [barY, barY + 1]) pic.put(x, y, COLOUR.text)
  for (const x of [sx0, sx0 + ppm]) for (let y = barY - 4; y <= barY + 5; y++) pic.put(x, y, COLOUR.text)
  pic.text("1 m", sx0 + ppm + 8, barY - 4)
  return { png: pic.png(), ppm }
}

// ---------------------------------------------------------------- what to look at (hints)
// Possibly a person: an upright column of splats 1.4 to 2 m tall, standing clear of the walls,
// with nothing above it, and no wider than a person. Counted in 10 cm columns of the room's
// dense body, each in 10 cm bands of height. A hint: a coat stand, a tall lamp or a narrow
// display can look the same, and a person sitting, or pressed to a wall, is missed.
const CELL = 0.1
function people(world, room) {
  const clear = 0.3
  const top = Math.min(2.5, room[1][1] - 0.25)
  const nx = Math.max(1, Math.ceil((room[1][0] - room[0][0]) / CELL))
  const nz = Math.max(1, Math.ceil((room[1][2] - room[0][2]) / CELL))
  const nb = Math.max(1, Math.ceil(top / CELL))
  const counts = new Uint32Array(nx * nz * nb)
  for (let i = 0; i < world.length / 3; i++) {
    const [x, y, z] = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]]
    if (x < room[0][0] || x >= room[1][0] || z < room[0][2] || z >= room[1][2] || y < 0 || y >= top) continue
    counts[(Math.floor((x - room[0][0]) / CELL) * nz + Math.floor((z - room[0][2]) / CELL)) * nb + Math.floor(y / CELL)]++
  }
  const thick = Math.max(2, Math.ceil(middleOf(counts) / 4))
  const upright = new Map()
  for (let cx = 0; cx < nx; cx++) for (let cz = 0; cz < nz; cz++) {
    const x = room[0][0] + (cx + 0.5) * CELL
    const z = room[0][2] + (cz + 0.5) * CELL
    if (x - room[0][0] < clear || room[1][0] - x < clear || z - room[0][2] < clear || room[1][2] - z < clear) continue
    const filled = (b) => counts[(cx * nz + cz) * nb + b] >= thick
    let high = -1
    for (let b = 0; b < nb; b++) if (filled(b)) high = b
    const height = (high + 1) * CELL
    if (height < 1.4 || height > 2.05) continue
    let full = 0
    for (let b = 5; b <= high; b++) full += filled(b) ? 1 : 0
    if (full < 0.6 * (high - 4)) continue
    upright.set(cx * nz + cz, height)
  }
  const found = []
  const seen = new Set()
  for (const start of upright.keys()) {
    if (seen.has(start)) continue
    const group = []
    const queue = [start]
    seen.add(start)
    while (queue.length) {
      const at = queue.pop()
      group.push(at)
      const [cx, cz] = [Math.floor(at / nz), at % nz]
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const next = (cx + dx) * nz + cz + dz
        if (cx + dx >= 0 && cx + dx < nx && cz + dz >= 0 && cz + dz < nz && upright.has(next) && !seen.has(next)) seen.add(next), queue.push(next)
      }
    }
    const xs = group.map((at) => Math.floor(at / nz))
    const zs = group.map((at) => at % nz)
    const wide = (Math.max(...xs) - Math.min(...xs) + 1) * CELL
    const deep = (Math.max(...zs) - Math.min(...zs) + 1) * CELL
    if (group.length < 4 || Math.max(wide, deep) > 1.0 || Math.max(wide, deep) < 0.25) continue
    const height = Math.max(...group.map((at) => upright.get(at)))
    found.push([
      [room[0][0] + Math.min(...xs) * CELL - 0.1, 0.05, room[0][2] + Math.min(...zs) * CELL - 0.1].map(round),
      [room[0][0] + (Math.max(...xs) + 1) * CELL + 0.1, height + 0.1, room[0][2] + (Math.max(...zs) + 1) * CELL + 0.1].map(round),
    ])
  }
  return found
}

// A typical count in a grid's occupied cells: the median of those that hold any.
function middleOf(counts) {
  const held = Array.from(counts).filter((c) => c > 0).sort((a, b) => a - b)
  return held.length ? held[Math.floor(held.length / 2)] : 0
}

// Floaters: a small dense cloud inside the room with clear air all round it, off the floor.
// In 8 cm cells: the cells holding a third of a typical cell's splats, joined where they touch;
// a group no more than 80 cm any way, with no such cell within 16 cm of it and its foot 25 cm
// or more above the floor, is named. A lamp hung on a thin cord is named too: look at it.
const VOXEL = 0.08
function floaters(world, room) {
  const size = [0, 1, 2].map((a) => Math.max(1, Math.ceil((room[1][a] - room[0][a]) / VOXEL)))
  const index = (v) => (v[0] * size[1] + v[1]) * size[2] + v[2]
  const counts = new Uint32Array(size[0] * size[1] * size[2])
  const cellOf = (i) => [0, 1, 2].map((a) => Math.floor((world[i * 3 + a] - room[0][a]) / VOXEL))
  const inRoom = (v) => v.every((c, a) => c >= 0 && c < size[a])
  for (let i = 0; i < world.length / 3; i++) {
    const v = cellOf(i)
    if (inRoom(v)) counts[index(v)]++
  }
  const thick = Math.max(3, Math.ceil(middleOf(counts) / 3))
  const filled = (v) => inRoom(v) && counts[index(v)] >= thick
  const group = new Int32Array(counts.length).fill(-1)
  const found = []
  for (let start = 0; start < counts.length; start++) {
    if (counts[start] < thick || group[start] >= 0) continue
    const cells = []
    const queue = [start]
    group[start] = start
    while (queue.length && cells.length <= 2000) {
      const at = queue.pop()
      cells.push(at)
      const v = [Math.floor(at / (size[1] * size[2])), Math.floor(at / size[2]) % size[1], at % size[2]]
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const next = [v[0] + dx, v[1] + dy, v[2] + dz]
        if (filled(next) && group[index(next)] < 0) (group[index(next)] = start), queue.push(index(next))
      }
    }
    if (queue.length) {
      // A big surface: mark the rest of it without measuring.
      while (queue.length) {
        const at = queue.pop()
        const v = [Math.floor(at / (size[1] * size[2])), Math.floor(at / size[2]) % size[1], at % size[2]]
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
          const next = [v[0] + dx, v[1] + dy, v[2] + dz]
          if (filled(next) && group[index(next)] < 0) (group[index(next)] = start), queue.push(index(next))
        }
      }
      continue
    }
    const vs = cells.map((at) => [Math.floor(at / (size[1] * size[2])), Math.floor(at / size[2]) % size[1], at % size[2]])
    const lo = [0, 1, 2].map((a) => Math.min(...vs.map((v) => v[a])))
    const hi = [0, 1, 2].map((a) => Math.max(...vs.map((v) => v[a])))
    if (hi.some((h, a) => (h - lo[a] + 1) * VOXEL > 0.8) || room[0][1] + lo[1] * VOXEL < 0.25) continue
    // Clear air round it: no other filled cell within two cells.
    let alone = true
    for (let x = lo[0] - 2; x <= hi[0] + 2 && alone; x++) for (let y = lo[1] - 2; y <= hi[1] + 2 && alone; y++) for (let z = lo[2] - 2; z <= hi[2] + 2 && alone; z++) {
      if (filled([x, y, z]) && group[index([x, y, z])] !== start) alone = false
    }
    if (!alone) continue
    const box = [lo.map((c, a) => round(room[0][a] + c * VOXEL - 0.03)), hi.map((c, a) => round(room[0][a] + (c + 1) * VOXEL + 0.03))]
    const mine = new Set(cells)
    let splats = 0
    let others = 0
    for (let i = 0; i < world.length / 3; i++) {
      const p = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]]
      if (!inside(p, box)) continue
      const v = cellOf(i)
      if (inRoom(v) && mine.has(index(v))) splats++
      else others++
    }
    if (splats >= 20) found.push({ box, splats, others })
  }
  // A thin cloud in the air: splats with no thick cell next to them (10 cm or more from any
  // surface) and 15 cm or more inside the room's box (a window's glass is thin too), gathered
  // in 50 cm cells. A room has a few such strays everywhere; a cell holding many times the
  // usual number, with its neighbours, is a cloud.
  const near = (i) => {
    const v = cellOf(i)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) if (filled([v[0] + dx, v[1] + dy, v[2] + dz])) return true
    return false
  }
  const COARSE = 0.5
  const inner = [room[0].map((v, a) => v + (a === 1 ? 0.25 : 0.15)), room[1].map((v) => v - 0.15)]
  const span = [0, 1, 2].map((a) => Math.max(1, Math.ceil((room[1][a] - room[0][a]) / COARSE)))
  const coarse = (p) => [0, 1, 2].map((a) => Math.floor((p[a] - room[0][a]) / COARSE))
  const key = (c) => (c[0] * span[1] + c[1]) * span[2] + c[2]
  const air = new Map()
  for (let i = 0; i < world.length / 3; i++) {
    const p = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]]
    if (!inside(p, inner) || near(i)) continue
    const k = key(coarse(p))
    if (!air.has(k)) air.set(k, [])
    air.get(k).push(i)
  }
  const usual = middleOf(Uint32Array.from([...air.values()].map((list) => list.length)))
  const many = Math.max(10, usual * 6)
  const cloudy = new Set([...air.keys()].filter((k) => air.get(k).length >= many))
  const done = new Set()
  for (const start of cloudy) {
    if (done.has(start)) continue
    const members = []
    const queue = [start]
    done.add(start)
    while (queue.length) {
      const k = queue.pop()
      members.push(...air.get(k))
      const c = [Math.floor(k / (span[1] * span[2])), Math.floor(k / span[2]) % span[1], k % span[2]]
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const next = key([c[0] + dx, c[1] + dy, c[2] + dz])
        if (cloudy.has(next) && !done.has(next)) done.add(next), queue.push(next)
      }
    }
    if (members.length < 30) continue
    const lo = [0, 1, 2].map((a) => Math.min(...members.map((i) => world[i * 3 + a])))
    const hi = [0, 1, 2].map((a) => Math.max(...members.map((i) => world[i * 3 + a])))
    const box = [lo.map((v) => round(v - 0.02)), hi.map((v) => round(v + 0.02))]
    const mine = new Set(members)
    let others = 0
    for (let i = 0; i < world.length / 3; i++) if (!mine.has(i) && inside([world[i * 3], world[i * 3 + 1], world[i * 3 + 2]], box)) others++
    found.push({ box, splats: members.length, others, thin: true })
  }
  return found.sort((a, b) => b.splats - a.splats)
}

// A PNG, RGB, written with node's zlib.
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function png(width, height, rgb) {
  const chunk = (type, data) => {
    const head = Buffer.alloc(8)
    head.writeUInt32BE(data.length, 0)
    head.write(type, 4, "latin1")
    let crc = 0xffffffff
    for (const byte of Buffer.concat([head.subarray(4), data])) crc = CRC[(crc ^ byte) & 255] ^ (crc >>> 8)
    const tail = Buffer.alloc(4)
    tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0)
    return Buffer.concat([head, data, tail])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  const raw = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))])
}

// ---------------------------------------------------------------- the report
// "6.4x4.2": the room's floor as measured (a lease plan, a tape), in metres.
function roomSize(text) {
  const v = String(text).toLowerCase().split("x").map(Number)
  if (v.length !== 2 || v.some((n) => !(n > 0))) throw new Error(`--room is the floor's two sides in metres, "6.4x4.2": not "${text}"`)
  return v
}
// "x0,z0,x1,z1": what --view frames, from above.
function extentOf(text) {
  const v = String(text).split(",").map(Number)
  if (v.length !== 4 || v.some((n) => !Number.isFinite(n))) throw new Error(`--extent is four numbers, "x0,z0,x1,z1": not "${text}"`)
  return [Math.min(v[0], v[2]), Math.min(v[1], v[3]), Math.max(v[0], v[2]), Math.max(v[1], v[3])]
}
const boxText = (b) => b.flat().join(",")

function check(file, options = {}) {
  const scan = read(file)
  const mb = fs.statSync(file).size / 1e6
  const say = [`${path.basename(file)}: ${scan.format}, ${scan.count.toLocaleString("en")} splats, ${mb.toFixed(2)} MB`]
  const warn = []
  if (scan.count > PHONE) warn.push(`more splats than a phone draws (Spark's Android budget is ${PHONE.toLocaleString("en")}): crop it, or thin it`)
  if (mb > HEAVY_MB) warn.push(`${mb.toFixed(0)} MB is a long wait on a phone: write it as .spz, several times smaller than PLY`)
  if (!scan.points) {
    say.push("bounds and up: SPZ version 4 is read for its count only. Export SPZ 3 or PLY to check it.")
    return { say, warn }
  }
  const up = options.up || guessUp(scan.points)
  if (!up) {
    warn.push("the thinnest way through it is x: the kit turns only y or z to up. Give --up if you know it.")
    return { say, warn }
  }
  if (!UPRIGHT[up]) throw new Error(`--up is one of ${Object.keys(UPRIGHT).join(", ")}`)
  say.push(`up: "${up}"${options.up ? "" : ` (a guess: the thinnest way through it, the denser end as the floor; ${scan.convention})`}`)
  const square = squareUp(scan.points, up)
  if (square.round) say.push("walls: too round to tell which way they run; turn 0")
  else say.push(`walls: square to the axes at turn ${round(square.turn)} (${round((square.turn * 180) / Math.PI)} degrees)`)
  const turn = options.turn ?? (square.round ? 0 : round(square.turn))
  // The scale: given, or from the floor as measured against the room's size along its walls.
  let scale = options.scale ?? 1
  if (options.room != null) {
    if (options.scale != null) throw new Error("give --room or --scale, not both")
    const measured = roomSize(options.room)
    const size = placesLine(scan.points, { up, scale: 1, turn }).size
    // The longer side measured goes with the longer side scanned.
    const [mx, mz] = size[0] >= size[1] === measured[0] >= measured[1] ? measured : [measured[1], measured[0]]
    const each = [mx / size[0], mz / size[1]]
    scale = Math.round(((each[0] + each[1]) / 2) * 1000) / 1000
    say.push(`scale from the room: ${mx} m / ${round(size[0])} along x gives ${each[0].toFixed(3)}, ${mz} m / ${round(size[1])} along z gives ${each[1].toFixed(3)}; using ${scale}, their mean`)
    const apart = Math.abs(each[0] - each[1]) / Math.min(...each)
    if (apart > 0.03) warn.push(`the two sides give scales ${(apart * 100).toFixed(1)}% apart: is the measured room the scanned one, with its sides the right way round? Check a door (about 2 m) in --walls`)
  }
  const line = placesLine(scan.points, { up, scale, turn })
  const { at, walk, height, size, tails } = line
  const units = options.scale == null && options.room == null ? "in the file's units" : "in world metres"
  const along = options.turn == null && !square.round ? "along its walls" : "along x and z"
  say.push(`room: ${size.map(round).join(" x ")} ${along} (x by z), ${units}. That is where its splats stand thick.`)
  for (const tail of tails) say.push(`thin tail beyond the room's ${tail.side < 0 ? "-" : "+"}${tail.axis} side: runs ${round(tail.runs)} further, ${(tail.share * 100).toFixed(1)}% of the splats. What was seen through a window or door: crop it.`)
  if (options.scale == null && options.room == null && (height < 1.5 || height > 30)) warn.push(`the room stands ${round(height)} units tall: if that is not metres, give --room (its floor as measured, "6.4x4.2") or --scale`)
  const frame = { up, scale, turn, at }
  const crop = options.crop && box(options.crop)
  const cuts = (options.cuts || []).map(box)
  say.push(`PLACES line (scale ${scale}, turn ${turn}; the room's floor at 0 and its middle at the origin, walk 0.4 m in from its sides${crop || cuts.length ? "; crop and cut as given, for the kit's test to hold" : ""}):`)
  const name = options.out ? path.basename(options.out) : path.basename(file)
  const kept = `${crop ? `, crop: ${JSON.stringify(crop)}` : ""}${cuts.length ? `, cut: ${JSON.stringify(cuts)}` : ""}`
  say.push(`  { splat: "/place/${name}", at: ${JSON.stringify(at)}, turn: ${turn}, scale: ${scale}, up: "${up}", walk: ${JSON.stringify(walk)}${kept} },`)
  // The same, for a script (the place kit's setup): the entry, and the room's size in metres.
  const place = { splat: `/place/${name}`, at, turn, scale, up, walk, ...(crop && { crop }), ...(cuts.length && { cut: cuts }) }
  const measured = { width: round(size[0]), depth: round(size[1]), height: round(height) }
  if (!crop) say.push(`crop to the room${tails.length ? ", which takes the tails off" : ""}: --crop "${boxText(line.crop)}"`)
  // What to look at before it goes on a site.
  const world = worldOf(scan, frame)
  // Looked for where the splats stand thick, the same with a crop or without: a crop's margin
  // past a wall would make the wall's own face read as clear of every surface.
  // What a given cut already takes, or the crop already leaves out, is not pointed at again.
  const inside = (b, c, slack = 0.05) => [0, 1, 2].every((a) => b[0][a] >= c[0][a] - slack && b[1][a] <= c[1][a] + slack)
  const outside = (b) => crop && [0, 1, 2].some((a) => b[1][a] < crop[0][a] || b[0][a] > crop[1][a])
  const handled = (b) => cuts.some((c) => inside(b, c)) || outside(b)
  const hints = people(world, line.room).filter((b) => !handled(b))
  for (const found of hints) say.push(`possibly a person: an upright shape ${round(found[1][1])} m tall, clear of the walls, in the box "${boxText(found)}". Look at it in --walls, and cut it unless they agreed (--cut "${boxText(found)}"). A hint: it can name a lamp or a stand, and miss someone sitting or against a wall.`)
  const strays = floaters(world, line.room).filter((found) => !handled(found.box))
  for (const found of strays.slice(0, 6)) {
    const where = `${found.splats} splats in a ${found.thin ? "thin cloud in the air" : "small dense cloud"}, clear of every surface, in the box "${boxText(found.box)}"`
    say.push(found.others > found.splats * 0.1
      ? `floater: ${where}. A box round it would take ${found.others} other splats too (what stands round it): delete it in SuperSplat with the flood tool, or leave it. Look first: leaves, a plant or a hanging lamp read the same.`
      : `floater: ${where}. --cut "${boxText(found.box)}" takes it alone. Look first: leaves, a plant or a hanging lamp read the same.`)
  }
  if (strays.length > 6) say.push(`and ${strays.length - 6} smaller ones`)
  // With --out and no box the whole scan is written (as SPZ, several times smaller than a PLY).
  const mask = crop || cuts.length || options.out ? cropMask(scan.points, frame, crop, cuts) : null
  if (mask) {
    const kept = mask.reduce((sum, on) => sum + on, 0)
    if (crop || cuts.length) say.push(`crop: boxes read in the world metres of that line. Kept ${kept.toLocaleString("en")}, removed ${(scan.count - kept).toLocaleString("en")}.`)
    if (options.out) {
      const { bytes, dropped } = write(scan, mask, options.out)
      fs.writeFileSync(options.out, bytes)
      say.push(`wrote ${options.out} (${(bytes.length / 1e6).toFixed(2)} MB)${dropped ? `, without its ${dropped}` : ""}. Its splats keep the file's frame, so the line above still places them.`)
    } else say.push("nothing written: give --out to write the cropped file")
  }
  const marks = [...hints, ...strays.slice(0, 6).map((found) => found.box)]
  if (options.view) {
    fs.writeFileSync(options.view, view(scan, frame, { walk, crop, suggested: line.crop, cuts, mask, extent: options.extent && extentOf(options.extent), hints: marks }))
    say.push(`picture: ${options.view}. Grid every metre of the line above; walk box white, crop yellow (dashed: the suggested one), cuts orange, what they remove blue, what to look at cyan. Look at it before believing a box, and again after.`)
  }
  if (options.walls) {
    const { png: bytes, ppm } = walls(scan, frame, crop || line.room, { cuts, hints: marks, mask })
    fs.writeFileSync(options.walls, bytes)
    say.push(`walls: ${options.walls}. Each wall of the ${crop ? "crop" : "room's"} box from inside and a slice at standing height from above, ${ppm} pixels a metre, on the same grid; cuts orange, what they remove blue, what to look at cyan. Find the door, the window and anyone in it here, and read a --cut box off the grid.`)
  }
  return { say, warn, place, room: measured }
}

module.exports = { read, toWorld, guessUp, body, squareUp, placesLine, cropMask, write, writeSpz, view, walls, people, floaters, worldOf, check, box }

if (require.main === module) {
  const args = { cuts: [] }
  for (let i = 2; i < process.argv.length; i++) {
    const word = process.argv[i]
    const next = () => process.argv[++i]
    if (word === "--cut") args.cuts.push(next())
    else if (word === "--scale" || word === "--turn") args[word.slice(2)] = Number(next())
    else if (word.startsWith("--")) args[word.slice(2)] = word === "--self-check" ? true : next()
    else args.file = word
  }
  if (args["self-check"]) {
    require("child_process").execFileSync(process.execPath, ["--test", path.join(__dirname, "place-check.test.mjs")], { stdio: "inherit" })
  } else if (!args.file) {
    console.log("node place-check.cjs <scan.spz|.ply|.splat> [--up y] [--room 6.4x4.2 | --scale n] [--turn radians] [--crop box] [--cut box]... [--out file] [--view file.png [--extent x0,z0,x1,z1]] [--walls file.png]")
    process.exitCode = 1
  } else {
    try {
      const { say, warn } = check(args.file, args)
      console.log(say.join("\n"))
      for (const line of warn) console.log("WARNING: " + line)
    } catch (error) {
      console.error("place-check: " + error.message)
      process.exitCode = 1
    }
  }
}
