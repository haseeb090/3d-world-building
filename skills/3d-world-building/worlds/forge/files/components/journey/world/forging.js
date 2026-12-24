// The shapes of the forge that change or are cut by nature: the bar of steel in each of its stages,
// the slate it ends on, the coals. Plain geometry with no page in it, so the tests load it in Node.
//
// The steel is one mesh, rows along it and columns round it, and it keeps the same rows and columns
// from the billet to the finished blade: every stage says only where each of its points stands.
// Between two stages the graphics card mixes them (three's morph targets), so a bar draws out into
// a knife as one piece of steel does.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { seeded } from "./build.js"
import { createNoise, smoothstep } from "./terrain.js"

const mix = (a, b, x) => a + (b - a) * x
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))

// The knife, ten times life: along x from the end of its tang to its tip, lying on its side with
// its spine toward -z, its edge toward +z and its underside at y = 0.
export const KNIFE = { butt: -1.66, heel: -0.6, tip: 1.62, spine: -0.2, edge: 0.285, thick: 0.034, bevel: 0.03 }
const HEEL = [0.3, 0.36] // the share of the bar's length in which the tang becomes the blade

const spineAt = (u) => KNIFE.spine + 0.235 * clamp((u - 0.3) / 0.7) ** 2.2
const edgeAt = (u) => KNIFE.edge - 0.25 * clamp((u - 0.24) / 0.76) ** 2.5
const bladeAt = (s) => clamp((s - HEEL[1]) / (1 - HEEL[1]))

// A hammered face: shallow bowls that meet in ridges, each round its own blow.
function hammered(seed, apart) {
  const random = seeded(seed)
  const own = new Map()
  const centre = (i, j) => {
    const key = i * 4096 + j
    if (!own.has(key)) own.set(key, [(i + 0.5 + (random() - 0.5) * 0.8) * apart, (j + 0.5 + (random() - 0.5) * 0.8) * apart, random()])
    return own.get(key)
  }
  // Every bowl is made in the same order, whatever is asked for first.
  for (let i = -16; i <= 16; i++) for (let j = -8; j <= 8; j++) centre(i, j)
  return (x, z) => {
    const [i, j] = [Math.floor(x / apart), Math.floor(z / apart)]
    let low = 0
    for (let a = i - 1; a <= i + 1; a++) {
      for (let b = j - 1; b <= j + 1; b++) {
        const [cx, cz, deep] = centre(a, b)
        const d = (x - cx) ** 2 + (z - cz) ** 2
        low += Math.exp(-(d / (apart * apart) - deep * 0.18) * 16)
      }
    }
    return (-Math.log(low) / 16) * apart * apart
  }
}

const noise = createNoise(11)
const wander = (x, z, size = 1) => noise.layered(x * size + 40, z * size + 40, 3) - 0.5

