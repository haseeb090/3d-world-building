// The town: timber houses, each clad board by board, on footings of stone. A house is built facing
// +z, standing on its own origin with its floor at y = 0, and placed by a group round it.
import * as THREE from "three"
import { seeded } from "./build.js"
import { GLASS, PAINT, TAU, iron, lantern, mix, painted, wood } from "./gear.js"

const plain = { edge: 0 }
const MOSSY = new THREE.Color("#6d6a3c")

// The stretches of a line from `low` to `high` that a list of cuts [from, to] leaves.
function left(low, high, cuts) {
  const out = []
  let from = low
  for (const [a, c] of [...cuts].sort((one, two) => one[0] - two[0])) {
    if (a > from + 0.02) out.push([from, Math.min(a, high)])
    from = Math.max(from, c)
  }
  if (high > from + 0.02) out.push([from, high])
  return out
}

// Flat pieces, each four corners listed the way round that faces out, as one part: [[x, y, z] x 4].
function pieces(b, list, options) {
  const shape = new THREE.BufferGeometry()
  shape.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap(([p, q, r, s]) => [p, q, r, p, r, s]).flat(), 3))
  shape.computeVertexNormals()
  b.add(shape, options)
}

// A clad wall facing +z: `across` wide and `up` high, with a gable `rise` high on it. `holes` are
// [x, y, w, h] from their middle and foot. "along" is lapped weatherboard, "up" board and batten.
function clad(b, across, up, { rise = 0, holes = [], color, style = "along", course = 0.155, random }) {
  const half = (y) => (y <= up || !rise ? across / 2 : Math.max(0, (across / 2) * (1 - (y - up) / rise)))
  const tones = Array.from({ length: 80 }, () => 0.86 + 0.16 * random())
  const tone = new THREE.Color()
  const paint = (step) => `#${tone.set(color).multiplyScalar(tones[Math.abs(step) % 80]).getHexString()}`
  const list = []
  if (style === "along") {
    for (let y = 0; y < up + rise - 0.05; y += course) {
      for (const [from, to] of left(-half(y), half(y), holes.filter(([, foot, , h]) => y + course > foot + 0.02 && y < foot + h - 0.02).map(([x, , w]) => [x - w / 2, x + w / 2]))) {
        const top = Math.min(half(y + course), Math.max(Math.abs(from), Math.abs(to)))
        list.push([[from, y, 0.036], [to, y, 0.036], [Math.min(to, top), y + course, 0.014], [Math.max(from, -top), y + course, 0.014]], [[from, y, 0.012], [to, y, 0.012], [to, y, 0.036], [from, y, 0.036]])
      }
    }
    pieces(b, list, { is: "planks", size: course / 0.2, bump: 0.35, dark: 0.78, light: 1.08, rough: 0.86, paint: (x, y) => paint(Math.round((y - 0.02) / course) * 7) })
    return
  }
  // Built lying down, up along x, so that its boards run up it.
  const gap = across / Math.round(across / 0.2)
  const peak = (x) => (rise ? up + rise * (1 - Math.min(1, Math.abs(x) / (across / 2))) : up)
  for (let step = 0; step <= Math.round(across / gap); step++) {
    const x = -across / 2 + step * gap
    const over = (at, wide) => holes.filter(([hx, , w]) => Math.abs(at - hx) < w / 2 + wide).map(([, foot, , h]) => [foot, foot + h])
    if (step < Math.round(across / gap)) for (const [from, to] of left(0, Math.min(peak(x), peak(x + gap)), over(x + gap / 2, gap * 0.3))) {
      const slant = to > up - 0.01
      list.push([[from, -x, 0.016], [from, -x - gap, 0.016], [slant ? peak(x + gap) : to, -x - gap, 0.016], [slant ? peak(x) : to, -x, 0.016]])
    }
    for (const [from, to] of left(0, peak(x) - 0.02, over(x, -0.01))) {
      const [low, high] = [-x - 0.028, -x + 0.028]
      list.push([[from, high, 0.05], [from, low, 0.05], [to, low, 0.05], [to, high, 0.05]], [[from, high, 0.01], [from, high, 0.05], [to, high, 0.05], [to, high, 0.01]], [[from, low, 0.05], [from, low, 0.01], [to, low, 0.01], [to, low, 0.05]])
    }
  }
  b.group({ turn: [0, 0, Math.PI / 2] }, () => pieces(b, list, { is: "planks", size: gap / 0.2, bump: 0.3, dark: 0.76, light: 1.08, rough: 0.86, paint: (x, y) => paint(Math.round(y / gap) * 5) }))
}

