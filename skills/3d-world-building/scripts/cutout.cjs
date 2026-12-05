// Takes a plain ground away from a photograph of a thing, and trims to the thing.
//   node cutout.cjs <photo> [--tolerance 12] [--soft 1] [--shadow drop] [--out folder]
//
// The ground is whatever colour lies along the picture's edges. It is flooded inward from the
// edges, so a pixel goes only if it is near that colour (--tolerance, in percent of the whole
// colour range) and joined to the edge through ground. The thing's own pixels stay, even where
// they match the ground, as long as the thing's outline closes round them. The rim of the thing
// is softened (--soft, a blur in pixels) and takes the colour of the thing just inside it, so it
// does not come out with a halo of the old ground.
//
// Refuses, and says why, when less than nine tenths of the edge is near one colour: a ground that
// varies that much cannot be told from the thing by colour, and a model that knows what a thing
// is would be needed (references/material-tools.md). Writes <name>.cut.png beside the photo.
//
// Warns, and still writes, when the flood bit into the thing (ground taken from inside its own
// outline: lit metal or a pale part as light as the ground) and when a soft shadow is kept.
// --shadow drop takes away a soft shadow too: pixels joined to the ground that are the ground's
// own colour made darker, by small steps. It refuses when that would bite into the thing.
//
// Also used by profile.cjs, sprites.cjs and workshop.test.mjs, which use what it exports.
const fs = require("fs")
const path = require("path")

const RANGE = Math.sqrt(3) * 255 // the farthest two colours can be apart

// The ground: the median of the edge's colours, flooded inward. Returns a mask (1 = ground),
// that colour, and how much of the edge lies within tolerance of it.
function ground(data, width, height, channels, tolerance = 12) {
  const edge = []
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x)
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1)
  const median = [0, 1, 2].map((c) => edge.map((i) => data[i * channels + c]).sort((a, b) => a - b)[edge.length >> 1])
  const limit = (tolerance / 100) * RANGE
  const near = (i) => Math.hypot(data[i * channels] - median[0], data[i * channels + 1] - median[1], data[i * channels + 2] - median[2]) <= limit
  const plain = edge.filter(near).length / edge.length
  const mask = new Uint8Array(width * height)
  const queue = new Int32Array(width * height)
  let end = 0
  for (const i of edge) if (!mask[i] && near(i)) { mask[i] = 1; queue[end++] = i }
  for (let at = 0; at < end; at++) {
    const i = queue[at], x = i % width
    for (const j of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (j >= 0 && j < mask.length && !mask[j] && near(j)) { mask[j] = 1; queue[end++] = j }
    }
  }
  return { mask, colour: median, plain }
}

// The photo as RGBA with the ground gone and the thing's rim softened. `soft` is a blur radius.
// With `shadow`, a soft shadow joined to the ground goes too (see `shade`). Returns the final
// mask (1 = gone), the flood's own mask (`flood`), and what `shade` found (`shadows`).
async function cut(sharp, data, width, height, channels, { tolerance = 12, soft = 1, shadow = false } = {}) {
  const found = ground(data, width, height, channels, tolerance)
  const shadows = shade(data, width, height, channels, found.mask, found.colour)
  const mask = shadow ? Uint8Array.from(found.mask, (v, i) => v | shadows.mask[i]) : found.mask
  const solid = Buffer.alloc(width * height)
  for (let i = 0; i < solid.length; i++) solid[i] = mask[i] ? 0 : 255
  const blurred = soft > 0 ? await sharp(solid, { raw: { width, height, channels: 1 } }).blur(0.3 + soft).extractChannel(0).raw().toBuffer() : solid
  const rgba = Buffer.alloc(width * height * 4)
  // The blur only takes away: the ground stays fully gone, the thing's outermost pixels thin out.
  const alpha = (i) => Math.min(solid[i], blurred[i])
  for (let i = 0; i < solid.length; i++) {
    const a = alpha(i)
    let from = i
    if (a > 0 && a < 255) {
      // A rim pixel is part ground: it takes the colour of the nearest pixel wholly inside the
      // thing, so no ring of the old ground (or a dark one, from taking it back out) is left.
      const x = i % width, y = (i / width) | 0
      let best = 99
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx, ny = y + dy, j = ny * width + nx
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || alpha(j) < 255 || dx * dx + dy * dy >= best) continue
        best = dx * dx + dy * dy
        from = j
      }
    }
    for (let c = 0; c < 3; c++) rgba[i * 4 + c] = data[from * channels + c]
    rgba[i * 4 + 3] = a
  }
  return { rgba, mask, flood: found.mask, colour: found.colour, plain: found.plain, shadows }
}

