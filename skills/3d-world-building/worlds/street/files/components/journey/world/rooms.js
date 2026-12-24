// The rooms behind the shop windows, each small enough to take in at a look and full enough to want
// a second one. They are built like the fronts (fronts.js): x along the street, y up, and the
// room going back from the window toward -z.
import * as THREE from "three"
import { seeded } from "./build.js"

const DEEP = 3.7
const pick = (random, list) => list[Math.floor(random() * list.length)]

// Floor, ceiling and three walls. The far wall and the back one are what a visitor walking down
// the street sees.
function shell(b, wide, { wall, back = wall, floor, over = "#8c8574", dado }) {
  b.box(wide, 0.12, DEEP, { at: [wide / 2, -0.01, -0.3 - DEEP / 2], ...floor })
  b.box(wide, 0.16, DEEP, { at: [wide / 2, 3.02, -0.2 - DEEP / 2], is: "plaster", color: over })
  b.box(wide, 3.1, 0.16, { at: [wide / 2, 0, -0.3 - DEEP], ...back })
  for (const x of [0.17, wide - 0.17]) b.box(0.16, 3.1, DEEP + 0.2, { at: [x, 0, -0.2 - DEEP / 2], ...wall })
  if (dado) {
    b.box(wide - 0.5, 0.95, 0.03, { at: [wide / 2, 0.1, -0.2 - DEEP], ...dado })
    b.box(wide - 0.5, 0.06, 0.06, { at: [wide / 2, 1.05, -0.19 - DEEP], ...dado })
  }
}

// A lamp on its cord. `shade` is its outline, [radius, height] from the bottom rim up.
const SHADES = {
  cone: [[0.2, 0], [0.17, 0.05], [0.06, 0.16], [0.03, 0.2], [0.03, 0.24]],
  dome: [[0.19, 0], [0.185, 0.05], [0.15, 0.12], [0.09, 0.165], [0.03, 0.18], [0.03, 0.22]],
  dish: [[0.27, 0], [0.26, 0.015], [0.1, 0.06], [0.05, 0.1], [0.045, 0.19]],
  bell: [[0.15, 0], [0.13, 0.03], [0.1, 0.11], [0.085, 0.17], [0.05, 0.22], [0.025, 0.24]],
  drum: [[0.2, 0], [0.19, 0.2], [0.185, 0.22]],
}
export function pendant(b, { at: [x, y, z], shade = "cone", color = "#1d4a45", size = 1, bulb = "#ffd089", glow = 7, lining, through = 0, top = 3.02, sides = 16 }) {
  const metal = { is: "polished", color: "#b28a45" }
  b.cylinder(0.005, 0.005, top - y - 0.2 * size, { at: [x, y + 0.2 * size, z], sides: 5, color: "#15110d" })
  b.group({ at: [x, y, z], scale: size }, () => {
    if (shade === "globe") {
      b.ball(0.13, { at: [0, 0.02, 0], detail: 3, color: bulb, glow: glow * 0.3, rough: 0.2 })
      b.cylinder(0.035, 0.05, 0.06, { at: [0, 0.14, 0], ...metal })
      return
    }
    const outline = SHADES[shade]
    b.lathe([...outline, ...[...outline].reverse().map(([r, up]) => [Math.max(0.012, r - 0.006), up - 0.004]), outline[0]], through ? { sides, color, rough: 0.6, through, glow: through } : { sides, is: "painted", color, rough: 0.3 })
    if (lining) b.lathe(outline.map(([r, up]) => [Math.max(0.01, r - 0.009), up + 0.002]).reverse(), { sides, color: lining, rough: 0.5, glow: 0.8 })
    b.ball(0.036, { at: [0, 0.045, 0], detail: 1, color: bulb, glow })
    b.cylinder(0.02, 0.024, 0.05, { at: [0, outline[outline.length - 1][1], 0], ...metal })
  })
}

