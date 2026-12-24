// What men have built against the sea: the granite quay and its stairs, the jetty and the houses'
// posts, the breakwater's blocks, the lighthouse. Each is built into the builder it is handed.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { PAINT, TAU, between, clamp, iron, mix, painted, rope, wood } from "./gear.js"
import { createNoise, smoothstep } from "./terrain.js"
import { doorOf, windowOf } from "./town.js"

const noise = createNoise(5)
// Between two colours, for the many thousand points that are painted one by one: each name is read once.
const read = new Map()
const tone = (color) => (color.isColor ? color : read.get(color) || read.set(color, new THREE.Color(color)).get(color))
export const blend = (a, c, t) => new THREE.Color().lerpColors(tone(a), tone(c), clamp(t))

// What the tide does to the ground, which is coloured point by point (what is built is marked finer,
// by marks.js): weed as far up as it is wet half the day, then barnacles, then the black line, and
// over that the stone's own colour. `y` in the world's metres.
export function tidal(own, y, x = 0, z = 0) {
  const wander = 0.5 * (noise.layered(x * 0.9 + 7, z * 0.9 + y * 0.6, 3) - 0.5)
  const h = y + wander
  if (h < 1.35) return blend("#23270f", "#3a3a1c", smoothstep(-0.6, 1.3, h))
  if (h < 2.35) return blend("#3a3a1c", "#85847a", smoothstep(1.35, 1.95, h))
  if (h < 3) return blend("#85847a", "#3b3c3a", smoothstep(2.35, 2.62, h))
  return blend("#3b3c3a", own, smoothstep(2.9, 3.5, h))
}


export const STONES = ["#8c8b87", "#96928a", "#7d7d7a", "#a09a8e", "#86888a", "#918a7e"]
// Granite: speckled, and dressed rough.
export const granite = (color, more) => ({ color, is: "asphalt", laid: false, size: 0.55, bump: 0.5, dark: 0.72, light: 1.3, rough: 0.84, ...more })

// A stretch of dressed granite, block by block in its courses. It runs along x from 0 to `long` and
// faces +z; `low` and `high` are its foot and its top. `cut(x, y)` true leaves a block out.
export function masonry(b, { long, low, high, course = 0.46, deep = 0.7, cut = () => false, seed = 1, edge = 0.022 }) {
  const random = seeded(seed)
  const rows = Math.round((high - low) / course)
  const tall = (high - low) / rows
  for (let row = 0; row < rows; row++) {
    const y = low + row * tall
    let x = -between(random, 0, 0.9)
    while (x < long) {
      const wide = between(random, 0.85, 1.75)
      const [from, to] = [Math.max(0, x), Math.min(long, x + wide)]
      x += wide
      if (to - from < 0.16 || cut((from + to) / 2, y + tall)) continue
      b.box(to - from - 0.014, tall - 0.012, deep, { at: [(from + to) / 2, y, -deep / 2 + between(random, -0.012, 0.022)], turn: [between(random, -0.006, 0.006), between(random, -0.008, 0.008), 0], ...granite(STONES[Math.floor(random() * STONES.length)]), edge })
    }
  }
}

// The same laid in rings: `r` the radius of its face, `batter` how much that draws in to the top.
export function drum(b, r, low, high, { batter = 0.2, course = 0.5, seed = 1 } = {}) {
  const random = seeded(seed)
  const rows = Math.round((high - low) / course)
  for (let row = 0; row < rows; row++) {
    const out = r - (batter * row) / rows
    const count = Math.round((TAU * out) / 1.35)
    for (let block = 0; block < count; block++) {
      const a = ((block + (row % 2) / 2 + between(random, -0.08, 0.08)) / count) * TAU
      b.box((TAU * out) / count + 0.02, (high - low) / rows - 0.014, 0.7, { at: [Math.sin(a) * (out - 0.35), low + (row * (high - low)) / rows, Math.cos(a) * (out - 0.35)], turn: a, ...granite(STONES[Math.floor(random() * STONES.length)]), edge: 0.03 })
    }
  }
  b.cylinder(r - 0.5, r - 0.5, high - low, { at: [0, low, 0], color: "#4c4d48", sides: 24 })
}

