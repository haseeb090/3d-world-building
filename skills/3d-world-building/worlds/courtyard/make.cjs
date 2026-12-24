// The stand-in scan: a walled courtyard garden as gaussian splats, computed when the site is
// made, so the example brings no scan of anybody's real place. It is written as SPZ, the way a
// phone's scan app exports it, and lit once, for good, as a scan is: the sun comes low through a
// maple, everything shades what is behind it, and the gravel gives light back.
//
// How it is made: every surface is laid with small flat splats (the finer the nearer the ride
// passes), the sun is looked for from each one through a map of what stands in its way, and the
// light of the sky and of the lit ground is gathered on a grid. It is laid twice: once as fine as a
// desktop can show, and once coarser, a third of the splats, for phones (Garden.js asks for that
// one). About half a minute.
//
// A site with the owner's own scan (new-site.cjs --world courtyard --scan room.ply) gets no
// stand-in: the place kit's setup has put their file in public/place/ and written its line into
// scan.js, and this swaps the garden's world, pages and words for a bare room (bare/) that
// draws that scan alone, for the site to be built round.
const fs = require("fs")
const path = require("path")
const zlib = require("zlib")
const PLAN = require("./files/components/journey/world/plan.cjs")

// ---------- numbers ----------
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => times(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))
const linear = (hex) => [1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2)

let state = 20261
const rnd = () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const spread = (by) => (rnd() * 2 - 1) * by

const PERM = new Uint8Array(512)
for (let i = 0; i < 256; i++) PERM[i] = i
for (let i = 255; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1))
  const kept = PERM[i]
  PERM[i] = PERM[j]
  PERM[j] = kept
}
for (let i = 0; i < 256; i++) PERM[i + 256] = PERM[i]
const slope = (h, x, y, z) => {
  const u = h < 8 ? x : y
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v)
}
// Smooth noise, about -1 to 1.
function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z)
  x -= X
  y -= Y
  z -= Z
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10)
  const a = PERM[X & 255] + (Y & 255), b = PERM[(X + 1) & 255] + (Y & 255), k = Z & 255
  const aa = PERM[a & 511] + k, ab = PERM[(a + 1) & 511] + k, ba = PERM[b & 511] + k, bb = PERM[(b + 1) & 511] + k
  const g = (at, dx, dy, dz) => slope(PERM[at & 511] & 15, dx, dy, dz)
  return mix(
    mix(mix(g(aa, x, y, z), g(ba, x - 1, y, z), u), mix(g(ab, x, y - 1, z), g(bb, x - 1, y - 1, z), u), v),
    mix(mix(g(aa + 1, x, y, z - 1), g(ba + 1, x - 1, y, z - 1), u), mix(g(ab + 1, x, y - 1, z - 1), g(bb + 1, x - 1, y - 1, z - 1), u), v),
    w
  )
}
const fbm = (x, y, z = 0, octaves = 4) => {
  let sum = 0
  for (let k = 0, by = 0.5; k < octaves; k++, by *= 0.5) {
    sum += by * noise(x, y, z)
    x *= 2.03
    y *= 2.03
    z *= 2.03
  }
  return sum
}
// A value read off [[x, value], ...], eased between them.
const along = (stops, x) => {
  if (x <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) if (x <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], smooth(stops[i - 1][0], stops[i][0], x))
  return stops[stops.length - 1][1]
}

// ---------- the splats ----------
// What a splat is of says how it takes the light: SOLID stops the sun; a LEAF lets some through
// and glows with it; FUZZ (the tips of the moss) stands every way and stops nothing; FAR (the
// bamboo over the wall) brings the light it has; GHOST is a thing that is built later, in the
// world file, and is here for its shade alone.
const SOLID = 0, LEAF = 1, FUZZ = 2, FAR = 3, GHOST = 4
// A hard one is drawn as an ellipse with an edge (Garden.js); a soft one fades from its middle.
const HARD = 255, SOFT = 246
const MOST = 2400000 // (what is split and what is built take room too: the scan itself is about half of it)
const AT = new Float32Array(MOST * 3) // middle
const UP = new Float32Array(MOST * 3) // the way it faces
const ALONG = new Float32Array(MOST * 3) // its long way
const SIZE = new Float32Array(MOST * 3) // half its length, width and thickness
const TINT = new Float32Array(MOST * 3) // what it is painted, then what it shows
const KIND = new Uint8Array(MOST)
const ALPHA = new Uint8Array(MOST)
let count = 0
function put(p, n, t, a, b, tint, kind = SOLID, alpha = SOFT, thick = 0.0007) {
  if (count === MOST) throw new Error("courtyard: more splats than there is room for")
  const i = count++
  const k = i * 3
  AT[k] = p[0]
  AT[k + 1] = p[1]
  AT[k + 2] = p[2]
  UP[k] = n[0]
  UP[k + 1] = n[1]
  UP[k + 2] = n[2]
  // Squared up against the way it faces.
  const off = dot(t, n)
  const s = unit([t[0] - n[0] * off, t[1] - n[1] * off, t[2] - n[2] * off])
  ALONG[k] = s[0]
  ALONG[k + 1] = s[1]
  ALONG[k + 2] = s[2]
  SIZE[k] = a
  SIZE[k + 1] = b
  SIZE[k + 2] = thick
  TINT[k] = tint[0]
  TINT[k + 1] = tint[1]
  TINT[k + 2] = tint[2]
  KIND[i] = kind
  ALPHA[i] = alpha
}
// How much coarser than the full scan the one being laid is.
let grain = 1
// How far the nearest place the visitor looks from is.
const eyes = PLAN.EYES
const reach = (x, y, z) => {
  let least = 99
  for (const eye of eyes) least = Math.min(least, Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z))
  return Math.max(1.2, least)
}
const across = (n) => unit(Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n))

// A surface, laid with splats: `at(u, v)` gives its points for u and v from 0 to 1, `tint(p, n,
// u, v)` its colour. `size`: metres between splats, or left out for as fine as its distance asks.
// It faces the way u turns into v, or the other (`flip`), or away from a point (`from`). `lift`:
// metres it lies off the surface; `vary`: how much smaller than the rest a splat may be, 0 to 1.
const EPS = 1e-3
function surface(at, tint, { size, by = 0.0042, least = 0.009, stretch = 1, kind = SOLID, alpha = SOFT, fill = 0.92, flip = false, from, skip, thick, jitter = 0.5, lift = 0, vary = 0 } = {}) {
  // Measured across the middle, so a patch wants to be about as wide at its ends.
  const m = at(0.5, 0.5)
  const long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  let wide = 0, tall = 0
  for (let k = 0; k < 8; k++) {
    wide += long(at(k / 8, 0.5), at((k + 1) / 8, 0.5))
    tall += long(at(0.5, k / 8), at(0.5, (k + 1) / 8))
  }
  const step = grain * (size || Math.max(least, reach(m[0], m[1], m[2]) * by))
  const nu = Math.max(1, Math.round(wide / (step * stretch))), nv = Math.max(1, Math.round(tall / step))
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = clamp((i + 0.5 + spread(jitter * 0.5)) / nu, EPS, 1 - 2 * EPS), v = clamp((j + 0.5 + spread(jitter * 0.5)) / nv, EPS, 1 - 2 * EPS)
    const p = at(u, v), a = at(u + EPS, v), b = at(u, v + EPS)
    const du = [(a[0] - p[0]) / EPS, (a[1] - p[1]) / EPS, (a[2] - p[2]) / EPS], dv = [(b[0] - p[0]) / EPS, (b[1] - p[1]) / EPS, (b[2] - p[2]) / EPS]
    let n = unit(cross(du, dv))
    if (from ? dot(n, [p[0] - from[0], p[1] - from[1], p[2] - from[2]]) < 0 : flip) n = times(n, -1)
    if (skip && skip(p, n, u, v)) continue
    // (At a step in the surface the slope has no end: no splat is longer than two and a half gaps.)
    const la = Math.min(Math.hypot(...du) / nu, step * stretch * 2.5), lb = Math.min(Math.hypot(...dv) / nv, step * 2.5)
    if (la < 1e-5 && lb < 1e-5) continue
    if (lift) for (let k = 0; k < 3; k++) p[k] += n[k] * lift
    const own = vary ? fill * (1 - vary * rnd()) : fill
    put(p, n, la > 1e-5 ? du : cross(n, dv), Math.max(la, 0.002) * own, Math.max(lb, 0.002) * own, tint(p, n, u, v), kind, alpha, thick)
  }
}
// A bar round `points` ([x, y, z, radius]): a limb, a pole.
function bar(points, tint, options = {}) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const s = across(way), o = cross(way, s)
    surface((u, v) => {
      const r = mix(a[3], b[3], u), c = Math.cos(v * 6.2832) * r, d = Math.sin(v * 6.2832) * r
      return [mix(a[0], b[0], u) + s[0] * c + o[0] * d, mix(a[1], b[1], u) + s[1] * c + o[1] * d, mix(a[2], b[2], u) + s[2] * c + o[2] * d]
    }, tint, { flip: true, ...options })
  }
}
// The six sides of a thing built later.
function ghost(x0, y0, z0, x1, y1, z1, tint = [0.1, 0.08, 0.06]) {
  const face = (at) => surface(at, () => tint, { kind: GHOST, size: 0.03, fill: 1 })
  for (const x of [x0, x1]) face((u, v) => [x, mix(y0, y1, u), mix(z0, z1, v)])
  for (const y of [y0, y1]) face((u, v) => [mix(x0, x1, u), y, mix(z0, z1, v)])
  for (const z of [z0, z1]) face((u, v) => [mix(x0, x1, u), mix(y0, y1, v), z])
}

const H = PLAN.HALF

// ---------- the ground ----------
// Moss comes down from the left and the back to a shore; past it lies the gravel, with one island.
const SHORE = [[-4.6, 3], [-3.3, 2.25], [-1.8, 1.05], [-0.4, -0.3], [1.1, -1.7], [2.8, -2.5], [4.6, -2.95]]
const ISLES = [{ x: 2.35, z: -0.35, a: 0.98, b: 0.6, turn: 0.25 }, { x: 3.0, z: 2.55, a: 0.42, b: 0.34, turn: -0.3 }]
// How deep inside the moss a place is, in metres; below 0 it is on the gravel, that far from it.
function moss(x, z) {
  let m = (along(SHORE, x) - z) * 0.74 + 0.1 * noise(x * 1.7, z * 1.7, 3)
  for (const isle of ISLES) {
    const c = Math.cos(isle.turn), s = Math.sin(isle.turn), dx = x - isle.x, dz = z - isle.z
    const u = (c * dx + s * dz) / isle.a, v = (-s * dx + c * dz) / isle.b
    m = Math.max(m, (1 - Math.hypot(u, v)) * Math.min(isle.a, isle.b) * 1.15 + 0.03 * noise(x * 4, z * 4, 9))
  }
  return m
}
const [MX, MZ] = PLAN.MAPLE
const mossHeight = (x, z, m) =>
  0.04 * smooth(0, 0.05, m) + 0.17 * smooth(0, 1.3, m) * (0.75 + 0.9 * fbm(x * 0.8, z * 0.8, 1, 2)) + 0.05 * smooth(0, 0.3, m) * fbm(x * 2.6, z * 2.6, 5, 3) + 0.016 * smooth(0, 0.15, m) * noise(x * 11, z * 11, 2) + 0.2 * Math.exp(-((x - MX) ** 2 + (z - MZ) ** 2) / 0.5)
