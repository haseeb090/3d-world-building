// The shapes a particle cloud takes (world/Particles.js), each made as `count` grains: a word,
// a logo or picture, a photograph in its own depth, a model or a built thing, or a form worked
// out from numbers. Every shape comes back as { places: Float32Array(count * 4), colors:
// Uint8Array(count * 4) }: x, y, z in metres about the cloud's middle and the grain's turn to go
// (0 to 1), and its colour as sRGB bytes with, in the fourth, how round it is shaded (a bead) or
// how bright it is (a glow: `glowByte`).
//
// The grains of every shape are put in an order in which neighbours lie together, so the nth
// grain of a word and the nth of a galaxy travel with the grains they lay beside: a change is
// made of threads (THREAD grains each), and the cloud does not swap itself inside out. Most
// shapes are ordered by where the grains are, the low half first (Morton order). The forms that
// grow along something (the arm of a galaxy, the vein of a petal) are made in order already.
//
// Making one is a tenth of a second's work or more, so whatever makes is a generator that stops
// about every half a millisecond: the page has its turn in between (making.js), and `atOnce` runs
// one to its end.
//
// Everything here runs in Node, for the tests; words, pictures and models need a browser and are
// read in Particles.js.
import { createNoise, smoothstep } from "./terrain.js"

export const THREAD = 256 // grains that travel as one thread

export function atOnce(work) {
  let step = work.next()
  while (!step.done) step = work.next()
  return step.value
}
// `piece(from, to)` over 0 to `count`, `run` at a time, with a stop after each.
export function* pieces(count, piece, run = 1024) {
  for (let from = 0; from < count; from += run) {
    piece(from, Math.min(count, from + run))
    yield
  }
}