// The big stones along a quay's edge, each a little out of line with the next.
export function coping(b, { long, at = 0, wide = 0.74, high = 0.34, cut = () => false, seed = 1 }) {
  const random = seeded(seed)
  for (let x = 0; x < long - 0.2;) {
    const run = Math.min(long - x, between(random, 1.15, 1.9))
    if (!cut(x + run / 2)) b.box(run - 0.018, high, wide, { at: [x + run / 2, at - high + between(random, -0.006, 0.008), -wide / 2 + 0.06], ...granite(STONES[Math.floor(random() * STONES.length)], { size: 0.45, bump: 0.6 }), edge: 0.035 })
    x += run
  }
}

// A ring let into a wall that faces +z, hanging from its staple.
export function ring(b, r = 0.13) {
  b.tube([[-0.05, 0.03, -0.02], [-0.045, 0.03, 0.05], [0, 0.03, 0.075], [0.045, 0.03, 0.05], [0.05, 0.03, -0.02]], 0.019, { ...iron(PAINT.rust), steps: 8, sides: 5 })
  b.group({ at: [0, -r + 0.045, 0.07], turn: [0.32, 0, 0] }, () => b.tube(Array.from({ length: 14 }, (_, step) => [Math.sin((step / 14) * TAU) * r, Math.cos((step / 14) * TAU) * r, 0]), 0.017, { ...iron(PAINT.rust), closed: true, steps: 24, sides: 6 }))
  b.box(0.2, 0.2, 0.02, { at: [0, -0.07, 0], ...iron(PAINT.rust), edge: 0.006 })
}

export function bollard(b, { r = 0.15, h = 0.62 } = {}) {
  b.lathe([[r * 1.7, 0], [r * 1.7, 0.05], [r * 1.12, 0.09], [r * 0.92, h * 0.4], [r * 0.95, h * 0.66], [r * 1.42, h * 0.8], [r * 1.46, h * 0.9], [r * 1.1, h * 0.98], [0.001, h]], { ...iron("#26282a", { rough: 0.5 }), sides: 22, edge: 0.012 })
}

// A cast lamp post.
export function lampPost(b, { h = 3.6 } = {}) {
  const part = iron("#1c2a2a", { rough: 0.5 })
  b.lathe([[0.17, 0], [0.17, 0.12], [0.12, 0.2], [0.1, 0.62], [0.075, 0.72], [0.062, 1.0], [0.045, h - 0.55], [0.07, h - 0.5], [0.045, h - 0.42], [0.04, h]], { ...part, sides: 16, edge: 0.01 })
  b.tube([[-0.24, h - 0.62, 0], [0.24, h - 0.62, 0]], 0.016, { ...part, steps: 2, caps: true })
  b.lathe([[0.001, h], [0.1, h + 0.02], [0.12, h + 0.06]], { ...part, sides: 4 })
  b.lathe([[0.11, h + 0.06], [0.19, h + 0.46]], { color: "#3a2c14", glow: 22, rough: 0.1, sides: 4 })
  for (let bar = 0; bar < 4; bar++) {
    const a = (bar / 4) * TAU
    b.tube([[Math.sin(a) * 0.115, h + 0.06, Math.cos(a) * 0.115], [Math.sin(a) * 0.195, h + 0.46, Math.cos(a) * 0.195]], 0.011, { ...part, steps: 2, sides: 5 })
  }
  b.lathe([[0.215, h + 0.46], [0.2, h + 0.5], [0.09, h + 0.64], [0.07, h + 0.7], [0.03, h + 0.72], [0.02, h + 0.8], [0.001, h + 0.83]], { ...part, sides: 4 })
}

