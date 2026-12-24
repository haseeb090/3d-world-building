// What grows in the palm house. Each kind is one geometry, made leaf by leaf from numbers, to be set
// down by world.js (SCATTER): a feather palm and a fan palm, a tree fern, a banana, a climbing
// swiss-cheese plant, elephant's ears, bird's nest ferns, orchids, and the great pads of the pond.
// flora.js has the plants any world may want; these are the ones a hot, wet house is built for.
//
// Three.js is used for geometry alone, so the tests can load it in Node. Metres, y up.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { grow } from "./flora.js"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u
const hold = (u) => Math.min(1, Math.max(0, u))
const ease = (a, b, x) => {
  const u = hold((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const add = (a, b, by = 1) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a) => {
  const long = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
const paint = (hex) => new THREE.Color(hex).toArray()
const blend = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const lit = (a, by) => [a[0] * by, a[1] * by, a[2] * by]

// Triangles, each corner with a way it faces, a colour and how far the air may move it.
function sheets() {
  const [at, facing, colours, sways] = [[], [], [], []]
  const put = ([p, n, c, s]) => {
    at.push(p[0], p[1], p[2])
    facing.push(n[0], n[1], n[2])
    colours.push(c[0], c[1], c[2])
    sways.push(s)
  }
  // One that has no area (the tip of a lobe, where a sheet runs out to a point) is left out.
  const tri = (a, b, c) => {
    const area = cross(add(b[0], a[0], -1), add(c[0], a[0], -1))
    if (dot(area, area) > 1e-16) put(a), put(b), put(c)
  }
  return {
    tri,
    // A sheet through rows of [point, colour, sway], lit from the side `up` is on. `tip` bends the way
    // each column faces a little, one to the left and the next to the right: the pleats of a leaf.
    grid(rows, up, tip = 0) {
      const [high, wide] = [rows.length, rows[0].length]
      const normals = rows.map((row, r) => row.map((_, c) => {
        const down = add(rows[Math.min(high - 1, r + 1)][c][0], rows[Math.max(0, r - 1)][c][0], -1)
        const over = add(rows[r][Math.min(wide - 1, c + 1)][0], rows[r][Math.max(0, c - 1)][0], -1)
        let n = cross(down, over)
        n = dot(n, n) > 1e-16 ? unit(n) : up
        if (dot(n, up) < 0) n = lit(n, -1)
        return tip ? unit(add(n, unit(down), r % 2 ? tip : -tip)) : n
      }))
      const one = (r, c) => [rows[r][c][0], normals[r][c], rows[r][c][1], rows[r][c][2]]
      for (let r = 0; r < high - 1; r++) for (let c = 0; c < wide - 1; c++) {
        const [a, b, d, e] = [one(r, c), one(r + 1, c), one(r + 1, c + 1), one(r, c + 1)]
        tri(a, b, d), tri(a, d, e)
      }
    },
    geometry() {
      const built = new THREE.BufferGeometry()
      built.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
      built.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
      built.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2))
      built.userData = { colours, sways }
      return built
    },
  }
}

// The line a frond or a leaf hangs along: out along `yaw`, `pitch` above level at its foot and `fall`
// less by its tip. Each step of it has a place, the way it runs, its upper side and its right.
function arch({ at = [0, 0, 0], yaw = 0, pitch = 1, fall = 1.2, length = 1, steps = 12, power = 1.3, twist = 0 }) {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
  const way = (u) => {
    const a = pitch - fall * u ** power
    return [Math.cos(a) * c, Math.sin(a), Math.cos(a) * s]
  }
  let p = at
  return Array.from({ length: steps + 1 }, (_, step) => {
    const u = step / steps
    if (step) p = add(p, way((step - 0.5) / steps), length / steps)
    const t = way(u)
    const level = [-s, 0, c]
    const above = cross(level, t)
    const [ct, st] = [Math.cos(twist * u), Math.sin(twist * u)]
    return { u, p, t, n: add(lit(above, ct), level, -st), b: add(lit(level, ct), above, st) }
  })
}
// A place part of the way along it.
function on(line, u) {
  const slot = hold(u) * (line.length - 1)
  const [a, b, f] = [line[Math.floor(slot)], line[Math.ceil(slot)], slot % 1]
  return { u, p: add(lit(a.p, 1 - f), b.p, f), t: unit(add(lit(a.t, 1 - f), b.t, f)), n: unit(add(lit(a.n, 1 - f), b.n, f)), b: unit(add(lit(a.b, 1 - f), b.b, f)) }
}

// A stalk along a line, `radius` at each share of it.
function stalk(out, line, radius, colour, { sides = 5, sway = () => 0 } = {}) {
  const ring = (frame) => Array.from({ length: sides + 1 }, (_, side) => {
    const a = (side / sides) * TAU
    const n = add(lit(frame.b, Math.cos(a)), frame.n, Math.sin(a))
    return [add(frame.p, n, radius(frame.u)), n, typeof colour === "function" ? colour(frame.u, side % sides) : colour, sway(frame.u)]
  })
  let below = ring(line[0])
  for (const frame of line.slice(1)) {
    const above = ring(frame)
    for (let side = 0; side < sides; side++) {
      out.tri(below[side], above[side], above[side + 1])
      out.tri(below[side], above[side + 1], below[side + 1])
    }
    below = above
  }
}

// A trunk, ringed with the scars of its old leaves, unevenly; `stubs` is how long the feet of the last
// ones still stand out from it, up and round it in a spiral, among matted roots.
function trunk(b, { height, foot, top, ring = 0.11, stubs = 0, color, dark, bend = 0, sides = 11, rough = 0.9, random }) {
  const [pale, deep] = [paint(color), paint(dark)]
  const out = sheets()
  const marks = [0]
  while (marks[marks.length - 1] < 1) marks.push(Math.min(1, marks[marks.length - 1] + (ring / height) * mix(0.6, 1.4, random())))
  const at = (u) => [bend * u * u, height * u, bend * 0.4 * Math.sin(u * 3)]
  const line = marks.flatMap((u, index) => [u, ...(index < marks.length - 1 ? [mix(u, marks[index + 1], 0.72)] : [])]).map((u) => ({ u, p: at(u), t: [0, 1, 0], n: [0, 0, 1], b: [1, 0, 0] }))
  const stout = (u) => mix(foot, top, u ** 0.7) * (1 + 0.5 * Math.exp(-u * height * 3))
  const scars = new Set(marks)
  const wear = Array.from({ length: 64 }, () => random())
  stalk(out, line, (u) => stout(u) * (scars.has(u) ? 1 : stubs ? 0.94 : 0.972), (u, side) => blend(scars.has(u) ? deep : pale, scars.has(u) ? pale : deep, 0.55 * wear[(side * 7 + Math.round(u * height * 9) * 5) % 64]), { sides, sway: (u) => 0.012 * u * u * height })
  if (stubs) for (let index = 0; index < height / 0.032; index++) {
    const u = (index + 0.5) / (height / 0.032)
    const a = index * 2.39996 + 0.3 * random()
    const [way, side] = [[Math.cos(a), 0, Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)]]
    const root = add(at(u), way, stout(u) * 0.9)
    const long = stubs * mix(0.6, 1.3, random()) * (1 + 0.6 * u)
    const tip = add(add(root, way, long * 0.62), [0, 1, 0], long * mix(0.55, 1, random()))
    const tone = blend(deep, pale, random())
    const [l, r, f] = [add(add(root, side, -0.022), [0, -1, 0], 0.03), add(add(root, side, 0.022), [0, -1, 0], 0.03), add(root, way, 0.012)]
    const loose = 0.012 * u * u * height
    out.tri([l, unit(add(way, side, -0.8)), deep, loose], [tip, way, tone, loose], [f, way, tone, loose])
    out.tri([f, way, tone, loose], [tip, way, tone, loose], [r, unit(add(way, side, 0.8)), deep, loose])
  }
  grow(b, out.geometry(), { rough, through: 0 })
  return at(1)
}

