// A tailor's room in the morning, life size: linen walls, a long oak table under tall windows with a
// sheet of pattern paper drawn across its end, a form on an iron stand. The coat is not here: it is
// cloth that moves, and has a program of its own (tailoring.js, Coat.js). This is the room it is
// made in, kept pale and quiet so that the one dark thing in it is the coat.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up.
// The window wall is on the right (+x) and the sun comes through it low, across the table and the
// form, so that every edge of cloth has a light side and a shadow.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

const TAU = Math.PI * 2
const random = seeded(41)
const between = (low, high) => low + (high - low) * random()

// Where the coat's two places are: it is laid out on the table (`lay` is the middle of the cloth)
// and closes round the form.
export const FORM = { at: [1.45, 0, -0.55], turn: 0.08 }
export const TABLE = { at: [-3.31, 0, 0.35], top: 0.92, size: [4.2, 1.7], lay: [-2.33, 0.35] }
export const CUSHION = [0.985, 0.3] // the pincushion, from the middle of the cloth
export const ROOM = { left: -6.7, right: 2.95, back: -2.15, front: 5.2, high: 3.95 }
// Two tall windows along the right-hand wall, of three lights each: where each window begins, the slim
// posts between its lights, and where it ends; their sill and their head. The first lights the form and
// the wall behind it, the second the table. (The posts stand where their shadows fall clear of the words.)
export const WINDOWS = [[-1.86, -1.05, 0.07, 0.8], [1.12, 2, 2.87, 3.75]]
const [SILL, HEAD, POST] = [0.72, 3.42, 0.055]
const TOP = TABLE.top

// ---------------------------------------------------------------- what it is made of
const OAK = { color: "#b48a5a", is: "wood", rough: 0.5 }
const DARK_OAK = { color: "#7a5735", is: "wood", rough: 0.5 }
const BOXWOOD = { color: "#d3a95f", rough: 0.42 }
const PAINT = { color: "#e8e8e0", is: "painted", rough: 0.46 }
const PLASTER = { color: "#e4e3da", is: "plaster", size: 1.5, rough: 0.94 }
const DADO = { color: "#c6cac0", is: "painted", rough: 0.55, size: 1.4 }
const IRON = { color: "#211f1c", is: "cast", rough: 0.5, metal: 0.5 }
const STEEL = { color: "#cfd2d0", is: "polished", rough: 0.2 }
const BRASS = { color: "#c99b45", is: "polished", rough: 0.26 }
const LACQUER = { color: "#131312", rough: 0.28 }
const KRAFT = { color: "#b39a6e", is: "card", size: 1, rough: 0.9 }
const PAPER = "#fdf1da"
const SAFFRON = "#e0a11c"
// The wools on the shelf: deep, and no two neighbours alike.
const WOOLS = ["#1f4d3b", "#8c5a1f", "#24406b", "#d8cfb8", "#6b2a26", "#4a4f52", "#c8982f", "#16565c", "#a7ad97", "#5d6a33", "#33302e", "#b07a3c"]

const b = createBuilder({ edge: 0.004 })
// What lies beside the words on the paper is apart from the room, since the words do not stand in the
// same place on a phone (Bench.js puts it down).
const [cutting, measuring] = [createBuilder({ edge: 0.004 }), createBuilder({ edge: 0.004 })]
// A smooth line through points, read at `count` places.
const curve = (points, count, closed = false) => new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), closed, "centripetal").getSpacedPoints(count).map((point) => point.toArray())

