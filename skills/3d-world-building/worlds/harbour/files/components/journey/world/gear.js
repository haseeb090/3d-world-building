// What a harbour leaves lying about: ropes, nets, creels, boxes, fenders, anchors. Each is built
// into the builder it is handed, standing on its own origin, and placed by a group round it.
import * as THREE from "three"
import { seeded } from "./build.js"
import { createNoise } from "./terrain.js"

export const TAU = Math.PI * 2
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const between = (random, low, high) => low + (high - low) * random()
const noise = createNoise(31)

// The colours that go through the whole place. Paint is what a boatyard sells: earth reds, ochre,
// sea blues, white gone a little grey.
export const PAINT = {
  oxblood: "#6e1d17", red: "#7c241b", ochre: "#a87428", mustard: "#b5842f", white: "#dcdedc", cream: "#cfcbbb", sea: "#1f4f66", deepsea: "#173a4c", green: "#2f5548", grey: "#7f8a8c", black: "#17191a",
  oak: "#75593f", pine: "#94754c", varnish: "#7d4a20", bare: "#8d7f6c", weathered: "#7d766b", tar: "#2a2521", deck: "#9a876c",
  iron: "#3a3632", rust: "#6e3f25", galvanised: "#8d9395", brass: "#b08b45",
  hemp: "#a08a62", manila: "#b59a68", tarred: "#4a3b2b", teal: "#1d5a58", netrust: "#6d3a20", cork: "#a4743f", canvas: "#6d3b26",
  granite: "#8b8a86", graniteWarm: "#969087", graniteDark: "#6a6b69", }
// A pane by day is dark and gives back the sky; the lamp behind it shows when the day goes.
export const GLASS = { color: "#100d08", glow: 90, metal: 0, rough: 0.06 }
export const wood = (color, more) => ({ color, is: "wood", rough: 0.72, bump: 0.8, dark: 0.7, light: 1.12, ...more })
export const painted = (color, more) => ({ color, is: "wood", rough: 0.5, bump: 0.45, dark: 0.9, light: 1.04, ...more })
export const iron = (color = PAINT.iron, more) => ({ color, is: "cast", metal: 0.25, rough: 0.68, ...more })
export const rope = (color = PAINT.hemp, more) => ({ color, is: "twill", size: 0.9, rough: 0.95, sides: 6, ...more })

// A squared timber run along points: `w` across, `h` the other way, its corners taken off. Level
// (a rail) unless it is given which way is across (a stem, a keel).
export function timber(b, points, w, h, options = {}, across) {
  const list = points.map((point) => new THREE.Vector3(...point))
  const e = Math.min(w, h) * 0.16
  const ring = [[w / 2, h / 2 - e], [w / 2 - e, h / 2], [e - w / 2, h / 2], [-w / 2, h / 2 - e], [-w / 2, e - h / 2], [e - w / 2, -h / 2], [w / 2 - e, -h / 2], [w / 2, e - h / 2]]
  const rows = list.map((point, index) => {
    const along = new THREE.Vector3().subVectors(list[Math.min(index + 1, list.length - 1)], list[Math.max(index - 1, 0)]).normalize()
    const over = across ? new THREE.Vector3(...across) : new THREE.Vector3(0, 1, 0).cross(along)
    over.addScaledVector(along, -over.dot(along)).normalize()
    const up = new THREE.Vector3().crossVectors(along, over)
    return ring.map(([a, c]) => point.clone().addScaledVector(over, a).addScaledVector(up, c).toArray())
  })
  b.skin(rows, { closed: true, caps: true, fine: 1, flat: true, ...options })
}

