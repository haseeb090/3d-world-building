// Things that grow: trees with leaves of their own, pines, bushes, grass, reeds, ferns, flowers,
// climbers, a plant in a pot. Each is a geometry to set down by the hundred (SCATTER), and moves in
// the wind (`SETTING.wind`): every point of it says how far it is free to.
//
//   export const SCATTER = [
//     { geometry: tree({ height: 9, colors: ["#4f7a35", "#86a94a"] }), spots: [...] },
//     { geometry: grass(), spots: strew({ ... }), shadow: false },
//   ]
//
// They are made from numbers, the same ones on every load: `seed` gives another of the same kind,
// and three or four seeds are enough for a wood. A leaf is lit through as well as from the front.
// `leaves` is what one costs (each is four triangles): a few thousand for a tree the visitor stands
// under, a few hundred for one across a valley. A set may name a lighter shape for the lighter
// picture a phone is given: { geometry: tree(), lite: tree({ leaves: 300 }), spots }.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

const TAU = Math.PI * 2
const mix = (a, b, u) => a + (b - a) * u
const tone = new THREE.Color()
const blend = (from, to, u) => `#${tone.set(from).lerp(new THREE.Color(to), Math.min(1, Math.max(0, u))).getHexString()}`

// Triangles written point by point, with their own colour and their own sway.
function patch() {
  const points = []
  const normals = []
  const colours = []
  const sways = []
  const uvs = []
  return {
    put(list) {
      for (const { at, normal, colour, sway = 0, uv = [0, 0] } of list) {
        points.push(at.x, at.y, at.z)
        normals.push(normal.x, normal.y, normal.z)
        colours.push(colour.r, colour.g, colour.b)
        sways.push(sway)
        uvs.push(...uv)
      }
    },
    geometry() {
      const built = new THREE.BufferGeometry()
      built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
      built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
      built.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
      built.userData = { colours, sways }
      return built
    },
  }
}
// Into a builder that carries sway, keeping each point's own colour.
function plant(b, geometry, options) {
  const { colours, sways } = geometry.userData
  b.add(geometry, { ...options, colours, sways })
}

// A limb: a tube that tapers from point to point.
function limb(points, radii, sides, { sway = () => 0, colour }) {
  const out = patch()
  const curve = new THREE.CatmullRomCurve3(points)
  const steps = Math.max(2, (points.length - 1) * 3)
  const frames = curve.computeFrenetFrames(steps, false)
  const length = curve.getLength()
  const c = new THREE.Color(colour)
  const ring = (step) => {
    const u = step / steps
    const at = curve.getPoint(u)
    const slot = u * (radii.length - 1)
    const r = mix(radii[Math.floor(slot)], radii[Math.min(radii.length - 1, Math.ceil(slot))], slot % 1)
    return Array.from({ length: sides + 1 }, (_, side) => {
      const a = (side / sides) * TAU
      const normal = frames.normals[step].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[step], Math.sin(a))
      return { at: at.clone().addScaledVector(normal, r), normal, colour: c, sway: sway(at), uv: [side / sides, (u * length) / (TAU * Math.max(...radii))] }
    })
  }
  let below = ring(0)
  for (let step = 1; step <= steps; step++) {
    const above = ring(step)
    for (let side = 0; side < sides; side++) out.put([below[side], below[side + 1], above[side + 1], below[side], above[side + 1], above[side]])
    below = above
  }
  return out.geometry()
}