// ---------------------------------------------------------------- palms
// A feather palm: a slim ringed trunk and arching fronds, each a double row of leaflets that hang.
export function palm({ seed = 1, height = 4, fronds = 15, length = 2.9, pairs = 34, colors = ["#2a4a28", "#7c9850"], stem = 0.1 } = {}) {
  const random = seeded(seed * 811 + 3)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const [x, y, z] = height > 0.2 ? trunk(b, { height, foot: stem * 1.25, top: stem, ring: 0.13, color: "#8d8a76", dark: "#625c4a", bend: about(-0.35, 0.35), random }) : [0, 0, 0]
  const out = sheets()
  // The green shaft its leaves come out of.
  const shaft = arch({ at: [x, y - 0.05, z], pitch: Math.PI / 2, fall: 0, length: 0.75, steps: 4 })
  stalk(out, shaft, (u) => stem * mix(1.15, 0.45, u), (u) => blend(paint("#7f8f4a"), paint("#4d6f30"), u), { sides: 9 })
  for (let index = 0; index < fronds; index++) {
    const age = index / (fronds - 1) // 0 the newest, upright, 1 the oldest, hanging
    const long = length * mix(0.78, 1, Math.sin(Math.PI * Math.min(1, age + 0.25))) * about(0.92, 1.08)
    const loose = (u) => 0.012 * height ** 0.5 + 0.05 * long * u * u
    const line = arch({ at: [x, y + mix(0.62, 0.3, age), z], yaw: index * 2.39996 + about(-0.2, 0.2), pitch: mix(1.38, 0.35, age ** 0.8), fall: mix(1.0, 1.55, age) * about(0.9, 1.1), length: long, steps: 9, power: 1.25, twist: about(-0.5, 0.5) })
    stalk(out, line, (u) => mix(0.017, 0.004, u) * (length / 2.9 + 0.2), blend(light, paint("#a7ae5c"), 0.5), { sides: 4, sway: loose })
    for (let pair = 0; pair < pairs; pair++) {
      const v = (pair + 0.5) / pairs
      const at = on(line, mix(0.13, 1, v))
      for (const side of [-1, 1]) {
        const reach = long * 0.235 * Math.sin(Math.PI * (0.14 + 0.8 * v)) ** 0.65 * about(0.88, 1.08)
        const ahead = mix(0.5, 1.15, v) + about(-0.06, 0.06)
        const way = unit(add(add(lit(at.b, side * Math.cos(ahead)), at.t, Math.sin(ahead)), at.n, 0.24))
        const face = unit(add(at.n, at.b, -side * 0.35))
        const wide = unit(cross(way, face))
        const half = 0.021 * (long / 2.9) + 0.004
        const tone = lit(blend(deep, light, hold(0.25 + 0.5 * v + about(-0.22, 0.28))), about(0.85, 1.1))
        const point = (s, across) => [add(add(add(at.p, way, reach * s), [0, -1, 0], reach * (0.34 + 0.3 * age) * s * s), wide, across * half * (s < 0.2 ? 0.5 : 1)), face, tone, loose(mix(0.13, 1, v)) + 0.06 * reach * s * s]
        const [a0, a1, c0, c1, tip] = [point(0, -1), point(0, 1), point(0.42, -1), point(0.42, 1), point(1, 0)]
        const [d0, d1] = [point(0.75, -0.7), point(0.75, 0.7)]
        out.tri(a0, a1, c1), out.tri(a0, c1, c0), out.tri(c0, c1, d1), out.tri(c0, d1, d0), out.tri(d0, d1, tip)
      }
    }
  }
  grow(b, out.geometry(), { rough: 0.55, through: 0.55 })
  return b.geometry()
}

