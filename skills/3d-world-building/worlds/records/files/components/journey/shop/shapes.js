// The shapes that carry pictures: a sleeve and its spine, the many small sleeves of the room, the runs of
// spines on the shelves. Plain geometry, so the tests can load it in Node.
import * as THREE from "three"

export const SIZE = 3.15 // a sleeve's side, in decimetres
const STRIP = 32 / 832 // how much of a sleeve's picture is its spine, at the left
export const BACK = 200 / 1000 // and how much is its back, at the foot

// Collects four-cornered faces, corners given anticlockwise as they are seen.
function faces() {
  const position = []
  const normal = []
  const uv = []
  const [u, v] = [new THREE.Vector3(), new THREE.Vector3()]
  const put = (corners, places, normals) => {
    const points = corners.map((corner) => (corner.isVector3 ? corner : new THREE.Vector3(...corner)))
    u.subVectors(points[1], points[0])
    v.subVectors(points[3], points[0]).crossVectors(u, v).normalize()
    for (const index of [0, 1, 2, 0, 2, 3]) {
      position.push(...points[index].toArray())
      normal.push(...(normals ? normals[index] : v.toArray()))
      uv.push(...places[index])
    }
  }
  const geometry = () => {
    const made = new THREE.BufferGeometry()
    made.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
    made.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
    made.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
    made.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(position.length).fill(1), 3))
    return made
  }
  return { put, geometry }
}

// One sleeve, standing with its middle at the origin and its front toward +z. Its two faces swell a
// little over the disc; it is shut on three sides and open on the right, where the disc comes out.
export function sleeve() {
  const { put, geometry } = faces()
  const half = SIZE / 2
  const count = 12
  const at = (index) => -half + (index / count) * SIZE
  // Half its thickness at a point: thin where it is folded, fuller in the middle and at its mouth.
  const deep = (x, y) => {
    const [across, up] = [x / half, y / half]
    return 0.012 + 0.019 * (1 - up ** 4) * (1 - Math.max(0, -across) ** 5)
  }
  const slope = (x, y) => [(deep(x + 0.01, y) - deep(x - 0.01, y)) / 0.02, (deep(x, y + 0.01) - deep(x, y - 0.01)) / 0.02]
  for (const side of [1, -1]) {
    const [from, high] = side > 0 ? [BACK, 1 - BACK] : [0, BACK]
    for (let row = 0; row < count; row++) {
      for (let column = 0; column < count; column++) {
        const [x0, x1, y0, y1] = [at(column), at(column + 1), at(row), at(row + 1)]
        const list = side > 0 ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]
        put(
          list.map(([x, y]) => [x, y, side * deep(x, y)]),
          list.map(([x, y]) => [STRIP + (0.5 + (side * x) / SIZE) * (1 - STRIP), from + (0.5 + y / SIZE) * high]),
          list.map(([x, y]) => {
            const [sx, sy] = slope(x, y)
            return new THREE.Vector3(-sx, -sy, side).normalize().toArray()
          })
        )
      }
    }
  }
  // The spine, gently rounded, and the folded edges along the top and the foot.
  const bow = [[0, -0.013], [-0.007, -0.006], [-0.007, 0.006], [0, 0.013]]
  for (let index = 0; index < 3; index++) {
    const [[ax, az], [bx, bz]] = [bow[index], bow[index + 1]]
    put([[-half + ax, -half, az], [-half + bx, -half, bz], [-half + bx, half, bz], [-half + ax, half, az]], [[(index / 3) * STRIP, BACK], [((index + 1) / 3) * STRIP, BACK], [((index + 1) / 3) * STRIP, 1], [(index / 3) * STRIP, 1]])
  }
  for (const up of [1, -1]) {
    for (let column = 0; column < count; column++) {
      const [x0, x1] = up > 0 ? [at(column), at(column + 1)] : [at(column + 1), at(column)]
      put([[x0, up * half, deep(x0, half)], [x1, up * half, deep(x1, half)], [x1, up * half, -deep(x1, half)], [x0, up * half, -deep(x0, half)]], Array(4).fill([STRIP * 0.5, 0.5]))
    }
  }
  // In a crate the light stops short of a sleeve's foot, so its back darkens on the way down.
  const made = geometry()
  const { position, uv, color } = made.attributes
  for (let index = 0; index < position.count; index++) {
    if (uv.getY(index) >= BACK) continue
    const light = 0.22 + 0.78 * (position.getY(index) / SIZE + 0.5) ** 2
    color.setXYZ(index, light, light, light)
  }
  return made
}