// The same grains every time, so two pictures of one moment can be compared.
export function seeded(seed) {
  const state = new Uint32Array([seed]) // in an array it is changed in place, and not made anew each time
  return () => {
    state[0] += 0x6d2b79f5
    let t = state[0]
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TAU = Math.PI * 2
const mix = (a, b, x) => a + (b - a) * x
// Two numbers from 0 to 1 into a point on the unit sphere, evenly.
const onSphere = (u, v) => {
  const z = 2 * u - 1
  const r = Math.sqrt(1 - z * z)
  return [r * Math.cos(TAU * v), z, r * Math.sin(TAU * v)]
}
// A picture of numbers, `w` by `h`, read between its pixels.
const between = (map, w, h) => (x, y) => {
  const i = Math.max(0, Math.min(w - 2, Math.floor(x)))
  const j = Math.max(0, Math.min(h - 2, Math.floor(y)))
  const u = Math.max(0, Math.min(1, x - i))
  const at = j * w + i
  return mix(mix(map[at], map[at + 1], u), mix(map[at + w], map[at + w + 1], u), Math.max(0, Math.min(1, y - j)))
}
// How far from the middle a thing falls that mostly falls near it: a bell, near enough.
const bell = (random) => random() + random() + random() + random() - 2

// How bright a grain is, 0 to 4, as a byte: fine steps where it is faint. A grain that hides the
// light behind it (dust in front of stars) is 0, and says so with a brightness below 0.
export const glowByte = (light) => (light < 0 ? 0 : Math.max(1, Math.min(255, Math.round(Math.sqrt(light / 4) * 255))))

// The galaxy and the helix deal their grains out alike, so the one can wind itself up into the
// other (`by: "wind"`): its lower half becomes the lower half of the rope, an arm a strand, a
// thread of the arm a thread of the strand, and what lies inmost in the galaxy the middle.
const THREADS = 20
const ARMS = 0.56
const MIDDLE = 0.82
function deal(n) {
  const side = n < 0.5 ? -1 : 1
  let m = (n * 2) % 1
  if (m < ARMS) {
    m = (m / ARMS) * 2
    const strand = Math.floor(m)
    m = (m % 1) * THREADS
    return { side, part: "arm", strand, thread: Math.floor(m), along: m % 1 }
  }
  if (m < MIDDLE) {
    m = ((m - ARMS) / (MIDDLE - ARMS)) * 24
    return { side, part: "middle", thread: Math.floor(m), along: m % 1 }
  }
  return { side, part: "loose", along: (m - MIDDLE) / (1 - MIDDLE) }
}

// The angle a galaxy's arm has reached at a radius: a spiral that keeps its slope, `twist` turns
// long, begun `start` radians round.
function armAngle({ radius = 6, twist = 1, core = 1.1, start = 0 }) {
  const slope = (twist * TAU) / Math.log(radius / core)
  return (r) => start + slope * Math.log(Math.max(r, 0.2) / core)
}

// The engine's noise, read off a table of its corners: a galaxy asks for it six million times. It
// comes round again after 256.
const corners = new Float32Array(65536)
const rolling = createNoise(11)
for (let at = 0; at < 65536; at++) corners[at] = rolling(((at & 255) ^ 128) - 128, ((at >> 8) ^ 128) - 128)
function clouds(x, z) {
  const left = Math.floor(x)
  const top = Math.floor(z)
  const u = x - left
  const v = z - top
  const across = u * u * (3 - 2 * u)
  const a = left & 255
  const b = (left + 1) & 255
  const c = (top & 255) << 8
  const d = ((top + 1) & 255) << 8
  const near = mix(corners[c + a], corners[c + b], across)
  return mix(near, mix(corners[d + a], corners[d + b], across), v * v * (3 - 2 * v))
}
// Several sizes of it laid over one another, as the engine lays them (terrain.js).
function layered(x, z, octaves) {
  let sum = 0
  let weight = 0
  for (let octave = 0, scale = 1, share = 1; octave < octaves; octave++, scale *= 2.03, share *= 0.5) {
    sum += clouds(x * scale + octave * 17.1, z * scale - octave * 9.7) * share
    weight += share
  }
  return sum / weight
}
// How far a place in a galaxy's plane is pushed one way, more in some places than in others: even
// arms gather into clouds and threads. `a` and `b` are the way's own.
function pushed(x, z, size, a, b) {
  let sum = 0
  for (let scale = 0.62, reach = size; scale < 6; scale *= 2.3, reach *= 0.46) sum += (clouds(x * scale + a, z * scale + b) - 0.5) * reach
  return sum
}
const gatherX = (x, z, size) => x + pushed(x, z, size, 31, -7)
const gatherZ = (x, z, size) => z + pushed(x, z, size, -53, 19)

// How a galaxy's plane is lit, drawn once from above and then looked up for every star: `glow`,
// its clouds of stars, stretched along the arms as they turn, and `clear`, how much light comes
// through the dust over them: a lane down the inner side of each arm, and feathers across it.
function* skyOf(shape, count) {
  const { radius = 6, dust = 1 } = shape
  const arm = armAngle(shape)
  const side = Math.round(Math.min(400, Math.max(64, Math.sqrt(count) * 0.68)))
  const reach = radius * 1.2
  const glow = new Float32Array(side * side)
  const clear = new Float32Array(side * side).fill(1)
  const ridge = (value, sharp) => smoothstep(sharp, 1, 1 - Math.abs(2 * value - 1))
  const cell = (at, x, z, r) => {
    const round = Math.atan2(z, x)
    const spiral = arm(r)
    // Noise as it lay before the disc turned: `share` of the turning draws it out along the arms.
    const drawn = (share, scale, octaves, seed) => layered(Math.cos(round - spiral * share) * r * scale + seed, Math.sin(round - spiral * share) * r * scale - seed, octaves)
    const from = round - spiral
    const across = (from - Math.PI * Math.round(from / Math.PI)) / (Math.PI / 2) // 0 in an arm, 1 between
    const heaped = smoothstep(0.34, 0.7, drawn(0.92, 0.95, 4, 3) * 0.55 + layered(x * 2.1 + 40, z * 2.1, 3) * 0.45)
    const lane = Math.exp(-(((across - 0.2 + (drawn(1, 1.6, 2, 21) - 0.5) * 0.36) / 0.085) ** 2)) * smoothstep(0.2, 0.6, layered(x * 1.3 - 9, z * 1.3, 2))
    const feather = ridge(drawn(0.5, 1.15, 3, 57), 0.84) * (0.3 + 0.7 * smoothstep(1, 0.2, Math.abs(across - 0.1)))
    glow[at] = 0.12 + 2.6 * heaped * heaped
    clear[at] = Math.exp(-dust * smoothstep(0.4, 1.5, r) * (3 * lane + 1.9 * feather))
  }
  yield* pieces(side, (from, to) => {
    for (let row = from; row < to; row++) {
      const z = ((row + 0.5) / side - 0.5) * 2 * reach
      for (let column = 0; column < side; column++) {
        const x = ((column + 0.5) / side - 0.5) * 2 * reach
        const r = Math.sqrt(x * x + z * z)
        if (r <= reach) cell(row * side + column, x, z, r)
      }
    }
  }, 3)
  const sky = (map) => {
    const read = between(map, side, side)
    return (x, z) => read((x / reach / 2 + 0.5) * side - 0.5, (z / reach / 2 + 0.5) * side - 0.5)
  }
  return { glow: sky(glow), clear: sky(clear) }
}

// Each form: (shape, count, ready) => (random, n) => [x, y, z, share, light, go, colour]. `share`,
// 0 to 1, is where on the form the grain is (its middle 0, its rim 1), which `colors` reads as a
// ramp; `light` how bright it is (1 unless said, below 0 a grain that hides light); `go` its turn
// to go when the shape is left (below 0: by the cloud's sweep); `colour` 0xrrggbb, where the ramp
// has not got it (below 0: the ramp's). `n` runs evenly from 0 to 1 over the grains, `count` of
// them: a form named in ORDERED places its grains along it. `ready` is what READY drew for it.
export const FORMS = {
  // A ball: its surface, or all through it with `fill`.
  sphere: ({ radius = 3, fill = false }) => (random) => {
    const [x, y, z] = onSphere(random(), random())
    const r = radius * (fill ? Math.cbrt(random()) : 1 + (random() - 0.5) * 0.02)
    return [x * r, y * r, z * r, fill ? r / radius : (y + 1) / 2]
  },
  // A loose cloud, thicker in the middle: dust before it becomes anything.
  scatter: ({ radius = 8 }) => (random) => {
    const [x, y, z] = onSphere(random(), random())
    const r = radius * Math.pow(random(), 0.55)
    return [x * r, y * r * 0.6, z * r, r / radius]
  },
  // A spiral galaxy lying level: a hot middle, two arms of gathered stars `twist` turns long, the
  // thinner disc between them, dark dust along the arms' inner edges, and knots of new stars in
  // the colours of `knots`. `dust` 0 leaves the dust lit like the rest.
  galaxy: (shape, count, { glow, clear }) => {
    const { radius = 6, core = 1.1, thick = 0.05, dust = 1, knots = ["#ff6a14", "#ffbe50", "#d8eaff"] } = shape
    const arm = armAngle(shape)
    const wide = (r) => 0.1 + r * 0.062
    const uneven = (r) => 0.16 + r * 0.13
    const inArm = (which, r) => which * Math.PI + arm(r)
    // How far out each thread of an arm runs, and where across the arm it lies: sharp on the inner
    // side, where the dust is, and thinning away on the outer.
    const ends = Float64Array.from({ length: THREADS * 2 }, (_, at) => radius * mix(0.92, 1.14, seeded((at >> 1) * 19 + (at & 1))()) - core * 0.6)
    const lanes = Float64Array.from({ length: THREADS }, (_, thread) => {
      const t = (thread + 0.5) / THREADS
      return Math.log(t / (1 - t)) * (t < 0.5 ? 0.42 : 0.85)
    })
    // Knots of new stars, where the clouds are thickest: most small, a few large.
    const nests = Array.from({ length: 400 }, (_, at) => {
      const place = seeded((at >> 1) * 97 + (at & 1 ? 7 : 3))
      let best = null
      for (let look = 0; look < 3; look++) {
        const r = mix(1.4, radius * 0.98, place() ** 0.75)
        const angle = inArm(place() < 0.5 ? 0 : 1, r)
        const out = r + bell(place) * wide(r)
        const x = gatherX(Math.cos(angle) * out, Math.sin(angle) * out, uneven(r))
        const z = gatherZ(Math.cos(angle) * out, Math.sin(angle) * out, uneven(r))
        const lit = glow(x, z) * clear(x, z)
        if (!best || lit > best.lit) best = { x, z, lit }
      }
      best.size = mix(0.004, 0.02, place() ** 5)
      const pick = place()
      best.color = hexOf(knots[pick < 0.3 ? 0 : pick < 0.6 ? 1 : 2])
      best.light = mix(0.35, 1.2, place() ** 2)
      return best
    })
    // A star of the disc: bluer the further out, whiter where they crowd, and here and there an old
    // gold one; what has come through dust is the browner for it.
    const star = (random, x0, z0, size, high, light) => {
      const x = gatherX(x0, z0, size)
      const z = gatherZ(x0, z0, size)
      const lit = glow(x, z)
      const through = clear(x, z)
      const out = Math.sqrt(x * x + z * z) / radius
      const old = random() < 0.04 + 0.5 * (1 - through) * through
      const share = old ? 0.16 + random() * 0.16 : mix(0.42, 1, Math.min(1, out * 0.95 + 0.3 * smoothstep(1.4, 0.2, lit))) + bell(random) * 0.08
      return [x, high, z, share, light * lit * through * (old ? 0.6 : 1), -1, -1]
    }
    return (random, n) => {
      const { side, part, strand, thread, along } = deal(n)
      if (part === "arm") {
        const r = core * 0.6 + ends[thread * 2 + strand] * Math.pow(along, 0.78)
        const angle = inArm(strand, r)
        const out = r + (lanes[thread] + bell(random) * 0.5) * wide(r)
        const last = Math.min(1, (1 - along) * 3) ** 2
        return star(random, Math.cos(angle) * out, Math.sin(angle) * out, uneven(r), side * Math.abs(bell(random)) * thick * (1 + r / radius), mix(2.2, 1.7, r / radius) * last)
      }
      if (part === "middle") {
        if (along < 0.5) {
          // The heart: old stars, crowded.
          const r = 2.3 * Math.pow(along / 0.5, 1.7)
          const angle = ((thread + random()) / 24) * TAU
          const up = random()
          const level = Math.sqrt(1 - up * up)
          return [Math.cos(angle) * r * level * 1.15, side * up * r * 0.5, Math.sin(angle) * r * level, 0.4 * Math.min(1, r / 1.5) ** 0.8, mix(2.4, 0.04, Math.min(1, r / 2.2) ** 0.36), -1, -1]
        }
        const r = 0.7 + (radius * 1.04 - 0.7) * Math.pow((along - 0.5) / 0.5, 0.8)
        const angle = ((thread + random()) / 24) * TAU
        return star(random, Math.cos(angle) * r, Math.sin(angle) * r, 0.3, side * Math.abs(bell(random)) * thick * 1.8, mix(1.2, 0.5, r / radius) * smoothstep(1.04, 0.8, r / radius))
      }
      if (along < 0.05) {
        const [x, y, z] = onSphere(random(), random())
        const r = radius * mix(0.16, 0.6, random() ** 1.8)
        return [x * r, side * Math.abs(y) * r * 0.6, z * r, 0.06, 0.12, -1, -1]
      }
      if (along < 0.4) {
        // Dust that hides what is behind it, along the inner edge of each arm in turn, in threads.
        const m = ((along - 0.05) / 0.35) * 24
        const r = core * 0.7 + ((radius * 0.8 - core * 0.7) * (Math.floor(m / 2) + (m % 1))) / 12
        const angle = inArm(Math.floor(m) % 2, r)
        const out = r + (-1.1 + bell(random) * 0.45) * wide(r)
        const x = Math.cos(angle) * out
        const z = Math.sin(angle) * out
        return [gatherX(x, z, uneven(r)), side * Math.abs(bell(random)) * thick * 0.35, gatherZ(x, z, uneven(r)), 0.5, dust > 0 ? -1 : 0.3, -1, -1]
      }
      const nest = nests[Math.floor(((along - 0.4) / 0.6) * 200) * 2 + (side > 0 ? 1 : 0)]
      const size = nest.size * (random() < 0.3 ? 3 : 1)
      return [nest.x + bell(random) * size, side * 0.02 + bell(random) * size * 0.6, nest.z + bell(random) * size, 0, nest.light, -1, nest.color]
    }
  },
  // A ring standing upright, a doughnut seen from the front.
  torus: ({ radius = 3, tube = 0.8 }) => (random) => {
    const a = random() * TAU
    const b = random() * TAU
    const r = radius + tube * Math.cos(b)
    return [Math.cos(a) * r, Math.sin(a) * r, tube * Math.sin(b), (Math.cos(b) + 1) / 2]
  },
  // A flat ring lying level, as round a planet.
  ring: ({ radius = 4, width = 0.8, thick = 0.04 }) => (random) => {
    const a = random() * TAU
    const r = radius + (random() - 0.5) * width
    return [Math.cos(a) * r, (random() - 0.5) * thick, Math.sin(a) * r, (r - radius) / width + 0.5]
  },
  // Two strands wound round an upright line, each a rope of fine threads, with rungs between
  // them: a double helix, `turns` turns long. `colors` runs from the first strand to the second.
  helix: ({ radius = 1.2, height = 8, turns = 3, rope = 0.15, rungs = 12, groove = 2.5, colors = ["#ffffff", "#ffffff"] }) => {
    const pitch = (-turns * TAU) / height // right-handed, as the real one is
    const slope = Math.atan2(1, radius * pitch)
    const at = (which, y) => which * groove + y * pitch
    // A strand is a rope: a bright line down its middle, threads wound close about that one way,
    // finer ones over them the other, and here and there one that has come away.
    const lines = Array.from({ length: THREADS * 2 }, (_, index) => {
      const [thread, strand] = [index >> 1, index & 1]
      const place = seeded(thread * 53 + strand * 11 + 3)
      const layer = thread < 2 ? 0 : thread < 11 ? 1 : 2
      return {
        from: place() * TAU,
        pace: pitch * [0, -2.6, 3.7][layer] * mix(0.9, 1.1, place()),
        frays: layer === 2 && [0.7 + place(), place() * TAU],
        off: rope * [0.03, 0.55, 1][layer] * mix(0.86, 1.14, place()),
        light: [2.2, 0.85, 0.5][layer] * mix(0.5, 1.5, place()),
        color: layer ? -1 : toward(colors[strand], "#ffffff")(0.55),
      }
    })
    const strays = Array.from({ length: 18 }, (_, index) => {
      const place = seeded((index >> 1) * 71 + (index & 1 ? 5 : -5) + 9)
      return { round: (place() - 0.5) * 1.6, sway: place() * TAU, out: radius * mix(1.25, 2.3, place()), swell: place() * TAU }
    })
    return (random, n) => {
      const { side, part, strand, thread, along } = deal(n)
      if (part === "arm") {
        const { from, pace, frays, off, light, color } = lines[thread * 2 + strand]
        const y = (side * along * height) / 2
        const wound = from + y * pace
        const frayed = frays ? Math.max(0, Math.sin(y * frays[0] + frays[1]) - 0.55) * rope * 1.5 : 0
        const away = off + frayed + bell(random) * rope * (random() < 0.12 ? 0.5 : 0.035)
        const above = Math.sin(wound) * away
        const r = radius + Math.cos(wound) * away
        const angle = at(strand, y) - (Math.sin(slope) * above) / radius
        return [Math.cos(angle) * r, y + Math.cos(slope) * above, Math.sin(angle) * r, strand, light, -1, color]
      }
      if (part === "middle") {
        // The rungs: each two fine bars side by side, half in one strand's colour and half in the
        // other's, with a bright place where the halves meet and where they join the strands.
        const rung = Math.min(rungs - 1, Math.floor(along * rungs))
        const y = (side * (rung + 0.5) * height) / 2 / rungs
        const t = (thread + random()) / 24
        const a = at(0, y)
        const b = at(1, y)
        const bar = random() < 0.5 ? -1 : 1
        const meet = Math.min(t, 1 - t, Math.abs(t - 0.5))
        const thin = 0.006 + 0.024 * Math.exp(-meet * 40)
        return [mix(Math.cos(a), Math.cos(b), t) * radius + bell(random) * thin, y + bar * 0.03 + bell(random) * thin, mix(Math.sin(a), Math.sin(b), t) * radius + bell(random) * thin, t < 0.5 ? 0 : 1, 0.7 + 1.9 * Math.exp(-meet * 30), -1, -1]
      }
      // What has come loose: threads that wind wide of the rope, and a haze close about it.
      const m = along * 9
      const line = Math.floor(m)
      const v = m % 1
      const y = (side * v * height) / 2
      if (random() < 0.55) {
        const { round, sway, out, swell } = strays[line * 2 + (side > 0 ? 1 : 0)]
        const angle = at(line % 2, y) + round + 0.5 * Math.sin(y * 0.6 + sway)
        const r = out * (1 + 0.12 * Math.sin(y * 0.9 + swell))
        return [Math.cos(angle) * r + bell(random) * 0.008, y + bell(random) * 0.008, Math.sin(angle) * r + bell(random) * 0.008, line % 2, 0.42 * Math.sin(Math.PI * v) ** 0.5, -1, -1]
      }
      const r = radius * (1 + bell(random) * 0.32)
      const angle = at(line % 2, y) + bell(random) * 0.35
      return [Math.cos(angle) * r, y + bell(random) * 0.2, Math.sin(angle) * r, line % 2, 0.2, -1, -1]
    }
  },
  // A flower of pointed petals round a heart of stamens, drawn by its veins and its edges: `open`
  // 0 is a bud, 1 full blown. The same grain is the same place on the same petal in both, so a
  // bud opens into the flower (`by: "open"`), the outermost petals first. `colors` runs from where
  // it is dim to where it is bright, as an ember's do; `heart` is the stamens' own.
  flower: ({ radius = 4, petals = 34, open = 1, heart = "#ffd86e" }) => {
    const stamens = Array.from({ length: 90 }, (_, stem) => {
      const ring = Math.sqrt((stem + 0.5) / 90)
      return { angle: stem * 2.39996, ring, lean: mix(0.03, 0.95, ring ** 1.3) * mix(0.12, 1, open), long: radius * mix(0.24, 0.34, seeded(stem * 41 + 5)()) * mix(0.8, 1, ring) }
    })
    const gold = hexOf(heart)
    // Full blown: a petal's middle line leaves the foot at a lean (`from`) and bends further out.
    const leaves = Array.from({ length: petals }, (_, petal) => {
      const age = 1 - petal / (petals - 1) // 1 the outermost, 0 the inmost
      const own = seeded(petal * 131 + 17)
      const length = radius * mix(0.34, 1, Math.pow(age, 0.8)) * mix(0.92, 1.08, own())
      const half = length * mix(0.23, 0.29, own())
      const from = mix(0.26, 1.16, Math.pow(age, 0.85)) + (own() - 0.5) * 0.14
      const bend = mix(-0.12, 0.5, age) + (own() - 0.5) * 0.2
      return { age, length, half, from, bend, angle: petal * 2.39996, round: half * mix(1.4, 2.4, age), high: radius * mix(0.62, 0.86, age), belly: radius * mix(0.05, 0.19, age ** 0.8), go: 0.88 * (petal / (petals - 1)) }
    })
    const ajar = open * open * (3 - 2 * open)
    return (random, n) => {
      if (n > 0.92) {
        const m = ((n - 0.92) / 0.08) * 90
        const { angle, ring, lean, long } = stamens[Math.min(89, Math.floor(m))]
        const tip = m % 1 > 0.55
        const s = tip ? 1 : (m % 1) / 0.55
        const blob = radius * (tip ? 0.009 : 0.0014)
        const out = 0.045 * radius * ring + Math.sin(lean * s ** 1.4) * long * s
        return [Math.cos(angle) * out + bell(random) * blob, 0.05 * radius + Math.cos(lean * s) * long * s + bell(random) * blob, Math.sin(angle) * out + bell(random) * blob, 0, (tip ? 2.2 : 0.7 + 0.5 * s) * open, 0.9 + 0.1 * ring, gold]
      }
      // The outer petals are the larger, and have the more grains.
      const m = (petals * (1 - Math.sqrt(1 - (n / 0.92) * 0.84))) / 0.6
      const petal = Math.min(petals - 1, Math.floor(m))
      const { age, length, half, from, bend, angle, round, high, belly, go } = leaves[petal]
      const lane = (m % 1) * 20
      const vein = Math.floor(lane)
      const s = 0.015 + 0.985 * Math.pow(lane % 1, 0.86)
      const kind = random()
      const rim = kind < 0.75 && (vein === 0 || vein === 19)
      const v = rim ? (vein ? 1 : -1) * (1 - Math.abs(bell(random)) * 0.012) : kind < 0.42 ? ((vein + 0.5) / 20) * 2 - 1 + bell(random) * 0.007 : ((vein + random()) / 20) * 2 - 1
      const wide = half * 2.55 * Math.pow(s, 0.72) * Math.pow(1 - s, 0.62)
      // Across, a petal is a shallow trough with a wave in its edge.
      const lean = from + bend * s
      const inward = round * (1 - Math.cos((v * wide) / round)) + v * v * length * 0.02 * Math.sin(s * 10 + petal * 2.1)
      const out = (0.02 + 0.04 * age) * radius + (length * (Math.cos(from) - Math.cos(lean))) / bend - inward * Math.cos(lean)
      const across = round * Math.sin((v * wide) / round)
      let x = Math.cos(angle) * out - Math.sin(angle) * across
      let y = 0.05 * radius * (1 - age) + (length * (Math.sin(lean) - Math.sin(from))) / bend + inward * Math.sin(lean)
      let z = Math.sin(angle) * out + Math.cos(angle) * across
      if (open < 1) {
        // Shut: wrapped about the ones within, as wide as it is round, and drawn to a point.
        const swell = belly * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * Math.pow(s, 0.78))), 0.85) + 0.004 * radius
        const wrap = angle + 0.5 * s + Math.max(-1.15, Math.min(1.15, (v * wide * 0.7) / swell))
        x = mix(Math.cos(wrap) * swell, x, ajar)
        y = mix(high * (0.4 * s + 0.6 * s ** 1.12), y, ajar)
        z = mix(Math.sin(wrap) * swell, z, ajar)
      }
      // Lit from the heart, and again where the edge catches the light; the foot, where all the
      // veins crowd together, no brighter than the rest.
      const lit = Math.min(1, s * 4) * (0.12 + 2.5 * Math.exp(-s * 2.3) + 0.5 * s ** 4) * (rim ? mix(1.9, 0.4, open) + mix(0.3, 2.4, open) * s ** 2.5 : kind < 0.42 ? 1.1 : 0.45)
      return [x, y, z, lit * 0.4, lit, go, -1]
    }
  },
  // A globe: with `picture` (Particles.js reads it from `map`: the whole world from pole to pole,
  // red the land, green the currents of its sea, blue the lit towns) its land, coasts, towns and
  // seas, else the bare ball; a thin shell of air round it, which shows only where it is seen edge
  // on; and a ring of northern lights standing over it, `aurora` its share of the grains (0: none).
  // `colors`: the land, the coasts, the towns, the air, the sea, the lights.
  globe: ({ radius = 3, aurora = 0.04, picture, colors = ["#2a55b8", "#9accff", "#ffb84e", "#4aa0ff", "#0f86c8", "#4dffb8"] }, count, map) => {
    const at = (p, high, light, color) => [p[0] * radius * high, p[1] * radius * high, p[2] * radius * high, 0, light, -1, color]
    const lights = toward(colors[5], colors[3])
    const air = toward(colors[3], "#ffffff")
    // Each kind's grains are dealt out evenly over its pixels: a coast is a line and not a string of beads.
    const kinds = [2, 1, 0, 4].map((kind, part) => ({ from: [0, 0.29, 0.42, 0.54][part], to: [0.29, 0.42, 0.54, 0.92][part], light: [0.1, 0.42, 0.5, 0.8][part], color: hexOf(colors[kind]) }))
    const town = toward(colors[2], "#fff6e4")
    return (random, n) => {
      if (n < aurora) {
        // A curtain round the magnetic pole, hung in folds, its rays brighter in some places than others.
        const round = random() * TAU
        const fold = layered(Math.cos(round) * 2.2 + 9, Math.sin(round) * 2.2, 3) - 0.5
        const from = 0.33 + fold * 0.2 + 0.012 * Math.sin(round * 21 + fold * 14) + bell(random) * 0.003
        const pole = [0.05, 0.986, 0.158]
        const east = [0.999, -0.0507, 0]
        const other = [0.008, 0.158, -0.987]
        const p = pole.map((v, k) => v * Math.cos(from) + (east[k] * Math.cos(round) + other[k] * Math.sin(round)) * Math.sin(from))
        const up = -Math.log(1 - random() * 0.985) / 4.2
        const ray = 0.25 + 2.2 * smoothstep(0.42, 0.75, layered(round * 14, fold * 9, 2)) * smoothstep(0.3, 0.6, clouds(round * 1.3, 4))
        return at(p, 1.024 + up * 0.075, ray * (1 - up * 0.7), lights(up * 0.9))
      }
      n = (n - aurora) / (1 - aurora)
      if (n > 0.92) {
        const up = Math.min(5, -Math.log(1 - random()))
        return at(onSphere(random(), random()), 1.004 + 0.0035 * up, 1.3 - up * 0.2, air(0.45 - up * 0.3))
      }
      if (!map) return at(onSphere(random(), random()), 1, 0.5, hexOf(colors[0]))
      const part = n <= 0.29 ? 0 : n <= 0.42 ? 1 : n <= 0.54 ? 2 : 3
      const { from, to, light, color } = kinds[part]
      const { width, height, pixels } = picture
      const { draw, shore } = map
      const index = draw[part]((n - from) / (to - from))
      let u = (index % width) + random()
      let v = Math.floor(index / width) + random()
      for (let step = 0; part === 1 && step < 2; step++) {
        // On to the coast itself, which runs between the pixels.
        const gx = shore(u + 0.5, v - 0.5) - shore(u - 1.5, v - 0.5)
        const gy = shore(u - 0.5, v + 0.5) - shore(u - 0.5, v - 1.5)
        const back = ((0.5 - shore(u - 0.5, v - 0.5)) * 2) / Math.max(0.02, gx * gx + gy * gy)
        u += Math.max(-2, Math.min(2, gx * back))
        v += Math.max(-2, Math.min(2, gy * back))
      }
      u /= width
      v /= height
      const level = Math.sin(v * Math.PI)
      // The heart of a great town is nearly white, and its edges and the villages are the colour.
      const crowded = part === 0 ? (pixels[index * 4 + 2] / 255) ** 3 : 0
      return at([level * Math.cos((u - 0.5) * TAU), Math.cos(v * Math.PI), -level * Math.sin((u - 0.5) * TAU)], 1, light + 0.55 * crowded, part ? color : town(crowded * 0.75))
    }
  },
  // A sheet that rolls in waves, like a field of data.
  wave: ({ width = 12, depth = 8, height = 0.8, waves = 2 }) => (random) => {
    const x = (random() - 0.5) * width
    const z = (random() - 0.5) * depth
    const y = height * Math.sin((x / width) * waves * TAU) * Math.cos((z / depth) * waves * Math.PI)
    return [x, y, z, (y / height + 1) / 2]
  },
  // The faces of a box.
  cube: ({ size = 4 }) => (random) => {
    const face = Math.floor(random() * 6)
    const u = (random() - 0.5) * size
    const v = (random() - 0.5) * size
    const h = (face % 2 ? 1 : -1) * size * 0.5
    const axis = Math.floor(face / 2)
    const p = axis === 0 ? [h, u, v] : axis === 1 ? [u, h, v] : [u, v, h]
    return [...p, (p[1] / size) + 0.5]
  },
  // An upright sheet of points in even rows and columns, as on a dot-matrix sign.
  grid: ({ width = 10, height = 6 }, count) => {
    const columns = Math.max(1, Math.round(Math.sqrt((count * width) / height)))
    const rows = Math.ceil(count / columns)
    return (random, n) => {
      const index = Math.floor(n * count)
      const down = Math.floor(index / columns) / Math.max(1, rows - 1)
      return [((index % columns) / Math.max(1, columns - 1) - 0.5) * width, (0.5 - down) * height, 0, down]
    }
  },
}
const ORDERED = ["galaxy", "helix", "flower"]
const READY = { galaxy: skyOf, globe: tablesOf }