// A fan palm: round pleated leaves, their tips parted and hanging.
export function fanPalm({ seed = 1, height = 1.4, leaves = 13, size = 0.68, colors = ["#2c5034", "#7c9e5a"] } = {}) {
  const random = seeded(seed * 977 + 5)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const [x, y, z] = trunk(b, { height, foot: 0.13, top: 0.1, ring: 0.09, stubs: 0.09, color: "#6f6047", dark: "#3d3326", bend: about(-0.15, 0.15), random })
  const out = sheets()
  const folds = 26
  for (let index = 0; index < leaves; index++) {
    const age = index / (leaves - 1)
    const long = mix(0.85, 1.35, age) * about(0.9, 1.1) * (size / 0.68)
    const loose = (u) => 0.01 + 0.035 * u * u
    const line = arch({ at: [x, y + 0.1, z], yaw: index * 2.39996 + about(-0.2, 0.2), pitch: mix(1.4, 0.42, age), fall: mix(0.25, 0.75, age), length: long, steps: 5 })
    stalk(out, line, (u) => mix(0.016, 0.01, u), blend(deep, light, 0.6), { sides: 4, sway: loose })
    const end = line[line.length - 1]
    // The blade leans back from its stalk, its face to the sky.
    const lean = mix(0.15, 0.75, age)
    const run = unit(add(lit(end.t, Math.cos(lean)), end.n, -Math.sin(lean)))
    const face = cross(end.b, run)
    const wide = size * about(0.88, 1.08)
    const place = (a, r, lift) => {
      const flat = add(add(end.p, run, Math.cos(a) * r), end.b, Math.sin(a) * r)
      return add(add(flat, face, lift + 0.1 * r * Math.cos(a) - 0.16 * r * r), [0, -1, 0], 0.62 * Math.max(0, r / wide - 0.6) ** 2 * wide * 1.9)
    }
    for (let fold = 0; fold < folds; fold++) {
      const a0 = mix(-2.5, 2.5, fold / folds)
      const a1 = mix(-2.5, 2.5, (fold + 1) / folds)
      const am = (a0 + a1) / 2
      const reach = wide * (1 - 0.18 * (Math.abs(am) / 2.5) ** 2) * about(0.94, 1.05)
      const tone = lit(blend(deep, light, hold(0.42 + about(-0.18, 0.3))), about(0.88, 1.08))
      const row = (r, open) => [[a0, 0], [am, 1], [a1, 0]].map(([a, ridge]) => [place(mix(am, a, open), r * reach, ridge * 0.05 * r * wide), tone, 0.012 + 0.05 * r * r])
      const rows = [row(0.03, 1), row(0.34, 1), row(0.62, 1), row(0.84, 0.62), row(1, 0.06)]
      // Each half of a pleat faces its own way: that is what makes the leaf look folded.
      out.grid(rows.map((points) => points.slice(0, 2)), face)
      out.grid(rows.map((points) => points.slice(1)), face)
    }
  }
  grow(b, out.geometry(), { rough: 0.5, through: 0.6 })
  return b.geometry()
}

// ---------------------------------------------------------------- the tree fern
// A dark trunk matted with old roots, a wide crown of fronds cut as fine as lace, and in the middle of
// it the new ones still rolled up.
export function treeFern({ seed = 1, height = 2.6, fronds = 15, length = 2.1, pairs = 28, teeth = 5, colors = ["#2b5428", "#86a848"] } = {}) {
  const random = seeded(seed * 1291 + 7)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const [x, y, z] = trunk(b, { height, foot: 0.15, top: 0.1, ring: 0.09, stubs: 0.075, color: "#4a3828", dark: "#2a1f16", bend: about(-0.25, 0.25), sides: 10, rough: 0.98, random })
  const out = sheets()
  for (let index = 0; index < fronds; index++) {
    const age = index / (fronds - 1)
    const long = length * mix(0.72, 1, Math.min(1, age * 2.2)) * about(0.92, 1.06)
    const loose = (u) => 0.015 + 0.055 * long * u * u
    const line = arch({ at: [x, y, z], yaw: index * 2.39996 + about(-0.18, 0.18), pitch: mix(1.2, 0.5, age), fall: mix(1.05, 1.3, age), length: long, steps: 10, power: 1.15, twist: about(-0.3, 0.3) })
    stalk(out, line, (u) => mix(0.016, 0.003, u), (u) => blend(paint("#3b2a1a"), blend(deep, light, 0.6), ease(0, 0.4, u)), { sides: 4, sway: loose })
    for (let pair = 0; pair < pairs; pair++) {
      const v = (pair + 0.5) / pairs
      const at = on(line, mix(0.1, 1, v))
      const shape = Math.sin(Math.PI * (0.1 + 0.86 * v ** 0.8)) ** 0.8
      for (const side of [-1, 1]) {
        const reach = long * 0.2 * shape * about(0.92, 1.05) + 0.01
        const ahead = mix(0.12, 0.75, v)
        const way = unit(add(lit(at.b, side * Math.cos(ahead)), at.t, Math.sin(ahead)))
        const over = unit(cross(at.n, way))
        const wide = (long / pairs) * 0.62
        const tone = lit(blend(deep, light, hold(0.2 + 0.55 * v + about(-0.15, 0.25))), about(0.88, 1.08))
        const spine = (s) => add(add(at.p, way, reach * s), at.n, -0.26 * reach * s * s)
        const free = loose(mix(0.1, 1, v))
        const half = (s) => wide * (1 - 0.9 * s ** 1.7)
        // Its blade, folded a little along the middle, and the fine teeth down both edges.
        const blade = [0, 0.4, 1].map((s) => [-1, 0, 1].map((edge) => [add(add(spine(s), over, edge * half(s) * 0.55), at.n, -0.05 * Math.abs(edge) * wide), edge ? tone : lit(tone, 0.82), free]))
        out.grid(blade, at.n)
        for (let tooth = 0; tooth < teeth; tooth++) {
          const [s0, s1] = [tooth / teeth, (tooth + 0.92) / teeth]
          for (const edge of [-1, 1]) {
            const root = (s) => add(spine(s), over, edge * half(s) * 0.45)
            const tip = add(add(spine(mix(s0, s1, 0.75)), over, edge * half(s0)), at.n, -0.12 * wide)
            out.tri([root(s0), at.n, tone, free], [root(s1), at.n, tone, free], [tip, unit(add(at.n, over, edge * 0.3)), lit(tone, 1.12), free + 0.01])
          }
        }
      }
    }
  }
  // The new fronds, rolled like the head of a fiddle.
  for (let index = 0; index < 4; index++) {
    const yaw = index * 1.7 + 0.4
    const tall = about(0.3, 0.62)
    const points = []
    for (let step = 0; step <= 26; step++) {
      const u = step / 26
      const roll = Math.max(0, u - 0.45) / 0.55
      const turn = Math.PI / 2 - roll * 9.2
      const last = points[points.length - 1]
      const pace = mix(tall / 12, 0.0075, roll ** 0.6)
      const t = [Math.cos(turn) * Math.cos(yaw), Math.sin(turn), Math.cos(turn) * Math.sin(yaw)]
      const level = [-Math.sin(yaw), 0, Math.cos(yaw)]
      points.push({ u, p: last ? add(last.p, t, pace) : [x + Math.cos(yaw) * 0.05, y - 0.02, z + Math.sin(yaw) * 0.05], t, b: level, n: cross(level, t) })
    }
    stalk(out, points, (u) => mix(0.017, 0.006, u), (u) => blend(paint("#5a4426"), paint("#9db651"), ease(0.2, 0.7, u)), { sides: 6, sway: (u) => 0.012 * u })
  }
  grow(b, out.geometry(), { rough: 0.72, through: 0.62 })
  return b.geometry()
}