// A window: a cased frame, two sashes with their bars, and behind the glass a little of the
// curtains. Its middle foot is on the origin.
export function windowOf(b, w, h, { trim = PAINT.white, panes = [2, 3], near = true, random = Math.random } = {}) {
  const part = { ...painted(trim, { rough: 0.45 }), edge: near ? 0.006 : 0 }
  const cloth = random() < 0.7
  b.add(near ? new THREE.PlaneGeometry(w, h, 6, 5) : new THREE.PlaneGeometry(w, h), { at: [0, h / 2, 0.012], ...GLASS, glow: random() < 0.62 ? GLASS.glow : 0, paint: (x, y) => (cloth && (Math.abs(x) > w * 0.3 || y > h * 0.36) ? "#2c2a24" : GLASS.color) })
  for (const side of [-1, 1]) b.box(0.11, h + 0.04, 0.05, { at: [side * (w / 2 + 0.045), -0.02, 0.045], ...part, grain: "y" })
  b.box(w + 0.3, 0.13, 0.055, { at: [0, h, 0.047], ...part })
  b.box(w + 0.38, 0.03, 0.12, { at: [0, h + 0.13, 0.06], ...part })
  b.box(w + 0.32, 0.05, 0.13, { at: [0, -0.06, 0.065], ...part })
  const bar = { ...painted(trim, { rough: 0.45 }), edge: 0 }
  for (let step = 0; step <= panes[0]; step++) {
    const thick = step === 0 || step === panes[0] ? 0.05 : panes[0] === 2 ? 0.055 : 0.026
    b.box(thick, h, 0.03, { at: [mix(-w / 2 + 0.02, w / 2 - 0.02, step / panes[0]), 0, 0.03], ...bar, grain: "y" })
  }
  for (let step = 0; step <= panes[1]; step++) b.box(w, step % panes[1] ? 0.026 : 0.05, 0.026, { at: [0, mix(0, h - 0.05, step / panes[1]), 0.03], ...bar })
}

// A door of boards or panels in its casing, with a light over it.
export function doorOf(b, w, h, { color = PAINT.sea, trim = PAINT.white, double = false } = {}) {
  const part = { ...painted(trim, { rough: 0.45 }), edge: 0.006 }
  for (const side of [-1, 1]) b.box(0.12, h + 0.02, 0.05, { at: [side * (w / 2 + 0.05), 0, 0.045], ...part, grain: "y" })
  b.box(w + 0.36, 0.15, 0.06, { at: [0, h, 0.05], ...part })
  b.box(w + 0.44, 0.035, 0.16, { at: [0, h + 0.15, 0.08], ...part })
  const leaf = (x, wide) => {
    if (double) {
      const boards = Math.round(wide / 0.16)
      for (let board = 0; board < boards; board++) b.box(wide / boards - 0.008, h - 0.02, 0.03, { at: [x - wide / 2 + (board + 0.5) * (wide / boards), 0.01, 0.02], ...painted(color), edge: 0.006, grain: "y" })
      for (const y of [0.25, h * 0.5, h - 0.35]) b.box(wide - 0.06, 0.12, 0.03, { at: [x, y, 0.045], ...painted(color, { dark: 0.8 }), edge: 0.006 })
      for (const y of [0.31, h - 0.29]) b.box(wide * 0.6, 0.035, 0.012, { at: [x + (x < 0 ? -1 : 1) * wide * 0.16, y, 0.063], ...iron(PAINT.black), edge: 0.003 })
      return
    }
    b.box(wide, h - 0.02, 0.04, { at: [x, 0.01, 0.015], ...painted(color), edge: 0.004, grain: "y" })
    for (const [y, tall] of [[0.14, h * 0.32], [h * 0.48, h * 0.4]]) for (const side of [-1, 1]) b.box(wide * 0.34, tall, 0.018, { at: [x + side * wide * 0.21, y, 0.036], ...painted(color, { dark: 0.8 }), edge: 0.008, grain: "y" })
    b.ball(0.028, { at: [x + wide * 0.4, h * 0.45, 0.06], color: PAINT.brass, is: "polished", detail: 2 })
  }
  if (double) for (const side of [-1, 1]) leaf(side * (w / 4), w / 2 - 0.01)
  else leaf(0, w)
}

