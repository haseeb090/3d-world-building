// What turns, shines or breathes in the projection room (Palace.js); the room itself is world.js.
import { createBuilder } from "./build.js"
import { BRASS, GOLD, LAMPS, MACHINE, SIGHT, mix, range, reel } from "./world.js"

const TAU = Math.PI * 2
export const spool = (pack) => {
  const c = createBuilder({ edge: 0 })
  reel(c, { pack })
  return c.geometry()
}

// The arc through the grille of its house and through the dark glass over it, the light on the film
// in the gate, and the two lamps.
export function lights() {
  const c = createBuilder({ edge: 0 })
  c.group(MACHINE, () => {
    c.skin([-0.14, -0.05, 0.05, 0.14].map((z) => [0, 0.15, 0.3].map((y) => [0.2835, y - 0.21, 1.29 + z])), { fine: 2, flip: true, color: "#ffd45e", glow: 0.85, paint: (x, y, z) => (Math.hypot((y + 0.06) * 1.2, z - 1.29) < 0.09 ? "#ffe26a" : "#f7c93c") })
    c.lathe([[0.036, 0], [0.014, 0.004], [0.0001, 0.004]], { at: [0.29, 0.02, 1.56], turn: [0, 0, -Math.PI / 2], sides: 24, color: "#ffffff", glow: 1.1, paint: (x, y, z) => (Math.hypot(x, z) < 0.02 ? "#b4ffd0" : "#0c8a52") })
    c.box(0.03, 0.026, 0.006, { at: [0.047, -0.013, 0.41], color: "#ffe2ac", glow: 3 })
  })
  const [[x, y, z], [u, v, w]] = LAMPS.map(({ at }) => at)
  const green = { color: "#0c4a3c", rough: 0.16 }
  c.group({ at: [x, y, z] }, () => {
    c.lathe([[0.215, -0.02], [0.2, 0.0], [0.07, 0.1], [0.04, 0.13], [0.035, 0.2], [0.001, 0.21]], { sides: 36, ...green, glow: 0.16 })
    c.lathe([[0.001, 0.09], [0.06, 0.088], [0.2, -0.012], [0.215, -0.02]], { sides: 36, color: "#ffcf78", glow: 0.42 })
    c.lathe([[0.213, -0.024], [0.219, -0.02], [0.213, -0.016]], { sides: 36, ...GOLD })
    c.ball(0.042, { at: [0, 0.03, 0], detail: 2, color: "#ffedc4", glow: 4 })
    c.cylinder(0.006, 0.006, 0.6, { at: [0, 0.2, 0], sides: 6, color: "#060606" })
  })
  // The bench's has a shade of green glass.
  c.group({ at: [u, v, w] }, () => {
    c.lathe([[0.15, -0.03], [0.145, 0.0], [0.09, 0.05], [0.03, 0.07], [0.001, 0.072]], { sides: 32, color: "#0fae62", glow: 0.55, rough: 0.12, paint: (px, py) => (py < 0.01 ? "#38d98a" : "#0a8f50") })
    c.lathe([[0.001, 0.06], [0.08, 0.045], [0.145, -0.028]], { sides: 32, color: "#ffe6ae", glow: 1.4 })
    c.ball(0.012, { at: [0, 0.08, 0], detail: 1, ...BRASS })
  })
  return c.geometry()
}

// The projectionist's cat, on the sill of the window, who has seen the picture before. It is a few
// balls run into one another, cut level by level. Its foot is at 0: what lies lower is the tail, which
// hangs over the sill and moves a little (Palace.js).
export const CAT = [1.8, SIGHT.low + 0.006, -8.6]
const LUMPS = [
  [0, 0.075, 0.024, 0.1, 0.095, 0.122], [0.068, 0.055, 0.0, 0.05, 0.072, 0.1], [-0.068, 0.055, 0.0, 0.05, 0.072, 0.1],
  [0, 0.17, -0.014, 0.078, 0.105, 0.086], [0, 0.25, -0.04, 0.06, 0.066, 0.064], [-0.006, 0.33, -0.058, 0.059, 0.047, 0.056], [-0.008, 0.316, -0.092, 0.036, 0.03, 0.036],
]
const furthest = (x, y, z) => {
  let sum = 0
  for (const [a, b, c, u, v, w] of LUMPS) sum += Math.exp(-((Math.hypot((x - a) / u, (y - b) / v, (z - c) / w) - 1) * Math.min(u, v, w)) / 0.0085)
  return -Math.log(sum)
}
export function cat() {
  const c = createBuilder({ edge: 0 })
  const FUR = { color: "#1a130f", is: "velvet", size: 0.22, sheen: 0.35 }
  const [levels, sides] = [36, 30]
  c.skin(range(levels, (level) => {
    const y = 0.3885 * (1 - (1 - level / (levels - 1)) ** 2)
    const [x, z] = [-0.006 * Math.min(1, y / 0.33), mix(0.024, -0.058, Math.min(1, y / 0.33))]
    return range(sides, (k) => {
      const [u, w] = [Math.cos((k / sides) * TAU), Math.sin((k / sides) * TAU)]
      let [near, far] = [0, 0.2]
      for (let cut = 0; cut < 12; cut++) {
        const half = (near + far) / 2
        if (furthest(x + u * half, y, z + w * half) < 0) near = half
        else far = half
      }
      return [x + u * near, y, z + w * near]
    })
  }), { closed: true, caps: true, fine: 1, ...FUR })
  for (const side of [-1, 1]) c.lathe([[0.027, -0.012], [0.024, 0.008], [0.014, 0.032], [0.004, 0.05], [0.0001, 0.053]], { at: [-0.007 + side * 0.036, 0.358, -0.056], turn: [0.06, side * 0.3, -side * 0.3], scale: [1, 1, 0.42], sides: 12, ...FUR })
  c.tube([[0.02, 0.018, 0.12], [0.08, 0.017, 0.15], [0.14, 0.016, 0.19], [0.18, 0.014, 0.26], [0.196, 0.004, 0.34], [0.2, -0.05, 0.372], [0.19, -0.13, 0.376], [0.16, -0.2, 0.38], [0.12, -0.23, 0.384]], (u) => 0.0155 * (1 - 0.28 * u * u), { sides: 10, steps: 34, caps: true, ...FUR, color: "#040303" })
  return c.geometry()
}