// A hand crane: a post, a jib toward +x, its stay, and the winch a man turns.
export function crane(b) {
  const part = iron("#2a3d3a", { rough: 0.5 })
  b.lathe([[0.62, 0], [0.62, 0.16], [0.5, 0.22], [0.001, 0.22]], { color: PAINT.granite, is: "concrete", sides: 28, edge: 0.03 })
  b.lathe([[0.34, 0.2], [0.34, 0.3], [0.2, 0.38], [0.15, 0.9], [0.12, 3.5], [0.17, 3.56], [0.17, 3.7], [0.06, 3.8]], { ...part, sides: 20, edge: 0.012 })
  for (const z of [-0.12, 0.12]) {
    b.tube([[0.1, 0.8, z], [1.6, 2.35, z * 0.8], [3.1, 4.05, z * 0.35]], 0.052, { ...part, steps: 12, sides: 8, caps: true })
    b.tube([[0.05, 3.62, z], [3.1, 4.08, z * 0.35]], 0.018, { ...part, steps: 2, sides: 6 })
  }
  for (const u of [0.25, 0.5, 0.75]) b.tube([[mix(0.1, 3.1, u), mix(0.75, 4.02, u), -0.1 * (1 - u * 0.6)], [mix(0.1, 3.1, u), mix(0.75, 4.02, u), 0.1 * (1 - u * 0.6)]], 0.02, { ...part, steps: 2, sides: 6 })
  b.lathe([[0.001, -0.05], [0.17, -0.05], [0.13, 0], [0.17, 0.05], [0.001, 0.05]], { at: [3.1, 4.05, 0], turn: [Math.PI / 2, 0, 0], ...part, sides: 22, edge: 0.008 })
  b.tube([[3.27, 4.05, 0], [3.27, 1.75, 0]], 0.013, { ...iron(PAINT.rust), steps: 2, sides: 5 })
  b.tube([[0.35, 1.25, 0], [1.7, 2.7, 0], [3.05, 4.2, 0]], 0.012, { ...iron(PAINT.rust), steps: 6, sides: 5 })
  b.ball(0.1, { at: [3.27, 1.72, 0], scale: [0.7, 1.2, 0.5], ...part, detail: 2 })
  b.tube([[3.27, 1.6, 0], [3.27, 1.45, 0], [3.33, 1.36, 0], [3.38, 1.44, 0]], 0.018, { ...part, steps: 12, sides: 6, caps: true })
  // The winch: two cheeks, the drum, a toothed wheel and its crank.
  for (const z of [-0.2, 0.2]) b.box(0.42, 0.62, 0.03, { at: [0.28, 0.75, z], ...part, edge: 0.01 })
  b.cylinder(0.11, 0.11, 0.38, { at: [0.36, 1.18, -0.19], turn: [Math.PI / 2, 0, 0], ...iron(PAINT.rust), sides: 20 })
  b.lathe([[0.001, 0], [0.27, 0], [0.27, 0.04], [0.22, 0.04], [0.21, 0.025], [0.05, 0.025], [0.05, 0.05], [0.001, 0.05]], { at: [0.36, 1.18, 0.23], turn: [Math.PI / 2, 0, 0], ...part, sides: 32, edge: 0.004 })
  b.tube([[0.2, 0.95, 0.24], [0.2, 0.95, 0.42], [0.2, 0.62, 0.44], [0.2, 0.62, 0.66]], 0.017, { ...part, steps: 16, sides: 7, caps: true })
  b.cylinder(0.028, 0.028, 0.2, { at: [0.2, 0.62, 0.48], turn: [Math.PI / 2, 0, 0], ...wood(PAINT.pine), sides: 10 })
}

// A pile in the water, from its foot at y = `low` to its head: rough, dark where the tide has it.
export function pile(b, x, z, low, high, { r = 0.15, lean = [0, 0], head = true, seed = 1 } = {}) {

  b.tube(Array.from({ length: 5 }, (_, step) => {
    const u = step / 4
    return [x + lean[0] * (1 - u), mix(low, high, u), z + lean[1] * (1 - u)]
  }), (u) => r * (1.08 - 0.14 * u), { steps: 4, sides: 8, color: seed % 2 ? "#6f6354" : "#7b6c58", is: "bark", size: 0.8, bump: 0.35, dark: 0.7, rough: 0.8, caps: true })
  if (head) b.lathe([[r * 0.97, 0], [r * 0.99, 0.02], [r * 0.9, 0.035], [0.001, 0.04]], { at: [x, high - 0.02, z], ...wood("#8d8069"), sides: 12 })
}

