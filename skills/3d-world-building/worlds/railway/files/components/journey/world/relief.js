// The lie of the land: how high the ground is anywhere, from the river's bed to the far summits.
// Plain arithmetic, so the camera, the piers, the trees and the shader all stand on the same
// ground. The heads of the rails are at 0, the river far below them, the snow far above.
//
// Mountains look like mountains because water has cut them. So the land here is raised along a few
// lines (CRESTS) and rained on while it rises: every place drains to its lowest neighbour, and the
// more ground drains through a place, the faster it is cut down. That alone makes the spurs, the
// side valleys and the ridges between them. The gorge, and the shelf the line runs on, are then
// laid out by hand, because the viaduct needs them just so.
import { VIADUCT, nearLine } from "./line.js"
import { createNoise, smoothstep } from "./terrain.js"

export const RIVER = -66 // the water, under the rails
export const LAND = { x: -4800, z: -7200, wide: 9600, cells: 256 } // the whole country, in metres
const noise = createNoise(31)
const mix = (a, b, u) => a + (b - a) * u

// The river's middle, as x for every z.
export const river = (z) => 10 * Math.sin((z + 20) / 74) + 34 * Math.sin((z + 330) / 210) * smoothstep(-120, -420, z) + 9 * Math.sin((z - 40) / 90) * smoothstep(60, 200, z)

