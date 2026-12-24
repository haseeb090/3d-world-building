// The train, part by part: an electric locomotive and the coach that is set down three times behind
// it, with the bogies they ride on. Every car is built along +x (the way it goes), on the rails (y
// = 0) and about its own middle. Metre gauge: narrow, tall, and sharp on a curve.
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { onLine } from "./line.js"

const RED = "#970d14"
const CREAM = "#efe2bf"
const ROOF = "#8d9396"
const IRON = "#26282a"
const STEEL = "#6d7175"
const BRASS = "#b08a45"
const HALF = 1.33 // half the width of a body
const FLOOR = 1
const EAVES = 3.08

export const LOCO = { long: 15.4, pivots: 3.95 }
export const COACH = { long: 18, pivots: 6.2 }
const GAP = 0.55 // between the buffers of two cars
// How far behind the train's nose the middle of each of its cars is.
export const CARS = [LOCO, COACH, COACH, COACH].map((car, index, all) => all.slice(0, index).reduce((sum, { long }) => sum + long + GAP, 0) + car.long / 2)
export const TRAIN = CARS.at(-1) + COACH.long / 2
// Where a car is, its middle `s` metres along the line: it stands on its two pivots, so it lies across
// a curve as a car does, its ends outside the rails and its middle inside them.
export function standing(s, pivots) {
  const [front, back] = [onLine(s + pivots), onLine(s - pivots)]
  return { x: (front[0] + back[0]) / 2, z: (front[2] + back[2]) / 2, turn: -Math.atan2(front[2] - back[2], front[0] - back[0]) }
}

// ---------------------------------------------------------------- shapes
const round = (x, y, w, h, r, Kind = THREE.Path) => {
  const path = new Kind()
  const [a, c, d, e] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2]
  path.moveTo(a + r, d)
  path.lineTo(c - r, d)
  path.absarc(c - r, d + r, r, -Math.PI / 2, 0)
  path.lineTo(c, e - r)
  path.absarc(c - r, e - r, r, 0, Math.PI / 2)
  path.lineTo(a + r, e)
  path.absarc(a + r, e - r, r, Math.PI / 2, Math.PI)
  path.lineTo(a, d + r)
  path.absarc(a + r, d + r, r, Math.PI, Math.PI * 1.5)
  return path
}
const cut = (shape, depth, bevel = 0) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5 })
// Both sides of a car: what `make` builds on the right, and its like on the left.
const bothSides = (b, make) => [0, Math.PI].forEach((turn) => b.group({ turn }, make))

// The side of a car, one plate with its windows cut out of it.
function plate(b, from, to, low, high, holes, options) {
  const shape = new THREE.Shape()
  shape.moveTo(from, low)
  shape.lineTo(to, low)
  shape.lineTo(to, high)
  shape.lineTo(from, high)
  for (const [x, y, w, h, r = 0.09] of holes) shape.holes.push(round(x, y, w, h, r))
  b.add(cut(shape, 0.05), { at: [0, 0, HALF - 0.05], color: RED, is: "riveted", ...options })
}
// A window's rim, standing a little out from the plate.
function rim(b, [x, y, w, h, r = 0.09], options = {}) {
  const shape = round(x, y, w + 0.09, h + 0.09, r + 0.045, THREE.Shape)
  shape.holes.push(round(x, y, w - 0.012, h - 0.012, r))
  b.add(cut(shape, 0.028, 0.008), { at: [0, 0, HALF - 0.012], color: "#a7abab", is: "brushed", rough: 0.46, ...options })
}

// The rounded end of a body, seen from above: from its right side round to its left.
const END = 1.15
const bow = (u) => {
  const turn = u * Math.PI // 0 the right side, 1 the left
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [END * Math.abs(s) ** 0.62, HALF * Math.sign(c) * Math.abs(c) ** 0.62]
}
// How far the end of the locomotive leans back over its lamps.
const lean = (y) => Math.max(0, y - 1.95) * 0.13