// Separate things in a mask (1 = thing), joined corner to corner. Returns a label for each
// pixel (0 = none) and each piece's box and size, biggest first.
function pieces(mask, width, height) {
  const label = new Int32Array(width * height)
  const queue = new Int32Array(width * height)
  const found = []
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start]) continue
    const id = found.length + 1
    const piece = { id, left: width, top: height, right: 0, bottom: 0, size: 0 }
    let end = 0
    queue[end++] = start
    label[start] = id
    for (let at = 0; at < end; at++) {
      const i = queue[at], x = i % width, y = (i / width) | 0
      piece.size++
      if (x < piece.left) piece.left = x
      if (x > piece.right) piece.right = x
      if (y < piece.top) piece.top = y
      if (y > piece.bottom) piece.bottom = y
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
        const j = ny * width + nx
        if (mask[j] && !label[j]) { label[j] = id; queue[end++] = j }
      }
    }
    found.push(piece)
  }
  return { label, pieces: found.sort((a, b) => b.size - a.size) }
}

// Ground taken from inside the thing's own outline: pixels taken (mask 1) that lie between the
// first and last pixel of the thing both in their row and in their column. A clean cut takes
// almost none; a flood that leaked into lit metal or a pale part takes a lot. Pieces whose boxes
// come within a hundredth of the picture of each other count as one thing (a lid cut loose).
// Returns the share of the thing's outline taken, and the rows where most of it lies.
function bites(mask, width, height) {
  const thing = new Uint8Array(mask.length)
  for (let i = 0; i < mask.length; i++) thing[i] = mask[i] ? 0 : 1
  const found = pieces(thing, width, height)
  const gap = Math.ceil(0.01 * Math.max(width, height))
  let groups = found.pieces.filter((p) => p.size >= 0.002 * width * height).map((p) => ({ ...p, ids: [p.id] }))
  for (let joined = true; joined; ) {
    joined = false
    for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) {
      const one = groups[a], two = groups[b]
      if (one.left - gap > two.right || two.left - gap > one.right || one.top - gap > two.bottom || two.top - gap > one.bottom) continue
      groups[a] = { left: Math.min(one.left, two.left), top: Math.min(one.top, two.top), right: Math.max(one.right, two.right), bottom: Math.max(one.bottom, two.bottom), size: one.size + two.size, ids: [...one.ids, ...two.ids] }
      groups.splice(b, 1)
      b = a
      joined = true
    }
  }
  let taken = 0, size = 0
  const rows = new Map()
  for (const group of groups) {
    const own = new Set(group.ids)
    const w = group.right + 1 - group.left, h = group.bottom + 1 - group.top
    const first = new Int32Array(h).fill(-1), last = new Int32Array(h).fill(-1), top = new Int32Array(w).fill(-1), bottom = new Int32Array(w).fill(-1)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!own.has(found.label[(group.top + y) * width + group.left + x])) continue
      if (first[y] < 0) first[y] = x
      last[y] = x
      if (top[x] < 0) top[x] = y
      bottom[x] = y
    }
    for (let y = 0; y < h; y++) for (let x = first[y] + 1; x < last[y]; x++) {
      if (y <= top[x] || y >= bottom[x] || !mask[(group.top + y) * width + group.left + x]) continue
      taken++
      rows.set(group.top + y, (rows.get(group.top + y) || 0) + 1)
    }
    size += group.size
  }
  const where = [...rows.keys()].sort((a, b) => a - b)
  return { share: taken / Math.max(1, size + taken), taken, from: where[0], to: where[where.length - 1] }
}

