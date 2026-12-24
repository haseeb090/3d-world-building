// The fronts of a street: what a house shows to the road. Each is built facing +z, with x running
// along it from 0 and y up from the pavement; world.js stands it by the road and turns it round.
// `b` takes what is solid and `glass` the panes, which are drawn after everything else (Evening.js).
import * as THREE from "three"

// A moulding: an outline of [out, up] points drawn along x, as a plasterer runs one.
export function moulding(b, wide, outline, options) {
  const shape = new THREE.Shape(outline.map(([out, up]) => new THREE.Vector2(out, up)))
  b.add(new THREE.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(wide, 0, 0), options)
}
const CORNICE = [[0, 0], [0.05, 0], [0.05, 0.04], [0.075, 0.06], [0.09, 0.1], [0.17, 0.1], [0.17, 0.15], [0.19, 0.17], [0.215, 0.21], [0.23, 0.26], [0.23, 0.28], [0, 0.32]]
export const cornice = (b, wide, size, options) => moulding(b, wide, CORNICE.map(([out, up]) => [out * size, up * size]), options)

// A pane, a hair in front of what it is let into.
export const pane = (glass, w, h, options) => glass.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), options)

// A frame of four bars round a w by h opening, standing on its origin.
function frame(b, w, h, bar, deep, options) {
  const { at: [x, y, z], ...rest } = options
  for (const side of [-1, 1]) b.box(bar, h, deep, { ...rest, at: [x + side * (w - bar) / 2, y, z] })
  for (const up of [0, h - bar]) b.box(w - bar * 2, bar, deep, { ...rest, at: [x, y + up, z] })
}

// A lit wall or a blind seen through a window: bright by the lamp (at [x, up] of it), and falling away.
export function glowing(b, w, h, { lamp = [0, 0.4], color = "#f0b257", dim = "#6b3f17", reach = 1.1, glow = 0.7, ...place }) {
  const [near, far] = [new THREE.Color(color), new THREE.Color(dim)]
  const rows = Array.from({ length: 8 }, (_, row) => Array.from({ length: 7 }, (_, step) => [(step / 6 - 0.5) * w, (row / 7) * h, 0]))
  b.skin(rows, { fine: 1, flip: true, rough: 0.9, glow, ...place, paint: (x, y) => `#${near.clone().lerp(far, Math.min(1, Math.hypot(x - lamp[0] * w, y - lamp[1] * h) / reach) ** 0.8).getHexString()}` })
}