// ---------------------------------------------------------------- the stages of the steel
// Each gives, for a share `s` of the bar's length: where that is (x), its two sides (z0 toward the
// spine, z1 toward the edge), how thick it is across (`thick(a)`, a 0 at the spine to 1 at the edge),
// how round its corners are, and how deep it was hammered.
const bowls = [hammered(3, 0.2), hammered(5, 0.165), hammered(9, 0.15)]
const STAGES = [
  // The billet: a short bar, its corners eased by the fire and the first blows.
  (s) => {
    const x = mix(-0.7, 0.7, s)
    const swell = 0.012 * Math.sin(Math.PI * s)
    return { x, z0: -0.225 - swell + 0.012 * wander(x, 1, 3), z1: 0.225 + swell + 0.012 * wander(x, 5, 3), thick: () => 0.31 + swell, round: 0.05, end: 0.045, blow: (z) => 0.55 * bowls[0](x, z) }
  },
  // Drawn at one end.
  (s) => {
    const x = mix(-0.92, 1.12, s)
    const down = smoothstep(0.3, 0.8, s)
    const half = mix(0.23, 0.21, down)
    return { x, z0: -half + 0.03 * wander(x, 1, 3), z1: half + 0.03 * wander(x, 5, 3), thick: () => mix(0.27, 0.13, down), round: mix(0.05, 0.035, down), end: 0.035, blow: (z) => mix(0.45, 0.8, down) * bowls[1](x, z) }
  },
  // Drawn out from end to end, and the shoulder of the tang set down.
  (s) => {
    const x = mix(-1.4, 1.42, s)
    const tang = 1 - smoothstep(HEEL[0] - 0.08, HEEL[1] + 0.02, s)
    const tip = smoothstep(0.76, 1, s)
    const half = mix(0.21, 0.115, tang) * (1 - 0.72 * tip * tip)
    const middle = 0.035 * tip
    return { x, z0: middle - half + 0.035 * wander(x, 1, 3), z1: middle + half + 0.035 * wander(x, 5, 3), thick: () => mix(0.115, 0.075, smoothstep(0.2, 1, s)), round: 0.032, end: 0.03, blow: (z) => 1.0 * bowls[2](x, z) }
  },
  // Forged to the shape of a knife: black, a little thick, its outline as the hammer left it.
  (s) => {
    const u = bladeAt(s)
    const tang = 1 - smoothstep(HEEL[0] - 0.012, HEEL[1], s)
    const x = s < HEEL[1] ? mix(KNIFE.butt - 0.02, KNIFE.heel, s / HEEL[1]) : mix(KNIFE.heel, KNIFE.tip - 0.05, u)
    const [hang, hold] = [mix(0.06, 0.1, s / HEEL[1]), -0.045]
    const spine = mix(spineAt(u) - 0.008 + 0.022 * wander(x, 1, 2.6), hold - hang, tang)
    const edge = mix(edgeAt(u) + 0.012 + 0.03 * wander(x, 5, 2.6), hold + hang, tang)
    const blunt = 0.045 * smoothstep(0.86, 1, u)
    return { x, z0: spine - blunt, z1: edge + blunt * 0.6, thick: (a) => mix(mix(0.074, 0.05, a), 0.085, tang) * (1 - 0.35 * u), round: mix(0.018, 0.026, tang), end: 0.02, blow: (z) => mix(0.62, 0.3, tang) * bowls[2](x + 0.07, z) }
  },
  // Ground: flat from the spine to the edge, with a last narrow bevel, the heel cut square.
  (s) => {
    const u = bladeAt(s)
    const cut = smoothstep(0, 1, clamp((s - HEEL[0]) / (HEEL[1] - HEEL[0])))
    const x = s < HEEL[0] ? mix(KNIFE.butt, KNIFE.heel - 0.035, s / HEEL[0]) : s < HEEL[1] ? mix(KNIFE.heel - 0.035, KNIFE.heel, (s - HEEL[0]) / (HEEL[1] - HEEL[0])) : mix(KNIFE.heel, KNIFE.tip, u)
    const [hang, hold] = [mix(0.05, 0.085, clamp(s / HEEL[0])), -0.045]
    const thick = KNIFE.thick * (1 - 0.68 * u ** 1.6)
    const high = edgeAt(u) - spineAt(u)
    const bevel = Math.min(KNIFE.bevel, high * 0.3)
    return {
      x, z0: mix(hold - hang, spineAt(u), cut ** 0.4), z1: mix(hold + hang, edgeAt(u), cut), round: mix(0.012, 0.0045, cut), end: 0.004, blow: () => 0, bevel: mix(0.02, bevel, cut),
      thick: (a, over) => mix(0.05, over > 0 ? mix(thick * 0.36, 0.0022, over) : mix(thick, thick * 0.36, a), cut),
    }
  },
]

// ---------------------------------------------------------------- one mesh for all of them
const spread = (from, to, steps) => Array.from({ length: steps }, (_, step) => mix(from, to, (step + 0.5) / steps))
const ARC = 5
const TOP = 34 // columns across the flat, and those of the bevel
const BEVEL = 4
const UNDER = 14
const ROWS = [...spread(0, HEEL[0], 44), ...spread(HEEL[0], HEEL[1], 22), ...spread(HEEL[1], 0.95, 206), ...spread(0.95, 1, 22)]

