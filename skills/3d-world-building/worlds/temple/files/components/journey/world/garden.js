// What stands and grows about the temple: flagstones cut to fit one another, stone lanterns, cedars
// too tall for the frame, and maples with real leaves.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { createNoise } from "./terrain.js"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u
const clamp = (value) => Math.min(1, Math.max(0, value))
const rgb = (hex) => new THREE.Color(hex)
const noise = createNoise(7)

function patch() {
  const [points, normals, colours, sways, uvs] = [[], [], [], [], []]
  return {
    put(at, normal, colour, sway = 0, uv = [0, 0]) {
      points.push(at[0], at[1], at[2])
      normals.push(normal[0], normal[1], normal[2])
      colours.push(colour.r, colour.g, colour.b)
      sways.push(sway)
      uvs.push(uv[0], uv[1])
    },
    get count() {
      return points.length / 3
    },
    into(b, options) {
      const built = new THREE.BufferGeometry()
      built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
      built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
      built.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
      b.add(built, { ...options, colours, sways })
    },
  }
}

// ---------------------------------------------------------------- flagstones
// Irregular stones over a piece of ground: each is the ground nearer to its own middle than to any
// other's, drawn in by half a joint and with its corners knocked off. `keep(x, z)` says where a
// stone may stand, `size` is about how wide one is, and `level` how far one lies from another.
export function flagstones(b, { within: [x0, z0, x1, z1], keep, size, joint = 0.028, level = 0.004, tilt = 0.006, colors, seed = 1, ...stuff }) {
  const random = seeded(seed * 4441 + 9)
  const between = (from, to) => mix(from, to, random())
  const sites = []
  for (let row = 0, z = z0 - size; z < z1 + size; row++, z += size * 0.86) {
    for (let x = x0 - size + (row % 2 ? size / 2 : 0); x < x1 + size; x += size) sites.push([x + between(-0.34, 0.34) * size, z + between(-0.32, 0.32) * size])
  }
  const cells = new Map()
  const key = (x, z) => `${Math.floor(x / (size * 2))},${Math.floor(z / (size * 2))}`
  for (const site of sites) (cells.get(key(...site)) || cells.set(key(...site), []).get(key(...site))).push(site)
  const out = patch()
  const stones = []
  // What is left of a shape where `side` is below nought.
  const clip = (shape, side) => shape.flatMap((point, index) => {
    const next = shape[(index + 1) % shape.length]
    const [here, there] = [side(point), side(next)]
    const kept = here <= 0 ? [point] : []
    if (here * there < 0) kept.push([mix(point[0], next[0], here / (here - there)), mix(point[1], next[1], here / (here - there))])
    return kept
  })
  for (const [x, z] of sites) {
    if (!keep(x, z, random)) continue
    let shape = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * size * 1.6, z + j * size * 1.6])
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const [ox, oz] of cells.get(key(x + i * size * 2, z + j * size * 2)) || []) {
        if (ox === x && oz === z) continue
        const [nx, nz] = [ox - x, oz - z]
        const far = Math.hypot(nx, nz)
        if (far > size * 3.2) continue
        // Cut away what is nearer to the other's middle, and half a joint more.
        shape = clip(shape, ([px, pz]) => ((px - x) * nx + (pz - z) * nz) / far - far / 2 + joint / 2)
      }
    }
    // One floor ends in a straight joint where the next begins.
    shape = clip(clip(shape, ([, pz]) => z0 + joint / 2 - pz), ([, pz]) => pz - z1 + joint / 2)
    if (shape.length < 3) continue
    // Corners knocked off, the short edges left between them gone.
    shape = shape.filter((point, index) => Math.hypot(point[0] - shape[(index + 1) % shape.length][0], point[1] - shape[(index + 1) % shape.length][1]) > size * 0.09)
    const round = shape.flatMap((point, index) => {
      const [before, after] = [shape[(index + shape.length - 1) % shape.length], shape[(index + 1) % shape.length]]
      const cut = (other) => {
        const long = Math.hypot(other[0] - point[0], other[1] - point[1])
        const by = Math.min(size * 0.1, long * 0.3) / long
        return [mix(point[0], other[0], by), mix(point[1], other[1], by)]
      }
      return [cut(before), cut(after)]
    })
    if (round.length < 6) continue
    stones.push(round)
    const [tx, tz, up] = [between(-tilt, tilt), between(-tilt, tilt), between(-level, level)]
    const top = (px, pz) => up + (px - x) * tx + (pz - z) * tz
    const lit = [-tx, 1, -tz]
    const colour = rgb(colors[Math.floor(random() * colors.length)]).lerp(rgb(colors[Math.floor(random() * colors.length)]), random()).multiplyScalar(between(0.8, 1.14))
    const edge = colour.clone().multiplyScalar(0.55)
    const eased = 0.02
    const ring = round.map(([px, pz]) => {
      const far = Math.hypot(px - x, pz - z)
      const inner = [mix(px, x, eased / far), mix(pz, z, eased / far)]
      return { far: [(px - x) / far, (pz - z) / far], inner: [inner[0], top(...inner), inner[1]], rim: [px, top(px, pz) - 0.04, pz] }
    })
    ring.forEach((one, index) => {
      const two = ring[(index + 1) % ring.length]
      const tri = (...list) => list.forEach((point) => out.put(...point))
      const slope = ({ far }, u) => [far[0] * u, 1 - u * 0.75, far[1] * u]
      tri([[x, top(x, z) + 0.001, z], lit, colour], [two.inner, lit, colour], [one.inner, lit, colour])
      tri([one.inner, lit, colour], [two.inner, lit, colour], [two.rim, slope(two, 0.9), edge])
      tri([one.inner, lit, colour], [two.rim, slope(two, 0.9), edge], [one.rim, slope(one, 0.9), edge])
    })
  }
  out.into(b, stuff)
  return stones
}

