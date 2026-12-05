// The outline of a round thing (a bottle, a jar, a cup) as a lathe profile, read from a
// photograph of it standing upright on a plain ground, or from a cut-out PNG.
//   node profile.cjs <photo> [--height 230] [--detail 0.3] [--tolerance 12] [--shadow drop] [--foot cut] [--out folder]
//
// Prints [[radius, height], ...] from the bottom to the top, as build.js's `lathe` and three's
// LatheGeometry take it, starting and ending on the axis so the shape is closed. Without
// --height the thing's height is 1; with it, the figures are in that unit (millimetres, say).
// --detail is how far, in percent of the height, the few points kept may stray from the outline.
//
// The radius of each row is the narrower of its two sides, measured from the thing's middle: a
// handle, a spout or a shadow on one side is left out. The photograph should be taken square on,
// from half the thing's height, from as far back as the lens allows: from close or from above,
// the top and the bottom come out as curves and the profile bends with them.
//
// Writes <name>.profile.json and <name>.profile.png (the outline drawn over the photograph).
// Refuses when there is no plain ground (cutout.cjs says why), when the thing runs off the
// picture, or when its two sides disagree too much to be one turned shape.
//
// Warns, and still writes, when the cut bit into the thing (cutout.cjs's check), when the foot is
// wider than the body just above it (a shadow kept as part of the thing, most often: --foot cut
// trims those rows to the body's radius), and at a notch narrower than the outline on both sides
// of it (lit metal taken as ground, most often). --tolerance and --shadow drop are cutout.cjs's.
const fs = require("fs")
const path = require("path")
const { cut, pieces, bites, hex, BITE } = require("./cutout.cjs")

// Keep the fewest points that stay within `epsilon` of the line (Ramer, Douglas and Peucker).
function fewer(points, epsilon) {
  if (points.length < 3) return points
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1]
  const length = Math.hypot(bx - ax, by - ay) || 1
  let far = 0, at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = Math.abs((by - ay) * points[i][0] - (bx - ax) * points[i][1] + bx * ay - by * ax) / length
    if (d > far) { far = d; at = i }
  }
  if (far <= epsilon) return [points[0], points[points.length - 1]]
  return [...fewer(points.slice(0, at + 1), epsilon).slice(0, -1), ...fewer(points.slice(at), epsilon)]
}

// Radii a row, listed from the bottom up. The foot (the lowest 6% of rows) against the body just
// above it (the next 10%): rows of the foot more than 5% wider than the body's median radius.
// Returns null, or those rows (counted from the bottom), the widest radius and the body's.
function flare(r) {
  const n = r.length, footEnd = Math.ceil(0.06 * n), bodyEnd = Math.ceil(0.16 * n)
  if (bodyEnd - footEnd < 3) return null
  const body = r.slice(footEnd, bodyEnd).sort((a, b) => a - b)[(bodyEnd - footEnd) >> 1]
  let from = -1, to = -1, widest = 0
  for (let i = 0; i < footEnd; i++) if (r[i] > body * 1.05) {
    if (from < 0) from = i
    to = i
    widest = Math.max(widest, r[i])
  }
  return from < 0 ? null : { from, to, widest, body }
}

// Notches: runs of rows narrower than 85% of the outline on both sides of them, looking a
// thirtieth of the height up and down. Returns [{ from, to, narrowest, around }], from the bottom.
function notches(r) {
  const n = r.length, reach = Math.max(3, Math.round(0.03 * n))
  const found = []
  for (let i = 1; i < n - 1; i++) {
    let below = 0, above = 0
    for (let j = Math.max(0, i - reach); j < i; j++) below = Math.max(below, r[j])
    for (let j = i + 1; j <= Math.min(n - 1, i + reach); j++) above = Math.max(above, r[j])
    const around = Math.min(below, above)
    if (!(r[i] < 0.85 * around)) continue
    const last = found[found.length - 1]
    if (last && last.to === i - 1) { last.to = i; last.narrowest = Math.min(last.narrowest, r[i]); last.around = Math.max(last.around, around) }
    else found.push({ from: i, to: i, narrowest: r[i], around })
  }
  return found
}

module.exports = { fewer, flare, notches }