// One row of a stage as a ring of points: over the top from spine to edge, round the edge, back
// underneath, and up the spine. `inset` draws it in all round, `shut` closes it to its middle.
function ring(stage, s, inset, shut, x) {
  const row = stage(s)
  const [z0, z1] = [row.z0 + inset, Math.max(row.z0 + inset + 0.0008, row.z1 - inset)]
  const most = row.thick(0, 0)
  const less = clamp(1 - (2 * inset) / most, 0.02)
  const wide = z1 - z0
  const round = Math.min(Math.max(row.round - inset, 0.0004), wide * 0.48)
  const out = []
  const put = (y, z, over) => out.push([x, y, z, over])
  // How high its top stands at a place across it, above the anvil it lies on.
  const top = (z, a, over) => row.thick(a, over) * less + inset * 0.6 + (inset ? 0 : row.blow(z) - 0.003)
  const bevel = row.bevel ? Math.min(row.bevel, wide * 0.3) : wide * 0.07
  const [from, line] = [z0 + round, z1 - round - bevel]
  for (let step = 0; step < TOP; step++) {
    const a = step / (TOP - 1)
    const z = mix(from, line, a)
    put(top(z, (z - z0) / wide, 0), z, a - 1)
  }
  for (let step = 1; step <= BEVEL; step++) {
    const over = step === 1 ? 0.03 : (step - 1) / (BEVEL - 1)
    const z = mix(line, z1 - round, over)
    put(top(z, (z - z0) / wide, row.bevel ? Math.max(over, 1e-4) : 0), z, over)
  }
  const side = (edge, way) => {
    const high = top(edge, way > 0 ? 1 : 0, way > 0 && row.bevel ? 1 : 0)
    const low = inset * 0.6
    const r = Math.min(round, (high - low) * 0.5)
    const points = []
    for (let step = 1; step <= ARC * 2; step++) {
      const upper = step <= ARC
      const turn = ((upper ? step - 0.5 : step - ARC - 0.5) / ARC) * (Math.PI / 2)
      points.push(upper ? [high - r + r * Math.cos(turn), edge + way * (-round + round * Math.sin(turn))] : [low + r - r * Math.sin(turn), edge + way * (-round + round * Math.cos(turn))])
    }
    return points
  }
  for (const [y, z] of side(z1, 1)) put(y, z, 1)
  for (let step = 0; step < UNDER; step++) put(inset * 0.6, mix(z1 - round, z0 + round, step / (UNDER - 1)), step < 2 ? 0.5 : -1)
  for (const [y, z] of side(z0, -1).reverse()) put(y, z, -1)
  if (shut > 0) {
    const middle = [most * 0.5, (z0 + z1) / 2]
    for (const point of out) {
      point[1] = mix(point[1], middle[0], shut)
      point[2] = mix(point[2], middle[1], shut)
    }
  }
  return out
}

// All the rows of a stage: its end faces eased by `end` metres and closed in the middle.
function stageOf(stage) {
  const rows = []
  const [first, last] = [stage(0), stage(1)]
  const cap = (row, s, way) => {
    const list = []
    for (let step = 0; step <= 4; step++) {
      const turn = (step / 4) * (Math.PI / 2)
      list.push(ring(stage, s, row.end * (1 - Math.cos(turn)), 0, row.x + way * row.end * Math.sin(turn)))
    }
    for (const shut of [0.25, 0.6, 1]) list.push(ring(stage, s, row.end, shut, row.x + way * row.end))
    return list
  }
  rows.push(...cap(first, 0, -1).reverse())
  for (const s of ROWS) rows.push(ring(stage, s, 0, 0, stage(s).x))
  rows.push(...cap(last, 1, 1))
  return rows
}