// ---------------------------------------------------------------- bread
const CRUST = [["#b0702c", "#ecc078"], ["#a0601f", "#e2ab58"], ["#bd8238", "#f3d595"], ["#8d5218", "#d09a48"]]
function loaf(b, random, at, turn = 0) {
  const [low, high] = pick(random, CRUST)
  const kind = random()
  const floury = (tall) => (x, y) => (y > tall * 0.72 ? high : low)
  if (kind < 0.45) {
    const size = 0.2 + random() * 0.07
    b.cushion(size, 0.13, size, { at, turn, puff: 0.75, sides: 11, rough: 0.7, paint: floury(0.13) })
    for (const way of [0.6, -0.95]) b.box(size * 0.6, 0.012, 0.014, { at: [at[0], at[1] + 0.121, at[2]], turn: turn + way, edge: 0, color: "#fbe6b4" })
  } else if (kind < 0.8) {
    b.cushion(0.14, 0.11, 0.3, { at, turn, puff: 0.55, sides: 11, rough: 0.7, paint: floury(0.11) })
    b.group({ at, turn }, () => { for (const z of [-0.08, 0, 0.08]) b.box(0.09, 0.012, 0.018, { at: [0, 0.1, z], turn: 0.7, edge: 0, color: "#fbe6b4" }) })
  } else b.cushion(0.12, 0.16, 0.24, { at, turn, puff: 0.25, sides: 11, rough: 0.7, paint: floury(0.16) })
}
const stick = (b, random, at, turn) => {
  const [low, high] = pick(random, [["#97732a", "#dcb860"], ["#836020", "#c9a24a"]])
  b.group({ at, turn }, () => {
    b.cushion(0.075, 0.6, 0.07, { puff: 0.35, sides: 8, rough: 0.7, color: low })
    for (let cut = 0; cut < 5; cut++) b.box(0.05, 0.05, 0.01, { at: [0, 0.1 + cut * 0.095, 0.031], turn: [0, 0, 0.7], edge: 0, color: high })
  })
}
function basket(b, { at, w, d, h = 0.16, color = "#b88a4a" }) {
  const rows = [0, 0.25, 0.5, 0.75, 1].map((up) => Array.from({ length: 20 }, (_, step) => {
    const a = (step / 20) * Math.PI * 2
    const out = 0.84 + 0.16 * up
    const square = (value) => Math.sign(value) * Math.abs(value) ** 0.6
    return [(square(Math.cos(a)) * w * out) / 2, up * h, (square(Math.sin(a)) * d * out) / 2]
  }))
  b.skin(rows, { at, closed: true, fine: 1, thick: 0.012, is: "knit", size: 0.7, color, rough: 0.8, sheen: 0 })
  const rim = rows[4].map(([x, y, z]) => [x, y, z])
  b.tube(rim, 0.013, { at, closed: true, steps: 40, sides: 6, color, is: "linen", sheen: 0, rough: 0.8 })
}
function bread(b, { wide, windows }) {
  const random = seeded(11)
  shell(b, wide, { wall: { is: "plaster", color: "#cdb98c" }, floor: { is: "tiles", color: "#a9a18c", with: "#5b564b", size: 1.6 }, dado: { is: "tiles", color: "#2f6f66", with: "#9db0a4", size: 0.55 } })
  const oak = { is: "wood", color: "#8a5e32", rough: 0.45 }
  const back = -0.2 - DEEP
  // Shelves to the ceiling, filled this morning.
  for (const x of [0.42, wide * 0.36, wide * 0.64, wide - 0.42]) b.box(0.05, 1.7, 0.36, { at: [x, 1.2, back + 0.2], ...oak })
  for (const y of [1.2, 1.62, 2.04, 2.46]) {
    b.box(wide - 0.8, 0.035, 0.38, { at: [wide / 2, y, back + 0.2], ...oak })
    for (let x = 0.62; x < wide - 0.55; x += 0.27 + random() * 0.05) if (random() < 0.88 && Math.abs(x - wide * 0.36) > 0.14 && Math.abs(x - wide * 0.64) > 0.14) loaf(b, random, [x, y + 0.035, back + 0.2 + random() * 0.04], random() * 0.6 - 0.3)
  }
  // And up the far wall, for whoever comes down the street.
  b.group({ at: [wide - 0.24, 0, 0], turn: -Math.PI / 2 }, () => {
    for (const x of [-3.2, -1.95, -1.05]) b.box(0.05, 2.45, 0.34, { at: [x, 0.4, 0.17], ...oak })
    for (const y of [0.55, 0.98, 1.41, 1.84, 2.27, 2.7]) {
      b.box(2.2, 0.035, 0.36, { at: [-2.12, y, 0.18], ...oak })
      if (y < 2.6) for (let x = -3.02; x < -1.15; x += 0.27 + random() * 0.05) if (Math.abs(x + 1.95) > 0.13) loaf(b, random, [x, y + 0.035, 0.19 + random() * 0.03], random() * 0.6 - 0.3)
    }
  })
  // The counter, its glass case and the scales.
  const [from, to] = [2.0, wide - 0.55]
  b.box(to - from, 0.95, 0.6, { at: [(from + to) / 2, 0.1, -2.35], is: "painted", color: "#1f4d48", rough: 0.3 })
  for (let panel = 0; panel < 5; panel++) b.box((to - from) / 5 - 0.12, 0.66, 0.02, { at: [from + ((panel + 0.5) * (to - from)) / 5, 0.24, -2.04], is: "painted", color: "#2a625b", edge: 0.008 })
  b.box(to - from + 0.12, 0.05, 0.74, { at: [(from + to) / 2, 1.05, -2.33], is: "marble", color: "#d9d4c6", with: "#6f7672", edge: 0.012 })
  for (let at = 0; at < 9; at++) loaf(b, random, [from + 0.25 + at * 0.16, 1.1, -2.42 + (at % 2) * 0.2], random() * 3)
  basket(b, { at: [to - 0.5, 1.1, -2.35], w: 0.44, d: 0.34, h: 0.3 })
  for (let at = 0; at < 8; at++) stick(b, random, [to - 0.64 + (at % 4) * 0.09, 1.12, -2.42 + Math.floor(at / 4) * 0.12], [(random() - 0.4) * 0.3, random() * 3, (random() - 0.5) * 0.36])
  // The window: baskets of rolls, long loaves standing up, rounds on a stand.
  for (const [a, z] of windows) {
    const y = 0.605
    const w = z - a
    if (w > 1.5) {
      for (let place = 0; place < 4; place++) {
        const x = a + 0.42 + (place * (w - 0.84)) / 3
        if (place % 2) {
          basket(b, { at: [x, y, -0.4], w: 0.62, d: 0.46, h: 0.15 })
          for (let roll = 0; roll < 11; roll++) b.cushion(0.125, 0.085, 0.115, { at: [x - 0.2 + (roll % 4) * 0.13 + random() * 0.02, y + 0.08 + Math.floor(roll / 7) * 0.06, -0.52 + (Math.floor(roll / 4) % 3) * 0.12], turn: random() * 3, puff: 0.8, sides: 12, rough: 0.6, paint: (px, py) => (py > 0.05 ? "#edbd6c" : "#b0702a") })
        } else {
          basket(b, { at: [x, y, -0.42], w: 0.4, d: 0.36, h: 0.34 })
          for (let at = 0; at < 9; at++) stick(b, random, [x - 0.12 + (at % 3) * 0.11, y + 0.03, -0.52 + Math.floor(at / 3) * 0.1], [(random() - 0.3) * 0.3, random() * 3, (random() - 0.5) * 0.4])
        }
      }
      b.lathe([[0.001, 0], [0.11, 0], [0.1, 0.02], [0.025, 0.04], [0.02, 0.2], [0.05, 0.23], [0.19, 0.24], [0.2, 0.255], [0.001, 0.25]], { at: [a + w * 0.5, y, -0.38], edge: 0.004, is: "polished", color: "#c1994f" })
      for (let at = 0; at < 5; at++) b.cushion(0.13, 0.09, 0.13, { at: [a + w * 0.5 + 0.1 * Math.cos(at * 1.257), y + 0.25, -0.38 + 0.1 * Math.sin(at * 1.257)], puff: 0.8, sides: 12, rough: 0.5, paint: (px, py) => (py > 0.045 ? "#f0c678" : "#b87a30") })
      b.cushion(0.14, 0.1, 0.14, { at: [a + w * 0.5, y + 0.33, -0.38], puff: 0.8, sides: 12, rough: 0.5, paint: (px, py) => (py > 0.045 ? "#f0c678" : "#b87a30") })
    }
  }
  for (const x of [wide * 0.28, wide * 0.55, wide * 0.82]) pendant(b, { at: [x, 2.12, -1.5], shade: "dome", color: "#d8d2bf", lining: "#ffd490", size: 1.25 })
}

