// The diving bell: a brass bell open at the foot, stood on four legs above the sand, with round ports
// of thick glass and a lamp hung inside. Its wall is one turned profile with the ports cut out of it;
// each hole is bushed with a short ring that stands out of the wall, bolted round, and holds the glass.
import * as THREE from "three"
import { growth } from "./coral.js"

const TAU = Math.PI * 2
export const LAMP = [0, 1.62, 0] // where its lamp hangs, from the foot of the legs
const RIM = 0.72 // how high the open foot stands over the sand
// [how far out, how high over the rim]
const WALL = [[1.13, 0], [1.1, 0.05], [1.03, 0.16], [1.0, 0.3], [0.985, 0.6], [0.97, 1.0], [0.94, 1.3], [0.87, 1.56], [0.74, 1.78], [0.55, 1.93], [0.32, 2.02], [0.16, 2.05]]
const wallAt = (y) => {
  const at = Math.max(0, WALL.findIndex(([, h]) => h > y) - 1)
  const [[r0, h0], [r1, h1]] = [WALL[at], WALL[at + 1]]
  return r0 + ((r1 - r0) * (y - h0)) / (h1 - h0)
}
const PORTS = [0, 1.257, 2.513, 3.77, 5.027] // round it, 0 toward +z
const PORT = { y: 0.92, r: 0.215 }

const BRASS = { color: "#d9a441", metal: 1, rough: 0.34, is: "verdigris", with: "#3f9a86" }
const POLISHED = { color: "#f0bb55", metal: 1, rough: 0.24, is: "brushed" }
const IRON = { color: "#3a2a22", metal: 0.4, rough: 0.8, is: "crust", with: "#8a4a20", size: 0.7 }

