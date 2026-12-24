// A birch: white bark marked across in black, limbs that rise and then hang at their ends, and
// small leaves on their way to gold. Made to be set down like the rest of flora.js, and it moves in
// the wind the same way.
//   height, spread   metres tall, metres across its crown
//   stems            how many trunks stand on the one foot
//   clear            how much of its height is bare
//   leaves, leaf     how many (two triangles each), and how long each is, in metres
//   fine             how closely its bark is marked: 1 for one the visitor walks past
//   colors           [in its shade, in the light, here and there]
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { grow } from "./flora.js"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u
const ease = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function birch({ seed = 1, height = 11, spread = height * 0.42, stems = 1, clear = 0.3, leaves = 2400, leaf = 0.2, fine = 0.35, trunk = height / 118, lean = 0.05, colors = ["#66742a", "#c6b23e", "#e6c64e"] } = {}) {
  const random = seeded(seed * 3301 + 7)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const loose = (y) => 0.045 * Math.sqrt(height) * Math.max(0, y / height) ** 2
  const out = { points: [], normals: [], colours: [], sways: [] }
  const put = (at, normal, colour, sway) => {
    out.points.push(at.x, at.y, at.z)
    out.normals.push(normal.x, normal.y, normal.z)
    out.colours.push(colour.r, colour.g, colour.b)
    out.sways.push(sway)
  }
  const flush = (options) => {
    const built = new THREE.BufferGeometry()
    built.setAttribute("position", new THREE.Float32BufferAttribute(out.points, 3))
    built.setAttribute("normal", new THREE.Float32BufferAttribute(out.normals, 3))
    built.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((out.points.length / 3) * 2), 2))
    built.userData = { colours: out.colours, sways: out.sways }
    grow(b, built, options)
    for (const name of Object.keys(out)) out[name] = []
  }

  // A trunk or a limb: rings from point to point, each corner in a colour of its own.
  const limb = (path, radius, steps, sides, paint) => {
    const frames = path.computeFrenetFrames(steps, false)
    const ring = (step) => {
      const u = step / steps
      const middle = path.getPointAt(u)
      const r = radius(u)
      return Array.from({ length: sides + 1 }, (_, side) => {
        const a = ((side % sides) / sides) * TAU
        const normal = frames.normals[step].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[step], Math.sin(a))
        const at = middle.clone().addScaledVector(normal, r)
        return { at, normal, colour: paint(at.y, a, r, u), sway: loose(at.y) }
      })
    }
    let below = ring(0)
    for (let step = 1; step <= steps; step++) {
      const above = ring(step)
      for (let side = 0; side < sides; side++) for (const point of [below[side], below[side + 1], above[side + 1], below[side], above[side + 1], above[side]]) put(point.at, point.normal, point.colour, point.sway)
      below = above
    }
  }
  const [white, cream, grey, black, brown] = ["#e4e1d8", "#d3cfc2", "#a9a69c", "#2c2926", "#5b4a3d"].map((hex) => new THREE.Color(hex))
  // The same marks at every place, however the bark is cut up: long dashes lying across the trunk.
  const hash = (x, y) => {
    let value = Math.imul(x + 97, 374761393) ^ Math.imul(y + 13, 668265263) ^ Math.imul(seed, 1274126177)
    value = Math.imul(value ^ (value >>> 13), 1274126177)
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296
  }
  const near = fine > 0.8
  const bark = (y, a, r) => {
    const colour = white.clone().lerp(cream, hash(Math.floor(y * 3), 5)).lerp(grey, (near ? 0.28 : 0.5) * hash(Math.floor(y * 14), Math.floor((a / TAU) * 3)))
    const row = Math.floor(y * 11)
    const from = hash(row, 1) * TAU
    const across = Math.abs(((a - from + Math.PI * 3) % TAU) - Math.PI)
    if (!near && hash(row, 2) < 0.42 && across < 0.35 + 1.1 * hash(row, 3)) colour.lerp(black, 0.86)
    // Old and split at the foot, brown where it is still thin.
    colour.lerp(black, 0.8 * ease(0.75, 0.05, y + 0.35 * hash(Math.floor(a * 2), 9)))
    return colour.lerp(brown, ease(0.034, 0.014, r))
  }

  // Close to, each mark is a strip of its own lying on the bark: many fine dashes, and here and
  // there a black scar, wide in its middle, where a limb once was.
  const marks = (path, radius, tall) => {
    const steps = 200
    const frames = path.computeFrenetFrames(steps, false)
    const strip = (y, a, wide, high, dark) => {
      const u = y / tall
      const step = Math.min(steps, Math.round(u * steps))
      const r = radius(u) + 0.0009
      const reach = Math.min(wide / r, 2.6)
      const pieces = Math.max(3, Math.round(reach * 5))
      const point = (side, up) => {
        const turn = a + (side - 0.5) * reach
        const normal = frames.normals[step].clone().multiplyScalar(Math.cos(turn)).addScaledVector(frames.binormals[step], Math.sin(turn))
        const thin = Math.sin(Math.PI * Math.min(1, Math.max(0, 0.06 + side * 0.88))) ** 0.55
        const at = path.getPointAt(Math.min(1, (y + (up - 0.5) * high * thin) / tall)).addScaledVector(normal, r)
        return { at, normal }
      }
      for (let piece = 0; piece < pieces; piece++) {
        const [a0, a1] = [piece / pieces, (piece + 1) / pieces]
        const [p, q, s, t] = [point(a0, 0), point(a1, 0), point(a1, 1), point(a0, 1)]
        for (const corner of [p, q, s, p, s, t]) put(corner.at, corner.normal, dark, loose(corner.at.y))
      }
    }
    for (let mark = 0; mark < 150; mark++) strip(0.12 + 4.6 * random() ** 0.9, random() * TAU, between(0.018, 0.1), between(0.0025, 0.008), black.clone().lerp(grey, between(0.1, 0.55)))
    for (let mark = 0; mark < 15; mark++) strip(0.2 + 4.4 * random(), random() * TAU, between(0.05, 0.13), between(0.018, 0.05), black)
  }

  const twigs = []
  const wide = spread / 2
  for (let stem = 0; stem < stems; stem++) {
    const turn = (stem / stems) * TAU + random()
    const tilt = (stems > 1 ? 0.13 : 0) + lean * random()
    const foot = stems > 1 ? 0.17 : 0
    const tall = height * (stem ? between(0.78, 0.95) : 1)
    const spine = new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, step) => {
      const u = step / 6
      const wander = 0.012 * height * Math.min(1, u * 2)
      return new THREE.Vector3(Math.cos(turn) * (foot + tilt * tall * u ** 1.25) + between(-wander, wander), tall * 0.97 * u, Math.sin(turn) * (foot + tilt * tall * u ** 1.25) + between(-wander, wander))
    }))
    const thick = trunk / Math.sqrt(stems)
    const radius = (u) => thick * (1 + 0.6 * Math.exp(-u * tall * 5)) * (1 - 0.93 * u) ** 0.8
    limb(spine, radius, Math.round(mix(10, 120, fine)), Math.round(mix(5, 18, fine)), bark)
    if (near) marks(spine, radius, tall)
    const count = Math.round(17 / Math.sqrt(stems))
    for (let branch = 0; branch < count; branch++) {
      const u = (branch + random() * 0.7) / count
      const from = spine.getPointAt(mix(clear, 0.95, u))
      const angle = branch * 2.4 + between(-0.4, 0.4)
      const far = wide * Math.sin(Math.PI * (0.22 + 0.74 * u) ** 0.92) ** 0.75 * between(0.75, 1.1)
      const way = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
      const rise = far * mix(1.05, 1.5, u)
      const path = new THREE.CatmullRomCurve3([from, from.clone().addScaledVector(way, far * 0.45).add(new THREE.Vector3(0, rise * 0.62, 0)), from.clone().addScaledVector(way, far * 0.85).add(new THREE.Vector3(0, rise * 0.92, 0)), from.clone().addScaledVector(way, far * 1.06).add(new THREE.Vector3(0, rise * 0.8, 0))])
      const start = thick * mix(0.42, 0.14, u)
      limb(path, (v) => mix(start, 0.004, v ** 0.7), fine > 0.8 ? 9 : 5, fine > 0.8 ? 6 : 4, (y, a, r) => cream.clone().lerp(brown, ease(0.05, 0.016, r)))
      const hang = Math.round(mix(9, 5, u) * (0.6 + 0.4 * (far / wide)))
      for (let twig = 0; twig < hang; twig++) {
        const at = path.getPointAt(mix(0.3, 1, (twig + random()) / hang))
        twigs.push({ at: at.addScaledVector(way, between(0, 0.12) * wide).add(new THREE.Vector3(between(-1, 1), between(-0.2, 0.5), between(-1, 1)).multiplyScalar(0.13 * wide)), long: between(0.35, 1) * height * mix(0.15, 0.09, u), lean: new THREE.Vector3(between(-0.25, 0.25) + way.x * 0.2, -1, between(-0.25, 0.25) + way.z * 0.2), tone: random() })
      }
    }
  }
  flush({ rough: 0.78, through: 0 })

  // Leaves hang along the twigs, more of them toward the ends. Seen as a mass, they are lit as one.
  const [shade, light, third] = colors.map((hex) => new THREE.Color(hex))
  const middle = new THREE.Vector3(0, height * mix(clear, 1, 0.42), 0)
  const deep = height * (1 - clear) * 0.55
  const way = new THREE.Vector3()
  const side = new THREE.Vector3()
  const face = new THREE.Vector3()
  const puff = new THREE.Vector3()
  for (let index = 0; index < leaves; index++) {
    const twig = twigs[index % twigs.length]
    const along = random() ** 0.75
    const root = twig.at.clone().addScaledVector(twig.lean, twig.long * along).add(new THREE.Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).multiplyScalar(leaf * 0.7))
    way.set(between(-0.9, 0.9), -1, between(-0.9, 0.9)).normalize()
    side.set(between(-1, 1), between(-0.3, 0.3), between(-1, 1)).cross(way).normalize()
    face.crossVectors(side, way)
    const long = leaf * between(0.75, 1.25)
    const half = long * 0.36
    puff.copy(root).sub(middle)
    const outside = Math.min(1, Math.hypot(puff.x / wide, puff.y / deep, puff.z / wide))
    puff.normalize()
    const colour = shade.clone().lerp(light, Math.min(1, Math.max(0, 0.05 + 0.6 * outside ** 1.6 + 0.24 * ((root.y / height - clear) / (1 - clear)) + 0.3 * (twig.tone - 0.5) + between(-0.14, 0.14))))
    if (random() < 0.24) colour.lerp(third, between(0.4, 1))
    const sway = loose(root.y) + 0.05 * along * twig.long + leaf * 0.1
    const belly = root.clone().addScaledVector(way, long * 0.42)
    const tip = root.clone().addScaledVector(way, long)
    for (const hand of [-1, 1]) {
      const normal = face.clone().addScaledVector(side, hand * 0.3).lerp(puff, 0.6).normalize()
      const edge = belly.clone().addScaledVector(side, hand * half).addScaledVector(face, -half * 0.25)
      const list = hand > 0 ? [root, edge, tip] : [root, tip, edge]
      for (const at of list) put(at, normal, colour, sway)
    }
  }
  flush({ rough: 0.6, through: 0.62 })
  return b.geometry()
}