// A rope laid down in rings, its end run off.
export function coil(b, { radius = 0.3, thick = 0.018, layers = 3, turns = 4, color = PAINT.manila, seed = 1, tail = true } = {}) {
  const random = seeded(seed)
  const points = []
  for (let layer = 0; layer < layers; layer++) for (let step = 0; step < turns * 12; step++) {
    const run = step / (turns * 12)
    const inward = layer % 2 ? run : 1 - run
    const a = ((layer * turns + run * turns) * TAU) % TAU
    const r = radius * (0.52 + 0.48 * inward) + (random() - 0.5) * thick * 0.7
    points.push([Math.cos(a) * r, thick * (1 + layer * 1.75) + (random() - 0.5) * thick * 0.3, Math.sin(a) * r])
  }
  if (tail) {
    const [x, , z] = points[0]
    points.unshift([x * 2.3 + 0.2, thick, z * 1.6 + 0.5], [x * 1.9, thick, z * 1.5 + 0.35], [x * 1.35, thick, z * 1.2 + 0.2])
  }
  b.tube(points, thick, { ...rope(color), steps: Math.round(points.length * 1.1), sides: 4 })
}

// A net thrown down in a heap: the mound of it, the cords that lie over it, a line of corks.
export function heap(b, { w = 1.6, d = 1.2, h = 0.5, color = PAINT.teal, cord, corks = PAINT.cork, cords = 22, seed = 1 } = {}) {
  const random = seeded(seed)
  const top = (r, a) => {
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const lumps = noise.layered(x * 2.6 + seed * 7, z * 2.6 + seed * 3, 3)
    return [(x * w) / 2, h * Math.max(0, 1 - r ** 2.4) ** 0.75 * (0.45 + 1.1 * lumps), (z * d) / 2]
  }
  const rows = Array.from({ length: 9 }, (_, ring) => Array.from({ length: 22 }, (_, step) => top(Math.max(0.02, ring / 8), (step / 22) * TAU)))
  b.skin(rows, { closed: true, fine: 1, color, is: "knit", size: 1.4, rough: 0.95, sheen: 0.15, dark: 0.35 })
  const over = (r, a, lift) => {
    const [x, y, z] = top(r, a)
    return [x, y + lift, z]
  }
  for (let index = 0; index < cords; index++) {
    let [r, a] = [0.15 + 0.8 * random(), random() * TAU]
    let turn = random() * TAU
    const run = Array.from({ length: 9 }, () => {
      turn += (random() - 0.5) * 2.2
      r = clamp(r + Math.cos(turn) * 0.2, 0.05, 0.99)
      a += (Math.sin(turn) * 0.24) / Math.max(r, 0.25)
      return over(r, a, 0.012 + 0.02 * random())
    })
    b.tube(run, 0.0085, { ...rope(cord || color), light: 1.5, steps: 11, sides: 3 })
  }
  if (corks) {
    const line = Array.from({ length: 13 }, (_, step) => over(0.35 + 0.5 * Math.abs(Math.sin(step * 0.7 + seed)), 0.6 + step * 0.42 + seed, 0.045))
    b.tube(line, 0.011, { ...rope(PAINT.manila), steps: 44, sides: 4 })
    for (const [x, y, z] of line) b.lathe([[0.03, 0], [0.055, 0.012], [0.055, 0.036], [0.03, 0.048], [0.001, 0.048]], { at: [x, y - 0.01, z], turn: [random() * 3, random() * 3, random()], color: corks, is: "clay", rough: 0.9, sides: 9 })
  }
}

// A creel: a slatted floor, three hoops, and the net drawn over them.
export function creel(b, { color = PAINT.tarred, net = "#2f5e58" } = {}) {
  const [l, w, h] = [0.68, 0.46, 0.38]
  for (let slat = 0; slat < 5; slat++) b.box(l, 0.018, 0.055, { at: [0, 0.02, -w / 2 + 0.05 + slat * 0.09], ...wood(PAINT.weathered), edge: 0 })
  for (const x of [-l / 2 + 0.04, 0, l / 2 - 0.04]) b.box(0.05, 0.022, w, { at: [x, 0, 0], ...wood(PAINT.weathered), grain: "z", edge: 0 })
  const hoop = (x, grow = 0) => Array.from({ length: 9 }, (_, step) => {
    const a = Math.PI * (step / 8)
    return [x, 0.03 + Math.sin(a) ** 0.8 * (h + grow), Math.cos(a) * (w / 2 + grow)]
  })
  for (const x of [-l / 2 + 0.04, 0, l / 2 - 0.04]) b.tube(hoop(x), 0.011, { ...wood(color), steps: 12, sides: 4 })
  // The net: cords along it and slantwise over the hoops.
  for (let run = 1; run < 8; run++) {
    const a = Math.PI * (run / 8)
    b.tube([[-l / 2, 0.03 + Math.sin(a) ** 0.8 * h, (Math.cos(a) * w) / 2], [0, 0.018 + Math.sin(a) ** 0.8 * h, (Math.cos(a) * w) / 2], [l / 2, 0.03 + Math.sin(a) ** 0.8 * h, (Math.cos(a) * w) / 2]], 0.0042, { ...rope(net), steps: 4, sides: 3 })
  }
  for (let x = -l / 2 + 0.09; x < l / 2; x += 0.062) b.tube(hoop(x, -0.006), 0.004, { ...rope(net), steps: 9, sides: 3 })
}