// One leaf into a patch: from its stalk along `way`, its face up toward `up`, folded a little
// down its middle and bending at its end.
const side3 = new THREE.Vector3()
const face3 = new THREE.Vector3()
function leafInto(out, { at, way, up, length, width, colour, tip = colour, fold = 0.25, curl = 0.3, steps = 1, sway = 0, puff = null, puffed = 0 }) {
  side3.crossVectors(way, up).normalize()
  face3.crossVectors(side3, way).normalize()
  const rows = []
  for (let step = 0; step <= steps * 2; step++) {
    const u = step / (steps * 2)
    // Widest a little below its middle, and pointed.
    const half = (width / 2) * Math.sin(Math.PI * u ** 0.8) ** 0.85
    const drop = -curl * length * u * u
    const mid = at.clone().addScaledVector(way, length * u).addScaledVector(face3, drop)
    const normal = face3.clone().addScaledVector(way, 2 * curl * u).normalize()
    if (puff) normal.lerp(side3.clone().copy(mid).sub(puff).normalize(), puffed).normalize()
    side3.crossVectors(way, face3).normalize()
    rows.push({ mid, half, normal, lift: half * fold, colour: colour.clone().lerp(tip, u), sway: sway * (0.6 + 0.8 * u) })
  }
  const point = (row, side) => ({ at: row.mid.clone().addScaledVector(side3, side * row.half).addScaledVector(face3, row.lift * Math.abs(side)), normal: row.normal, colour: row.colour, sway: row.sway })
  for (let step = 0; step < rows.length - 1; step++) {
    const [a, b2] = [rows[step], rows[step + 1]]
    for (const side of [-1, 1]) {
      const list = [point(a, 0), point(a, side), point(b2, side), point(a, 0), point(b2, side), point(b2, 0)]
      const drawn = step === 0 ? [list[0], list[2], list[5]] : step === rows.length - 2 ? [list[0], list[1], list[5]] : list
      out.put(side > 0 ? drawn : drawn.slice().reverse())
    }
  }
}

// One leaf, growing along +z from its stalk, its face up. For what is drawn close: a plant in a pot.
// `twice` gives it a back, for a part of BUILT, which is drawn from the front alone.
export function leaf({ length = 0.3, width = 0.12, color = "#4d7c3a", tip, fold = 0.3, curl = 0.35, steps = 4, twice = true, sway = 0 } = {}) {
  const out = patch()
  leafInto(out, { at: new THREE.Vector3(), way: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0), length, width, fold, curl, steps, colour: new THREE.Color(color), tip: new THREE.Color(tip || color), sway })
  const built = out.geometry()
  if (!twice) return built
  const { position, normal, uv } = built.attributes
  const flip = (attribute, size, by = 1) => {
    const array = attribute.array
    const back = new Float32Array(array.length)
    for (let corner = 0; corner < attribute.count; corner += 3) for (let k = 0; k < 3; k++) for (let c = 0; c < size; c++) back[(corner + k) * size + c] = by * array[(corner + 2 - k) * size + c]
    return new THREE.Float32BufferAttribute([...array, ...back], size)
  }
  const both = new THREE.BufferGeometry()
  both.setAttribute("position", flip(position, 3))
  both.setAttribute("normal", flip(normal, 3, -1))
  both.setAttribute("uv", flip(uv, 2))
  const { colours, sways } = built.userData
  const rest = []
  for (let corner = 0; corner < position.count; corner += 3) for (let k = 0; k < 3; k++) rest.push(...colours.slice((corner + 2 - k) * 3, (corner + 2 - k) * 3 + 3))
  both.userData = { colours: [...colours, ...rest], sways: [...sways, ...sways] }
  return both
}

// Adds a leaf (or anything made here) to a builder of any kind, in its own colours:
//   grow(b, leaf({ length: 0.4 }), { at: [0, 1, 0], turn: [0.4, 1.2, 0] })
export const grow = (b, geometry, options = {}) => plant(b, geometry, { rough: 0.42, through: 0.5, ...options })