const RAKE = 0.062, DEEP = 0.0125
// The lines follow the shore and the islands for four turns of the rake, then run across.
const line = (x, z, m = moss(x, z)) => (-m < 4 * RAKE ? -m : z + 0.035 * Math.sin(x * 0.9 + 1) + 0.012 * noise(x * 0.7, z * 0.7, 8))
const groundAt = (x, z) => {
  const m = moss(x, z)
  return m > 0 ? mossHeight(x, z, m) : 0
}

// Stepping stones from the gate to the basin.
const STEPS = [[0.02, 4.02, 0.36, 0.2], [0.42, 3.28, 0.3, 1.1], [0.05, 2.62, 0.29, 2.2], [-0.5, 2.05, 0.31, 0.4], [-1.02, 1.5, 0.27, 1.7], [-1.62, 1.12, 0.29, 2.9]]
const stepEdge = (step, angle) => step[2] * (1 + 0.16 * Math.cos(2 * angle + step[3]) + 0.09 * Math.cos(3 * angle + step[3] * 4) + 0.045 * noise(Math.cos(angle) * 2.2 + step[0] * 7, Math.sin(angle) * 2.2, step[3]))
const onStep = (x, z, out = 0) => STEPS.some((step) => {
  const dx = x - step[0], dz = z - step[1], far = Math.hypot(dx, dz)
  return far < step[2] * 1.5 && far < stepEdge(step, Math.atan2(dz, dx)) + out
})

// The gravel is level round the stones, where the rake does not get.
const raked = (x, z) => {
  let deep = DEEP
  for (const step of STEPS) {
    const dx = x - step[0], dz = z - step[1], far = Math.hypot(dx, dz)
    if (far < step[2] * 1.5 + 0.12) deep = Math.min(deep, DEEP * smooth(0.01, 0.11, far - stepEdge(step, Math.atan2(dz, dx))))
  }
  return deep * Math.cos((line(x, z) / RAKE) * 6.28318)
}

const GRAVEL = [0.5, 0.485, 0.43]
function ground() {
  const CELL = 0.25
  const [bx, bz] = [PLAN.BASIN.x, PLAN.BASIN.z]
  for (let cx = -H; cx < H - 1e-6; cx += CELL) for (let cz = -H; cz < H - 1e-6; cz += CELL) {
    const d = reach(cx + CELL / 2, 0, cz + CELL / 2)
    const middle = moss(cx + CELL / 2, cz + CELL / 2)
    // So many places in the cell, one in each square of a grid, `gap` apart.
    const each = (gap, make) => {
      const n = Math.max(1, Math.round(CELL / gap / grain))
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) make(cx + ((i + 0.5 + spread(0.36)) / n) * CELL, cz + ((j + 0.5 + spread(0.36)) / n) * CELL)
    }
    if (middle < 0.4) {
      const e = 0.004
      const facing = (x, z) => {
        const h = raked(x, z)
        return [h, unit([(h - raked(x + e, z)) / e, 1, (h - raked(x, z + e)) / e])]
      }
      // The heaped lines: long splats laid along them.
      const lat = Math.min(0.03, clamp(d * 0.0052, 0.0125, 0.03) * grain), lon = lat * 2.5
      each(Math.sqrt(lat * lon) / grain, (x, z) => {
        const m = moss(x, z)
        if (m > 0.01 || onStep(x, z, -0.02)) return
        const [h, n] = facing(x, z)
        const level = Math.hypot(n[0], n[2])
        const t = level > 0.02 ? [-n[2] / level, 0, n[0] / level] : [1, 0, 0]
        const tone = (0.9 + 0.16 * fbm(x * 2, z * 2, 7, 3)) * (0.72 + 0.28 * smooth(-DEEP, DEEP, h)) * mix(0.62, 1, smooth(0, 0.05, -m))
        put([x, h - 0.002, z], n, t, lon * 0.95, lat * 1.05, times(GRAVEL, tone))
      })
      // And the grains that lie on them.
      each(clamp(d * 0.0064, 0.0128, 0.04), (x, z) => {
        const m = moss(x, z)
        if (m > 0.012 || onStep(x, z)) return
        const [h, n] = facing(x, z)
        const r = clamp(d * 0.0013, 0.0033, 0.0072) * grain ** 0.5 * (0.7 + 0.8 * rnd())
        const kind = rnd()
        const tone = kind < 0.09 ? 0.45 + 0.2 * rnd() : kind < 0.2 ? 1.3 + 0.2 * rnd() : 0.85 + 0.35 * rnd()
        const warm = spread(0.05)
        put([x, h + r * 0.35, z], unit([n[0] + spread(0.5), n[1], n[2] + spread(0.5)]), [rnd() - 0.5, 0, rnd() - 0.5], r * (1 + 0.5 * rnd()), r, [GRAVEL[0] * tone * (1 + warm), GRAVEL[1] * tone, GRAVEL[2] * tone * (1 - warm)], SOLID, HARD)
      })
    }
    if (middle > -0.4) {
      const e = 0.006
      const under = (x, z) => Math.hypot(x - bx, z - bz) < 0.2
      const tone = (x, z) => {
        const f = fbm(x * 1.6, z * 1.6, 11, 3), g = noise(x * 6, z * 6, 4)
        return blend(blend([0.062, 0.135, 0.018], [0.165, 0.245, 0.026], smooth(-0.3, 0.4, f)), [0.24, 0.21, 0.04], 0.55 * smooth(0.25, 0.6, g + f * 0.5))
      }
      each(clamp(d * 0.0058, 0.0165, 0.042), (x, z) => {
        const m = moss(x, z)
        if (m < 0 || onStep(x, z, -0.03) || under(x, z)) return
        const h = mossHeight(x, z, m)
        const n = unit([(h - mossHeight(x + e, z, moss(x + e, z))) / e + spread(0.25), 1, (h - mossHeight(x, z + e, moss(x, z + e))) / e + spread(0.25)])
        const s = clamp(d * 0.0058, 0.0165, 0.042) * grain
        put([x, h, z], n, [1, 0, 0.3], s * 1.15, s * 1.05, times(tone(x, z), 0.62 + 0.2 * rnd()))
      })
      // The pile: tips standing out of it, lighter, that the low sun catches.
      each(clamp(d * 0.0054, 0.0115, 0.034), (x, z) => {
        const m = moss(x, z)
        if (m < 0.004 || onStep(x, z, -0.01) || under(x, z)) return
        const h = mossHeight(x, z, m)
        const tall = clamp(d * 0.0032, 0.0082, 0.019) * grain ** 0.5 * (0.7 + 0.7 * rnd())
        const way = unit([spread(0.55), 1, spread(0.55)])
        const t = tone(x, z), light = 1.15 + 1 * rnd() * rnd()
        put([x + spread(0.004), h + tall * 0.55, z + spread(0.004)], across(way), way, tall, tall * 0.36, [t[0] * light * 1.12, t[1] * light, t[2] * light], FUZZ, HARD, tall * 0.2)
      })
    }
  }
}