function roof(b, straight, end, rise, options) {
  const rows = []
  const across = 12
  const stations = [-1, -0.985, -0.94, -0.84, -0.66, -0.36, 0, 0, 0.36, 0.66, 0.84, 0.94, 0.985, 1]
  stations.forEach((at, index) => {
    const back = index < 7
    const out = Math.abs(at)
    const x = (back ? -1 : 1) * (straight + end * out)
    const wide = (HALF + 0.03) * Math.max(0.02, 1 - out ** 3.2) ** (1 / 3.2)
    const high = rise * Math.max(0.001, 1 - out ** 2.4) ** 0.5
    rows.push(Array.from({ length: across + 1 }, (_, k) => {
      const turn = (k / across) * Math.PI
      return [x, EAVES + high * Math.sin(turn) ** 0.72, wide * Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** 0.72]
    }))
  })
  b.skin(rows, { fine: [1, 2], color: ROOF, is: "painted", rough: 0.42, ...options })
  // Its sheets are joined under narrow strips.
  for (let x = -straight + 0.02; x <= straight; x += (straight * 2 - 0.04) / Math.round((straight * 2) / 1.55)) {
    const over = Array.from({ length: 15 }, (_, k) => {
      const turn = ((k + 0.35) / 14.7) * Math.PI
      return [x, EAVES + rise * Math.sin(turn) ** 0.72, (HALF + 0.03) * Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** 0.72]
    })
    b.tube(over, 0.016, { steps: 28, sides: 5, color: ROOF, is: "painted", rough: 0.42 })
  }
}

const handrail = (b, x, low, high, z = HALF + 0.055) => {
  b.tube([[x, low, z - 0.05], [x, low + 0.03, z], [x, high - 0.03, z], [x, high, z - 0.05]], 0.014, { steps: 8, sides: 6, color: "#d8dadb", is: "polished" })
}
const steps = (b, x, wide) => {
  for (const [y, z] of [[0.42, HALF - 0.06], [0.72, HALF - 0.12]]) b.box(wide, 0.035, 0.24, { at: [x, y, z], color: IRON, rough: 0.7 })
  for (const side of [-1, 1]) b.box(0.03, 0.62, 0.05, { at: [x + (side * wide) / 2, 0.42, HALF - 0.12], color: IRON, rough: 0.7 })
}
const buffers = (b, x) => {
  const way = Math.sign(x)
  b.box(0.16, 0.34, 2.5, { at: [x - way * 0.06, 0.66, 0], color: IRON, is: "painted", rough: 0.5 })
  for (const z of [-0.84, 0.84]) b.group({ at: [x, 0.84, z], turn: [0, 0, (-way * Math.PI) / 2] }, () => {
    b.cylinder(0.12, 0.14, 0.22, { sides: 14, color: IRON, is: "cast" })
    b.cylinder(0.075, 0.075, 0.42, { sides: 12, color: STEEL, is: "polished" })
    b.round(0.2, 0.05, { at: [0, 0.4, 0], edge: 0.02, sides: 20, color: STEEL, is: "brushed", rough: 0.4 })
  })
  // The hook, its links, and the hoses for the brake.
  b.tube([[x, 0.86, 0], [x + way * 0.2, 0.86, 0], [x + way * 0.3, 0.92, 0], [x + way * 0.27, 0.98, 0]], 0.035, { steps: 10, sides: 6, color: STEEL, is: "cast" })
  b.tube([[x + way * 0.2, 0.88, 0], [x + way * 0.32, 0.72, 0.03], [x + way * 0.3, 0.52, 0]], 0.022, { steps: 10, sides: 6, color: STEEL, is: "cast" })
  for (const z of [-0.42, 0.42]) b.tube([[x, 0.74, z], [x + way * 0.17, 0.66, z], [x + way * 0.2, 0.44, z * 1.05], [x + way * 0.1, 0.3, z * 1.1]], 0.026, { steps: 12, sides: 7, color: "#151617", is: "rubber" })
}