// ---------------------------------------------------------------- the room
{
  const { left, right, back, front, high } = ROOM
  const [wide, deep] = [right - left, front - back]
  const middle = [(left + right) / 2, (back + front) / 2]
  b.box(wide + 0.6, 0.1, deep + 0.6, { at: [middle[0], -0.1, middle[1]], color: "#2e2114", rough: 0.9, edge: 0 })
  b.box(wide + 0.6, 0.1, deep + 0.6, { at: [middle[0], high, middle[1]], color: "#e9e3d5", is: "plaster", rough: 0.95, edge: 0 })
  b.wall([left, back - 0.12], [right + 0.3, back - 0.12], high, { thick: 0.24, ...PLASTER })
  b.wall([left - 0.12, front], [left - 0.12, back], high, { thick: 0.24, ...PLASTER })
  b.wall([right + 0.3, front + 0.12], [left, front + 0.12], high, { thick: 0.24, ...PLASTER })
  // The window wall, thick enough for a deep sill.
  b.wall([right + 0.17, back], [right + 0.17, front], high, { thick: 0.34, ...PLASTER, openings: WINDOWS.map((lights) => [lights[0], lights.at(-1)]).map(([from, to]) => ({ at: from - back, width: to - from, sill: SILL, head: HEAD })) })
  // Boarding to the height of a hand, with a rail along its top and a skirting at its foot.
  const boards = (from, to, turned, high) => {
    // (They stand on a ground of the same paint, so the line between two is shallow and not black.)
    b.box(to - from, high, 0.01, { at: turned ? [right - 0.005, 0.16, (from + to) / 2] : [(from + to) / 2, 0.16, back + 0.005], turn: turned ? Math.PI / 2 : 0, ...DADO, edge: 0 })
    const count = Math.max(1, Math.round((to - from) / 0.125))
    for (let i = 0; i < count; i++) {
      const at = from + ((i + 0.5) / count) * (to - from)
      b.box((to - from) / count - 0.0016, high, 0.016, { at: turned ? [right - 0.008, 0.16, at] : [at, 0.16, back + 0.008], turn: turned ? Math.PI / 2 : 0, ...DADO, edge: 0.005 })
    }
  }
  boards(left, right, false, 0.94)
  const [ends, starts] = [[back, ...WINDOWS.map((lights) => lights.at(-1) + 0.1)], [...WINDOWS.map(([from]) => from - 0.1), front]]
  ends.forEach((from, index) => boards(from, starts[index], true, 0.94))
  for (const lights of WINDOWS) boards(lights[0] - 0.1, lights.at(-1) + 0.1, true, SILL - 0.21)
  for (const [y, h, d] of [[0, 0.17, 0.026], [1.1, 0.05, 0.05]]) b.box(wide, h, d, { at: [middle[0], y, back + d / 2], ...DADO, edge: 0.012 })
  b.box(0.026, 0.17, deep, { at: [right - 0.013, 0, middle[1]], ...DADO, edge: 0.012 })
  ends.forEach((from, index) => b.box(0.05, 0.05, starts[index] - from, { at: [right - 0.025, 1.1, (from + starts[index]) / 2], ...DADO, edge: 0.012 }))
}