// ---------------------------------------------------------------- the banana
// Great paddles the wind has torn along their veins, the light coming through them.
export function banana({ seed = 1, height = 1.9, leaves = 8, length = 2.1, wide = 0.3, colors = ["#2f6024", "#86ab42"] } = {}) {
  const random = seeded(seed * 1493 + 11)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const dry = paint("#a8883f")
  const out = sheets()
  const stem = arch({ pitch: Math.PI / 2, fall: 0, length: height, steps: 8 })
  stalk(out, stem, (u) => mix(0.13, 0.055, u), (u) => blend(paint("#6f6a35"), paint("#87a04a"), hold(u + 0.25 * Math.sin(u * 23))), { sides: 12 })
  for (let index = 0; index < leaves; index++) {
    const age = index / Math.max(1, leaves - 1)
    const long = length * mix(0.8, 1, Math.min(1, age * 2)) * about(0.9, 1.06)
    const yaw = index * 2.6 + about(-0.3, 0.3)
    const loose = (u) => 0.02 + 0.075 * long * u * u
    const line = arch({ at: [0, height * mix(1, 0.86, age), 0], yaw, pitch: mix(1.42, 0.72, age), fall: mix(0.75, 1.75, age), length: long * 1.22, steps: 16, power: 1.5, twist: about(-0.5, 0.5) })
    stalk(out, line, (u) => mix(0.03, 0.005, u ** 0.7), blend(light, paint("#dfe6a0"), 0.45), { sides: 6, sway: loose })
    for (const side of [-1, 1]) {
      let u = 0.17
      let hang = about(0.1, 0.3)
      while (u < 0.985) {
        const torn = random() < 0.16 + 0.3 * age
        const span = Math.min(0.995 - u, (torn ? about(0.03, 0.075) : about(0.05, 0.12)))
        if (torn) hang = about(0.05, 0.42) + 0.3 * age * random()
        const columns = Math.max(2, Math.round((span * long) / 0.05))
        const gap = torn ? 0.0045 : 0
        const rows = []
        for (let column = 0; column <= columns; column++) {
          const own = mix(u + gap, u + span - gap, column / columns)
          const at = on(line, own)
          const v = (own - 0.17) / 0.83
          const half = wide * (long / 2.1) * Math.sin(Math.PI * v ** 0.72) ** 0.55 + 0.004
          const tone = lit(blend(deep, light, hold(0.5 + 0.2 * v + about(-0.1, 0.1))), about(0.95, 1.05))
          const brown = torn && random() < 0.35 ? 0.75 : 0.12
          rows.push([0.02, 0.2, 0.45, 0.72, 1].map((s) => {
            const way = unit(add(lit(at.b, side), at.t, 0.22 + 0.25 * s))
            const p = add(add(add(at.p, way, half * s), at.n, half * (0.34 * s - 0.42 * s * s)), [0, -1, 0], half * hang * s * s * 1.5)
            const c = blend(blend(tone, light, 0.55 * (1 - s) ** 3), dry, brown * ease(0.93, 1, s))
            return [p, c, loose(own) + 0.05 * half * s * s]
          }))
        }
        out.grid(rows, on(line, u + span / 2).n, 0.13)
        u += span
      }
    }
  }
  // The newest leaf, still rolled.
  stalk(out, arch({ at: [0, height * 0.97, 0], pitch: 1.5, fall: 0.12, yaw: 1, length: length * 0.72, steps: 6 }), (u) => 0.03 * Math.sin(Math.PI * (0.2 + 0.78 * u)) + 0.003, blend(light, paint("#dfe6a0"), 0.3), { sides: 7, sway: (u) => 0.05 * u * u })
  grow(b, out.geometry(), { rough: 0.5, through: 0.55 })
  return b.geometry()
}

// ---------------------------------------------------------------- broad leaves
// One heart-shaped leaf, from the end of its stalk: `lobes` a side, cut between them from the edge
// inward by `split`, with `holes` near the middle. Uncut, it is an elephant's ear.
function heart(out, { p, t, n, b }, { long, wide, lobes = 8, split = 0, holes = 0, back = 0.32, bend = 0.3, colours: [deep, light, vein], sway = 0.03, random }) {
  const place = (u, s, side) => {
    const m = long * (0.03 + 0.95 * u)
    const reach = wide * (u < 0.3 ? mix(0.86, 1, ease(0, 0.3, u)) : (1 - ((u - 0.3) / 0.7) ** 2.1) ** 0.75 + 0.03)
    const turn = mix(Math.PI * (0.5 + back), 0.42, u ** 0.62) - 0.42 * s
    const x = side * reach * s * Math.sin(turn)
    const y = m + reach * s * Math.cos(turn)
    const z = 0.2 * reach * s - 0.34 * reach * s * s + 0.02 * Math.sin(u * lobes * TAU) * s * long - bend * Math.max(0, y / long) ** 2 * long
    return add(add(add(p, t, y), b, x), n, z)
  }
  const own = random() * 0.25
  for (const side of [-1, 1]) {
    for (let lobe = 0; lobe < lobes; lobe++) {
      const hole = holes && random() < holes ? mix(0.16, 0.34, random()) : 0
      const across = split ? 2 : 3
      const rows = []
      const steps = split ? 6 : 5
      for (let step = 0; step <= steps; step++) {
        const s = step / steps
        // How much of its share of the leaf is cut away on either side of a lobe, here.
        const cut = split * (0.3 * ease(0.34, 0.52, s) + 0.2 * ease(0.86, 1, s) ** 2) + hole * Math.exp(-(((s - 0.2) / 0.075) ** 2))
        rows.push(Array.from({ length: across + 1 }, (_, column) => {
          const f = column / across
          const u = (lobe + mix(cut, 1 - cut, f)) / lobes
          const rib = Math.abs(f - 0.5) < 0.17 ? 1 : 0
          const tone = blend(blend(deep, light, hold(0.25 + own + 0.35 * s + 0.12 * Math.sin(lobe * 2.1 + side))), vein, rib * 0.5 * (1 - 0.7 * s) + 0.35 * (1 - ease(0, 0.12, s)))
          return [place(u, s, side), tone, sway * (0.4 + s)]
        }))
      }
      out.grid(rows, n)
    }
  }
  const middle = Array.from({ length: 7 }, (_, step) => {
    const u = step / 6
    return { u, p: add(place(u, 0, 1), n, 0.004), t, n, b }
  })
  stalk(out, middle, (u) => mix(0.011, 0.002, u) * (long / 0.7), vein, { sides: 5, sway: () => sway * 0.4 })
}

