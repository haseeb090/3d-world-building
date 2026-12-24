// What cut paper does in light. A sheet is drawn once as SVG (cut.cjs) and pressed into maps: its
// colour, the way each point of it leans (tooth and fibre, folds, the cut edge, a slight curl) and
// itself blurred by five steps, for its shadows. A frame is then an exposure: for every pixel the
// sheets from front to back, each lit by lamps that have a place in the theatre.
//
//   x, y   pixels of the picture; z: how far a sheet stands in front of the sky, in the same measure
//   key    a lamp in front of the sheets. A sheet's shadow falls on those behind it where the line
//          from the lamp puts it, softer the wider the gap
//   back   the moon or the sun itself, hung among the sheets: it shines through those in front of
//          it, warm and soft, with the shapes of whatever stands between
//
// All sums are in linear light. sharp turns the SVG into pixels, blurs masks and writes the files.
const GRAIN = 1024 // the paper's own surface repeats every so many pixels
const PAD = 128 // room round a mask for its blur
const SOFT = [2, 5, 12, 30, 72] // how soft the five shadow masks are, and what they are shrunk by
const SHRINK = [2, 4, 8, 16, 32]

const shared = (Type, length) => new Type(new SharedArrayBuffer(length * Type.BYTES_PER_ELEMENT))
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const LINEAR = Float32Array.from({ length: 1024 }, (_, k) => ((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(k / 1023))

// ------------------------------------------------------------------ the paper's surface
// Tooth, some thousands of fibres, and the cloudiness of the pulp: how each point leans (tilt, two
// numbers) and how light it is (tone). It wraps, so it can be laid down again and again.
function grain() {
  let seed = 20261
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const size = GRAIN
  const wrap = size - 1
  const blur = (from, sigma) => {
    const reach = Math.ceil(sigma * 2.6)
    const kernel = Array.from({ length: reach * 2 + 1 }, (_, k) => Math.exp(-((k - reach) ** 2) / (2 * sigma * sigma)))
    const total = kernel.reduce((a, b) => a + b)
    let source = from
    for (const step of [1, size]) {
      const to = new Float32Array(size * size)
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        let sum = 0
        for (let k = -reach; k <= reach; k++) sum += kernel[k + reach] * source[step === 1 ? y * size + ((x + k) & wrap) : ((y + k) & wrap) * size + x]
        to[y * size + x] = sum / total
      }
      source = to
    }
    return source
  }
  const noise = Float32Array.from({ length: size * size }, () => next() - 0.5)
  const fine = blur(noise, 0.95)
  const broad = blur(fine, 2)
  const fibre = new Float32Array(size * size)
  for (let n = 0; n < 4200; n++) {
    let [x, y, turn] = [next() * size, next() * size, next() * 6.283]
    const [bend, length, height] = [(next() - 0.5) * 0.09, 18 + next() * 70, 0.3 + next() ** 2 * 0.7]
    for (let k = 0; k < length; k++) {
      const at = (Math.floor(y) & wrap) * size + (Math.floor(x) & wrap)
      fibre[at] = Math.max(fibre[at], height * Math.sin((Math.PI * k) / length))
      x += Math.cos(turn)
      y += Math.sin(turn)
      turn += bend
    }
  }
  const strands = blur(fibre, 0.85)
  // The pulp's clouds are wide: worked out on a small square and stretched.
  const small = 64
  const patch = Float32Array.from({ length: small * small }, () => next() - 0.5)
  const cloud = (x, y) => {
    const u = (x / size) * small
    const v = (y / size) * small
    const i = u | 0
    const j = v | 0
    let a = u - i
    let b = v - j
    a *= a * (3 - 2 * a)
    b *= b * (3 - 2 * b)
    const above = (j % small) * small
    const below = ((j + 1) % small) * small
    const far = (i + 1) % small
    return (patch[above + (i % small)] * (1 - a) + patch[above + far] * a) * (1 - b) + (patch[below + (i % small)] * (1 - a) + patch[below + far] * a) * b
  }
  const height = new Float32Array(size * size)
  for (let k = 0; k < height.length; k++) height[k] = (fine[k] - broad[k]) * 1.5 + strands[k] * 0.5
  const tilt = shared(Float32Array, size * size * 2)
  const tone = shared(Float32Array, size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = y * size + x
    tilt[at * 2] = height[y * size + ((x - 1) & wrap)] - height[y * size + ((x + 1) & wrap)]
    tilt[at * 2 + 1] = height[((y - 1) & wrap) * size + x] - height[((y + 1) & wrap) * size + x]
    tone[at] = cloud(x, y) * 0.6 + cloud((x * 3) % size, (y * 3) % size) * 0.4 + (strands[at] - 0.12) * 0.5
  }
  return { tilt, tone }
}

// ------------------------------------------------------------------ a sheet, pressed
// drawing: what cut.cjs gives: { colour, tilt, score, lamp } as SVG text, all w x h.
// Kept from it: the box that holds paper (x0, y0, w, h), its alpha, colour and lean, and the masks.
async function press(sharp, drawing, { w, h, left = 0, top = 0, thick = 1, curl = 1, tooth = 1, blur = 0, core = 0.4, lay = 0 }, surface) {
  const plain = (buffer) => new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.length)
  const raw = async (svg) => (svg ? plain(await sharp(Buffer.from(svg), { limitInputPixels: false }).ensureAlpha().raw().toBuffer()) : null)
  const [colour, lean, score, lamp] = await Promise.all([raw(drawing.colour), raw(drawing.tilt), raw(drawing.score), raw(drawing.lamp)])
  // The mask is taken from the leaning picture: the colour's may carry shading past its edge.
  let mask = new Uint8Array(w * h)
  let [x0, y0, x1, y1] = [w, h, 0, 0]
  for (let y = 0, at = 0; y < h; y++) for (let x = 0; x < w; x++, at++) {
    const a = lean[at * 4 + 3]
    mask[at] = a
    if (a) {
      if (x < x0) x0 = x
      if (x >= x1) x1 = x + 1
      if (y < y0) y0 = y
      if (y >= y1) y1 = y + 1
    }
  }
  if (x1 <= x0) return null
  const grey = (data, width, height) => sharp(data, { raw: { width, height, channels: 1 } })
  const bytes = async (image) => plain(await image.extractChannel(0).raw().toBuffer())
  // Out of focus: colour, lean and mask all go soft together (the nearest leaves).
  if (blur) {
    for (const data of [colour, lean]) {
      for (let at = 0; at < w * h; at++) for (let c = 0; c < 3; c++) data[at * 4 + c] = (data[at * 4 + c] * mask[at] + (data === lean ? 128 : 0) * (255 - mask[at])) / 255
      data.set(await sharp(data, { raw: { width: w, height: h, channels: 4 } }).removeAlpha().blur(blur).ensureAlpha().raw().toBuffer())
    }
    mask = await bytes(grey(mask, w, h).blur(blur))
    for (let at = 0; at < w * h; at++) if (mask[at]) for (let c = 0; c < 3; c++) colour[at * 4 + c] = Math.min(255, (colour[at * 4 + c] * 255) / mask[at])
    const reach = Math.ceil(blur * 3)
    ;[x0, y0, x1, y1] = [Math.max(0, x0 - reach), Math.max(0, y0 - reach), Math.min(w, x1 + reach), Math.min(h, y1 + reach)]
  }
  const [edge, bow, pressed] = await Promise.all([bytes(grey(mask, w, h).blur(0.9 + thick * 0.35 + blur)), bytes(grey(mask, w, h).blur(11)), score && bytes(sharp(score, { raw: { width: w, height: h, channels: 4 } }).blur(0.8))])

  // Colour runs a little way out under the edge, so that a pixel shared with the next sheet is not
  // mixed with black.
  for (let pass = 0; pass < 2; pass++) {
    const filled = []
    for (let y = Math.max(1, y0 - 2); y < Math.min(h - 1, y1 + 2); y++) for (let x = Math.max(1, x0 - 2); x < Math.min(w - 1, x1 + 2); x++) {
      const at = y * w + x
      if (colour[at * 4 + 3]) continue
      const from = colour[(at - 1) * 4 + 3] ? at - 1 : colour[(at + 1) * 4 + 3] ? at + 1 : colour[(at - w) * 4 + 3] ? at - w : colour[(at + w) * 4 + 3] ? at + w : -1
      if (from >= 0) filled.push(at, from)
    }
    for (let k = 0; k < filled.length; k += 2) {
      for (let c = 0; c < 3; c++) colour[filled[k] * 4 + c] = colour[filled[k + 1] * 4 + c]
      colour[filled[k] * 4 + 3] = 1
    }
  }

  ;[x0, y0, x1, y1] = [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(w, x1 + 1), Math.min(h, y1 + 1)]
  const [bw, bh] = [x1 - x0, y1 - y0]
  const alpha = shared(Uint8Array, bw * bh)
  const skin = shared(Uint8Array, bw * bh * 5) // red, green, blue, lean across, lean down (128 is flat, 100 is a lean of one)
  const glow = lamp && shared(Uint8Array, bw * bh)
  const wrap = GRAIN - 1
  const rows = shared(Int16Array, bh * 2) // where each row's paper begins and ends
  for (let y = 0; y < bh; y++) {
    const sy = y + y0
    const up = Math.max(0, sy - 1) * w
    const down = Math.min(h - 1, sy + 1) * w
    const grainRow = ((sy + lay * 311) & wrap) * GRAIN
    let first = bw
    let end = 0
    for (let x = 0; x < bw; x++) {
      const sx = x + x0
      const from = sy * w + sx
      const to = y * bw + x
      const covered = mask[from]
      alpha[to] = covered
      if (glow) glow[to] = (lamp[from * 4] * lamp[from * 4 + 3]) / 255
      if (!covered && !colour[from * 4 + 3]) continue
      if (covered) {
        if (x < first) first = x
        end = x + 1
      }
      const l = sx ? from - 1 : from
      const r = sx < w - 1 ? from + 1 : from
      const u = up + sx
      const d = down + sx
      const g = grainRow + ((sx + lay * 523) & wrap)
      // The cut edge turns away from the sheet; the sheet itself lifts a little toward its edges.
      let nx = (lean[from * 4] - 128) / 100 + (edge[l] - edge[r]) * 0.0098 * thick + (bow[l] - bow[r]) * 0.021 * curl + surface.tilt[g * 2] * tooth
      let ny = (lean[from * 4 + 1] - 128) / 100 + (edge[u] - edge[d]) * 0.0098 * thick + (bow[u] - bow[d]) * 0.021 * curl + surface.tilt[g * 2 + 1] * tooth
      if (pressed) {
        nx += (pressed[l] - pressed[r]) * 0.016
        ny += (pressed[u] - pressed[d]) * 0.016
      }
      // Where it is cut, the paper's pale inside shows.
      const inside = clamp((1 - edge[from] / 255) * 2.1) * core
      const tone = 1 + surface.tone[g] * 0.1 * tooth
      for (let c = 0; c < 3; c++) {
        const value = colour[from * 4 + c]
        skin[to * 5 + c] = Math.min(255, Math.max(0, (value + (value * 0.55 + 112 - value) * inside) * tone))
      }
      skin[to * 5 + 3] = Math.min(255, Math.max(0, 128 + nx * 100))
      skin[to * 5 + 4] = Math.min(255, Math.max(0, 128 + ny * 100))
    }
    rows[y * 2] = first
    rows[y * 2 + 1] = end
  }

  // Its shadow masks. Where the paper runs out of the picture it is taken to go on.
  const wide = grey(mask, w, h).extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, extendWith: "copy" })
  const spread = await wide.extractChannel(0).raw().toBuffer()
  const soft = await Promise.all(SOFT.map(async (sigma, level) => {
    const scale = SHRINK[level]
    const [mw, mh] = [Math.ceil((w + PAD * 2) / scale), Math.ceil((h + PAD * 2) / scale)]
    const data = await bytes(grey(spread, w + PAD * 2, h + PAD * 2).resize(mw, mh, { fit: "fill", kernel: "linear" }).blur(Math.max(0.5, sigma / scale)))
    let [r0, r1] = [mh, 0]
    for (let row = 0; row < mh; row++) for (let col = 0; col < mw; col++) if (data[row * mw + col] > 1) {
      if (row < r0) r0 = row
      r1 = row + 1
      break
    }
    const kept = shared(Uint8Array, mw * mh)
    kept.set(data)
    return { data: kept, w: mw, h: mh, sx: (w + PAD * 2) / mw, sy: (h + PAD * 2) / mh, r0, r1 }
  }))
  return { x0: x0 + left, y0: y0 + top, w: bw, h: bh, rows, alpha, skin, glow, soft, left, top }
}