// The sashes: two to a light, the lower one in front and all one pane, so that the light on the form is
// whole; the upper one has a bar or two, and draws them on the wall and across the table.
for (const lights of WINDOWS) {
  const [from, to] = [lights[0], lights.at(-1)]
  const x = ROOM.right + 0.13
  const wide = to - from
  const middle = (from + to) / 2
  const meet = (SILL + HEAD) / 2 + 0.05
  // The lining of the opening, and its sill, worn along its front edge.
  for (const z of [from + 0.01, to - 0.01]) b.box(0.34, HEAD - SILL, 0.02, { at: [ROOM.right + 0.17, SILL, z], ...PAINT })
  b.box(0.34, 0.03, wide, { at: [ROOM.right + 0.17, HEAD - 0.03, middle], ...PAINT })
  b.box(0.42, 0.045, wide + 0.1, { at: [ROOM.right + 0.12, SILL - 0.035, middle], ...PAINT, edge: 0.012 })
  // The architrave round it.
  for (const z of [from - 0.05, to + 0.05]) b.box(0.03, HEAD - SILL + 0.1, 0.1, { at: [ROOM.right - 0.012, SILL, z], ...PAINT, edge: 0.01 })
  b.box(0.04, 0.12, wide + 0.24, { at: [ROOM.right - 0.014, HEAD, middle], ...PAINT, edge: 0.012 })
  for (const z of lights.slice(1, -1)) b.box(0.1, HEAD - SILL, POST, { at: [x + 0.02, SILL, z], ...PAINT, edge: 0.01 })
  for (let light = 1; light < lights.length; light++) {
    const [low, high] = [lights[light - 1] + (light > 1 ? POST / 2 : 0.02), lights[light] - (light < lights.length - 1 ? POST / 2 : 0.02)]
    for (const [foot, head, out, bars] of [[SILL + 0.01, meet, 0, []], [meet - 0.04, HEAD - 0.03, 0.045, high - low > 0.95 ? [1 / 3, 2 / 3] : [0.5]]]) {
      const at = x + out
      for (const z of [low + 0.016, high - 0.016]) b.box(0.042, head - foot, 0.032, { at: [at, foot, z], ...PAINT })
      b.box(0.042, 0.07, high - low - 0.06, { at: [at, foot, (low + high) / 2], ...PAINT })
      b.box(0.042, 0.04, high - low - 0.06, { at: [at, head - 0.04, (low + high) / 2], ...PAINT })
      for (const share of bars) b.box(0.03, head - foot, 0.02, { at: [at, foot, low + 0.032 + (high - low - 0.064) * share], ...PAINT, edge: 0.005 })
    }
  }
}
// What is out there: a lawn, a border under the windows and trees, pale with the morning and out of the
// sun's way.
{
  b.box(60, 0.1, 70, { at: [34, -1.4, -14], color: "#c3cda6", rough: 1, edge: 0 })
  const shrubs = seeded(7)
  const some = (low, high) => low + (high - low) * shrubs()
  for (let i = 0; i < 34; i++) b.ball(some(0.55, 1.05), { at: [some(9.5, 12.5), some(-1.3, -0.75), -9 + (i / 33) * 17 + some(-0.3, 0.3)], detail: 2, color: ["#6f8a58", "#86a067", "#5d7a50", "#9aae74"][i % 4], rough: 1 })
  for (let i = 0; i < 44; i++) b.ball(some(1.5, 2.9), { at: i % 2 ? [some(27, 34), some(0.6, 3.4), -17 + (i / 43) * 31] : [some(24, 28), some(-1.4, -0.4), -17 + (i / 43) * 31], detail: 2, color: ["#b3c59b", "#c3d1ab", "#a6bb90"][i % 3], rough: 1 })
  const leaves = ["#bccaa8", "#c6d2b2", "#b3c39f", "#ced8bd", "#c0ceac"]
  for (let i = 0; i < 46; i++) {
    const far = between(9, 26)
    b.ball(between(1.3, 2.8), { at: [4 + far * between(0.25, 0.85), between(-0.6, 3.4), -6 - far * between(0.3, 1.1)], detail: 2, color: leaves[i % leaves.length], rough: 1 })
  }
}

// ---------------------------------------------------------------- the boards
// The floor and the top of the table are drawn by Bench.js, which knows oak: the grain, and what years
// of feet, shears and chalk have left on it. BOARDS says where each board lies.
export const BOARDS = []
{
  const { left, right, back, front } = ROOM
  const wide = 0.138
  for (let row = 0; row * wide < front - back; row++) {
    let from = left - between(0.2, 2.2)
    while (from < right) {
      const long = between(1.7, 3.1)
      const [start, end] = [Math.max(from, left), Math.min(from + long, right)]
      if (end - start > 0.05) BOARDS.push({ at: [(start + end) / 2, 0.0006, back + (row + 0.5) * wide], size: [end - start - 0.0012, wide - 0.0014], turned: false, floor: true })
      from += long
    }
  }
}
// The table.
{
  const [x, , z] = TABLE.at
  const [wide, deep] = TABLE.size
  const count = 6
  const long = wide - 0.3
  b.group({ at: [x, 0, z] }, () => {
    for (let i = 0; i < count; i++) {
      const at = -deep / 2 + ((i + 0.5) / count) * deep
      b.box(long, 0.055, deep / count - 0.0012, { at: [0, TOP - 0.055, at], ...OAK, edge: 0.003 })
      BOARDS.push({ at: [x, TOP + 0.0003, z + at], size: [long, deep / count - 0.0072], turned: false })
    }
    for (const side of [-1, 1]) {
      b.box(deep - 0.002, 0.055, 0.149, { at: [side * (wide / 2 - 0.075), TOP - 0.055, 0], turn: Math.PI / 2, ...OAK, edge: 0.004 })
      BOARDS.push({ at: [x + side * (wide / 2 - 0.075), TOP + 0.0003, z], size: [0.141, deep - 0.01], turned: true })
    }
    // What holds it: an apron with drawers in it, turned legs, and a shelf low down.
    for (const side of [-1, 1]) {
      b.box(wide - 0.3, 0.15, 0.03, { at: [0, TOP - 0.205, side * (deep / 2 - 0.09)], ...OAK })
      b.box(0.03, 0.15, deep - 0.2, { at: [side * (wide / 2 - 0.16), TOP - 0.205, 0], ...OAK })
      for (const across of [-1, 0, 1]) b.lathe([[0.0001, 0], [0.045, 0], [0.047, 0.06], [0.036, 0.08], [0.05, 0.12], [0.052, 0.5], [0.04, 0.55], [0.052, 0.58], [0.052, 0.72], [0.0001, 0.72]], { at: [across * (wide / 2 - 0.2), 0, side * (deep / 2 - 0.12)], sides: 28, edge: 0.004, ...OAK })
    }
    for (const at of [-1.2, 0, 1.2]) {
      b.box(0.72, 0.11, 0.018, { at: [at, TOP - 0.185, deep / 2 - 0.072], ...OAK, color: "#a67d4e" })
      for (const knob of [-0.18, 0.18]) b.group({ at: [at + knob, TOP - 0.13, deep / 2 - 0.063], turn: [Math.PI / 2, 0, 0] }, () => b.lathe([[0.0001, 0], [0.008, 0], [0.006, 0.012], [0.015, 0.02], [0.016, 0.026], [0.0001, 0.031]], { sides: 24, edge: 0.0015, ...BRASS }))
    }
    b.box(wide - 0.4, 0.03, deep - 0.34, { at: [0, 0.2, 0], ...OAK, color: "#9a7348" })
  })
}

