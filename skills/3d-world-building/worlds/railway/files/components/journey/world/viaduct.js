// The viaduct, as masons build one: piers that widen to their feet, rings of wedge-shaped stones,
// walls filled in over them, a course on corbels, and a parapet with a refuge at every other pier.
// It bends with the line, so all of it is measured along the rails (line.js) and out from them.
import * as THREE from "three"
import { VIADUCT, onLine, lineAt } from "./line.js"
import { createNoise, smoothstep } from "./terrain.js"

export const ARCHES = 7
const PITCH = VIADUCT / ARCHES
const PIER = 3.3 // how thick a pier is where the arches spring from it
const RING = 0.95 // the depth of the ring of wedge stones
const TOP = -1.05 // the underside of the course the parapet stands on
const HALF = 2.2 // half the width of the walls
const R = (PITCH - PIER) / 2
export const SPRING = TOP - 0.35 - RING - R
export const PIERS = Array.from({ length: ARCHES - 1 }, (_, index) => (index + 1) * PITCH)

const noise = createNoise(12)
const STONE = "#a8a08f"

// How a wall has weathered: rain runs down it from the course above, lime comes out of it under
// the drains, moss takes the damp foot and the ledges.
const tint = new THREE.Color()
const [DARK, LIME, MOSS, WARM] = ["#5e5a50", "#d9d5c8", "#5f6a3a", "#b79f78"].map((hex) => new THREE.Color(hex))
function weathered(s, y, foot) {
  tint.set(STONE).lerp(WARM, 0.55 * smoothstep(0.45, 0.75, noise.layered(s / 6, y / 7, 3)))
  const run = noise.layered(s * 1.15, y / 26 + 4, 2)
  tint.lerp(DARK, 0.62 * smoothstep(0.5, 0.72, run) * (1 - smoothstep(1, 13, TOP - y)) + 0.3 * smoothstep(0.55, 0.8, noise.layered(s / 2.6 + 9, y / 11, 3)))
  const drain = Math.abs(((s / PITCH + 0.5) % 1) - 0.5) * PITCH // over the piers, where the water is let out
  tint.lerp(LIME, 0.6 * (1 - smoothstep(0.15, 1, drain + 0.7 * (noise(s * 2, y / 3) - 0.5))) * smoothstep(TOP + 0.2, TOP - 2, y) * (1 - smoothstep(9, 24, TOP - y)))
  tint.lerp(MOSS, 0.75 * smoothstep(9, 0, y - foot + 5 * (noise.layered(s / 1.7, y / 2.4, 2) - 0.5)) * smoothstep(0.3, 0.6, noise.layered(s / 1.2 + 3, y / 1.6, 3)))
  return tint
}

// A sheet of points, `at(i, j)` giving [place, u, v, s]: u and v are metres along its courses.
function sheet(b, across, down, at, { flip = false, foot = -99, ...options } = {}) {
  const points = []
  const uv = []
  const colours = []
  const corners = []
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i <= across; i++) {
      const [place, u, v, s] = at(i / across, j / down)
      points.push(...place)
      uv.push(u, v)
      const { r, g, b: blue } = weathered(s, place[1], foot)
      colours.push(r, g, blue)
      if (i < across && j < down) {
        const here = j * (across + 1) + i
        const [one, two] = flip ? [here + 1, here + across + 1] : [here + across + 1, here + 1]
        corners.push(here, one, two, two, one, here + across + 2)
      }
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  built.setIndex(corners)
  built.computeVertexNormals()
  b.add(built, { is: "ashlar", with: "#7d7463", wrap: { u: 1, v: 1, ends: true }, colours: corners.flatMap((index) => colours.slice(index * 3, index * 3 + 3)), ...options })
}

// One dressed stone, given as its eight corners on the line's own measure ([s, off, up]): the four
// of its face and the four behind them. Its face stands a little inside its edges, as cut stone's does.
function stone(b, face, back, tone, options) {
  const place = ([s, off, up]) => onLine(s, off, up)
  const middle = face.reduce((sum, point) => sum.map((value, axis) => value + point[axis] / 4), [0, 0, 0])
  const out = [0, 1, 2].map((axis) => face[0][axis] - back[0][axis])
  const long = Math.hypot(...out)
  const inner = face.map((point) => point.map((value, axis) => value + (middle[axis] - value) * 0.09))
  const edge = face.map((point) => point.map((value, axis) => value - (out[axis] / long) * 0.05))
  const points = []
  const quad = (p, q, r, s) => points.push(...[p, r, q, p, s, r].flatMap(place))
  quad(...inner)
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4
    quad(edge[k], edge[n], inner[n], inner[k])
    quad(back[k], back[n], edge[n], edge[k])
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.computeVertexNormals()
  b.add(built, { is: "dressed", color: tone, ...options })
}