// One slope of a roof, lying in the plane y = 0 with its eaves toward +z: `w` along the ridge, `l`
// down the slope from it.
function slope(b, w, l, { kind, color, near, seed }) {
  const random = seeded(seed)
  if (kind === "pantile" && near) {
    // Pantiles: each course a run of waves, its lower edge standing on the one below.
    const waves = Math.round(w / 0.23)
    const courses = Math.round(l / 0.34)
    const rows = []
    for (let course = 0; course < courses; course++) for (const [share, lift] of [[0, 0.012], [0.995, 0.04]]) rows.push(Array.from({ length: waves * 3 + 1 }, (_, step) => {
      const a = (step / 3) * TAU
      return [mix(-w / 2, w / 2, step / (waves * 3)), 0.075 + lift + 0.026 * Math.cos(a) + 0.008 * Math.sin(a), ((course + share) / courses) * l]
    }))
    b.skin(rows, { fine: 1, color, is: "clay", size: 1.6, rough: 0.82, dark: 0.55, light: 1.2 })
  } else if (kind === "turf") {
    b.box(w, 0.2, l, { at: [0, 0.02, l / 2], color: "#4d4a33", is: "soil" })
    b.skin(Array.from({ length: 9 }, (_, row) => Array.from({ length: 15 }, (_, step) => [mix(-w / 2 + 0.02, w / 2 - 0.02, step / 14), 0.22 + 0.06 * random(), mix(0, l - 0.03, row / 8)])), { fine: 1, flip: true, color: "#6b7a38", is: "turf", size: 0.8 })
    return
  } else {
    // Slates: courses of them, the foot of each standing on the one below. No two are one colour.
    const courses = Math.round(l / (near ? 0.225 : 0.45))
    const across = Math.round(w / (near ? 0.36 : 0.72))
    const [list, tones] = [[], []]
    const tone = new THREE.Color()
    for (let course = 0; course < courses; course++) for (let slate = 0; slate < across; slate++) {
      const [from, to, up] = [(course / courses) * l, ((course + 1) / courses) * l, 0.082 + 0.012 * random()]
      const shift = course % 2 ? 0.5 : 0
      const [a, c] = [slate + shift, slate + shift + 1].map((at) => -w / 2 + (Math.min(at, across) / across) * w)
      const own = tone.set(color).multiplyScalar(0.72 + 0.5 * random()).lerp(MOSSY, 0.3 * random() ** 3)
      const paint = `#${own.getHexString()}`
      if (c - a > 0.01) for (const quad of [[[a, 0.07, from], [a, up, to], [c, up, to], [c, 0.07, from]], [[a, up, to], [a, 0.05, to], [c, 0.05, to], [c, up, to]]]) list.push(quad), tones.push(paint)
    }
    let corner = 0
    pieces(b, list, { is: "concrete", size: 0.4, rough: 0.55, bump: 0.8, dark: 0.8, light: 1.1, paint: () => tones[Math.floor(corner++ / 6)] })
  }
  b.box(w - 0.02, 0.07, l - 0.02, { at: [0, -0.005, l / 2], ...wood(PAINT.tar), ...plain })
}

