// The line itself: ballast, sleepers, rails, and the masts that carry the wire. All of it is set
// out along line.js. The wires are only listed here ([from, to] pairs): Wires.js draws them.
import * as THREE from "three"
import { DECK, HALT, VIADUCT, onLine, yaw } from "./line.js"
import { smoothstep } from "./terrain.js"

export const FROM = -46
export const TO = 640
export const WIRE = 5.35 // over the rails

// A section [[off, up], ...] drawn along the line, or one that a function gives for each place along
// it. `u` runs along it and `v` round it, in metres.
function along(b, section, from, to, step, { smooth, ...options }) {
  const count = Math.round((to - from) / step)
  const points = []
  const uv = []
  const corners = []
  const at = typeof section === "function" ? section : () => section
  const wide = at(from).length
  for (let row = 0; row <= count; row++) {
    const s = from + ((to - from) * row) / count
    let run = 0
    at(s).forEach(([off, up], index, all) => {
      if (index) run += Math.hypot(off - all[index - 1][0], up - all[index - 1][1])
      points.push(...onLine(s, off, up))
      uv.push(s, run)
    })
  }
  for (let row = 0; row < count; row++) for (let k = 0; k < wide - 1; k++) {
    const here = row * wide + k
    corners.push(here, here + 1, here + wide, here + wide, here + 1, here + wide + 1)
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  built.setIndex(corners)
  if (smooth) built.computeVertexNormals()
  const flat = built.toNonIndexed()
  if (!smooth) flat.computeVertexNormals()
  b.add(flat, { wrap: { u: 1, v: 1, ends: true }, ...options })
}

// The way people have worn to the platform, and up on to it: how far out from the rails it reaches.
// (It begins where the bank has gone level: on the slope before that the grass comes through it.)
export const WORN = [221, HALT[0] + 0.2]
export const worn = (s) => 2 + 9.4 * smoothstep(WORN[0], WORN[1] + 2, s) + 0.24 * Math.sin(s * 0.9) + 0.16 * Math.sin(s * 2.3)

export function track(b, groundAt) {
  const stones = { is: "gravel", color: "#8d857a", size: 0.8 }
  along(b, [[-1.98, -0.24], [-1.3, -0.17], [1.3, -0.17], [1.98, -0.24]], FROM, VIADUCT + 12, 3, stones)
  along(b, [[-2.6, -0.8], [-1.95, -0.6], [-1.4, -0.17], [1.4, -0.17], [1.95, -0.6], [2.6, -0.8]], VIADUCT + 12, TO, 3, stones)
  const lies = (s, off) => {
    const [x, , z] = onLine(s, off)
    const ground = groundAt(x, z) + 0.03
    return [off, ground + Math.max(0, DECK - 0.01 - ground) * smoothstep(HALT[0] - 7, HALT[0], s)]
  }
  // (Its rim goes into the ground, and so does its beginning: neither may stand off the grass as an edge.)
  const rim = (s) => { const [off, up] = lies(s, worn(s) + 0.22); return [off, up - 0.14] }
  along(b, (s) => [[1.85, -0.66], ...[0, 0.3, 0.6, 1].map((part) => lies(s, 2.25 + Math.max(0, worn(s) - 2.25) * part)), rim(s)], ...WORN, 1, { color: "#968b78", is: "gravel", size: 0.36, smooth: true })
  // Rails: rusted sides, and the head run bright.
  for (const side of [-0.5, 0.5]) {
    along(b, [[side - 0.055, -0.145], [side - 0.012, -0.12], [side - 0.012, -0.045], [side - 0.034, -0.03], [side - 0.034, -0.004]], FROM, TO, 2.5, { color: "#6b4a37", is: "cast", metal: 0.2, rough: 0.7 })
    along(b, [[side + 0.034, -0.004], [side + 0.034, -0.03], [side + 0.012, -0.045], [side + 0.012, -0.12], [side + 0.055, -0.145]], FROM, TO, 2.5, { color: "#6b4a37", is: "cast", metal: 0.2, rough: 0.7 })
    along(b, [[side - 0.034, -0.004], [side - 0.026, 0], [side + 0.026, 0], [side + 0.034, -0.004]], FROM, TO, 2.5, { color: "#d3d8dc", is: "polished", rough: 0.22 })
  }
}

export const SLEEPERS = Array.from({ length: Math.floor((TO - FROM) / 0.66) }, (_, index) => {
  const s = FROM + index * 0.66
  return { at: onLine(s, 0, -0.265), turn: yaw(s) + Math.sin(index * 12.9) * 0.02, tint: ["#ffffff", "#d9cfc2", "#bdb1a4", "#efe6da"][(index * 7) % 4] }
})

// Where the masts stand: on the piers over the gorge, and every thirty-odd metres beyond it, always
// on the side away from the river's view.
export const MASTS = [21.43, 53.57, 85.71, 117.86, 150, 182, 212, 242, 275, 308, 341, 374, 408, 444, 480, 518, 556, 596, 636]
export const MAST_OFF = -2.95

export function mast(b) {
  const steel = { color: "#5d6a62", is: "painted", rough: 0.5 }
  b.box(0.34, 0.5, 0.34, { at: [0, -0.95, 0], color: "#8b8474", is: "dressed", edge: 0.03 })
  // Two channels laced together.
  for (const x of [-0.13, 0.13]) b.box(0.05, 7.6, 0.11, { at: [x, -0.6, 0], ...steel, edge: 0.006 })
  for (let k = 0; k < 13; k++) for (const z of [-0.055, 0.055]) b.box(0.02, 0.62, 0.012, { at: [0.13 - (k % 2) * 0.26, -0.5 + k * 0.56, z], turn: [0, 0, k % 2 ? -0.43 : 0.43], ...steel, edge: 0 })
  // The bracket and its stay, on brown porcelain.
  const porcelain = (at, turn) => b.lathe([[0.02, 0], [0.07, 0.03], [0.035, 0.06], [0.07, 0.1], [0.035, 0.13], [0.07, 0.17], [0.035, 0.2], [0.02, 0.24]], { at, turn, sides: 10, color: "#6b3a22", rough: 0.16 })
  porcelain([0, 5.72, 0.1], [Math.PI / 2, 0, 0])
  porcelain([0, 6.62, 0.1], [Math.PI / 2 + 0.02, 0, 0])
  b.tube([[0, 5.72, 0.3], [0, 5.86, 3.15]], 0.026, { steps: 2, sides: 7, ...steel })
  b.tube([[0, 6.62, 0.3], [0, 6.42, 2.95]], 0.022, { steps: 2, sides: 7, ...steel })
  b.tube([[0, 5.84, 1.7], [0, 6.44, 2.9]], 0.016, { steps: 2, sides: 6, ...steel })
  b.tube([[0, 5.8, 1.35], [0, 5.44, 2.1], [0, 5.37, 2.92]], 0.014, { steps: 8, sides: 6, ...steel })
}

// The wires, as [[x, y, z], [x, y, z]] pairs: the one the current is taken from, level; the one it
// hangs by, sagging from mast to mast; and the droppers between them.
export function wires() {
  const list = []
  const stops = [-40, -9, ...MASTS]
  for (let span = 1; span < stops.length; span++) {
    const [a, c] = [stops[span - 1], stops[span]]
    const steps = Math.max(4, Math.round((c - a) / 5))
    const point = (k, high) => onLine(a + ((c - a) * k) / steps, 0, high)
    const sag = (k) => WIRE + 0.22 + 0.86 * (2 * (k / steps) - 1) ** 2
    for (let k = 0; k < steps; k++) {
      // Between masts a wire is straight: it cuts the corner of the curve.
      const straight = (at, high) => {
        const [p, q] = [onLine(a, 0, high), onLine(c, 0, high)]
        const u = at / steps
        return [p[0] + (q[0] - p[0]) * u, high, p[2] + (q[2] - p[2]) * u]
      }
      const mixed = (at, high) => { const [p, q] = [point(at, high), straight(at, high)]; return [(p[0] * 2 + q[0]) / 3, high, (p[2] * 2 + q[2]) / 3] }
      list.push([mixed(k, WIRE), mixed(k + 1, WIRE)], [mixed(k, sag(k)), mixed(k + 1, sag(k + 1))])
      if (k) list.push([mixed(k, WIRE), mixed(k, sag(k))])
    }
  }
  return list
}