// ---------------------------------------------------------------- books
const SPINES = ["#7a2f22", "#2d4a3e", "#24384c", "#8a6a34", "#5a2a24", "#b79a62", "#3b3a35", "#1f5a55", "#c8b68d", "#6b4a2a", "#94702e", "#41566a", "#a4542a", "#d3c7a6"]
const QUIET = SPINES.filter((color) => !["#7a2f22", "#5a2a24", "#a4542a"].includes(color)) // close to a lamp a red goes to pink
// A shelf's worth of books, some leaning, with a gap here and there.
function shelfOf(b, random, { from, to, y, z, turn = 0, high = 0.3, lamp = [99, 99] }) {
  b.group({ at: [0, y, z], turn }, () => {
    let x = from
    while (x < to - 0.06) {
      const colours = Math.hypot(x - lamp[0], y + high / 2 - lamp[1]) < 1.15 ? QUIET : SPINES
      const roll = random()
      if (roll < 0.04) { x += 0.1 + random() * 0.12; continue }
      if (roll < 0.1) {
        for (let flat = 0; flat < 3; flat++) b.box(0.22, 0.035 + random() * 0.015, 0.16, { at: [x + 0.13, flat * 0.045, 0.02], edge: 0, color: pick(random, colours), rough: 0.55 })
        x += 0.27
        continue
      }
      const thick = 0.018 + random() * 0.036
      const tall = high * (0.62 + random() * 0.3)
      const deep = 0.15 + random() * 0.05
      const color = pick(random, colours)
      const lean = roll > 0.95 ? 0.16 : 0
      b.box(thick, tall, deep, { at: [x + thick / 2 + lean * tall * 0.5, 0, 0], turn: [0, 0, lean], edge: 0, color, rough: 0.5 })
      if (random() < 0.45) b.box(thick * 1.02, 0.012, 0.004, { at: [x + thick / 2 + lean * tall * 0.5, tall * 0.74, deep / 2 + 0.001], edge: 0, color: "#c9a350", rough: 0.35, metal: 0.8 })
      x += thick + 0.002 + lean * tall
    }
  })
}
function bookcase(b, random, { from, to, z, turn = 0, rows = 7, high = 2.85, lamp }) {
  const oak = { is: "wood", color: "#5d3b21", rough: 0.4 }
  b.group({ turn }, () => {
    const each = high / rows
    for (let row = 0; row <= rows; row++) b.box(to - from, 0.03, 0.27, { at: [(from + to) / 2, 0.12 + row * each, z], ...oak })
    const bays = Math.max(1, Math.round((to - from) / 1.05))
    for (let bay = 0; bay <= bays; bay++) b.box(0.045, high, 0.28, { at: [from + (bay * (to - from)) / bays, 0.12, z], ...oak })
    for (let bay = 0; bay < bays; bay++) for (let row = 0; row < rows; row++) shelfOf(b, random, { from: from + (bay * (to - from)) / bays + 0.035, to: from + ((bay + 1) * (to - from)) / bays - 0.025, y: 0.15 + row * each, z: z + 0.02, high: each, lamp })
    b.box(to - from + 0.08, 0.1, 0.33, { at: [(from + to) / 2, high + 0.12, z], ...oak, edge: 0.02 })
  })
}
function openBook(b, { at, turn = 0, tilt = 0, size = 1, color }) {
  b.group({ at, turn: [tilt, turn, 0], scale: size }, () => {
    b.box(0.31, 0.008, 0.21, { color, edge: 0, rough: 0.6 })
    for (const side of [-1, 1]) b.skin([-0.1, 0.1].map((z) => [0, 0.02, 0.05, 0.1, 0.15].map((x, step) => [side * x, 0.01 + [0, 0.018, 0.024, 0.018, 0.006][step], z])), { fine: [1, 2], flip: side < 0, is: "paper", color: "#e6dabd" })
  })
}
function books(b, { wide, windows }) {
  const random = seeded(23)
  shell(b, wide, { wall: { is: "plaster", color: "#3f5a4e" }, floor: { is: "planks", color: "#7a5230", rough: 0.4 }, over: "#646a49" })
  const back = -0.2 - DEEP
  bookcase(b, random, { from: 0.32, to: wide - 0.32, z: back + 0.16, lamp: [wide * 0.62, 2.3] })
  // Along the far wall too, for whoever comes down the street.
  b.group({ at: [wide - 0.24, 0, 0] }, () => bookcase(b, random, { from: 0.25 - DEEP, to: -0.55, z: 0.16, turn: -Math.PI / 2 }))
  // The ladder, on its rail.
  const pine = { is: "wood", color: "#a87840", rough: 0.4 }
  const foot = back + 1.05
  b.cylinder(0.014, 0.014, wide - 0.9, { at: [0.45, 2.5, back + 0.36], turn: [0, 0, -Math.PI / 2], is: "polished", color: "#b38d49" })
  b.group({ at: [wide * 0.42, 0.11, foot], turn: [-0.27, 0, 0] }, () => {
    for (const x of [-0.21, 0.21]) b.box(0.045, 2.62, 0.028, { at: [x, 0, 0], ...pine })
    for (let rung = 0; rung < 9; rung++) b.cylinder(0.014, 0.014, 0.42, { at: [-0.21, 0.24 + rung * 0.27, 0], turn: [0, 0, -Math.PI / 2], ...pine })
    for (const x of [-0.21, 0.21]) b.round(0.045, 0.022, { at: [x + 0.03, 0.02, 0.01], turn: [0, 0, Math.PI / 2], is: "rubber", color: "#17191a", sides: 18 })
  })
  // A table of new arrivals under a green lamp.
  const table = [wide * 0.62, -1.75]
  b.box(1.5, 0.045, 0.8, { at: [table[0], 0.84, table[1]], is: "wood", color: "#6f4526", rough: 0.35, edge: 0.012 })
  for (const x of [-0.66, 0.66]) for (const z of [-0.32, 0.32]) b.lathe([[0.022, 0], [0.034, 0.1], [0.026, 0.2], [0.036, 0.45], [0.028, 0.6], [0.04, 0.73]], { at: [table[0] + x, 0.11, table[1] + z], sides: 12, is: "wood", color: "#6f4526" })
  for (let pile = 0; pile < 6; pile++) {
    const x = table[0] - 0.6 + (pile % 3) * 0.3
    const z = table[1] - 0.16 + Math.floor(pile / 3) * 0.3
    let y = 0.885
    for (let book = 0; book < 2 + random() * 5; book++) {
      const thick = 0.025 + random() * 0.03
      b.box(0.16 + random() * 0.05, thick, 0.22, { at: [x, y, z], turn: (random() - 0.5) * 0.5, edge: 0.002, color: pick(random, SPINES), rough: 0.5 })
      y += thick
    }
  }
  const brass = { is: "polished", color: "#b98f45" }
  b.group({ at: [table[0] + 0.5, 0.885, table[1] - 0.05] }, () => {
    b.lathe([[0.001, 0], [0.095, 0], [0.1, 0.012], [0.06, 0.03], [0.014, 0.045], [0.012, 0.34], [0.001, 0.35]], { ...brass, edge: 0.004 })
    b.skin([-0.17, -0.12, 0.12, 0.17].map((x, end) => Array.from({ length: 9 }, (_, step) => { const a = (step / 8) * Math.PI; const r = end % 3 ? 0.085 : 0.078; return [x, 0.33 + Math.sin(a) * r * 0.75, Math.cos(a) * r] })), { fine: [1, 2], thick: 0.004, color: "#128a62", glow: 0.9, rough: 0.1 })
    b.cylinder(0.02, 0.02, 0.24, { at: [-0.12, 0.35, 0], turn: [0, 0, -Math.PI / 2], color: "#ffdf9f", glow: 7 })
  })
  // The window: open books on stands, and a few piles.
  for (const [a, z] of windows) {
    if (z - a < 1.2) continue
    const y = 0.605
    const count = Math.floor((z - a) / 0.42)
    for (let place = 0; place < count; place++) {
      const x = a + 0.24 + (place * (z - a - 0.48)) / Math.max(1, count - 1)
      const kind = (place * 7) % 5
      if (kind < 2) openBook(b, { at: [x, y + 0.1, -0.42], tilt: 0.95, color: pick(random, SPINES), size: 1.1, turn: (random() - 0.5) * 0.4 })
      else if (kind < 4) b.group({ at: [x, y, -0.4], turn: [-0.24, (random() - 0.5) * 0.5, 0] }, () => {
        const color = pick(random, SPINES)
        b.box(0.21, 0.3, 0.032, { color, edge: 0.003, rough: 0.45 })
        b.box(0.14, 0.012, 0.002, { at: [0, 0.22, 0.017], color: "#d6b566", edge: 0, metal: 0.8, rough: 0.3 })
        b.box(0.1, 0.09, 0.002, { at: [0, 0.09, 0.017], color: "#d6b566", edge: 0, metal: 0.8, rough: 0.3 })
      })
      else {
        let up = y
        for (let book = 0; book < 5; book++) {
          const thick = 0.028 + random() * 0.022
          b.box(0.17 + random() * 0.05, thick, 0.23, { at: [x, up, -0.4], turn: (random() - 0.5) * 0.6, edge: 0.002, color: pick(random, SPINES), rough: 0.5 })
          up += thick
        }
      }
    }
  }
  b.slab(2.6, 1.7, { at: [wide * 0.45, 0.115, -1.9], is: "carpet", color: "#7d3224" })
  for (const x of [wide * 0.3, wide * 0.74]) pendant(b, { at: [x, 2.25, -1.55], shade: "globe", size: 1.15, bulb: "#ffd592", glow: 8 })
}