const facing = new THREE.Vector3()
export function steelGeometry() {
  const stages = STAGES.map(stageOf)
  const [high, wide] = [stages[0].length, stages[0][0].length]
  const index = []
  for (let row = 0; row < high - 1; row++) {
    for (let column = 0; column < wide; column++) {
      const [a, b] = [row * wide + column, row * wide + ((column + 1) % wide)]
      index.push(a, b, a + wide, b, b + wide, a + wide)
    }
  }
  const made = stages.map((rows) => {
    const built = new THREE.BufferGeometry()
    built.setAttribute("position", new THREE.Float32BufferAttribute(rows.flat().flatMap(([x, y, z]) => [x, y, z]), 3))
    built.setIndex(index)
    built.computeVertexNormals()
    return built
  })
  const steel = made[0]
  const count = steel.attributes.position.count
  steel.morphAttributes.position = made.slice(1).map(({ attributes }) => attributes.position)
  steel.morphAttributes.normal = made.slice(1).map(({ attributes }) => attributes.normal)
  // Where each point was in the billet, where it is in the knife, and what the fire makes of it: how
  // far along the bar it is, and how near a corner, where steel cools first.
  const [billet, knife] = [made[0].attributes.position, made[4].attributes.position]
  const cut = new Float32Array(count * 3)
  const fire = new Float32Array(count * 2)
  const rest = new Float32Array(count * 3)
  const half = [0.745, 0.155, 0.225]
  for (let point = 0; point < count; point++) {
    const over = stages[4][Math.floor(point / wide)][point % wide][3]
    cut.set([knife.getX(point), knife.getZ(point), over], point * 3)
    facing.fromBufferAttribute(billet, point)
    facing.toArray(rest, point * 3)
    const near = [half[0] - Math.abs(facing.x), half[1] - Math.abs(facing.y - half[1]), half[2] - Math.abs(facing.z)].sort((a, b) => a - b)
    fire.set([clamp((facing.x + half[0]) / (half[0] * 2)), Math.exp(-Math.max(0, near[1]) / 0.1)], point * 2)
  }
  steel.setAttribute("aCut", new THREE.BufferAttribute(cut, 3))
  steel.setAttribute("aFire", new THREE.BufferAttribute(fire, 2))
  steel.setAttribute("aRest", new THREE.BufferAttribute(rest, 3))
  steel.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3))
  return steel
}

// The light steel gives as it heats: black, dull red, cherry, orange at 1 and yellow white over it. The
// shader mixes the same list (temper.js), so what the bar gives and what falls on the anvil agree.
export const HEATS = [
  [0.1, [0, 0, 0]],
  [0.24, [0.012, 0.0006, 0]],
  [0.37, [0.1, 0.0055, 0.0002]],
  [0.5, [0.34, 0.019, 0.0004]],
  [0.62, [0.6, 0.06, 0.0006]],
  [0.74, [0.8, 0.16, 0.0015]],
  [0.86, [1.05, 0.4, 0.006]],
  [0.98, [1.7, 1, 0.14]],
  [1.12, [4, 3.2, 1.6]],
]
export function heatLight(heat, out = [0, 0, 0]) {
  out.fill(0)
  for (let step = 1; step < HEATS.length; step++) {
    const share = smoothstep(HEATS[step - 1][0], HEATS[step][0], heat)
    for (let part = 0; part < 3; part++) out[part] += (HEATS[step][1][part] - out[part]) * share
  }
  return out
}