// ---------------------------------------------------------------- the locomotive
// { paint, works, glass }: what is lacquered, what is not, and its panes.
export function locomotive() {
  const paint = createBuilder({ edge: 0.008 })
  const b = createBuilder({ edge: 0.008 })
  const glass = createBuilder()
  const straight = LOCO.long / 2 - 0.55 - END
  const cab = [straight - 1.36, 2.52, 0.74, 0.72]
  const door = [straight - 0.52, 2.5, 0.46, 0.76, 0.07]
  const rooms = [-2.7, 0, 2.7].map((x) => [x, 2.5, 1, 0.62, 0.14])
  const holes = [cab, door, [-cab[0], ...cab.slice(1)], [-door[0], ...door.slice(1)], ...rooms]

  for (const turn of [0, Math.PI]) {
    paint.group({ turn }, () => {
      plate(paint, -straight, straight, FLOOR, EAVES, holes)
      for (const [y, h] of [[1.985, 0.06], [1.09, 0.028], [2.985, 0.028]]) paint.box(straight * 2, h, 0.012, { at: [0, y, HALF], edge: 0.004, color: CREAM, is: "painted" })
    })
    b.group({ turn }, () => {
      holes.forEach((hole) => rim(b, hole))
      // Grilles for the motors' air, slat over slat.
      for (const x of [-1.35, 1.35, -3.95, 3.95]) {
        b.box(0.92, 0.66, 0.03, { at: [x, 2.17, HALF - 0.008], color: "#3a1012", rough: 0.6 })
        for (let slat = 0; slat < 9; slat++) b.box(0.88, 0.05, 0.022, { at: [x, 2.195 + slat * 0.07, HALF + 0.016], turn: [0.6, 0, 0], edge: 0.004, color: RED, is: "painted" })
      }
      // The cab's door: its edges, its handle, the rails to climb by.
      for (const side of [1, -1]) {
        const x = side * door[0]
        for (const edge of [-0.36, 0.36]) b.box(0.014, 1.98, 0.006, { at: [x + edge, 1.04, HALF], edge: 0, color: "#4a070b", rough: 0.8 })
        b.box(0.74, 0.014, 0.006, { at: [x, 3.015, HALF], edge: 0, color: "#4a070b", rough: 0.8 })
        b.box(0.12, 0.025, 0.05, { at: [x - side * 0.24, 1.78, HALF], color: "#d8dadb", is: "polished" })
        for (const edge of [-0.46, 0.46]) handrail(b, x + edge, 1.1, 2.75)
        steps(b, x, 0.62)
      }
      b.box(straight * 2 + 0.6, 0.12, 0.05, { at: [0, FLOOR - 0.12, HALF - 0.07], color: IRON, is: "painted", rough: 0.5 })
      // Gutter.
      b.box(straight * 2, 0.035, 0.05, { at: [0, EAVES - 0.01, HALF - 0.005], color: ROOF, is: "painted", rough: 0.4 })
    })
    glass.group({ turn }, () => glass.add(new THREE.PlaneGeometry(straight * 2, 0.95), { at: [0, 2.5, HALF - 0.045], color: "#dfe8e4" }))
  }

  // Its two ends, bowed and leaning back, with the cream band carried round them.
  for (const way of [1, -1]) {
    const face = (u, y) => {
      const [x, z] = bow(u)
      return [way * (straight + x - lean(y) * (x / END)), y, way * z]
    }
    const levels = [FLOOR, 1.3, 1.62, 1.95, 2.25, 2.6, 2.9, EAVES]
    paint.skin(levels.map((y) => Array.from({ length: 25 }, (_, k) => face(k / 24, y))), { fine: 1, flip: true, color: RED, is: "painted" })
    const band = (low, wide) => {
      const strip = (y) => Array.from({ length: 33 }, (_, k) => {
        const [x, , z] = face(k / 32, y)
        const [out, across] = bow(k / 32)
        const far = Math.hypot(out / END, across / HALF)
        return [x + (way * 0.012 * out) / END / far, y, z + (0.012 * way * across) / HALF / far]
      })
      paint.skin([strip(low), strip(low + wide)], { fine: 1, flip: true, color: CREAM, is: "painted" })
    }
    band(1.985, 0.06)
    band(1.09, 0.028)
    // Its two windscreens, bent to the bow: a pane, its rim, a wiper. And its badge.
    const on = (z, y, out) => {
      const x = END * Math.sqrt(1 - Math.abs(z / HALF) ** (2 / 0.62)) ** 0.62
      return [way * (straight + x - lean(y) * (x / END) + out), y, way * z]
    }
    for (const side of [-1, 1]) {
      const [middle, wide, high] = [side * 0.55, 0.42, 0.35]
      b.skin([-1, -0.5, 0, 0.5, 1].map((v) => Array.from({ length: 9 }, (_, k) => on(middle + (k / 4 - 1) * wide, 2.5 + v * high, 0.006))), { fine: 1, flip: way < 0, color: "#0b1013", rough: 0.08 })
      b.tube(Array.from({ length: 40 }, (_, k) => {
        const [c, d] = [Math.cos((k / 40) * 6.2832), Math.sin((k / 40) * 6.2832)]
        return on(middle + Math.sign(c) * Math.abs(c) ** 0.36 * wide, 2.5 + Math.sign(d) * Math.abs(d) ** 0.36 * high, 0.008)
      }), 0.024, { steps: 64, sides: 6, closed: true, color: "#a7abab", is: "brushed", rough: 0.46 })
      b.tube([on(middle, 2.14, 0.02), on(middle - side * 0.1, 2.5, 0.022), on(middle - side * 0.16, 2.68, 0.02)], 0.009, { steps: 6, sides: 5, color: "#101112", rough: 0.5 })
    }
    b.group({ at: on(0, 1.62, 0.004), turn: [0, 0, (-way * Math.PI) / 2] }, () => {
      b.round(0.1, 0.022, { sides: 28, edge: 0.008, color: BRASS, is: "polished", rough: 0.32 })
      b.round(0.075, 0.03, { sides: 24, edge: 0.004, color: RED, is: "painted" })
    })
    // Three lamps, as a train carries them in front.
    const lamp = (x, y, z, r) => b.group({ at: [x, y, z], turn: [0, 0, (-way * Math.PI) / 2] }, () => {
      b.lathe([[r * 0.8, -0.16], [r * 1.12, 0], [r * 1.12, 0.05], [r * 0.96, 0.06], [r * 0.9, 0.02]], { sides: 24, color: "#c9cdce", is: "polished", rough: 0.24 })
      b.ball(1, { detail: 2, at: [0, 0.01, 0], scale: [r * 0.93, 0.045, r * 0.93], color: "#fff2cf", glow: way > 0 ? 2.2 : 0.3, rough: 0.1 })
    })
    for (const u of [0.22, 0.78]) {
      const [x, , z] = face(u, 1.42)
      lamp(x + way * 0.02, 1.42, z, 0.15)
    }
    lamp(way * (straight + END - 0.36), EAVES + 0.2, 0, 0.13)
    b.box(0.3, 0.16, 0.36, { at: [way * (straight + END - 0.52), EAVES + 0.1, 0], color: ROOF, is: "painted", edge: 0.03 })
    buffers(b, way * (LOCO.long / 2 - 0.46))
    // The plough.
    b.skin([0.16, 0.38, 0.62].map((y) => [-1.15, -0.6, 0, 0.6, 1.15].map((z) => [way * (LOCO.long / 2 - 0.5 - Math.abs(z) * 0.32 + 0.1 * (1 - ((y - 0.16) / 0.46) ** 0.5)), y, z])), { fine: [2, 1], thick: 0.02, flip: way > 0, color: "#33363a", is: "painted", rough: 0.6 })
  }

  roof(paint, straight - 0.25, END + 0.17, 0.62)
  // On the roof: the bar the current runs along on its insulators, the resistances under their
  // hoods, the horns, and the feet of the pantographs.
  const insulator = (x, y, z, h = 0.2) => b.lathe([[0.03, 0], [0.075, 0.02], [0.04, 0.05], [0.075, 0.08], [0.04, 0.11], [0.07, 0.14], [0.03, 0.18], [0.03, h]], { at: [x, y, z], sides: 12, color: "#6b3a22", rough: 0.18 })
  for (const x of [-1.9, 0.1, 2.1]) {
    b.box(1.5, 0.3, 1.25, { at: [x, EAVES + 0.52, -0.05], color: "#7d8386", is: "painted", edge: 0.05 })
    for (let slat = 0; slat < 9; slat++) b.box(0.05, 0.2, 1.27, { at: [x - 0.6 + slat * 0.15, EAVES + 0.57, -0.05], color: "#54595c", rough: 0.6, edge: 0.01 })
  }
  for (const x of [-3.1, -0.9, 1.1, 3.1]) insulator(x, EAVES + 0.5, 0.86, 0.22)
  b.tube([[-3.7, EAVES + 0.74, 0.7], [-3.1, EAVES + 0.74, 0.86], [3.1, EAVES + 0.74, 0.86], [3.7, EAVES + 0.74, 0.7]], 0.022, { steps: 20, sides: 6, color: "#a4643c", is: "polished", rough: 0.35 })
  for (const x of [-PANTO, PANTO]) for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) insulator(x + i * 0.62, EAVES + 0.42, j * 0.5, 0.28)
  for (const z of [-0.3, 0.3]) b.lathe([[0.02, -0.34], [0.03, -0.1], [0.05, 0], [0.09, 0.05]], { at: [straight + 0.42, EAVES + 0.52, z], turn: [0, 0, -Math.PI / 2], sides: 12, color: BRASS, is: "polished" })

  // Below: what hangs between the bogies.
  b.box(3.1, 0.62, 2.2, { at: [0, 0.34, 0], color: "#2f3336", is: "painted", rough: 0.5, edge: 0.06 })
  for (const x of [-0.9, 0, 0.9]) bothSides(b, () => b.box(0.74, 0.44, 0.03, { at: [x, 0.42, 1.1], color: "#3b4044", is: "painted", rough: 0.5 }))
  for (const x of [-2.1, 2.1]) b.cylinder(0.2, 0.2, 1.9, { at: [x, 0.66, -0.95], turn: [Math.PI / 2, 0, 0], sides: 16, color: IRON, is: "painted", rough: 0.4 })
  b.box(LOCO.long - 1.2, 0.2, 2.2, { at: [0, FLOOR - 0.16, 0], color: "#1c1e20", rough: 0.8 })
  // Inside: the dark of the engine room, and the cabs with their lamps lit.
  b.box(straight * 2 - 2.6, 1.9, 1.5, { at: [0, FLOOR + 0.05, 0], color: "#3a423d", rough: 0.8 })
  for (const way of [-1, 1]) {
    b.box(0.05, 2, 2.4, { at: [way * (straight - 1.9), FLOOR, 0], color: "#8a7a55", rough: 0.8, glow: 0.12 })
    b.box(1.8, 0.03, 0.5, { at: [way * (straight - 0.9), EAVES - 0.1, 0], color: "#ffe3ae", glow: 1 })
  }
  return { paint: paint.geometry(), works: b.geometry(), glass: glass.geometry() }
}
export const PANTO = 4.5