// ---------- stones ----------
// The face of a stone: its colour, and the crystals in it, dark and pale, that give it an edge.
function rock(at, tint, options) {
  surface(at, tint, options)
  surface(at, (p, n) => times(tint(p, n), rnd() < 0.4 ? 0.5 + 0.3 * rnd() : 1.1 + 0.9 * rnd() * rnd()), { ...options, by: options.by * 1.1, least: options.least * 1.1, fill: 0.32, vary: 0.8, stretch: 1.25, alpha: HARD, jitter: 1.8, lift: 0.0025 })
}
// A boulder: what is left of a ball between a dozen planes, its corners worn, weathered.
function boulder({ x, y, z, size, turn = 0, seed = 1, flat = 9, tint, by = 0.005, least = 0.0105, rough = 1, sides = 13, skip }) {
  const planes = []
  let kept = state
  state = seed * 7919
  for (let i = 0; i < sides; i++) {
    const h = 1 - (2 * (i + 0.5)) / sides, a = i * 2.39996 + spread(0.5), r = Math.sqrt(1 - h * h)
    planes.push([Math.cos(a) * r, h, Math.sin(a) * r, 0.78 + 0.26 * rnd()])
  }
  state = kept
  const c = Math.cos(turn), s = Math.sin(turn)
  const shape = (d) => {
    let sum = 0
    for (const plane of planes) {
      const k = (d[0] * plane[0] + d[1] * plane[1] + d[2] * plane[2]) / plane[3]
      if (k > 0) sum += k ** 11
    }
    const r = sum ** (-1 / 11) * (1 + rough * (0.075 * fbm(d[0] * 2.1 + seed, d[1] * 2.1, d[2] * 2.1, 3) + 0.024 * noise(d[0] * 9 + seed, d[1] * 14, d[2] * 9)))
    const px = d[0] * r * size[0], pz = d[2] * r * size[2]
    return [x + c * px + s * pz, y + Math.min(d[1] * r * size[1], flat), z - s * px + c * pz]
  }
  const faces = [[[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0], [1, 0, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]]
  for (const [n, a, b] of faces) {
    rock((u, v) => shape(unit([0, 1, 2].map((k) => n[k] + a[k] * Math.tan((u - 0.5) * 1.5708) + b[k] * Math.tan((v - 0.5) * 1.5708)))), tint || stone(seed), { by, least, from: [x, y, z], skip: (p, q) => p[1] < groundAt(p[0], p[2]) - 0.02 || skip?.(p, q) })
  }
}
// Weathered stone, wet from the rain: dark and blue-grey, lichen in pale rings, moss where it can sit.
const stone = (seed, { base = 0.15, mossy = 0.5, lichen = 0.5, wet = 0.5 } = {}) => (p, n) => {
  const f = fbm(p[0] * 3 + seed, p[1] * 3, p[2] * 3), g = fbm(p[0] * 14, p[1] * 14 + seed, p[2] * 14, 3), bed = noise(p[0] * 2 + seed, p[1] * 26 + 3 * f, p[2] * 2)
  let c = times(blend([0.78, 0.9, 1], [1.12, 1.02, 0.86], smooth(-0.3, 0.4, f)), base * (1 + 0.75 * f + 0.9 * g + 0.22 * bed) * (0.92 + 0.16 * rnd()))
  const spot = noise(p[0] * 7.5 + seed * 3, p[1] * 7.5, p[2] * 7.5) + 0.5 * noise(p[0] * 21, p[1] * 21 + seed, p[2] * 21)
  c = blend(c, [0.34, 0.37, 0.26], lichen * smooth(0.42, 0.56, spot))
  c = blend(c, [0.33, 0.25, 0.05], lichen * 0.8 * smooth(0.6, 0.7, noise(p[0] * 9 - seed, p[1] * 9, p[2] * 9 + 5) + 0.3 * g))
  const sit = smooth(0.35, 0.8, n[1]) * smooth(0.02, 0.3, f + 0.45 * g + mossy - 0.45)
  c = blend(c, [0.07 + 0.05 * rnd(), 0.13 + 0.06 * rnd(), 0.018], sit * Math.min(1, mossy * 1.6))
  const low = p[1] - groundAt(p[0], p[2])
  return times(c, mix(0.5, 1, smooth(0, 0.16 + 0.1 * f, low) * (1 - wet * 0.3) + 0))
}
function stones() {
  const A = ISLES[0]
  boulder({ x: A.x - 0.12, y: 0.22, z: A.z - 0.06, size: [0.4, 0.74, 0.32], turn: 0.5, seed: 3 })
  boulder({ x: A.x + 0.5, y: 0.1, z: A.z + 0.02, size: [0.4, 0.27, 0.31], turn: -0.4, seed: 8 })
  boulder({ x: A.x - 0.52, y: 0.05, z: A.z + 0.2, size: [0.23, 0.19, 0.2], turn: 1.2, seed: 12 })
  boulder({ x: ISLES[1].x, y: 0.04, z: ISLES[1].z, size: [0.29, 0.17, 0.24], turn: 0.7, seed: 21, by: 0.0036, least: 0.0065 })
  // Along the shore and under the tree.
  for (const [x, z, a, b, c, turn, seed] of [[0.55, -1.72, 0.34, 0.27, 0.26, 0.3, 31], [0.02, -1.25, 0.2, 0.16, 0.17, 1.1, 37], [-3.55, 1.55, 0.42, 0.4, 0.34, 0.8, 41], [-3.05, 0.62, 0.24, 0.24, 0.2, 2.1, 43], [-1.72, 0.2, 0.17, 0.14, 0.15, 0.2, 47], [2.95, -3.4, 0.5, 0.52, 0.36, -0.3, 53], [3.7, -3.2, 0.32, 0.27, 0.3, 0.9, 59], [-3.7, -2.4, 0.46, 0.5, 0.4, 0.4, 61]]) {
    boulder({ x, y: groundAt(x, z) + b * 0.32, z, size: [a, b, c], turn, seed })
  }
  for (const step of STEPS) {
    const high = 0.052, seed = step[3] * 10 + 70
    const worn = stone(seed, { base: 0.13, mossy: 0.12, lichen: 0.35, wet: 0.2 })
    rock((u, v) => {
      const angle = u * 6.28319, r = stepEdge(step, angle) * Math.min(1, v * 1.16), x = step[0] + Math.cos(angle) * r, z = step[1] + Math.sin(angle) * r
      const lift = groundAt(step[0], step[1]) + high + 0.007 * fbm(x * 6, z * 6, seed, 3)
      return [x, lift - (high + 0.03) * smooth(0.76, 1, v) ** 1.8, z]
    }, (p, n) => times(worn(p, n), 1.25), { by: 0.003, least: 0.0068 })
  }
}

// ---------- the walls ----------
// `place(along, out, y)` puts a point of a wall: metres along it, out from its face, up.
const PLASTER = [0.7, 0.672, 0.575]
function wall(place, from, to, seed, by) {
  const patch = 0.75
  for (let a = from; a < to - 1e-6; a += patch) for (let y = 0.22; y < PLAN.WALL - 1e-6; y += (PLAN.WALL - 0.22) / 3) {
    const b = Math.min(to, a + patch), top = y + (PLAN.WALL - 0.22) / 3
    surface((u, v) => {
      const s = mix(a, b, u), h = mix(y, top, v)
      return place(s, 0.0016 * fbm(s * 2.4 + seed, h * 2.4, 0, 3) + 0.0007 * noise(s * 6, h * 21, seed), h)
    }, (p, n, u, v) => plaster(mix(a, b, u), mix(y, top, v), seed), { by, least: 0.011, fill: 1.25 })
  }
  // The plate the tiles' rafters lie on: old timber, up to the soffit.
  for (const face of [(u, v) => place(mix(from, to, u), 0.05, PLAN.WALL - 0.03 + 0.14 * v), (u, v) => place(mix(from, to, u), 0.05 * v, PLAN.WALL - 0.03)]) {
    surface(face, (p) => times([0.1, 0.075, 0.052], 0.8 + 0.5 * noise(p[0] * 2 + p[2] * 2, p[1] * 60, seed)), { size: 0.016, stretch: 2.5, fill: 1.2 })
  }
  // The footing: dressed stone, one course.
  surface((u, v) => {
    const s = mix(from, to, u), k = (s / 0.62 + seed * 0.37) % 1, e = Math.min(k, 1 - k) * 0.62, h = v * 0.24
    return place(s, 0.045 - 0.028 * smooth(0.018, 0, e) - 0.02 * smooth(0.8, 1, v) + 0.006 * noise(s * 8, h * 8, seed), h)
  }, (p, n) => times(stone(seed, { base: 0.13, mossy: 0.3, lichen: 0.45 })(p, n), 0.9), { by: 0.006, least: 0.014, fill: 1.15 })
}
// Limewash, stained by the rain under the tiles and by the damp at its foot, a few cracks in it.
function plaster(s, y, seed) {
  const broad = fbm(s * 0.75 + seed * 3, y * 0.9, 1, 4), fine = fbm(s * 9, y * 9, seed, 3)
  let c = times(PLASTER, 0.97 + 0.2 * broad + 0.1 * fine)
  const run = noise(s * 8.5 + seed, y * 0.32, 2) * 0.62 + noise(s * 24, y * 0.7, seed) * 0.42 + 0.2 * noise(s * 1.3, 0.4, seed)
  const wetness = smooth(0.12, 0.62, run) * smooth(0.55, 1.95, y + 0.4 * noise(s * 3, 1, seed))
  c = blend(c, [0.2, 0.2, 0.165], 0.62 * wetness)
  c = blend(c, [0.3, 0.31, 0.21], 0.45 * smooth(0.12, 0, PLAN.WALL - y - 0.03 * noise(s * 9, 2, seed)))
  const damp = smooth(0.75, 0.22, y + 0.2 * fbm(s * 1.6, y * 2, seed + 4, 3))
  c = blend(c, [0.15, 0.17, 0.08], 0.72 * damp * (0.8 + 0.4 * fine))
  const crack = Math.abs(fbm(s * 1.1 + 7 * seed, y * 1.5, 3, 4)) + 0.02 * smooth(-0.2, 0.3, noise(s, y, 5))
  // Bits of straw in it, and pits.
  const fleck = noise(s * 46, y * 46, seed + 8)
  return times(c, (1 - 0.55 * smooth(0.008, 0.001, crack)) * (1 - 0.12 * smooth(0.5, 0.62, fleck)))
}
// Tiles on a wall: ridge, two courses down the garden's side, round covers over the joints.
const TILE = [0.088, 0.1, 0.108]
function tiles(place, from, to, seed) {
  const PITCH = 0.262, RUN = 0.4, DROP = 0.21
  const eave = PLAN.CAP - 0.1 - DROP
  const tint = (p, n, u, v) => {
    const f = fbm(p[0] * 5 + seed, p[1] * 5, p[2] * 5, 3), t = Math.floor((u * (to - from)) / PITCH + 0.5)
    const own = 0.82 + 0.42 * Math.abs(noise(t * 3.7 + seed, Math.floor(v * 2) * 2.3, 0.5))
    let c = times(TILE, own * (1 + 0.5 * f))
    c = blend(c, [0.21, 0.23, 0.17], 0.5 * smooth(0.12, 0.4, f + 0.2 * noise(p[0] * 30, p[1] * 30, p[2] * 30)))
    // The wet gives back the sky where it faces up.
    return blend(c, [0.3, 0.33, 0.33], 0.22 * smooth(0.6, 0.95, n[1]))
  }
  const length = to - from
  surface((u, v) => {
    const s = u * length, k = s / PITCH - Math.floor(s / PITCH + 0.5), x = k * PITCH, step = v * 2 - Math.floor(v * 2)
    const cover = Math.abs(x) < 0.066 ? Math.sqrt(0.066 ** 2 - x * x) : 0
    const pan = -0.02 * Math.cos((x / PITCH) * 6.283) - 0.02
    return place(from + s, 0.46 - (1 - v) * RUN - 0.03, eave + (1 - v) * DROP + Math.max(cover * 0.95, pan + 0.012) + 0.017 * step)
  }, tint, { by: 0.0036, least: 0.0105, alpha: HARD, fill: 1, jitter: 0.25 })
  // The eave's edge: a round end to every cover, and the pans' lip between.
  for (let t = Math.ceil(from / PITCH); t * PITCH < to; t++) {
    const s = t * PITCH
    surface((u, v) => place(s + Math.cos(u * 6.283) * v * 0.068, 0.437, eave + 0.034 + Math.sin(u * 6.283) * v * 0.068), (p) => times(TILE, 1.25 + 0.5 * noise(p[0] * 20, p[1] * 20, p[2] * 20)), { size: 0.011, alpha: HARD })
  }
  surface((u, v) => place(mix(from, to, u), 0.43, eave - 0.03 + v * 0.03), () => times(TILE, 0.8 + 0.3 * rnd()), { by: 0.004 })
  surface((u, v) => place(mix(from, to, u), mix(-0.01, 0.42, v), eave - 0.035), () => [0.12, 0.1, 0.075], { size: 0.045, flip: true })
  // The ridge: two flat courses and a round one.
  for (const [lift, out] of [[0, 0.1], [0.032, 0.085]]) surface((u, v) => place(mix(from, to, u), out, eave + DROP + lift - 0.004 + v * 0.028), (p, n, u) => tint(p, n, u, 0.4), { by: 0.004, alpha: HARD })
  surface((u, v) => place(mix(from, to, u), 0.075 * Math.cos(v * 2.4), eave + DROP + 0.055 + 0.075 * Math.sin(v * 2.4)), (p, n, u) => times(tint(p, n, u, 0.1), Math.abs(((u * length) / 0.34) % 1) < 0.05 ? 0.4 : 1.1), { by: 0.004, alpha: HARD })
}
function walls() {
  const back = (s, out, y) => [s, y, -H + out], left = (s, out, y) => [-H + out, y, -s], right = (s, out, y) => [H - out, y, s]
  // (The two that stand in the shade have less to show.)
  wall(back, -H, H, 1, 0.0078)
  wall(left, -H, H, 2, 0.0078)
  wall(right, -H, H, 3, 0.0052)
  tiles(back, -H, H, 1)
  tiles(left, -H, H, 2)
  tiles(right, -H, H, 3)
}

// ---------- the bamboo fence ----------
// Split bamboo set side by side against the back wall, held by rails, the rails tied on with black
// palm rope.
function fence() {
  const from = -4.42, to = 0.55, z = -4.12
  const HIGH = 1.5, WIDE = 0.038
  for (let x = from; x < to; x += WIDE) {
    const own = 0.7 + 0.5 * rnd(), old = smooth(0.1, 0.5, noise(x * 5, 3, 1)), out = z + spread(0.004), top = HIGH + spread(0.012), shift = rnd() * 0.3
    const base = times(blend([0.36, 0.3, 0.125], [0.2, 0.2, 0.15], old), own)
    for (const [k, side] of [[-0.31, -0.75], [0, 0], [0.31, 0.75]]) {
      const n = unit([side, 0, 1])
      for (let y = 0.05; y < top; y += 0.075) {
        const node = Math.abs(((y + shift) % 0.3) - 0.15) < 0.04
        const tone = (1 + 0.35 * noise(x * 40, y * 3, 2)) * mix(0.55, 1, smooth(0, 0.3, y)) * (node ? 1.16 : 1)
        put([x + k * WIDE, y + spread(0.01), out + 0.012 - 0.008 * Math.abs(side)], n, [0, 1, 0], 0.056, WIDE * 0.2, times(base, tone), SOLID, HARD)
      }
    }
    for (let y = 0.15 - shift + 0.3; y < top; y += 0.3) put([x, y, out + 0.0145], [0, 0, 1], [1, 0, 0], WIDE * 0.46, 0.0032, times(base, 0.35), SOLID, HARD)
  }
  for (const y of [0.24, 0.62, 1, 1.36]) {
    const r = 0.024
    const lie = y + spread(0.006)
    surface((u, v) => [mix(from, to, u), lie + r * Math.cos(v * 3.1416), z + 0.016 + r * 0.8 * Math.sin(v * 3.1416)], (p) => times([0.42, 0.33, 0.12], 0.8 + 0.4 * noise(p[0] * 3, y * 9, 1) - (Math.abs((p[0] * 2.9 + y) % 1) < 0.03 ? 0.5 : 0)), { size: 0.011, stretch: 5, alpha: HARD, flip: true })
    for (let x = from + 0.2; x < to; x += 0.42) {
      const at = x + (y > 0.5 && y < 1.2 ? 0.21 : 0)
      if (at > to - 0.05) continue
      for (let k = -1; k <= 1; k++) for (const lean of [-1, 1]) for (let j = -2; j <= 2; j++) {
        const h = j * 0.0125
        put([at + k * 0.009 + lean * h * 0.55, lie + h, z + 0.016 + r * 0.92 * Math.sqrt(Math.max(0, 1 - (h / 0.03) ** 2)) + 0.004], unit([0, h * 20, 1]), [lean * 0.55, 1, 0], 0.0105, 0.0036, times([0.02, 0.018, 0.016], 0.7 + 0.8 * rnd()), SOLID, HARD, 0.003)
      }
      // The knot, and its two ends hanging.
      for (let k = 0; k < 6; k++) put([at + spread(0.009), lie + spread(0.009), z + 0.046], unit([spread(0.7), spread(0.7), 1]), [spread(1), spread(1), 0], 0.012, 0.0045, [0.022, 0.02, 0.018], SOLID, HARD, 0.004)
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) put([at + side * (0.007 + k * 0.004), lie - 0.022 - k * 0.018, z + 0.045 - k * 0.003], [0, 0, 1], [side * 0.25, -1, 0], 0.012, 0.0032, [0.02, 0.018, 0.016], SOLID, HARD, 0.003)
    }
  }
  surface((u, v) => [mix(from, to, u), HIGH + 0.03 + 0.04 * Math.cos(v * 3.6 - 0.3), z + 0.012 + 0.04 * Math.sin(v * 3.6 - 0.3)], (p) => times([0.4, 0.33, 0.13], 0.85 + 0.35 * noise(p[0] * 4, 5, 1) - (Math.abs((p[0] * 2.7) % 1) < 0.025 ? 0.5 : 0)), { size: 0.013, stretch: 4, alpha: HARD, flip: true })
}