// Boards laid across two bearers along x from 0 to `long`: `wide` across, its top at y = 0. Some
// are newer than others and none is quite straight.
export function boards(b, long, wide, { seed = 1, plank = 0.2, bearers = 2 } = {}) {
  const random = seeded(seed)
  const count = Math.round(long / plank)
  for (let board = 0; board < count; board++) {
    const old = random()
    b.box(long / count - 0.014, 0.055, wide + between(random, -0.05, 0.05), { at: [((board + 0.5) / count) * long, -0.055 + between(random, -0.006, 0.006), between(random, -0.02, 0.02)], turn: between(random, -0.008, 0.008), ...wood(old < 0.08 ? "#93836a" : blend("#8a8378", "#70685c", random()), { rough: 0.84 }), edge: 0.007, grain: "z" })
  }
  for (let bearer = 0; bearer < bearers; bearer++) b.box(long, 0.22, 0.14, { at: [long / 2, -0.28, mix(-wide / 2 + 0.22, wide / 2 - 0.22, bearer / Math.max(1, bearers - 1))], ...wood(PAINT.weathered, { dark: 0.6 }), edge: 0.01 })
}

// A stone out of the breakwater, as it was blown from the hill: big flat faces, broken corners.
export function boulder(seed, { color = "#8f8d87", detail = 4, squash = [1.25, 0.86, 1] } = {}) {
  const random = seeded(seed)
  const cuts = Array.from({ length: 13 }, () => [new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), between(random, 0.62, 0.84)])
  const b = createBuilder()
  b.ball(1, { detail })
  const shape = b.geometry()
  const points = shape.attributes.position
  const at = new THREE.Vector3()
  for (let index = 0; index < points.count; index++) {
    at.fromBufferAttribute(points, index).normalize()
    let far = 1
    for (const [way, off] of cuts) far = Math.min(far, off / Math.max(0.05, at.dot(way)))
    far += 0.05 * (noise.layered(at.x * 2.6 + seed * 3 + at.y, at.z * 2.6 + at.y * 2, 3) - 0.5)
    points.setXYZ(index, at.x * far * squash[0], at.y * far * squash[1], at.z * far * squash[2])
  }
  const out = createBuilder()
  out.add(shape.deleteAttribute("aUv"), { flat: true, color, is: "rock", size: 0.7, bump: 0.6, dark: 0.68, light: 1.16, rough: 0.88 })
  return out.geometry()
}

// A stone the sea has rolled round.
export function pebble(detail) {
  const b = createBuilder()
  b.ball(1, { detail, scale: [1.2, 0.62, 0.94], color: "#85837b", is: "rock", size: 0.6, bump: 0.3, dark: 0.8, rough: 0.8 })
  return b.geometry()
}

