// The courtyard's stand-in scan, computed when the site is made. A package cannot carry a real
// scan (it is the owner's, and megabytes), so this example writes one: a small walled garden
// computed as gaussian splats, the way a phone app would hand one over, with its light baked
// in. Raked gravel, stone and plaster walls under a tiled cap, a maple of thousands of soft
// leaves, a bench, a stone lantern, moss, rocks and stepping stones.
//
// It is written as SPZ (version 2, the whole file gzipped), the open format phone apps export
// and Spark reads, with Node's own zlib: no dependency. About 110,000 splats, under 2 MB.
//
// Metres, y up, the courtyard's middle at the origin, its gate in the front wall (+z). The
// world file builds the lane, the gate and the tray on the bench to these same measures:
// keep the two in step (worlds/courtyard/world.js, COURT).
const fs = require("fs")
const path = require("path")
const zlib = require("zlib")

const HALF = 4.5 // the courtyard is 9 m square inside its walls
const WALL = 2.15 // where the plaster stops and the tiled cap begins
const CAP = 2.45 // the top of the cap
const GATE = 0.75 // half the width of the opening in the front wall
const MAPLE = [2.2, -2.0]
const LANTERN = [0.55, -3.25]
const BENCH = [3.75, 0.4] // its middle; it runs along the right-hand wall
const ROCK = [-1.7, -2.7]

module.exports = ({ target, options = {}, skill }) => {
  // With the owner's scan (--scan, set in by the place kit's setup), the garden gives way to a
  // bare room round it: its world, rides and words (bare/), the starter's routes without the
  // garden's paper cards, and no stand-in scan.
  if (options.scan) return bare(target, skill || path.join(__dirname, "..", ".."))
  const file = path.join(target, "public", "place", "courtyard.spz")
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const splats = courtyard()
  fs.writeFileSync(file, spz(splats))
}

function bare(target, skill) {
  const into = path.join(target, "components", "journey")
  const swap = { "world.js": "world/world.js", "home.js": "journeys/home.js", "about.js": "journeys/about.js", "copy.js": "routes/copy.js" }
  for (const [file, to] of Object.entries(swap)) fs.copyFileSync(path.join(__dirname, "bare", file), path.join(into, to))
  for (const route of ["HomeRoute.js", "AboutRoute.js"]) fs.copyFileSync(path.join(skill, "starter", "components", "journey", "routes", route), path.join(into, "routes", route))
  fs.rmSync(path.join(into, "routes", "courtyard.css"), { force: true })
  console.log(`the courtyard gave way to a bare room round the scan. Still to replace:
  components/journey/journeys/home.js   four stops laid out from the scan's size: the room's own stops
  components/journey/journeys/about.js  two stops: the page's own
  components/journey/routes/copy.js     every word (each one says what to replace)
  components/journey/world/world.js     what the scan cannot carry, built round it (a floor slab only, so far)
  components/journey/theme.js           the look (the courtyard's lichen until then)`)
}

// ---------------------------------------------------------------- the light it was "captured" in
// Late afternoon, from the left and a little behind the gate: the same direction the scene's
// own sun takes by day (world/Scene.js), so the built gate and the scan agree. Its light is
// baked in: the theme's light does not reach a scan.
const SUN = norm([-0.5, 0.51, 0.62])
// A clear afternoon, the sun a little warm and the shade a little cool: warm enough to agree
// with the theme's key, never orange.
const SUNLIGHT = [1.0, 0.95, 0.86]
const SKY = [0.6, 0.65, 0.72]
const BOUNCE = [0.34, 0.33, 0.3] // the sunlit gravel lights what faces it

function light(albedo, p, n, { ao = 1, shade = 1 } = {}) {
  const facing = Math.max(0, dot(n, SUN))
  // The crown's shadow on an upright face is kept soft: seen square on, a dark patch the size
  // of the tree reads as a stain, not as shade.
  const sun = facing * (Math.abs(n[1]) < 0.5 ? Math.max(0.6, sunlit(p)) : sunlit(p)) * shade
  const sky = ao * (0.75 + 0.25 * n[1])
  const bounce = ao * 0.5 * (1 - n[1])
  return albedo.map((value, c) => soft(value * (SKY[c] * sky + BOUNCE[c] * bounce + SUNLIGHT[c] * sun * 1.05)))
}
// Bright things roll off instead of clipping, as a camera's picture does.
const soft = (value) => (value < 0.8 ? value : 0.8 + 0.2 * (1 - Math.exp(-(value - 0.8) * 5)))