// ---------- the lantern and the basin ----------
// Rings one over another, `[radius, height]`, six-sided or round, their edges worn.
function turned(x, y, z, rings, { sides = 0, turn = 0, tint, skip, kind = SOLID } = {}) {
  for (let i = 1; i < rings.length; i++) {
    const [r0, h0] = rings[i - 1], [r1, h1] = rings[i]
    surface((u, v) => {
      const angle = u * 6.28319
      let k = 1
      if (sides) {
        const part = 6.28319 / sides, a = ((angle + 60) % part) - part / 2
        k = Math.cos(part / 2) / Math.cos(a)
        k = mix(k, 1, 0.12) - 0.02 * smooth(0.44, 0.5, Math.abs(a) / part)
      }
      const r = mix(r0, r1, v) * k * (1 + 0.012 * noise(Math.cos(angle) * 6, h0 * 9 + v * 2, Math.sin(angle) * 6)) + 1e-4
      return [x + Math.cos(angle + turn) * r, y + mix(h0, h1, v) + 0.004 * noise(Math.cos(angle) * 5, v, Math.sin(angle) * 5), z + Math.sin(angle + turn) * r]
    }, tint, { by: 0.0026, least: 0.0075, flip: true, skip, kind })
  }
}
function lantern() {
  const [x, z] = PLAN.LANTERN
  const y = groundAt(x, z) - 0.02
  const tint = stone(90, { base: 0.24, mossy: 0.42, lichen: 0.75, wet: 0 })
  const turn = 0.35
  const six = { sides: 6, turn, tint }
  turned(x, y, z, [[0.2, 0], [0.2, 0.05], [0.185, 0.08], [0.13, 0.12]], six)
  turned(x, y, z, [[0.082, 0.1], [0.075, 0.3], [0.09, 0.32], [0.09, 0.35], [0.074, 0.37], [0.078, 0.6]], { tint })
  turned(x, y, z, [[0.08, 0.58], [0.19, 0.66], [0.205, 0.68], [0.205, 0.73], [0.18, 0.745], [0.05, 0.75]], six)
  // The lamp's house: a window in the face toward the gate and in the one behind it.
  const open = (p) => {
    const dx = p[0] - x, dz = p[2] - z, a = turn + Math.PI / 6 + Math.PI / 3, h = p[1] - y - 0.86
    const side = dx * Math.cos(a) + dz * Math.sin(a), wide = -dx * Math.sin(a) + dz * Math.cos(a)
    return Math.abs(side) > 0.07 && Math.abs(wide) < 0.048 && Math.abs(h) < 0.065
  }
  turned(x, y, z, [[0.135, 0.74], [0.135, 0.98]], { ...six, skip: (p) => open(p) })
  // Lit from within: a small flame, and its light on the stone round it.
  turned(x, y, z, [[0.1, 0.98], [0.1, 0.745], [0.02, 0.745]], { sides: 6, turn, kind: FAR, tint: (p) => times([0.95, 0.46, 0.1], clamp(0.16 / (0.02 + 9 * (p[1] - y - 0.83) ** 2 + 0.2), 0, 1)) })
  for (const [size, tone] of [[0.034, [1, 0.62, 0.16]], [0.018, [1, 0.9, 0.5]]]) for (const face of [[0, 0, 1], [1, 0, 0], [0, 1, 0]]) put([x, y + 0.84, z], face, [face[1], face[2], face[0]], size, size * 1.3, tone, FAR, SOFT, size)
  // The roof, its corners turned up.
  surface((u, v) => {
    const angle = u * 6.28319, part = 1.0472, a = ((angle + 60) % part) - part / 2, corner = smooth(0.25, 0.5, Math.abs(a) / part)
    const r = mix(0.05, 0.3, v) * mix(Math.cos(part / 2) / Math.cos(a), 1, 0.06)
    return [x + Math.cos(angle + turn) * r, y + 1.17 - 0.16 * v ** 0.75 + 0.055 * corner * v ** 3 + 0.004 * fbm(angle * 3, v * 6, 1), z + Math.sin(angle + turn) * r]
  }, tint, { by: 0.0026, least: 0.0075, flip: true })
  surface((u, v) => {
    const angle = u * 6.28319, part = 1.0472, a = ((angle + 60) % part) - part / 2, corner = smooth(0.25, 0.5, Math.abs(a) / part)
    const r = mix(0.3, 0.12, smooth(0.35, 1, v)) * mix(Math.cos(part / 2) / Math.cos(a), 1, 0.06)
    return [x + Math.cos(angle + turn) * r, y + 1.01 + 0.055 * corner * (1 - v) - 0.035 * smooth(0, 0.35, v), z + Math.sin(angle + turn) * r]
  }, tint, { by: 0.003, least: 0.0085 })
  turned(x, y, z, [[0.055, 1.165], [0.075, 1.19], [0.035, 1.215], [0.062, 1.26], [0.05, 1.31], [0.004, 1.37]], { tint })
}
function basin() {
  const { x, z, top, hole } = PLAN.BASIN
  const foot = groundAt(x, z)
  const wear = stone(110, { base: 0.13, mossy: 0.5, lichen: 0.55 })
  // Cut flat on top, hollowed; the hollow is left open for the water (Garden.js).
  boulder({ x, y: foot + 0.1, z, size: [0.47, 0.6, 0.42], turn: 0.4, seed: 17, flat: top - foot - 0.1, tint: wear, by: 0.0032, least: 0.008, skip: (p) => Math.hypot(p[0] - x, p[2] - z) < hole && p[1] > top - 0.05 })
  surface((u, v) => {
    const a = u * 6.28319, r = hole - 0.02 * v + 0.02 * smooth(0.12, 0, v), worn = 0.006 * noise(Math.cos(a) * 3, v * 2, Math.sin(a) * 3)
    return [x + Math.cos(a) * (r + worn), top + 0.004 - 0.13 * v, z + Math.sin(a) * (r + worn)]
  }, (p, n, u, v) => times(wear(p, n), mix(0.8, 0.3, smooth(0.1, 0.5, v))), { by: 0.003, least: 0.008 })
  // The ladle, laid across on a bamboo rest.
  const cane = (p) => times([0.45, 0.35, 0.13], 0.85 + 0.4 * noise(p[0] * 30, p[1] * 30, p[2] * 30))
  const fine = { size: 0.0065, alpha: HARD }
  for (const by of [-0.055, 0.055]) bar([[x - 0.31, top + 0.022, z + by, 0.0085], [x + 0.31, top + 0.022, z + by, 0.0085]], cane, { ...fine, stretch: 4 })
  const cup = [x + 0.1, top + 0.036, z + 0.015]
  bar([[cup[0] + 0.03, cup[1] + 0.035, cup[2], 0.0065], [cup[0] + 0.34, cup[1] + 0.012, cup[2] + 0.2, 0.0055]], cane, { ...fine, stretch: 4 })
  for (const [r, flip] of [[0.036, true], [0.032, false]]) surface((u, v) => [cup[0] + Math.cos(u * 6.283) * r, cup[1] + v * 0.052, cup[2] + Math.sin(u * 6.283) * r], cane, { ...fine, flip })
  // The spout: a cane out of an upright one, a thread of water falling from it.
  const px = x - 0.34, pz = z - 0.3
  const green = (p) => times([0.2, 0.24, 0.075], 0.8 + 0.5 * noise(p[0] * 9, p[1] * 9, p[2] * 9) - (Math.abs((p[1] * 3.4) % 1) < 0.03 ? 0.4 : 0))
  bar([[px, foot - 0.02, pz, 0.036], [px, top + 0.42, pz, 0.034]], green, { size: 0.01, stretch: 3, alpha: HARD })
  bar([[px - 0.06, top + 0.345, pz - 0.05, 0.02], [x - 0.07, top + 0.27, z - 0.06, 0.018]], green, { size: 0.0075, stretch: 3, alpha: HARD })
}

