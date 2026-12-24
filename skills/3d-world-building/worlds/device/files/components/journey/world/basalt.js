// Basalt: a crag of upright columns, packed the way cooling lava cracks. Each is a cell of its own
// round a scattered point, its corners and rim worn round, its top a little dished, so that the sea
// leaves a pool in it. A crag is laid out as plain numbers here, which the tests can load, and
// drawn from them by `stone` once the page is up.
import * as THREE from "three"
import { seeded } from "./build.js"

const FOOT = -1.25 // how far down the columns are drawn
const smooth = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

// Smooth noise, -1 to 1, the same on every load.
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
}
export function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [u, v, w] = [x - i, y - j, z - k].map((f) => f * f * (3 - 2 * f))
  const mix = (a, b, t) => a + (b - a) * t
  const side = (dz) => mix(mix(hash(i, j, k + dz), hash(i + 1, j, k + dz), u), mix(hash(i, j + 1, k + dz), hash(i + 1, j + 1, k + dz), u), v)
  return mix(side(0), side(1), w)
}

// The columns of one crag: `top(x, z)` says how high the stone stands at a place measured from the
// crag's middle, or null where there is none. `dish` is how deep a top is worn, at the most, and
// `round` how many sides a column is drawn with: fewer the further off it is seen.
export function crag({ at: [cx, cz], reach, step = 0.46, seed = 1, loose = 0.3, dish = 0.013, round = 30, top }) {
  const random = seeded(seed)
  const points = []
  const rows = Math.ceil((reach + step * 2) / (step * 0.866))
  for (let row = -rows; row <= rows; row++) {
    for (let column = -rows - 1; column <= rows + 1; column++) {
      const x = (column + (row & 1) * 0.5) * step + (random() - 0.5) * step * loose * 2
      const z = row * step * 0.866 + (random() - 0.5) * step * loose * 2
      const own = random()
      if (Math.hypot(x, z) < reach + step * 1.6) points.push({ x, z, own, wear: random(), lean: [(random() - 0.5) * 0.05, (random() - 0.5) * 0.05] })
    }
  }
  const columns = []
  for (const point of points) {
    const height = Math.hypot(point.x, point.z) <= reach ? top(point.x, point.z, point.own) : null
    if (height === null) continue
    // Its sides: halfway to each neighbour.
    const sides = []
    for (const other of points) {
      const [dx, dz] = [other.x - point.x, other.z - point.z]
      const far = Math.hypot(dx, dz)
      if (far > 0 && far < step * 2.4) sides.push([Math.atan2(dz, dx), far / 2])
    }
    columns.push({ x: cx + point.x, z: cz + point.z, height, sides, round, own: point.own, lean: height > -0.005 && height < 0.005 ? [0, 0] : point.lean, dish: (height === 0 ? 0.25 : 0.45 + 0.55 * point.wear) * dish })
  }
  return columns
}

// How far a column reaches from its middle, one way round: its cell with the corners worn off.
export function reachOf(column, angle, gap = 0.007) {
  let sum = 0
  for (const [way, far] of column.sides) {
    const toward = Math.cos(angle - way) / far
    if (toward > 0) sum += toward ** 16
  }
  return sum ** (-1 / 16) - gap
}

// The height of the stone at a place: the top of whichever column stands there. It is asked for
// more than a million times, so it is read off a chart, each square of it worked out once.
const SQUARE = 0.04
export function heights(columns, cell = 0.5) {
  const squares = new Map()
  const key = (x, z) => (Math.floor(x / cell) + 4096) * 8192 + Math.floor(z / cell) + 4096
  for (const column of columns) {
    const at = key(column.x, column.z)
    if (!squares.has(at)) squares.set(at, [])
    squares.get(at).push(column)
  }
  const work = (x, z) => {
    let best = null
    let near = cell * cell
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const column of squares.get(key(x + i * cell, z + j * cell)) || []) {
          const far = (column.x - x) ** 2 + (column.z - z) ** 2
          if (far < near) [near, best] = [far, column]
        }
      }
    }
    return best ? best.height : FOOT
  }
  const past = 2 // metres round the columns: further out than `stone` asks
  const edge = (pick, axis) => pick(...columns.map((column) => column[axis]))
  const [west, north] = [edge(Math.min, "x") - past, edge(Math.min, "z") - past]
  const [wide, deep] = [edge(Math.max, "x") + past - west, edge(Math.max, "z") + past - north].map((far) => Math.ceil(far / SQUARE))
  const chart = new Float32Array(wide * deep).fill(NaN)
  return (x, z) => {
    const square = Math.floor((z - north) / SQUARE) * wide + Math.floor((x - west) / SQUARE)
    if (Number.isNaN(chart[square])) chart[square] = work(x, z)
    return chart[square]
  }
}