// Draws one of many in proportion to its weight: (0 to 1) => which. It is asked in order, from 0 up.
function* drawnBy(count, weight) {
  let sum = 0
  yield* pieces(count, (from, to) => {
    let more = 0
    for (let index = from; index < to; index++) more += weight(index)
    sum += more
  }, 16384)
  if (!(sum > 0)) throw new Error("the picture has no pixels to make grains from")
  let at = 0
  let passed = weight(0)
  return (u) => {
    let so = passed
    while (so <= u * sum && at < count - 1) so += weight(++at)
    passed = so
    return at
  }
}

// A world map to draw from: its towns, its coasts (where the land ends), its land and its seas; and
// `shore`, the land with its edge softened, 0.5 along the coast. A row near a pole is a short way
// round, and is drawn from as seldom.
function* tablesOf({ picture }) {
  if (!picture) return null
  const { pixels, width, height } = picture
  const level = Float64Array.from({ length: height }, (_, row) => Math.sin(((row + 0.5) / height) * Math.PI))
  const land = new Uint8Array((height + 1) * width + 1)
  yield* pieces(width * height, (from, to) => {
    for (let index = from; index < to; index++) land[index] = pixels[index * 4] ? 1 : 0
  }, 16384)
  const weights = [
    (index) => pixels[index * 4 + 2],
    (index) => (land[index] !== land[index + 1] || land[index] !== land[index + width] ? 1 : 0),
    (index) => (pixels[index * 4] * pixels[index * 4]) ** 2, // its high ground above all
    (index) => pixels[index * 4 + 1] ** 2,
  ]
  const draw = []
  for (const much of weights) draw.push(yield* drawnBy(width * height, (index) => much(index) * level[(index / width) | 0]))
  let shore = land.subarray(0, width * height)
  for (let pass = 0; pass < 2; pass++) shore = yield* blurred(shore, width, height, 1)
  return { draw, shore: between(shore, width, height) }
}