export function bell(b, options) {
  b.group(options, () => {
    b.group({ at: [0, RIM, 0] }, () => {
      // The wall, outside and in, without the squares the ports stand in.
      for (const inside of [false, true]) {
        const g = growth()
        const [rows, spokes] = [32, 72]
        const levels = Array.from({ length: rows + 1 }, (_, row) => {
          const y = (row / rows) * 2.05
          return [y, wallAt(Math.min(y, 2.0499)) - (inside ? 0.035 : 0), (wallAt(Math.min(2.04, y + 0.03)) - wallAt(Math.max(0, y - 0.03))) / 0.06]
        })
        const point = (row, k) => {
          const [y, r, slope] = levels[row]
          const a = (k / spokes) * TAU
          const normal = new THREE.Vector3(Math.sin(a), -slope, Math.cos(a)).normalize().multiplyScalar(inside ? -1 : 1)
          return { at: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), normal, colour: WHITE, uv: [a * 1.0, y] }
        }
        for (let row = 0; row < rows; row++) {
          for (let k = 0; k < spokes; k++) {
            const [y, a] = [((row + 0.5) / rows) * 2.05, ((k + 0.5) / spokes) * TAU]
            const cut = PORTS.some((port) => Math.hypot(Math.atan2(Math.sin(a - port), Math.cos(a - port)) * 0.97, y - PORT.y) < PORT.r + 0.045)
            if (cut) continue
            const corners = [point(row, k), point(row, k + 1), point(row + 1, k + 1), point(row + 1, k)]
            g.quad(...(inside ? corners.reverse() : corners))
          }
        }
        b.add(g.done().geometry, { wrap: { u: 1, v: 1, ends: true }, ...(inside ? { color: "#8f6a24", rough: 0.7, metal: 0.3 } : BRASS) })
      }
      // The lip, the straps it was riveted up with, and their rivets.
      b.tube(ring(1.1, 0.02), 0.05, { ...POLISHED, closed: true, steps: 72, sides: 10 })
      for (const y of [0.3, 1.42]) {
        const r = wallAt(y)
        b.lathe([[r + 0.004, y - 0.055], [r + 0.022, y - 0.05], [r + 0.02, y + 0.05], [wallAt(y + 0.055) + 0.004, y + 0.055]], { ...BRASS, sides: 80 })
        for (const row of [-0.03, 0.03]) for (let k = 0; k < 48; k++) b.ball(0.0135, { ...POLISHED, detail: 0, at: [Math.sin((k / 48) * TAU) * (r + 0.021), y + row, Math.cos((k / 48) * TAU) * (r + 0.021)] })
      }
      // Straps up the wall between the ports.
      for (const port of PORTS) {
        const a = port + 0.6283
        for (let k = 0; k < 15; k++) {
          const y = 0.4 + (k / 14) * 0.94
          const r = wallAt(y) + 0.012
          for (const side of [-0.024, 0.024]) b.ball(0.0125, { ...POLISHED, detail: 0, at: [Math.sin(a + side) * r, y, Math.cos(a + side) * r] })
        }
      }
      for (const port of PORTS) {
        b.group({ at: [Math.sin(port) * wallAt(PORT.y), PORT.y, Math.cos(port) * wallAt(PORT.y)], turn: [Math.PI / 2, port, 0] }, () => {
          const r = PORT.r
          b.lathe([[r + 0.1, -0.09], [r + 0.1, 0.05], [r + 0.085, 0.065], [r + 0.03, 0.07], [r + 0.02, 0.095], [r - 0.005, 0.1], [r - 0.012, 0.085], [r - 0.012, -0.09]], { ...POLISHED, sides: 56 })
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * TAU
            b.cylinder(0.018, 0.018, 0.028, { ...POLISHED, sides: 6, at: [Math.cos(a) * (r + 0.064), 0.062, Math.sin(a) * (r + 0.064)] })
          }
          // A guard over the glass: two bars.
          for (const x of [-0.07, 0.07]) b.tube([[x, 0.085, -r], [x, 0.145, -r * 0.6], [x, 0.155, 0], [x, 0.145, r * 0.6], [x, 0.085, r]], 0.0085, { ...POLISHED, sides: 6 })
        })
      }
      // The crown: a collar, a shackle, the chain it was let down on and its air pipe.
      b.lathe([[0.3, 1.98], [0.3, 2.07], [0.24, 2.1], [0.2, 2.2], [0.12, 2.24], [0, 2.25]], { ...POLISHED, sides: 40 })
      b.tube([[-0.13, 2.2, 0], [-0.13, 2.36, 0], [0, 2.49, 0], [0.13, 2.36, 0], [0.13, 2.2, 0]], 0.033, { ...POLISHED, sides: 9 })
      for (let k = 0; k < 9; k++) b.tube(Array.from({ length: 10 }, (_, i) => [0.045 * Math.sin((i / 10) * TAU), 0.085 * Math.cos((i / 10) * TAU), 0]), 0.014, { ...IRON, sides: 5, steps: 14, closed: true, at: [0, 2.55 + k * 0.135, 0], turn: k % 2 ? Math.PI / 2 : 0 })
      b.tube([[0, 3.72, 0], [0.1, 7, 0.1], [0.5, 12, 0.6]], 0.02, { color: "#4a3a22", sides: 6 })
      b.tube([[0.2, 2.1, -0.1], [0.42, 2.5, -0.2], [0.5, 3.4, -0.3], [0.32, 5, -0.2], [0.75, 8, 0.2], [0.9, 12, 0.6]], 0.032, { color: "#7a2414", rough: 0.5, sides: 8, steps: 60 })
      // Inside: a bench round the wall, and the lamp in its cage.
      b.lathe([[0.95, 0.42], [0.66, 0.42], [0.66, 0.38], [0.95, 0.38]], { color: "#7a4a22", is: "wood", rough: 0.7, sides: 48 })
      const y = LAMP[1] - RIM
      b.cylinder(0.008, 0.008, 1.0, { ...POLISHED, sides: 6, at: [0, y + 0.13, 0] })
      b.ball(0.1, { at: [0, y, 0], color: "#ffb64c", glow: 6, detail: 2 })
      for (const h of [-0.12, 0.13]) b.cylinder(0.075, 0.075, 0.03, { ...POLISHED, sides: 20, at: [0, y + h, 0] })
      for (let k = 0; k < 6; k++) b.tube([[0.07, y - 0.1, 0], [0.13, y, 0], [0.07, y + 0.12, 0]].map(([x, h]) => [Math.cos((k / 6) * TAU) * x, h, Math.sin((k / 6) * TAU) * x]), 0.005, { ...POLISHED, sides: 5 })
    })
    // Four legs on iron feet.
    for (let k = 0; k < 4; k++) {
      const a = (k / 4 + 0.125) * TAU
      const [x, z] = [Math.sin(a), Math.cos(a)]
      b.tube([[x * 1.02, RIM + 0.34, z * 1.02], [x * 1.13, RIM + 0.02, z * 1.13], [x * 1.24, 0.12, z * 1.24]], 0.042, { ...BRASS, sides: 9 })
      b.lathe([[0.3, -0.12], [0.3, 0.07], [0.27, 0.1], [0.1, 0.13], [0.06, 0.2], [0, 0.2]], { ...IRON, sides: 24, at: [x * 1.24, 0, z * 1.24] })
    }
  })
}
const WHITE = new THREE.Color("#ffffff")
const ring = (r, y) => Array.from({ length: 24 }, (_, k) => [Math.sin((k / 24) * TAU) * r, y, Math.cos((k / 24) * TAU) * r])

// The glass of its ports, thick and a little domed.
export function glass(b, options) {
  b.group(options, () => {
    for (const port of PORTS) b.group({ at: [Math.sin(port) * wallAt(PORT.y), RIM + PORT.y, Math.cos(port) * wallAt(PORT.y)], turn: [Math.PI / 2, port, 0] }, () => b.lathe([[0, -0.02], [PORT.r, -0.02], [PORT.r, 0.05], [PORT.r * 0.7, 0.078], [PORT.r * 0.35, 0.09], [0, 0.094]], { sides: 40 }))
  })
}