// ---------------------------------------------------------------- flowers
// The vases, the stands and the bench. What stands in them is made in blooms.js and set down by
// world.js: gives back where, as { at, kind, across }.
const TIN = { is: "brushed", color: "#9aa4a2", rough: 0.4 }
const GLAZES = [TIN, { color: "#17605a", rough: 0.14 }, TIN, { color: "#d3cbb0", rough: 0.2 }, { color: "#24414e", rough: 0.14 }]
export function vase(b, [x, y, z], r, h, look = 0) {
  const body = look % 5 === 0 || look % 5 === 2
    ? [[0.001, 0.01], [r * 0.74, 0], [r, h], [r + 0.008, h + 0.006], [r - 0.005, h + 0.003], [r * 0.7, h * 0.55], [0.001, h * 0.55]]
    : [[0.001, 0], [r * 0.62, 0], [r * 0.98, h * 0.36], [r, h * 0.52], [r * 0.74, h * 0.9], [r * 0.82, h], [r * 0.76, h], [r * 0.66, h * 0.88], [0.001, h * 0.7]]
  b.lathe(body, { at: [x, y, z], sides: 14, ...GLAZES[look % 5] })
}
function flowers(b, { wide, windows }) {
  shell(b, wide, { wall: { is: "tiles", color: "#3f7d6c", with: "#1c3f38", size: 0.8, rough: 0.2 }, floor: { is: "tiles", color: "#59645f", with: "#22302c", size: 1.5 }, over: "#8fa394" })
  const oak = { is: "wood", color: "#7d5a35", rough: 0.5 }
  const back = -0.2 - DEEP
  const places = []
  const stand = (kind, [x, y, z], r, h, look) => {
    vase(b, [x, y, z], r, h, look)
    places.push({ at: [x, y + h * 0.82, z], kind, across: r * 2.6 })
  }
  // Colour by colour along the shop: white and grey-green, blue, yellow, amber, white again.
  const along = (list, x) => list[Math.min(list.length - 1, Math.floor(((x - 0.4) / (wide - 0.8)) * list.length))]
  const LOW = ["puffs", "creams", "blues", "puffs", "creams", "ambers", "ambers", "creams", "puffs"]
  const HIGH = ["rounds", "whites", "spires", "spires", "yellows", "suns", "sprays", "rounds", "whites"]
  // Three steps up the back wall.
  for (let step = 0; step < 3; step++) {
    const [y, z] = [0.4 + step * 0.52, back + 1.15 - step * 0.42]
    b.box(wide - 1.2, 0.045, 0.42, { at: [wide / 2, y, z], ...oak })
    for (const x of [0.75, wide / 2, wide - 0.75]) b.box(0.06, y - 0.1, 0.06, { at: [x, 0.1, z], ...oak })
    for (let x = 0.9, place = step; x < wide - 0.75; x += 0.5, place++) stand(along(step === 1 ? LOW : HIGH, x), [x, y + 0.045, z], 0.12, 0.24, place * 2)
  }
  // In the window: low bowls to the front, what is tall behind them, ferns hung over it all.
  for (const [a, z] of windows) {
    if (z - a < 1.2) continue
    for (let x = a + 0.3, place = 0; x < z - 0.15; x += 0.47, place++) {
      stand(along(LOW, x), [x, 0.605, -0.24], 0.115, 0.15, place + 1)
      stand(along(HIGH, x + 0.2), [x + 0.2, 0.605, -0.6], 0.12, 0.27, place + 3)
    }
    for (const u of [0.16, 0.5, 0.84]) {
      const [x, y] = [a + (z - a) * u, 2.02 + 0.12 * Math.sin(u * 9)]
      b.lathe([[0.001, -0.13], [0.09, -0.1], [0.15, -0.02], [0.16, 0.02], [0.001, 0.02]], { at: [x, y, -0.62], sides: 14, is: "moss", color: "#4a5f34" })
      for (let chain = 0; chain < 3; chain++) b.tube([[x + Math.cos(chain * 2.094) * 0.155, y + 0.02, -0.62 + Math.sin(chain * 2.094) * 0.155], [x, y + 0.5, -0.62]], 0.003, { steps: 1, sides: 3, color: "#8f8a6a", metal: 1, rough: 0.4 })
      b.cylinder(0.003, 0.003, 2.52 - y, { at: [x, y + 0.5, -0.62], sides: 4, color: "#8f8a6a", metal: 1, rough: 0.4 })
      places.push({ at: [x, y + 0.02, -0.62], kind: "baskets", across: 0.36 })
    }
  }
  // Something tall in a pot by the far wall.
  vase(b, [wide - 0.75, 0.11, -1.5], 0.22, 0.4, 3)
  places.push({ at: [wide - 0.75, 0.38, -1.5], kind: "fig", across: 0.36 })
  // The bench where they are tied: a roll of paper, twine.
  b.box(1.5, 0.06, 0.62, { at: [wide * 0.5, 0.92, -1.75], ...oak, edge: 0.012 })
  for (const x of [-0.65, 0.65]) b.box(0.08, 0.82, 0.5, { at: [wide * 0.5 + x, 0.1, -1.75], ...oak })
  b.cylinder(0.055, 0.055, 0.7, { at: [wide * 0.5 - 0.35, 1.05, -1.92], turn: [0, 0, -Math.PI / 2], is: "paper", color: "#b98f58" })
  b.round(0.05, 0.08, { at: [wide * 0.5 + 0.5, 0.98, -1.65], is: "linen", color: "#c5b083", sides: 16 })
  for (const x of [wide * 0.3, wide * 0.68]) pendant(b, { at: [x, 2.28, -1.6], shade: "dish", color: "#e2e2d2", lining: "#fff0c6", bulb: "#fff3d0", size: 1.2 })
  return places
}