// Spreads a number from 0 to 1023 into every third bit, for the Morton order of three.
const spread = (n) => {
  n &= 1023
  n = (n | (n << 16)) & 0x030000ff
  n = (n | (n << 8)) & 0x0300f00f
  n = (n | (n << 4)) & 0x030c30c3
  return (n | (n << 2)) & 0x09249249
}

// Which grains have others in front of them, seen from `eye`: a coarse picture of the nearest.
function* behind(xyz, eye) {
  const wide = 420
  const near = new Float32Array(wide * wide).fill(Infinity)
  const total = xyz.length / 3
  const cells = new Int32Array(total)
  const away = new Float32Array(total)
  const far = Math.hypot(...eye)
  const way = eye.map((v) => -v / far)
  const side = [-way[2], 0, way[0]].map((v) => v / Math.hypot(way[0], way[2]))
  const up = [side[1] * way[2] - side[2] * way[1], side[2] * way[0] - side[0] * way[2], side[0] * way[1] - side[1] * way[0]]
  yield* pieces(total, (from, to) => {
    for (let index = from; index < to; index++) {
      const x = xyz[index * 3] - eye[0]
      const y = xyz[index * 3 + 1] - eye[1]
      const z = xyz[index * 3 + 2] - eye[2]
      const along = x * way[0] + y * way[1] + z * way[2]
      const u = Math.round(((x * side[0] + y * side[1] + z * side[2]) / along) * wide + wide / 2)
      const v = Math.round(((x * up[0] + y * up[1] + z * up[2]) / along) * wide + wide / 2)
      const cell = along > 0 && u > 0 && v > 0 && u < wide - 1 && v < wide - 1 ? v * wide + u : -1
      away[index] = along
      cells[index] = cell
      if (cell >= 0 && along < near[cell]) near[cell] = along
    }
  }, 8192)
  const hidden = new Uint8Array(total)
  yield* pieces(total, (from, to) => {
    for (let index = from; index < to; index++) {
      const cell = cells[index]
      if (cell < 0) continue
      let least = Infinity
      for (let row = cell - wide; row <= cell + wide; row += wide) for (let step = row - 1; step < row + 2; step++) if (near[step] < least) least = near[step]
      if (away[index] > least + far * 0.025) hidden[index] = 1
    }
  }, 8192)
  return hidden
}

