// What the hall is made of that the page moves and lights for itself (Palace.js): the coves, whose
// lamps go down one by one, and the seats.
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { ARCHES, BAY, BRASS, CURVE, GOLD, JET, PLASTER, VELVET, WALNUT, archLine, bead, fan, floorAt, pipe, range, spanOf, sweep } from "./world.js"

// Everything here is lit by the lamp hidden at the foot of its own bay: where a point lies from that
// lamp, and how it faces it, goes with it (aCove), so that a cove can go down by itself.
const coveOf = (i, make) => {
  const { half, spring, top, z } = ARCHES[i]
  const c = createBuilder({ edge: 0.012 })
  make(c)
  const geometry = c.geometry()
  const { position, normal } = geometry.attributes
  const from = new Float32Array(position.count * 4)
  const own = new Float32Array(position.count).fill(i)
  for (let k = 0; k < position.count; k++) {
    const [x, y] = [position.getX(k), position.getY(k)]
    const [u, v] = [Math.abs(x) / half, y > spring ? (y - spring) / (top - spring) : 0]
    // Outward, and how far outside the arch's own line.
    const [gx, gy] = [(Math.sign(x) * u ** (CURVE - 1)) / half, v ** (CURVE - 1) / (top - spring)]
    const long = Math.hypot(gx, gy) || 1
    const value = (u ** CURVE + v ** CURVE) ** (1 / CURVE) || 1
    from.set([((value - 1) * value ** (CURVE - 1)) / long, position.getZ(k) - z, (normal.getX(k) * gx + normal.getY(k) * gy) / long, normal.getZ(k)], k * 4)
  }
  geometry.setAttribute("aCove", new THREE.BufferAttribute(from, 4))
  geometry.setAttribute("aBay", new THREE.BufferAttribute(own, 1))
  return geometry
}
const LIP = 0.5 // how far each lip stands inside the next arch
export const coves = () => ARCHES.map((arch, i) => coveOf(i, (c) => {
  const z = arch.z
  const foot = -1.3
  const line = archLine(arch, 0, { foot, steps: 56 })
  // The ceiling and the walls of the bay, two small steps toward its far end, and the back of the trough.
  sweep(c, line, [[-0.2, z + BAY], [-0.2, z + 3.05], [-0.1, z + 3.05], [-0.1, z + 2.6], [0, z + 2.6], [0, z - 0.3], [-LIP - 0.3, z - 0.3]], { up: [0, 0, 1], ...PLASTER })
  // The lip that hides the next bay's lamp.
  sweep(c, line, [...bead(0.11, -0.22, z + BAY + 0.02, -0.5, 1.5, 12)].reverse(), { up: [0, 0, 1], ...GOLD })
  sweep(c, line, [...bead(0.03, -0.11, z + 2.96, 0.5, 1.5, 5)].reverse(), { up: [0, 0, 1], ...GOLD })
  // Gilded ribs along the ceiling: from the stage they open out over the hall like rays.
  const ribs = 23
  const curve = spanOf(arch, -0.01, 400)
  const lengths = curve.map((_, k) => (k ? Math.hypot(curve[k][0] - curve[k - 1][0], curve[k][1] - curve[k - 1][1]) : 0))
  const total = lengths.reduce((sum, one) => sum + one, 0)
  let [run, k] = [0, 0]
  for (let rib = 0; rib < ribs; rib++) {
    const goal = ((rib + 0.5) / ribs) * total
    while (k < 399 && run + lengths[k + 1] < goal) run += lengths[++k]
    const [x, y] = curve[k]
    c.tube([[x, y, z + 0.05], [x, y, z + 1.3], [x, y, z + 2.55]], 0.035, { sides: 6, steps: 2, ...GOLD, metal: 0.5 })
  }
  for (const side of [-1, 1]) {
    const x = side * (arch.half - 0.01)
    const floor = floorAt(x, z + 1.8)
    // A dado of walnut, and fluted lacquer over it with gold at head and foot.
    c.box(0.14, 1.05, BAY - 0.75, { at: [x, floor, z + 1.72], ...WALNUT })
    c.box(0.2, 0.07, BAY - 0.7, { at: [x, floor + 1.05, z + 1.72], ...GOLD })
    c.box(0.18, 0.1, BAY - 0.7, { at: [x, floor, z + 1.72], ...JET })
    for (let flute = 0; flute < 13; flute++) {
      const at = z + 0.55 + flute * 0.187
      const high = 1.72 + 0.34 * Math.sin(((flute + 0.5) / 13) * Math.PI)
      if (Math.abs(flute - 6) < 1.5) continue
      pipe(c, 0.083, high, { at: [x, floor + 1.12, at], color: "#7a0d1b", rough: 0.24, sides: 12 })
      c.round(0.095, 0.05, { at: [x, floor + 1.12, at], sides: 14, ...GOLD, edge: 0.012 })
    }
    // The lamp in the middle of the bay: blades of glass in a gold cup, taller toward the middle.
    c.group({ at: [x - side * 0.02, floor + 1.42, z + 1.72], turn: side > 0 ? -Math.PI / 2 : Math.PI / 2 }, () => {
      for (const [dx, tall, deep] of [[0, 1.5, 0.2], [-0.085, 1.22, 0.16], [0.085, 1.22, 0.16], [-0.165, 0.9, 0.11], [0.165, 0.9, 0.11]]) {
        c.box(0.052, tall, deep, { at: [dx, 0, deep / 2], color: "#ffcf66", glow: 1.0, edge: 0.012, paint: (px, py) => `#${new THREE.Color("#ffe07c").lerp(new THREE.Color("#d49a1c"), Math.min(1, Math.max(0, py / tall)) ** 0.8).getHexString()}` })
        c.box(0.062, 0.035, deep + 0.012, { at: [dx, tall - 0.01, deep / 2], ...GOLD, edge: 0.006 })
      }
      c.lathe([[0.02, -0.34], [0.05, -0.3], [0.1, -0.16], [0.2, -0.02], [0.215, 0.04]], { at: [0, 0, 0.06], sides: 20, ...GOLD, scale: [1, 1, 0.75] })
      fan(c, { at: [0, 1.62, 0.03], inner: 0.05, outer: 0.34, count: 9, high: 0.05, ...GOLD })
    })
  }
}))