// ---------------------------------------------------------------- lamps
function lamps(b, { wide, windows }) {
  const random = seeded(37)
  // Dark walls, so that every shade is seen against them.
  shell(b, wide, { wall: { is: "painted", color: "#0d3638", rough: 0.7 }, floor: { is: "planks", color: "#5e3f26", rough: 0.34 }, over: "#0f2c2e" })
  const back = -0.2 - DEEP
  const kinds = [
    { shade: "globe", bulb: "#ffdf9c", size: 1.1, glow: 5 },
    { shade: "drum", color: "#ad9a2a", through: 0.42 },
    { shade: "cone", color: "#17605a", lining: "#ffd98a", size: 1.1 },
    { shade: "bell", color: "#157f72", through: 0.6, size: 1.2 },
    { shade: "dome", color: "#a87f22", lining: "#ffd98a" },
    { shade: "globe", bulb: "#ffeec6", size: 0.72, glow: 6 },
    { shade: "dish", color: "#e6e0c8", lining: "#ffe6ae" },
    { shade: "bell", color: "#a89824", through: 0.46, size: 1.1 },
  ]
  // A ceiling hung with them, no two neighbours alike and none at the height of the next.
  let hung = 0
  for (let row = 0; row < 4; row++) for (let place = 0; place < 7; place++) {
    const x = 0.62 + place * ((wide - 1.24) / 6) + (row % 2) * 0.2 - 0.1
    if (x > wide - 0.5) continue
    const y = 1.72 + 0.72 * random() + row * 0.05
    pendant(b, { ...kinds[(hung * 5 + row) % kinds.length], at: [x + (random() - 0.5) * 0.12, y, -0.75 - row * 0.72 + (random() - 0.5) * 0.2] })
    hung++
  }
  // And standing ones: along the window, on a chest, on the floor.
  const brass = { is: "polished", color: "#bd9247" }
  const standing = (x, y, z, size, shade, color, lit, sides = 20) => b.group({ at: [x, y, z], scale: size }, () => {
    b.lathe([[0.001, 0], [0.085, 0], [0.09, 0.014], [0.05, 0.03], [0.02, 0.06], [0.034, 0.12], [0.045, 0.17], [0.03, 0.23], [0.012, 0.27], [0.012, 0.36], [0.001, 0.36]], { ...(lit ? { color: lit, rough: 0.12 } : brass), sides, edge: sides < 20 ? 0 : 0.004 })
    const outline = shade === "cone" ? [[0.17, 0.31], [0.09, 0.52]] : [[0.145, 0.32], [0.135, 0.5]]
    // Brightest where the bulb is, inside it.
    const [low, high] = [outline[0], outline[1]]
    const rows = [0, 0.3, 0.6, 1].map((up) => [low[0] + (high[0] - low[0]) * up, low[1] + (high[1] - low[1]) * up])
    b.lathe([...rows, ...[...rows].reverse().map(([r, up]) => [r - 0.005, up]), rows[0]], { sides, is: "linen", sheen: 0, color, through: 0.35, glow: 0.62, paint: (_, py) => (py > 0.36 && py < 0.46 ? "#fff0b8" : color) })
    b.ball(0.035, { at: [0, 0.39, 0], detail: 1, color: "#ffd592", glow: 7 })
  })
  for (const [a, z] of windows) if (z - a > 1.2) {
    const looks = [["cone", "#f0c654", "#0f6b62"], ["drum", "#f3dc9a"], ["cone", "#eab02e", "#5b3a1c"], ["drum", "#5cc0ae", "#c19a50"], ["cone", "#f3dc9a", "#22384a"]]
    const count = Math.floor((z - a) / 0.62)
    for (let place = 0; place < count; place++) standing(a + 0.36 + (place * (z - a - 0.72)) / Math.max(1, count - 1), 0.605, -0.42 + 0.08 * (place % 2), 0.95 + 0.22 * ((place * 3) % 2), ...looks[place % looks.length])
  }
  // On the wall. The light they throw on it is painted there, and the wall is one sheet, so that no
  // pool of it has an edge.
  const sconces = [[0.75, 1.62], [1.6, 2.05], [2.5, 1.62], [3.7, 2.1], [4.95, 1.62]]
  const [dark, gold] = [new THREE.Color("#0c3234"), new THREE.Color("#d3cc70")]
  b.skin(Array.from({ length: 24 }, (_, row) => Array.from({ length: 48 }, (_, step) => [0.2 + (step / 47) * (wide - 0.4), 0.11 + (row / 23) * 2.88, back + 0.012])), { fine: 1, flip: true, rough: 0.7, glow: 0.34, paint: (x, y) => {
    const lit = sconces.reduce((sum, [at, up]) => sum + Math.max(0, 1 - Math.hypot(x - at, (y - up - 0.14) * 0.85) / 0.7) ** 2, 0)
    return `#${dark.clone().lerp(gold, Math.min(1, lit)).getHexString()}`
  } })
  for (const [x, y] of sconces) b.group({ at: [x, y, back + 0.03] }, () => {
    b.cylinder(0.04, 0.045, 0.02, { at: [0, -0.1, 0], turn: [Math.PI / 2, 0, 0], sides: 14, ...brass })
    b.tube([[0, -0.1, 0.01], [0, -0.13, 0.08], [0, -0.06, 0.12]], 0.008, { steps: 10, sides: 6, ...brass })
    b.lathe([[0.02, 0], [0.05, 0.02], [0.085, 0.09], [0.105, 0.15], [0.1, 0.15], [0.08, 0.09], [0.046, 0.026], [0.02, 0.006]], { at: [0, -0.06, 0.12], sides: 16, color: "#e9e2bd", rough: 0.3, through: 0.4, glow: 0.8 })
  })
  // A brass stand of shelves along the far wall, with what has not been hung yet.
  const [near, far, wall] = [-0.75, back + 0.25, wide - 0.45]
  for (const z of [near, (near + far) / 2, far]) for (const x of [wall - 0.17, wall + 0.17]) b.cylinder(0.011, 0.011, 2.25, { at: [x, 0.1, z], sides: 8, ...brass })
  const looks = [["cone", "#f0c654", "#0f6b62"], ["drum", "#f3dc9a", "#8a6a34"], ["cone", "#5cc0ae"], ["drum", "#e3cf74", "#22384a"], ["cone", "#f3dc9a", "#5b3a1c"]]
  for (const [row, y] of [0.42, 0.98, 1.54, 2.1].entries()) {
    b.box(0.4, 0.022, near - far + 0.12, { at: [wall, y, (near + far) / 2], is: "wood", color: "#5a3820", rough: 0.35, edge: 0.005 })
    if (row < 3) for (let place = 0; place < 5; place++) standing(wall + 0.03 * (place % 2), y + 0.023, near - 0.2 - (place * (near - far - 0.4)) / 4, 0.84 + 0.08 * ((place + row) % 3), ...looks[(place * 2 + row) % looks.length], 12)
    else for (let place = 0; place < 7; place++) b.lathe(SHADES[place % 2 ? "dome" : "cone"].map(([r, up]) => [r * 0.8, up * 0.9]), { at: [wall, y + 0.023, near - 0.15 - (place * (near - far - 0.3)) / 6], sides: 14, is: "painted", color: ["#17605a", "#a8932a", "#e6e0c8"][place % 3], rough: 0.3 })
  }
  b.box(1.9, 0.86, 0.5, { at: [wide * 0.6, 0.1, back + 0.42], is: "wood", color: "#5a3820", rough: 0.35, edge: 0.012 })
  for (let drawer = 0; drawer < 6; drawer++) {
    b.box(0.58, 0.36, 0.02, { at: [wide * 0.6 - 0.63 + (drawer % 3) * 0.63, 0.16 + Math.floor(drawer / 3) * 0.4, back + 0.68], is: "wood", color: "#6b4528", rough: 0.35, edge: 0.008 })
    b.ball(0.018, { at: [wide * 0.6 - 0.63 + (drawer % 3) * 0.63, 0.34 + Math.floor(drawer / 3) * 0.4, back + 0.7], ...brass })
  }
  standing(wide * 0.6 - 0.6, 0.96, back + 0.42, 1.2, "drum", "#f3dc9a", "#0f6b62")
  standing(wide * 0.6 + 0.62, 0.96, back + 0.42, 1.1, "cone", "#f0c654")
}

