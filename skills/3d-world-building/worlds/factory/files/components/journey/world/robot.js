// A six-axis welding robot: the shapes of its castings, and how it reaches a point.
//
// Each moving part is a geometry of its own, made about the joint it turns on, with the arm
// reaching along +x and its width along z. `reachFor` works out where each part has to be for the
// tip of the wire to be at a point, pointing down by a given angle; Line.js draws the parts there.
// Metres. Plain three.js, so the tests can load it in Node.
import * as THREE from "three"
import { createBuilder } from "./build.js"

const TAU = Math.PI * 2

// ---------------------------------------------------------------- how it is put together
// The torch's neck: it leaves the wrist's own way at `from`, bends by `bend` round `round`, and runs
// straight for `rest` to the tip of the wire.
const NECK = { from: 0.35, bend: 0.72, round: 0.08, rest: 0.19 }
export const ARM = {
  turn: 0.74, // the height of the seam it turns on
  shoulder: [0.32, 0.46], // from the middle of that seam
  upper: 1.15,
  fore: [1.24, 0.06],
  // Of the wire, from the wrist, and how far below the wrist's own way it points.
  tip: [NECK.from + NECK.round * Math.sin(NECK.bend) + NECK.rest * Math.cos(NECK.bend), -NECK.round * (1 - Math.cos(NECK.bend)) - NECK.rest * Math.sin(NECK.bend)],
  bend: NECK.bend,
}
const SIDE = 0.235 // the upper arm is carried on one side of the rest

// Where every part goes for the wire's tip to be `out` metres from the robot's middle and `up` from
// the floor, pointing `down` radians below level. Angles are in the plane the arm works in.
export function reachFor(out, up, down, pose = {}) {
  const wrist = ARM.bend - down
  const [c, s] = [Math.cos(wrist), Math.sin(wrist)]
  const wx = out - (ARM.tip[0] * c - ARM.tip[1] * s) - ARM.shoulder[0]
  const wy = up - (ARM.tip[0] * s + ARM.tip[1] * c) - ARM.turn - ARM.shoulder[1]
  const fore = Math.hypot(...ARM.fore)
  // Never quite straight: past its reach it points at the place and stops short of it.
  const far = Math.min(Math.hypot(wx, wy), (ARM.upper + fore) * 0.995)
  const way = Math.atan2(wy, wx)
  const upper = way + Math.acos(Math.min(1, Math.max(-1, (ARM.upper ** 2 + far ** 2 - fore ** 2) / (2 * ARM.upper * far))))
  const ex = Math.cos(upper) * ARM.upper
  const ey = Math.sin(upper) * ARM.upper
  pose.upper = upper - Math.PI / 2
  pose.fore = Math.atan2(Math.sin(way) * far - ey, Math.cos(way) * far - ex) - Math.atan2(ARM.fore[1], ARM.fore[0])
  pose.wrist = wrist
  return pose
}

// ---------------------------------------------------------------- what it is made of
const PAINT = { color: "#fd8008", is: "painted", size: 2, rough: 0.2, vary: 0.1, bump: 0.06 }
const BLACK = { color: "#141618", is: "plastic", rough: 0.42, bump: 0.3 }
const MOTOR = { color: "#23282c", is: "cast", size: 1.4, rough: 0.46, metal: 0, dark: 0.8, light: 1.2, bump: 0.35 }
const STEEL = { color: "#c3c8ca", is: "brushed", size: 0.8, rough: 0.3 }
const DULL = { color: "#6f777b", is: "brushed", size: 0.8, rough: 0.42 }
const RUBBER = { color: "#101112", is: "rubber", rough: 0.72 }
const COPPER = { color: "#d08a4a", is: "brushed", size: 0.4, rough: 0.28 }
const SEAM = { color: "#060707", rough: 0.8 }

// Turns that lay an upright thing along an axis.
const ALONG = { x: [0, 0, -Math.PI / 2], "-x": [0, 0, Math.PI / 2], z: [Math.PI / 2, 0, 0], "-z": [-Math.PI / 2, 0, 0], y: 0, "-y": [Math.PI, 0, 0] }