// How much sun reaches a point: walls, then the maple's crown, which lets light through in
// patches.
function sunlit(p) {
  for (const [axis, at] of [[0, -HALF - 0.2], [0, HALF + 0.2], [2, -HALF - 0.2], [2, HALF + 0.2]]) {
    const toward = SUN[axis]
    if (Math.abs(toward) < 1e-6 || (at - p[axis]) / toward <= 0) continue
    const t = (at - p[axis]) / toward
    const y = p[1] + t * SUN[1]
    const along = p[axis === 0 ? 2 : 0] + t * SUN[axis === 0 ? 2 : 0]
    const inGate = axis === 2 && at > 0 && Math.abs(along) < GATE && y < 2.3
    if (y < CAP && Math.abs(along) < HALF + 0.3 && !inGate) return 0.06
  }
  const through = crownCrossing(p)
  if (through <= 0) return 1
  const dapple = noise3(p[0] * 4.1, p[1] * 4.1, p[2] * 4.1)
  return Math.max(0.35, Math.min(1, 1.15 - through * 0.55 + (dapple - 0.5) * 1.3))
}

// The length of the sun's ray from p that runs through the crown (an ellipsoid).
const CROWN = { at: [MAPLE[0] - 0.2, 3.4, MAPLE[1] + 0.1], r: [2.3, 1.2, 2.1] }
function crownCrossing(p) {
  const o = [0, 1, 2].map((i) => (p[i] - CROWN.at[i]) / CROWN.r[i])
  const d = [0, 1, 2].map((i) => SUN[i] / CROWN.r[i])
  const a = dot(d, d)
  const b = 2 * dot(o, d)
  const c = dot(o, o) - 1
  const disc = b * b - 4 * a * c
  if (disc <= 0) return 0
  const root = Math.sqrt(disc)
  const t0 = Math.max(0, (-b - root) / (2 * a))
  const t1 = (-b + root) / (2 * a)
  return t1 > t0 ? t1 - t0 : 0
}