// ---------- the maple ----------
const LIMBS = [] // for the leaves: twigs, [point, way, level]
function maple() {
  const bark = (p) => {
    const f = fbm(p[0] * 9, p[1] * 3.2, p[2] * 9, 3), g = noise(p[0] * 34, p[1] * 9, p[2] * 34)
    const c = times([0.155, 0.128, 0.094], 0.9 + 0.8 * f + 0.5 * g)
    return blend(c, [0.21, 0.25, 0.13], 0.6 * smooth(0.12, 0.4, noise(p[0] * 7, p[1] * 5, p[2] * 7 + 3) + 0.25 * g))
  }
  // A limb bends as it goes: `rise` is how steeply it ends.
  const limb = (start, way, length, r0, r1, rise, steps, wander, level) => {
    const points = [[...start, r0]]
    let d = unit(way), p = start
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, flat = Math.hypot(d[0], d[2]) || 1
      const goal = [d[0] / flat, rise, d[2] / flat]
      d = unit([mix(d[0], goal[0], 0.35) + spread(wander), mix(d[1], goal[1], 0.35) + spread(wander * 0.6), mix(d[2], goal[2], 0.35) + spread(wander)])
      p = [p[0] + (d[0] * length) / steps, p[1] + (d[1] * length) / steps, p[2] + (d[2] * length) / steps]
      points.push([...p, mix(r0, r1, t ** 0.8)])
      LIMBS.push({ p, d, level, t })
    }
    if (r0 > 0.013) bar(points, bark, { by: 0.0044, least: 0.0095, stretch: 1.6 })
    else for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], w = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...w)
      put([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], across(unit(w)), w, long * 0.62, b[3], times(bark(b), 0.8), SOLID, HARD, b[3])
    }
    return points
  }
  const foot = [MX, groundAt(MX, MZ) - 0.03, MZ]
  const trunk = limb(foot, [0.16, 1, 0.12], 1.28, 0.125, 0.082, 1.6, 6, 0.12, 0)
  // The roots, running out under the moss.
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + spread(0.3), long = 0.3 + 0.2 * rnd()
    bar([0, 0.35, 0.7, 1].map((t) => [MX + Math.cos(a) * (0.07 + t * long), foot[1] + 0.1 * (1 - t) ** 2 + (groundAt(MX + Math.cos(a) * long * t, MZ + Math.sin(a) * long * t) - foot[1]) * t, MZ + Math.sin(a) * (0.07 + t * long), 0.05 * (1 - t * 0.8)]), bark, { by: 0.004 })
  }
  const fork = trunk[trunk.length - 1].slice(0, 3)
  // Each its way, its length and how steeply it ends: one long limb over the bench, a leader, and
  // the rest lower round them.
  const mains = [[1, 0.8, 0.05, 3.7, 0.24], [0.12, 1.5, -0.25, 2.35, 1.1], [-0.6, 0.85, 0.7, 2, 0.16], [-0.8, 0.95, -0.3, 1.8, 0.3], [0.3, 1, 0.85, 2.1, 0.5], [0.6, 1, -0.75, 1.7, 0.3]]
  for (const [dx, dy, dz, long, rise] of mains) {
    const main = limb(fork, [dx, dy, dz], long, 0.062, 0.02, rise, Math.round(long * 3.6), 0.13, 1)
    for (let i = 2; i < main.length; i++) for (let side = 0; side < 2; side++) {
      if (rnd() < 0.12) continue
      const at = main[i].slice(0, 3), before = main[i - 1]
      const way = unit([at[0] - before[0], 0, at[2] - before[2]]), turn = (side ? 1 : -1) * (0.7 + 0.5 * rnd())
      const c = Math.cos(turn), s = Math.sin(turn)
      const size = 1.02 - (0.4 * i) / main.length
      const branch = limb(at, [way[0] * c - way[2] * s, 0.34 + spread(0.2), way[0] * s + way[2] * c], size * (0.75 + 0.4 * rnd()), 0.0165, 0.006, 0.02, 5, 0.16, 2)
      for (let j = 1; j < branch.length; j++) for (let half = 0; half < 2; half++) {
        const from = branch[j].slice(0, 3), prior = branch[j - 1]
        const on = unit([from[0] - prior[0], 0, from[2] - prior[2]]), by = (half ? 1 : -1) * (0.55 + 0.6 * rnd())
        limb(from, [on[0] * Math.cos(by) - on[2] * Math.sin(by), 0.06 + spread(0.2), on[0] * Math.sin(by) + on[2] * Math.cos(by)], 0.3 + 0.22 * rnd(), 0.0045, 0.002, -0.12, 4, 0.2, 3)
      }
    }
  }
}
// From the ones still turning to the ones the frost has had.
const TURNING = [[0, [0.36, 0.42, 0.03]], [0.18, [0.8, 0.5, 0.03]], [0.4, [0.92, 0.27, 0.018]], [0.62, [0.86, 0.1, 0.016]], [0.82, [0.66, 0.035, 0.016]], [1, [0.36, 0.01, 0.014]]]
const turningTo = (t) => {
  for (let i = 1; i < TURNING.length; i++) if (t <= TURNING[i][0]) return blend(TURNING[i - 1][1], TURNING[i][1], (t - TURNING[i - 1][0]) / (TURNING[i][0] - TURNING[i - 1][0]))
  return TURNING[TURNING.length - 1][1]
}
const LEAVES = [] // each leaf: its first splat, how many, its middle, the way it faces, its size
const LOBES = [[0, 1, 0.15], [0.76, 0.9, 0.14], [-0.76, 0.9, 0.14], [1.5, 0.64, 0.12], [-1.5, 0.64, 0.12], [2.25, 0.34, 0.09], [-2.25, 0.34, 0.09]]
// One leaf: a palm and five long points (two small ones at its stalk where it is seen near),
// `tip` the way it points, `size` from its palm to its tip.
function leaf(p, n, tip, size, tint, lobes = 7, curl = 0.22) {
  const off = dot(tip, n)
  const t = unit([tip[0] - n[0] * off, tip[1] - n[1] * off, tip[2] - n[2] * off]), b = cross(n, t), first = count
  for (let k = 0; k < lobes; k++) {
    const own = 0.88 + 0.22 * rnd()
    if (k > 4 && grain > 1) continue
    const [turn, long, wide] = LOBES[k]
    const c = Math.cos(turn), s = Math.sin(turn), reach = long * size
    const way = [t[0] * c + b[0] * s - n[0] * curl * long, t[1] * c + b[1] * s - n[1] * curl * long, t[2] * c + b[2] * s - n[2] * curl * long]
    const face = unit([n[0] + (t[0] * c + b[0] * s) * curl * 1.6, n[1] + (t[1] * c + b[1] * s) * curl * 1.6, n[2] + (t[2] * c + b[2] * s) * curl * 1.6])
    put([p[0] + way[0] * reach * 0.5, p[1] + way[1] * reach * 0.5, p[2] + way[2] * reach * 0.5], face, way, reach * 0.54, wide * size, times(tint, own), LEAF, HARD, 0.0006)
  }
  put(p, n, t, size * 0.25, size * 0.23, times(tint, 0.86), LEAF, HARD, 0.0006)
  LEAVES.push({ first, p, n, size, many: count - first })
}
function foliage() {
  const reachOut = (p) => Math.hypot(p[0] - MX, p[2] - MZ)
  for (const { p, d, level, t } of LIMBS) {
    if (level < 2 || (level === 2 && t < 0.5)) continue
    const many = level === 3 ? 6 : 3
    for (let k = 0; k < many; k++) {
      const a = rnd() * 6.283, out = 0.03 + 0.055 * rnd()
      const way = unit([d[0] + Math.cos(a) * 1.1, spread(0.35) - 0.12, d[2] + Math.sin(a) * 1.1])
      const q = [p[0] + way[0] * out + spread(0.035), p[1] + way[1] * out + spread(0.045), p[2] + way[2] * out + spread(0.035)]
      if (q[1] < 1.5) continue
      const n = unit([spread(0.75), 1, spread(0.75)])
      const high = smooth(1.7, 3.6, q[1]), wide = smooth(0.4, 2.8, reachOut(q))
      const turning = clamp(0.47 + 0.24 * high + 0.14 * wide + 0.42 * fbm(q[0] * 0.9, q[1] * 1.2, q[2] * 0.9, 2) + spread(0.17), 0, 1)
      leaf(q, n, [way[0], way[1] - 0.45, way[2]], 0.043 * (0.78 + 0.45 * rnd()), turningTo(turning), reach(...q) < 4.2 ? 7 : 5, 0.16 + 0.22 * rnd())
    }
  }
  // Those that have come down: thick under the tree, thinning out over the gravel.
  const [sx, , sz] = SUN
  for (let k = 0; k < 2300; k++) {
    const r = 2.5 * Math.sqrt(-Math.log(1 - rnd() * 0.97)) * 0.72, a = rnd() * 6.283
    const x = MX + 0.55 + Math.cos(a) * r, z = MZ + 0.75 + Math.sin(a) * r
    if (Math.abs(x) > H - 0.08 || Math.abs(z) > H - 0.08) continue
    const m = moss(x, z)
    if (m < 0 && rnd() < 0.62) continue
    if (Math.hypot(x - PLAN.BASIN.x, z - PLAN.BASIN.z) < 0.5) continue
    const on = onStep(x, z)
    const h = m > 0 ? mossHeight(x, z, m) : 0
    const n = unit([spread(0.3), 1, spread(0.3)])
    leaf([x, h + (on ? 0.062 : 0.012), z], n, [Math.cos(a * 7), 0, Math.sin(a * 7)], 0.041 * (0.75 + 0.45 * rnd()), times(turningTo(clamp(0.52 + spread(0.4), 0, 1)), 0.92), reach(x, h, z) < 4 ? 7 : 5, 0.1 + 0.2 * rnd())
  }
}