// A casting cut from a flat outline of [x, y], as deep as `deep` along z, with holes. Its edges are
// rounded by `edge` and its bends run smooth: the shading turns from one face to the next, so an
// edge takes a line of light (and hall.js can tell where the paint would wear).
function casting(outline, holes, deep, edge) {
  const places = []
  const normals = []
  const put = (...corners) => corners.forEach(([place, normal]) => { places.push(...place); normals.push(...normal) })
  const quad = (a, b, c, d) => put(a, b, c, a, c, d)
  const flats = [outline, ...holes].map((given, index) => {
    // The outline runs left-handed round the metal, a hole the other way: `out` is then off it.
    const points = THREE.ShapeUtils.isClockWise(given.map(([x, y]) => new THREE.Vector2(x, y))) === index > 0 ? given : [...given].reverse()
    const many = points.length
    const out = points.map(([x, y], i) => { const [u, v] = points[(i + 1) % many]; const long = Math.hypot(u - x, v - y) || 1; return [(v - y) / long, (x - u) / long] })
    const inner = points.map(([x, y], i) => { const [a, b] = [out[(i + many - 1) % many], out[i]]; const by = edge / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [x - (a[0] + b[0]) * by, y - (a[1] + b[1]) * by] })
    const facing = (i, side) => {
      const [own, other] = [out[side], out[side === i ? (i + many - 1) % many : i]]
      const smooth = own[0] * other[0] + own[1] * other[1] > 0.82
      const [x, y] = smooth ? [own[0] + other[0], own[1] + other[1]] : own
      return [x / Math.hypot(x, y), y / Math.hypot(x, y), 0]
    }
    for (let i = 0; i < many; i++) {
      const j = (i + 1) % many
      const [p, q, n, m] = [points[i], points[j], facing(i, i), facing(j, i)]
      quad([[...p, edge], n], [[...q, edge], m], [[...q, deep - edge], m], [[...p, deep - edge], n])
      if (!edge) continue
      quad([[...p, deep - edge], n], [[...q, deep - edge], m], [[...inner[j], deep], [0, 0, 1]], [[...inner[i], deep], [0, 0, 1]])
      quad([[...inner[i], 0], [0, 0, -1]], [[...inner[j], 0], [0, 0, -1]], [[...q, edge], m], [[...p, edge], n])
    }
    return inner.map(([x, y]) => new THREE.Vector2(x, y))
  })
  const all = flats.flat()
  for (const face of THREE.ShapeUtils.triangulateShape(flats[0], flats.slice(1))) {
    const [a, b, c] = face.map((index) => all[index])
    const [u, v, w] = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0 ? [a, b, c] : [a, c, b]
    put(...[u, v, w].map(({ x, y }) => [[x, y, deep], [0, 0, 1]]), ...[u, w, v].map(({ x, y }) => [[x, y, 0], [0, 0, -1]]))
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((places.length / 3) * 2), 2))
  return geometry
}