// ---------------------------------------------------------------- a stone lantern
// A tall one of six sides (a Kasuga lantern): a foot, a round post with its bands, a platform, the
// fire box with its papered windows, a roof with its corners curled, a jewel. Its light is not here:
// Lanterns.js draws the paper, so that each may be lit in its own time.
export const FIRE = 1.42 // metres up, the middle of its fire box
export const PANE = { from: 1.275, high: 0.3, out: 0.232, wide: 0.24 }
const hex = (r, y) => Array.from({ length: 6 }, (_, side) => {
  const a = ((side + 0.5) / 6) * TAU
  return [Math.sin(a) * r, y, Math.cos(a) * r]
})
export function lantern({ color = "#8b8f8c", moss = "#45602a", seed = 1 } = {}) {
  const b = createBuilder()
  const [grey, green] = [rgb(color), rgb(moss)]
  const tone = new THREE.Color()
  // Moss where water lies: on what faces up, thick here and bare there.
  const mossy = (much) => (x, y, z) => {
    const patchy = noise.layered(x * 7 + seed * 9, z * 7 + y * 5, 3)
    return `#${tone.copy(grey).multiplyScalar(0.62 + 0.66 * noise.layered(x * 14, y * 11 + z * 9 + seed, 2)).lerp(green, clamp((patchy - 0.62 + much * 0.26) * 7) * 0.85).getHexString()}`
  }
  const stone = (much, rest) => ({ paint: mossy(much), is: "asphalt", size: 0.3, rough: 0.6, vary: 0.2, bump: 0.34, dark: 0.5, light: 1.5, ...rest })
  const six = (rows, much, rest) => {
    const list = rows.map(([r, y]) => hex(r, y))
    b.skin(list, { closed: true, caps: true, fine: 1, flat: true, ...stone(much, rest) })
  }
  six([[0.45, -0.12], [0.45, 0.13], [0.42, 0.16]], 0.6)
  b.lathe([[0.37, 0.15], [0.385, 0.18], [0.35, 0.235], [0.25, 0.275], [0.19, 0.29], [0.19, 0.31]], { ...stone(0.45), sides: 18 })
  b.lathe([[0.165, 0.3], [0.165, 0.34], [0.135, 0.36], [0.13, 0.62], [0.155, 0.635], [0.165, 0.66], [0.155, 0.685], [0.13, 0.7], [0.128, 0.93], [0.155, 0.95], [0.155, 0.98]], { ...stone(0.02), sides: 16 })
  b.lathe([[0.17, 0.975], [0.21, 0.99], [0.31, 1.05], [0.35, 1.1], [0.34, 1.115]], { ...stone(0.05), sides: 18 })
  six([[0.39, 1.11], [0.4, 1.125], [0.4, 1.2], [0.375, 1.22]], 0.15)
  // The fire box: a sill, six corner posts, a lintel, and the bars of its windows.
  six([[0.29, 1.22], [0.29, 1.262], [0.275, 1.27]], 0)
  for (const [x, , z] of hex(0.262, 0)) b.box(0.052, 0.33, 0.052, { ...stone(-0.3), at: [x, 1.262, z], turn: Math.atan2(x, z) })
  six([[0.285, 1.58], [0.29, 1.59], [0.29, 1.63]], -0.2)
  for (let side = 0; side < 6; side++) {
    b.group({ turn: (side / 6) * TAU }, () => {
      const bar = (x, y, w, h) => b.box(w, h, 0.016, { color: "#2b2723", rough: 0.6, at: [x, y, PANE.out + 0.006] })
      for (const x of [-0.06, 0, 0.06]) bar(x, PANE.from - 0.01, 0.01, 0.32)
      for (const y of [1.35, 1.43, 1.51]) bar(0, y, 0.24, 0.01)
    })
  }
  // The roof: six slopes hollowed to the eaves, a thick lip, its corners drawn out and curled up.
  const eave = (curl, y, out) => Array.from({ length: 24 }, (_, step) => {
    const a = (step / 24) * TAU
    const off = (((step / 4 + 0.5) % 1) - 0.5) * (TAU / 6)
    const corner = (Math.abs(off) / (TAU / 12)) ** 3 // 1 at a corner, 0 midway between two
    const r = ((out * Math.cos(TAU / 12)) / Math.cos(off)) * (1 + 0.06 * corner * curl)
    return [Math.sin(a) * r, y + 0.06 * corner * curl, Math.cos(a) * r]
  })
  b.skin([eave(0, 1.625, 0.27), eave(1, 1.64, 0.5), eave(1, 1.655, 0.545), eave(1, 1.7, 0.55)], { closed: true, fine: 1, ...stone(-1) })
  b.skin([eave(1, 1.7, 0.55), eave(0.7, 1.725, 0.42), eave(0.35, 1.79, 0.26), eave(0.1, 1.87, 0.15), eave(0, 1.91, 0.13)], { closed: true, fine: [2, 1], ...stone(0.62) })
  for (const [x, , z] of hex(1, 0)) {
    b.group({ at: [x * 0.53, 1.735, z * 0.53], turn: Math.atan2(x, z) }, () => {
      b.tube([[0, -0.035, -0.1], [0, -0.022, -0.02], [0, 0.01, 0.045], [0, 0.055, 0.045], [0, 0.066, 0.008], [0, 0.04, -0.002]], (u) => 0.034 - 0.012 * u, { ...stone(0.35), sides: 7, steps: 9, caps: true })
    })
  }
  b.lathe([[0.13, 1.9], [0.15, 1.92], [0.13, 1.95], [0.09, 1.965], [0.135, 2.0], [0.15, 2.05], [0.135, 2.105], [0.085, 2.15], [0.03, 2.185], [0.001, 2.2]], { ...stone(0.32), sides: 16 })
  return b.geometry()
}