// ---------- over the wall ----------
// Bamboo, thick enough that nothing shows behind it, darker and bluer the deeper in it stands. It
// has the light it is given here: it would keep the sun off the whole garden.
function grove() {
  const shadeOf = (x, y, z) => clamp(0.05 + 0.95 * smooth(2.6, 7.6, y + 2.6 * fbm(x * 0.45, y * 0.35, z * 0.45, 2)) ** 1.3, 0, 1)
  const deep = (d) => smooth(5, 12, d)
  const haze = [0.035, 0.065, 0.026]
  const culm = (x, z) => {
    const d = Math.max(Math.abs(x), Math.abs(z)), thick = 0.036 + 0.026 * rnd(), lean = [spread(0.05), spread(0.05)], own = rnd(), back = deep(d)
    const face = unit([-x * 0.4, 0, 2 - z]) // toward the garden
    const side = cross([0, 1, 0], face)
    const phase = rnd()
    // Those at the back are seen to their tips, over the gate from a phone: they thin and hang over.
    const top = z < -5 && Math.abs(x) < 8 ? 9.2 + 2.6 * ((phase * 7.3) % 1) : 7.6
    const at = (y) => {
      const over = 1.3 * smooth(6.6, top, y) ** 2 * (top > 8 ? 1 : 0)
      return [x + lean[0] * y + over * Math.cos(phase * 40), y - 0.25 * over, z + lean[1] * y + over * Math.sin(phase * 40)]
    }
    for (let y = 1.6; y < top; y += 0.17) {
      const q = at(y), lit = shadeOf(...q), r = thick * (top > 8 ? 1 - 0.85 * smooth(6.6, top, y) : 1)
      for (const k of [-1, 0, 1]) {
        const n = unit([face[0] + side[0] * k, 0, face[2] + side[2] * k])
        const tone = blend([0.1, 0.19, 0.03], [0.24, 0.25, 0.05], own * 0.8)
        const edge = Math.max(0, dot(n, [SUN[0], 0, SUN[2]])) * 1.1 + 0.12
        put([q[0] + side[0] * k * r * 0.64, q[1], q[2] + side[2] * k * r * 0.64], n, [lean[0], 1, lean[1]], 0.13, r * 0.4, blend(times(tone, (0.35 + 1.5 * edge * lit) * mix(1, 0.4, back)), haze, 0.4 * back), FAR, HARD)
      }
      if ((y + phase * 0.34) % 0.34 < 0.17) put([q[0] + face[0] * r * 0.8, q[1] + 0.05, q[2] + face[2] * r * 0.8], face, side, r * 1.02, 0.008, blend(times([0.4, 0.42, 0.22], 0.35 + 0.7 * lit), haze, 0.4 * back), FAR, HARD)
    }
    return { top, at }
  }
  const spray = (x, y, z) => {
    // A handful of long leaves hanging from one twig.
    const lit = shadeOf(x, y, z), back = deep(Math.max(Math.abs(x), Math.abs(z)))
    const a = rnd() * 6.283, many = 5 + Math.floor(rnd() * 4)
    for (let k = 0; k < many; k++) {
      const turn = a + spread(1.2), way = unit([Math.cos(turn), -0.45 - 0.9 * rnd(), Math.sin(turn)]), long = 0.075 + 0.05 * rnd()
      const n = unit([spread(1), 0.7, spread(1)])
      const through = 0.25 + 0.75 * Math.abs(dot(n, SUN))
      const tone = blend([0.12, 0.27, 0.02], [0.42, 0.5, 0.045], rnd() * rnd() + 0.25 * lit)
      put([x + way[0] * long + spread(0.09), y + way[1] * long + spread(0.09), z + way[2] * long + spread(0.09)], n, way, long, 0.0105, blend(times(tone, (0.16 + 1.5 * lit * through) * mix(1, 0.45, back)), haze, 0.45 * back), FAR, HARD)
    }
  }
  const outside = []
  for (let k = 0; k < 900 && outside.length < 230; k++) {
    const x = spread(10.5), z = -11 + 17 * rnd(), d = Math.max(Math.abs(x), -z)
    if (d < (z > -2 ? 6.1 : 5.4) || z > 5.5 || outside.some((o) => Math.hypot(o[0] - x, o[1] - z) < 0.3)) continue
    outside.push([x, z])
  }
  const tips = []
  for (const [x, z] of outside) {
    tips.push(culm(x, z))
    const near = Math.max(Math.abs(x), -z) < 8 ? 30 : 20
    for (let k = 0; k < near; k++) {
      const y = 1.9 + 5.8 * rnd() ** 0.8, a = rnd() * 6.283, r = 0.15 + 0.75 * rnd()
      spray(x + Math.cos(a) * r, y, z + Math.sin(a) * r)
    }
  }
  for (const { top, at } of tips) for (let k = 0; top > 8 && k < 26; k++) {
    const y = mix(7, top, rnd()), a = rnd() * 6.283, r = (0.1 + 0.6 * rnd()) * (1 - 0.7 * smooth(7, top, y)), q = at(y)
    spray(q[0] + Math.cos(a) * r, q[1], q[2] + Math.sin(a) * r)
  }
  // Behind them all, more of the same, out of reach: tall and dim, the light coming down into it.
  // One in every square, so nothing shows through.
  for (let i = 0; i < 150; i++) for (let j = 0; j < 26; j++) {
    const a = -0.3 + (3.75 * (i + rnd())) / 150, r = 12.6 + rnd() * 0.8, x = Math.cos(a) * r, z = -Math.sin(a) * r, y = 1 + (8.6 * (j + rnd())) / 26
    const glow = smooth(3.5, 11, y + 1.8 * fbm(x * 0.35, y * 0.25, z * 0.35, 3)) ** 1.6 * (1 - 0.5 * smooth(6, 9, y))
    put([x, y, z], unit([-x, 0, -z]), [0, 1, 0], 0.9, 0.34, times(blend([0.007, 0.016, 0.008], [0.2, 0.3, 0.06], glow), 0.75 + 0.5 * noise(a * 40, y * 0.1, 3) + 0.2 * rnd()), FAR, SOFT)
  }
}

// What is built in the world file, for the shade it throws and the light it gives back.
function built() {
  const { half, high, z } = PLAN.GATE, cream = PLASTER
  for (const side of [-1, 1]) {
    const near = side * (half + 0.12), far = side * H
    ghost(Math.min(near, far), 0, z - 0.12, Math.max(near, far), PLAN.CAP, z + 0.12, cream)
    ghost(near - 0.12, 0, z - 0.12, near + 0.12, high + 0.5, z + 0.12)
  }
  ghost(-half - 0.6, high, z - 0.1, half + 0.6, high + 0.26, z + 0.1)
  surface((u, v) => [mix(-half - 0.85, half + 0.85, u), 3.42 - 0.62 * Math.abs(v * 2 - 1), z + (v * 2 - 1) * 1.05], () => TILE, { kind: GHOST, size: 0.03, fill: 1 })
  surface((u, v) => [mix(-H, H, u), 0, mix(H, H + 3, v)], () => [0.07, 0.072, 0.07], { kind: GHOST, size: 0.05, fill: 1 })
  const b = PLAN.BENCH
  ghost(b.x - b.deep / 2, b.seat - 0.05, b.z - b.long / 2, b.x + b.deep / 2, b.seat, b.z + b.long / 2)
  for (const end of [-1, 1]) for (const side of [-1, 1]) ghost(b.x + side * (b.deep / 2 - 0.06) - 0.03, 0, b.z + end * (b.long / 2 - 0.18) - 0.03, b.x + side * (b.deep / 2 - 0.06) + 0.03, b.seat - 0.05, b.z + end * (b.long / 2 - 0.18) + 0.03)
}

// ---------- the light ----------
// The theme's own sun and sky (theme.js, its second hour), so what is built stands in the same.
const { lichen } = new Function("SYSTEM", `return {${fs.readFileSync(path.join(__dirname, "theme.js"), "utf8")}}`)({})
const HOUR = lichen.light[1][1]
const SUN = (() => {
  const s = unit([-0.5, HOUR.sunY * 1.6 + 0.03, 0.62]), c = Math.cos(PLAN.SPIN), d = Math.sin(PLAN.SPIN)
  return [s[0] * c + s[2] * d, s[1], -s[0] * d + s[2] * c]
})()
if (dot(SUN, PLAN.SUN) < 0.9999) throw new Error(`courtyard: plan.cjs has the sun at ${PLAN.SUN}, and theme.js puts it at ${SUN.map((x) => x.toFixed(4))}`)
const SUNLIGHT = times(linear(HOUR.key), HOUR.light * 2.7)
const SKYLIGHT = times(blend(linear(HOUR.skyTop), linear(HOUR.skyHorizon), 0.55), HOUR.ambient * 1.6 * 1.25)
const EARTHLIGHT = times(linear(HOUR.bounce), HOUR.ambient * 1.6 * 1.25)
// A grid over the garden, and the light that reaches each point of it from each of six sides: 0 in
// KNOWN not asked for yet, 1 worked out, 2 in the middle of something, where there is none to know.
// The coarser scan stands in the same light, and asks for little that is not known.
const STEP = 0.12, GX = 86, GY = 42, GZ = 88
const KNOWN = new Uint8Array(GX * GY * GZ), SIDES = new Float32Array(GX * GY * GZ * 18)