// ---------------------------------------------------------------- on the table
// Measured as the cloth on it is: from the middle of the cloth, x to the right, z toward the visitor,
// y up from the table's top.
const spool = (color) => {
  const wood = { color: "#cda066", is: "wood", size: 0.2, rough: 0.5 }
  b.lathe([[0.0001, 0], [0.0165, 0], [0.0172, 0.0022], [0.0162, 0.006], [0.009, 0.0085], [0.009, 0.0395], [0.0162, 0.042], [0.0172, 0.0458], [0.0165, 0.048], [0.0035, 0.048], [0.0032, 0.02], [0.0001, 0.02]], { sides: 32, edge: 0.0007, ...wood })
  b.lathe(Array.from({ length: 49 }, (_, i) => [0.0143 + 0.0005 * Math.cos(i * Math.PI) - 0.0016 * Math.abs(i / 24 - 1) ** 6, 0.0075 + (i / 48) * 0.033]), { sides: 30, color, rough: 0.62, sheen: 0.4 })
}
const thread = (points, color, count = 60) => b.tube(curve(points, count), 0.0006, { steps: count, sides: 5, color, rough: 0.7 })
// Shears: two blades and two bows on a screw. They point along +x.
const shears = (b, open) => {
  for (const side of [1, -1]) b.group({ at: [0, side > 0 ? 0.0032 : 0, 0], turn: side * open }, () => {
    const flip = (list) => (side > 0 ? list : list.map(([x, z]) => [x, -z]).reverse())
    b.extrude(flip([[-0.03, -0.007], [0.012, -0.0125], [0.06, -0.0105], [0.12, -0.006], [0.166, -0.0008], [0.168, 0.0006], [0.12, 0.0024], [0.05, 0.0052], [0.012, 0.0085], [-0.03, 0.007]]), 0.003, { edge: 0.0009, ...STEEL })
    // The bow: a small one for the thumb and a long one for the fingers.
    const bow = side > 0 ? [[-0.062, 0.012], [-0.088, 0.007], [-0.128, 0.0055], [-0.158, 0.018], [-0.163, 0.037], [-0.142, 0.052], [-0.103, 0.049], [-0.072, 0.034]] : [[-0.06, -0.01], [-0.08, -0.006], [-0.104, -0.008], [-0.121, -0.022], [-0.116, -0.04], [-0.095, -0.047], [-0.072, -0.038], [-0.06, -0.022]]
    b.tube(bow.map(([x, z]) => [x, 0.0052, z]), (u) => 0.0048 + 0.0008 * Math.sin(u * TAU), { steps: 72, sides: 12, closed: true, ...LACQUER })
    b.tube([[-0.02, 0.0032, side * 0.001], [-0.044, 0.0042, side * 0.0055], [-0.064, 0.005, side * 0.0115]], (u) => 0.0062 - 0.001 * u, { steps: 14, sides: 12, caps: true, ...LACQUER })
  })
  b.lathe([[0.0001, 0], [0.0072, 0], [0.0074, 0.0014], [0.0062, 0.0026], [0.0001, 0.003]], { at: [0, 0.0062, 0], sides: 26, edge: 0.0006, ...BRASS })
}
// Tailor's chalk: flat cakes with worn, bevelled edges.
const chalk = (b, color) => {
  const points = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * TAU
    const r = 0.0235 * (1 + 0.14 * Math.cos(3 * a))
    return [Math.cos(a) * r, Math.sin(a) * r]
  })
  b.extrude(points, 0.0075, { edge: 0.0026, color, rough: 0.98, is: "plaster", size: 0.1 })
}
b.group({ at: [TABLE.lay[0], TOP, TABLE.lay[1]] }, () => {
  // Pattern paper, drawn off its roll across the end of the table: the page's own words stand on it.
  // It is flat but for its cut edge, which has not quite lain down.
  const [left, right, back, front] = [-3.02, -1.05, -0.82, 0.83]
  const sheet = Array.from({ length: 13 }, (_, row) => {
    const v = row / 12
    const z = back + (front - back) * v
    return Array.from({ length: 41 }, (_, col) => {
      const u = 1 - (1 - col / 40) ** 1.6
      const x = left + (right + 0.012 * Math.sin(v * 5 + 0.6) - left) * u
      const lift = Math.max(0, (u - 0.93) / 0.07)
      return [x, 0.0012 + 0.0006 * Math.sin(x * 9 + z * 4) + lift * lift * (0.016 + 0.012 * Math.sin(v * 3.6 + 0.5)), z]
    })
  })
  b.skin(sheet, { thick: 0.0004, color: PAPER, is: "paper", rough: 0.92, through: 0.1 })
  // Iron weights keep it down, along the edge where no words come.
  for (const [x, z] of [[-1.98, 0.775], [-1.18, 0.77]]) b.lathe([[0.0001, 0], [0.036, 0], [0.038, 0.004], [0.038, 0.014], [0.034, 0.018], [0.012, 0.019], [0.009, 0.026], [0.014, 0.034], [0.0135, 0.041], [0.0001, 0.045]], { at: [x, 0.0016, z], sides: 44, edge: 0.0016, ...IRON })
  // A straightedge: boxwood, brass at its ends, a line cut at each inch.
  b.group({ at: [-0.965, 0.0004, 0.02], turn: Math.PI / 2 + 0.012 }, () => {
    b.box(1.0, 0.0055, 0.032, { ...BOXWOOD, edge: 0.0012 })
    for (const end of [-1, 1]) b.box(0.012, 0.006, 0.0325, { at: [end * 0.4945, 0, 0], ...BRASS, edge: 0.001 })
    for (let inch = 1; inch < 39; inch++) b.box(0.0009, 0.0002, inch % 6 ? 0.007 : 0.013, { at: [-0.4953 + inch * 0.0254, 0.0055, 0.016 - (inch % 6 ? 0.0035 : 0.0065)], color: "#3a2715", rough: 0.9, edge: 0 })
  })
})
cutting.group({ at: [-1.4, 0.0024, -0.5], turn: 0.5, scale: 1.2 }, () => shears(cutting, 0.13))
for (const [x, z, turn, color] of [[-1.15, -0.37, 0.4, "#e3b23c"], [-1.215, -0.315, 1.3, "#6f94ad"]]) cutting.group({ at: [x, 0.0016, z], turn }, () => chalk(cutting, color))
// The tape, let fall: oilcloth, brass at its ends, a line at every centimetre.
{
  const b = measuring
  const wide = 0.0185
  const line = curve([[-1.99, 0, -0.52], [-1.86, 0, -0.6], [-1.72, 0, -0.56], [-1.68, 0, -0.44], [-1.78, 0, -0.37], [-1.86, 0.0012, -0.45], [-1.8, 0.0026, -0.57], [-1.63, 0.001, -0.63], [-1.48, 0, -0.6]], 150)
  const across = line.map((_, i) => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const long = Math.hypot(q[0] - p[0], q[2] - p[2])
    return [-(q[2] - p[2]) / long, (q[0] - p[0]) / long]
  })
  b.skin([-0.5, 0.5].map((side) => line.map(([x, y, z], i) => [x + across[i][0] * wide * side, y + 0.0026, z + across[i][1] * wide * side])), { thick: 0.0006, color: "#ecd98f", rough: 0.6 })
  for (let i = 3; i < line.length - 3; i++) {
    const long = i % 5 ? 0.0045 : 0.0085
    const [x, y, z] = line[i]
    const inset = wide / 2 - long / 2
    b.box(0.0009, 0.0002, long, { at: [x + across[i][0] * inset, y + 0.0031, z + across[i][1] * inset], turn: Math.atan2(across[i][0], across[i][1]), color: "#26221b", rough: 0.8, edge: 0 })
  }
  for (const i of [0, line.length - 1]) b.box(0.016, 0.0014, wide + 0.001, { at: [line[i][0], 0.0024, line[i][2]], turn: Math.atan2(across[i][0], across[i][1]), ...BRASS, edge: 0.0004 })
}
b.group({ at: [TABLE.lay[0], TOP, TABLE.lay[1]] }, () => {
  // Spools: turned beech, wound close, one with its thread run out.
  for (const [x, z, turn, color] of [[0.66, 0.555, 0.5, SAFFRON], [0.745, 0.6, -0.35, "#1f5a45"], [0.72, 0.52, 1.9, "#efe6d2"]]) b.group({ at: [x, 0.0172, z], turn: [0, turn, Math.PI / 2] }, () => spool(color))
  thread([[0.63, 0.0012, 0.57], [0.57, 0.0012, 0.545], [0.51, 0.0012, 0.57], [0.47, 0.0012, 0.625], [0.41, 0.0012, 0.62], [0.36, 0.0012, 0.57], [0.29, 0.0012, 0.59]], SAFFRON)
  // A pincushion: wool over sawdust, on a turned foot. (Its pins are still in the cloth: tailoring.js.)
  b.group({ at: [CUSHION[0], 0, CUSHION[1]] }, () => {
    b.lathe([[0.0001, 0], [0.033, 0], [0.036, 0.004], [0.034, 0.012], [0.028, 0.015]], { sides: 40, edge: 0.001, ...BOXWOOD, color: "#8f6236" })
    b.lathe(Array.from({ length: 13 }, (_, i) => [Math.max(0.0001, 0.0375 * Math.cos((i / 12) * Math.PI / 2) ** 0.8), 0.014 + 0.026 * Math.sin((i / 12) * Math.PI / 2)]), { sides: 40, color: "#7b2f22", is: "velvet", size: 0.3, sheen: 0.5 })
  })
})

