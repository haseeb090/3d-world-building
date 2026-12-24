// A herring gull, on the wing (its wings are beaten in Flock.js) or standing on its feet. It looks
// toward +x; a bird on the wing has its middle on the origin, one that stands has its feet there.
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { TAU, clamp, mix } from "./gear.js"

const [WHITE, GREY, BLACK] = ["#e4e6e4", "#8d989f", "#17191b"]
const feather = { is: "linen", size: 0.5, bump: 0.25, rough: 0.85, dark: 0.88, light: 1.04 }

// A body along a line of places [x, y, half its width, half its height], round at every one.
function body(b, line, color) {
  const at = line.map(([x, y]) => new THREE.Vector3(x, y, 0))
  b.skin(line.map(([x, y, wide, high], index) => {
    const way = at[Math.min(index + 1, at.length - 1)].clone().sub(at[Math.max(index - 1, 0)]).normalize()
    return Array.from({ length: 12 }, (_, step) => {
      const a = (step / 12) * TAU
      return [x - way.y * Math.sin(a) * high, y + way.x * Math.sin(a) * high, Math.cos(a) * wide]
    })
  }), { closed: true, caps: true, fine: [1, 2], ...feather, paint: color })
}

function bill(b, x, y) {
  b.skin([[0, 0.013, 0.017], [0.03, 0.01, 0.015], [0.055, 0.007, 0.013], [0.068, 0.003, 0.004]].map(([out, wide, high]) => Array.from({ length: 6 }, (_, step) => [x + out, y - out * 0.12 + Math.sin((step / 6) * TAU) * high, Math.cos((step / 6) * TAU) * wide])), { closed: true, caps: true, fine: 1, color: "#c9942b", rough: 0.4 })
  for (const side of [-1, 1]) b.ball(0.0085, { at: [x - 0.025, y + 0.016, side * 0.031], color: BLACK, rough: 0.2, detail: 1 })
}

export function standing(b) {
  body(b, [[-0.33, 0.185, 0.03, 0.006], [-0.21, 0.205, 0.045, 0.026], [-0.11, 0.225, 0.074, 0.062], [0.0, 0.25, 0.092, 0.092], [0.09, 0.285, 0.083, 0.098], [0.145, 0.345, 0.055, 0.07], [0.165, 0.4, 0.042, 0.05], [0.185, 0.437, 0.041, 0.043], [0.215, 0.443, 0.034, 0.034], [0.238, 0.44, 0.015, 0.018]], () => WHITE)
  bill(b, 0.234, 0.438)
  // Its wings are folded over its back, their black ends crossed over the tail.
  for (const side of [-1, 1]) b.skin(Array.from({ length: 9 }, (_, row) => {
    const u = row / 8
    const [x, y, z] = [mix(0.095, -0.4, u), mix(0.315, 0.205, u) + 0.03 * Math.sin(Math.PI * u), mix(0.068, 0.012, u ** 1.5) + 0.034 * Math.sin(Math.PI * u) ** 0.7]
    const deep = 0.085 * Math.sin(Math.PI * clamp(0.12 + 0.86 * u)) ** 0.7 + 0.006
    return Array.from({ length: 5 }, (_, step) => {
      const a = mix(-0.75, 1.25, step / 4)
      return [x, y + Math.sin(a) * deep, (z + Math.cos(a) * 0.022) * side]
    })
  }), { fine: [2, 1], thick: 0.006, flip: side < 0, ...feather, paint: (x) => (x < -0.27 ? BLACK : x < -0.245 ? WHITE : GREY) })
  for (const side of [-1, 1]) {
    b.tube([[0.015, 0.19, side * 0.035], [0.0, 0.1, side * 0.036], [0.008, 0.006, side * 0.036]], 0.0065, { color: "#a8905a", rough: 0.6, steps: 4, sides: 5 })
    b.cone(0.03, 0.012, { at: [0.03, 0, side * 0.038], scale: [1.35, 1, 0.9], color: "#a8905a", rough: 0.6, sides: 6 })
  }
}

export function flying() {
  const b = createBuilder({ sway: true }) // (seen from both sides)
  body(b, [[-0.33, 0.0, 0.075, 0.005], [-0.2, 0.004, 0.045, 0.024], [-0.1, 0, 0.06, 0.05], [0.02, -0.004, 0.066, 0.062], [0.12, 0, 0.052, 0.052], [0.19, 0.012, 0.04, 0.04], [0.235, 0.014, 0.034, 0.033], [0.262, 0.01, 0.014, 0.016]], () => WHITE)
  bill(b, 0.256, 0.01)
  // [out from the body, its leading edge, its trailing edge]
  const wing = [[0.03, 0.13, -0.09], [0.16, 0.16, -0.085], [0.3, 0.185, -0.07], [0.42, 0.165, -0.06], [0.54, 0.09, -0.075], [0.64, 0.01, -0.095], [0.71, -0.075, -0.115]]
  for (const side of [-1, 1]) b.skin(wing.map(([out, lead, trail]) => [0, 0.35, 0.72, 1].map((share) => [mix(lead, trail, share), 0.02 + 0.016 * Math.sin(Math.PI * share ** 0.6) + 0.02 * Math.sin(out * 4), out * side])), { fine: [2, 1], flip: side > 0, ...feather, through: 0.35, paint: (x, y, z) => (Math.abs(z) > 0.56 ? BLACK : x < wingBack(Math.abs(z)) ? WHITE : GREY) })
  return b.geometry()
}
// Where the white hem along the back of the wing starts.
const wingBack = (out) => -0.055 + 0.02 * Math.sin(out * 5)