// ---------------------------------------------------------------- the garden
function courtyard() {
  const out = createSplats()
  const random = seeded(4521)
  const jitter = (amount) => (random() - 0.5) * 2 * amount
  const pick = (list) => list[Math.floor(random() * list.length)]
  const vary = (rgb, amount) => rgb.map((value) => clamp01(value + jitter(amount)))
  const mixed = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t)

  // Where there is no gravel: the moss round the maple, the moss round the rock, the stones.
  const mossAt = (x, z) => {
    const islands = [[MAPLE[0] - 0.2, MAPLE[1] - 0.2, 1.75], [ROCK[0], ROCK[1], 1.05]]
    let most = -Infinity
    for (const [cx, cz, r] of islands) {
      const angle = Math.atan2(z - cz, x - cx)
      const edge = r * (1 + 0.16 * Math.sin(angle * 3 + cx) + 0.08 * Math.sin(angle * 7 + cz))
      most = Math.max(most, 1 - Math.hypot(x - cx, z - cz) / edge)
    }
    return most // above 0 inside an island
  }
  const STONES = [[0.05, 3.7, 0.3], [-0.35, 2.95, 0.27], [0.15, 2.2, 0.29], [0.7, 1.5, 0.26], [1.4, 0.95, 0.28], [2.2, 0.6, 0.25], [2.95, 0.45, 0.24]]
  const onStone = (x, z) => STONES.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r + 0.03)

  // Gravel: raked in lines across the courtyard, and in rings round the islands.
  const GRAVEL = [0.69, 0.67, 0.62]
  const DARK_GRAIN = [0.5, 0.48, 0.45]
  const wave = 0.13
  const ridge = (x, z) => {
    const inside = -mossAt(x, z) // 0 at an island's edge, growing outward
    const phase = inside < 0.45 ? inside * 9.5 : z / wave
    return 0.006 * Math.sin(phase * Math.PI * 2)
  }
  for (let n = 0; n < 36000; n++) {
    const x = (random() - 0.5) * 2 * (HALF - 0.05)
    const z = (random() - 0.5) * 2 * (HALF - 0.05)
    if (mossAt(x, z) > -0.02 || onStone(x, z)) continue
    const y = 0.015 + ridge(x, z)
    const dx = (ridge(x + 0.01, z) - ridge(x - 0.01, z)) / 0.02
    const dz = (ridge(x, z + 0.01) - ridge(x, z - 0.01)) / 0.02
    const normal = norm([-dx, 1, -dz])
    const grain = random() < 0.12 ? vary(DARK_GRAIN, 0.06) : vary(GRAVEL, 0.05)
    const ao = 1 - 0.3 * Math.exp(-(HALF - Math.max(Math.abs(x), Math.abs(z))) / 0.5)
    out.add([x, y, z], normal, [0.024, 0.024, 0.007], light(grain, [x, y, z], normal, { ao }), 0.93, random)
  }

  // Moss: low mounds, darker in their folds, and leaves fallen into them.
  const MOSS = [[0.24, 0.34, 0.14], [0.33, 0.45, 0.17], [0.45, 0.56, 0.22]]
  for (let n = 0; n < 12000; n++) {
    const x = (random() - 0.5) * 2 * HALF
    const z = (random() - 0.5) * 2 * HALF
    const inside = mossAt(x, z)
    if (inside <= 0) continue
    const lump = noise3(x * 3.1, 0, z * 3.1)
    const y = 0.02 + 0.11 * Math.sqrt(inside) * (0.6 + 0.6 * lump)
    const normal = norm([jitter(0.4), 1, jitter(0.4)])
    const colour = vary(mixed(MOSS[Math.floor(lump * 2.99)], MOSS[2], random() * 0.3), 0.035)
    out.add([x, y, z], normal, [0.03, 0.03, 0.012], light(colour, [x, y, z], normal, { ao: 0.75 + 0.25 * lump }), 0.96, random)
  }

  // Stepping stones: flat, worn, a little proud of the gravel.
  const STONE = [0.42, 0.43, 0.4]
  for (const [sx, sz, r] of STONES) {
    const tone = vary(STONE, 0.04)
    for (let n = 0; n < 380 * r * r * 12; n++) {
      const angle = random() * Math.PI * 2
      const reach = Math.sqrt(random())
      const edge = r * (1 + 0.1 * Math.sin(angle * 3 + sx * 5))
      const top = reach < 0.93
      const x = sx + Math.cos(angle) * edge * reach
      const z = sz + Math.sin(angle) * edge * reach
      const y = top ? 0.045 + jitter(0.004) : 0.02 + random() * 0.02
      const normal = top ? norm([jitter(0.08), 1, jitter(0.08)]) : norm([Math.cos(angle), 0.3, Math.sin(angle)])
      const colour = vary(mixed(tone, [0.36, 0.4, 0.3], random() < 0.1 ? 0.6 : 0), 0.035)
      out.add([x, y, z], normal, [0.026, 0.026, 0.008], light(colour, [x, y, z], normal), 0.97, random)
    }
  }

  // Rocks: two set in the moss, weathered, with lichen.
  const rock = ([cx, cz], [rx, ry, rz], seed, count) => {
    for (let n = 0; n < count; n++) {
      const u = random() * Math.PI * 2
      const v = Math.acos(1 - random() * 1.05) // the buried underside is left out
      const dir = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]
      const bump = 1 + 0.12 * (noise3(dir[0] * 2 + seed, dir[1] * 2, dir[2] * 2) - 0.5) * 2
      const p = [cx + dir[0] * rx * bump, Math.max(0.01, dir[1] * ry * bump), cz + dir[2] * rz * bump]
      const normal = norm([dir[0] / rx, dir[1] / ry, dir[2] / rz])
      const lichen = noise3(p[0] * 6, p[1] * 6, p[2] * 6) > 0.68
      const colour = lichen ? vary([0.55, 0.58, 0.44], 0.04) : vary([0.46, 0.44, 0.4], 0.05)
      out.add(p, normal, [0.03, 0.03, 0.01], light(colour, p, normal, { ao: 0.65 + 0.35 * dir[1] }), 0.98, random)
    }
  }
  rock(ROCK, [0.62, 0.48, 0.45], 3, 2600)
  rock([ROCK[0] - 0.75, ROCK[1] + 0.45], [0.3, 0.22, 0.26], 7, 700)

  // The walls: a course of stone blocks, limewash (grey-white with a green cast) streaked by
  // rain under the cap and mossed at the foot, and a cap of dark tiles that overhangs the
  // garden. Only their inner faces: a scan taken inside sees nothing else.
  const PLASTER = [0.8, 0.83, 0.79]
  const RAIN = [0.52, 0.56, 0.52]
  const WALL_MOSS = [0.33, 0.4, 0.24]
  const BLOCK = [0.53, 0.51, 0.47]
  const TILE = [0.22, 0.24, 0.26]
  const faces = [
    { origin: [-HALF, 0, HALF], along: [1, 0, 0], inward: [0, 0, -1], gate: true },
    { origin: [HALF, 0, HALF], along: [0, 0, -1], inward: [-1, 0, 0] },
    { origin: [HALF, 0, -HALF], along: [-1, 0, 0], inward: [0, 0, 1] },
    { origin: [-HALF, 0, -HALF], along: [0, 0, 1], inward: [1, 0, 0] },
  ]
  const span = 2 * HALF
  for (const face of faces) {
    const at = (s, y, out = 0) => [0, 1, 2].map((i) => face.origin[i] + face.along[i] * s + face.inward[i] * out + (i === 1 ? y : 0))
    for (let n = 0; n < 7600; n++) {
      const s = random() * span
      const y = random() * WALL
      const p = at(s, y)
      if (face.gate && Math.abs(p[0]) < GATE + 0.02) continue
      let colour
      if (y < 0.55) {
        // Blocks a course high, the joints a shade darker.
        const course = Math.floor(y / 0.275)
        const offset = course % 2 ? 0.3 : 0
        const block = Math.floor((s + offset) / 0.6)
        const joint = Math.min((s + offset) % 0.6, 0.6 - ((s + offset) % 0.6), y % 0.275, 0.275 - (y % 0.275)) < 0.018
        colour = joint ? [0.36, 0.35, 0.33] : vary(BLOCK.map((value) => value + (hash(block * 7 + course * 13 + face.origin[0]) - 0.5) * 0.12), 0.03)
      } else {
        // Rain run down from the cap in streaks, a damp band right under it, moss at the foot.
        const streak = Math.max(0, Math.sin(s * 5.3 + face.origin[0]) * Math.sin(s * 1.7 + 1)) ** 2 * Math.min(1, Math.max(0, (y - 0.7) / (WALL - 0.7))) * 0.85
        const damp = 0.5 * Math.exp(-(WALL - y) / 0.15)
        const moss = Math.exp(-(y - 0.55) / 0.2) * (0.5 + 0.5 * Math.sin(s * 3.1 + Math.sin(s * 1.3) * 2)) * 0.85
        const washed = mixed(PLASTER, RAIN, Math.min(1, streak + damp + 0.06 * noise3(s * 1.3, y * 1.3, face.origin[0])))
        colour = vary(mixed(washed, WALL_MOSS, Math.min(1, moss)), 0.018)
      }
      const ao = (1 - 0.35 * Math.exp(-y / 0.35)) * (1 - 0.25 * Math.exp(-Math.min(s, span - s) / 0.4))
      out.add(p, face.inward, [0.05, 0.05, 0.01], light(colour, p, face.inward, { ao }), 0.99, random)
    }
    // The cap: tiles in rows, sloping down toward the garden, under it a band of shadow.
    for (let n = 0; n < 2600; n++) {
      const s = random() * span
      const across = random() * 0.45
      if (face.gate && Math.abs(at(s, 0)[0]) < GATE + 0.05) continue
      const y = CAP - across * 0.45
      const p = at(s, y, across - 0.12)
      const slope = norm([face.inward[0] * 0.45, 1, face.inward[2] * 0.45])
      const row = Math.sin(s * Math.PI * 2 / 0.22) * 0.5 + 0.5
      const colour = vary(TILE.map((value) => value + 0.05 * row), 0.02)
      out.add(p, slope, [0.045, 0.045, 0.01], light(colour, p, slope), 0.99, random)
    }
    for (let n = 0; n < 900; n++) {
      const s = random() * span
      if (face.gate && Math.abs(at(s, 0)[0]) < GATE + 0.05) continue
      const p = at(s, WALL + random() * 0.08, 0.04 + random() * 0.28)
      out.add(p, [0, -1, 0], [0.04, 0.04, 0.008], light(vary(TILE, 0.02), p, [0, -1, 0], { ao: 0.5 }), 0.98, random)
    }
  }

  // Shrubs clipped into mounds, in the far left-hand corner and by the bench.
  const GREEN = [[0.16, 0.27, 0.12], [0.22, 0.36, 0.15], [0.33, 0.47, 0.2]]
  for (const [cx, cz, rx, ry, rz] of [[-3.55, -3.6, 0.85, 0.7, 0.75], [-2.65, -3.85, 0.6, 0.5, 0.5], [-3.85, -2.5, 0.5, 0.45, 0.55], [3.85, 3.75, 0.5, 0.42, 0.5]]) {
    for (let n = 0; n < 2400 * rx * rz; n++) {
      const u = random() * Math.PI * 2
      const v = Math.acos(1 - random() * 1.1)
      const dir = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]
      const depth = 1 - random() * random() * 0.25
      const p = [cx + dir[0] * rx * depth, Math.max(0.02, dir[1] * ry * depth), cz + dir[2] * rz * depth]
      const tip = noise3(p[0] * 9, p[1] * 9, p[2] * 9)
      const colour = vary(GREEN[Math.min(2, Math.floor((tip * 0.7 + (depth - 0.75) * 1.2) * 3))], 0.03)
      out.add(p, dir, [0.03, 0.03, 0.012], light(colour, p, dir, { ao: 0.55 + 0.45 * depth * (0.5 + 0.5 * dir[1]) }), 0.97, random)
    }
  }

  // The bench: four oiled slats on two blocks of stone, along the right-hand wall.
  const WOOD = [0.36, 0.23, 0.14]
  const [bx, bz] = BENCH
  const box = (centre, size, colourOf, count, ao = 1) => {
    const [w, h, d] = size
    const areas = [w * d, w * d, w * h, w * h, h * d, h * d]
    const total = areas.reduce((sum, value) => sum + value, 0)
    for (let n = 0; n < count; n++) {
      let pick = random() * total
      let face = 0
      while (pick > areas[face]) pick -= areas[face++]
      const u = random() - 0.5
      const v = random() - 0.5
      const normal = [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]][face]
      const local = [
        [u * w, h, v * d], [u * w, 0, v * d], [u * w, (v + 0.5) * h, d / 2], [u * w, (v + 0.5) * h, -d / 2], [w / 2, (v + 0.5) * h, u * d], [-w / 2, (v + 0.5) * h, u * d],
      ][face]
      const p = [centre[0] + local[0], centre[1] + local[1], centre[2] + local[2]]
      out.add(p, normal, [0.018, 0.018, 0.005], light(colourOf(p), p, normal, { ao: normal[1] < 0 ? 0.35 : ao }), 0.99, random)
    }
  }
  for (const z of [-0.85, 0.85]) box([bx, 0, bz + z], [0.4, 0.4, 0.28], () => vary([0.5, 0.49, 0.45], 0.04), 900, 0.8)
  // The tray and the cushion the world builds on the bench (world.js ON_BENCH: keep in step)
  // shade the slats round them, as they would have in a capture.
  const ON_BENCH = [[bx - 0.02, bz - 0.3, 0.34, 0.48], [bx, bz - 0.79, 0.4, 0.44]]
  const under = (p) => ON_BENCH.reduce((most, [cx, cz, w, d]) => {
    const out = Math.hypot(Math.max(0, Math.abs(p[0] - cx) - w / 2), Math.max(0, Math.abs(p[2] - cz) - d / 2))
    return Math.max(most, Math.exp(-out / 0.035))
  }, 0)
  for (let slat = 0; slat < 4; slat++) {
    const x = bx - 0.18 + slat * 0.12
    box([x, 0.4, bz], [0.1, 0.045, 2.1], (p) => vary(WOOD.map((value) => value * (0.85 + 0.3 * noise3(p[2] * 14, slat, 0)) * (1 - 0.55 * (p[1] > 0.44 ? under(p) : 0))), 0.02), 1300)
  }

  // The stone lantern: a footing, a post, a platform, the lamp box with its windows lit from
  // within, a roof with flared eaves and a knob on top.
  const [lx, lz] = LANTERN
  const STONE_GREY = (p) => {
    const lichen = noise3(p[0] * 7, p[1] * 7, p[2] * 7) > 0.7
    return vary(lichen ? [0.52, 0.55, 0.42] : [0.56, 0.55, 0.52], 0.035)
  }
  box([lx, 0, lz], [0.52, 0.12, 0.52], STONE_GREY, 700, 0.7)
  for (let n = 0; n < 1100; n++) {
    const a = random() * Math.PI * 2
    const y = 0.12 + random() * 0.55
    const r = 0.09 + 0.015 * Math.sin(y * 9)
    const normal = [Math.cos(a), 0, Math.sin(a)]
    const p = [lx + normal[0] * r, y, lz + normal[2] * r]
    out.add(p, normal, [0.018, 0.018, 0.005], light(STONE_GREY(p), p, normal), 0.99, random)
  }
  box([lx, 0.67, lz], [0.46, 0.1, 0.46], STONE_GREY, 900)
  // The lamp box: four corner posts and a lit opening on each face.
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box([lx + cx * 0.13, 0.77, lz + cz * 0.13], [0.06, 0.32, 0.06], STONE_GREY, 260)
  const GLOW = [1.0, 0.84, 0.52]
  for (let n = 0; n < 900; n++) {
    // The light inside, seen through the openings: warm, and brightest at its heart.
    const p = [lx + jitter(0.1), 0.8 + random() * 0.26, lz + jitter(0.1)]
    const heart = 1 - Math.min(1, Math.hypot(p[0] - lx, p[1] - 0.92, p[2] - lz) / 0.17)
    out.add(p, norm([jitter(1), jitter(1), jitter(1)]), [0.03, 0.03, 0.03], GLOW.map((value) => soft(value * (0.75 + 0.45 * heart))), 0.55 + 0.4 * heart, random)
  }
  for (let n = 0; n < 2200; n++) {
    // The roof: a low pyramid, its eaves curling up at the corners.
    const u = random() - 0.5
    const v = random() - 0.5
    const corner = Math.max(Math.abs(u), Math.abs(v)) * 2
    const curl = Math.pow(Math.abs(u * v) * 4, 1.5) * 0.06
    const y = 1.09 + (1 - corner) * 0.24 + curl
    const p = [lx + u * 0.68, y, lz + v * 0.68]
    const normal = norm([u * 0.6, 1, v * 0.6])
    out.add(p, normal, [0.02, 0.02, 0.006], light(STONE_GREY(p), p, normal), 0.99, random)
  }
  for (let n = 0; n < 500; n++) {
    const p = [lx + jitter(0.3), 1.09 - random() * 0.04, lz + jitter(0.3)]
    out.add(p, [0, -1, 0], [0.025, 0.025, 0.006], light([0.4, 0.38, 0.35], p, [0, -1, 0], { ao: 0.6 }).map((value, c) => value + GLOW[c] * 0.15), 0.98, random)
  }
  for (let n = 0; n < 260; n++) {
    const dir = norm([jitter(1), jitter(1), jitter(1)])
    const p = [lx + dir[0] * 0.065, 1.4 + dir[1] * 0.075, lz + dir[2] * 0.065]
    out.add(p, dir, [0.016, 0.016, 0.005], light(STONE_GREY(p), p, dir), 0.99, random)
  }

  // The maple: a trunk that leans out over the moss, boughs that spread, and a crown of leaves
  // in clumps, crimson to amber, darker deep inside where the sun does not reach.
  const BARK = [0.38, 0.32, 0.27]
  const tube = (points, radii, count) => {
    for (let n = 0; n < count; n++) {
      const t = random()
      const p0 = bezier(points, t)
      const ahead = norm(sub(bezier(points, Math.min(1, t + 0.01)), bezier(points, Math.max(0, t - 0.01))))
      const side = norm(cross(ahead, Math.abs(ahead[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
      const other = cross(ahead, side)
      const a = random() * Math.PI * 2
      const normal = side.map((value, i) => value * Math.cos(a) + other[i] * Math.sin(a))
      const r = radii[0] + (radii[1] - radii[0]) * t
      const p = p0.map((value, i) => value + normal[i] * r)
      const ridged = 0.85 + 0.3 * noise3(p[0] * 3, p[1] * 18, p[2] * 3)
      out.add(p, normal, [0.016, 0.03, 0.005], light(vary(BARK.map((value) => value * ridged), 0.02), p, normal, { ao: 0.9 }), 0.99, random)
    }
  }
  const [mx, mz] = MAPLE
  const fork = [mx - 0.35, 1.85, mz + 0.05]
  tube([[mx, 0, mz], [mx - 0.05, 0.7, mz], [mx - 0.3, 1.3, mz + 0.05], fork], [0.15, 0.09], 3000)
  const tips = []
  for (let bough = 0; bough < 7; bough++) {
    const a = (bough / 7) * Math.PI * 2 + 0.4
    const reach = 1.3 + hash(bough) * 0.7
    const tip = [fork[0] + Math.cos(a) * reach, 3.0 + hash(bough + 9) * 0.9, fork[2] + Math.sin(a) * reach * 0.9]
    // Keep every tip under the crown's skin: a bare bough against the sky reads as a dotted line.
    const edge = Math.min(1, Math.hypot((tip[0] - CROWN.at[0]) / CROWN.r[0], (tip[2] - CROWN.at[2]) / CROWN.r[2]))
    tip[1] = Math.min(tip[1], 2.7 + 1.85 * Math.sqrt(1 - edge * edge) - 0.35)
    const mid = [fork[0] + Math.cos(a) * reach * 0.45, 2.45 + hash(bough + 3) * 0.35, fork[2] + Math.sin(a) * reach * 0.4]
    tube([fork, mid, tip], [0.075, 0.025], 420)
    tips.push(tip)
  }
  const LEAVES = [[0.62, 0.11, 0.08], [0.72, 0.17, 0.09], [0.78, 0.28, 0.1], [0.82, 0.45, 0.14], [0.55, 0.08, 0.07]]
  let leaves = 0
  for (let clump = 0; clump < 1000; clump++) {
    // Clumps fill a dome over the moss: thickest at its skin, thinner inside.
    const u = random() * Math.PI * 2
    const r = Math.sqrt(random())
    const cx = CROWN.at[0] + Math.cos(u) * CROWN.r[0] * r * 0.98
    const cz = CROWN.at[2] + Math.sin(u) * CROWN.r[2] * r * 0.98
    const top = 2.7 + 1.85 * Math.sqrt(1 - r * r)
    const low = 2.3 + 0.7 * (1 - r)
    const skin = Math.pow(random(), 0.45)
    const cy = low + (top - low) * skin
    const hue = Math.min(4, Math.floor(random() * 4 + (skin > 0.8 ? 0.4 : -0.6) + (r > 0.7 ? 0.5 : 0)))
    const base = LEAVES[Math.max(0, hue)]
    for (let leaf = 0; leaf < 26; leaf++) {
      const p = [cx + jitter(0.17), cy + jitter(0.12), cz + jitter(0.17)]
      const facing = norm([jitter(1), 0.6 + random(), jitter(1)])
      const inner = 0.55 + 0.45 * skin
      const colour = vary(base, 0.04).map((value) => value * inner)
      out.add(p, facing, [0.034, 0.03, 0.004], light(colour, p, facing, { ao: 0.6 + 0.4 * skin, shade: 0.75 + 0.25 * skin }), 0.95, random)
      leaves++
    }
  }
  // Leaves fallen on the moss and the gravel under the crown, a few blown further.
  for (let n = 0; n < 1100; n++) {
    const spread = random() < 0.9 ? 0.9 : 1.6
    const u = random() * Math.PI * 2
    const r = Math.sqrt(random()) * spread
    const x = CROWN.at[0] + Math.cos(u) * CROWN.r[0] * r
    const z = CROWN.at[2] + Math.sin(u) * CROWN.r[2] * r
    if (Math.abs(x) > HALF - 0.1 || Math.abs(z) > HALF - 0.1) continue
    const inside = mossAt(x, z)
    const y = inside > 0 ? 0.035 + 0.11 * Math.sqrt(inside) : 0.03
    const normal = norm([jitter(0.3), 1, jitter(0.3)])
    out.add([x, y, z], normal, [0.03, 0.026, 0.004], light(vary(pick(LEAVES), 0.05).map((value) => value * 0.85), [x, y, z], normal), 0.95, random)
  }

  return out
}

// ---------------------------------------------------------------- splats, and SPZ
function createSplats() {
  const list = { position: [], scale: [], rotation: [], alpha: [], colour: [] }
  return {
    list,
    get count() {
      return list.alpha.length
    },
    // A flat splat lying on a surface: its thin axis along the normal, turned at random about it.
    add(p, normal, size, colour, alpha, random) {
      list.position.push(p[0], p[1], p[2])
      const grow = 0.8 + random() * 0.4
      list.scale.push(size[0] * grow, size[1] * grow, size[2])
      const half = random() * Math.PI
      const q = mulQuat(towardZ(norm(normal)), [0, 0, Math.sin(half), Math.cos(half)])
      list.rotation.push(...q)
      list.alpha.push(alpha)
      list.colour.push(colour[0], colour[1], colour[2])
    },
  }
}

// SPZ version 2: a 16-byte header, then positions as 24-bit fixed point, alphas, colours,
// scales and rotations, each a byte, the whole gzipped. Colours are stored as the zeroth
// spherical harmonic, as gaussian splats are trained.
function spz(splats) {
  const { list } = splats
  const count = splats.count
  const BITS = 12
  const SH_C0 = 0.28209479177387814
  const COLOUR_SCALE = 0.15
  const bytes = Buffer.alloc(16 + count * (9 + 1 + 3 + 3 + 3))
  bytes.writeUInt32LE(0x5053474e, 0) // "NGSP"
  bytes.writeUInt32LE(2, 4)
  bytes.writeUInt32LE(count, 8)
  bytes.writeUInt8(0, 12) // no view-dependent colour
  bytes.writeUInt8(BITS, 13)
  bytes.writeUInt8(0, 14)
  let at = 16
  const byte = (value) => Math.max(0, Math.min(255, Math.round(value)))
  for (let i = 0; i < count * 3; i++) {
    const fixed = Math.round(list.position[i] * (1 << BITS))
    bytes.writeIntLE(Math.max(-8388608, Math.min(8388607, fixed)), at, 3)
    at += 3
  }
  for (let i = 0; i < count; i++) bytes[at++] = byte(list.alpha[i] * 255)
  for (let i = 0; i < count * 3; i++) bytes[at++] = byte(((list.colour[i] - 0.5) / SH_C0) * COLOUR_SCALE * 255 + 127.5)
  for (let i = 0; i < count * 3; i++) bytes[at++] = byte((Math.log(list.scale[i]) + 10) * 16)
  for (let i = 0; i < count; i++) {
    const q = list.rotation.slice(i * 4, i * 4 + 4)
    const sign = q[3] < 0 ? -1 : 1
    for (let c = 0; c < 3; c++) bytes[at++] = byte(q[c] * sign * 127.5 + 127.5)
  }
  return zlib.gzipSync(bytes, { level: 9 })
}

// ---------------------------------------------------------------- small maths
function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
// Smooth value noise, 0..1.
function noise3(x, y, z) {
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z)
  const ease = (t) => t * t * (3 - 2 * t)
  const ux = ease(x - fx), uy = ease(y - fy), uz = ease(z - fz)
  const corner = (i, j, k) => hash((fx + i) * 157 + (fy + j) * 113 + (fz + k) * 37)
  const lerp = (a, b, t) => a + (b - a) * t
  return lerp(
    lerp(lerp(corner(0, 0, 0), corner(1, 0, 0), ux), lerp(corner(0, 1, 0), corner(1, 1, 0), ux), uy),
    lerp(lerp(corner(0, 0, 1), corner(1, 0, 1), ux), lerp(corner(0, 1, 1), corner(1, 1, 1), ux), uy),
    uz
  )
}
function bezier(points, t) {
  let level = points
  while (level.length > 1) level = level.slice(1).map((p, i) => p.map((value, c) => level[i][c] + (value - level[i][c]) * t))
  return level[0]
}
const clamp01 = (value) => Math.max(0, Math.min(1, value))
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
function norm(v) {
  const length = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}
// The rotation that takes +z to n, as [x, y, z, w].
function towardZ(n) {
  const w = 1 + n[2]
  if (w < 1e-6) return [1, 0, 0, 0]
  const q = [-n[1], n[0], 0, w]
  const length = Math.hypot(...q)
  return q.map((value) => value / length)
}
function mulQuat(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ]
}

module.exports.courtyard = courtyard
module.exports.spz = spz