// One seat, tipped up as it is left, facing the stage (-z): the rows behind see its back. Those the
// ride comes close to are drawn finely, the others simply.
const [WIDE, THICK, LOW, TOP] = [0.268, 0.066, 0.34, 0.93]
export function seat(fine) {
  const c = createBuilder({ edge: fine ? 0.006 : 0 })
  // Its outline is a rounded square; the steps are close where it turns.
  const steps = (fine ? [-90, -55, -20, 8, 20, 30, 40, 50, 60, 70, 80, 90] : [-90, -40, 14, 34, 52, 70, 90]).map((degrees) => (degrees / 180) * Math.PI)
  const around = fine ? 26 : 14
  const bend = (value, by) => Math.sign(value) * Math.abs(value) ** by
  c.skin(steps.map((step) => {
    const up = bend(Math.sin(step), 0.42)
    const [half, deep] = [WIDE * Math.max(Math.cos(step), 0.0001) ** 0.42, THICK * Math.max(Math.cos(step), 0.0001) ** 0.8]
    return range(around, (k) => {
      const a = (k / around) * Math.PI * 2
      const [x, z] = [half * bend(Math.cos(a), 0.42), deep * bend(Math.sin(a), 0.8)]
      const y = (LOW + TOP) / 2 + (up * (TOP - LOW)) / 2
      return [x, y + 0.035 * Math.cos((x / WIDE) * 1.5) * (0.5 + 0.5 * up), z + (y - LOW) * 0.17 - 0.05 * (x / WIDE) ** 2]
    })
  }), { closed: true, caps: true, fine: 1, ...VELVET })
  // The seat itself, folded up against it.
  c.box(0.46, 0.4, 0.13, { at: [0, 0.37, -0.15], turn: [0.17, 0, 0], ...VELVET, edge: fine ? 0.05 : 0 })
  arm(c, -0.28, fine)
  return c.geometry()
}
// The arm between two seats: an upright of dark wood, a padded rest that curves down, brass on its ends.
function arm(c, x, fine) {
  c.box(0.034, 0.56, 0.3, { at: [x, 0, -0.1], ...WALNUT, edge: 0 })
  c.tube([[x, 0.6, 0.06], [x, 0.612, -0.08], [x, 0.606, -0.24], [x, 0.57, -0.36], [x, 0.5, -0.41]], 0.032, { sides: fine ? 9 : 6, steps: fine ? 7 : 4, ...VELVET })
  for (const [at, turn] of [[[x, 0.6, 0.055], [Math.PI / 2, 0, 0]], [[x, 0.507, -0.406], [Math.PI * 0.82, 0, 0]]]) {
    c.lathe(fine ? [[0.034, 0], [0.037, 0.008], [0.034, 0.018], [0.02, 0.026], [0.001, 0.028]] : [[0.035, 0], [0.034, 0.018], [0.001, 0.027]], { at, turn, sides: fine ? 12 : 6, ...BRASS })
  }
}
// The end of a row, on the aisle: a stepped upright with a fan of brass, a small lamp over the
// carpet, and its arm.
export function end() {
  const c = createBuilder({ edge: 0 })
  c.box(0.05, 0.6, 0.4, { at: [0, 0, -0.12], ...WALNUT, edge: 0.008 })
  c.box(0.062, 0.42, 0.28, { at: [0, 0.06, -0.12], color: "#5e0a15", rough: 0.24 })
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) c.box(0.012, 0.3 + 0.05 * (2 - Math.abs(k - 2)), 0.014, { at: [side * 0.034, 0.1, -0.12 + (k - 2) * 0.045], ...GOLD })
  arm(c, 0, true)
  return c.geometry()
}