// ---------------------------------------------------------------- the tailor
const CLOTH = ["#2f4a5c", "#4d6360", "#7a5c3e", "#8f8768", "#24645f", "#a8793f", "#3b4650", "#b3a77e", "#5a6f7c", "#6a4a34"]
function bolt(b, random, { at, turn = 0, long = 0.62, r = 0.07 }) {
  const color = pick(random, CLOTH)
  b.group({ at, turn }, () => {
    b.cylinder(r, r, long, { turn: [0, 0, -Math.PI / 2], sides: 14, is: "twill", color, with: random() < 0.5 ? "#8f8a78" : undefined })
    b.cylinder(0.016, 0.016, long + 0.05, { at: [-0.025, 0, 0], turn: [0, 0, -Math.PI / 2], sides: 7, is: "card", color: "#a58a5c" })
    // The loose end, hanging a hand's breadth.
    b.skin([0, 0.4, 1].map((down) => [0, 0.25, 0.5, 0.75, 1].map((u) => [0.01 + u * (long - 0.02), -down * 0.09, r + 0.004 + 0.004 * Math.sin(u * 9)])), { fine: 1, thick: 0.004, is: "twill", color, flip: true })
  })
}
// A tailor's form, with a jacket half made on it.
function form(b, { at, turn = 0, cloth = "#8b6a3c", weave = "#b08d56", color = "#c9b48a" }) {
  b.group({ at, turn }, () => {
    const oak = { is: "wood", color: "#4c2f1b", rough: 0.35 }
    for (let leg = 0; leg < 3; leg++) b.tube([[0, 0.16, 0], [Math.cos(leg * 2.094) * 0.13, 0.13, Math.sin(leg * 2.094) * 0.13], [Math.cos(leg * 2.094) * 0.24, 0.02, Math.sin(leg * 2.094) * 0.24]], 0.016, { ...oak, steps: 12 })
    b.lathe([[0.016, 0.1], [0.03, 0.2], [0.018, 0.3], [0.018, 0.75]], { ...oak, sides: 12 })
    const ring = (y, w, d, z = 0) => Array.from({ length: 20 }, (_, step) => { const a = (step / 20) * Math.PI * 2; return [Math.cos(a) * w, y, z + Math.sin(a) * d] })
    const body = [ring(0.72, 0.16, 0.115), ring(0.82, 0.172, 0.12), ring(0.98, 0.152, 0.105), ring(1.12, 0.165, 0.115, 0.005), ring(1.26, 0.188, 0.122, 0.01), ring(1.36, 0.186, 0.108, 0.002), ring(1.42, 0.13, 0.08, -0.008), ring(1.46, 0.065, 0.062, -0.01), ring(1.53, 0.056, 0.056, -0.004)]
    b.skin(body, { closed: true, caps: true, fine: 2, is: "linen", color, sheen: 0.1 })
    b.lathe([[0.058, 1.53], [0.05, 1.55], [0.02, 1.575], [0.016, 1.61], [0.001, 1.62]], { ...oak, sides: 16 })
    // The jacket: open down the front, one lapel turned, no sleeves yet, its canvas basted in white.
    const open = (y, w, d, gap, z = 0) => Array.from({ length: 19 }, (_, step) => { const a = Math.PI / 2 + gap + (step / 18) * (Math.PI * 2 - gap * 2); return [Math.cos(a) * w, y, z + Math.sin(a) * d] })
    b.skin([open(0.6, 0.2, 0.15, 0.1), open(0.72, 0.19, 0.142, 0.1), open(0.98, 0.168, 0.122, 0.12), open(1.14, 0.18, 0.13, 0.26, 0.005), open(1.28, 0.2, 0.136, 0.5, 0.01), open(1.38, 0.196, 0.12, 0.72, 0.002), open(1.435, 0.14, 0.092, 0.95, -0.008)], { fine: 2, thick: 0.007, flip: true, is: "twill", color: cloth, with: weave })
    for (const side of [-1, 1]) b.skin([[[side * 0.015, 1.02, 0.128], [side * 0.03, 1.02, 0.134]], [[side * 0.045, 1.16, 0.135], [side * 0.115, 1.18, 0.128]], [[side * 0.07, 1.3, 0.126], [side * 0.15, 1.32, 0.106]], [[side * 0.075, 1.43, 0.06], [side * 0.12, 1.42, 0.07]]], { fine: 2, thick: 0.006, flip: side > 0, is: "twill", color: cloth, with: weave })
    for (let stitch = 0; stitch < 16; stitch++) b.box(0.004, 0.018, 0.003, { at: [-0.075 - 0.002 * stitch, 0.68 + stitch * 0.032, 0.131 - 0.0006 * stitch], edge: 0, color: "#f2ecd8", rough: 0.9 })
    // The tape round its neck.
    b.skin([[-0.09, 1.05, 0.148], [-0.1, 1.25, 0.146], [-0.085, 1.42, 0.075], [-0.05, 1.5, -0.03], [0.02, 1.5, -0.068], [0.075, 1.47, -0.01], [0.095, 1.38, 0.1], [0.1, 1.2, 0.147], [0.092, 0.92, 0.144]].map(([x, y, z]) => [[x - 0.008, y, z], [x + 0.008, y, z]]), { fine: [3, 1], thick: 0.0015, color: "#e5b93c", rough: 0.5 })
  })
}
function tailor(b, { wide, windows }) {
  const random = seeded(53)
  shell(b, wide, { wall: { is: "plaster", color: "#7d8f86" }, floor: { is: "planks", color: "#6a4a2e", rough: 0.36 }, over: "#5f6862" })
  const back = -0.2 - DEEP
  const oak = { is: "wood", color: "#6a4426", rough: 0.38 }
  // Cloth to the ceiling, in rolls laid side by side.
  for (let row = 0; row < 6; row++) {
    const y = 0.42 + row * 0.42
    b.box(wide - 0.8, 0.035, 0.42, { at: [wide / 2, y, back + 0.24], ...oak })
    for (let x = 0.52; x < wide - 1.1; x += 0.71) for (let place = 0; place < 3; place++) if (random() < 0.9) bolt(b, random, { at: [x, y + 0.035 + (place === 2 ? 0.2 : 0.075), back + 0.18 + (place === 2 ? 0.075 : place * 0.15)] })
  }
  for (let x = 0.42; x < wide; x += (wide - 0.84) / 4) b.box(0.05, 2.6, 0.44, { at: [x, 0.42, back + 0.24], ...oak })
  // The cutting table, a length of cloth running off it.
  const [tx, tz] = [wide * 0.58, -2.0]
  b.box(2.3, 0.07, 0.95, { at: [tx, 0.88, tz], ...oak, edge: 0.012 })
  for (const x of [-1, 1]) for (const z of [-0.36, 0.36]) b.box(0.09, 0.8, 0.09, { at: [tx + x, 0.1, tz + z], ...oak })
  const drape = [[-0.5, 0.96, 0], [0.3, 0.958, 0], [0.95, 0.96, 0], [1.16, 0.957, 0], [1.205, 0.9, 0], [1.21, 0.7, 0.01], [1.225, 0.45, 0.02], [1.24, 0.24, 0.01]]
  b.skin(drape.map(([x, y], row) => Array.from({ length: 9 }, (_, step) => [tx + x + (row > 4 ? 0.022 * Math.sin(step * 1.9 + row) : 0), y, tz - 0.36 + step * 0.09])), { fine: 2, thick: 0.004, is: "twill", color: "#1c5650", with: "#7ba39a" })
  bolt(b, random, { at: [tx - 0.72, 1.03, tz - 0.36], turn: -Math.PI / 2, long: 0.72, r: 0.085 })
  const steel = { is: "polished", color: "#b9c0c0" }
  for (const side of [-1, 1]) b.tube([[tx + 0.45, 0.972, tz + 0.2], [tx + 0.62, 0.975, tz + 0.2 + side * 0.03], [tx + 0.7, 0.975, tz + 0.2 + side * 0.055], [tx + 0.74, 0.975, tz + 0.2 + side * 0.02], [tx + 0.66, 0.975, tz + 0.2 + side * 0.005]], 0.006, { ...steel, steps: 24, sides: 6 })
  form(b, { at: [wide * 0.24, 0.11, -1.55], turn: 0.5, cloth: "#31505a", weave: "#5f7f88" })
  for (const [a, z] of windows) if (z - a > 1.2) {
    form(b, { at: [a + (z - a) * 0.3, 0.605 - 0.0, -0.42], turn: -0.35 })
    for (let roll = 0; roll < 5; roll++) b.group({ at: [a + (z - a) * 0.6 + roll * 0.15, 0.61, -0.5 + (roll % 2) * 0.14], turn: [0.05, 0, Math.PI / 2 + (roll % 2 ? 0.05 : -0.04)] }, () => bolt(b, random, { at: [0, 0, 0], long: 0.7 + (roll % 3) * 0.12 }))
  }
  // A long glass for the customer.
  b.group({ at: [wide - 0.62, 0.11, -1.4], turn: [-0.06, -0.95, 0] }, () => {
    b.box(0.74, 1.95, 0.05, { ...oak, edge: 0.016 })
    b.box(0.6, 1.8, 0.012, { at: [0, 0.075, 0.024], color: "#98a5a3", metal: 1, rough: 0.04, edge: 0.004 })
  })
  for (const x of [wide * 0.3, wide * 0.7]) pendant(b, { at: [x, 2.05, -1.7], shade: "cone", color: "#0f3b38", lining: "#eafff4", bulb: "#eafff2", size: 1.35 })
}

export const ROOMS = { bread, books, flowers, lamps, tailor }