// ---------------------------------------------------------------- the form
// The body the coat was hung on, which Form.js draws in linen. Rings from the neck down: half its width,
// how high it is at the side, and how far out and how high at the front and at the back.
export const BODY = [
  [0.056, 1.5, 0.054, 1.492, 0.062, 1.498], [0.06, 1.462, 0.056, 1.42, 0.07, 1.45], [0.1, 1.436, 0.072, 1.37, 0.09, 1.412], [0.15, 1.413, 0.094, 1.325, 0.108, 1.365],
  [0.178, 1.37, 0.108, 1.28, 0.112, 1.31], [0.168, 1.28, 0.118, 1.235, 0.113, 1.25], [0.158, 1.19, 0.12, 1.19, 0.108, 1.19], [0.143, 1.1, 0.104, 1.1, 0.09, 1.1], [0.132, 1.03, 0.092, 1.03, 0.082, 1.03],
  [0.15, 0.94, 0.104, 0.94, 0.108, 0.94], [0.17, 0.85, 0.114, 0.85, 0.126, 0.85], [0.17, 0.74, 0.112, 0.74, 0.126, 0.74], [0.162, 0.68, 0.106, 0.68, 0.12, 0.68],
]
// What it stands on, and is closed with: a turned neck cap, and a stand of iron.
{
  b.group({ at: FORM.at, turn: FORM.turn }, () => {
    b.lathe([[0.06, 1.485], [0.062, 1.497], [0.058, 1.508], [0.03, 1.516], [0.014, 1.52], [0.012, 1.535], [0.022, 1.55], [0.024, 1.565], [0.012, 1.582], [0.0001, 1.586]], { sides: 40, edge: 0.003, ...DARK_OAK })
    // The stand.
    b.cylinder(0.014, 0.014, 0.62, { at: [0, 0.1, 0], sides: 20, ...IRON })
    b.lathe([[0.0001, 0.67], [0.098, 0.67], [0.1, 0.685], [0.0001, 0.685]], { sides: 48, edge: 0.004, ...DARK_OAK })
    b.lathe([[0.014, 0.4], [0.026, 0.4], [0.028, 0.43], [0.02, 0.46], [0.014, 0.46]], { sides: 24, edge: 0.003, ...BRASS })
    b.lathe([[0.014, 0.1], [0.036, 0.1], [0.04, 0.13], [0.03, 0.17], [0.02, 0.2], [0.024, 0.22], [0.014, 0.24]], { sides: 24, edge: 0.003, ...IRON })
    for (let leg = 0; leg < 3; leg++) b.group({ turn: TAU / 4 + 0.06 + (leg / 3) * TAU }, () => {
      b.tube([[0.02, 0.15, 0], [0.09, 0.165, 0], [0.17, 0.12, 0], [0.235, 0.05, 0], [0.275, 0.022, 0], [0.3, 0.03, 0]], (u) => 0.014 - 0.005 * Math.sin(u * Math.PI) + 0.003 * u, { steps: 40, sides: 12, caps: true, ...IRON })
      b.lathe([[0.0001, 0], [0.018, 0], [0.018, 0.012], [0.0001, 0.02]], { at: [0.28, 0, 0], sides: 16, edge: 0.003, ...IRON })
    })
  })
}