// A tree of leaves.
//   height, spread   metres tall, metres across its crown (height * 0.75)
//   clear            how much of its height is bare trunk (0.3)
//   form             "round", "tall" (a poplar), "flat" (an acacia, a stone pine), "weeping"
//   colors           [in its shade, in the light, and perhaps a third here and there]
//   leaves, leaf     how many, and how long each is, in metres (they are drawn larger than life
//                    where there are few, so that the crown is as full)
//   trunk            metres across at its foot (height / 22), and `bark` its colour
//   lean             how far it leans, 0 to 1
export function tree({ seed = 1, height = 8, spread = height * 0.75, clear = 0.3, form = "round", colors = ["#41692f", "#8fb04c"], leaves = 1500, leaf: size, trunk = height / 22, bark = "#6b5644", lean = 0.12, stems = 1 } = {}) {
  const random = seeded(seed * 7919 + 17)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const crown = { from: height * clear, to: height, wide: spread / 2 }
  const middle = new THREE.Vector3(0, mix(crown.from, crown.to, form === "flat" ? 0.7 : 0.45), 0)
  const loose = (at) => 0.05 * height ** 0.5 * Math.max(0, at.y / height) ** 2
  // How wide the crown is at a height, 0 to 1 up it.
  const reach = { round: (u) => Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.6, tall: (u) => Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.8, flat: (u) => smooth(0.3, 0.75, u) * (1.15 - 0.45 * u), weeping: (u) => Math.sin(Math.PI * Math.min(1, u * 0.7 + 0.3)) ** 0.5 }[form]
  const ends = []
  for (let stem = 0; stem < stems; stem++) {
    const turn = random() * TAU
    const tilt = (stems > 1 ? 0.32 : 0) + lean * random()
    const spine = Array.from({ length: 6 }, (_, step) => {
      const u = step / 5
      const wander = 0.035 * height * u
      return new THREE.Vector3(Math.cos(turn) * tilt * height * u * u + between(-wander, wander), height * 0.93 * u, Math.sin(turn) * tilt * height * u * u + between(-wander, wander))
    })
    const thick = trunk / 2 / Math.sqrt(stems)
    plant(b, limb(spine, [thick * 1.5, thick, thick * 0.78, thick * 0.55, thick * 0.3, thick * 0.08], 9, { sway: loose, colour: bark }), { is: "bark", color: bark, size: 0.7 + height / 20, wrap: { u: TAU * thick, v: TAU * thick } })
    const path = new THREE.CatmullRomCurve3(spine)
    const count = Math.round((form === "tall" ? 26 : 15) / Math.sqrt(stems))
    for (let branch = 0; branch < count; branch++) {
      const u = (branch + random() * 0.8) / count
      const from = path.getPoint(mix(clear * 0.95, 0.97, u))
      const angle = branch * 2.4 + random() * 0.7
      const out = crown.wide * reach(u) * between(0.72, 1)
      const rise = { round: mix(0.75, 0.5, u), tall: 1.7, flat: 0.5, weeping: 0.8 }[form] * out
      const to = new THREE.Vector3(from.x + Math.cos(angle) * out, Math.min(height, from.y + rise * between(0.6, 1)), from.z + Math.sin(angle) * out)
      const bend = from.clone().lerp(to, 0.5).add(new THREE.Vector3(between(-0.1, 0.1) * out, 0.14 * out, between(-0.1, 0.1) * out))
      const r = thick * mix(0.5, 0.16, u)
      plant(b, limb([from, bend, to], [r, r * 0.6, r * 0.14], 5, { sway: loose, colour: bark }), { is: "bark", color: bark, size: 0.5 + height / 26, wrap: { u: TAU * thick, v: TAU * thick } })
      const arm = new THREE.CatmullRomCurve3([from, bend, to])
      for (let twig = 0; twig < 6; twig++) {
        const start = arm.getPoint(mix(0.42, 1, (twig + random()) / 6))
        const go = new THREE.Vector3(between(-1, 1), form === "flat" ? between(-0.1, 0.5) : between(-0.45, 0.85), between(-1, 1)).normalize().multiplyScalar(out * between(0.2, 0.42) + 0.04 * height)
        ends.push([start, start.clone().add(go)])
      }
    }
  }
  // As much leaf as a real crown has over the same ground, however few carry it.
  const long = size ?? 2.2 * Math.sqrt((spread * (height - crown.from)) / leaves)
  const [shade, light, third] = colors.map((colour) => new THREE.Color(colour))
  const out = patch()
  const way = new THREE.Vector3()
  const up = new THREE.Vector3()
  for (let index = 0; index < leaves; index++) {
    const [from, to] = ends[index % ends.length]
    const u = random() ** 0.7
    const at = from.clone().lerp(to, u).add(new THREE.Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).multiplyScalar(long * 0.8))
    way.set(at.x - middle.x, 0, at.z - middle.z).normalize().multiplyScalar(0.8).add(new THREE.Vector3(between(-1, 1), form === "weeping" ? -2.2 : between(-0.7, 0.5), between(-1, 1))).normalize()
    if (form === "weeping") at.y -= random() ** 1.5 * height * 0.42
    up.set(between(-0.5, 0.5), 1, between(-0.5, 0.5)).normalize()
    // Deep in the crown it is dark, and low down; toward the outside and the top it is lit.
    const outside = Math.min(1, Math.hypot(at.x / crown.wide, (at.y - middle.y) / ((crown.to - crown.from) * 0.55), at.z / crown.wide))
    const bright = Math.min(1, 0.1 + 0.62 * outside ** 2 + 0.28 * ((at.y - crown.from) / (crown.to - crown.from)) + between(-0.16, 0.16))
    const colour = shade.clone().lerp(third && random() < 0.22 ? third : light, bright)
    leafInto(out, { at, way, up, length: long * between(0.75, 1.25), width: long * (form === "weeping" ? 0.24 : 0.62), colour, fold: 0.22, curl: 0.18, sway: loose(at) + long * 0.12, puff: middle, puffed: 0.62 })
  }
  plant(b, out.geometry(), { rough: 0.66, through: 0.5 })
  return b.geometry()
}