function light() {
  // Seen from the sun: how near to it the nearest solid thing stands at every place, how many
  // leaves lie over one another, and between which depths.
  const U = unit(cross([0, 1, 0], SUN)), W = cross(SUN, U), PX = 0.006
  let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9
  const seen = (i, dx = 0, dy = 0, dz = 0) => {
    const x = AT[i * 3] + dx, y = AT[i * 3 + 1] + dy, z = AT[i * 3 + 2] + dz
    return [x * U[0] + y * U[1] + z * U[2], x * W[0] + y * W[1] + z * W[2], x * SUN[0] + y * SUN[1] + z * SUN[2]]
  }
  for (let i = 0; i < count; i++) {
    if (KIND[i] === FAR) continue
    const [u, w] = seen(i)
    u0 = Math.min(u0, u)
    u1 = Math.max(u1, u)
    w0 = Math.min(w0, w)
    w1 = Math.max(w1, w)
  }
  u0 -= 0.1
  w0 -= 0.1
  const wide = Math.ceil((u1 - u0 + 0.1) / PX), tall = Math.ceil((w1 - w0 + 0.1) / PX)
  const solid = new Float32Array(wide * tall).fill(-1e9), leaves = new Uint8Array(wide * tall), last = new Int32Array(wide * tall).fill(-1)
  const high = new Float32Array(wide * tall).fill(-1e9), low = new Float32Array(wide * tall).fill(1e9)
  // The pixels under a splat.
  const stamp = (i, by, mark) => {
    const [u, w, d] = seen(i), k = i * 3
    const tu = ALONG[k] * U[0] + ALONG[k + 1] * U[1] + ALONG[k + 2] * U[2], tw = ALONG[k] * W[0] + ALONG[k + 1] * W[1] + ALONG[k + 2] * W[2]
    const a = SIZE[k] * by, b = Math.max(SIZE[k + 1] * by, PX * 0.6), steps = Math.max(0, Math.round((a - b) / b))
    for (let s = -steps; s <= steps; s++) {
      const off = steps ? (s / steps) * (a - b) : 0
      const cu = (u + tu * off - u0) / PX, cw = (w + tw * off - w0) / PX, r = b / PX
      for (let y = Math.max(0, Math.ceil(cw - r)); y <= Math.min(tall - 1, cw + r); y++) {
        const half = Math.sqrt(Math.max(0, r * r - (y - cw) ** 2))
        for (let x = Math.max(0, Math.ceil(cu - half)); x <= Math.min(wide - 1, cu + half); x++) mark(y * wide + x, d)
      }
    }
  }
  for (let i = 0; i < count; i++) if (KIND[i] === SOLID || KIND[i] === GHOST) stamp(i, 0.9, (at, d) => d > solid[at] && (solid[at] = d))
  // The leaves nearest the sun first: each is as dark as those already laid over it.
  const over = new Float32Array(LEAVES.length)
  const depth = LEAVES.map((one) => dot(one.p, SUN))
  for (const k of LEAVES.map((_, k) => k).sort((a, b) => depth[b] - depth[a])) {
    const one = LEAVES[k]
    let sum = 0
    for (let j = 0; j < one.many; j++) {
      const [u, w] = seen(one.first + j)
      sum += leaves[Math.round((w - w0) / PX) * wide + Math.round((u - u0) / PX)] || 0
    }
    over[k] = sum / one.many
    for (let j = 0; j < one.many; j++) stamp(one.first + j, 1, (at, d) => {
      if (last[at] === k) return
      last[at] = k
      leaves[at]++
      high[at] = Math.max(high[at], d)
      low[at] = Math.min(low[at], d)
    })
  }
  // How much of the sun a place has, softer the further off what shades it stands: the sun is half
  // a degree wide.
  const TAPS = [[0, 0], [0.55, 0.2], [-0.4, 0.5], [-0.25, -0.6], [0.45, -0.5], [0.95, -0.1], [-0.95, 0.1], [0.1, 0.95], [-0.1, -0.97]]
  const sun = [0, 0, 0]
  const sunAt = (i, dx = 0, dy = 0, dz = 0) => {
    const [u, w, d] = seen(i, dx, dy, dz)
    const x = (u - u0) / PX, y = (w - w0) / PX
    const at = (dx, dy) => clamp(Math.round(y + dy), 0, tall - 1) * wide + clamp(Math.round(x + dx), 0, wide - 1)
    const here = at(0, 0), bias = 0.014 + 1.6 * Math.min(SIZE[i * 3 + 1], 0.02)
    // (Nor sharper than the splat it falls on.)
    const own = SIZE[i * 3 + 1] * 0.8
    const wideOf = (off) => clamp(Math.max(off * 0.0047, own) / PX, 1.1, 9)
    const rs = wideOf(Math.max(solid[here], solid[at(5, 0)], solid[at(-5, 0)], solid[at(0, 5)], solid[at(0, -5)]) - d)
    const rl = wideOf(high[here] > -1e8 ? high[here] - d : 1.5)
    let r = 0, g = 0, b = 0
    for (const [dx, dy] of TAPS) {
      if (solid[at(dx * rs, dy * rs)] > d + bias) continue
      const k = at(dx * rl, dy * rl)
      let n = leaves[k]
      if (n) n *= high[k] - low[k] < 0.02 ? (high[k] > d + 0.01 ? 1 : 0) : clamp((high[k] - d) / (high[k] - low[k]), 0, 1)
      r += 0.2 ** n
      g += 0.155 ** n
      b += 0.08 ** n
    }
    sun[0] = r / TAPS.length
    sun[1] = g / TAPS.length
    sun[2] = b / TAPS.length
    return sun
  }

  // Where the edge of a shade crosses a splat, four of half its size take its place, and four more
  // in the place of each, so the edge is one. (Walls finer than gravel, whose grains hide it; moss
  // and bark have none to keep.)
  const gone = new Uint8Array(MOST)
  for (let turn = 0, i = 0; turn < 2; turn++) for (const till = count; i < till; i++) {
    const k = i * 3, a = SIZE[k], b = SIZE[k + 1], onWall = Math.max(Math.abs(AT[k]), -AT[k + 2]) > H - 0.06
    if (KIND[i] !== SOLID || ALPHA[i] !== SOFT || (!onWall && AT[k + 1] > 0.02) || Math.min(a, b) < reach(AT[k], AT[k + 1], AT[k + 2]) * grain * (onWall ? 0.0022 : 0.0053)) continue
    const t = [ALONG[k], ALONG[k + 1], ALONG[k + 2]], n = [UP[k], UP[k + 1], UP[k + 2]], o = cross(n, t)
    let least = 1, most = 0
    for (const [q, r] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const g = sunAt(i, ...[0, 1, 2].map((c) => (t[c] * a * q + o[c] * b * r) * 0.6))[1]
      least = Math.min(least, g)
      most = Math.max(most, g)
    }
    if (most - least < 0.3) continue
    gone[i] = 1
    for (const q of [-1, 1]) for (const r of [-1, 1]) put([0, 1, 2].map((c) => AT[k + c] + t[c] * a * q * 0.42 + o[c] * b * r * 0.42), n, t, a * 0.54, b * 0.54, times([TINT[k], TINT[k + 1], TINT[k + 2]], 0.98 + 0.04 * rnd()))
  }

  // The sun first: what each splat has of it, and what it gives back into its cell.
  const share = new Float32Array(count * 3)
  const CELL = 0.06, X0 = -5.1, Y0 = -0.12, Z0 = -5.1, NX = 170, NY = 84, NZ = 212
  const cells = NX * NY * NZ, full = new Uint8Array(cells), leafy = new Float32Array(cells), given = new Float32Array(cells * 3), parts = new Float32Array(cells)
  const cellOf = (x, y, z) => {
    const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL), k = Math.floor((z - Z0) / CELL)
    return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : (k * NY + j) * NX + i
  }
  let owner = 0
  for (let i = 0; i < count; i++) {
    const kind = KIND[i], k = i * 3
    if (kind === FAR) continue
    let s
    if (kind === LEAF) {
      while (owner + 1 < LEAVES.length && LEAVES[owner + 1].first <= i) owner++
      s = sunAt(i)
      const through = 0.42 ** over[owner], open = Math.min(1, s[0] / 0.2 ** over[owner] || 0)
      s = [through * open, through * open, through * open]
    } else s = sunAt(i)
    const face = UP[k] * SUN[0] + UP[k + 1] * SUN[1] + UP[k + 2] * SUN[2]
    const takes = kind === LEAF ? 0.3 + 0.7 * Math.abs(face) : kind === FUZZ ? 0.72 : Math.max(0, face)
    for (let c = 0; c < 3; c++) share[k + c] = s[c] * takes * SUNLIGHT[c]
    const cell = cellOf(AT[k] - UP[k] * 0.02, AT[k + 1] - UP[k + 1] * 0.02, AT[k + 2] - UP[k + 2] * 0.02)
    if (cell < 0) continue
    if (kind === LEAF) leafy[cell] += SIZE[k] * SIZE[k + 1] * 3.14
    else if (kind !== FUZZ) full[cell] = 1
    const area = SIZE[k] * SIZE[k + 1]
    parts[cell] += area
    // (What the leaves give their neighbours is taken for gold: red, it stained the walls.)
    for (let c = 0; c < 3; c++) given[cell * 3 + c] += area * (kind === LEAF ? [0.36, 0.27, 0.13][c] : Math.min(0.8, TINT[k + c])) * (share[k + c] + 0.35 * SKYLIGHT[c]) * 0.3183
  }
  for (let i = 0; i < cells; i++) if (parts[i]) for (let c = 0; c < 3; c++) given[i * 3 + c] /= parts[i]

  // Then the sky and the light that comes off things: gathered from all round at every point of the
  // grid that something stands near.
  const need = new Uint8Array(GX * GY * GZ)
  const gridOf = (i) => {
    const k = i * 3
    return [(AT[k] + UP[k] * 0.07 - X0) / STEP, (AT[k + 1] + UP[k + 1] * 0.07 - Y0) / STEP, (AT[k + 2] + UP[k + 2] * 0.07 - Z0) / STEP]
  }
  const RAYS = 56, ways = Array.from({ length: RAYS }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / RAYS, r = Math.sqrt(1 - y * y), a = k * 2.39996
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  })
  const skyAt = ways.map((way) => {
    const glow = 1 + 1.4 * Math.max(0, dot(way, SUN)) ** 5
    const up = smooth(-0.15, 0.1, way[1])
    return blend(times(EARTHLIGHT, 0.3183), times(SKYLIGHT, 0.3183 * glow), up)
  })
  const corners = [0, 1, 2, 3, 4, 5, 6, 7]
  for (let i = 0; i < count; i++) {
    if (KIND[i] === FAR || KIND[i] === GHOST) continue
    const [x, y, z] = gridOf(i)
    const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z)
    if (a < 0 || b < 0 || c < 0 || a + 1 >= GX || b + 1 >= GY || c + 1 >= GZ) continue
    for (const q of corners) need[((c + (q >> 2)) * GY + b + ((q >> 1) & 1)) * GX + a + (q & 1)] = 1
  }
  for (let c = 0; c < GZ; c++) for (let b = 0; b < GY; b++) for (let a = 0; a < GX; a++) {
    const at = (c * GY + b) * GX + a
    if (!need[at] || KNOWN[at]) continue
    KNOWN[at] = 1
    const x = X0 + a * STEP, y = Y0 + b * STEP, z = Z0 + c * STEP
    const inside = cellOf(x, y, z)
    if (inside >= 0 && full[inside]) {
      KNOWN[at] = 2
      continue
    }
    for (let k = 0; k < RAYS; k++) {
      const way = ways[k]
      let r = 0, g = 0, bl = 0, open = 1
      let px = x, py = y, pz = z
      for (let s = 0; s < 130; s++) {
        px += way[0] * CELL
        py += way[1] * CELL
        pz += way[2] * CELL
        const cell = cellOf(px, py, pz)
        if (cell < 0) break
        if (leafy[cell]) {
          const stops = 1 - Math.exp(-leafy[cell] / (CELL * CELL * 2)), k3 = cell * 3
          r += open * stops * given[k3]
          g += open * stops * given[k3 + 1]
          bl += open * stops * given[k3 + 2]
          open *= 1 - stops
        }
        if (full[cell]) {
          const k3 = cell * 3
          r += open * given[k3]
          g += open * given[k3 + 1]
          bl += open * given[k3 + 2]
          open = 0
          break
        }
      }
      r += open * skyAt[k][0]
      g += open * skyAt[k][1]
      bl += open * skyAt[k][2]
      for (let axis = 0; axis < 3; axis++) {
        const by = way[axis] * (12.566 / RAYS), to = at * 18 + axis * 6 + (by < 0 ? 3 : 0), much = Math.abs(by)
        SIDES[to] += r * much
        SIDES[to + 1] += g * much
        SIDES[to + 2] += bl * much
      }
    }
  }

  // The dark where things meet, closer in than that grid sees.
  const FINE = 0.03, FX = 304, FY = 74, FZ = 304
  const close = new Uint8Array(FX * FY * FZ)
  const fineOf = (x, y, z) => {
    // (The gravel lies in the middle of a cell's height: on its edge, half the grains were in the dark.)
    const i = Math.floor((x + 4.56) / FINE), j = Math.floor((y + 0.105) / FINE), k = Math.floor((z + 4.56) / FINE)
    return i < 0 || j < 0 || k < 0 || i >= FX || j >= FY || k >= FZ ? -1 : (k * FY + j) * FX + i
  }
  for (let i = 0; i < count; i++) if (KIND[i] === SOLID || KIND[i] === GHOST) {
    const at = fineOf(AT[i * 3] - UP[i * 3] * 0.012, AT[i * 3 + 1] - UP[i * 3 + 1] * 0.012, AT[i * 3 + 2] - UP[i * 3 + 2] * 0.012)
    if (at >= 0) close[at] = 1
  }
  // What looks out nowhere is inside something: it is left out of the scan.
  const LOOKS = Array.from({ length: 26 }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / 26, r = Math.sqrt(1 - y * y)
    return [Math.cos(k * 2.39996) * r, y, Math.sin(k * 2.39996) * r]
  })
  const openness = (i) => {
    const k = i * 3, n = [UP[k], UP[k + 1], UP[k + 2]]
    const x = AT[k] + n[0] * 0.052, y = AT[k + 1] + n[1] * 0.052, z = AT[k + 2] + n[2] * 0.052
    let seen = 0, all = 0, out = 0
    for (const way of LOOKS) {
      const by = dot(way, n)
      if (by < 0.12) continue
      all += by
      let clear = 1
      let s = 1
      for (; s <= 18; s++) {
        const at = fineOf(x + way[0] * FINE * s, y + way[1] * FINE * s, z + way[2] * FINE * s)
        if (at >= 0 && close[at]) break
      }
      if (s <= 11) clear = (s - 1) / 11
      if (s > 18) out++
      seen += by * clear
    }
    if (!out) gone[i] = 1
    return all ? seen / all : 1
  }

  const air = [0, 0, 0]
  for (let i = 0; i < count; i++) {
    const kind = KIND[i], k = i * 3
    if (kind === FAR || kind === GHOST) continue
    const n = [UP[k], UP[k + 1], UP[k + 2]], fuzz = kind !== SOLID
    const [x, y, z] = gridOf(i)
    const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z)
    air[0] = air[1] = air[2] = 0
    let weigh = 0
    if (a >= 0 && b >= 0 && c >= 0 && a + 1 < GX && b + 1 < GY && c + 1 < GZ) for (const q of corners) {
      const dx = q & 1, dy = (q >> 1) & 1, dz = q >> 2, at = ((c + dz) * GY + b + dy) * GX + a + dx
      if (KNOWN[at] === 2) continue
      const off = [a + dx - x, b + dy - y, c + dz - z]
      const w = (1 - Math.abs(off[0])) * (1 - Math.abs(off[1])) * (1 - Math.abs(off[2])) * (fuzz ? 1 : clamp(0.55 + dot(off, n), 0.02, 1)) + 1e-5
      weigh += w
      for (let axis = 0; axis < 3; axis++) {
        const by = fuzz ? 1 / 6 : n[axis] * n[axis]
        const from = at * 18 + axis * 6 + (!fuzz && n[axis] < 0 ? 3 : 0)
        for (let ch = 0; ch < 3; ch++) air[ch] += w * by * (fuzz ? SIDES[from + ch] + SIDES[from + 3 + ch] : SIDES[from + ch])
      }
    }
    const shade = kind === LEAF ? 1 : mix(0.16, 1, openness(i))
    for (let ch = 0; ch < 3; ch++) {
      const sky = weigh ? (air[ch] / weigh) * shade : 0
      TINT[k + ch] *= (share[k + ch] * (kind === LEAF ? 1.5 : 1) + sky) * 0.3183
    }
  }
  return gone
}