// A swiss-cheese plant climbing whatever stands behind it, or sprawling over the ground.
export function monstera({ seed = 1, height = 1.7, leaves = 12, size = 0.62, spread = 0.75, lobes = 8, colors = ["#1d4630", "#4c7f45", "#9fbb78"], split = 1, holes = 0.75, facing = TAU } = {}) {
  const random = seeded(seed * 1733 + 13)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const colours = colors.map(paint)
  const [out, stems] = [sheets(), sheets()]
  for (let index = 0; index < leaves; index++) {
    const u = (index + 0.5) / leaves
    const yaw = facing === TAU ? index * 2.39996 + about(-0.25, 0.25) : Math.PI / 2 + ((index % 5) / 4 - 0.5) * facing + about(-0.15, 0.15)
    const long = about(0.8, 1.15) * size
    const foot = [0.05 * Math.cos(yaw), height * mix(0.05, 0.82, u), 0.05 * Math.sin(yaw)]
    const line = arch({ at: foot, yaw, pitch: about(0.75, 1.1), fall: about(0.55, 0.85), length: spread * about(0.75, 1.15), steps: 6 })
    stalk(stems, line, () => 0.011 * (size / 0.62), blend(colours[0], colours[1], 0.7), { sides: 5, sway: (v) => 0.02 * v })
    const end = line[line.length - 1]
    // Its face is held to the light, its tip hanging down.
    const droop = about(0.75, 1.25)
    const t = unit(add(lit(end.t, Math.cos(droop)), end.n, -Math.sin(droop)))
    const roll = about(-0.35, 0.35)
    const side = unit(add(end.b, [0, 1, 0], roll))
    heart(out, { p: end.p, t, n: unit(cross(side, t)), b: side }, { long, wide: long * 0.56, lobes, split, holes, colours, random, bend: 0.22 })
  }
  grow(b, out.geometry(), { rough: 0.42, through: 0.5 })
  grow(b, stems.geometry(), { rough: 0.55, through: 0 })
  return b.geometry()
}
// Elephant's ears: great whole leaves held up on long stalks, their veins pale.
export const elephantEar = (options = {}) => monstera({ height: 0.25, leaves: 7, size: 0.85, spread: 1.15, lobes: 7, split: 0, holes: 0, colors: ["#2c5a36", "#6f9850", "#c6d6a4"], ...options })

// A bird's nest fern: a rosette of long straps with wavy edges.
export function nestFern({ seed = 1, straps = 17, length = 0.85, wide = 0.12, colors = ["#416f30", "#a0bd58"] } = {}) {
  const random = seeded(seed * 1877 + 17)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const out = sheets()
  for (let index = 0; index < straps; index++) {
    const age = index / (straps - 1)
    const long = length * mix(0.7, 1, Math.min(1, age * 1.6)) * about(0.88, 1.1)
    const line = arch({ at: [0, 0.02, 0], yaw: index * 2.39996, pitch: mix(1.35, 0.62, age), fall: mix(0.5, 1.25, age), length: long, steps: 9, power: 1.7, twist: about(-0.4, 0.4) })
    const rows = line.map((frame) => {
      const half = wide * (long / 0.85) * Math.sin(Math.PI * (0.13 + 0.84 * frame.u ** 0.9)) ** 0.7
      return [-1, -0.5, 0, 0.5, 1].map((s) => {
        const wave = Math.abs(s) * 0.17 * wide * Math.sin(frame.u * 26 + s * 2 + index)
        const p = add(add(frame.p, frame.b, s * half), frame.n, 0.45 * half * s * s + wave)
        return [p, s === 0 ? blend(deep, paint("#5a4a24"), 0.35 * (1 - frame.u)) : blend(deep, light, hold(0.3 + 0.55 * frame.u + 0.15 * Math.abs(s))), 0.05 * long * frame.u ** 2]
      })
    })
    out.grid(rows, line[4].n)
  }
  grow(b, out.geometry(), { rough: 0.4, through: 0.7 })
  return b.geometry()
}

// Ginger: canes leaning out of one root, with long leaves in two ranks up each.
export function ginger({ seed = 1, canes = 8, height = 1.5, leaves = 9, long = 0.44, wide = 0.1, colors = ["#2b5230", "#7d9f4e"] } = {}) {
  const random = seeded(seed * 1931 + 31)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const out = sheets()
  for (let index = 0; index < canes; index++) {
    const yaw = index * 2.39996 + about(-0.3, 0.3)
    const tall = height * about(0.72, 1.1)
    const line = arch({ at: [Math.cos(yaw) * 0.08, 0, Math.sin(yaw) * 0.08], yaw, pitch: about(1.28, 1.5), fall: about(0.45, 0.95), length: tall, steps: 6, power: 1.8 })
    const loose = (u) => 0.03 * tall * u * u
    stalk(out, line, (u) => mix(0.011, 0.005, u), (u) => blend(deep, light, 0.3 + 0.4 * u), { sides: 3, sway: loose })
    for (let leaf = 0; leaf < leaves; leaf++) {
      const v = mix(0.22, 1, leaf / (leaves - 1))
      const at = on(line, v)
      const side = leaf % 2 ? 1 : -1
      const out3 = unit(add(add(lit(at.b, side), at.t, mix(0.55, 1.6, v)), at.n, 0.25))
      const size = long * Math.sin(Math.PI * mix(0.3, 0.86, v)) ** 0.6 * about(0.9, 1.1)
      const over = unit(cross(at.n, out3))
      const face = unit(cross(out3, over))
      const tone = lit(blend(deep, light, hold(0.25 + 0.5 * v + about(-0.2, 0.2))), about(0.9, 1.08))
      const rows = [0, 0.22, 0.6, 1].map((u) => {
        const half = (wide / 2) * (size / long) * Math.sin(Math.PI * mix(0.1, 0.99, u ** 0.85)) ** 0.8
        const spine = add(add(at.p, out3, size * u), [0, -1, 0], size * 0.42 * u * u)
        return [-1, 0, 1].map((s) => [add(add(spine, over, half * s), face, s ? half * 0.34 : 0), s ? tone : blend(tone, light, 0.5), loose(v) + 0.03 * size * u * u])
      })
      out.grid(rows, face)
    }
  }
  grow(b, out.geometry(), { rough: 0.5, through: 0.65 })
  return b.geometry()
}