// Many small sleeves as one shape. Each: `at` the middle of its foot, `turn` [x, y, z] about it, and which
// `cover` of the picture (six across, four down) it wears.
const [ACROSS, DOWN] = [6, 4]
export function sleeves(list) {
  const { put, geometry } = faces()
  const [half, thick] = [SIZE / 2, 0.016]
  const turned = new THREE.Matrix4()
  const place = new THREE.Vector3()
  for (const { at, turn = [0, 0, 0], cover, thick: t = thick } of list) {
    turned.makeRotationFromEuler(new THREE.Euler(...turn, "YXZ")).setPosition(place.set(...at))
    const p = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(turned)
    const [column, row] = [cover % ACROSS, Math.floor(cover / ACROSS)]
    const uv = (u, v) => [(column + 0.012 + u * 0.976) / ACROSS, 1 - (row + 0.012 + (1 - v) * 0.976) / DOWN]
    put([p(-half, 0, t), p(half, 0, t), p(half, SIZE, t), p(-half, SIZE, t)], [uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1)])
    put([p(half, 0, -t), p(-half, 0, -t), p(-half, SIZE, -t), p(half, SIZE, -t)], Array(4).fill(uv(0.04, 0.5)))
    // Its edges are folded card, the colour of the cover's ground.
    put([p(-half, SIZE, t), p(half, SIZE, t), p(half, SIZE, -t), p(-half, SIZE, -t)], Array(4).fill(uv(0.07, 0.94)))
    put([p(-half, 0, -t), p(-half, 0, t), p(-half, SIZE, t), p(-half, SIZE, -t)], Array(4).fill(uv(0.07, 0.94)))
    put([p(half, 0, t), p(half, 0, -t), p(half, SIZE, -t), p(half, SIZE, t)], Array(4).fill(uv(0.07, 0.94)))
  }
  return geometry()
}

// A random number that is the same on every load.
export function dice(seed) {
  let state = seed
  return () => (state = (state * 48271) % 2147483647) / 2147483647
}

// What stands behind the first sleeve of a crate shows only as a line: the plainer covers do for it.
const INSIDE = [8, 0, 16, 5, 20, 3, 15, 1, 23, 10, 14, 7, 17, 21, 6, 19, 22]
// The sleeves standing in a crate, back to front: leaning on its back board, each a little out of true.
export function crateful({ at, full, first = 0 }, { foot, deep }) {
  const random = dice(first * 97 + 13)
  const step = Math.min(0.125, (deep - 2.1) / full)
  return Array.from({ length: full }, (_, index) => ({
    at: [at[0] + (random() - 0.5) * 0.07, at[1] + foot + random() * 0.02, at[2] - deep / 2 + 1.0 + index * step],
    turn: [-0.262 + (random() - 0.5) * 0.012, (random() - 0.5) * 0.014, (random() - 0.5) * 0.01],
    cover: index === full - 1 ? first : INSIDE[(first + index * 7) % INSIDE.length],
  }))
}

const FACING = [15, 23, 11, 17, 18, 3, 1, 7, 6, 13]
// Runs of spines for a wall of holes (world.js HOLES). The picture has eight rows of them, four
// decimetres to a row. In each hole they stand in a few runs, pushed back unevenly; at the end of
// some a last few have slipped over, and here and there a cover has been turned to face the room.
export function spines(holes) {
  const { put, geometry } = faces()
  const random = dice(29)
  const covers = []
  const tall = SIZE
  for (const [index, { x, y, z, wide }] of holes.entries()) {
    const row = Math.floor(random() * 8)
    const start = random() * 0.12
    const shown = random() < 0.085
    let from = 0.03
    const end = wide - (random() < 0.4 ? 0.25 + random() * 0.9 : 0.03)
    const run = (s0, s1, back, lean = 0) => {
      const [u0, u1] = [start + s0 / 4, start + s1 / 4]
      const [v0, v1] = [1 - (row + 0.99) / 8, 1 - (row + 0.03) / 8]
      const front = x - back
      const slip = Math.tan(lean) * tall
      const p = (s, high, depth) => [front - depth, y + high * Math.cos(lean), z - s - (high ? slip * Math.cos(lean) : 0)]
      put([p(s0, 0, 0), p(s1, 0, 0), p(s1, tall, 0), p(s0, tall, 0)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
      put([p(s0, tall, 0), p(s1, tall, 0), p(s1, tall, 0.9), p(s0, tall, 0.9)], [[u0, v1], [u1, v1], [u1, v1 - 0.004], [u0, v1 - 0.004]])
      put([p(s0, 0, 0.9), p(s0, 0, 0), p(s0, tall, 0), p(s0, tall, 0.9)], [[u0, v0], [u0 + 0.002, v0], [u0 + 0.002, v1], [u0, v1]])
      put([p(s1, 0, 0), p(s1, 0, 0.9), p(s1, tall, 0.9), p(s1, tall, 0)], [[u1 - 0.002, v0], [u1, v0], [u1, v1], [u1 - 0.002, v1]])
    }
    while (from < end - 0.08) {
      const to = Math.min(end, from + 0.16 + random() * 0.85)
      run(from, to, 0.42 + random() * 0.13)
      from = to + 0.006
    }
    // Slipped over toward the gap they left.
    const gap = wide - from
    if (gap > 0.4) run(from + 0.02, from + 0.09, 0.5, Math.min(0.2, (gap - 0.12) / tall))
    if (shown && index % 8 < 6) covers.push({ at: [x - 0.28, y + 0.01, z - wide / 2], turn: [-0.05, Math.PI / 2, 0], cover: FACING[covers.length % FACING.length] })
  }
  return { geometry: geometry(), covers }
}