// A sash window in its opening: reveal, frame, bars, sill, head, and what is behind it.
// (Never nearer than a storey up, so its edges are left as they are cut.)
function sash(b, { x, y, w, h, bar, stone, head, lit, shutter, lean }) {
  const wood = { is: "painted", color: bar, rough: 0.4, edge: 0 }
  // Dark glass looks back at the street, each pane a little out of true with the next. A lit one
  // shows its blind.
  if (lit) {
    const over = lean > 0 ? 0.2 : -0.22
    glowing(b, w, h, { at: [x, y, -0.29], lamp: [over, 0.62], reach: 1.2 })
    b.cylinder(0.004, 0.004, 0.42, { at: [x + over * w, y + h * 0.72, -0.265], sides: 4, color: "#1c1208" })
    b.cone(0.13, 0.14, { at: [x + over * w, y + h * 0.65, -0.26], sides: 14, color: "#3a2410", scale: [1, 1, 0.3] })
    b.ball(0.035, { at: [x + over * w, y + h * 0.645, -0.255], detail: 1, color: "#ffe2a8", glow: 5 })
    for (const side of [-1, 1]) b.skin(Array.from({ length: 2 }, (_, row) => Array.from({ length: 9 }, (_, fold) => [side * (w * 0.5 - fold * w * 0.034), row * h, 0.02 * Math.cos(fold * 2.4)])), { at: [x, y, -0.23], flip: side > 0, fine: [1, 2], color: "#a8793c", glow: 0.3, rough: 0.9 })
  } else for (const half of [0, 1]) b.box(w, h / 2, 0.01, { at: [x, y + half * h / 2, -0.24 + half * 0.03], turn: [lean * 0.4, lean, 0], edge: 0, color: "#070b0d", rough: 0.05 })
  frame(b, w, h, 0.055, 0.07, { ...wood, at: [x, y, -0.2] })
  b.box(w - 0.1, 0.045, 0.06, { ...wood, at: [x, y + h / 2 - 0.02, -0.18] })
  b.box(0.026, h - 0.1, 0.04, { ...wood, at: [x, y + 0.05, -0.19] })
  b.box(w + 0.26, 0.085, 0.24, { at: [x, y - 0.085, 0.02], is: "concrete", color: stone, rough: 0.4, edge: 0 })
  if (head === "hood") {
    b.box(w + 0.2, 0.2, 0.06, { at: [x, y + h, 0.02], is: "plaster", color: stone, edge: 0 })
    b.group({ at: [x - w / 2 - 0.18, y + h + 0.2, 0] }, () => cornice(b, w + 0.36, 0.72, { is: "plaster", color: stone, rough: 0.5 }))
    for (const side of [-1, 1]) b.box(0.09, 0.26, 0.13, { at: [x + side * (w / 2 + 0.06), y + h - 0.05, 0.05], is: "plaster", color: stone, edge: 0 })
  } else {
    for (const side of [-1, 1]) b.box(w / 2 + 0.12, 0.25, 0.05, { at: [x + side * (w / 4 + 0.09), y + h, 0.012], is: "concrete", color: stone, rough: 0.45, edge: 0 })
    b.box(0.17, 0.31, 0.1, { at: [x, y + h - 0.02, 0.02], is: "concrete", color: stone, rough: 0.45, edge: 0 })
  }
  if (shutter) for (const side of [-1, 1]) {
    const leaf = w / 2
    b.group({ at: [x + side * (w / 2 + leaf / 2 + 0.03), y, 0.035], turn: [0, side * 0.06, 0] }, () => {
      const paint = { is: "painted", color: shutter, rough: 0.42, edge: 0 }
      frame(b, leaf, h, 0.06, 0.04, { ...paint, at: [0, 0, 0] })
      b.box(leaf - 0.1, 0.06, 0.04, { ...paint, at: [0, h * 0.46, 0] })
      for (let slat = 0; slat < 16; slat++) b.box(leaf - 0.12, 0.07, 0.008, { ...paint, at: [0, 0.07 + (slat * (h - 0.16)) / 16, 0], turn: [-0.62, 0, 0] })
    })
  }
}

// The house over the shop. `wall` is what it is built of ({ color, is, with }), `bays` how many
// windows go across, `floors` how many up; `lit` lists the [floor, bay] whose lamps are on.
export function house(b, { wide, base = 3.75, floors = 3, bays = 3, wall, stone = "#8b877c", bar = "#c9c4b4", window: [w, h] = [0.98, 1.72], head, shutter, lit = [], balcony = -1, iron = "#0d1112", pipe = 0.16, seed = 1 }) {
  const top = base + floors * 3
  for (let floor = 0; floor < floors; floor++) {
    const up = base + floor * 3
    const xs = Array.from({ length: bays }, (_, bay) => (wide * (bay + 0.5)) / bays)
    b.wall([0, -0.15], [wide, -0.15], 3, { ...wall, thick: 0.3, base: up, openings: xs.map((x) => ({ at: x - w / 2, width: w, sill: 0.72, head: 0.72 + h })) })
    xs.forEach((x, bay) => {
      const on = lit.some(([f, at]) => f === floor && at === bay)
      sash(b, { x, y: up + 0.72, w, h, bar, stone, head, shutter: shutter && floor < 2 && shutter, lit: on && "#e8a24a", lean: 0.03 * Math.sin((bay + 1) * 5.1 + floor * 3.7 + seed) })
    })
    if (floor === balcony) xs.forEach((x) => railing(b, { x, y: up + 0.55, w: w + 0.5, iron, stone }))
  }
  // A string course over the shop, and the cornice with its brackets.
  b.group({ at: [0, base - 0.02, 0] }, () => moulding(b, wide, [[0, 0], [0.06, 0.03], [0.09, 0.09], [0.09, 0.13], [0, 0.17]], { is: "concrete", color: stone, rough: 0.45 }))
  b.box(wide, 0.34, 0.05, { at: [wide / 2, top - 0.36, 0.02], is: "plaster", color: stone })
  for (let at = 0.24; at < wide; at += 0.42) b.box(0.13, 0.22, 0.24, { at: [at, top - 0.2, 0.1], is: "plaster", color: stone, edge: 0.03 })
  b.group({ at: [0, top, 0] }, () => cornice(b, wide, 1.7, { is: "plaster", color: stone, rough: 0.5 }))
  b.box(wide, 0.5, 0.25, { at: [wide / 2, top + 0.5, -0.12], ...wall })
  b.box(wide, 0.08, 0.34, { at: [wide / 2, top + 1, -0.12], is: "concrete", color: stone })
  // The rain goes down the front in its own pipe.
  const x = pipe
  const metal = { is: "painted", color: iron, rough: 0.3 }
  b.box(0.24, 0.2, 0.18, { at: [x, top - 0.5, 0.18], ...metal, edge: 0.02 })
  b.tube([[x, top - 0.45, 0.18], [x, top - 0.8, 0.14], [x, top - 1.1, 0.1], [x, 4, 0.1], [x, 3.9, 0.12], [x, 3.7, 0.27], [x, 3.4, 0.28], [x, 0.35, 0.28], [x, 0.18, 0.32], [x, 0.08, 0.42]], 0.045, { steps: 60, sides: 10, ...metal })
  for (let up = 0.9; up < top - 1; up += 1.9) b.box(0.14, 0.05, up < 3.6 ? 0.3 : 0.14, { at: [x, up, up < 3.6 ? 0.15 : 0.07], ...metal })
}