// Creeping things that cover the soil: a handful of small round leaves, lying where they fall.
export function creeper({ seed = 1, leaves = 22, spread = 0.26, size = 0.055, colors = ["#2c5630", "#8fb050"] } = {}) {
  const random = seeded(seed * 2003 + 41)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const out = sheets()
  for (let index = 0; index < leaves; index++) {
    const [a, r] = [index * 2.39996, spread * Math.sqrt((index + 0.5) / leaves)]
    const p = [Math.cos(a) * r, about(0.02, 0.075) * (1.3 - r / spread), Math.sin(a) * r]
    const n = unit([Math.cos(a) * 0.4 + about(-0.5, 0.5), 1, Math.sin(a) * 0.4 + about(-0.5, 0.5)])
    const t = unit(cross(n, [Math.sin(a * 3), 0.2, Math.cos(a * 3)]))
    const over = cross(n, t)
    const tone = lit(blend(deep, light, hold(about(0, 1) ** 1.4)), about(0.85, 1.1))
    const long = size * about(0.7, 1.35)
    const corner = (x, y, up = 0) => [add(add(add(p, t, y * long), over, x * long), n, up * long), n, up ? lit(tone, 0.85) : tone, 0.004]
    const [foot, tip, l0, l1, r0, r1] = [corner(0, -0.45), corner(0, 1), corner(-0.55, 0.05, 0.12), corner(-0.42, 0.62, 0.08), corner(0.55, 0.05, 0.12), corner(0.42, 0.62, 0.08)]
    out.tri(foot, l0, l1), out.tri(foot, l1, tip), out.tri(foot, tip, r1), out.tri(foot, r1, r0)
  }
  grow(b, out.geometry(), { rough: 0.55, through: 0.4 })
  return b.geometry()
}

// Arums: a low mound of broad pointed leaves on stalks, and over it, if there are `flowers`, white
// sails each wrapped round a yellow spike.
export function arum({ seed = 1, leaves = 20, size = 0.36, spread = 0.46, flowers = 0, fine = 4, colors = ["#224a30", "#5d8a45", "#bccf98"] } = {}) {
  const random = seeded(seed * 2017 + 37)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [deep, light, vein] = colors.map(paint)
  const out = sheets()
  for (let index = 0; index < leaves; index++) {
    const age = index / (leaves - 1)
    const line = arch({ yaw: index * 2.39996 + about(-0.2, 0.2), pitch: mix(1.42, 0.75, age), fall: mix(0.2, 0.7, age), length: spread * about(0.85, 1.25), steps: 2 })
    stalk(out, line, () => 0.0065, blend(deep, light, 0.7), { sides: 3, sway: (u) => 0.012 * u })
    const end = line[line.length - 1]
    const long = size * about(0.8, 1.15)
    const blade = arch({ at: end.p, yaw: Math.atan2(end.t[2], end.t[0]), pitch: mix(0.95, 0.35, age), fall: about(0.8, 1.35), length: long, steps: fine, power: 1.2, twist: about(-0.5, 0.5) })
    const tone = lit(blend(deep, light, hold(0.3 + about(-0.2, 0.35))), about(0.9, 1.08))
    out.grid(blade.map((frame) => {
      const half = long * 0.25 * Math.sin(Math.PI * (0.13 + 0.86 * frame.u ** 0.72)) ** 0.85
      return [-1, -0.45, 0, 0.45, 1].map((s) => [add(add(frame.p, frame.b, half * s), frame.n, half * (0.5 * Math.abs(s) - 0.28 * s * s)), s ? tone : blend(tone, vein, 0.45), 0.014 + 0.02 * frame.u])
    }), blade[fine >> 1].n)
  }
  const sails = sheets()
  for (let index = 0; index < flowers; index++) {
    const yaw = index * 2.39996 + 0.7
    const line = arch({ yaw, pitch: about(1.3, 1.5), fall: about(0.15, 0.4), length: spread * about(1.35, 1.8), steps: 4 })
    stalk(out, line, (u) => mix(0.007, 0.005, u), blend(deep, light, 0.7), { sides: 5, sway: (u) => 0.02 * u })
    const { p, t, n, b: side } = line[line.length - 1]
    const long = about(0.13, 0.17)
    // The sail: a cone cut away in front, its lip rolled back and drawn to a point behind.
    const rows = Array.from({ length: 8 }, (_, step) => {
      const u = step / 7
      return Array.from({ length: 13 }, (_, corner) => {
        const a = mix(-2.75, 2.75, corner / 12)
        const back = Math.cos(a / 2) ** 2 // 1 behind, 0 where it is open in front
        const r = long * (0.09 + 0.34 * u ** 1.5 + 0.12 * ease(0.8, 1, u))
        const high = long * u * mix(0.6, 1.12, back ** 1.5)
        const point = add(add(add(p, t, high), n, Math.cos(a) * r + 0.25 * long * u * u * back ** 4), side, Math.sin(a) * r)
        return [point, blend(paint("#dfe8c2"), paint("#fbfbf4"), ease(0.05, 0.5, u)), 0.02]
      })
    })
    sails.grid(rows, lit(n, -1))
    stalk(sails, [0, 0.5, 1].map((u) => ({ u, p: add(p, t, long * (0.1 + 0.62 * u)), t, n, b: side })), (u) => long * 0.055 * (1 - 0.35 * u), paint("#f0bf2f"), { sides: 6, sway: () => 0.02 })
  }
  grow(b, out.geometry(), { rough: 0.5, through: 0.55 })
  if (flowers) grow(b, sails.geometry(), { rough: 0.6, through: 0.7 })
  return b.geometry()
}