// ---------------------------------------------------------------- cedars
// The trunk of a cedar older than the temple: it spreads into its roots, fluted, moss on its foot,
// and goes up out of the frame. Its boughs, and the cedars beyond it, are Wood.js. `girth` is
// metres through it at a man's height.
export const TALL = 29
export function cedar({ seed = 1, height = TALL, girth = 1.2, sides = 18, rows = 10, bark = "#5b4436", moss = "#4a6428" } = {}) {
  const random = seeded(seed * 733 + 3)
  const b = createBuilder()
  const [brown, green] = [rgb(bark), rgb(moss)]
  const [p, q, lean] = [random() * TAU, random() * TAU, random() * TAU]
  const out = patch()
  const wide = (y) => (girth / 2) * (1 + 0.75 * Math.exp(-y / 0.55) + 0.12 * Math.exp(-y / 3)) * (1 - 0.95 * (y / height) ** 0.95)
  const ring = (row) => {
    const y = (row / rows) ** 2 * height
    return Array.from({ length: sides + 1 }, (_, side) => {
      const a = (side / sides) * TAU
      const root = Math.exp(-y / 1.1)
      const r = wide(y) * (1 + (0.05 + 0.13 * root) * Math.sin(a * 5 + p) + (0.03 + 0.05 * root) * Math.sin(a * 9 + q))
      const at = [Math.sin(a) * r + Math.cos(lean) * 0.02 * y, y - 0.25, Math.cos(a) * r + Math.sin(lean) * 0.02 * y]
      const mossy = clamp((1.9 - y + 1.6 * (noise(at[0] * 3 + seed, at[2] * 3 + y) - 0.5)) / 1.3) * clamp(0.75 + 0.5 * Math.sin(a + lean))
      const colour = brown.clone().multiplyScalar(0.7 + 0.55 * noise.layered(a * 3 + seed, y * 0.6, 2)).lerp(green, mossy * 0.9)
      return { at, normal: [Math.sin(a), 0.12 * root, Math.cos(a)], colour, uv: [side / sides, y / 6] }
    })
  }
  let below = ring(0)
  for (let row = 1; row <= rows; row++) {
    const above = ring(row)
    for (let side = 0; side < sides; side++) for (const point of [below[side], below[side + 1], above[side + 1], below[side], above[side + 1], above[side]]) out.put(point.at, point.normal, point.colour, 0, point.uv)
    below = above
  }
  // Its bark runs in long strips: the pattern is drawn out four times as tall as it is wide.
  out.into(b, { is: "bark", size: 0.8, wrap: { u: girth * Math.PI, v: 6 / 4 }, rough: 0.8, bump: 0.5 })
  return b.geometry()
}