// ---------------------------------------------------------------- the slate
// A split slab, its layers standing in steps, wet: the water lies level at y = 0 and the stone comes
// up out of it. `rise(x, z)` is its height, in the slab's own metres, the knife's edge along z = 0.28.
const split = createNoise(29)
const layered = (x, z, size, octaves) => split.layered(x * size + 60, z * size + 60, octaves) - 0.5
export function rise(x, z) {
  // Where a layer has broken away: a ragged line behind the blade, wandering the more the farther off.
  const ragged = 0.05 * layered(x, z, 5, 3) + 0.03 * layered(x, z, 17, 2)
  const step = (at, high, wander, wide = 0.045) => high * smoothstep(at + wide, at - wide, z + ragged + wander * layered(x, at * 9, 0.7, 3))
  let y = -0.012 + 0.052 * layered(x, z, 0.75, 4) + 0.02 * layered(x * 0.6, z * 1.6, 3.2, 3)
  // It comes away in leaves: the slope is made of small level shelves.
  const leaf = 0.011
  const shelf = y / leaf
  y = (Math.floor(shelf) + smoothstep(0.62, 1, shelf - Math.floor(shelf))) * leaf
  // In front the water is deeper, and nothing breaks it.
  y -= 0.05 * smoothstep(0.38, 0.8, z)
  y += step(-0.24, 0.115, 0.16) + step(-0.5, 0.06, 0.5) + step(-1.3, 0.07, 1.9) + 0.006 * layered(x, z, 14, 2)
  // Its outline: broken, and falling away.
  const out = Math.max(Math.abs(x) - 3.7, -z - 2.05, z - 2.9) + 0.42 * layered(x, z, 1.1, 3)
  return y - 0.6 * smoothstep(-0.02, 0.1, out) - 0.5 * smoothstep(0.1, 0.16, out)
}
export function slateGeometry(cell = 0.0225) {
  const [columns, rows] = [Math.round(8.2 / cell) + 1, Math.round(5.4 / cell) + 1]
  const points = new Float32Array(columns * rows * 3)
  const normals = new Float32Array(columns * rows * 3)
  const deep = new Float32Array(columns * rows)
  const heights = new Float32Array(columns * rows)
  const at = (column, row) => [-4.1 + column * cell, -2.35 + row * cell]
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) heights[row * columns + column] = rise(...at(column, row))
  const height = (column, row) => heights[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)]
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const point = row * columns + column
      const [x, z] = at(column, row)
      // The stone keeps its shape under the water (aDeep is how far below it is): the sheet is level.
      points.set([x, Math.max(0, heights[point]), z], point * 3)
      facing.set(height(column - 1, row) - height(column + 1, row), 2 * cell, height(column, row - 1) - height(column, row + 1)).normalize().toArray(normals, point * 3)
      deep[point] = heights[point]
    }
  }
  const index = []
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const a = row * columns + column
      if (Math.max(heights[a], heights[a + 1], heights[a + columns], heights[a + columns + 1]) < -0.55) continue
      // Cut each square the way the stone runs, or its broken edges would come out as saw teeth.
      const [b, c, d] = [a + 1, a + columns, a + columns + 1]
      if (Math.abs(heights[a] - heights[d]) < Math.abs(heights[b] - heights[c])) index.push(a, c, d, a, d, b)
      else index.push(a, c, b, b, c, d)
    }
  }
  const slate = new THREE.BufferGeometry()
  slate.setAttribute("position", new THREE.BufferAttribute(points, 3))
  slate.setAttribute("normal", new THREE.BufferAttribute(normals, 3))
  slate.setAttribute("aDeep", new THREE.BufferAttribute(deep, 1))
  slate.setAttribute("color", new THREE.BufferAttribute(new Float32Array(columns * rows * 3).fill(1), 3))
  slate.setIndex(index)
  return slate
}