const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// A pine, a fir, a spruce: tiers of boughs, each a ridge with its needles hanging from both sides
// of it. `needles` cuts their edges into sprays, for one the visitor stands close to; without them
// it is the same tree from across a valley, for a third of the triangles.
//   tiers    how many rings of boughs (18)      snow   0 to 1, how much lies on them
export function pine({ seed = 1, height = 12, spread = height * 0.44, clear = 0.07, tiers = 18, colors = ["#1b3324", "#5b7d48"], needles = false, trunk = height / 34, bark = "#5a4636", snow = 0 } = {}) {
  const random = seeded(seed * 6151 + 29)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const loose = (at) => 0.03 * height ** 0.5 * (at.y / height) ** 2
  plant(b, limb([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, height * 0.5, 0), new THREE.Vector3(0, height, 0)], [trunk * 0.62, trunk * 0.4, trunk * 0.04], 7, { sway: loose, colour: bark }), { is: "bark", color: bark, wrap: { u: TAU * trunk * 0.5, v: TAU * trunk * 0.5 } })
  const [shade, light] = colors.map((colour) => new THREE.Color(colour))
  const white = new THREE.Color("#f3f7fb")
  const out = patch()
  for (let tier = 0; tier < tiers; tier++) {
    const u = (tier + 0.5) / tiers
    const y = height * mix(clear + 0.05, 0.985, u ** 0.9)
    const wide = (spread / 2) * (1 - u) ** 0.85 + height * 0.018
    const boughs = Math.max(5, Math.round(mix(needles ? 12 : 10, 5, u)))
    const turned = tier * 2.39996
    for (let bough = 0; bough < boughs; bough++) {
      const angle = turned + ((bough + between(-0.3, 0.3)) / boughs) * TAU
      const long = wide * between(0.74, 1.14)
      const along = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
      const across = new THREE.Vector3(-along.z, 0, along.x)
      const start = y + between(-0.62, 0.62) * (height / tiers)
      const drop = mix(0.78, 0.12, u ** 1.4) * between(0.75, 1.25)
      const half = ((TAU * long) / boughs) * 0.62
      // Up a little, out, and down, with its tip lifting.
      const at = (v, side = 0, hang = 0) => new THREE.Vector3(0, start + long * (0.16 * v - drop * v * v + 0.16 * v ** 4) - hang, 0).addScaledVector(along, long * v).addScaledVector(across, side)
      const lit = (v, tip) => {
        const c = shade.clone().lerp(light, Math.min(1, Math.max(0, -0.08 + 0.6 * v * v + 0.34 * tip + 0.2 * u + between(-0.1, 0.1))))
        return snow ? c.lerp(white, Math.min(0.97, snow * (1.15 - 0.8 * tip) * (0.55 + 0.45 * v))) : c
      }
      const point = (v, side, hang, tip) => {
        const where = at(v, side, hang)
        const normal = new THREE.Vector3(0, 0.75, 0).addScaledVector(along, 0.55).addScaledVector(across, Math.sign(side) * 0.6).normalize()
        return { at: where, normal, colour: lit(v, tip), sway: loose(where) + 0.05 * long * v * v }
      }
      const steps = needles ? 5 : 2
      for (const side of [-1, 1]) {
        // The hanging sides, their lower edge ragged.
        const edge = (v) => half * (v < 0.45 ? 0.35 + 1.45 * v : 1.82 * (1 - v)) * between(0.8, 1.15)
        for (let step = 0; step < steps; step++) {
          const [v0, v1] = [mix(0.06, 1, step / steps), mix(0.06, 1, (step + 1) / steps)]
          const v2 = mix(v0, v1, between(0.55, 0.95))
          const reach = edge(v2)
          const a = point(v0, side * 0.0001, 0, 0)
          const c = point(v1, side * 0.0001, 0, 0.3)
          const d = point(Math.min(1.04, v2 + 0.12), side * reach, reach * 0.62, 1)
          out.put(side > 0 ? [a, c, d] : [a, d, c])
          if (needles || step === 0) {
            const e = point(Math.max(0.05, v0 - 0.05), side * reach * 0.8, reach * 1.05, 0.6)
            out.put(side > 0 ? [a, d, e] : [a, e, d])
          }
          if (needles) for (let spray = 0; spray < 3; spray++) {
            const v = mix(v0, v1, (spray + random()) / 3)
            const far = edge(v) * between(0.75, 1.3)
            const root = point(v, side * far * 0.25, far * 0.12, 0.2)
            const root2 = point(Math.min(1, v + 0.075), side * far * 0.25, far * 0.12, 0.2)
            const tip = point(Math.min(1.08, v + 0.14), side * far, far * between(0.45, 0.8), 1)
            out.put(side > 0 ? [root, root2, tip] : [root, tip, root2])
          }
        }
      }
    }
  }
  plant(b, out.geometry(), { rough: snow ? 0.8 : 0.92, through: 0.1 })
  return b.geometry()
}