// The order that numbers below 2^30 go in, ten bits of them at a time.
function* sorted(keys) {
  let order = new Uint32Array(keys.length)
  for (let index = 0; index < order.length; index++) order[index] = index
  for (let shift = 0; shift < 30; shift += 10) {
    const starts = new Uint32Array(1025)
    for (let index = 0; index < keys.length; index++) starts[((keys[index] >> shift) & 1023) + 1]++
    for (let bin = 0; bin < 1024; bin++) starts[bin + 1] += starts[bin]
    yield
    const next = new Uint32Array(keys.length)
    for (let index = 0; index < keys.length; index++) next[starts[(keys[order[index]] >> shift) & 1023]++] = order[index]
    order = next
    yield
  }
  return order
}

const hexOf = (color) => parseInt(String(color).replace("#", "").padEnd(6, "0").slice(0, 6), 16)
// The colours from one to another, 0 to 1: to white, as light goes when there is more of it.
const toward = (color, other) => {
  const [a, b] = [color, other].map((value) => bytesOf(hexOf(value)))
  return (much) => a.reduce((sum, value, k) => sum * 256 + Math.round(mix(value, b[k], Math.max(0, Math.min(1, much)))), 0)
}
const bytesOf = (value) => [(value >> 16) & 255, (value >> 8) & 255, value & 255]