// ---------------------------------------------------------------- maples
// A maple leaf of seven points, lying about its own stalk. Written into a patch.
const [SIDE, FACE] = [new THREE.Vector3(), new THREE.Vector3()]
const SEVEN = [[-2.2, 0.36], [-1.42, 0.68], [-0.72, 0.92], [0, 1], [0.72, 0.92], [1.42, 0.68], [2.2, 0.36]]
function mapleLeaf(out, { at, way, up, size, colour, tip, curl }) {
  SIDE.crossVectors(way, up).normalize()
  FACE.crossVectors(SIDE, way).normalize()
  const place = (a, r, drop) => [0, 1, 2].map((axis) => at.getComponent(axis) + size * (Math.cos(a) * r * way.getComponent(axis) + Math.sin(a) * r * SIDE.getComponent(axis) - drop * FACE.getComponent(axis)))
  const normal = FACE.toArray()
  const middle = place(0, 0, 0)
  SEVEN.forEach(([a, r], index) => {
    const [before, after] = [SEVEN[index - 1], SEVEN[index + 1]]
    const notch = (other, side) => (other ? [(a + other[0]) / 2, 0.34 * Math.min(r, other[1]) + 0.05] : [a + side * 0.62, 0.14])
    const [left, right] = [notch(before, -1), notch(after, 1)]
    const end = place(a, r, curl * r * r)
    for (const list of [[middle, place(left[0], left[1], 0.01), end], [middle, end, place(right[0], right[1], 0.01)]]) list.forEach((point) => out.put(point, normal, point === end ? tip : colour))
  })
}