// A bush: leaves over a low dome, thick to the ground. `flowers` a colour, for one in flower.
export function bush({ seed = 1, height = 1, spread = height * 1.3, colors = ["#355a2b", "#7fa04a"], leaves = 420, leaf: size, flowers, blooms = 40 } = {}) {
  const random = seeded(seed * 4271 + 5)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const out = patch()
  const [shade, light] = colors.map((colour) => new THREE.Color(colour))
  const middle = new THREE.Vector3(0, height * 0.3, 0)
  const long = size ?? 1.5 * Math.sqrt((height * spread) / leaves)
  for (let index = 0; index < leaves + (flowers ? blooms : 0); index++) {
    const flower = index >= leaves
    const y = flower ? between(0.35, 1) : 1 - (index + 0.5) / leaves
    const angle = index * 2.39996
    const lump = 1 + 0.16 * Math.sin(angle * 3.1 + y * 5) + 0.1 * Math.sin(angle * 7.3)
    const r = Math.sqrt(1 - y * y) * lump * (flower ? 1.02 : between(0.72, 1))
    const at = new THREE.Vector3((Math.cos(angle) * r * spread) / 2, y * height * lump * (flower ? 1.02 : between(0.85, 1)), (Math.sin(angle) * r * spread) / 2)
    const way = at.clone().sub(middle).normalize().add(new THREE.Vector3(between(-0.8, 0.8), between(-0.5, 0.9), between(-0.8, 0.8))).normalize()
    const colour = flower ? new THREE.Color(flowers).multiplyScalar(between(0.82, 1.08)) : shade.clone().lerp(light, Math.min(1, 0.05 + 0.8 * y + between(-0.2, 0.2)))
    leafInto(out, { at, way, up: new THREE.Vector3(between(-0.6, 0.6), 1, between(-0.6, 0.6)).normalize(), length: long * (flower ? 0.55 : between(0.7, 1.2)), width: long * (flower ? 0.5 : 0.55), colour, sway: 0.02 * (at.y / height) + long * 0.08, puff: middle, puffed: 0.55 })
  }
  plant(b, out.geometry(), { rough: 0.5, through: 0.5 })
  return b.geometry()
}