// Grains as they come, before they are put in order: where each is, then its share, its light and its
// turn to go, and its colour, as FORMS gives them.
const heapOf = (total) => ({ total, xyz: new Float32Array(total * 3), own: new Float32Array(total * 3), paint: new Int32Array(total) })
function put(heap, index, x, y, z, share = 0, light = 1, go = -1, color = -1) {
  heap.xyz[index * 3] = x
  heap.xyz[index * 3 + 1] = y
  heap.xyz[index * 3 + 2] = z
  heap.own[index * 3] = share
  heap.own[index * 3 + 1] = light
  heap.own[index * 3 + 2] = go
  heap.paint[index] = color
}
export function* heaped(total, grain) {
  const heap = heapOf(total)
  yield* pieces(total, (from, to) => {
    for (let index = from; index < to; index++) {
      const p = grain(index)
      put(heap, index, p[0], p[1], p[2], p[3], p[4], p[5], p[6])
    }
  })
  return heap
}

// A heap of grains put in the cloud's order. `sweep` is the direction a change crosses the cloud.
// `round` (0 to 1) is how much a bead is shaded as a ball; with `glow` the colour's fourth byte says
// how bright each grain is instead, `light` times what the form says. Either way it changes with the
// shape. Light has no front and back: a glow with `seenFrom`, the place in the cloud it is mostly
// looked at from, has what is hidden from there dimmed, and reads as solid.
export function* finish({ total, xyz, own, paint }, count, { color = "#e9e4d8", colors, at = [0, 0, 0], turn = 0, scale = 1, round = 1, glow = false, light = 1, seenFrom } = {}, sweep = [1, 0, 0], ordered = false) {
  const ramp = (colors || [color, color]).map((value) => bytesOf(hexOf(value)))
  const cos = Math.cos(turn) * scale
  const sin = Math.sin(turn) * scale
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  yield* pieces(total, (from, to) => {
    for (let index = from * 3; index < to * 3; index += 3) {
      const x = xyz[index]
      const z = xyz[index + 2]
      xyz[index] = x * cos + z * sin + at[0]
      xyz[index + 1] = xyz[index + 1] * scale + at[1]
      xyz[index + 2] = z * cos - x * sin + at[2]
      for (let k = 0; k < 3; k++) {
        if (xyz[index + k] < low[k]) low[k] = xyz[index + k]
        if (xyz[index + k] > high[k]) high[k] = xyz[index + k]
      }
    }
  }, 16384)
  const hidden = seenFrom && (yield* behind(xyz, seenFrom))
  let order = null
  if (!ordered) {
    const size = high.map((h, k) => Math.max(1e-6, h - low[k]))
    // A shape as flat as a word is ordered as the flat thing it is.
    const cell = [size[0], size[1], Math.max(size[2], Math.max(...size) * 0.25)].map((side) => 1023 / side)
    const keys = new Uint32Array(total)
    yield* pieces(total, (from, to) => {
      for (let index = from; index < to; index++) keys[index] = spread((xyz[index * 3 + 1] - low[1]) * cell[1]) * 4 + spread((xyz[index * 3] - low[0]) * cell[0]) * 2 + spread((xyz[index * 3 + 2] - low[2]) * cell[2])
    }, 16384)
    order = yield* sorted(keys)
  }

  const length = Math.hypot(...sweep) || 1
  const [wx, wy, wz] = sweep.map((v) => v / length)
  const reach = [0, 1].map((end) => [wx, wy, wz].reduce((sum, w, k) => sum + w * ((w > 0) === Boolean(end) ? high[k] : low[k]), 0))
  const crossing = Math.max(1e-6, reach[1] - reach[0])
  const places = new Float32Array(count * 4)
  const bytes = new Uint8Array(count * 4)
  const shading = Math.round(Math.min(1, Math.max(0, round)) * 255)
  // Every other grain in that order goes in the first half, so a machine that draws only the
  // first half still draws the whole shape, at half the grains.
  const half = Math.ceil(count / 2)
  yield* pieces(count, (first, end) => {
    for (let index = first; index < end; index++) {
      const from = order ? order[index % total] : index % total
      const slot = ((index & 1 ? half : 0) + (index >> 1)) * 4
      const x = xyz[from * 3]
      const y = xyz[from * 3 + 1]
      const z = xyz[from * 3 + 2]
      const go = own[from * 3 + 2]
      places[slot] = x
      places[slot + 1] = y
      places[slot + 2] = z
      places[slot + 3] = go >= 0 ? go : Math.min(1, Math.max(0, (wx * x + wy * y + wz * z - reach[0]) / crossing))
      const hue = paint[from]
      if (hue >= 0) {
        bytes[slot] = hue >> 16
        bytes[slot + 1] = (hue >> 8) & 255
        bytes[slot + 2] = hue & 255
      } else {
        const share = Math.min(1, Math.max(0, own[from * 3])) * (ramp.length - 1)
        const stop = Math.min(ramp.length - 2, Math.floor(share))
        for (let k = 0; k < 3; k++) bytes[slot + k] = mix(ramp[stop][k], ramp[stop + 1][k], share - stop)
      }
      bytes[slot + 3] = glow ? glowByte(own[from * 3 + 1] * light * (hidden && hidden[from] ? 0.2 : 1)) : shading
    }
  }, 8192)
  return { places, colors: bytes }
}