// A probable soft shadow: pixels joined to the ground that are the ground's own colour made
// darker (a shadow keeps the hue of what it falls on), and darker by small steps (a soft shadow
// fades; the edge of a thing, even a grey one, jumps). `residual` is how far, in percent of the
// colour range, a pixel may stray from some darker shade of the ground; `step` how much darker
// one pixel may be than the one beside it, as a share of the ground's brightness. Returns the
// mask of those pixels (1 = shade), how many, and the rows its biggest patch spans (stray rim
// pixels along the thing's edge are counted, not reported).
function shade(data, width, height, channels, mask, colour, { residual = 1, step = 0.02 } = {}) {
  const g = colour, gg = g[0] * g[0] + g[1] * g[1] + g[2] * g[2]
  const limit = (residual / 100) * RANGE
  const dark = new Float32Array(mask.length) // how bright a shade of the ground each pixel is, 1 = the ground
  const shaded = (i) => {
    const r = data[i * channels], gr = data[i * channels + 1], b = data[i * channels + 2]
    const k = (r * g[0] + gr * g[1] + b * g[2]) / gg
    dark[i] = k
    return k > 0.3 && k < 1 && Math.hypot(r - k * g[0], gr - k * g[1], b - k * g[2]) <= limit
  }
  const out = new Uint8Array(mask.length)
  const queue = new Int32Array(mask.length)
  let end = 0
  for (let i = 0; i < mask.length; i++) if (mask[i]) { queue[end++] = i; shaded(i) }
  let count = 0
  for (let at = 0; at < end; at++) {
    const i = queue[at], x = i % width
    for (const j of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (j < 0 || j >= mask.length || mask[j] || out[j] || !shaded(j) || Math.abs(dark[i] - dark[j]) > step) continue
      out[j] = 1
      queue[end++] = j
      count++
    }
  }
  const biggest = count ? pieces(out, width, height).pieces[0] : null
  const big = biggest && biggest.size >= Math.max(50, 0.0005 * width * height)
  return { mask: out, count, top: big ? biggest.top : -1, bottom: big ? biggest.bottom : -1 }
}

// What a shadow to be dropped (`shadow` 1) would take from between the thing's own sides: its
// pixels that lie between the first and last pixel of the thing in their row. `mask` is all
// that goes (1). A shadow at the foot or beside the thing has none; one that runs up inside it
// (grey metal the ground's hue, fading into it) has many. Returns their share of the thing.
function between(mask, shadow, width, height) {
  let inside = 0, size = 0, from = -1, to = -1
  for (let y = 0; y < height; y++) {
    let first = -1, last = -1
    for (let x = 0; x < width; x++) if (!mask[y * width + x]) { if (first < 0) first = x; last = x; size++ }
    for (let x = first + 1; x < last; x++) if (shadow[y * width + x]) { inside++; if (from < 0) from = y; to = y }
  }
  return { share: inside / Math.max(1, size + inside), from, to }
}

// Where a shadow makes the thing look wider than it is: rows in which the thing with the shadow
// (`shadow` 1) reaches further than the thing alone, and further than the thing's usual width.
// `flood` is the ground (1). Returns null, or the rows, the widest reach and the usual width.
function foot(flood, shadow, width, height) {
  const alone = [], withShadow = []
  for (let y = 0; y < height; y++) {
    let a0 = -1, a1 = -1, b0 = -1, b1 = -1
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (flood[i]) continue
      if (b0 < 0) b0 = x
      b1 = x
      if (shadow[i]) continue
      if (a0 < 0) a0 = x
      a1 = x
    }
    const thing = a0 < 0 ? 0 : a1 + 1 - a0, both = b0 < 0 ? 0 : b1 + 1 - b0
    if (thing) alone.push(thing)
    withShadow.push(both > thing ? both : 0) // only rows the shadow widens
  }
  if (!alone.length) return null
  const body = [...alone].sort((p, q) => p - q)[alone.length >> 1]
  let from = -1, to = -1, widest = 0
  for (let y = 0; y < height; y++) if (withShadow[y] > body * 1.02) {
    if (from < 0) from = y
    to = y
    widest = Math.max(widest, withShadow[y])
  }
  return from < 0 ? null : { from, to, widest, body }
}

const hex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("")

const BITE = 0.001 // a share of the outline taken above this is a bite: clean cuts measured 0, a bitten one 2.5%

module.exports = { ground, cut, pieces, bites, shade, between, foot, hex, RANGE, BITE }