// A fish box, nailed up from boards.
export function fishBox(b, { color = PAINT.weathered, l = 0.78, w = 0.46, h = 0.26, fill } = {}) {
  const board = { ...wood(color), edge: 0.003 }
  for (let slat = 0; slat < 4; slat++) b.box(l - 0.04, 0.014, w / 4 - 0.012, { at: [0, 0.02, -w / 2 + (slat + 0.5) * (w / 4)], ...board, edge: 0 })
  for (const y of [0.012, 0.1, 0.188]) {
    for (const side of [-1, 1]) b.box(l, 0.076, 0.014, { at: [0, y, side * (w / 2)], ...board })
    for (const end of [-1, 1]) b.box(0.016, 0.076, w - 0.014, { at: [end * (l / 2 - 0.012), y, 0], ...board, edge: 0, grain: "z" })
  }
  for (const end of [-1, 1]) for (const side of [-1, 1]) b.box(0.035, h, 0.035, { at: [end * (l / 2 - 0.035), 0.005, side * (w / 2 - 0.03)], ...board, edge: 0, grain: "y" })
  if (fill) b.box(l - 0.05, 0.02, w - 0.04, { at: [0, h - 0.07, 0], ...fill })
}

export function barrel(b, { color = PAINT.oak, h = 0.86, r = 0.3 } = {}) {
  const swell = (y) => r * (0.8 + 0.2 * Math.sin(Math.PI * clamp(y / h)) ** 0.8)
  for (let stave = 0; stave < 18; stave++) {
    const [from, to] = [stave, stave + 0.94].map((step) => (step / 18) * TAU)
    b.skin(Array.from({ length: 7 }, (_, row) => [from, to].map((a) => [Math.cos(a) * swell((row / 6) * h), (row / 6) * h, Math.sin(a) * swell((row / 6) * h)])), { fine: [1, 2], ...wood(color, { rough: 0.8 }) })
  }
  b.cylinder(r * 0.76, r * 0.76, 0.03, { at: [0, h - 0.07, 0], ...wood(color), sides: 24 })
  for (const y of [0.06, 0.24, h - 0.24, h - 0.06]) b.lathe([[swell(y) + 0.003, y - 0.022], [swell(y) + 0.008, y], [swell(y) + 0.003, y + 0.022]], { ...iron(PAINT.rust), sides: 28 })
}

// A ball of canvas and tar, or a glass one in a net, hung or lying.
export function float(b, r = 0.16, color = PAINT.mustard) {
  b.ball(r, { color, is: "leather", size: 2, rough: 0.55, detail: 3 })
  b.cylinder(0.03, 0.045, 0.07, { at: [0, r * 0.93, 0], color: PAINT.black, is: "rubber", sides: 10 })
}

// A rope fender: a plait of old rope, thick as an arm, on its lanyard. It hangs from its origin.
export function fender(b, { drop = 0.5, long = 0.5, r = 0.085, color = PAINT.hemp } = {}) {
  b.tube([[0, 0, 0], [0, -drop / 2, 0], [0, -drop, 0]], 0.012, { ...rope(PAINT.manila), steps: 4, sides: 5 })
  const bumps = 12
  b.lathe([[0.001, -drop - long], ...Array.from({ length: bumps * 2 + 1 }, (_, step) => {
    const u = step / (bumps * 2)
    return [r * (0.55 + 0.45 * Math.sin(Math.PI * (0.12 + 0.76 * u)) ** 0.6) * (step % 2 ? 1 : 0.84), -drop - long + u * long]
  }), [0.001, -drop]], { ...rope(color, { size: 1.6 }), sides: 10 })
}