function chimney(b, { h = 1.5, w = 0.62, pots = 2 } = {}) {
  const brick = { color: "#7b3a2a", is: "brick", with: "#b9b0a0", size: 0.75, rough: 0.9 }
  b.box(w, h, w * 0.8, { ...brick, ...plain })
  b.box(w + 0.1, 0.09, w * 0.8 + 0.1, { at: [0, h - 0.2, 0], ...brick, ...plain })
  b.box(w + 0.18, 0.1, w * 0.8 + 0.18, { at: [0, h - 0.11, 0], color: PAINT.granite, is: "concrete", edge: 0.015 })
  for (let pot = 0; pot < pots; pot++) b.lathe([[0.085, 0], [0.095, 0.05], [0.075, 0.3], [0.09, 0.34], [0.07, 0.34], [0.06, 0.05]], { at: [(pot - (pots - 1) / 2) * 0.28, h - 0.02, 0], color: "#9a5a35", is: "clay", sides: 12 })
  b.box(w + 0.08, 0.16, w * 0.8 + 0.08, { at: [0, h * 0.18, 0], color: "#5d6468", is: "patina", metal: 0.6, edge: 0.01 })
}

// A house. `w` along its front and `d` from front to back; `h` to the eaves and `rise` on to the
// ridge; `gable` "front" turns the ridge to run from front to back.
export function house(b, { w = 6.4, d = 5.4, h = 3.1, rise = 2.5, wall = PAINT.oxblood, trim = PAINT.white, style = "along", gable = "side", roof = { kind: "slate", color: "#5b6468" }, door = 0, doorColor = PAINT.sea, double = false, floors = 1, windows, sides = true, stack = [0.2], pots = 2, plinth = 1.6, porch = false, loft = false, near = true, lamp = near, seed = 1 }) {
  const random = seeded(seed)
  const front = gable === "front"
  const deep = 0.36 // how far the eaves stand out
  // The dark inside of it, that lets no light through, and the stone it stands on.
  b.box(w - 0.04, h, d - 0.04, { color: "#14120f", ...plain })
  b.extrude(front ? [[-w / 2 + 0.03, 0], [w / 2 - 0.03, 0], [0, -rise + 0.06]] : [[-d / 2 + 0.03, 0], [d / 2 - 0.03, 0], [0, -rise + 0.06]], (front ? d : w) - 0.06, { at: front ? [0, h, -d / 2 + 0.03] : [-w / 2 + 0.03, h, 0], turn: front ? [Math.PI / 2, 0, 0] : [Math.PI / 2, Math.PI / 2, 0], color: "#14120f" })
  if (plinth) b.box(w + 0.16, plinth, d + 0.16, { at: [0, -plinth, 0], color: PAINT.granite, is: "cobble", with: "#4a4a48", size: 1.15, rough: 0.9, dark: 0.7, ...plain })
  // Its four walls, with what is let into each.
  const walls = [[w, front, [0, 0, d / 2], 0, "front"], [w, front, [0, 0, -d / 2], Math.PI, "back"], [d, !front, [w / 2, 0, 0], Math.PI / 2, "right"], [d, !front, [-w / 2, 0, 0], -Math.PI / 2, "left"]]
  for (const [across, gabled, at, turn, name] of walls) b.group({ at, turn }, () => {
    const holes = []
    const put = []
    const window = (x, y, ww = 0.86, hh = 1.18, panes) => {
      holes.push([x, y, ww, hh])
      put.push(() => b.group({ at: [x, y, 0] }, () => windowOf(b, ww, hh, { trim, near, panes, random })))
    }
    if (name === "front") {
      const wide = double ? 2.1 : 0.96
      if (door !== null) {
        holes.push([door, 0, wide, double ? 2.45 : 2.05])
        put.push(() => b.group({ at: [door, 0, 0] }, () => doorOf(b, wide, double ? 2.45 : 2.05, { color: doorColor, trim, double })))
      }
      const places = windows ?? [-0.34, 0.34].map((share) => share * w).filter((x) => door === null || Math.abs(x - door) > wide / 2 + 0.75)
      for (const x of places) window(x, 0.88)
      if (floors > 1) for (const x of [-0.34, 0, 0.34]) window(x * w, 2.62 + 0.36, 0.82, 1.1)
    } else if (name !== "back" && sides) {
      for (const x of d > 5 ? [-0.25, 0.25] : [0]) window(x * d, 0.88)
      if (floors > 1) for (const x of d > 5 ? [-0.25, 0.25] : [0]) window(x * d, 2.98, 0.82, 1.1)
    } else if (name === "back") window(0, 0.9)
    if (gabled) {
      if (loft && name === "front") {
        holes.push([0, h + 0.1, 1.05, 1.35])
        put.push(() => b.group({ at: [0, h + 0.1, 0] }, () => doorOf(b, 1.05, 1.35, { color: doorColor, trim, double: true })))
        put.push(() => {
          b.box(0.16, 0.18, 1.5, { at: [0, h + 1.75, 0.72], ...wood(PAINT.tar), grain: "z", edge: 0.012 })
          b.tube([[0, h + 1.74, 1.3], [0, h + 1.35, 1.3]], 0.012, { ...iron(PAINT.black), steps: 2 })
          b.ball(0.1, { at: [0, h + 1.28, 1.3], scale: [0.6, 1, 0.6], ...wood(PAINT.oak), detail: 2 })
        })
      } else if (rise > 1.7) window(0, h + 0.18, 0.72, 0.95, [2, 2])
    }
    clad(b, across, h, { rise: gabled ? rise : 0, holes, color: wall, style, course: near ? 0.155 : 0.2, random })
    for (const make of put) make()
    for (const side of [-1, 1]) b.box(0.13, h, 0.05, { at: [side * (across / 2 - 0.035), -0.02, 0.045], ...painted(trim, { rough: 0.5 }), edge: near ? 0.008 : 0, grain: "y" })
    b.box(across + 0.06, 0.16, 0.045, { at: [0, -0.06, 0.04], ...painted(trim, { rough: 0.5 }), edge: near ? 0.008 : 0 })
  })
  // The roof: two slopes, a board down each gable, a gutter along each eave, the ridge capped.
  const span = front ? w : d
  const run = (front ? d : w) + deep * 1.5
  const pitch = Math.atan2(rise, span / 2)
  const long = Math.hypot(rise, span / 2) + deep
  b.group({ at: [0, h + rise, 0], turn: front ? Math.PI / 2 : 0 }, () => {
    for (const side of [0, 1]) b.group({ turn: [0, side * Math.PI, 0] }, () => b.group({ turn: [pitch, 0, 0] }, () => {
      slope(b, run, long, { ...roof, near, seed: seed + side })
      for (const end of [-1, 1]) {
        b.box(0.045, 0.24, long + 0.02, { at: [end * (run / 2 + 0.012), -0.12, long / 2], ...painted(trim, { rough: 0.5 }), edge: near ? 0.008 : 0, grain: "z" })
        b.box(0.09, 0.03, long + 0.02, { at: [end * (run / 2 + 0.02), 0.115, long / 2], ...painted(trim, { rough: 0.5 }), ...plain, grain: "z" })
      }
      b.box(run, 0.16, 0.035, { at: [0, -0.1, long - 0.01], ...painted(trim, { rough: 0.5 }), ...plain })
      b.tube([[-run / 2, -0.02, long + 0.07], [run / 2, -0.03, long + 0.07]], 0.06, { color: "#4b5356", is: "patina", metal: 0.4, rough: 0.5, steps: 2, sides: 8 })
    }))
    b.tube([[-run / 2 - 0.03, 0.07, 0], [run / 2 + 0.03, 0.07, 0]], 0.095, roof.kind === "turf" ? { ...wood(PAINT.weathered), steps: 2, sides: 8, caps: true } : { color: roof.color, is: "clay", rough: 0.8, dark: 0.7, steps: 2, sides: 8, caps: true })
    stack.forEach((share, index) => b.group({ at: [share * run, -0.75, 0] }, () => chimney(b, { h: 1.75, pots: index ? 1 : pots })))
  })
  // A pipe from the gutter down one corner of the front.
  if (!front && near) b.tube([[w / 2 + 0.03, h - 0.12, d / 2 + 0.36], [w / 2 + 0.05, h - 0.3, d / 2 + 0.12], [w / 2 + 0.05, 0.25, d / 2 + 0.1], [w / 2 + 0.05, 0.06, d / 2 + 0.24]], 0.042, { color: "#4b5356", is: "patina", metal: 0.4, rough: 0.5, steps: 24, sides: 7 })
  if (door !== null) {
    if (!double) for (let step = 0; step < 3; step++) b.box(1.5 - step * 0.02, 0.19, 0.36 * (3 - step) + 0.1, { at: [door, -0.02 - 0.19 * (step + 1) + 0.0, d / 2 + (0.36 * (3 - step)) / 2 + 0.05], scale: [1 + step * 0.0, 1, 1], color: PAINT.granite, is: "concrete", rough: 0.85, dark: 0.7, edge: 0.02 })
    if (porch) {
      for (const side of [-1, 1]) {
        b.box(0.09, 2.3, 0.09, { at: [door + side * 0.85, -0.04, d / 2 + 0.95], ...painted(trim), edge: 0.01, grain: "y" })
        b.tube([[door + side * 0.85, 1.9, d / 2 + 0.95], [door + side * 0.6, 2.25, d / 2 + 0.95]], 0.03, { ...painted(trim), steps: 3, sides: 6 })
      }
      b.group({ at: [door, 3.0, d / 2 + 0.55], turn: Math.PI / 2 }, () => {
        for (const side of [0, 1]) b.group({ turn: [0, side * Math.PI, 0] }, () => b.group({ turn: [0.62, 0, 0] }, () => slope(b, 1.25, 1.28, { ...roof, near, seed: seed + 5 })))
      })
    }
    if (lamp) b.group({ at: [door + (double ? 1.42 : 0.82), 2.15, d / 2 + 0.24] }, () => {
      b.tube([[0, 0.3, -0.2], [0, 0.42, -0.08], [0, 0.34, 0]], 0.014, { ...iron(PAINT.black), steps: 8, sides: 5 })
      lantern(b, { h: 0.32 })
    })
  }
}

