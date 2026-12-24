// The wreck: a wooden hull that has stood on the terrace long enough to become part of the reef. It
// lies upright and heeled a little, open at both ends, its deck gone, so one can swim down the
// middle of it between the ribs. The shape is one function (`hull`); ribs, planks and beams ask it
// where they stand.
import * as THREE from "three"
import { seeded } from "./build.js"
import { growth } from "./coral.js"
import { createNoise } from "./terrain.js"

const [NEAR, LONG, BEAM, DEEP] = [-27.5, 16, 2.75, 3.7]
const FOOT = -8.25 // the keel, sunk into the sand
const HEEL = -0.1
const noise = createNoise(77)
const mix = (a, b, u) => a + (b - a) * u
const vec = (x, y, z) => new THREE.Vector3(x, y, z)

// A place on it: s along the keel (0 the near end), v round it (-1 one rail, 0 the keel, 1 the other).
export function hull(s, v, off = 0) {
  const [up, side] = [Math.abs(v), Math.sign(v)]
  const half = BEAM * (1 - 0.3 * Math.max(0, 1 - s / 0.35) ** 2) * (1 - 0.72 * Math.max(0, (s - 0.5) / 0.5) ** 2.2) + off
  const turn = Math.min(1, up / 0.6) * (Math.PI / 2)
  const over = Math.max(0, (up - 0.6) / 0.4)
  const x = side * half * Math.sin(turn) ** 0.75 * (1 - 0.1 * over * over)
  const y = 1.55 * (1 - Math.cos(turn)) ** 1.1 - off * Math.cos(turn) + (DEEP - 1.55) * over + 0.7 * (2 * s - 1) ** 2 * up
  return vec(0.2 + x * Math.cos(HEEL) - y * Math.sin(HEEL), FOOT + x * Math.sin(HEEL) + y * Math.cos(HEEL), NEAR - s * LONG)
}
const outward = (s, v) => hull(s, v, 0.1).sub(hull(s, v)).normalize()