// A stack of chimneys, standing on its origin.
export function chimney(b, { at, wide = 1.4, tall = 2, pots = 3, wall }) {
  b.group({ at }, () => {
    b.box(wide, tall, 0.6, { ...wall, edge: 0 })
    b.box(wide + 0.14, 0.14, 0.74, { at: [0, tall - 0.34, 0], ...wall, edge: 0 })
    b.box(wide + 0.1, 0.1, 0.7, { at: [0, tall, 0], is: "concrete", color: "#6d6b62", edge: 0 })
    for (let pot = 0; pot < pots; pot++) b.lathe([[0.15, 0], [0.13, 0.06], [0.105, 0.12], [0.1, 0.42], [0.135, 0.48], [0.12, 0.56], [0.09, 0.56]], { at: [((pot + 0.5) / pots - 0.5) * wide, tall + 0.1, 0], sides: 10, is: "clay", color: "#6f4a34" })
  })
}

// An iron rail before a window, on a stone shelf.
function railing(b, { x, y, w, iron, stone }) {
  const metal = { is: "painted", color: iron, rough: 0.35, edge: 0 }
  b.box(w, 0.1, 0.42, { at: [x, y, 0.2], is: "concrete", color: stone, rough: 0.4, edge: 0.02 })
  const run = [[x - w / 2 + 0.03, 0.02], [x - w / 2 + 0.03, 0.37], [x + w / 2 - 0.03, 0.37], [x + w / 2 - 0.03, 0.02]]
  for (const up of [0.18, 0.95]) for (let part = 0; part < 3; part++) b.tube([[run[part][0], y + up, run[part][1]], [run[part + 1][0], y + up, run[part + 1][1]]], up > 0.5 ? 0.016 : 0.009, { steps: 1, sides: 6, ...metal })
  const count = Math.round(w / 0.115)
  for (let bar = 0; bar <= count; bar++) {
    const at = x - w / 2 + 0.03 + (bar * (w - 0.06)) / count
    b.cylinder(0.007, 0.007, 0.86, { at: [at, y + 0.09, 0.37], sides: 5, ...metal })
    if (bar % 2) b.tube(Array.from({ length: 9 }, (_, step) => [at + 0.045 * Math.cos(step * 0.785), y + 0.72 + 0.045 * Math.sin(step * 0.785), 0.37]), 0.005, { steps: 12, sides: 4, ...metal })
  }
}