// The lighthouse, on its own drum of stone: a white tower, a gallery, the lamp in its cage of glass.
export function lighthouse(b, lamp) {
  const white = { color: "#dddcd4", is: "plaster", rough: 0.6, dark: 0.86 }
  const dark = iron("#1d2426", { rough: 0.45 })
  const deck = lamp - 2.75
  const r = (y) => mix(2.75, 1.72, smoothstep(0, 1, (y / deck) ** 0.8) * 0.5 + 0.5 * (y / deck) ** 0.8)

  b.lathe([[4.1, 0.55], [4.62, 0.56], [4.62, 0.86], [0.01, 0.86]], { ...granite(PAINT.granite), sides: 44, edge: 0.04 })
  b.lathe([[3.35, 0.86], [3.35, 1.4], [0.01, 1.45]], { ...granite(PAINT.graniteWarm), sides: 44, edge: 0.05 })
  b.lathe([[r(0) + 0.22, 1.4], [r(0) + 0.2, 1.95], ...Array.from({ length: 15 }, (_, step) => { const y = mix(2.0, deck - 0.75, step / 14); return [r(y), y] }), [r(deck) + 0.16, deck - 0.62], [r(deck) + 0.2, deck - 0.4], [r(deck) + 0.7, deck - 0.12], [r(deck) + 0.78, deck], [0.01, deck]], { ...white, sides: 48 })
  // Its windows go up round it as the stair inside does.
  for (const [y, a] of [[4.6, 0.5], [7.6, -0.65], [10.4, -1.9], [12.9, 0.1]]) b.group({ at: [Math.sin(a) * (r(y) - 0.05), y, Math.cos(a) * (r(y) - 0.05)], turn: a }, () => {
    b.box(1.05, 1.5, 0.16, { at: [0, -0.18, 0], ...white, edge: 0.03 })
    b.group({ at: [0, 0, 0.09] }, () => windowOf(b, 0.52, 0.98, { panes: [2, 3], random: () => 0.2 }))
  })
  b.group({ at: [Math.sin(-0.35) * (r(2.2) + 0.12), 1.45, Math.cos(-0.35) * (r(2.2) + 0.12)], turn: -0.35 }, () => {
    b.box(1.7, 2.75, 0.5, { at: [0, 0, -0.1], ...white, edge: 0.04 })
    b.group({ at: [0, 0.02, 0.16] }, () => doorOf(b, 0.92, 2.0, { color: PAINT.oxblood }))
  })
  // The gallery's rail.
  const edge = r(deck) + 0.68
  for (let post = 0; post < 22; post++) {
    const a = (post / 22) * TAU
    b.tube([[Math.sin(a) * edge, deck, Math.cos(a) * edge], [Math.sin(a) * edge, deck + 1.02, Math.cos(a) * edge]], 0.022, { ...dark, steps: 2, sides: 5 })
  }
  for (const y of [0.35, 0.7, 1.02]) b.tube(Array.from({ length: 24 }, (_, step) => [Math.sin((step / 24) * TAU) * edge, deck + y, Math.cos((step / 24) * TAU) * edge]), y > 1 ? 0.032 : 0.018, { ...dark, closed: true, steps: 48, sides: 4 })
  // The lantern: a panelled wall, the panes between slanting bars, a dome with its vent and rod.
  const [foot, head] = [deck + 1.15, lamp + 1.45]
  b.lathe([[1.5, deck], [1.5, deck + 0.12], [1.38, deck + 0.16], [1.38, foot - 0.12], [1.5, foot - 0.06], [1.5, foot], [1.3, foot + 0.02], [0.01, foot + 0.02]], { ...dark, sides: 40, edge: 0.02 })
  const bars = 12
  for (let bar = 0; bar < bars; bar++) for (const way of [-1, 1]) {
    b.tube(Array.from({ length: 5 }, (_, step) => {
      const a = ((bar + (way * step) / 4) / bars) * TAU
      return [Math.sin(a) * 1.4, mix(foot, head, step / 4), Math.cos(a) * 1.4]
    }), 0.021, { ...dark, steps: 4, sides: 4 })
  }
  b.lathe([[1.62, head - 0.02], [1.66, head + 0.08], [1.5, head + 0.18], [1.28, head + 0.66], [0.8, head + 1.12], [0.34, head + 1.32], [0.3, head + 1.5], [0.4, head + 1.62], [0.3, head + 1.86], [0.05, head + 1.95], [0.03, head + 2.9], [0.001, head + 2.92]], { ...painted("#5d1c17", { rough: 0.42 }), sides: 40, edge: 0.02 })
  // The lens: rings of cut glass round the lamp, on its stand.
  b.lathe([[0.5, foot], [0.42, lamp - 0.85], [0.6, lamp - 0.78], [0.001, lamp - 0.76]], { color: PAINT.brass, is: "brushed", metal: 1, sides: 24, edge: 0.01 })
  for (let step = 0; step < 9; step++) {
    const y = mix(-0.68, 0.68, step / 8)
    b.lathe([[0.66 * Math.sqrt(1 - (y * 0.8) ** 2), lamp + y - 0.07], [0.74 * Math.sqrt(1 - (y * 0.8) ** 2), lamp + y], [0.66 * Math.sqrt(1 - (y * 0.8) ** 2), lamp + y + 0.07]], { color: "#8f8564", glow: 15, rough: 0.08, sides: 28 })
  }
}