// One leaf lying on the ground, seven-pointed, its stalk out behind it.
export function fallenLeaf({ size = 0.09, color = "#ffffff" } = {}) {
  const b = createBuilder({ sway: true })
  const out = patch()
  const c = rgb(color)
  mapleLeaf(out, { at: new THREE.Vector3(0, 0.012, 0), way: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0.05, 1, 0.08).normalize(), size, colour: c.clone().multiplyScalar(0.82), tip: c, curl: -0.1 })
  out.into(b, { rough: 0.7, through: 0.2 })
  return b.geometry()
}

// A maple: a few stems leaning out from one foot, boughs that spread level, and side twigs along
// them for the leaves to lie on in tiers. `reach` leans the whole of it one way. Gives back
// { limbs, twigs }: the wood is `maple`, and the leaves on the twigs are Wood.js.
export function mapleForm({ seed = 1, height = 6, spread = 8, stems = 2, tiers = 13, reach = [0, 0] } = {}) {
  const random = seeded(seed * 3571 + 23)
  const between = (a, b) => mix(a, b, random())
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const [limbs, twigs] = [[], []]
  for (let stem = 0; stem < stems; stem++) {
    const turn = (stem / stems) * TAU + random() * 1.4
    const out = spread * between(0.1, 0.2)
    const lean = [[0.25, 0, 0.2], [0.9, 0.25, 0.48], [1.2, 0.55, 0.76], [1.5, 0.8, 0.97]]
    const spine = [V(0, -0.2, 0), ...lean.map(([by, toward, up]) => V(Math.cos(turn) * out * by + reach[0] * toward, height * up, Math.sin(turn) * out * by + reach[1] * toward))]
    const thick = 0.034 * height * (stem ? 0.72 : 1)
    limbs.push({ points: spine, from: thick, sides: 9, steps: 14, foot: true })
    const path = new THREE.CatmullRomCurve3(spine)
    const count = Math.round(tiers / stems)
    for (let bough = 0; bough < count; bough++) {
      const u = (bough + between(0.2, 0.8)) / count
      const from = path.getPoint(mix(0.36, 0.98, u))
      const angle = turn + bough * 2.4 + between(-0.4, 0.4)
      const long = (spread / 2) * between(0.7, 1.05) * mix(1, 0.6, u)
      const way = V(Math.cos(angle) * long + reach[0] * 0.4, 0, Math.sin(angle) * long + reach[1] * 0.4)
      const to = from.clone().add(way).add(V(0, height * between(-0.02, 0.09), 0))
      const mid = from.clone().lerp(to, 0.5).add(V(between(-0.1, 0.1) * long, height * 0.06, between(-0.1, 0.1) * long))
      const r = thick * mix(0.5, 0.24, u)
      limbs.push({ points: [from, mid, to], from: r, sides: 6, steps: 7 })
      const arm = new THREE.CatmullRomCurve3([from, mid, to])
      const across = V(-way.z, 0, way.x).normalize()
      way.normalize()
      for (let twig = 0; twig < 11; twig++) {
        const v = mix(0.28, 1, (twig + 0.5) / 11)
        const start = arm.getPoint(v)
        const far = long * 0.42 * Math.sin(Math.PI * Math.min(0.92, v * 0.8 + 0.16)) * between(0.7, 1.2)
        const end = start.clone().addScaledVector(across, (twig % 2 ? 1 : -1) * far).addScaledVector(way, far * 0.7).add(V(0, -far * between(0.05, 0.2), 0))
        twigs.push([start, end])
      }
    }
  }
  return { limbs, twigs }
}
export function maple({ limbs, twigs }, bark = "#352c28") {
  const b = createBuilder()
  const timber = { color: bark, rough: 0.6 }
  for (const { points, from, sides, steps, foot } of limbs) b.tube(points.map((point) => point.toArray()), (u) => from * (foot ? (1 + 0.5 * Math.exp(-u * 14)) * (1 - 0.82 * u) : 1 - 0.85 * u), { ...timber, is: "bark", size: 0.22, bump: 0.22, sides, steps, caps: true })
  for (const [start, end] of twigs) b.tube([start.toArray(), end.toArray()], (u) => 0.011 * (1 - 0.7 * u), { ...timber, sides: 3, steps: 1, caps: false })
  return b.geometry()
}

