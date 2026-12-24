// The mouth of the tunnel: a faced wall let into the cliff, a ring of wedge stones round the
// opening, and the lining that runs back into the dark. Built at the line's own 0, looking out along it.
import * as THREE from "three"
import { onLine, yaw } from "./line.js"

export const BORE = { half: 2.5, spring: 3.5, at: onLine(-1), turn: yaw(-1) }
const { half, spring } = BORE

export function portal(b) {
  b.group({ at: BORE.at, turn: BORE.turn }, () => {
    const face = new THREE.Shape()
    for (const [z, y] of [[-6.4, -4], [6.4, -4], [6.4, 7.1], [3.6, 7.5], [3.6, 8.3], [-3.6, 8.3], [-3.6, 7.5], [-6.4, 7.1]]) face[face.curves.length || face.currentPoint.x ? "lineTo" : "moveTo"](z, y)
    const hole = new THREE.Path()
    hole.moveTo(-half, -1)
    hole.lineTo(-half, spring)
    hole.absarc(0, spring, half, Math.PI, 0, true)
    hole.lineTo(half, -1)
    face.holes.push(hole)
    // Drawn facing +z, and turned to look out along the line.
    const wall = new THREE.ExtrudeGeometry(face, { depth: 1.4, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -1.4)
    b.group({ turn: Math.PI / 2 }, () => {
      b.add(wall, { color: "#a19885", is: "ashlar", paint: (x, y) => (y > 5.6 ? "#8b8373" : y < 0.6 ? "#7d7a62" : "#a39a87") })
      // The ring, the jambs under it, and the coping.
      const count = 19
      for (let k = 0; k < count; k++) {
        const [a, c] = [(k / count) * Math.PI + 0.006, ((k + 1) / count) * Math.PI - 0.006]
        const key = k === (count - 1) / 2
        const reach = half + (key ? 1.05 : 0.72)
        const stone = new THREE.Shape([[a, half], [c, half], [c, reach], [a, reach]].map(([turn, r]) => new THREE.Vector2(Math.cos(turn) * r, spring + Math.sin(turn) * r)))
        b.add(new THREE.ExtrudeGeometry(stone, { depth: key ? 0.24 : 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 }), { at: [0, 0, 0], color: ["#b4aa96", "#a69c88", "#978e7c", "#b0a58e"][(k * 5) % 4], is: "dressed" })
      }
      for (const side of [-1, 1]) for (let k = 0; k < 6; k++) b.box(k % 2 ? 0.72 : 0.95, 0.72, 0.16, { at: [side * (half + (k % 2 ? 0.36 : 0.475)), -0.85 + k * 0.725, 0.06], color: ["#a69c88", "#b0a58e", "#978e7c"][k % 3], is: "dressed", edge: 0.03 })
      for (let k = 0; k < 8; k++) b.box(0.94, 0.32, 1.7, { at: [-3.5 + k, 8.28, -0.55], color: k % 2 ? "#aba18d" : "#9c9381", is: "dressed", edge: 0.04 })
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) b.box(0.96, 0.28, 1.7, { at: [side * (4.15 + k * 0.95), 7.42 - k * 0.135, -0.55], turn: [0, 0, side * -0.142], color: k % 2 ? "#aba18d" : "#9c9381", is: "dressed", edge: 0.04 })
    })
    // The lining: sooty, and black before its end is seen.
    const section = [[-half, -1], ...Array.from({ length: 13 }, (_, k) => [-Math.cos((k / 12) * Math.PI) * half, spring + Math.sin((k / 12) * Math.PI) * half]), [half, -1]]
    b.skin([-1, -4, -9, -16, -42].map((x) => section.map(([z, y]) => [x, y, z])), { fine: 1, color: "#4d483f", is: "ashlar", flip: true, colours: undefined, paint: (x) => (x > -5 ? "#4a453c" : x > -10 ? "#25221d" : "#0a0908") })
    b.box(0.2, 7, 5.4, { at: [-41, -1, 0], color: "#020202", edge: 0 })
  })
}