// Gives its ribs in two lots, its planks and its beams: each is overgrown with something of its own.
export function wreck({ paint }) {
  const random = seeded(909)
  const between = (a, b) => mix(a, b, random())
  let g = growth()
  // A squared timber along a line: `out(k)` the way its thickness lies, `wide(u)`, `thick(u)`. Worn by
  // the years: no two sections of it are quite as stout.
  const timber = (line, out, wide, thick, wear = 0.24) => {
    const last = line.length - 1
    let long = 0
    const rows = line.map((at, k) => {
      const way = line[Math.min(last, k + 1)].clone().sub(line[Math.max(0, k - 1)]).normalize()
      const n = out(k).clone()
      n.addScaledVector(way, -n.dot(way)).normalize()
      const side = vec().crossVectors(way, n)
      const worn = 1 + wear * 2 * (noise(at.x * 1.9 + at.y * 1.3, at.z * 1.9 + at.y) - 0.5)
      if (k) long += at.distanceTo(line[k - 1])
      const [w, t] = [(wide(k / last) * worn) / 2, (thick(k / last) * worn) / 2]
      return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => ({ at: at.clone().addScaledVector(side, i * w).addScaledVector(n, j * t), side, n, long, w, t }))
    })
    const face = (a, b, normal, from, to) => {
      const put = (corner, u) => ({ at: corner.at, normal, colour: paint(corner.at), uv: [corner.long, u] })
      g.quad(put(a[0], from), put(a[1], to), put(b[1], to), put(b[0], from))
    }
    for (let k = 0; k < last; k++) {
      const [low, high] = [rows[k], rows[k + 1]]
      let from = 0
      for (let c = 0; c < 4; c++) {
        const d = (c + 1) % 4
        const across = c % 2 ? low[c].t * 2 : low[c].w * 2
        const normal = (c % 2 ? low[c].side : low[c].n).clone().multiplyScalar(c === 0 || c === 3 ? 1 : -1)
        face([low[d], low[c]], [high[d], high[c]], normal, from, from + across)
        from += across
      }
    }
    for (const [row, sign] of [[rows[0], -1], [rows[last], 1]]) {
      const normal = vec().crossVectors(row[0].n, row[0].side).multiplyScalar(-sign)
      const put = (c, u, w) => ({ at: row[c].at, normal, colour: paint(row[c].at), uv: [u, w] })
      const order = sign > 0 ? [3, 2, 1, 0] : [0, 1, 2, 3]
      g.quad(...order.map((c) => put(c, (c === 1 || c === 2 ? 0 : 1) * row[0].w * 2, (c < 2 ? 1 : 0) * row[0].t * 2)))
    }
  }

  // Ribs, some of them broken off.
  const ribs = 17
  const frames = [g, growth()]
  for (let rib = 0; rib < ribs; rib++) {
    g = frames[rib % 2]
    const s = (rib + 0.3) / ribs
    for (const side of [-1, 1]) {
      const short = noise(rib * 1.7 + side * 9, 3) < 0.4 ? between(0.45, 0.7) : between(0.86, 1.04)
      const top = side > 0 && rib > 5 && rib < 9 ? 0.5 : short
      const line = Array.from({ length: 12 }, (_, k) => hull(s, side * mix(0.02, top, k / 11), -0.13))
      timber(line, (k) => outward(s, side * mix(0.02, top, k / 11)), (u) => 0.19 * (1 - 0.35 * u * u), (u) => 0.25 * (1 - 0.4 * u * u))
    }
  }
  g = growth()
  // Planks, in runs between the holes.
  const strakes = 11
  const pieces = 26
  for (const side of [-1, 1]) {
    for (let strake = 0; strake < strakes; strake++) {
      const v = side * mix(0.2, 0.98, (strake + 0.5) / strakes)
      const step = 0.78 / strakes
      const stays = (j) => {
        const s = (j + 0.5) / pieces
        const open = 0.42 + 0.2 * Math.abs(v) + (side > 0 ? 0.34 * Math.exp(-(((s - 0.4) / 0.13) ** 2)) * Math.abs(v) : 0) + 0.3 * Math.max(0, s - 0.82) / 0.18
        return noise.layered(s * 5.2 + side * 11, Math.abs(v) * 2.4 + 5, 2) + 0.16 * (noise(s * 23 + side * 3, strake * 3.7) - 0.5) > open - 0.12
      }
      for (let j = 0; j < pieces; j++) {
        if (!stays(j)) continue
        const from = j
        while (j < pieces && stays(j)) j++
        const [a, b] = [(from + between(-0.3, 0.3)) / pieces, (j + between(-0.3, 0.3)) / pieces]
        const steps = Math.max(1, Math.round((b - a) * pieces * 0.6))
        const spring = [between(0, 0.16), between(0, 0.16)]
        const at = (k) => Math.min(1, Math.max(0, mix(a, b, k / steps)))
        const lift = (k) => 0.03 + spring[0] * (1 - k / steps) ** 4 + spring[1] * (k / steps) ** 4
        const line = Array.from({ length: steps + 1 }, (_, k) => hull(at(k), v, lift(k)))
        const tall = hull(0.5, v + step / 2).distanceTo(hull(0.5, v - step / 2)) * 0.94
        timber(line, (k) => outward(at(k), v), () => tall, () => 0.06, 0.1)
      }
    }
  }
  const planks = g
  g = growth()
  // The keelson down the middle, the stem that rose at the bow, and what is left of the deck's beams.
  timber(Array.from({ length: 14 }, (_, k) => hull(k / 13, 0, 0).add(vec(0, 0.72, 0))), () => vec(0, 1, 0), () => 0.36, () => 0.34)
  timber(Array.from({ length: 10 }, (_, k) => hull(1, 0).add(vec(-0.25 - 0.09 * k, 0.1 + 4.4 * (k / 9) ** 1.35, -0.2 - 1.9 * Math.sin((k / 9) * 1.35)))), () => vec(0, 0.4, 1), (u) => 0.32 * (1 - 0.3 * u), (u) => 0.4 * (1 - 0.35 * u))
  for (const [s, from, to, drop] of [[0.27, -0.95, 0.93, 0], [0.45, -0.95, -0.44, 0.5], [0.63, -0.92, 0.92, 0.05], [0.8, -0.9, 0.62, 1.6]]) {
    const [a, b] = [hull(s, from), to > 0 && to < 0.7 ? hull(s + 0.05, to) : hull(s, 0.93)]
    const end = to < 0 ? a.clone().lerp(b, -to).add(vec(0, -drop, 0.1)) : b.add(vec(0, -drop, 0))
    timber(Array.from({ length: 7 }, (_, k) => a.clone().lerp(end, k / 6).add(vec(0, 0.12 * Math.sin((k / 6) * Math.PI), 0))), () => vec(0, 1, 0), () => 0.22, () => 0.24)
  }
  // The foot of a mast, leaning on the side it fell to.
  const mast = [hull(0.58, -0.22).add(vec(0, 0.1, 0)), hull(0.7, -1).add(vec(-0.7, 3.4, -0.4))]
  g.limb(Array.from({ length: 9 }, (_, k) => mast[0].clone().lerp(mast[1], k / 8)), { r: (u) => 0.21 - 0.05 * u + 0.02 * Math.sin(u * 40), sides: 11, colour: (u, at) => paint(at), blunt: 0.3 })
  return [...frames, planks, g].map((made) => made.done())
}

// An anchor, its ring uppermost: shank, stock, arms and flukes.
export function anchor(b, options) {
  const made = { color: "#4a2414", is: "hulk", with: "#9a5a24", size: 0.6 }
  b.group(options, () => {
    b.tube([[0, 0.1, 0], [0, 1.2, 0], [0, 2.3, 0]], (u) => 0.085 - 0.02 * u, { ...made, sides: 9 })
    b.tube([[-0.86, 0.72, 0], [-0.62, 0.28, 0], [0, 0.03, 0], [0.62, 0.28, 0], [0.86, 0.72, 0]], (u) => 0.05 + 0.045 * Math.sin(u * Math.PI), { ...made, sides: 9, steps: 20 })
    for (const side of [-1, 1]) b.add(new THREE.ConeGeometry(0.2, 0.46, 4).rotateY(Math.PI / 4).scale(1, 1, 0.22), { ...made, at: [side * 0.82, 0.62, 0], turn: [0, 0, side * -0.5] })
    b.tube([[0, 2.02, -0.8], [0, 2.02, 0.8]], 0.05, { ...made, sides: 8 })
    b.tube(Array.from({ length: 12 }, (_, k) => [0.15 * Math.sin((k / 12) * 6.2832), 2.44 + 0.15 * Math.cos((k / 12) * 6.2832), 0]), 0.026, { ...made, sides: 6, steps: 24, closed: true })
  })
}