// The shop below: a timber front with its door let back into it. Gives back where its windows are,
// [from, to] along x, so that its room can dress them.
export function shopfront(b, glass, { wide, paint, trim, gilt = "#c79a4a", door = 1, sill = 0.55, head = 2.78, bars = 1 }) {
  const wood = { is: "painted", color: paint, rough: 0.26 }
  const pale = { is: "painted", color: trim || paint, rough: 0.3 }
  const brass = { is: "polished", color: gilt }
  // Stone at each end and over it: the house stands on these.
  for (const x of [0.13, wide - 0.13]) b.box(0.26, 3.05, 0.3, { at: [x, 0, -0.15], is: "concrete", color: "#5d5c57" })
  b.box(wide, 0.74, 0.3, { at: [wide / 2, 3.03, -0.15], is: "concrete", color: "#4b4a46" })
  for (const x of [0.2, wide - 0.2]) {
    b.box(0.34, 2.92, 0.1, { at: [x, 0, 0.05], ...wood, edge: 0.012 })
    b.box(0.4, 0.34, 0.15, { at: [x, 0, 0.075], ...wood, edge: 0.016 })
    frame(b, 0.22, 2.2, 0.022, 0.02, { ...pale, at: [x, 0.5, 0.105] })
    b.box(0.4, 0.08, 0.17, { at: [x, 2.84, 0.085], ...pale, edge: 0.016 })
    // The scroll that carries the end of the cornice.
    moulding(b, 0.24, [[0.04, 0], [0.13, 0.05], [0.12, 0.16], [0.17, 0.28], [0.24, 0.4], [0.25, 0.5], [0.04, 0.5]], { ...wood, at: [x - 0.12, 2.92, 0] })
  }
  // The board the name is on, leaning out a little to be read from the pavement.
  b.box(wide - 0.68, 0.44, 0.05, { at: [wide / 2, 2.94, 0.05], turn: [0.06, 0, 0], ...wood, edge: 0.01 })
  frame(b, wide - 0.72, 0.4, 0.02, 0.012, { ...brass, at: [wide / 2, 2.96, 0.086] })
  b.group({ at: [0.02, 3.42, 0.02] }, () => cornice(b, wide - 0.04, 1.05, { ...pale, rough: 0.3 }))

  const [left, right] = [door - 0.6, door + 0.6]
  const windows = [[0.37, left], [right, wide - 0.37]].filter(([from, to]) => to - from > 0.5)
  for (const [from, to] of windows) {
    const w = to - from
    const x = (from + to) / 2
    b.box(w, sill, 0.09, { at: [x, 0, 0], ...wood })
    const panels = Math.max(1, Math.round(w / 1.05))
    for (let panel = 0; panel < panels; panel++) frame(b, w / panels - 0.12, sill - 0.18, 0.03, 0.025, { ...pale, at: [from + ((panel + 0.5) * w) / panels, 0.1, 0.05] })
    b.box(w + 0.06, 0.055, 0.2, { at: [x, sill, 0.05], ...pale, edge: 0.012 })
    frame(b, w, head - sill - 0.05, 0.06, 0.08, { ...wood, at: [x, sill + 0.05, 0] })
    const lights = Math.max(1, Math.round(w / 1.25))
    for (let bar = 1; bar < lights; bar++) b.box(0.045, head - sill - 0.1, 0.07, { at: [from + (bar * w) / lights, sill + 0.05, 0], ...wood })
    if (bars) b.box(w - 0.08, 0.045, 0.07, { at: [x, 2.26, 0], ...wood })
    if (bars > 1) for (let bar = 1; bar < lights * 3; bar++) b.box(0.022, head - 2.3, 0.04, { at: [from + (bar * w) / (lights * 3), 2.29, 0], ...wood })
    pane(glass, w - 0.08, head - sill - 0.12, { at: [x, sill + 0.09, 0.012] })
    // The shelf inside that is dressed.
    b.box(w, 0.05, 0.72, { at: [x, sill, -0.41], is: "wood", color: "#6b4a2c" })
  }

  // The door, a step back out of the rain.
  const back = -0.86
  b.box(right - left, 0.14, 1.0, { at: [door, -0.02, -0.4], is: "terrazzo", color: "#565a58", with: "#83837a", rough: 0.24 })
  b.box(right - left, 0.05, 0.9, { at: [door, head - 0.02, -0.42], ...wood })
  for (const side of [-1, 1]) {
    const x = door + side * 0.6
    b.box(0.06, sill, 0.84, { at: [x, 0, -0.44], ...wood })
    b.box(0.07, head - sill, 0.07, { at: [x, sill, 0], ...wood })
    b.box(0.07, head - sill, 0.07, { at: [x, sill, back + 0.03], ...wood })
    pane(glass, 0.8, head - sill - 0.04, { at: [x, sill, -0.42], turn: [0, side * -Math.PI / 2, 0] })
    b.box(0.13, 2.76, 0.06, { at: [door + side * 0.53, 0.12, back], ...wood })
  }
  b.box(0.94, 0.07, 0.07, { at: [door, 2.2, back], ...wood })
  pane(glass, 0.9, 0.5, { at: [door, 2.27, back + 0.01] })
  pane(glass, 0.74, 1.28, { at: [door, 0.81, back + 0.005] })
  b.group({ at: [door, 0.12, back] }, () => {
    b.box(0.92, 0.62, 0.045, { at: [0, 0.02, 0], ...wood })
    frame(b, 0.68, 0.36, 0.03, 0.02, { ...pale, at: [0, 0.18, 0.025] })
    b.box(0.86, 0.13, 0.006, { at: [0, 0.04, 0.027], ...brass, edge: 0 })
    frame(b, 0.92, 1.46, 0.1, 0.045, { ...wood, at: [0, 0.6, 0] })
    b.tube([[0.4, 0.86, 0.03], [0.4, 0.88, 0.08], [0.4, 1.0, 0.09], [0.4, 1.12, 0.08], [0.4, 1.14, 0.03]], 0.011, { ...brass, steps: 20 })
  })
  return windows
}