const shades = ["#aaa291", "#9b9484", "#b4ab98", "#a2937a", "#8f897b", "#b1a68d"]
const shadeOf = (index) => shades[Math.floor(noise(index * 3.7, 0.5) * 0.999 * shades.length)]

export function viaduct(b, heightAt) {
  // How far out the wall is, and how thick a pier is, at a height: both grow toward the foot.
  const out = (y) => HALF + Math.max(0, SPRING - y) / 34
  const thick = (y) => PIER / 2 + Math.max(0, SPRING - y) / 42
  const outer = R + RING

  for (const way of [1, -1]) {
    // The walls over the arches, between the backs of the rings and the course on top.
    for (let bay = 0; bay < ARCHES; bay++) {
      const middle = (bay + 0.5) * PITCH
      sheet(b, 32, 7, (i, j) => {
        const s = bay * PITCH + i * PITCH
        const away = Math.abs(s - middle)
        const low = away < outer ? SPRING + Math.sqrt(outer * outer - away * away) - 0.05 : SPRING
        const y = TOP + (Math.min(low, TOP - 0.1) - TOP) * j
        return [onLine(s, way * HALF, y), s, y, s]
      }, { flip: way < 0 })
      // The ring: wedge stones, each cut to the arch, standing a little out from the wall.
      const count = 27
      for (let k = 0; k < count; k++) {
        const key = k === (count - 1) / 2
        const [a0, a1] = [(k / count) * Math.PI, ((k + 1) / count) * Math.PI]
        const proud = HALF + (key ? 0.2 : 0.07 + 0.03 * noise(k * 5.1 + bay, 2))
        const reach = key ? RING + 0.22 : RING + 0.05 * (noise(k * 9.7 + bay, 7) - 0.5)
        const point = (turn, radius, off) => [middle - Math.cos(turn) * radius, way * off, SPRING + Math.sin(turn) * radius]
        const gap = 0.012 / R
        const corners = [[a0 + gap, R], [a1 - gap, R], [a1 - gap, R + reach], [a0 + gap, R + reach]]
        const order = way > 0 ? corners.toReversed() : corners
        stone(b, order.map(([turn, radius]) => point(turn, radius, proud)), order.map(([turn, radius]) => point(turn, radius, HALF - 0.45)), shadeOf(k + bay * 31 + (way > 0 ? 0 : 400)))
      }
    }
    // The ends of it, let into the hill on either side.
    for (const [from, to] of [[-9, 0], [VIADUCT, VIADUCT + 12.6]]) sheet(b, 8, 8, (i, j) => {
      const s = from + i * (to - from)
      const y = TOP - j * 16
      return [onLine(s, way * HALF, y), s, y, s]
    }, { flip: way < 0 })
  }

  // The undersides of the arches.
  for (let bay = 0; bay < ARCHES; bay++) {
    const middle = (bay + 0.5) * PITCH
    sheet(b, 4, 26, (i, j) => {
      const turn = j * Math.PI
      const off = HALF * (1 - 2 * i)
      const s = middle - Math.cos(turn) * R
      return [onLine(s, off, SPRING + Math.sin(turn) * R), off + 3, turn * R, s]
    }, { flip: true })
  }

  // The piers, each to its own ground, with a wider foot standing on the rock.
  for (const s of [0, ...PIERS, VIADUCT]) {
    const ground = Math.min(...[-3, 0, 3].flatMap((along) => [-3, 0, 3].map((off) => { const [x, , z] = onLine(s + along, off); return heightAt(x, z) })))
    const foot = Math.min(SPRING - 1, ground - 1)
    const rise = Math.max(...[-3, 0, 3].map((off) => { const [x, , z] = onLine(s, off); return heightAt(x, z) }))
    const plinth = Math.min(SPRING - 2, rise + 3.2)
    const block = (top, low, more) => {
      const rows = Math.max(1, Math.round((top - low) / 1.6))
      // Round it: its four faces, one after the other.
      const faces = [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]
      faces.forEach(([a, c, d, e], side) => sheet(b, 4, rows, (i, j) => {
        const y = top + (low - top) * j
        const along = (thick(y) + more) * (a + (d - a) * i)
        const off = (out(y) + more) * (c + (e - c) * i)
        return [onLine(s + along, off, y), side * 2.4 + (side % 2 ? off : along), y, s + along * 0.4 + side * 3]
      }, { flip: true, foot: rise }))
    }
    block(SPRING, foot, 0)
    if (plinth > foot + 0.5) {
      block(plinth, foot, 0.42)
      const cap = (t, o) => onLine(s + t * (thick(plinth) + 0.42), o * (out(plinth) + 0.42), plinth)
      sheet(b, 2, 2, (i, j) => [cap(1 - 2 * i, 1 - 2 * j), i * 4, j * 4, s], { foot: plinth + 2 })
    }
    // The stones the arches spring from.
    for (const way of [1, -1]) {
      if (s > 0) impost(b, s - thick(SPRING), way, -1)
      if (s < VIADUCT) impost(b, s + thick(SPRING), way, 1)
    }
  }

  // The course along the top, on corbels, then the parapet and its coping, with the refuges.
  const course = (from, to, off, low, high, step, options) => {
    const count = Math.max(1, Math.round((to - from) / step))
    for (let k = 0; k < count; k++) {
      const [a, c] = [from + ((to - from) * k) / count + 0.008, from + ((to - from) * (k + 1)) / count - 0.008]
      bar(b, a, c, off[0], off[1], low, high, shadeOf(k * 7 + Math.round(low * 90) + (off[0] < 0 ? 999 : 0)), options)
    }
  }
  const refuges = PIERS.filter((_, index) => index % 2 === 1)
  for (const way of [1, -1]) {
    const side = (a, c) => (way > 0 ? [a, c] : [-c, -a])
    course(-9, VIADUCT + 12, side(HALF - 0.3, HALF + 0.3), TOP, TOP + 0.3, 1.5)
    course(-9, VIADUCT + 12, side(HALF - 0.12, HALF + 0.22), TOP + 0.3, -0.02, 1.2)
    course(-9, VIADUCT + 12, side(HALF - 0.2, HALF + 0.32), -0.02, 0.2, 1.5)
    for (let s = -8.6; s < VIADUCT + 12; s += 1.07) bar(b, s, s + 0.42, ...side(HALF - 0.1, HALF + 0.22), TOP - 0.34, TOP, shadeOf(s * 3))
    for (const s of refuges) {
      bar(b, s - 1.3, s + 1.3, ...side(HALF - 0.1, HALF + 1.05), TOP, TOP + 0.3, "#a59c8a")
      bar(b, s - 1.05, s + 1.05, ...side(HALF - 0.1, HALF + 0.75), TOP - 0.45, TOP, "#968e7e")
      bar(b, s - 0.8, s + 0.8, ...side(HALF - 0.1, HALF + 0.42), TOP - 0.9, TOP - 0.45, "#a2937a")
    }
  }
}