// ---------------------------------------------------------------- a coach
export function coach() {
  const paint = createBuilder({ edge: 0.008 })
  const b = createBuilder({ edge: 0.01 })
  const glass = createBuilder()
  const straight = COACH.long / 2 - 0.42
  const bays = Array.from({ length: 8 }, (_, index) => (index - 3.5) * 1.78)
  const windows = bays.map((x) => [x, 2.44, 1.32, 0.98, 0.1])
  const doors = [-1, 1].map((way) => [way * (straight - 0.62), 2.36, 0.5, 1.02, 0.08])
  for (const turn of [0, Math.PI]) {
    paint.group({ turn }, () => {
      plate(paint, -straight, straight, FLOOR - 0.05, EAVES, [...windows, ...doors])
      for (const [y, h] of [[1.8, 0.055], [1.1, 0.026], [3, 0.032]]) paint.box(straight * 2 + 0.02, h, 0.012, { at: [0, y, HALF], edge: 0.004, color: CREAM, is: "painted" })
      paint.box(0.05, EAVES - FLOOR + 0.05, 0.2, { at: [straight, FLOOR - 0.05, HALF - 0.1], color: RED, is: "painted" })
      paint.box(0.05, EAVES - FLOOR + 0.05, 0.2, { at: [-straight, FLOOR - 0.05, HALF - 0.1], color: RED, is: "painted" })
    })
    b.group({ turn }, () => {
      for (const window of windows) {
        rim(b, window)
        // The light that tips open at the top.
        b.box(window[2], 0.03, 0.03, { at: [window[0], window[1] + 0.2, HALF - 0.04], color: "#c9cdce", is: "polished", rough: 0.3 })
      }
      doors.forEach((door) => {
        rim(b, door)
        for (const edge of [-0.38, 0.38]) b.box(0.014, 1.98, 0.006, { at: [door[0] + edge, 1.02, HALF], edge: 0, color: "#4a070b", rough: 0.8 })
        for (const edge of [-0.47, 0.47]) handrail(b, door[0] + edge, 1.15, 2.6)
        b.box(0.12, 0.025, 0.05, { at: [door[0] - Math.sign(door[0]) * 0.27, 1.95, HALF], color: "#d8dadb", is: "polished" })
        steps(b, door[0], 0.66)
      })
      b.box(straight * 2, 0.13, 0.05, { at: [0, FLOOR - 0.17, HALF - 0.06], color: IRON, is: "painted", rough: 0.5 })
      b.box(straight * 2, 0.035, 0.05, { at: [0, EAVES - 0.01, HALF - 0.005], color: ROOF, is: "painted", rough: 0.4 })
      // The room behind the windows, panelled.
      plate(b, -straight + 0.06, straight - 0.06, FLOOR, EAVES, [...windows, ...doors], { at: [0, 0, HALF - 0.11], color: "#b07c48", is: "wood", bump: 0.4, glow: 0.12 })
    })
    glass.group({ turn }, () => glass.add(new THREE.PlaneGeometry(straight * 2 - 0.1, 1.2), { at: [0, 2.42, HALF - 0.045], color: "#dfe8e4" }))
  }
  // Its seats, two and two with the way between, back to back; lamps down the middle.
  b.box(straight * 2 - 0.2, 0.04, 2.4, { at: [0, FLOOR - 0.02, 0], color: "#6d4a2c", is: "planks" })
  b.box(straight * 2 - 0.2, 0.03, 2.3, { at: [0, EAVES - 0.03, 0], color: "#e8dcc0", glow: 0.22 })
  const seat = (x, z, way) => b.group({ at: [x, FLOOR, z], turn: way > 0 ? 0 : Math.PI }, () => {
    b.box(0.46, 0.14, 0.92, { at: [0.06, 0.34, 0], color: "#2f5a45", is: "velvet", size: 0.4, edge: 0.05, glow: 0.1 })
    b.box(0.13, 0.78, 0.92, { at: [-0.2, 0.42, 0], turn: [0, 0, 0.12], color: "#2f5a45", is: "velvet", size: 0.4, edge: 0.05, glow: 0.1 })
    b.box(0.14, 0.17, 0.92, { at: [-0.3, 1.13, 0], turn: [0, 0, 0.12], color: "#e6d9b8", edge: 0.04, glow: 0.12 })
    b.box(0.42, 0.34, 0.06, { at: [0.02, 0, 0], color: "#4b3322", edge: 0.01 })
  })
  for (const x of bays) {
    for (const z of [-0.72, 0.72]) {
      seat(x - 0.62, z, 1)
      seat(x + 0.62, z, -1)
      b.box(0.4, 0.03, 0.3, { at: [x, FLOOR + 0.72, z * 1.5], color: "#8a5a34", is: "wood" })
    }
    b.ball(0.1, { detail: 2, at: [x, EAVES - 0.14, 0], color: "#ffdf9e", glow: 2.4 })
    for (const z of [-1.02, 1.02]) b.box(1.3, 0.02, 0.34, { at: [x, EAVES - 0.3, z], color: BRASS, is: "brushed" })
  }
  for (const x of [-(straight - 1.35), straight - 1.35]) b.box(0.05, EAVES - FLOOR - 0.04, 2.5, { at: [x, FLOOR, 0], color: "#a06d3c", is: "wood", glow: 0.14 })
  // Its ends, and the bellows one walks through.
  for (const way of [-1, 1]) {
    paint.box(0.05, EAVES - FLOOR + 0.05, 2 * HALF - 0.2, { at: [way * straight, FLOOR - 0.05, 0], color: RED, is: "painted" })
    for (let fold = 0; fold < 6; fold++) b.box(0.05, 2.15, 1.24, { at: [way * (straight + 0.06 + fold * 0.085), FLOOR - 0.08, 0], edge: 0.02, color: fold % 2 ? "#17191a" : "#2a2d2f", is: "rubber" })
    buffers(b, way * (COACH.long / 2 - 0.4))
  }
  roof(paint, straight - 0.55, 0.62, 0.6)
  for (const x of bays) if (Math.abs(x) > 0.9) b.group({ at: [x, EAVES + 0.57, 0] }, () => {
    b.cylinder(0.09, 0.12, 0.1, { sides: 12, color: ROOF, is: "painted" })
    b.lathe([[0.001, 0.24], [0.1, 0.22], [0.17, 0.15], [0.17, 0.11], [0.1, 0.1]].toReversed(), { sides: 14, scale: [1.5, 1, 1], color: ROOF, is: "painted" })
  })
  // Under the floor.
  b.box(COACH.long - 1.2, 0.18, 2.1, { at: [0, FLOOR - 0.2, 0], color: "#1c1e20", rough: 0.8 })
  for (const [x, long] of [[-1.7, 1.9], [1.5, 1.3]]) bothSides(b, () => b.box(long, 0.42, 0.7, { at: [x, 0.42, 0.72], color: "#2f3336", is: "painted", rough: 0.5, edge: 0.03 }))
  for (const z of [-0.5, 0.5]) b.cylinder(0.17, 0.17, 1.6, { at: [2.6, 0.62, z], turn: [0, 0, -Math.PI / 2], sides: 14, color: IRON, is: "painted", rough: 0.4 })
  bothSides(b, () => b.tube([[-4.4, 0.8, 1.05], [-2.9, 0.4, 1.05], [2.9, 0.4, 1.05], [4.4, 0.8, 1.05]], 0.022, { steps: 14, sides: 6, color: IRON, rough: 0.6 }))
  return { paint: paint.geometry(), works: b.geometry(), glass: glass.geometry() }
}