if (require.main === module) {
  const args = { _: [] }
  for (let index = 2; index < process.argv.length; index++) {
    const word = process.argv[index]
    if (!word.startsWith("--")) { args._.push(word); continue }
    const next = process.argv[index + 1]
    args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
  }
  const stop = (reason) => { console.error("profile: " + reason); process.exit(1) }
  const photo = args._[0]
  if (!photo || !fs.existsSync(photo)) stop("give a photograph: node profile.cjs <photo> [--height 230] [--detail 0.3] [--out folder]")
  if (args.shadow && args.shadow !== "drop") stop('--shadow takes one word: "drop"')
  if (args.foot && args.foot !== "cut") stop('--foot takes one word: "cut"')

  ;(async () => {
    const { sharp } = require("./site.cjs")
    const { data, info } = await sharp(photo).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const { width, height } = info
    // A cut-out says what is thing by its alpha; a photograph, by its ground.
    let clear = 0
    for (let i = 3; i < data.length; i += 4) if (data[i] < 128) clear++
    let alpha
    if (clear > 0.01 * width * height) {
      alpha = (i) => data[i * 4 + 3]
      console.log(`${path.basename(photo)}: ${width}x${height}, a cut-out (${Math.round((100 * clear) / (width * height))}% clear)`)
    } else {
      const made = await cut(sharp, data, width, height, 4, { tolerance: Number(args.tolerance || 12), soft: 0, shadow: args.shadow === "drop" })
      console.log(`${path.basename(photo)}: ${width}x${height}, ground ${hex(made.colour)}, ${Math.round(100 * made.plain)}% of the edge near it`)
      if (made.plain < 0.9) stop("the ground is not plain enough to trust (run cutout.cjs for the full reason), so the outline cannot be found. Photograph the thing on one plain sheet, or cut it out first.")
      alpha = (i) => made.rgba[i * 4 + 3]
      const bit = bites(made.flood, width, height)
      if (bit.share > BITE) console.log(`  warning: the cut bit into the thing (${(100 * bit.share).toFixed(1)}% of its outline, rows ${bit.from} to ${bit.to}); run cutout.cjs on it for the reason and what to try`)
      if (args.shadow !== "drop" && made.shadows.top >= 0) console.log(`  warning: a soft shadow (rows ${made.shadows.top} to ${made.shadows.bottom}) is read as part of the thing; --shadow drop takes it away`)
    }
    const mask = new Uint8Array(width * height)
    for (let i = 0; i < mask.length; i++) mask[i] = alpha(i) >= 128 ? 1 : 0
    const found = pieces(mask, width, height)
    const thing = found.pieces[0]
    if (!thing || thing.size < 0.005 * width * height) stop("no thing was found on the ground.")
    if (found.pieces.length > 1 && found.pieces[1].size > 0.1 * thing.size) console.log(`  ${found.pieces.length - 1} other things are on the ground too: the biggest is read, the rest left out`)
    if (thing.top === 0) stop("the thing runs off the top of the picture: its full height is needed. Step back and photograph it again.")
    if (thing.left === 0 && thing.right === width - 1) stop("the thing runs off both sides of the picture.")

    // Each row's two edges, then the middle the rows agree on.
    const rows = []
    for (let y = thing.top; y <= thing.bottom; y++) {
      let left = -1, right = -1
      for (let x = thing.left; x <= thing.right; x++) if (found.label[y * width + x] === thing.id) { if (left < 0) left = x; right = x }
      if (left >= 0) rows.push({ y, left, right: right + 1 })
    }
    // The middle most rows share: a handle or a spout moves its own rows' middles, each by a
    // different amount, so they do not outvote the rest.
    const near = Math.max(2, 0.015 * (thing.right + 1 - thing.left))
    const middles = rows.map((row) => (row.left + row.right) / 2)
    let axis = 0, best = -1
    for (const m of new Set(middles)) {
      let votes = 0
      for (const other of middles) if (Math.abs(other - m) <= near) votes++
      if (votes > best) { best = votes; axis = m }
    }
    const voters = middles.filter((m) => Math.abs(m - axis) <= near).sort((a, b) => a - b)
    axis = voters[voters.length >> 1]
    // A turned thing photographed straight on has most of its rows centred there. Tilted, at an
    // angle, or not turned at all, it has few.
    const share = best / rows.length
    if (share < 0.3) stop(`its two sides disagree: only ${Math.round(100 * share)}% of its rows share one middle. It is not upright, it was photographed from an angle, or it is not a turned shape. Photograph it standing straight, square on.`)
    if (share < 0.95) console.log(`  on ${Math.round(100 * (1 - share))}% of the rows one side reaches further (a handle, a spout, a shadow): the narrower side is used there`)

    // Radius a row, smoothed over three rows; then the fewest points that keep the outline.
    const tall = thing.bottom + 1 - thing.top
    const radius = rows.map((row) => Math.max(0, Math.min(row.right - axis, axis - row.left)))
    const smooth = radius.map((r, i) => (radius[Math.max(0, i - 1)] + r + radius[Math.min(radius.length - 1, i + 1)]) / 3).reverse()
    const heightOf = (i) => thing.bottom + 1 - rows[rows.length - 1 - i].y // smooth[i] is i rows up from the bottom
    const size = (v) => (args.height ? ((v * Number(args.height)) / tall).toFixed(1) : (v / tall).toFixed(3))
    const wide = flare(smooth)
    if (wide) {
      console.log(`  warning: the foot is wider than the body above it: from height ${size(heightOf(wide.from))} to ${size(heightOf(wide.to))} the radius reaches ${size(wide.widest)} against the body's ${size(wide.body)}. A shadow kept as part of the thing, most often (--shadow drop); a real foot (a glass, a vase) is fine.` + (args.foot === "cut" ? " --foot cut: drawn straight down at the body's radius." : " --foot cut draws it straight down at the body's radius."))
      // shortcut: the thing's real bottom cannot be found inside a shadow, so the height still counts the shadow's rows.
      if (args.foot === "cut") for (let i = 0; i <= wide.to || smooth[i] > wide.body; i++) smooth[i] = wide.body
      if (args.foot === "cut") console.log("  the height still counts the shadow's rows, so the shape is that much too tall; --shadow drop, where it works, finds the real bottom")
    }
    for (const notch of notches(smooth)) console.log(`  warning: a notch from height ${size(heightOf(notch.from))} to ${size(heightOf(notch.to))}: the radius drops to ${size(notch.narrowest)} where the outline either side is ${size(notch.around)}. Lit metal or a pale part taken as ground, most often: look at the check picture, cut again with a lower --tolerance, or ignore it if the thing has a groove there.`)
    const outline = smooth.map((r, i) => [r, heightOf(i)])
    const kept = fewer([[0, 0], ...outline, [0, tall]], (Number(args.detail || 0.3) / 100) * tall)
    const unit = args.height ? Number(args.height) / tall : 1 / tall
    const round = (v) => Math.round(v * unit * 10000) / 10000
    const profile = kept.map(([r, h]) => [round(r), round(h)])

    const folder = args.out || path.dirname(photo)
    fs.mkdirSync(folder, { recursive: true })
    const base = path.join(folder, path.basename(photo, path.extname(photo)))
    fs.writeFileSync(base + ".profile.json", JSON.stringify({ profile, unit: args.height ? "as --height" : "height 1", from: path.basename(photo), pixels: { height: tall, axis } }, null, 1) + "\n")

    // The check: the profile turned back into an outline, both sides, over the photograph.
    const side = (sign) => kept.map(([r, h]) => `${(axis + sign * r).toFixed(1)},${(thing.bottom + 1 - h).toFixed(1)}`).join(" ")
    const stroke = Math.max(2, Math.round(width / 400))
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <line x1="${axis}" y1="${thing.top - 20}" x2="${axis}" y2="${thing.bottom + 20}" stroke="#ffffff" stroke-width="${stroke}" stroke-dasharray="${stroke * 4}"/>
      <polyline points="${side(1)}" fill="none" stroke="#111111" stroke-width="${stroke * 3}"/><polyline points="${side(-1)}" fill="none" stroke="#111111" stroke-width="${stroke * 3}"/>
      <polyline points="${side(1)}" fill="none" stroke="#18c7e6" stroke-width="${stroke}"/><polyline points="${side(-1)}" fill="none" stroke="#18c7e6" stroke-width="${stroke}"/>
      ${kept.map(([r, h]) => `<circle cx="${axis + r}" cy="${thing.bottom + 1 - h}" r="${stroke * 2.5}" fill="#18c7e6" stroke="#111111" stroke-width="${stroke}"/>`).join("")}
    </svg>`
    await sharp(data, { raw: info }).flatten({ background: "#808080" }).composite([{ input: Buffer.from(svg) }]).png().toFile(base + ".profile.png")

    console.log(`the thing is ${tall} px tall; its middle is at x ${axis}; ${profile.length} points kept from ${rows.length} rows`)
    console.log(JSON.stringify(profile))
    console.log("wrote " + base + ".profile.json and .profile.png: look at the outline over the photograph before using it")
  })().catch((error) => stop(error.message))
}