// An awning wound out over the pavement, its cloth heavy with rain: it hangs between its ribs, and
// drips from its edge.
export function awning(b, { from, to, y = 3.0, out = 1.35, drop = 0.62, cloth, stripe, ribs = 5, seed = 1 }) {
  const wide = to - from
  const across = ribs * 8
  const wave = (u) => Math.sin(Math.PI * ((u * ribs) % 1)) ** 0.8
  const band = (x) => (Math.floor(((x - from) / wide) * ribs * 4) % 2 ? stripe : cloth)
  const rows = []
  for (let row = 0; row <= 8; row++) {
    const v = row / 8
    rows.push(Array.from({ length: across + 1 }, (_, step) => {
      const u = step / across
      return [from + u * wide, y - drop * v - 0.07 * Math.sin(Math.PI * v) * (0.35 + wave(u)) - 0.012 * wave(u), 0.06 + out * v]
    }))
  }
  const wet = { is: "linen", size: 2, rough: 0.4, sheen: 0, through: 0.35, paint: (x) => band(x) }
  b.skin(rows, { ...wet, thick: 0.008, fine: 1, flip: true })
  // Its hanging edge, cut in scallops.
  const edge = rows[8]
  b.skin([0, 0.35, 0.7, 1].map((down) => edge.map(([x, ey, z], step) => {
    const scallop = Math.abs(Math.sin((Math.PI * step) / 4))
    return [x, ey - down * (0.13 + 0.09 * scallop), z + 0.012 * Math.sin(step * 1.7 + seed) * down]
  })), { ...wet, thick: 0.006, fine: 1, flip: true })
  const metal = { is: "brushed", color: "#8f9694" }
  b.cylinder(0.018, 0.018, wide, { at: [from, y - drop - 0.01, out + 0.055], turn: [0, 0, -Math.PI / 2], ...metal })
  b.box(wide + 0.1, 0.14, 0.14, { at: [(from + to) / 2, y - 0.03, 0.05], is: "painted", color: "#141a1b" })
  for (const x of [from + 0.12, to - 0.12]) {
    b.tube([[x, y - 0.75, 0.04], [x, y - 0.72, out * 0.5], [x, y - drop - 0.02, out + 0.04]], 0.014, { ...metal, steps: 10 })
  }
  // Drops gathering along the scallops, ready to fall.
  for (let step = 2; step < across; step += 4) {
    const [x, ey, z] = edge[step]
    b.ball(0.007 + 0.005 * Math.abs(Math.sin(step * 2.3 + seed)), { at: [x, ey - 0.226, z], scale: [1, 1.5, 1], color: "#a9bdb9", rough: 0.04, detail: 1 })
  }
}