// The posts its parapets end in, each with a cap cut to four slopes.
export function posts(b) {
  for (const s of [-9.4, VIADUCT + 12.4]) for (const way of [1, -1]) b.group({ at: onLine(s, way * (HALF + 0.06), -4), turn: -lineAt(s).turn }, () => {
    b.box(1.05, 4.9, 0.86, { color: "#a59c8a", is: "ashlar", size: 0.5, edge: 0.03 })
    b.box(1.25, 0.2, 1.06, { at: [0, 4.9, 0], color: "#b4ab98", is: "dressed", edge: 0.03 })
    b.cone(0.78, 0.42, { sides: 4, at: [0, 5.1, 0], turn: Math.PI / 4, scale: [1, 1, 0.84], color: "#a59c8a", is: "dressed" })
  })
}

function impost(b, s, way, along) {
  const [a, c] = [s - along * 0.25, s + along * 0.16].sort((one, two) => one - two)
  bar(b, a, c, ...(way > 0 ? [0, HALF + 0.12] : [-HALF - 0.12, 0]), SPRING - 0.42, SPRING, "#b0a792")
}

// A squared stone along the line, from s to s, off to off, low to high.
export function bar(b, s0, s1, off0, off1, low, high, tone, options) {
  const long = s1 - s0
  const wide = off1 - off0
  const { turn } = lineAt((s0 + s1) / 2)
  b.box(long, high - low, wide, { at: onLine((s0 + s1) / 2, (off0 + off1) / 2, low), turn: -turn, color: tone, is: "dressed", edge: Math.min(0.035, (high - low) * 0.2), ...options })
}