// ------------------------------------------------------------------ an exposure
const CURVE = (() => {
  // Highlights roll over as they do on film; blacks stay black. Indexed by the root of the light.
  const table = new Uint8Array(4096)
  for (let k = 0; k < table.length; k++) {
    const x = ((k / table.length) * 2.6) ** 2
    const y = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))
    table[k] = Math.round(255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055))
  }
  return table
})()

// leaves: far to near, each { sheet, z, at: [x, y] (where it has moved to), cam: [x, y] (how far the
//   camera's drift shifts it on the picture), opacity, casts (how much shadow it throws), lit (how
//   much of the lamps in front reaches it: one number, or one each for red, green and blue), thin,
//   air, self, lamp, shine }
// light: { keys, backs, ambient, air, airAt, exposure }
const COARSE = 4 // soft shadows are worked out at every fourth point and drawn between

// The rows below are small functions on purpose: the compiler keeps each of them fast.
// row[k] is multiplied by what one mask leaves of the light there.
function darken(row, lo, hi, step, y, shadow) {
  const { data, w, h, r0, r1, strength, u0, du, v0, dv } = shadow
  const v = v0 + dv * y
  if (v <= r0 - 1 || (v >= r1 && r1 < h)) return
  const cv = Math.min(h - 1.001, Math.max(0, v))
  const j = cv | 0
  const fv = cv - j
  const rowA = j * w
  const rowB = rowA + w
  const most = w - 1.001
  const stride = du * step
  for (let k = lo, u = u0 + stride * lo; k < hi; k++, u += stride) {
    const cu = u < 0 ? 0 : u > most ? most : u
    const i = cu | 0
    const fu = cu - i
    const a = data[rowA + i] + (data[rowA + i + 1] - data[rowA + i]) * fu
    const b = data[rowB + i] + (data[rowB + i + 1] - data[rowB + i]) * fu
    row[k] *= 1 - strength * (a + (b - a) * fv)
  }
}
function between(row, above, below, fv, lo, hi) {
  for (let x = lo; x < hi; x++) {
    const i = (x / COARSE) | 0
    const fu = x / COARSE - i
    const a = above[i] + (above[i + 1] - above[i]) * fu
    const b = below[i] + (below[i + 1] - below[i]) * fu
    row[x] = a + (b - a) * fv
  }
}
function coverRow(row, open, alpha, rowA, rowB, w00, w10, w01, w11, cut, from, to) {
  let lo = 1e9
  let hi = 0
  for (let x = from; x < to; x++) {
    let a = 0
    if (open[x] > 0.004) {
      a = alpha[rowA + x] * w00 + alpha[rowA + x + 1] * w10 + alpha[rowB + x] * w01 + alpha[rowB + x + 1] * w11
      if (a > 0) {
        if (lo > x) lo = x
        hi = x + 1
      }
    }
    row[x] = a * cut
  }
  return hi > lo ? [lo, hi] : null
}
function openRow(rows, cover, skin, rowA, rowB, w00, w10, w01, w11, closed, ambient, self, lo, hi) {
  const [gr, gg, gb, leanX, leanY] = rows
  const [ar, ag, ab] = ambient
  const [sr, sg, sb] = self
  for (let x = lo; x < hi; x++) {
    if (cover[x] === 0) continue
    const a = (rowA + x) * 5
    const b = (rowB + x) * 5
    const ny = (skin[a + 4] * w00 + skin[a + 9] * w10 + skin[b + 4] * w01 + skin[b + 9] * w11 - 128) * 0.01
    leanX[x] = (skin[a + 3] * w00 + skin[a + 8] * w10 + skin[b + 3] * w01 + skin[b + 8] * w11 - 128) * 0.01
    leanY[x] = ny
    const o = closed[x] * (1 - ny * 0.3) // the open is brighter overhead
    gr[x] = sr + ar * o
    gg[x] = sg + ag * o
    gb[x] = sb + ab * o
  }
}
function keyRow(rows, cover, shade, key, colour, z, y, lo, hi) {
  const [gr, gg, gb, leanX, leanY] = rows
  const [kr, kg, kb] = colour
  const kx = key.x
  const dy = key.y - y
  const dz = key.z - z
  const wide = key.reach * key.reach
  const deep = dz * dz
  for (let x = lo; x < hi; x++) {
    if (cover[x] === 0) continue
    const dx = kx - x
    const far = dx * dx + dy * dy
    const facing = dz + leanX[x] * dx + leanY[x] * dy
    if (facing <= 0) continue
    const e = (facing * shade[x] * wide) / (Math.sqrt(far + deep) * (wide + far))
    gr[x] += kr * e
    gg[x] += kg * e
    gb[x] += kb * e
  }
}
function backRow(rows, shade, back, spread, most, y, lo, hi) {
  const [gr, gg, gb] = rows
  const [br, bg, bb] = back.colour
  const bx = back.x
  const wide = spread * spread
  const dy = (back.y - y) * (back.y - y) + wide
  for (let x = lo; x < hi; x++) {
    const near = wide / (dy + (bx - x) * (bx - x))
    const e = most * shade[x] * near * Math.sqrt(near)
    gr[x] += br * e
    gg[x] += bg * e
    gb[x] += bb * e
  }
}
function glowRow(rows, cover, glow, rowA, rowB, w00, w10, w01, w11, lamp, shine, lo, hi) {
  const [gr, gg, gb] = rows
  const [lr, lg, lb] = lamp
  for (let x = lo; x < hi; x++) {
    if (cover[x] === 0) continue
    let g = (glow[rowA + x] * w00 + glow[rowA + x + 1] * w10 + glow[rowB + x] * w01 + glow[rowB + x + 1] * w11) / 255
    if (g === 0) continue
    if (shine) g *= Math.exp(-(((x - shine.x) / shine.reach) ** 2))
    gr[x] += lr * g
    gg[x] += lg * g
    gb[x] += lb * g
  }
}
// The light on a row is multiplied by its paper's colour.
function paperRow(rows, cover, skin, rowA, rowB, w00, w10, w01, w11, lo, hi) {
  const [gr, gg, gb] = rows
  for (let x = lo; x < hi; x++) {
    if (cover[x] === 0) continue
    const a = (rowA + x) * 5
    const b = (rowB + x) * 5
    gr[x] *= LINEAR[((skin[a] * w00 + skin[a + 5] * w10 + skin[b] * w01 + skin[b + 5] * w11) * 4.01) | 0]
    gg[x] *= LINEAR[((skin[a + 1] * w00 + skin[a + 6] * w10 + skin[b + 1] * w01 + skin[b + 6] * w11) * 4.01) | 0]
    gb[x] *= LINEAR[((skin[a + 2] * w00 + skin[a + 7] * w10 + skin[b + 2] * w01 + skin[b + 7] * w11) * 4.01) | 0]
  }
}
// And laid under whatever is there already. Returns how many points it closed.
function layRow(rows, sums, open, cover, air, haze, lo, hi) {
  const [gr, gg, gb] = rows
  const [red, green, blue] = sums
  const [hr, hg, hb] = haze
  let shut = 0
  for (let x = lo; x < hi; x++) {
    const c = cover[x]
    if (c === 0) continue
    const k = open[x] * c
    const clear = k * (1 - air)
    const thick = k * air
    red[x] += gr[x] * clear + hr * thick
    green[x] += gg[x] * clear + hg * thick
    blue[x] += gb[x] * clear + hb * thick
    open[x] -= k
    if (open[x] <= 0.004) shut++
  }
  return shut
}
function develop(out, sums, y, W, exposure) {
  const [red, green, blue] = sums
  const scale = (exposure * CURVE.length * CURVE.length) / (2.6 * 2.6)
  const top = CURVE.length - 1
  for (let x = 0, at = y * W * 3; x < W; x++, at += 3) {
    out[at] = CURVE[Math.min(top, Math.sqrt(red[x] * scale) | 0)]
    out[at + 1] = CURVE[Math.min(top, Math.sqrt(green[x] * scale) | 0)]
    out[at + 2] = CURVE[Math.min(top, Math.sqrt(blue[x] * scale) | 0)]
  }
}