// ---------------------------------------------------------------- orchids
// One petal, lying from `p` along `t`, its face to `n`: `round` widens it toward its end.
function petal(out, { p, t, n }, { long, wide, cup = 0.12, back = 0.1, round = 0.55, tone, base = tone, sway = 0.02, steps = 5 }) {
  const over = unit(cross(n, t))
  const rows = Array.from({ length: steps + 1 }, (_, step) => {
    const u = step / steps
    const half = (wide / 2) * Math.sin(Math.PI * Math.min(0.985, 0.06 + 0.93 * u ** round)) ** 0.62
    return [-1, -0.5, 0, 0.5, 1].map((s) => [add(add(add(p, t, long * u), over, half * s), n, cup * wide * s * s + 0.08 * long * Math.sin(Math.PI * u) - back * long * u * u), blend(base, tone, ease(0, 0.45, u)), sway])
  })
  out.grid(rows, n)
}
// A moth orchid's flower, facing `n`.
function mothFlower(out, { p, n, up }, size, { white, gold, throat }, sway) {
  const side = unit(cross(up, n))
  const away = (a) => add(lit(side, Math.sin(a)), up, Math.cos(a))
  const petals = [[0, 0.5, 0.33, 0.62], [2.25, 0.5, 0.34, 0.62], [-2.25, 0.5, 0.34, 0.62]]
  for (const [a, long, wide, round] of petals) petal(out, { p: add(p, n, -0.02 * size), t: unit(add(away(a), n, -0.12)), n }, { long: long * size, wide: wide * size, round, tone: lit(white, 0.95), base: blend(white, [0.72, 0.8, 0.45], 0.45), sway })
  for (const a of [1.36, -1.36]) petal(out, { p: add(p, n, 0.012 * size), t: unit(add(away(a), n, 0.05)), n }, { long: 0.54 * size, wide: 0.62 * size, round: 0.62, cup: 0.1, back: 0.16, tone: white, base: blend(white, gold, 0.16), sway, steps: 6 })
  // The lip, gold, and the white head over it.
  for (const a of [Math.PI - 0.75, Math.PI + 0.75]) petal(out, { p: add(p, n, 0.03 * size), t: unit(add(away(a), n, 1.0)), n: unit(add(n, up, 0.6)) }, { long: 0.17 * size, wide: 0.14 * size, tone: gold, base: throat, sway, steps: 3 })
  petal(out, { p: add(p, n, 0.03 * size), t: unit(add(away(Math.PI), n, 0.75)), n: unit(add(n, up, 0.9)) }, { long: 0.26 * size, wide: 0.15 * size, round: 1.2, tone: gold, base: throat, back: -0.5, sway, steps: 4 })
  petal(out, { p: add(p, n, 0.02 * size), t: unit(add(n, up, 0.25)), n: up }, { long: 0.12 * size, wide: 0.09 * size, tone: white, sway, steps: 3 })
}
// A plant of them: broad leaves at its foot, and sprays that arch over to +x (the second to the other
// side), their flowers in two ranks and all looking one way, to +z.
export function mothOrchid({ seed = 1, sprays = 2, flowers = 8, size = 0.1, length = 0.82, colors = ["#e8ebe6", "#f0c43a", "#c98a17"] } = {}) {
  const random = seeded(seed * 1999 + 19)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [white, gold, throat] = colors.map(paint)
  const [deep, light] = [paint("#28502f"), paint("#64904a")]
  const leaves = sheets()
  for (let index = 0; index < 6; index++) {
    const line = arch({ yaw: index * Math.PI + 0.5 * Math.floor(index / 2) + about(-0.15, 0.15), pitch: about(0.35, 0.7), fall: 1.0, length: about(0.2, 0.28), steps: 9 })
    // Closer together toward the tip, which is round.
    leaves.grid([0, 0.12, 0.26, 0.42, 0.58, 0.72, 0.84, 0.93, 0.98, 1].map((u) => on(line, u)).map((frame) => [-1, -0.5, 0, 0.5, 1].map((s) => {
      const wide = Math.max(0, Math.sin(Math.PI * (0.16 + 0.84 * frame.u ** 1.3))) ** 0.6
      return [add(add(frame.p, frame.b, s * 0.042 * wide), frame.n, 0.012 * s * s * wide), blend(deep, light, 0.25 + 0.4 * frame.u + (s === 0 ? -0.15 : 0)), 0.004 * frame.u]
    })), [0, 1, 0])
  }
  const stems = sheets()
  const heads = sheets()
  for (let spray = 0; spray < sprays; spray++) {
    const line = arch({ at: [0, 0.02, 0], yaw: spray ? 2.75 : about(-0.1, 0.1), pitch: 1.42, fall: spray ? 1.8 : 2.0, length: length * (spray ? 0.86 : 1) * about(0.96, 1.06), steps: 16, power: 2.1 })
    const loose = (u) => 0.018 * u * u
    stalk(stems, line, (u) => mix(0.0042, 0.0018, u), (u) => blend(paint("#4c5a2c"), paint("#8a9a4c"), u), { sides: 5, sway: loose })
    const count = spray ? flowers - 2 : flowers
    for (let index = 0; index < count; index++) {
      const u = mix(0.46, 0.99, index / (count - 0.5))
      const at = on(line, u)
      const side = index % 2 ? 1 : -1
      const n = unit(add(add([about(-0.16, 0.16), 0.02, 1], at.t, 0.16 * side), at.n, 0.1))
      const grown = index > count - 3 ? mix(0.86, 0.6, index - count + 2) : 1
      const p = add(add(at.p, at.n, side * 0.024 - 0.012), [0, 0, 1], 0.026 + 0.008 * side)
      stalk(stems, [{ ...at, u: 0 }, { ...at, u: 1, p: add(p, n, -0.004) }], () => 0.0016, light, { sides: 4, sway: () => loose(u) })
      mothFlower(heads, { p, n, up: unit(add([0.1 * side, 1, 0], n, -dot([0.1 * side, 1, 0], n))) }, size * grown * about(0.95, 1.06), { white: lit(white, about(0.95, 1)), gold, throat }, loose(u) + 0.004)
    }
  }
  grow(b, leaves.geometry(), { rough: 0.38, through: 0.3 })
  grow(b, stems.geometry(), { rough: 0.6, through: 0.2 })
  grow(b, heads.geometry(), { rough: 0.62, through: 0.32 })
  return b.geometry()
}
// Dancing ladies: a cloud of small yellow flowers on branching sprays. Each is a wide ruffled skirt
// parted in the middle, two arms and a small barred head, and like the others they look to +z.
export function dancingLady({ seed = 1, sprays = 4, length = 0.78, color = "#f0dd62", size = 0.023 } = {}) {
  const random = seeded(seed * 2111 + 23)
  const about = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const [gold, brown] = [paint(color), paint("#8a5a1c")]
  const [deep, light] = [paint("#2f5c28"), paint("#86ad4a")]
  const out = sheets()
  for (let index = 0; index < 11; index++) {
    const line = arch({ yaw: index * 2.4, pitch: about(0.9, 1.35), fall: about(0.7, 1.4), length: about(0.28, 0.42), steps: 6 })
    out.grid(line.map((frame) => [-1, 0, 1].map((s) => [add(frame.p, frame.b, s * 0.014 * (1 - frame.u ** 3)), blend(deep, light, frame.u), 0.01 * frame.u])), [0, 1, 0])
  }
  const skirt = Array.from({ length: 11 }, (_, step) => {
    const a = mix(-1.8, 1.8, step / 10)
    const r = (0.72 + 0.28 * Math.cos(a * 0.9)) * (1 - 0.24 * Math.exp(-((a / 0.2) ** 2)))
    // Where it stands, and how its folds turn it to the light.
    return [Math.sin(a) * r, -0.1 - Math.cos(a) * r * 0.9, 0.1 * r + 0.07 * Math.sin(a * 6), Math.cos(a) * Math.cos(a * 6), Math.sin(a) * Math.cos(a * 6)]
  })
  const heads = sheets()
  for (let spray = 0; spray < sprays; spray++) {
    const line = arch({ yaw: spray * 1.75 + about(-0.3, 0.3), pitch: 1.35, fall: about(1.5, 2.1), length: length * about(0.85, 1.15), steps: 12, power: 1.7 })
    stalk(out, line, (u) => mix(0.003, 0.0012, u), blend(deep, light, 0.6), { sides: 4, sway: (u) => 0.03 * u * u })
    for (let index = 0; index < 30; index++) {
      const u = mix(0.3, 1, (index + random()) / 30)
      const at = on(line, u)
      const n = unit([about(-0.7, 0.7), about(-0.2, 0.5), 1])
      const p = add(at.p, unit([about(-1, 1), about(-0.8, 0.5), about(-0.2, 1)]), about(0.02, 0.13) * (1.15 - u) + 0.012)
      const up = unit(add([about(-0.25, 0.25), 1, 0], n, -n[1]))
      const side = cross(up, n)
      const tone = lit(gold, about(0.88, 1.06))
      const corner = (x, y, z = 0, c = tone, face = n) => [add(add(add(p, side, x * size), up, y * size), n, z * size), face, c, 0.03 * u * u + 0.004]
      const hem = ([x, y, z, over, down]) => corner(x, y, z, lit(tone, 1.08), unit(add(add(n, side, -0.7 * over), up, -0.7 * down)))
      const waist = corner(0, -0.06, 0.08, brown)
      for (let step = 0; step < skirt.length - 1; step++) {
        const [from, to] = [skirt[step], skirt[step + 1]]
        const [near, next] = [from, to].map(([x, y, z]) => corner(x * 0.3, -0.06 + (y + 0.06) * 0.3, z * 0.3 + 0.05))
        heads.tri(waist, near, next)
        heads.tri(near, hem(from), hem(to)), heads.tri(near, hem(to), next)
      }
      for (const [a, long, wide] of [[0, 0.52, 0.12], [0.8, 0.46, 0.11], [-0.8, 0.46, 0.11], [1.5, 0.44, 0.15], [-1.5, 0.44, 0.15]]) {
        const [x, y] = [Math.sin(a), Math.cos(a)]
        const [foot, right, tip, left] = [[0, 0], [0.55, wide], [1, 0], [0.55, -wide]].map(([far, over]) => corner(x * far * long + y * over, y * far * long - x * over, 0.12 * far, far ? (Math.abs(a) > 1 ? tone : blend(tone, brown, 0.45 * (1 - far))) : brown))
        heads.tri(foot, right, tip), heads.tri(foot, tip, left)
      }
    }
  }
  grow(b, out.geometry(), { rough: 0.5, through: 0.5 })
  grow(b, heads.geometry(), { rough: 0.7, through: 0.6 })
  return b.geometry()
}