if (require.main === module) {
  const args = { _: [] }
  for (let index = 2; index < process.argv.length; index++) {
    const word = process.argv[index]
    if (!word.startsWith("--")) { args._.push(word); continue }
    const next = process.argv[index + 1]
    args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
  }
  const stop = (reason) => { console.error("cutout: " + reason); process.exit(1) }
  const photo = args._[0]
  if (!photo || !fs.existsSync(photo)) stop("give a photograph: node cutout.cjs <photo> [--tolerance 12] [--soft 1] [--out folder]")
  ;(async () => {
    const { sharp } = require("./site.cjs")
    const { data, info } = await sharp(photo).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const { width, height, channels } = info
    const tolerance = Number(args.tolerance || 12)
    const dropping = args.shadow === "drop"
    if (args.shadow && !dropping) stop('--shadow takes one word: "drop"')
    const made = await cut(sharp, data, width, height, channels, { tolerance, soft: Number(args.soft ?? 1), shadow: dropping })
    const share = (n) => Math.round(100 * n) + "%"
    console.log(`${path.basename(photo)}: ${width}x${height}, ground ${hex(made.colour)}, ${share(made.plain)} of the edge within ${tolerance}% of it`)
    if (made.plain < 0.9) stop(`the ground is not plain enough to trust: only ${share(made.plain)} of the edge is near one colour (nine tenths are needed). Photograph the thing on one plain sheet, evenly lit, filling no edge; or raise --tolerance and look hard at the result; or cut it out by hand or with a model (references/material-tools.md).`)
    let gone = 0
    for (const m of made.mask) gone += m
    if (gone > 0.995 * made.mask.length) stop("nothing is left once the ground is gone: the thing is too close to the ground's colour. Lower --tolerance, or photograph it on a ground of another colour.")
    // Did the flood bite into the thing? And is there a soft shadow, kept or to be dropped?
    const bit = bites(made.flood, width, height)
    const spread = foot(made.flood, made.shadows.mask, width, height)
    if (dropping) {
      const within = between(made.mask, made.shadows.mask, width, height)
      if (within.share > BITE) stop(`--shadow drop would take part of the thing with the shadow (${(100 * within.share).toFixed(1)}% of it, rows ${within.from} to ${within.to}, lies between the thing's own sides): here the shadow cannot be told from the thing by its colour. Nothing was written. Photograph it in soft light from all round (a light tent) so it casts none, or paint a mask by hand.`)
    }
    let left = width, top = height, right = -1, bottom = -1
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (made.rgba[(y * width + x) * 4 + 3] < 8) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
    const touches = [top === 0 && "top", bottom === height - 1 && "bottom", left === 0 && "left", right === width - 1 && "right"].filter(Boolean)
    const pad = 2
    const box = { left: Math.max(0, left - pad), top: Math.max(0, top - pad) }
    box.width = Math.min(width, right + pad + 1) - box.left
    box.height = Math.min(height, bottom + pad + 1) - box.top
    const folder = args.out || path.dirname(photo)
    fs.mkdirSync(folder, { recursive: true })
    const file = path.join(folder, path.basename(photo, path.extname(photo)) + ".cut.png")
    await sharp(made.rgba, { raw: { width, height, channels: 4 } }).extract(box).png().toFile(file)
    console.log(`took away ${share(gone / made.mask.length)} of the picture as ground; the thing is ${box.width}x${box.height}`)
    if (touches.length) console.log(`  the thing touches the ${touches.join(" and ")} edge: it may be cut off there`)
    if (bit.share > BITE) console.log(`  warning: the cut bit into the thing. ${(100 * bit.share).toFixed(1)}% of its outline (rows ${bit.from} to ${bit.to}) was taken as ground, because parts of it (lit metal, a pale lid) are within ${tolerance}% of the ground's colour. Try a lower --tolerance (${Math.max(2, Math.round(tolerance / 2))}), photograph it on a ground that contrasts with it, or paint a mask by hand; look at the cut-out before using it.`)
    const shadow = made.shadows.top >= 0
    if (dropping) console.log(shadow ? `  took away a soft shadow too: rows ${made.shadows.top} to ${made.shadows.bottom}` : "  no soft shadow was found to take away")
    else if (spread) console.log(`  warning: a soft shadow is kept as part of the thing: rows ${spread.from} to ${spread.to} reach ${spread.widest} px wide against the thing's usual ${spread.body} px. --shadow drop takes it away (it refuses if it cannot tell the shadow from the thing); or photograph it in soft light from all round, or paint a mask by hand.`)
    else if (shadow) console.log(`  warning: a soft shadow (rows ${made.shadows.top} to ${made.shadows.bottom}) is kept as part of the thing. --shadow drop takes it away.`)
    console.log("  kept as part of the thing: ground it closes round (the hole of a handle), and a shadow with a hard edge")
    console.log("wrote " + file)
  })().catch((error) => stop(error.message))
}