// ---------------------------------------------------------------- stones left where they lay
// A boulder a metre across: a lump with flat faces where it has split, moss on what faces up.
// `top` cuts it level at that height, for a stone to step on: worn bare there, moss about its edge.
export function boulder({ seed = 1, color = "#767c79", moss = "#4f6a2a", faces = 11, top = 0 } = {}) {
  const random = seeded(seed * 613 + 7)
  const b = createBuilder()
  const cuts = Array.from({ length: faces }, () => ({ n: new THREE.Vector3(random() - 0.5, (random() - 0.35) * 0.9, random() - 0.5).normalize(), at: mix(0.27, 0.43, random()) }))
  const [p, q] = [new THREE.Vector3(), new THREE.Vector3()]
  const [east, north] = [new THREE.Vector3(), new THREE.Vector3()]
  const place = (way, into) => {
    into.copy(way).normalize()
    into.multiplyScalar(0.44 + 0.16 * (noise.layered(into.x * 2.2 + seed * 7 + into.y, into.z * 2.2 + into.y * 1.7, 3) - 0.3))
    for (const { n, at } of cuts) into.addScaledVector(n, -0.86 * Math.max(0, into.dot(n) - at))
    // Rough where it split, too.
    into.multiplyScalar(1 + 0.09 * (noise.layered(into.x * 9 + seed, into.z * 9 + into.y * 7, 2) - 0.5))
    into.y *= 0.8
    if (top) into.y = Math.min(into.y, top + 0.012 * noise(into.x * 6 + seed, into.z * 6))
    return into
  }
  const built = new THREE.IcosahedronGeometry(1, 5)
  const { position, normal } = built.attributes
  const [grey, green] = [rgb(color), rgb(moss)]
  const colours = []
  for (let index = 0; index < position.count; index++) {
    const way = new THREE.Vector3().fromBufferAttribute(position, index)
    east.set(0.31, 0.9, 0.17).cross(way).normalize() // no corner of the ball lies along that
    north.crossVectors(way, east)
    place(way, p)
    const a = place(q.copy(way).addScaledVector(east, 0.035), q).sub(p).clone()
    const c = place(q.copy(way).addScaledVector(north, 0.035), q).sub(p).clone()
    const n = a.cross(c).normalize()
    if (n.dot(way) < 0) n.negate()
    position.setXYZ(index, p.x, p.y, p.z)
    normal.setXYZ(index, n.x, n.y, n.z)
    const worn = top ? 1.3 - 2.6 * Math.max(0, Math.hypot(p.x, p.z) - 0.2) : 0
    const mossy = clamp((n.y * 1.1 + 1.5 * (noise.layered(p.x * 7 + seed, p.z * 7 + p.y * 5, 3) - 0.5) - 0.52 - worn) * 7)
    colours.push(...grey.clone().multiplyScalar(0.55 + 0.8 * noise.layered(p.x * 10 + seed, p.z * 10 + p.y * 8, 2)).lerp(green, mossy * 0.95).toArray())
  }
  b.add(built, { colours, ...(top ? { is: "asphalt", size: 0.4, rough: 0.34, bump: 0.5, dark: 0.55, light: 1.4 } : { is: "rock", size: 0.8, rough: 0.62, dark: 0.6, light: 1.35 }) })
  return b.geometry()
}