// The parts, at one of three levels of care: 2 for the ones the visitor stands beside, 1 for those on
// a phone, whose screen loses the smallest of it, and 0 for the rest of the line.
export function robotParts(care = 2) {
  const near = care > 0
  const by = (...levels) => levels[care]
  const sides = (many) => Math.max(8, Math.round(many * by(0.36, 0.56, 0.84)))
  const made = {}
  const part = (name, make) => {
    const b = createBuilder()
    // From further off no edge is wide enough to see.
    if (!near) for (const shape of ["box", "lathe"]) { const make = b[shape]; b[shape] = (...given) => make(...given.slice(0, -1), { ...given[given.length - 1], edge: 0 }) }
    const plate = (outline, z, deep, { edge = 0, holes = [], up = 0, ...options }) => b.add(casting(outline, holes, deep, near ? edge : 0), { at: [0, up, z], ...options })
    // A disc standing on something, so without its underside unless it is a pin seen at both `ends`.
    const disc = (r, deep, at, way, { edge = 0.006, ends, ...options }) => {
      const e = Math.min(edge, r * 0.3, deep * 0.5)
      const rim = by([[r, 0], [r, deep]], [[r, 0], [r, deep - e], [r - e, deep]], [[r, 0], [r, deep - e], [r - e, deep], [r - e * 2.2, deep]]).concat([[0.0001, deep]])
      b.lathe(ends ? [[0.0001, 0], ...rim] : rim, { at, turn: ALONG[way], sides: sides(Math.min(44, Math.round(14 + r * 110))), ...options })
    }
    const bolt = (at, way, r = 0.011, options = STEEL) => {
      if (!near || (care < 2 && r < 0.0085)) return
      const profile = care < 2 ? [[r * 1.5, 0], [r * 1.35, r * 0.4], [r, r * 1.25], [0.0001, r * 1.3]] : r < 0.0095 ? [[r * 1.3, 0], [r * 1.2, r], [0.0001, r * 1.15]] : [[r * 1.5, 0], [r * 1.5, r * 0.3], [r, r * 0.3], [r, r * 1.25], [r * 0.55, r * 1.3], [r * 0.46, r * 0.7], [0.0001, r * 0.7]]
      b.lathe(profile, { at, turn: ALONG[way], sides: care < 2 ? 6 : 8, ...options })
    }
    const bolts = (middle, way, radius, many, r, options, from = 0) => {
      for (let i = 0; i < many; i++) {
        const a = from + (i / many) * TAU
        const [u, v] = [Math.cos(a) * radius, Math.sin(a) * radius]
        const [x, y, z] = middle
        bolt(way.endsWith("x") ? [x, y + u, z + v] : way.endsWith("y") ? [x + u, y, z + v] : [x + u, y + v, z], way, r, options)
      }
    }
    // A body run along x through sections [x, y, high, wide, how square (2 round, 5 nearly a box)].
    const body = (sections, options) => {
      const many = by(10, 16, 24)
      b.skin(sections.map(([x, y, high, wide, square = 2]) => Array.from({ length: many }, (_, i) => {
        const a = (i / many) * TAU
        const bend = (value) => Math.sign(value) * Math.abs(value) ** (2 / square)
        return [x, y + (bend(Math.sin(a)) * high) / 2, (bend(Math.cos(a)) * wide) / 2]
      })), { closed: true, caps: true, fine: by(1, 1, [2, 1]), ...options })
    }
    make({ b, plate, disc, bolt, bolts, body })
    made[name] = b.geometry()
  }
  const circle = (x, y, r, from = 0, to = TAU, steps = by(10, 14, 24)) => Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [x + Math.cos(a) * r, y + Math.sin(a) * r] })
  // A servo motor standing along an axis: flange, ribbed body, end cap, and its two plugs.
  const motor = ({ b, disc, bolts }, at, way, r, long, plug = "y") => {
    const [x, y, z] = at
    const sign = way.startsWith("-") ? -1 : 1
    const go = (d) => (way.endsWith("x") ? [x + sign * d, y, z] : way.endsWith("y") ? [x, y + sign * d, z] : [x, y, z + sign * d])
    disc(r * 1.12, 0.022, go(0), way, STEEL)
    const many = by(0, 4, 8)
    const ribs = near ? Array.from({ length: many }, (_, i) => [[r, (long * 0.72 * i) / many], [r * 1.05, (long * 0.72 * (i + 0.3)) / many], [r * 1.05, (long * 0.72 * (i + 0.6)) / many]]).flat() : [[r * 1.03, 0]]
    b.lathe([...ribs, [r, long * 0.72]], { at: go(0.022), turn: ALONG[way], sides: sides(24), ...MOTOR })
    disc(r * 0.95, long * 0.22, go(0.022 + long * 0.72), way, { ...BLACK, edge: 0.014 })
    if (near) bolts(go(0.022), way, r * 0.98, 4, 0.007, STEEL, Math.PI / 4)
    for (const share of [0.3, 0.84]) {
      const [px, py, pz] = go(0.022 + long * share)
      const out = plug === "y" ? [px, py + r * 0.9, pz] : [px, py, pz + r * 0.9 * (plug === "z" ? 1 : -1)]
      b.lathe([[0.02, 0], [0.02, 0.018], [0.015, 0.022], [0.015, 0.034], [0.0001, 0.036]], { at: out, turn: ALONG[plug], sides: sides(12), ...DULL })
    }
  }

  // ---- The foot, bolted down on its plinth, with the plugs for its cables at the back.
  part("foot", ({ b, plate, disc, bolts, bolt }) => {
    b.box(0.98, 0.026, 0.98, { at: [0, 0.004, 0], edge: 0.006, ...DULL }) // (clear of the floor: see world.js)
    b.box(0.74, 0.26, 0.74, { at: [0, 0.03, 0], edge: 0.012, color: "#2a3135", is: "painted", rough: 0.4 })
    if (near) for (let side = 0; side < 4; side++) b.group({ turn: (side * Math.PI) / 2 }, () => {
      for (const z of [-0.22, 0.22]) plate([[0.37, 0], [0.47, 0], [0.47, 0.02], [0.385, 0.24], [0.37, 0.24]], z - 0.008, 0.016, { up: 0.03, color: "#2a3135", is: "painted", rough: 0.4 })
      for (const z of [-0.4, 0, 0.4]) bolt([0.425, 0.03, z], "y", 0.017)
    })
    b.box(0.8, 0.045, 0.8, { at: [0, 0.29, 0], edge: 0.01, ...PAINT })
    for (const x of [-0.33, 0, 0.33]) for (const z of [-0.33, 0, 0.33]) if (x || z) bolt([x, 0.335, z], "y", 0.017)
    b.lathe([[0.0001, 0], [0.365, 0], [0.36, 0.05], [0.325, 0.13], [0.312, 0.24], [0.335, 0.29], [0.345, 0.3], [0.345, 0.368], [0.0001, 0.368]], { at: [0, 0.335, 0], sides: sides(44), edge: 0.01, ...PAINT })
    // Ribs round the foot, as a casting has.
    for (let i = 0; i < 10; i++) if (near || i % 2) b.group({ turn: (i / 10) * TAU + 0.31 }, () => plate([[0.3, 0], [0.4, 0], [0.4, 0.02], [0.345, 0.2], [0.3, 0.24]], -0.011, 0.022, { up: 0.335, edge: 0.006, ...PAINT }))
    disc(0.318, 0.036, [0, 0.704, 0], "y", { ...SEAM, edge: 0.002 })
    disc(0.336, 0.018, [0, 0.703, 0], "y", { ...STEEL, edge: 0.003 })
    bolts([0, 0.72, 0], "y", 0.328, 24, 0.006, DULL)
    // The box its cables come in by, from the trunk that runs along the floor behind it (world.js).
    b.box(0.17, 0.25, 0.36, { at: [-0.4, 0.37, 0], edge: 0.014, ...PAINT })
    b.box(0.02, 0.21, 0.31, { at: [-0.493, 0.39, 0], edge: 0.004, ...DULL })
    for (const [y, z, r] of [[0.53, -0.09, 0.036], [0.53, 0.02, 0.03], [0.53, 0.1, 0.022], [0.44, -0.07, 0.024], [0.44, 0.05, 0.03]]) {
      b.lathe([[0.0001, 0], [r, 0], [r, 0.035], [r * 0.8, 0.045], [r * 0.8, 0.085], [0.0001, 0.085]], { at: [-0.5, y, z], turn: ALONG["-x"], sides: sides(16), ...BLACK })
      b.tube([[-0.57, y, z], [-0.68, y - 0.03, z], [-0.75, y - 0.2, z * 1.15], [-0.8, 0.12, z * 1.3], [-0.92, 0.03, z * 1.4], [-1.25, 0.021, z * 1.3], [-1.68, 0.021, z * 1.4]], r * 0.62, { sides: sides(9), steps: by(9, 12, 20), ...RUBBER })
    }
  })

  // ---- The rest that turns on it: the motor that turns it, and the boss the arm is carried on.
  part("rest", ({ b, plate, disc, bolts, bolt }) => {
    const [sx, sy] = ARM.shoulder
    const from = SIDE - 0.125
    b.lathe([[0.0001, 0], [0.345, 0], [0.352, 0.012], [0.352, 0.085], [0.32, 0.12], [0.0001, 0.125]], { sides: sides(44), edge: 0.008, ...PAINT })
    const outline = [[0.33, 0.05], [0.47, 0.2], ...circle(sx, sy, 0.268, -0.85, 1.9), [0.1, 0.62], [-0.08, 0.5], [-0.26, 0.42], [-0.335, 0.27], [-0.33, 0.05]]
    plate(outline, -0.27, 0.27 + from - 0.05, { edge: 0.022, ...PAINT })
    // Its side is cast thin between ribs.
    const inner = (shape, middle, by) => shape.map(([x, y]) => [middle[0] + (x - middle[0]) * by, middle[1] + (y - middle[1]) * by])
    if (near) {
      plate(outline, -0.286, 0.02, { edge: 0.006, holes: [inner([[-0.27, 0.12], [-0.02, 0.12], [-0.02, 0.44], [-0.2, 0.37], [-0.28, 0.27]], [-0.15, 0.26], 0.92), inner([[0.05, 0.12], [0.3, 0.12], [0.36, 0.17], [0.2, 0.28], [0.05, 0.4]], [0.19, 0.22], 0.9)], ...PAINT })
      for (const [x, y] of [[-0.3, 0.09], [0.31, 0.07], [-0.02, 0.5], [0.12, 0.6]]) bolt([x, y, -0.286], "-z", 0.012)
    }
    // The bearing the arm turns in.
    disc(0.262, 0.06, [sx, sy, from - 0.06], "z", { ...PAINT, edge: 0.01 })
    disc(0.236, 0.022, [sx, sy, from - 0.004], "z", { ...SEAM, edge: 0.002 })
    disc(0.25, 0.012, [sx, sy, from - 0.006], "z", { ...STEEL, edge: 0.002 })
    // The motor that swings the arm, on the other side, with its gear cover.
    disc(0.205, 0.05, [sx, sy, -0.27], "-z", { ...PAINT, edge: 0.014 })
    bolts([sx, sy, -0.32], "-z", 0.178, 12, 0.011)
    motor({ b, disc, bolts }, [sx, sy, -0.32], "-z", 0.108, 0.3)
    // And the one that turns the rest, upright behind.
    b.box(0.25, 0.09, 0.25, { at: [-0.19, 0.42, -0.07], edge: 0.016, ...PAINT })
    motor({ b, disc, bolts }, [-0.19, 0.51, -0.07], "y", 0.095, 0.31, "-z")
    // Where the balance cylinder is held, and an eye to lift it by.
    for (const z of [SIDE - 0.075, SIDE + 0.05]) plate([[-0.36, 0.09], [-0.12, 0.09], [-0.13, 0.27], ...circle(BALANCE.low[0], BALANCE.low[1], 0.06, 0.1, Math.PI - 0.1, 10), [-0.35, 0.27]], z, 0.026, { edge: 0.006, ...PAINT })
    b.box(0.3, 0.075, 0.36, { at: [-0.22, 0.05, SIDE - 0.08], edge: 0.012, ...PAINT })
    disc(0.03, 0.17, [BALANCE.low[0], BALANCE.low[1], SIDE - 0.085], "z", { ends: true, ...STEEL })
    if (near) for (const [x, z] of [[0.25, -0.2], [-0.24, -0.2]]) b.lathe([[0.016, -0.007], [0.03, -0.007], [0.03, 0.007], [0.016, 0.007], [0.016, -0.007]], { at: [x, x > 0 ? 0.75 : 0.47, z], turn: ALONG.x, sides: 20, edge: 0.003, ...STEEL })
  })

  // ---- The upper arm: a box casting with a deep pocket each side, ribs across it, and a bolted
  // cover over each joint.
  part("upper", ({ b, plate, disc, bolts, bolt }) => {
    const [low, high] = [0.245, 0.2]
    const top = ARM.upper
    const outline = [...circle(0, 0, low, Math.PI + 0.55, TAU - 0.1), [0.172, 0.3], [0.142, 0.52], [0.132, 0.74], [0.15, 0.94], ...circle(0, top, high, -0.05, Math.PI + 0.05), [-0.165, 0.94], [-0.165, 0.72], [-0.19, 0.46], [-0.225, 0.2]]
    const pocket = [[0.115, 0.3], [0.092, 0.52], [0.085, 0.74], [0.1, 0.9], [-0.108, 0.9], [-0.115, 0.72], [-0.138, 0.46], [-0.155, 0.3]]
    const z0 = SIDE - 0.112
    plate(outline, z0 + 0.052, 0.12, PAINT)
    for (const z of [z0, z0 + 0.172]) plate(outline, z, 0.052, { edge: 0.013, holes: [pocket], ...PAINT })
    if (near) {
      // Ribs in the pockets, and the lip a casting has round them.
      for (const z of [z0 + 0.016, z0 + 0.172]) {
        for (const [from, to] of [[[-0.15, 0.31], [0.09, 0.5]], [[0.095, 0.5], [-0.12, 0.69]], [[-0.118, 0.7], [0.09, 0.9]]]) {
          const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
          const long = Math.hypot(dx, dy)
          const [nx, ny] = [(-dy / long) * 0.013, (dx / long) * 0.013]
          plate([[from[0] - nx, from[1] - ny], [to[0] - nx, to[1] - ny], [to[0] + nx, to[1] + ny], [from[0] + nx, from[1] + ny]], z, 0.036, { edge: 0.005, ...PAINT })
        }
      }
    }
    // Covers: the outer pair broad and bolted, the inner ones the bearings'.
    const out = z0 + 0.224
    disc(low * 0.93, 0.03, [0, 0, out - 0.004], "z", { ...PAINT, edge: 0.01 })
    disc(low * 0.62, 0.05, [0, 0, out + 0.02], "z", { ...PAINT, edge: 0.016 })
    disc(low * 0.3, 0.014, [0, 0, out + 0.068], "z", { ...DULL, edge: 0.004 })
    bolts([0, 0, out + 0.026], "z", low * 0.79, 12, 0.013)
    bolts([0, 0, out + 0.07], "z", low * 0.46, 6, 0.009, DULL)
    disc(high * 0.93, 0.026, [0, top, out - 0.004], "z", { ...PAINT, edge: 0.009 })
    disc(high * 0.58, 0.04, [0, top, out + 0.018], "z", { ...PAINT, edge: 0.014 })
    disc(high * 0.28, 0.012, [0, top, out + 0.056], "z", { ...DULL, edge: 0.004 })
    bolts([0, top, out + 0.022], "z", high * 0.76, 10, 0.012)
    disc(high * 0.96, 0.02, [0, top, z0 - 0.018], "z", { ...STEEL, edge: 0.003 })
    disc(high * 0.88, 0.02, [0, top, z0 - 0.03], "z", { ...SEAM, edge: 0.002 })
    // Where the balance cylinder pushes, and the clamps that hold the hose up its back.
    for (const z of [SIDE - 0.075, SIDE + 0.05]) plate([[-0.12, BALANCE.high[1] - 0.1], [-0.12, BALANCE.high[1] + 0.1], ...circle(BALANCE.high[0], BALANCE.high[1], 0.045, Math.PI / 2, Math.PI * 1.5, 10)], z, 0.026, { edge: 0.005, ...PAINT })
    disc(0.022, 0.16, [BALANCE.high[0], BALANCE.high[1], SIDE - 0.08], "z", { ends: true, ...STEEL })
    for (const y of [0.42, 0.86]) {
      b.box(0.05, 0.05, 0.09, { at: [0.155, y - 0.025, SIDE], edge: 0.006, ...BLACK })
      b.lathe([[0.036, -0.02], [0.052, -0.02], [0.052, 0.02], [0.036, 0.02], [0.036, -0.02]], { at: [0.22, y, SIDE], sides: sides(24), edge: 0.004, ...BLACK })
    }
  })

  // ---- The balance cylinder, in its two halves: each is made along +y from the pin it hangs on.
  part("sleeve", ({ b, disc }) => {
    b.lathe([[0.0001, -0.03], [0.03, -0.03], [0.04, 0.02], [0.072, 0.05], [0.078, 0.065], [0.078, 0.44], [0.072, 0.455], [0.05, 0.46], [0.05, 0.482], [0.0001, 0.485]], { sides: sides(28), edge: 0.004, ...PAINT, color: "#23282c", rough: 0.3 })
    for (const y of [0.1, 0.4]) b.lathe([[0.078, 0], [0.084, 0.002], [0.084, 0.018], [0.078, 0.02]], { at: [0, y, 0], sides: sides(28), ...STEEL })
    disc(0.045, 0.07, [0, 0, -0.035], "z", { ...DULL })
  })
  part("rod", ({ b, disc }) => {
    b.cylinder(0.029, 0.029, 0.52, { at: [0, 0, 0], sides: sides(24), color: "#dfe4e6", metal: 1, rough: 0.12 })
    disc(0.042, 0.07, [0, 0, -0.035], "z", { ...DULL })
  })

  // ---- The forearm: the housing at the elbow with three motors at its back, the tube, and the
  // fork that carries the wrist. The wire feeder rides on top.
  part("fore", ({ b, plate, disc, bolts, bolt, body }) => {
    const [long, up] = ARM.fore
    const face = SIDE - 0.112 - 0.03
    disc(0.182, 0.06, [0, 0, face - 0.055], "z", { ...PAINT, edge: 0.012 })
    body([[-0.3, 0.02, 0.25, 0.3, 4], [-0.27, 0.02, 0.3, 0.35, 4], [-0.1, 0.02, 0.36, 0.37, 4], [0.1, 0.035, 0.35, 0.35, 3.6], [0.26, 0.05, 0.31, 0.31, 3], [0.37, up, 0.285, 0.285, 2.2], [0.41, up, 0.28, 0.28, 2]], PAINT)
    disc(0.158, 0.034, [0, 0, -0.18], "-z", { ...PAINT, edge: 0.01 })
    disc(0.1, 0.03, [0, 0, -0.21], "-z", { ...PAINT, edge: 0.012 })
    bolts([0, 0, -0.213], "-z", 0.13, 10, 0.01)
    // A bolted lid on the housing's top.
    b.box(0.24, 0.016, 0.2, { at: [-0.04, 0.196, 0], edge: 0.006, ...PAINT })
    for (const x of [-0.14, 0.06]) for (const z of [-0.08, 0.08]) bolt([x, 0.212, z], "y", 0.009)
    // The seam the forearm rolls on.
    disc(0.136, 0.02, [0.41, up, 0], "x", { ...SEAM, edge: 0.002 })
    disc(0.146, 0.014, [0.418, up, 0], "x", { ...STEEL, edge: 0.002 })
    disc(0.142, 0.05, [0.434, up, 0], "x", { ...PAINT, edge: 0.01 })
    bolts([0.484, up, 0], "x", 0.122, 12, 0.009)
    body([[0.47, up, 0.215, 0.215], [0.52, up, 0.205, 0.205], [0.7, up, 0.18, 0.186, 2.2], [0.92, up, 0.166, 0.182, 2.6], [1.02, up, 0.162, 0.2, 3.2], [1.07, up, 0.15, 0.232, 4], [1.1, up, 0.13, 0.24, 4]], PAINT)
    // The fork.
    for (const side of [-1, 1]) {
      const z = side > 0 ? 0.074 : -0.12
      plate([[1.02, up - 0.075], [1.12, up - 0.082], ...circle(long, up, 0.088, -Math.PI / 2 - 0.2, Math.PI / 2 + 0.2, near ? 18 : 8), [1.12, up + 0.082], [1.02, up + 0.075]], z, 0.046, { edge: 0.01, ...PAINT })
      const way = side > 0 ? "z" : "-z"
      disc(0.066, 0.016, [long, up, side * 0.118], way, { ...PAINT, edge: 0.005 })
      disc(0.03, 0.01, [long, up, side * 0.133], way, { ...DULL, edge: 0.003 })
      bolts([long, up, side * 0.134], way, 0.05, 6, 0.0065)
    }
    // The three motors for the wrist.
    disc(0.15, 0.03, [-0.3, 0.02, 0], "-x", { ...PAINT, edge: 0.008 })
    for (const [y, z] of [[0.075, -0.082], [0.075, 0.082], [-0.062, 0]]) motor({ b, disc, bolts }, [-0.33, y, z], "-x", 0.068, y > 0 ? 0.17 : 0.13, y > 0 ? "y" : "-z")
    // The wire feeder: a cast case with a door, its two rolls behind it, and the wire coming in.
    b.box(0.3, 0.17, 0.15, { at: [0.12, 0.215, 0.015], edge: 0.014, color: "#1d2124", is: "cast", metal: 0, rough: 0.42 })
    b.box(0.26, 0.13, 0.012, { at: [0.12, 0.235, 0.092], edge: 0.005, color: "#d7dcde", is: "brushed", rough: 0.34 })
    for (const x of [0.06, 0.17]) disc(0.034, 0.014, [x, 0.3, 0.1], "z", { ...DULL, edge: 0.003 })
    b.box(0.34, 0.02, 0.2, { at: [0.12, 0.2, 0], edge: 0.004, ...DULL })
    b.lathe([[0.0001, 0], [0.024, 0], [0.024, 0.03], [0.018, 0.04], [0.0001, 0.04]], { at: [0.27, 0.31, 0.015], turn: ALONG.x, sides: sides(16), color: "#c99a4b", is: "brushed", rough: 0.3 })
    // Saddles that carry the hose along the side of the tube.
    for (const x of [0.6, 0.9]) {
      b.box(0.05, 0.05, 0.06, { at: [x, up - 0.025, 0.108], edge: 0.006, ...BLACK })
      b.lathe([[0.03, -0.018], [0.046, -0.018], [0.046, 0.018], [0.03, 0.018], [0.03, -0.018]], { at: [x, up, SIDE - 0.057], turn: ALONG.x, sides: sides(24), edge: 0.004, ...BLACK })
    }
  })

  // ---- The wrist, and the torch it carries.
  part("wrist", ({ b, disc, bolts }) => {
    disc(0.082, 0.142, [0, 0, -0.071], "z", { ...PAINT, edge: 0.012 })
    disc(0.07, 0.06, [0.05, 0, 0], "x", { ...PAINT, edge: 0.008 })
    disc(0.061, 0.014, [0.11, 0, 0], "x", { ...SEAM, edge: 0.002 })
    disc(0.066, 0.022, [0.12, 0, 0], "x", { ...STEEL, edge: 0.004 })
    bolts([0.142, 0, 0], "x", 0.05, 8, 0.006, DULL)
    disc(0.045, 0.03, [0.142, 0, 0], "x", { ...BLACK })
    b.lathe([[0.0001, 0], [0.056, 0], [0.056, 0.02], [0.048, 0.026], [0.048, 0.05], [0.056, 0.056], [0.056, 0.076], [0.0001, 0.076]], { at: [0.17, 0, 0], turn: ALONG.x, sides: sides(28), edge: 0.004, ...DULL })
    // The clamp, and the torch's own body lying in it.
    b.box(0.06, 0.092, 0.08, { at: [0.268, -0.046, 0], edge: 0.007, color: "#b9c0c3", is: "brushed", rough: 0.32 })
    if (near) for (const y of [-0.028, 0.028]) disc(0.009, 0.012, [0.268, y, 0.038], "z", { ...BLACK, edge: 0.002 })
    b.lathe([[0.0001, 0], [0.03, 0], [0.032, 0.008], [0.032, 0.055], [0.027, 0.062], [0.027, 0.074], [0.032, 0.08], [0.032, 0.108], [0.022, 0.12], [0.0001, 0.12]], { at: [0.225, 0, 0], turn: ALONG.x, sides: sides(24), edge: 0.003, ...BLACK })
    // The swan neck: from the body, bent down to the way the wire goes.
    const [tx, ty] = ARM.tip
    const way = [Math.cos(ARM.bend), -Math.sin(ARM.bend)]
    const back = (d) => [tx - way[0] * d, ty - way[1] * d, 0]
    const curve = [0, 0.25, 0.5, 0.75, 1].map((share) => [NECK.from + NECK.round * Math.sin(NECK.bend * share), -NECK.round * (1 - Math.cos(NECK.bend * share)), 0])
    b.tube([[0.33, 0, 0], ...curve, back(0.15)], 0.0165, { sides: sides(14), steps: by(6, 10, 20), color: "#e2b65c", is: "polished", rough: 0.2 })
    const roll = Math.atan2(way[1], way[0]) - Math.PI / 2
    const nozzle = (from, profile, options) => b.lathe(profile, { at: back(from), turn: [0, 0, roll], sides: sides(24), edge: 0.0012, ...options })
    nozzle(0.165, [[0.0001, 0], [0.021, 0], [0.023, 0.004], [0.023, 0.03], [0.0001, 0.03]], { color: "#e8e3d6", rough: 0.5 })
    nozzle(0.136, [[0.0001, 0], [0.0245, 0], [0.0265, 0.006], [0.0265, 0.06], [0.0205, 0.1], [0.0205, 0.112], [0.0165, 0.112], [0.0165, 0.06], [0.0001, 0.06]], COPPER)
    nozzle(0.075, [[0.0001, 0], [0.0072, 0], [0.0072, 0.052], [0.005, 0.058], [0.0001, 0.058]], { ...COPPER, rough: 0.24 })
    nozzle(0.02, [[0.0001, 0], [0.0022, 0], [0.0022, 0.02], [0.0001, 0.02]], { color: "#d9a06a", metal: 1, rough: 0.3 })
  })
  return made
}