// A form from FORMS as finished grains.
export function* formShape(shape, count, sweep, seed = 1) {
  const { form } = shape
  if (!FORMS[form]) throw new Error(`no form called ${form}: there are ${Object.keys(FORMS).join(", ")}`)
  const random = seeded(seed)
  const grain = FORMS[form](shape, count, READY[form] && (yield* READY[form](shape, count)))
  return yield* finish(yield* heaped(count, (index) => grain(random, (index + 0.5) / count)), count, shape, sweep, ORDERED.includes(form))
}

// A picture's pixels along a line that fills it a block at a time, its lowest first (Morton order).
function* inBlocks(w, h) {
  const every = new Uint32Array(w * h)
  let count = 0
  const walk = (x, y, side) => {
    if (x >= w || y >= h) return
    if (side === 1) every[count++] = (h - 1 - y) * w + x
    else {
      side /= 2
      walk(x, y, side)
      walk(x + side, y, side)
      walk(x, y + side, side)
      walk(x + side, y + side, side)
    }
  }
  // Blocks of 64 that lie in the same order: every other bit of a block's number is how far across
  // it is, and the ones between how far up.
  const wide = 2 ** Math.ceil(Math.log2(Math.max(w, h, 64) / 64))
  const every2nd = (n) => [0, 1, 2, 3, 4, 5, 6, 7].reduce((sum, bit) => sum + (((n >> (bit * 2)) & 1) << bit), 0)
  yield* pieces(wide * wide, (from, to) => {
    for (let block = from; block < to; block++) walk(every2nd(block) * 64, every2nd(block >> 1) * 64, 64)
  }, 8)
  return every
}

// Grains where a picture's pixels are kept: `pixels` is RGBA bytes, `keep(r, g, b, a, x, y)` says
// how much a pixel belongs to the shape (false or 0 not at all; 2 has twice the grains of 1; x and
// y are 0 to 1 across and down). They are dealt out evenly, block by block, so a tone is smooth
// and not speckled. The picture is `width` metres across, centred, upright, its grains spread
// `depth` metres front to back, or put out by a depth map (`near(x, y)`, 0 far to 1 near) to that
// depth.
export function* pictureShape({ pixels, width: w, height: h }, count, shape, sweep, { keep, near, own = true, seed = 7 } = {}) {
  const random = seeded(seed)
  const order = yield* inBlocks(w, h)
  const pick = yield* drawnBy(w * h, (at) => {
    const index = order[at]
    return Number(keep(pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2], pixels[index * 4 + 3], (index % w) / w, Math.floor(index / w) / h))
  })
  const metre = (shape.width ?? 8) / w
  const deep = shape.depth ?? 0.3
  const heap = yield* heaped(count, (index) => {
    const pixel = order[pick((index + random()) / count)]
    const px = (pixel % w) + random()
    const py = Math.floor(pixel / w) + random()
    // A depth map has 256 steps: between them a grain lies anywhere, or the steps would show.
    const z = near ? (near(px / w, py / h) + (random() - 0.5) / 128 - 0.5) * deep : (random() - 0.5) * deep
    const at = pixel * 4
    return [(px - w / 2) * metre, (h / 2 - py) * metre, z, py / h, 0.2 + 0.8 * (pixels[at + 3] / 255) ** 2, -1, own ? pixels[at] * 65536 + pixels[at + 1] * 256 + pixels[at + 2] : -1]
  })
  return yield* finish(heap, count, shape, sweep, true)
}

// A word or a mark written in threads: fine lines that run along its strokes, round each stroke
// as round a tube, and here and there one that has come loose and curls away (`threads`, 0 to 1:
// how many). `colors` runs from the middle of a stroke, where it is brightest, to its edge.
const TRACKS = 7
export function* threadShape({ pixels, width: w, height: h }, count, shape, sweep, { keep, seed = 7 } = {}) {
  const random = seeded(seed)
  const inside = new Float32Array(w * h)
  yield* pieces(w * h, (from, to) => {
    for (let index = from; index < to; index++) if (keep(pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2], pixels[index * 4 + 3])) inside[index] = 1
  }, 16384)
  let area = 0
  let rim = 0
  yield* pieces(w * h, (from, to) => {
    for (let index = Math.max(w, from); index < Math.min(w * h - w, to); index++) if (inside[index]) (area += 1), (rim += 4 - inside[index - 1] - inside[index + 1] - inside[index - w] - inside[index + w])
  }, 16384)
  if (!area) throw new Error("the picture has no pixels to make grains from")
  // Half the width of a stroke; and the shape blurred by about that, so it rises like a hill from
  // the edge of every stroke to its middle: a thread is a line that keeps its height on it.
  const wide = Math.max(2, (area / rim) * 1.27)
  let hill = inside
  for (let pass = 0; pass < 3; pass++) hill = yield* blurred(hill, w, h, Math.max(1, Math.round(wide * 0.55)))
  const top = hill.reduce((most, value) => Math.max(most, value), 0)
  // How high it is at a place, and how it slopes there over three pixels.
  let gx = 0
  let gy = 0
  const heightAt = (x, y) => {
    const i = Math.max(0, Math.min(w - 2, Math.floor(x)))
    const j = Math.max(0, Math.min(h - 2, Math.floor(y)))
    const u = Math.max(0, Math.min(1, x - i))
    const v = Math.max(0, Math.min(1, y - j))
    const at = j * w + i
    const a = hill[at]
    const b = hill[at + 1]
    const c = hill[at + w]
    const d = hill[at + w + 1]
    gx = 3 * mix(b - a, d - c, v)
    gy = 3 * mix(c - a, d - b, u)
    return mix(mix(a, b, u), mix(c, d, u), v)
  }
  const order = yield* inBlocks(w, h)
  const pick = yield* drawnBy(w * h, (at) => inside[order[at]])
  const metre = (shape.width ?? 8) / w
  const total = Math.ceil(count / THREAD)
  const loose = shape.threads ?? 0
  const heap = heapOf(total * THREAD)
  const lay = (thread) => {
    const pixel = order[pick((thread + random()) / total)]
    let x = (pixel % w) + random()
    let y = Math.floor(pixel / w) + random()
    const free = random() < loose
    const step = (free ? mix(2.4, 5.5, random()) : 1.9) / metre / THREAD
    const front = random() < 0.5 ? -1 : 1
    const own = random()
    const sway = random() * TAU
    // It keeps to one of a few tracks from the edge of the stroke inward; in the middle, where two
    // of them would leave a slit, it stays where it is. One that comes loose starts at the edge.
    let high = heightAt(x, y)
    const level = Math.max(0, Math.min(1, (high - 0.5) / (top - 0.5)))
    const inmost = !free && level > 1 - 1 / TRACKS
    const track = free ? 0.1 : inmost ? level : (Math.floor(level * TRACKS) + 0.5) / TRACKS
    const lit = inmost ? 0.8 : seeded(Math.round(track * 40) + (front > 0 ? 7 : 0))()
    const light = free ? mix(0.5, 2.4, own * own) : mix(0.3, 1.5, lit) * mix(0.7, 1.3, own) * mix(0.75, 1.7, track)
    const aside = Math.sin(sway) * 3
    let heading = random() * TAU
    let dx = Math.cos(heading)
    let dy = Math.sin(heading)
    let carried = false
    for (let grain = 0; grain < THREAD; grain++) {
      const s = grain / THREAD
      const gone = free ? Math.max(0, s - 0.08) : 0
      if (gone > 0) {
        // Carried off to the right, as smoke is, in a wind that wanders.
        if (!carried) heading = Math.atan2(dy, dx)
        carried = true
        const wind = 2.6 * (clouds(x * metre * 0.55 + 3, y * metre * 0.55 + thread * 0.004) - 0.5) - 0.12
        heading += Math.atan2(Math.sin(wind - heading), Math.cos(wind - heading)) * Math.min(0.06, gone * 0.5)
        dx = Math.cos(heading)
        dy = Math.sin(heading)
      } else {
        const steep = Math.sqrt(gx * gx + gy * gy)
        if (steep > 1e-6) {
          // Along the slope, whichever way is the more straight on, and back to its own height.
          const on = (grain && dy * gx - dx * gy < 0 ? -1 : 1) / steep
          dx = -gy * on
          dy = gx * on
          // Up no further than to the ridge, or it would step to and fro across it and leave it bare.
          const most = Math.min(1.2, steep * wide * wide * 0.25)
          const back = Math.max(-1.2, Math.min(most, ((0.5 + (top - 0.5) * (track + 0.05 * Math.sin(s * 8 + sway)) - high) * steep) / (steep * steep * 0.5 + 2e-5))) / steep
          x += gx * back
          y += gy * back
        }
      }
      x += dx * step
      y += dy * step
      high = heightAt(x, y)
      const middle = Math.max(0, Math.min(1, (high - 0.5) / (top - 0.5)))
      const deep = front * wide * metre * (gone > 0 ? 0.4 : Math.sqrt(Math.max(0, 1 - (1 - middle) ** 2))) + gone * gone * aside
      put(heap, thread * THREAD + grain, (x - w / 2) * metre + (random() - 0.5) * 0.006, (h / 2 - y) * metre + (random() - 0.5) * 0.006, deep + (random() - 0.5) * 0.006, free ? 0.42 + 0.4 * s : (1 - middle) * 0.6 + (1 - lit) * 0.32, light * (free ? (1 - s) ** 0.7 : 1))
    }
  }
  yield* pieces(total, (from, to) => {
    for (let thread = from; thread < to; thread++) lay(thread)
  }, 4)
  return yield* finish(heap, count, shape, sweep, true)
}