// ---------------------------------------------------------------- what they ride on
// A bogie: two axles in a frame, sprung. `wheel` its radius, `base` between the axles.
export function bogie({ wheel, base, driven = false }) {
  const b = createBuilder({ edge: 0.012 })
  for (const x of [-base / 2, base / 2]) {
    b.cylinder(0.065, 0.065, 1.7, { at: [x, wheel, -0.85], turn: [Math.PI / 2, 0, 0], sides: 10, color: STEEL, is: "brushed" })
    for (const side of [-1, 1]) {
      // Its tread and flange, dark in the middle and bright where it runs.
      b.group({ at: [x, wheel, side * 0.5], turn: [(side * Math.PI) / 2, 0, 0] }, () => {
        b.lathe([[0.001, 0.02], [wheel * 0.3, 0.05], [wheel * 0.34, 0], [wheel * 0.78, -0.012], [wheel * 0.84, 0.03]], { sides: 32, color: "#2d2a28", rough: 0.75, metal: 0 })
        b.lathe([[wheel * 0.84, 0.032], [wheel * 0.95, 0.034]], { sides: 32, color: "#3a3532", rough: 0.6, metal: 0 })
        b.lathe([[wheel * 0.95, 0.034], [wheel * 0.99, 0.034], [wheel, 0.026], [wheel * 1.006, -0.06], [wheel + 0.03, -0.07], [wheel + 0.03, -0.095], [wheel * 0.8, -0.1]], { sides: 32, color: "#8d9194", is: "brushed", rough: 0.42 })
        if (driven) for (let spoke = 0; spoke < 9; spoke++) b.box(wheel * 0.5, 0.02, 0.05, { at: [Math.cos((spoke / 9) * 6.283) * wheel * 0.56, 0.012, Math.sin((spoke / 9) * 6.283) * wheel * 0.56], turn: (-spoke / 9) * 6.283, color: "#3b3734", rough: 0.7 })
      })
      // The box its end turns in, and the leaves of its spring.
      b.box(0.3, 0.3, 0.2, { at: [x, wheel - 0.15, side * 0.86], color: IRON, is: "cast", edge: 0.03 })
      b.cylinder(0.09, 0.1, 0.05, { at: [x, wheel, side * 0.96], turn: [(side * Math.PI) / 2, 0, 0], sides: 14, color: "#4a4e52", is: "cast" })
      for (let leaf = 0; leaf < 4; leaf++) b.box(0.92 - leaf * 0.2, 0.022, 0.09, { at: [x, wheel + 0.17 + leaf * 0.024, side * 0.86], edge: 0.004, color: "#35393c", rough: 0.5 })
    }
  }
  const top = wheel + 0.27
  for (const side of [-1, 1]) {
    // Its side: a pressed plate, deep in the middle.
    b.extrude([[-base / 2 - 0.55, 0.12], [-base / 2 - 0.55, 0], [-base * 0.3, -0.04], [-base * 0.18, -0.26], [base * 0.18, -0.26], [base * 0.3, -0.04], [base / 2 + 0.55, 0], [base / 2 + 0.55, 0.12]], 0.05, { at: [0, top, side * 0.86 + 0.025], turn: [-Math.PI / 2, 0, 0], edge: 0.008, color: "#2b2f32", is: "painted", rough: 0.5 })
    // Coils over the middle of it, and the brake blocks.
    for (const x of [-0.2, 0.2]) b.tube(Array.from({ length: 41 }, (_, k) => [x + 0.075 * Math.cos(k * 0.75), top - 0.24 + k * 0.0085, side * 0.98 + 0.075 * Math.sin(k * 0.75)]), 0.014, { steps: 60, sides: 5, color: "#50565a", rough: 0.4 })
    b.box(0.62, 0.06, 0.26, { at: [0, top - 0.29, side * 0.94], color: IRON, is: "cast" })
    for (const x of [-base / 2, base / 2]) for (const way of [-1, 1]) b.box(0.07, 0.3, 0.1, { at: [x + way * (wheel + 0.05), wheel - 0.14, side * 0.5], turn: [0, 0, way * 0.12], color: "#3a2c24", is: "cast" })
  }
  b.box(0.7, 0.2, 1.8, { at: [0, top - 0.12, 0], color: "#202326", rough: 0.7 })
  if (driven) for (const x of [-base / 4, base / 4]) b.cylinder(0.3, 0.3, 0.9, { at: [x, wheel, -0.45], turn: [Math.PI / 2, 0, 0], sides: 18, color: "#2a2e31", is: "cast" })
  return b.geometry()
}