function expose({ W, H }, leaves, light, out) {
  const n = leaves.length
  const columns = Math.ceil(W / COARSE) + 2
  // The shadows on one sheet from one lamp, worked out once for the whole picture. Each is a mask,
  // how dark it is, and where a point of the picture falls on it: u = u0 + du x, v = v0 + dv y.
  const group = (casts) => {
    const [hard, soft] = [[], []]
    for (const { sheet, sigma, strength, s, x, y, at = [0, 0], cam = [0, 0] } of casts) {
      let level = 0
      while (level < SOFT.length - 2 && sigma > SOFT[level + 1]) level++
      const k = clamp((sigma - SOFT[level]) / (SOFT[level + 1] - SOFT[level]))
      for (const [q, part] of [[level, 1 - k], [level + 1, k]]) {
        const { data, w, h, sx, sy, r0, r1 } = sheet.soft[q]
        if (part * strength < 0.012 || r1 <= r0) continue
        ;(q ? soft : hard).push({
          data, w, h, r0, r1, strength: (strength * part) / 255,
          u0: (-cam[0] * (1 - s) + x * s - at[0] - sheet.left + PAD + 0.5) / sx - 0.5, du: (1 - s) / sx,
          v0: (-cam[1] * (1 - s) + y * s - at[1] - sheet.top + PAD + 0.5) / sy - 0.5, dv: (1 - s) / sy,
        })
      }
    }
    return { hard, soft, y: -99, above: new Float32Array(columns), below: new Float32Array(columns), row: new Float32Array(W) }
  }
  const shadeRow = (set, lo, hi, y) => {
    const { row, hard, soft } = set
    const base = y - (y % COARSE)
    if (set.y !== base) {
      const fill = (to, at) => {
        to.fill(1)
        for (const one of soft) darken(to, 0, columns, COARSE, at, one)
      }
      ;[set.above, set.below] = [set.below, set.above]
      if (set.y !== base - COARSE) fill(set.above, base)
      fill(set.below, base + COARSE)
      set.y = base
    }
    between(row, set.above, set.below, (y - base) / COARSE, lo, hi)
    for (const one of hard) darken(row, lo, hi, 1, y, one)
    return row
  }

  const plan = leaves.map((leaf, index) => {
    const { z, cam, lit = 1 } = leaf
    const nearer = leaves.slice(index + 1).filter(({ casts }) => casts !== 0)
    const shadow = ({ sheet, at, casts = 1, opacity = 1 }, rest) => ({ sheet, at, cam, strength: casts * opacity, ...rest })
    return {
      colours: light.keys.map((key) => key.colour.map((c, q) => c * (lit[q] ?? lit))),
      // From each lamp in front: a nearer sheet's shadow lies where the line from the lamp puts it.
      keys: light.keys.map((key) => group(nearer.map((near) => {
        const s = (near.z - z) / (key.z - z)
        return shadow(near, { s, sigma: 1.4 + s * key.r, x: key.x, y: key.y })
      }))),
      // From the open: the nearest few sheets close it in.
      hollow: group(nearer.slice(0, 4).map((near, k) => ({ ...shadow(near, { s: 0, sigma: 3.4 + (near.z - z) * 0.3, x: 0, y: 0 }), strength: (0.74 - k * 0.1) * (near.casts ?? 1) * (near.opacity ?? 1) }))),
      // From behind, through thin paper: the shapes between it and the lamp, thrown larger.
      backs: light.backs.map((back) => (leaf.thin && back.z < z ? group(leaves.slice(0, index).filter((far) => far.z > back.z && far.casts !== 0).map((far) => {
        const s = (z - far.z) / (z - back.z)
        return { ...shadow(far, { s, sigma: 2 + (z - far.z) * 0.14, x: back.x, y: back.y }), strength: (1 - (far.thin || 0) * 0.85) * (far.opacity ?? 1) }
      })) : null)),
    }
  })

  const [open, cover, ...rest] = Array.from({ length: 10 }, () => new Float32Array(W))
  const [sums, rows] = [rest.slice(0, 3), rest.slice(3)]
  const dark = [0, 0, 0]
  for (let y = 0; y < H; y++) {
    open.fill(1)
    for (const sum of sums) sum.fill(0)
    let left = W
    for (let index = n - 1; index >= 0 && left > 0; index--) {
      const leaf = leaves[index]
      const { sheet, z } = leaf
      const [mx, my] = leaf.at || dark
      const [cx, cy] = leaf.cam || dark
      const v = y - cy - my - sheet.y0
      const j = Math.floor(v)
      if (j < -1 || j >= sheet.h) continue
      const fv = v - j
      const u = -cx - mx - sheet.x0
      const i = Math.floor(u)
      const fu = u - i
      const { alpha, skin, w } = sheet
      const [above, below] = [Math.max(0, j), Math.min(sheet.h - 1, j + 1)]
      const rowA = above * w + i
      const rowB = below * w + i
      const w00 = (1 - fu) * (1 - fv)
      const w10 = fu * (1 - fv)
      const w01 = (1 - fu) * fv
      const w11 = fu * fv
      const from = Math.max(0, -i, Math.min(sheet.rows[above * 2], sheet.rows[below * 2]) - 1 - i)
      const to = Math.min(W, w - 1 - i, Math.max(sheet.rows[above * 2 + 1], sheet.rows[below * 2 + 1]) - i)
      const seen = coverRow(cover, open, alpha, rowA, rowB, w00, w10, w01, w11, (leaf.opacity ?? 1) / 255, from, to)
      if (!seen) continue
      const [lo, hi] = seen
      const { colours, keys, hollow, backs } = plan[index]
      const closed = shadeRow(hollow, lo, hi, y)
      openRow(rows, cover, skin, rowA, rowB, w00, w10, w01, w11, closed, light.ambient, leaf.self ? leaf.self(y) : dark, lo, hi)
      for (let k = 0; k < keys.length; k++) keyRow(rows, cover, shadeRow(keys[k], lo, hi, y), light.keys[k], colours[k], z, y, lo, hi)
      for (let k = 0; k < backs.length; k++) {
        const back = light.backs[k]
        if (backs[k]) backRow(rows, shadeRow(backs[k], lo, hi, y), back, back.r + (z - back.z) * 1.4, leaf.thin, y, lo, hi)
        else if (leaf.self) backRow(rows, closed, back, back.halo, 1, y, lo, hi)
      }
      paperRow(rows, cover, skin, rowA, rowB, w00, w10, w01, w11, lo, hi)
      if (leaf.lamp && sheet.glow) glowRow(rows, cover, sheet.glow, rowA, rowB, w00, w10, w01, w11, leaf.lamp, leaf.shine, lo, hi)
      left -= layRow(rows, sums, open, cover, leaf.air ? Math.min(1, leaf.air * light.airAt(y)) : 0, light.air, lo, hi)
    }
    develop(out, sums, y, W, light.exposure)
  }
  return out
}

module.exports = { grain, press, expose }