// The balance cylinder's two pins: on the rest, and on the arm.
export const BALANCE = { low: [-0.24, 0.27], high: [-0.205, 0.6] }

// Its hoses hang between the parts: [part, place, which way it leaves] at each end, how far it
// runs that way before it bends, and how thick it is.
export const HOSES = [
  { from: ["foot", [-0.36, 0.62, 0.13], [-0.2, 0.9, 0.5]], to: ["upper", [0.22, 0.4, SIDE], [0.02, -1, 0.02]], slack: [0.5, 0.42], r: 0.034 },
  { from: ["upper", [0.22, 0.4, SIDE], [0, 1, 0]], to: ["upper", [0.22, 0.88, SIDE], [0, -1, 0]], slack: [0.16, 0.16], r: 0.034 },
  // Past the elbow it swings out beside the housing, and not through it.
  { from: ["upper", [0.22, 0.88, SIDE], [0.12, 1, 0.3]], to: ["fore", [0.6, 0.06, SIDE - 0.057], [-1, 0.1, 0.42]], slack: [0.3, 0.3], r: 0.034 },
  { from: ["fore", [0.58, 0.06, SIDE - 0.057], [1, 0, 0]], to: ["fore", [0.92, 0.06, SIDE - 0.057], [-1, 0, 0]], slack: [0.1, 0.1], r: 0.03 },
  { from: ["fore", [0.92, 0.06, SIDE - 0.057], [1, 0.12, 0.1]], to: ["wrist", [0.245, 0.012, 0.024], [-0.3, 0.5, 0.8]], slack: [0.22, 0.2], r: 0.026 },
  // The wire's own conduit, from its drum up to the feeder: smooth, and blue.
  { from: ["foot", [-0.85, 1.08, -1.05], [0, 1, 0.1]], to: ["fore", [-0.03, 0.31, 0.015], [-1, 0.45, 0]], slack: [1.0, 0.95], r: 0.0125, color: [0.02, 0.16, 0.42] },
]