// A pantograph, standing on the roof (its feet at y = 0) and reaching `high` to the wire.
export function pantograph(high) {
  const b = createBuilder({ edge: 0 })
  const bar = (list, r = 0.022, color = "#7a1216") => b.tube(list, r, { steps: 2 * (list.length - 1), sides: 6, color, is: "painted", rough: 0.4 })
  for (const x of [-0.62, 0.62]) bar([[x, 0.06, -0.5], [x, 0.06, 0.5]], 0.03)
  for (const z of [-0.5, 0.5]) bar([[-0.62, 0.06, z], [0.62, 0.06, z]], 0.03)
  // Its knees go out as it comes down: both halves keep their length.
  const arm = 1.26
  const half = (high - 0.1) / 2
  const out = Math.min(1.2, Math.sqrt(Math.max(0, arm * arm - half * half)))
  for (const way of [-1, 1]) {
    for (const z of [-0.5, 0.5]) {
      bar([[way * 0.3, 0.09, z], [way * (0.3 + out * 0.86), 0.09 + half, z * 0.86]])
      bar([[way * (0.3 + out * 0.86), 0.09 + half, z * 0.86], [way * 0.14, high - 0.06, z * 0.5]], 0.016)
    }
    bar([[way * (0.3 + out * 0.86), 0.09 + half, -0.45], [way * (0.3 + out * 0.86), 0.09 + half, 0.45]], 0.022)
    bar([[way * 0.3, 0.09, -0.5], [way * (0.3 + out * 0.86), 0.09 + half, 0.43]], 0.009)
    bar([[way * 0.14, high - 0.06, -0.62], [way * 0.14, high - 0.06, 0.62]], 0.012)
    // The bow, its strip of carbon and its horns.
    bar([[way * 0.14, high - 0.2, -0.92], [way * 0.14, high - 0.06, -0.74], [way * 0.14, high - 0.012, -0.55], [way * 0.14, high - 0.012, 0.55], [way * 0.14, high - 0.06, 0.74], [way * 0.14, high - 0.2, 0.92]], 0.02, "#a9afb3")
    b.box(0.05, 0.03, 1, { at: [way * 0.14, high - 0.015, 0], color: "#141516", rough: 0.5 })
  }
  return b.geometry()
}