// Stairs up the rock, from one place to a higher one, with a rail each side.
export function stair(b, from, to, { wide = 1.1, color = PAINT.weathered, rail = PAINT.white } = {}) {
  const [dx, dy, dz] = to.map((value, axis) => value - from[axis])
  const run = Math.hypot(dx, dz)
  const steps = Math.max(2, Math.round(dy / 0.19))
  b.group({ at: from, turn: Math.atan2(dx, dz) }, () => {
    const lean = Math.atan2(dy, run)
    for (let step = 0; step < steps; step++) b.box(wide, 0.05, run / steps + 0.05, { at: [0, ((step + 1) / steps) * dy - 0.05, ((step + 0.5) / steps) * run], ...wood(color), edge: 0.006 })
    // (Boarded under the treads: the shadow of open ones is finer than shadows are drawn here.)
    b.box(wide, 0.02, Math.hypot(run, dy), { at: [0, dy / 2 - 0.2, run / 2], turn: [-lean, 0, 0], ...wood(color), ...plain, grain: "z" })
    for (const side of [-1, 1]) {
      b.box(0.06, 0.26, Math.hypot(run, dy), { at: [side * (wide / 2 + 0.03), dy / 2 - 0.2, run / 2], turn: [-lean, 0, 0], ...wood(color), ...plain, grain: "z" })
      b.box(0.06, 0.08, Math.hypot(run, dy), { at: [side * (wide / 2 + 0.03), dy / 2 + 0.92, run / 2], turn: [-lean, 0, 0], ...painted(rail), edge: 0.01, grain: "z" })
      const posts = Math.max(2, Math.round(run / 1.4))
      for (let post = 0; post <= posts; post++) b.box(0.07, 1.25, 0.07, { at: [side * (wide / 2 + 0.03), (post / posts) * dy - 0.25, (post / posts) * run], ...painted(rail), ...plain, grain: "y" })
    }
  })
}