// A tuft of grass, a fan of blades: thousands of these are a meadow (`shadow: false` on the set).
//   colors   [at the foot, at the tip, and perhaps a dry third]
//   heads    how many blades carry a seed head
export function grass({ seed = 1, blades = 22, height = 0.4, spread = 0.36, width = 0.012, colors = ["#2f4a1f", "#8fae4e", "#c5b872"], bend = 0.55, heads = 0 } = {}) {
  const random = seeded(seed * 3571 + 3)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const out = patch()
  const [foot, tip, dry] = colors.map((colour) => new THREE.Color(colour))
  for (let blade = 0; blade < blades; blade++) {
    const angle = random() * TAU
    const from = Math.sqrt(random()) * spread * 0.5
    const root = new THREE.Vector3(Math.cos(angle) * from, 0, Math.sin(angle) * from)
    const lean = angle + between(-0.9, 0.9)
    const over = new THREE.Vector3(Math.cos(lean), 0, Math.sin(lean))
    const across = new THREE.Vector3(-over.z, 0, over.x)
    const tall = height * between(0.55, 1.1)
    const fall = tall * bend * between(0.4, 1.1)
    const end = dry && random() < 0.25 ? tip.clone().lerp(dry, between(0.4, 1)) : tip.clone().multiplyScalar(between(0.8, 1.12))
    const row = (u) => {
      const at = root.clone().addScaledVector(over, fall * u * u).add(new THREE.Vector3(0, tall * (u - 0.16 * u * u), 0))
      const half = (width / 2) * (1 - u ** 1.8) * (0.55 + 0.45 * Math.min(1, u * 5)) * between(0.9, 1.1)
      // Lit as the ground is, or a field would be a field of dark sides.
      const normal = new THREE.Vector3(0, 1, 0).addScaledVector(over, 0.35 - 0.6 * u).normalize()
      const colour = foot.clone().lerp(end, Math.min(1, u * 1.15))
      const sway = 0.16 * tall * u * u
      return [-1, 1].map((side) => ({ at: at.clone().addScaledVector(across, side * half), normal, colour, sway }))
    }
    const steps = 3
    let below = row(0)
    for (let step = 1; step <= steps; step++) {
      const above = row(step / steps)
      out.put(step === steps ? [below[0], below[1], above[0]] : [below[0], below[1], above[1], below[0], above[1], above[0]])
      below = above
    }
    if (blade < heads) {
      const top = below[0].at
      for (let seed2 = 0; seed2 < 5; seed2++) leafInto(out, { at: top.clone().add(new THREE.Vector3(0, -seed2 * height * 0.045, 0)), way: new THREE.Vector3(between(-0.6, 0.6), 1, between(-0.6, 0.6)).normalize(), up: across, length: height * 0.07, width: height * 0.022, colour: dry || end, sway: 0.16 * tall })
    }
  }
  plant(b, out.geometry(), { rough: 0.86, through: 0.32 })
  return b.geometry()
}

// Reeds or rushes at the water's edge: tall, stiff, a few with brown heads.
export const reeds = ({ seed = 1, height = 1.7, blades = 16, spread = 0.5, colors = ["#3f5528", "#9aa65a", "#b9a873"], heads = 4 } = {}) => {
  const b = createBuilder({ sway: true })
  const random = seeded(seed * 911 + 1)
  const blade = grass({ seed, blades, height, spread, width: 0.026, colors, bend: 0.3 })
  for (let index = 0; index < heads; index++) {
    const angle = random() * TAU
    const r = random() * spread * 0.4
    const tall = height * mix(0.85, 1.12, random())
    const [x, z] = [Math.cos(angle) * r, Math.sin(angle) * r]
    const loose = (at) => 0.1 * height * (at.y / height) ** 2
    plant(b, limb([new THREE.Vector3(x, 0, z), new THREE.Vector3(x * 1.2, tall * 0.5, z * 1.2), new THREE.Vector3(x * 1.5, tall, z * 1.5)], [0.007, 0.006, 0.003], 4, { sway: loose, colour: colors[1] }), { rough: 0.7 })
    plant(b, limb([new THREE.Vector3(x * 1.42, tall * 0.86, z * 1.42), new THREE.Vector3(x * 1.48, tall * 0.98, z * 1.48)], [0.02, 0.02], 7, { sway: loose, colour: "#5c3a22" }), { rough: 0.95 })
  }
  return join([blade, b.geometry()])
}