// Every column as one geometry. `aStone` holds what the light needs to know of each point: how deep
// a pool would stand there (metres, below 0 where none would), how open it is to the sky, and a
// number of the column's own. `fine` is how many of its sides are drawn, `lean` how far they all
// lean (metres each way for every metre up).
//
// How far each ring of a column stands in from its rim, round its shoulder, and below its top (the
// last goes down to the foot); the same for the ones behind the phone, for those far out, and for
// the furthest.
const NEAR = [[0.3, 0.56, 0.76, 0.9], [0.35, 0.75, 1.15, Math.PI / 2], [0.035, 0.08, 0.14, 0.21, 0.3, 0.42, 0.58, 0.8]]
const MIDDLE = [[0.42, 0.74, 0.91], [0.45, 1, Math.PI / 2], [0.05, 0.16, 0.36, 0.8]]
const FAR = [[0.5, 0.88], [0.6, Math.PI / 2], [0.06, 0.24, 0.8]]
const FURTHEST = [[0.9], [Math.PI / 2], [0.3, 0.8]]
export function stone(columns, { fine = 1, lean: [leanX, leanZ] = [0, 0] } = {}) {
  const heightAt = heights(columns)
  const places = []
  const told = []
  const corners = []
  for (const column of columns) {
    const { x: cx, z: cz, height, own, lean, dish } = column
    const round = Math.round(column.round * fine)
    const [TOP, SHOULDER, DOWN] = column.round < 12 ? FURTHEST : column.round < 18 ? FAR : column.round < 24 ? MIDDLE : NEAR
    const first = places.length / 3
    const radii = Array.from({ length: round }, (_, k) => reachOf(column, (k / round) * Math.PI * 2))
    const worn = radii.map((_, k) => 0.014 + 0.02 * (0.5 + 0.5 * noise(cx * 3 + Math.cos((k / round) * 6.283) * 2.2, own * 40, cz * 3 + Math.sin((k / round) * 6.283) * 2.2)) ** 2 + (own > 0.7 ? 0.012 : 0))
    const topAt = (x, z, inward) => height + lean[0] * (x - cx) + lean[1] * (z - cz) - dish * (1 - inward ** 2.4) + 0.0035 * noise(x * 9, own * 30, z * 9) * (height === 0 ? 0.3 : 1)
    // The lowest place on the rim is where a pool would run over.
    let spill = Infinity
    for (let k = 0; k < round; k++) {
      const angle = (k / round) * Math.PI * 2
      spill = Math.min(spill, topAt(cx + Math.cos(angle) * radii[k] * 0.93, cz + Math.sin(angle) * radii[k] * 0.93, 0.93))
    }
    const put = (x, y, z, pool, open) => {
      places.push(x + y * leanX, y, z + y * leanZ)
      told.push(pool, open, own)
    }
    const openTop = (x, z) => {
      let shut = 0
      for (let way = 0; way < 8; way++) {
        const angle = (way / 8) * Math.PI * 2
        let most = 0
        for (const far of [0.24, 0.5, 0.95]) most = Math.max(most, (heightAt(x + Math.cos(angle) * far, z + Math.sin(angle) * far) - height) / far)
        shut += most / Math.hypot(1, most) / 8
      }
      return 1 - 0.85 * shut
    }
    const middle = topAt(cx, cz, 0)
    put(cx, middle, cz, spill - middle, openTop(cx, cz))
    for (const share of TOP) {
      for (let k = 0; k < round; k++) {
        const angle = (k / round) * Math.PI * 2
        const r = (radii[k] - worn[k]) * share
        const [x, z] = [cx + Math.cos(angle) * r, cz + Math.sin(angle) * r]
        const y = topAt(x, z, share)
        put(x, y, z, spill - y, openTop(x, z))
      }
    }
    for (const bend of SHOULDER) {
      for (let k = 0; k < round; k++) {
        const angle = (k / round) * Math.PI * 2
        const r = radii[k] - worn[k] * (1 - Math.sin(bend))
        const [x, z] = [cx + Math.cos(angle) * r, cz + Math.sin(angle) * r]
        const y = topAt(x, z, 1) - worn[k] * (1 - Math.cos(bend))
        put(x, y, z, -0.02, openTop(x, z) * (1 - 0.35 * Math.sin(bend)))
      }
    }
    for (const down of DOWN) {
      for (let k = 0; k < round; k++) {
        const angle = (k / round) * Math.PI * 2
        const [ax, az] = [Math.cos(angle), Math.sin(angle)]
        // Joints across the column, where it broke as it cooled, and the swell between them.
        const joint = noise(own * 50, (height - down) * 7, 3) * 0.008
        const r = radii[k] + joint + 0.009 * noise(ax * 2.4 + own * 9, (height - down) * 5, az * 2.4) - 0.004
        const [x, z] = [cx + ax * r, cz + az * r]
        const y = down === DOWN.at(-1) ? Math.min(FOOT, height - 1.2) : topAt(x, z, 1) - worn[k] - down
        // Down between two columns is almost no light; above a lower neighbour there is.
        const beside = heightAt(cx + ax * (radii[k] + 0.09), cz + az * (radii[k] + 0.09))
        const clear = y - beside
        put(x, y, z, -0.02, clear < 0 ? 0.05 + 0.3 * smooth(-0.05, 0, clear) : 0.35 + 0.55 * smooth(0, 0.28, clear))
      }
    }
    const rings = TOP.length + SHOULDER.length + DOWN.length
    const ring = (row, k) => first + 1 + row * round + (k % round)
    for (let k = 0; k < round; k++) {
      corners.push(first, ring(0, k + 1), ring(0, k))
      for (let row = 0; row < rings - 1; row++) corners.push(ring(row, k), ring(row, k + 1), ring(row + 1, k), ring(row, k + 1), ring(row + 1, k + 1), ring(row + 1, k))
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute("aStone", new THREE.Float32BufferAttribute(told, 3))
  geometry.setIndex(corners)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