// ---------------------------------------------------------------- on the walls
// The patterns the pieces were cut from, in card, each on its hook. (x across, z down: the outlines of
// this coat's own pieces.)
const CARD = {
  back: [[0.022, 0.291], [-0.012, -0.035], [-0.016, -0.106], [-0.014, -0.148], [0.002, -0.246], [0.014, -0.287], [0.034, -0.325], [0.098, -0.404], [0.105, -0.426], [0.135, -0.487], [0.151, -0.529], [0.161, -0.549], [0.026, -0.618], [0.009, -0.595], [-0.013, -0.578], [-0.04, -0.566], [-0.054, -0.563], [-0.082, -0.563], [-0.094, -0.481], [-0.1, -0.408], [-0.096, -0.16], [-0.1, -0.068], [-0.114, 0.118], [-0.161, 0.611], [-0.045, 0.617], [0.048, 0.617]],
  side: [[0.148, 0.249], [0.095, -0.056], [0.08, -0.164], [0.078, -0.211], [0.081, -0.257], [0.093, -0.315], [0.113, -0.386], [0.081, -0.399], [0.073, -0.407], [0.062, -0.426], [0.054, -0.471], [0.054, -0.493], [0.057, -0.516], [0.019, -0.474], [-0.008, -0.44], [-0.021, -0.415], [-0.031, -0.389], [-0.074, -0.156], [-0.103, 0.025], [-0.19, 0.486], [-0.083, 0.506], [-0.001, 0.514], [0.054, 0.516], [0.109, 0.514], [0.19, 0.505]],
  sleeve: [[0.076, 0.17], [0.081, 0.091], [0.087, 0.053], [0.103, -0.014], [0.113, -0.125], [0.123, -0.155], [0.129, -0.163], [0.137, -0.169], [0.134, -0.179], [0.114, -0.217], [0.087, -0.255], [0.06, -0.28], [0.038, -0.291], [0.012, -0.292], [-0.024, -0.279], [-0.077, -0.249], [-0.111, -0.219], [-0.105, -0.209], [-0.102, -0.198], [-0.103, -0.175], [-0.132, -0.066], [-0.136, -0.021], [-0.135, 0.103], [-0.122, 0.292], [0.077, 0.281]],
}
{
  const { back } = ROOM
  const high = 2.22
  b.box(1.5, 0.05, 0.024, { at: [0.28, high - 0.025, back + 0.012], ...OAK, edge: 0.005 })
  const hung = [["back", -0.24, 0.03, 0], ["back", -0.2, 0.05, -0.02], ["side", 0.2, 0.028, 0.02], ["sleeve", 0.56, 0.03, -0.015], ["sleeve", 0.59, 0.05, 0.03], ["side", 0.9, 0.028, 0.012]]
  for (const [name, x, out, lean] of hung) {
    const top = -Math.min(...CARD[name].map(([, z]) => z))
    b.group({ at: [x, high - 0.12, back + out], turn: [0, 0, lean] }, () => {
      b.extrude(CARD[name], 0.0016, { at: [0, -top, 0], turn: [Math.PI / 2, 0, 0], edge: 0.0003, ...KRAFT, color: out > 0.04 ? "#c2aa7c" : "#b39a6e" })
      b.tube([[0, -0.03, 0.004], [-0.004, 0.02, 0.008], [0, 0.098, 0.012], [0.004, 0.02, 0.008], [0, -0.03, 0.004]], 0.0009, { steps: 30, sides: 5, color: "#efe6d2" })
    })
  }
  for (const x of [-0.22, 0.2, 0.575, 0.9]) b.group({ at: [x, high - 0.022, back + 0.02] }, () => b.tube([[0, 0.012, 0], [0, 0.008, 0.02], [0, -0.004, 0.038], [0, -0.004, 0.05], [0, 0.012, 0.056]], 0.0032, { steps: 20, sides: 8, caps: true, ...BRASS }))
}
// The wools, on their shelf in the corner. A bolt: cloth wound flat on a board, its loose end over it.
const bolt = (long, high, deep, color) => {
  const outline = Array.from({ length: 28 }, (_, i) => {
    const [r, a] = [high / 2, (i / 28) * TAU]
    return [Math.sin(a) * r, Math.sign(Math.cos(a)) * (deep / 2 - r) + Math.cos(a) * r]
  })
  b.group({ at: [0, high / 2, 0], turn: [0, 0, Math.PI / 2] }, () => b.extrude(outline, long, { at: [0, -long / 2, 0], edge: 0.006, color, rough: 0.96, sheen: 0.5, is: "velvet", size: 0.6 }))
}
{
  const { back } = ROOM
  const [from, to] = [2.33, 2.91]
  const deep = 0.4
  const z = back + deep / 2 + 0.03
  const levels = [0.12, 0.54, 0.96, 1.38]
  for (const y of levels) b.box(to - from, 0.03, deep, { at: [(from + to) / 2, y, z], ...OAK })
  for (const x of [from, to]) b.box(0.034, 1.78, deep + 0.02, { at: [x, 0, z], ...OAK })
  b.box(to - from + 0.1, 0.036, deep + 0.06, { at: [(from + to) / 2, 1.78, z], ...OAK, edge: 0.01 })
  let last = 3
  for (const y of levels) {
    let high = 0
    while (high < 0.28) {
      const h = between(0.07, 0.105)
      last = (last + 1 + Math.floor(random() * 4)) % WOOLS.length
      b.group({ at: [(from + to) / 2 + between(-0.02, 0.02), y + 0.03 + high, z + between(-0.01, 0.03)], turn: between(-0.03, 0.03) }, () => bolt(between(0.43, 0.49), h, between(0.24, 0.33), WOOLS[last]))
      high += h * 0.985
    }
  }
}