// A fern: fronds that arch out from the middle, each a row of leaflets.
export function fern({ seed = 1, fronds = 9, length = 0.7, colors = ["#2f5426", "#7ea645"] } = {}) {
  const random = seeded(seed * 1723 + 11)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const out = patch()
  const [shade, light] = colors.map((colour) => new THREE.Color(colour))
  for (let frond = 0; frond < fronds; frond++) {
    const angle = (frond / fronds) * TAU + between(-0.25, 0.25)
    const long = length * between(0.7, 1.1)
    const over = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
    const across = new THREE.Vector3(-over.z, 0, over.x)
    const at = (u) => new THREE.Vector3(0, long * (0.95 * u - 0.86 * u * u), 0).addScaledVector(over, long * (0.35 * u + 0.6 * u * u))
    for (let step = 1; step <= 15; step++) {
      const u = step / 15
      for (const side of [-1, 1]) {
        const way = across.clone().multiplyScalar(side).addScaledVector(over, 0.45).add(new THREE.Vector3(0, -0.1, 0)).normalize()
        leafInto(out, { at: at(u), way, up: new THREE.Vector3(0, 1, 0), length: long * 0.3 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.13)) ** 0.8, width: long * 0.055, colour: shade.clone().lerp(light, 0.2 + 0.7 * u), curl: 0.25, sway: 0.09 * long * u })
      }
    }
  }
  plant(b, out.geometry(), { rough: 0.55, through: 0.55 })
  return b.geometry()
}

// Flowers on their stalks: `petals` round a middle.
export function flowers({ seed = 1, stems = 5, height = 0.35, spread = 0.3, color = "#f4e9c8", middle = "#e0a63a", size = 0.05, petals = 9, stalk = "#5f7f3a" } = {}) {
  const random = seeded(seed * 2203 + 7)
  const between = (a, b) => mix(a, b, random())
  const b = createBuilder({ sway: true })
  const heads = patch()
  for (let stem = 0; stem < stems; stem++) {
    const angle = random() * TAU
    const r = Math.sqrt(random()) * spread * 0.5
    const tall = height * between(0.6, 1.1)
    const foot = new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r)
    const top = foot.clone().add(new THREE.Vector3(between(-0.2, 0.2) * tall, tall, between(-0.2, 0.2) * tall))
    const loose = (at) => 0.12 * tall * (at.y / tall) ** 2
    plant(b, limb([foot, foot.clone().lerp(top, 0.5).add(new THREE.Vector3(0.02 * tall, 0, 0)), top], [size * 0.07, size * 0.06, size * 0.05], 4, { sway: loose, colour: stalk }), { rough: 0.6, through: 0.3 })
    const facing = new THREE.Vector3(between(-0.5, 0.5), 1, between(-0.5, 0.5)).normalize()
    const one = new THREE.Vector3(1, 0, 0).cross(facing).normalize()
    const two = facing.clone().cross(one)
    const c = new THREE.Color(color).multiplyScalar(between(0.85, 1.06))
    for (let petal = 0; petal < petals; petal++) {
      const a = (petal / petals) * TAU
      const way = one.clone().multiplyScalar(Math.cos(a)).addScaledVector(two, Math.sin(a)).addScaledVector(facing, 0.22)
      leafInto(heads, { at: top, way: way.normalize(), up: facing, length: size * between(0.9, 1.1), width: (size * 4.4) / petals, colour: c, fold: 0.2, curl: 0.25, sway: loose(top) })
    }
    b.ball(size * 0.24, { at: top.toArray(), color: middle, detail: 1, rough: 0.9, sways: loose(top) })
  }
  plant(b, heads.geometry(), { rough: 0.6, through: 0.6 })
  return b.geometry()
}