// ---------------------------------------------------------------- the onion
// One whole, and half of another cut across. Each is a grid turned round its own upright axis, its
// root below; `half` stops at the middle and is closed by the cut. As wide as 1, to be scaled.
const BULB = new THREE.CatmullRomCurve3([[0.001, -0.88], [0.16, -0.885], [0.52, -0.77], [0.86, -0.44], [1, 0], [0.9, 0.42], [0.6, 0.72], [0.3, 0.9], [0.17, 1.08], [0.13, 1.28], [0.17, 1.44]].map(([r, y]) => new THREE.Vector3(r, y, 0)))
function bulb(half, seed) {
  const [sides, rows] = [72, half ? 26 : 54]
  const [points, bulbs, index] = [[], [], []]
  const put = (x, y, z, cut) => {
    points.push(x, y, z)
    bulbs.push(x, y, z, cut)
  }
  const wander = (a, y) => 1 + 0.035 * (noise.layered(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4 + y * 0.7, 2) - 0.5) + 0.006 * Math.cos(a * 11 + seed)
  const grid = (from, count) => {
    for (let row = 0; row < count - 1; row++) for (let side = 0; side < sides; side++) {
      const [a, b] = [from + row * sides + side, from + row * sides + ((side + 1) % sides)]
      index.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  const end = half ? 0.4 : 1
  for (let row = 0; row < rows; row++) {
    const { x: r, y } = BULB.getPoint((row / (rows - 1)) * end)
    // The neck is dry and twisted, its mouth torn.
    const neck = half ? 0 : smoothstep(0.85, 1.4, y)
    for (let side = 0; side < sides; side++) {
      const a = (side / sides) * Math.PI * 2 + neck * 0.9
      const out = r * wander(a, y) * (1 + neck * 0.35 * Math.cos(a * 5 + seed))
      put(Math.cos(a) * out, y + neck * 0.12 * Math.cos(a * 3 + 1), Math.sin(a) * out, 0)
    }
  }
  grid(0, rows)
  if (half) {
    const from = points.length / 3
    const { x: r, y } = BULB.getPoint(end)
    // The knife leaves the edge a little proud and the middle a little hollow.
    for (const share of [1, 0.985, 0.8, 0.55, 0.3, 0.001]) for (let side = 0; side < sides; side++) {
      const a = (side / sides) * Math.PI * 2
      const out = r * wander(a, y) * share
      put(Math.cos(a) * out, y + 0.012 * (1 - share), Math.sin(a) * out, 1)
    }
    grid(from, 6)
  }
  const made = new THREE.BufferGeometry()
  made.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  made.setAttribute("aBulb", new THREE.Float32BufferAttribute(bulbs, 4))
  made.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(points.length).fill(1), 3))
  made.setIndex(index)
  made.computeVertexNormals()
  return made
}
export const onionGeometry = () => ({ whole: bulb(false, 3), half: bulb(true, 11) })

// ---------------------------------------------------------------- the coals
// A heap of them in one geometry: `aCoal` is each one's own number and how high in the heap it lies.
export function coalsGeometry(count = 230) {
  const random = seeded(17)
  const lumps = Array.from({ length: 5 }, (_, kind) => {
    const lump = new THREE.IcosahedronGeometry(1, 2)
    const points = lump.attributes.position
    for (let point = 0; point < points.count; point++) {
      facing.fromBufferAttribute(points, point)
      const out = 0.72 + 0.62 * noise.layered(facing.x * 1.2 + kind * 9 + facing.z * 0.7, facing.y * 1.2 + facing.z * 1.1 + 20, 2)
      points.setXYZ(point, facing.x * out, facing.y * out * 0.8, facing.z * out * 0.9)
    }
    lump.computeVertexNormals()
    lump.deleteAttribute("uv")
    return lump
  })
  const placed = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  const parts = Array.from({ length: count }, () => {
    const [round, out] = [random() * Math.PI * 2, Math.sqrt(random())]
    const [x, z] = [Math.cos(round) * out * 2.5, Math.sin(round) * out * 1.05]
    const heap = 0.62 * (1 - out * out) ** 0.8
    const lump = lumps[Math.floor(random() * lumps.length)].clone()
    placed.compose(new THREE.Vector3(x, heap * mix(0.72, 1, random()), z), turn.setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)), new THREE.Vector3().setScalar(mix(0.13, 0.26, random())))
    lump.applyMatrix4(placed)
    const own = random()
    lump.setAttribute("aCoal", new THREE.Float32BufferAttribute(Array.from({ length: lump.attributes.position.count }, () => [own, 1 - out]).flat(), 2))
    return lump
  })
  return mergeGeometries(parts, false)
}