export const BUILT = b.geometry()
// Where each lies, on a wide window and on a tall one: moved from where it was built, across and forward.
export const TOOLS = [
  { geometry: cutting.geometry(), at: [0, 0], tall: [0.12, 0.85] },
  { geometry: measuring.geometry(), at: [0, 0], tall: [-0.36, 0.82] },
]

// ---------------------------------------------------------------- how it is lit
export const SETTING = {
  sun: 1, ambient: 1.28, fog: 0, shadow: [3.7, 3.7], sunAt: 16, bias: [-0.0004, 0.004], near: 0.05, evenFog: true, soft: 0.8,
  shadeBox: [ROOM.left - 0.1, -0.1, ROOM.back - 0.1, ROOM.right + 0.2, ROOM.high + 0.05, ROOM.front + 0.1], bounce: 1.15, rim: 0,
  picture: { exposure: 1.36, contrast: 1.1, colour: 1.02, bloom: 0.35, reach: 0.12, corners: 0.6, vignette: 0.08 },
}
export const AIR = [{ kind: "dust", count: 160, box: [6, 3, 5], size: 0.0022, drift: 0.05, fall: -0.003, color: "#fff4dc", glow: 0.1, opacity: 0.35, maxPx: 3 }]
export const EVERYTHING = 4
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const LAMPS = []