// ---------- the file ----------
// SPZ 2: a 16-byte header, then all middles, opacities, colours, sizes and turns, gzipped.
function spz(scan) {
  const { at, along, up, size, tint, alpha, many } = scan
  const data = Buffer.alloc(16 + many * 19)
  data.writeUInt32LE(0x5053474e, 0)
  data.writeUInt32LE(2, 4)
  data.writeUInt32LE(many, 8)
  data[13] = 12 // bits after the point: a quarter of a millimetre
  let to = 16
  for (let i = 0; i < many * 3; i++, to += 3) data.writeIntLE(Math.round(at[i] * 4096), to, 3)
  for (let i = 0; i < many; i++) data[to++] = alpha[i]
  const byte = (x) => clamp(Math.round(x), 0, 255)
  for (let i = 0; i < many * 3; i++) data[to++] = byte(((clamp(tint[i], 0, 1) ** (1 / 2.2) - 0.5) / 0.28209479) * 0.15 * 255 + 127.5)
  // A splat's size is how far it is to where it has faded by a third: its half width over root two.
  for (let i = 0; i < many * 3; i++) data[to++] = byte((Math.log(size[i] / 1.41421) + 10) * 16)
  for (let i = 0; i < many; i++) {
    const k = i * 3
    const t = [along[k], along[k + 1], along[k + 2]], n = [up[k], up[k + 1], up[k + 2]], b = cross(n, t)
    // The turn that lays x, y, z on t, b, n.
    const m = [t, b, n], trace = m[0][0] + m[1][1] + m[2][2]
    let q
    if (trace > 0) {
      const s = 0.5 / Math.sqrt(trace + 1)
      q = [(m[1][2] - m[2][1]) * s, (m[2][0] - m[0][2]) * s, (m[0][1] - m[1][0]) * s, 0.25 / s]
    } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
      const s = 2 * Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2])
      q = [0.25 * s, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s]
    } else if (m[1][1] > m[2][2]) {
      const s = 2 * Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2])
      q = [(m[1][0] + m[0][1]) / s, 0.25 * s, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s]
    } else {
      const s = 2 * Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1])
      q = [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, 0.25 * s, (m[0][1] - m[1][0]) / s]
    }
    const long = Math.hypot(...q) * (q[3] < 0 ? -1 : 1)
    for (let c = 0; c < 3; c++) data[to++] = byte((q[c] / long) * 127.5 + 127.5)
  }
  return zlib.gzipSync(data)
}

// What the site's own scene needs to know of the maple (Garden.js), in millimetres: the leaves whose
// shade falls on what is built (middle and size), and where the ones that come down may lie.
function leavesOf() {
  const shade = [], fallen = [], mm = (x) => Math.round(x * 1000)
  const { x, z, deep, long } = PLAN.BENCH
  for (const { p, size } of LEAVES) {
    const down = (p[1] - 0.45) / SUN[1], bx = p[0] - SUN[0] * down, bz = p[2] - SUN[2] * down
    if (p[1] > 1.4 && Math.abs(bx - x) < deep + 0.1 && Math.abs(bz - z) < long / 2 + 0.25) shade.push(mm(p[0]), mm(p[1]), mm(p[2]), mm(size))
  }
  for (let k = 0; k < 400 && fallen.length < 64 * 3; k++) {
    const r = 2.9 * Math.sqrt(rnd()), a = rnd() * 6.283, x = MX + 0.6 + Math.cos(a) * r, z = MZ + 1 + Math.sin(a) * r
    if (Math.abs(x) > 4.2 || Math.abs(z) > 4.1 || Math.hypot(x - PLAN.BASIN.x, z - PLAN.BASIN.z) < 0.55 || Math.hypot(x - ISLES[0].x, z - ISLES[0].z) < 1.1) continue
    fallen.push(mm(x), mm(groundAt(x, z) + (onStep(x, z) ? 0.055 : 0.004)), mm(z))
  }
  return `// Written by the example's make.cjs with the scan, in millimetres. HANGING: the maple's leaves whose
// shade falls on what is built, each a middle and a size. FALLEN: where a falling leaf may lie.
export const HANGING = [${shade}]
export const FALLEN = [${fallen}]
`
}

// The garden, lit: what `spz` writes. Every part begins its chances at a number of its own, so that
// a change to one leaves the others as they were.
const PARTS = [[ground, -1102132688], [stones, -47470294], [walls, -514279533], [fence, 1611627115], [lantern, -125174997], [basin, -1319195948], [maple, 1333196785], [foliage, -56565233], [grove, -1917823905], [built, 955430021]]
function courtyard(coarser = 1) {
  count = LIMBS.length = LEAVES.length = 0
  for (const [part, start] of PARTS) {
    // The tree grows by the same chances its bark is laid by: only as fine is it the same tree. And
    // the shade of what is built has its edges where the world file's own shade has.
    grain = part === maple || part === built ? 1 : coarser
    state = start
    part()
  }
  grain = coarser
  const gone = light()
  // The ghosts are built, not scanned: they are left out of it.
  let many = 0
  for (let i = 0; i < count; i++) {
    if (KIND[i] === GHOST || gone[i]) continue
    for (const list of [AT, UP, ALONG, SIZE, TINT]) list.copyWithin(many * 3, i * 3, i * 3 + 3)
    ALPHA[many++] = ALPHA[i]
  }
  return { at: AT, up: UP, along: ALONG, size: SIZE, tint: TINT, alpha: ALPHA, many }
}

module.exports = ({ target, options = {}, skill }) => {
  if (options.scan) return bare(target, skill || path.join(__dirname, "..", ".."))
  const place = path.join(target, "public", "place")
  fs.mkdirSync(place, { recursive: true })
  fs.writeFileSync(path.join(place, "courtyard.spz"), spz(courtyard()))
  fs.writeFileSync(path.join(target, "components/journey/world/leaves.js"), leavesOf())
  fs.writeFileSync(path.join(place, "courtyard-small.spz"), spz(courtyard(1.8)))
}

// The owner's scan has come: the garden's world, pages and words give way to the bare room's, and
// what else it brought to the starter's own, or to nothing. Its typefaces stay, for theme.js names them.
function bare(target, skill) {
  const into = path.join(target, "components/journey")
  const swap = { "world.js": "world/world.js", "home.js": "journeys/home.js", "about.js": "journeys/about.js", "copy.js": "routes/copy.js" }
  for (const [file, to] of Object.entries(swap)) fs.copyFileSync(path.join(__dirname, "bare", file), path.join(into, to))
  for (const file of ["app/site.css", "components/journey/routes/HomeRoute.js", "components/journey/routes/AboutRoute.js"]) fs.copyFileSync(path.join(skill, "starter", file), path.join(target, file))
  for (const file of ["Garden.js", "plan.cjs"]) fs.rmSync(path.join(into, "world", file))
  console.log(`the courtyard gave way to a bare room round the scan. Still to replace:
  components/journey/journeys/home.js   four stops laid out from the scan's size: the room's own stops
  components/journey/journeys/about.js  two stops: the page's own
  components/journey/routes/copy.js     every word (each one says what to replace)
  components/journey/world/world.js     what the scan cannot carry, built round it (a floor slab only, so far)
  components/journey/theme.js           the look (the courtyard's lichen until then)`)
}