// A rack where nets are hung to dry: poles across two trestles, and the net over them.
export function rack(b, { long = 4.2, high = 2.3, color = PAINT.teal, seed = 1 } = {}) {
  const random = seeded(seed)
  for (const x of [-long / 2, long / 2]) {
    for (const z of [-0.6, 0.6]) b.tube([[x, 0, z], [x, high, 0.06 * Math.sign(z)]], 0.045, { ...wood(PAINT.weathered), steps: 3, sides: 7, caps: true })
    b.tube([[x, high * 0.45, -0.36], [x, high * 0.45, 0.36]], 0.032, { ...wood(PAINT.weathered), steps: 2, sides: 6, caps: true })
  }
  b.tube([[-long / 2 - 0.3, high, 0], [0, high - 0.05, 0], [long / 2 + 0.3, high, 0]], 0.05, { ...wood(PAINT.weathered), steps: 8, sides: 8, caps: true })
  const net = (from, to, hang, side) => {
    const count = 22
    b.skin(Array.from({ length: 9 }, (_, row) => Array.from({ length: count + 1 }, (_, step) => {
      const [u, v] = [step / count, row / 8]
      const fold = Math.sin(u * 19 + seed) * 0.5 + Math.sin(u * 41 + seed * 2) * 0.3
      return [mix(from, to, u) + 0.05 * v * Math.sin(u * 23), high + 0.055 - 0.05 * (1 - (2 * u - 1) ** 2) - v * hang * (0.82 + 0.18 * Math.sin(u * 5 + seed)), side * (0.055 + v * (0.05 + 0.09 * fold + 0.06))]
    })), { fine: 1, flip: side > 0, thick: 0.012, color, is: "knit", size: 1.5, rough: 0.95, sheen: 0.1, dark: 0.4 })
  }
  net(-long * 0.44, long * 0.1, 1.5, 1)
  net(-long * 0.44, long * 0.1, 1.15, -1)
  net(long * 0.16, long * 0.45, 0.95 + 0.3 * random(), 1)
  net(long * 0.16, long * 0.45, 1.3, -1)
  b.tube(Array.from({ length: 12 }, (_, step) => [mix(-long * 0.44, long * 0.1, step / 11), high - 1.42 - 0.1 * Math.sin(step * 0.9 + seed), 0.22 + 0.05 * Math.sin(step * 2)]), 0.014, { ...rope(PAINT.manila), steps: 40, sides: 5 })
  for (let cork = 0; cork < 11; cork++) b.ball(0.06, { at: [mix(-long * 0.43, long * 0.09, cork / 10), high - 1.42 - 0.1 * Math.sin((cork + 0.5) * 0.9 + seed), 0.24], scale: [1.2, 0.8, 0.8], color: PAINT.cork, is: "clay", detail: 1 })
}

// A ladder down a wall that faces +z, from y = 0 to `drop` below it.
export function ladder(b, drop) {
  for (const x of [-0.21, 0.21]) b.box(0.05, drop + 0.1, 0.07, { at: [x, -drop, 0.09], color: "#6b5f50", is: "wood", rough: 0.75, edge: 0.008, grain: "y" })
  for (let y = 0.2; y < drop; y += 0.29) b.tube([[-0.21, -y, 0.1], [0.21, -y, 0.1]], 0.017, { ...iron(PAINT.rust), steps: 2, sides: 7 })
}