// A picture of numbers softened, across and then down: each the mean of those within `reach`.
function* blurred(from, w, h, reach) {
  const share = 1 / (reach * 2 + 1)
  const across = new Float32Array(w * h)
  yield* pieces(h, (first, end) => {
    for (let line = first * w; line < end * w; line += w) {
      let sum = 0
      for (let x = -reach; x < w; x++) {
        if (x + reach < w) sum += from[line + x + reach]
        if (x > reach) sum -= from[line + x - reach - 1]
        if (x >= 0) across[line + x] = sum * share
      }
    }
  }, 16)
  // Down, a whole line at a time: column by column it would jump about in memory.
  const down = new Float32Array(w * h)
  const sums = new Float64Array(w)
  yield* pieces(h + reach, (first, end) => {
    for (let y = first - reach; y < end - reach; y++) {
      if (y + reach < h) for (let x = 0; x < w; x++) sums[x] += across[(y + reach) * w + x]
      if (y > reach) for (let x = 0; x < w; x++) sums[x] -= across[(y - reach - 1) * w + x]
      if (y >= 0) for (let x = 0; x < w; x++) down[y * w + x] = sums[x] * share
    }
  }, 16)
  return down
}

// What the galaxy's grains need to be wound up into the helix (`by: "wind"`): how far each has to
// go round, all told, to reach the foot of its strand at the middle of the rope, one turn more than
// it must. Kept where its turn to go was: a grain that is wound goes when its strand has got to
// where it belongs.
export function* wind({ places: from }, galaxy, { places: to }, helix, count) {
  const pitch = (-(helix.turns ?? 3) * TAU) / (helix.height ?? 8)
  const groove = helix.groove ?? 2.5
  const spiral = armAngle(galaxy)
  yield* pieces(count, (first, end) => {
    for (let at = first * 4; at < end * 4; at += 4) {
      const round = Math.atan2(from[at + 2], from[at])
      // Which arm it is in, counted on as the arms wind, so that an arm is wound whole.
      const arm = Math.round((round - spiral(Math.sqrt(from[at] ** 2 + from[at + 2] ** 2))) / Math.PI)
      const strand = arm & 1
      const foot = Math.atan2(to[at + 2], to[at]) - to[at + 1] * pitch
      from[at + 3] = foot + TAU * Math.round((strand * groove - foot) / TAU) - (round - (arm - strand) * Math.PI) - TAU
    }
  }, 4096)
}

// Which thread of one shape becomes which of the next is only a matter of their order, and taken as
// they come they cross and tangle. Here two change places wherever that makes their ways shorter,
// taken together and seen from the front and a little above, four times over, after which hardly
// any would: then they run side by side, and a change is a current. It gives the order the threads
// of `next` are to be dealt in.
export function* untangle(from, next, count) {
  const run = THREAD / 2
  const total = Math.floor(Math.floor(count / 2) / run)
  const seen = ({ places }) => {
    const out = new Float32Array(total * 3)
    for (let thread = 0; thread < total; thread++) {
      const at = (thread * run + run / 2) * 4
      out[thread * 3] = places[at]
      out[thread * 3 + 1] = places[at + 1] * 0.8 - places[at + 2] * 0.6
      out[thread * 3 + 2] = (places[at + 2] * 0.8 + places[at + 1] * 0.6) * 0.3
    }
    return out
  }
  const a = seen(from)
  const b = seen(next)
  const takes = Uint32Array.from({ length: total }, (_, thread) => thread)
  for (let pass = 0, moved = true; moved && pass < 4; pass++) {
    moved = false
    yield* pieces(total, (first, end) => {
      for (let i = first; i < end; i++) {
        const p = i * 3
        const ax = a[p]
        const ay = a[p + 1]
        const az = a[p + 2]
        let bx = b[p]
        let by = b[p + 1]
        let bz = b[p + 2]
        for (let j = i + 1; j < total; j++) {
          const q = j * 3
          const x = b[q]
          const y = b[q + 1]
          const z = b[q + 2]
          if ((ax - a[q]) * (bx - x) + (ay - a[q + 1]) * (by - y) + (az - a[q + 2]) * (bz - z) >= 0) continue
          b[q] = bx
          b[q + 1] = by
          b[q + 2] = bz
          bx = x
          by = y
          bz = z
          const take = takes[i]
          takes[i] = takes[j]
          takes[j] = take
          moved = true
        }
        b[p] = bx
        b[p + 1] = by
        b[p + 2] = bz
      }
    }, 48)
  }
  return takes
}

// A shape's threads dealt out in that order. Shapes that keep grain for grain with one another (a
// bud and the flower it opens into) are dealt alike.
export function* reorder({ places, colors }, takes, count) {
  const run = (THREAD / 2) * 4
  for (const kept of [places, colors]) {
    const was = kept.slice()
    yield
    for (const side of [0, Math.ceil(count / 2) * 4]) {
      for (let thread = 0; thread < takes.length; thread++) kept.set(was.subarray(side + takes[thread] * run, side + (takes[thread] + 1) * run), side + thread * run)
      yield
    }
  }
}