export function lifebuoy(b, { r = 0.3, white = PAINT.white, band = PAINT.red } = {}) {
  const ring = Array.from({ length: 16 }, (_, step) => [Math.cos((step / 16) * TAU) * r, Math.sin((step / 16) * TAU) * r, 0])
  b.tube(ring, 0.062, { closed: true, color: white, is: "leather", size: 2, rough: 0.6, bump: 0.5, steps: 36, sides: 9 })
  for (let quarter = 0; quarter < 4; quarter++) b.tube(Array.from({ length: 5 }, (_, step) => {
    const a = (quarter / 4) * TAU + 0.6 + step * 0.09
    return [Math.cos(a) * r, Math.sin(a) * r, 0]
  }), 0.066, { color: band, is: "leather", size: 2, rough: 0.6, steps: 5, sides: 9 })
  b.tube(Array.from({ length: 33 }, (_, step) => {
    const a = (step / 32) * TAU
    return [Math.cos(a) * (r + 0.07 + 0.03 * Math.sin(a * 4) ** 2), Math.sin(a) * (r + 0.07 + 0.03 * Math.sin(a * 4) ** 2), 0]
  }), 0.008, { ...rope(PAINT.manila), steps: 48, sides: 3 })
}

export function anchor(b, { long = 0.9, color = PAINT.iron } = {}) {
  const part = iron(color)
  b.tube([[0, 0.03, 0], [0, 0.035, long]], (u) => 0.022 - 0.006 * u, { ...part, sides: 8, caps: true })
  b.tube(Array.from({ length: 9 }, (_, step) => {
    const a = -1.05 + (step / 8) * 2.1
    return [Math.sin(a) * long * 0.42, 0.03, 0.42 * long - Math.cos(a) * long * 0.42]
  }), (u) => 0.012 + 0.016 * Math.sin(Math.PI * u), { ...part, sides: 8, caps: true })
  for (const side of [-1, 1]) b.box(0.11, 0.012, 0.13, { at: [side * long * 0.35, 0.03, long * 0.2], turn: [0, side * 0.7, side * 0.25], ...part, edge: 0.004 })
  b.tube([[-long * 0.38, 0.05, long * 0.86], [long * 0.38, 0.05, long * 0.86]], 0.013, { ...part, sides: 8, caps: true })
  b.tube(Array.from({ length: 10 }, (_, step) => [Math.cos((step / 10) * TAU) * 0.055, 0.035, long + 0.05 + Math.sin((step / 10) * TAU) * 0.055]), 0.01, { ...part, closed: true, steps: 20, sides: 6 })
}

// A ship's lamp: a brass cage round a glass, lit when the day goes.
export function lantern(b, { h = 0.3, glow = 26 } = {}) {
  const brass = { color: PAINT.brass, is: "brushed", metal: 1, rough: 0.4 }
  b.lathe([[0.001, 0], [h * 0.34, 0], [h * 0.36, h * 0.1], [h * 0.26, h * 0.16], [0.001, h * 0.16]], { ...brass, sides: 12 })
  b.lathe([[h * 0.24, h * 0.16], [h * 0.3, h * 0.4], [h * 0.24, h * 0.66]], { color: "#40300f", glow, rough: 0.12, sides: 12 })
  for (let bar = 0; bar < 5; bar++) {
    const a = (bar / 5) * TAU
    b.tube([[Math.cos(a) * h * 0.27, h * 0.15, Math.sin(a) * h * 0.27], [Math.cos(a) * h * 0.35, h * 0.4, Math.sin(a) * h * 0.35], [Math.cos(a) * h * 0.27, h * 0.66, Math.sin(a) * h * 0.27]], h * 0.018, { ...brass, steps: 4, sides: 4 })
  }
  b.lathe([[h * 0.32, h * 0.66], [h * 0.3, h * 0.72], [h * 0.14, h * 0.84], [h * 0.14, h * 0.94], [h * 0.001, h]], { ...brass, sides: 12 })
}