// Something climbing a wall or hanging from a shelf: leaves along a line of [x, y, z] points,
// lying `off` it. For a part of BUILT, which does not move, pass a builder made without sway.
export function climber(b, points, { seed = 1, leaves = 200, leaf: size = 0.08, wide = 0.4, colors = ["#2e5427", "#7c9f45"], facing = [0, 0, 1], hang = 0.5 } = {}) {
  const random = seeded(seed * 577 + 13)
  const between = (a, b2) => mix(a, b2, random())
  const curve = new THREE.CatmullRomCurve3(points.map((at) => new THREE.Vector3(...at)))
  const out3 = new THREE.Vector3(...facing).normalize()
  const across = Math.abs(out3.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(out3).normalize()
  const [shade, light] = colors.map((colour) => new THREE.Color(colour))
  const out = patch()
  for (let index = 0; index < leaves; index++) {
    const u = random()
    const deep = random()
    const at = curve.getPoint(u).addScaledVector(across, between(-1, 1) * wide * 0.5 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.8))).addScaledVector(out3, deep * size * 1.6).add(new THREE.Vector3(0, between(-0.5, 0.5) * wide * 0.6, 0))
    const way = across.clone().multiplyScalar(between(-1, 1)).add(new THREE.Vector3(0, -hang + between(-0.4, 0.5), 0)).addScaledVector(out3, between(0.1, 0.6)).normalize()
    leafInto(out, { at, way, up: out3.clone().add(new THREE.Vector3(between(-0.3, 0.3), 0.4, between(-0.3, 0.3))).normalize(), length: size * between(0.7, 1.25), width: size * 0.8, colour: shade.clone().lerp(light, 0.1 + 0.75 * deep + between(-0.15, 0.15)), fold: 0.2, curl: 0.3, sway: size * 0.12 })
  }
  plant(b, out.geometry(), { rough: 0.45, through: 0.45 })
}

// Several geometries made here as one.
export function join(list) {
  const b = createBuilder({ sway: true })
  for (const geometry of list) b.keep(geometry)
  return b.geometry()
}

// Where to set them down: `count` tries over a box of ground, each kept where `keep` says so.
//   within   [x0, z0, x1, z1]
//   ground   (x, z) => y, the terrain's own `heightAt`
//   keep     (x, z, y, random) => true, or a share from 0 to 1 (thin near a path, thick in a hollow)
//   size     [least, most], and `tints` colours to multiply each by
//   apart    metres they keep from one another (0: they may crowd, as grass does)
export function strew({ count, within, ground = () => 0, keep = () => true, size = [0.8, 1.25], tints, seed = 1, sink = 0, apart = 0, tilt = 0 }) {
  const random = seeded(seed * 9176 + 41)
  const [x0, z0, x1, z1] = within
  const spots = []
  const taken = new Map()
  for (let index = 0; index < count; index++) {
    const x = mix(x0, x1, random())
    const z = mix(z0, z1, random())
    const y = ground(x, z)
    if (random() >= Number(keep(x, z, y, random))) continue
    if (apart) {
      const [cx, cz] = [Math.floor(x / apart), Math.floor(z / apart)]
      let near = false
      for (let i = -1; i <= 1 && !near; i++) for (let j = -1; j <= 1 && !near; j++) near = (taken.get(`${cx + i},${cz + j}`) || []).some(([px, pz]) => Math.hypot(px - x, pz - z) < apart)
      if (near) continue
      const key = `${cx},${cz}`
      taken.set(key, [...(taken.get(key) || []), [x, z]])
    }
    const turn = random() * TAU
    spots.push({ at: [x, y - sink, z], turn: tilt ? [mix(-tilt, tilt, random()), turn, mix(-tilt, tilt, random())] : turn, scale: mix(size[0], size[1], random()), tint: tints ? blend(tints[Math.floor(random() * tints.length)], tints[Math.floor(random() * tints.length)], random()) : undefined })
  }
  return spots
}
