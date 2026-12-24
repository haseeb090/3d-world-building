// The two walls of the gorge where they are seen close: real rock, with beds that step out over one
// another, buttresses, chimneys and ledges. The ground (relief.js) is a height for every place, so
// it can be steep but never craggy; these are sheets hung on it, pushed in and out by the metre.
import * as THREE from "three"
import { RIVER, WALLS, calmed, height, wallAt } from "./relief.js"
import { createNoise, smoothstep } from "./terrain.js"
import { seeded } from "./build.js"

const noise = createNoise(44)
const mix = (a, b, u) => a + (b - a) * u

// How far the rock stands out (toward the river) at a place along the wall and a height up it.
function bulge(z, y, way) {
  const own = way * 40
  const lie = (y + 0.12 * z * way + 7 * (noise(z / 55 + own, 2.5) - 0.5)) / (9 + 4 * noise(z / 90 + own, 8.5))
  const bed = Math.floor(lie)
  const up = lie - bed
  // Each bed stands out by its own amount and leans back as it rises, to a ledge under the next.
  const beds = 5.2 * (noise(bed * 3.7 + own, z / 46) - 0.42) + 2.6 * (1 - up) - 1.6 * smoothstep(0.8, 1, up)
  const buttress = 13 * (noise.layered(z / 30 + own, y / 110, 2) - 0.5)
  const chimney = -5.5 * smoothstep(0.62, 0.8, noise(z / 11 + own, y / 70 + 3))
  const rough = 2.6 * (noise.layered(z / 6 + own, y / 4.6, 3) - 0.5)
  return beds + buttress + chimney + rough
}

function wall(side) {
  const way = side === "west" ? 1 : -1
  const [from, to] = WALLS[side]
  // Closer columns where the viaduct stands.
  const across = []
  for (let z = to; z > from; z -= z < 110 && z > -150 ? 2.5 : 5.5) across.push(z)
  const rows = side === "west" ? 72 : 40
  const points = []
  const corners = []
  const outs = [] // how far each point stands out from the plain wall
  for (const z of across) {
    const over = side === "west" ? wallAt.west(z, 62) - 1 : wallAt.east(z, 9)
    const top = [over, height(over, z) - 0.6]
    const ends = smoothstep(from, from + 30, z) * (1 - smoothstep(to - 30, to, z))
    for (let row = 0; row <= rows; row++) {
      const v = row / rows
      const y = mix(RIVER - 2, top[1], v)
      // It dies into the ground at its foot, its head and its two ends.
      const free = ends * smoothstep(0, 0.1, v) * (1 - smoothstep(0.86, 1, v)) * mix(calmed(z), 1, Math.max(smoothstep(-8, -34, y) * 0.8, smoothstep(13, 26, y)))
      const out = bulge(z, y, way) * free
      outs.push(out)
      let x = wallAt[side](z, y) + way * (out + 0.35 * calmed(z) - 0.9 * (1 - calmed(z)))
      x = mix(x, top[0], smoothstep(0.93, 1, v))
      points.push(x, y, z)
    }
  }
  const high = rows + 1
  for (let column = 0; column < across.length - 1; column++) for (let row = 0; row < rows; row++) {
    const here = column * high + row
    const list = [here, here + high, here + 1, here + 1, here + high, here + high + 1]
    corners.push(...(way > 0 ? list : list.toReversed()))
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setIndex(corners)
  built.computeVertexNormals()
  // Where it lies back between what stands out round it, no sky reaches and the rock is dark.
  built.userData.hollow = Float32Array.from(outs, (own, index) => {
    const [column, row] = [Math.floor(index / high), index % high]
    let [sum, many] = [0, 0]
    for (let a = Math.max(0, column - 2); a <= Math.min(across.length - 1, column + 2); a++) for (let b = Math.max(0, row - 2); b <= Math.min(rows, row + 3); b++, many++) sum += outs[a * high + b]
    return Math.min(1, Math.max(0, (sum / many - own - 0.15) / 2.1))
  })
  return built
}

export const CLIFFS = [wall("west"), wall("east")]
// Its ledges, where a seed can take hold: [x, y, z] of the flatter places.
export const LEDGES = CLIFFS.flatMap(({ attributes: { position, normal } }) => {
  const list = []
  for (let index = 0; index < position.count; index++) if (normal.getY(index) > 0.6 && position.getY(index) > -52) list.push([position.getX(index), position.getY(index), position.getZ(index)])
  return list
})

// Places anywhere on the two walls, for what grows there: `keep(at, up, random)` says how likely one
// is taken (`up`: 1 on level ground, 0 on a sheer face).
export function onWalls(count, seed, keep) {
  const random = seeded(seed * 331 + 5)
  const [a, b, c, side, over, up] = Array.from({ length: 6 }, () => new THREE.Vector3())
  const list = []
  for (let index = 0; index < count; index++) {
    const { index: corners, attributes: { position } } = CLIFFS[index % 2]
    const from = 3 * Math.floor((random() * corners.count) / 3)
    ;[a, b, c].forEach((corner, k) => corner.fromBufferAttribute(position, corners.getX(from + k)))
    up.crossVectors(side.subVectors(b, a), over.subVectors(c, a)).normalize()
    const [u, v] = [random(), random()].sort((p, q) => p - q)
    const at = [a, b, c].reduce((sum, corner, k) => sum.map((value, way) => value + corner.getComponent(way) * [u, v - u, 1 - v][k]), [0, 0, 0])
    if (random() < keep(at, up.y, random)) list.push(at)
  }
  return list
}