// ---------------------------------------------------------------- the ranges
// Where the ground rises, as lines of [x, z, how fast].
const CRESTS = [
  [[-4200, -4600, 0.8], [-3000, -5000, 1], [-2000, -4900, 0.85], [-1100, -5100, 1.1], [-60, -5500, 3.1], [1000, -5300, 1.15], [1900, -5100, 1.5], [3000, -4800, 0.9], [4300, -4500, 0.8]],
  [[-2000, -4900, 0.9], [-1800, -3600, 0.85], [-1600, -2400, 0.8], [-1500, -1200, 0.8], [-1500, 0, 0.62], [-1650, 1200, 0.4]],
  [[1900, -5100, 0.9], [1850, -3700, 0.75], [1650, -2500, 0.75], [1650, -1300, 0.65], [1800, 0, 0.42], [1950, 1200, 0.3]],
]
function rising(x, z) {
  let most = 0
  for (const crest of CRESTS) {
    for (let index = 1; index < crest.length; index++) {
      const [ax, az, a] = crest[index - 1]
      const [bx, bz, b] = crest[index]
      const [dx, dz] = [bx - ax, bz - az]
      const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      most = Math.max(most, mix(a, b, u) * Math.exp(-((x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2) / 6e5))
    }
  }
  return 0.2 + most
}
// The valley's floor: how high it is, climbing to its head, and how far it reaches from the river.
const HEAD = -4000
const floorAt = (z) => 5 + (z < -700 ? (-700 - z) * 0.055 : 0)
const floorWide = (z, east) => mix(east ? 260 : 170, 90, smoothstep(-400, -3200, z)) * (0.45 + 1.1 * noise(z / 330 + 3, east ? 5.5 : 1.5))

const RAIN = 0.004
const { wide, cells } = LAND
const side = cells + 1
export const { land, wash } = (() => {
  let was = null
  let wasSide = 0
  let area
  const dice = Float32Array.from({ length: 4096 }, (_, index) => 0.55 + 0.9 * noise(index * 7.31, 3.7)) // so that water does not run along the net
  for (const [across, steps] of [[65, 90], [129, 45], [side, 16]]) {
    const total = across * across
    const cell = wide / (across - 1)
    const y = new Float32Array(total)
    const lift = new Float32Array(total)
    const hold = new Float32Array(total) // the steepest its rock will stand
    const still = new Uint8Array(total)
    for (let row = 0, index = 0; row < across; row++) {
      for (let column = 0; column < across; column++, index++) {
        const [x, z] = [LAND.x + column * cell, LAND.z + row * cell]
        if (was) {
          const [u, v] = [(column * (wasSide - 1)) / (across - 1), (row * (wasSide - 1)) / (across - 1)]
          const [a, b] = [Math.min(wasSide - 2, Math.floor(u)), Math.min(wasSide - 2, Math.floor(v))]
          const from = b * wasSide + a
          y[index] = mix(mix(was[from], was[from + 1], u - a), mix(was[from + wasSide], was[from + wasSide + 1], u - a), v - b)
        }
        y[index] += (noise.layered(x / cell / 4 + across, z / cell / 4, 2) - 0.5) * cell * 0.12
        const [bentX, bentZ] = [x + 500 * (noise(x / 600, z / 600) - 0.5), z + 500 * (noise(x / 600 + 9, z / 600) - 0.5)]
        lift[index] = 14 * rising(bentX, bentZ) * (0.6 + 0.8 * noise.layered(x / 600, z / 600, 3))
        hold[index] = (1.05 + 0.3 * smoothstep(-4100, -4700, z)) * (0.75 + 0.6 * noise.layered(x / 260 + 5, z / 260, 3))
        const out = Math.abs(x - river(z))
        const floor = Math.max(cell * 0.75, floorWide(z, x > river(z)))
        if (row === 0 || column === 0 || row === across - 1 || column === across - 1) [y[index], still[index]] = [0, 1]
        else if (z > HEAD && out < floor) [y[index], still[index]] = [floorAt(z) + 14 * (out / floor) ** 3, 1]
      }
    }
    const to = new Int32Array(total)
    const far = new Float32Array(total)
    const first = new Int32Array(total + 1)
    const next = new Int32Array(total)
    const giving = new Int32Array(total)
    const order = new Int32Array(total) // every place after the one it drains to
    area = new Float32Array(total)
    const hops = Int32Array.of(-1, 1, -across, across, -across - 1, -across + 1, across - 1, across + 1)
    for (let step = 0; step < steps; step++) {
      first.fill(0)
      for (let index = 0; index < total; index++) {
        let best = 0
        let lowest = index
        if (!still[index]) {
          const here = y[index]
          for (let hop = 0; hop < 8; hop++) {
            const drop = here - y[index + hops[hop]]
            if (drop <= 0) continue
            const pull = drop * (hop < 4 ? 1 : Math.SQRT1_2) * dice[(index * 8 + hop) & 4095]
            if (pull <= best) continue
            best = pull
            lowest = index + hops[hop]
            far[index] = hop < 4 ? cell : cell * Math.SQRT2
          }
        }
        to[index] = lowest
        if (lowest !== index) first[lowest + 1]++
      }
      for (let index = 0; index < total; index++) next[index] = first[index + 1] += first[index]
      let known = 0
      for (let index = 0; index < total; index++) {
        if (to[index] === index) order[known++] = index
        else giving[--next[to[index]]] = index
      }
      for (let at = 0; at < known; at++) for (let give = first[order[at]]; give < first[order[at] + 1]; give++) order[known++] = giving[give]
      area.fill(cell * cell)
      for (let at = total - 1; at >= 0; at--) if (to[order[at]] !== order[at]) area[to[order[at]]] += area[order[at]]
      for (let at = 0; at < total; at++) {
        const index = order[at]
        if (still[index]) continue
        if (to[index] === index) {
          y[index] += lift[index]
          continue
        }
        const below = y[to[index]]
        const cut = (RAIN * 14 * Math.sqrt(area[index])) / far[index]
        y[index] = Math.min((y[index] + lift[index] + cut * below) / (1 + cut), below + hold[index] * far[index])
      }
      // The slopes creep, which rounds the hollows and leaves the crests sharp enough.
      for (let index = across + 1; index < total - across - 1; index++) if (!still[index]) y[index] += 0.05 * ((y[index - 1] + y[index + 1] + y[index - across] + y[index + across]) / 4 - y[index])
    }
    was = y
    wasSide = across
  }
  return { land: was, wash: Float32Array.from(area, (much) => Math.min(1, Math.max(0, (Math.log(much) - 7.6) / 5))) }
})()

// A net of numbers read back smoothly from the sixteen round a place. How much each counts lies
// halfway between the curve that goes through them all and the one that only leans toward them:
// the crests stay, the net's corners go.
const near = (u) => (u - 1.75) * u * u + 5 / 6
const next = (u) => (u / 3 - 0.25) * u * u
function readNet(net, x, z) {
  const px = Math.min(side - 2.01, Math.max(1, ((x - LAND.x) / wide) * cells))
  const pz = Math.min(side - 2.01, Math.max(1, ((z - LAND.z) / wide) * cells))
  const [cx, cz] = [Math.floor(px), Math.floor(pz)]
  const [u, v] = [px - cx, pz - cz]
  const [u0, u1, u2, u3] = [next(1 - u), near(u), near(1 - u), next(u)]
  const [v0, v1, v2, v3] = [next(1 - v), near(v), near(1 - v), next(v)]
  const at = cz * side + cx
  const line = (from) => u0 * net[from - 1] + u1 * net[from] + u2 * net[from + 1] + u3 * net[from + 2]
  return v0 * line(at - side) + v1 * line(at) + v2 * line(at + side) + v3 * line(at + 2 * side)
}
// Read a little to one side, by an amount that wanders: the net's own rows and columns are lost.
const bent = (x, z) => [x + 90 * (noise.layered(x / 210, z / 210, 2) - 0.5), z + 90 * (noise.layered(x / 210 + 40, z / 210, 2) - 0.5)]
export const washAt = (x, z) => readNet(wash, ...bent(x, z))

// ---------------------------------------------------------------- the gorge
// A smooth curve through [at, value] places that never overshoots them.
export function curve(places) {
  const pace = places.slice(1).map(([at, value], index) => (value - places[index][1]) / (at - places[index][0]))
  const lean = places.map((_, index) => {
    const [a, b] = [pace[index - 1] ?? pace[index], pace[index] ?? pace[index - 1]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (at) => {
    if (at <= places[0][0]) return places[0][1]
    let index = 1
    while (index < places.length && places[index][0] < at) index++
    if (index === places.length) return places[index - 1][1]
    const [[from, a], [to, b]] = [places[index - 1], places[index]]
    const u = (at - from) / (to - from)
    return mix(a, b, u * u * (3 - 2 * u)) + (to - from) * u * (1 - u) * (lean[index - 1] * (1 - u) - lean[index] * u)
  }
}
// Its two brinks, as x for every z, and how it falls from them to the water. Where it is seen close,
// cliffs.js hangs a wall of real rock on it, and the ground itself stands back a little behind that.
const westBrink = curve([[-1500, -120], [-900, -96], [-620, -118], [-420, -92], [-260, -70], [-130, -82], [-60, -76], [-24, -69], [20, -72], [90, -86], [220, -98], [420, -110], [900, -140]])
const eastBrink = curve([[-1500, 40], [-900, 40], [-620, 58], [-440, 92], [-330, 92], [-120, 88], [-70, 80], [-24, 70], [30, 76], [120, 94], [260, 106], [420, 120], [900, 150]])
// At its foot a gravel bank goes down under the water: ground that lay just as high as the water
// would be torn into pieces where the two meet.
const WEST = [[-78, RIVER - 0.5], [-66, RIVER + 0.35], [-54, RIVER + 1], [-44, -58], [-27, -47], [-15, -33], [-8, -17], [-3, -3], [0, 5], [5, 24], [26, 62], [300, 600]]
const EAST = [[-78, RIVER - 0.5], [-66, RIVER + 0.35], [-54, RIVER + 1], [-42, -56], [-24, -33], [-12, -13], [-4, -3], [0, 1], [8, 12], [60, 60], [300, 400]]
const westFall = curve(WEST)
const eastFall = curve(EAST)
const turned = (places) => curve(places.slice(2).map(([at, value]) => [value, at]))
const [westBack, eastBack] = [turned(WEST), turned(EAST)]
// The wall itself, as x for a place along the gorge and a height up it.
export const wallAt = { west: (z, y) => westBrink(z) - westBack(y), east: (z, y) => eastBrink(z) + eastBack(y) }
export const WALLS = { west: [-400, 230], east: [-300, 230] }
const hung = ([from, to], z) => 2.6 * smoothstep(from - 10, from + 40, z) * (1 - smoothstep(to - 40, to + 10, z))
// The rock is left as it lies where the viaduct meets it.
export const calmed = (z) => smoothstep(5, 24, Math.abs(z + 26))

// The height of the ground.
export function height(x, z) {
  const lying = readNet(land, ...bent(x, z))
  if (z < -1900 || x < -900 || x > 900) return lying
  let y = lying
  const water = river(z)
  // The rock the line comes out of: a spur of the west side that reaches the gorge.
  const spur = Math.exp(-(((z + 62) / 135) ** 2)) * smoothstep(20, -100, x) * (1 - smoothstep(-260, -520, x))
  y += 74 * spur + 7 * (noise.layered(x / 46, z / 46, 3) - 0.5)
  // The gorge, cut down through the valley's floor. Its walls stand out and fall back.
  const rough = 16 * (noise.layered(x / 52, z / 40, 2) - 0.5) + 6 * (noise.layered(x / 14 + 7, z / 11, 2) - 0.5)
  const calm = calmed(z)
  const [west, east] = [hung(WALLS.west, z), hung(WALLS.east, z)]
  const wall = x < water ? westFall(westBrink(z) - x + (rough * (1 - west / 2.6) - west) * calm) : eastFall(x - eastBrink(z) + (rough * (1 - east / 2.6) - east) * calm)
  y = Math.min(y, wall)
  // The bed, level across the river.
  const wet = Math.abs(x - water)
  if (wet < 30) y = Math.min(y, mix(RIVER - 2.2, RIVER + 1, smoothstep(3, 12, wet + 5 * (noise(x / 13, z / 19) - 0.5))) + 0.9 * (noise.layered(x / 6, z / 6, 2) - 0.5) + 30 * smoothstep(12, 32, wet) ** 2)
  // Up the valley it climbs, till it is only the river's bed.
  if (z < -700) y = mix(y, Math.min(lying, y + 90), smoothstep(-700, -1500, z))
  // The shelf the line runs on: a bank down to the valley on one side, a cutting on the other.
  if (x > 40 && x < 190 && z < 60 && z > -760) {
    const { off, s } = nearLine(x, z, VIADUCT - 6)
    if (s > VIADUCT - 4) {
      const room = 4.2 + 8 * smoothstep(222, 246, s) * (1 - smoothstep(340, 360, s)) // for the halt
      const beyond = off < 0 ? Math.max(0, -off - 3.4) : Math.max(0, off - room)
      // Where the viaduct's last walls stand they hold the bank, and the rock outside them is left low.
      const held = 9 * (1 - smoothstep(VIADUCT + 8, VIADUCT + 26, s))
      // On the way to the halt nothing stands between the line and the gorge.
      const open = off < 0 ? smoothstep(166, 186, s) * (1 - smoothstep(238, 262, s)) : 0
      // Behind the platform the ground lies as high as it does.
      const level = -0.62 + (off > 0 ? 0.96 * smoothstep(6, 10.5, off) * smoothstep(236, 246, s) * (1 - smoothstep(336, 348, s)) : 0)
      y = Math.min(level + beyond * mix(0.8, -0.34, open), Math.max(level - held - beyond * 0.7, y))
    }
  }
  return y
}