// ---------------------------------------------------------------- on the pond
// A giant pad: a round floating tray as wide as a table, ribbed and quilted, its rim turned up, with
// the notch where its two sides meet. One metre across: scale it.
export function pad({ seed = 1, rim = 0.075, colors = ["#2f562c", "#688c49", "#76663a"] } = {}) {
  const random = seeded(seed * 2237 + 29)
  const b = createBuilder({ sway: true })
  const [deep, light, outer] = colors.map(paint)
  const out = sheets()
  const [around, ribs] = [112, 20]
  // Where its two sides meet: a seam from the middle, and at the edge a notch, the rim running down to it.
  const notch = 0.012
  const beside = (side) => Math.min(side, around - side) / around
  const ring = (r, lift, tone) => Array.from({ length: around + 1 }, (_, side) => {
    const a = notch + (side / around) * (TAU - notch * 2)
    // The ribs lie under it as furrows, forking toward the edge, with the skin quilted up between.
    const fork = r > 0.27 ? 2 : 1
    const furrow = Math.abs(Math.sin((a * ribs * fork) / 4))
    const quilt = Math.min(1, furrow * 2.4) * Math.abs(Math.sin(r * 44)) ** 0.5
    const near = 1 - ease(0, 0.032, beside(side))
    const own = 1 + 0.012 * Math.sin(a * 5 + seed) + 0.008 * Math.sin(a * 11) - 0.06 * near * ease(0.3, 0.5, r)
    return [[Math.cos(a) * r * own, 0.012 + (lift - 0.012) * (1 - near) + 0.0055 * quilt * (r < 0.48 ? 1 : 0), Math.sin(a) * r * own], tone(quilt, a), 0]
  })
  const face = (quilt, a) => blend(blend(deep, light, 0.25 + 0.55 * quilt), light, 0.12 * Math.sin(a * 3 + seed))
  const flat = []
  for (let step = 0; step <= 22; step++) flat.push(ring(0.012 + (0.468 * step) / 22, 0.012, face))
  out.grid(flat, [0, 1, 0])
  // The rim: up, a little outward, thin at its lip, green within and bronze without.
  const lip = rim * mix(0.92, 1.1, random())
  const inside = [[0.48, 0.012], [0.489, 0.02], [0.494, 0.045], [0.5, lip]].map(([r, y]) => ring(r, y, () => blend(light, deep, 0.2 + y * 3)))
  out.grid(inside, [0, 1, 0])
  const without = [[0.5, lip], [0.4985, 0.05], [0.492, 0.02], [0.478, -0.012]].map(([r, y]) => ring(r + 0.004, y, () => blend(outer, deep, hold(1 - y * 11))))
  out.grid(without, [0, -1, 0])
  grow(b, out.geometry(), { rough: 0.44, through: 0.25 })
  return b.geometry()
}
// A small round leaf of the common water lily, lying flat. One metre across: scale it.
export function lilyLeaf({ colors = ["#24452e", "#4d7340"] } = {}) {
  const b = createBuilder({ sway: true })
  const [deep, light] = colors.map(paint)
  const out = sheets()
  const rows = [0.02, 0.17, 0.32, 0.42, 0.455, 0.48, 0.5].map((r) => Array.from({ length: 49 }, (_, side) => {
    const a = 0.1 * (1.3 - r) + (side / 48) * (TAU - 0.2 * (1.3 - r))
    // The edge turns up a little, in a curve.
    return [[Math.cos(a) * r, 0.012 + (0.014 + 0.008 * Math.sin(a * 5)) * Math.max(0, (r - 0.38) / 0.12) ** 2, Math.sin(a) * r], blend(deep, light, 0.2 + 0.5 * r + 0.22 * (side % 4 === 0 ? 1 : 0)), 0]
  }))
  out.grid(rows, [0, 1, 0])
  grow(b, out.geometry(), { rough: 0.38, through: 0.1 })
  return b.geometry()
}
