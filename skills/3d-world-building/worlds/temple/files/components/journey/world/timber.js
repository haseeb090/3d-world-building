// The temple carpenter's part of this world: a tiled roof with its sweep, its ridges and its round
// end tiles, the rafters and bracket sets that carry it, posts on stone feet, paper screens, rails
// with bronze caps. Every building here (the gate, the hall, the pagoda) is made of these, at its
// own size and in its own colours.
//
// Sizes are metres. What is set down by the hundred (rafters, bracket sets, end tiles) is given
// back as places for SCATTER, and the rest goes into the builder.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

const mix = (a, b, u) => a + (b - a) * u
const add = (a, b, by = 1) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by]
const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
const rgb = (hex) => new THREE.Color(hex).toArray()
const dim = (colour, by) => colour.map((value) => value * by)

// Faces laid down corner by corner, each corner with its own way of facing and its own colour.
function faces() {
  const [points, normals, colours, uvs] = [[], [], [], []]
  const put = ([at, normal, colour, uv = [0, 0]]) => {
    points.push(...at)
    normals.push(...normal)
    colours.push(...colour)
    uvs.push(...uv)
  }
  const tri = (a, b, c) => {
    // Turned to face the way its corners say they face.
    const out = cross(less(b[0], a[0]), less(c[0], a[0]))
    const same = out[0] * (a[1][0] + b[1][0] + c[1][0]) + out[1] * (a[1][1] + b[1][1] + c[1][1]) + out[2] * (a[1][2] + b[1][2] + c[1][2]) >= 0
    for (const corner of same ? [a, b, c] : [a, c, b]) put(corner)
  }
  return {
    tri,
    quad: (a, b, c, d) => (tri(a, b, c), tri(a, c, d)),
    into(b, options) {
      if (!points.length) return
      const built = new THREE.BufferGeometry()
      built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
      built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
      built.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
      b.add(built, { ...options, colours })
    },
  }
}

// How a long thing lies from one point to another, as a spot for a box one metre each way.
const spin = new THREE.Quaternion()
const lie = new THREE.Euler()
export function beamSpot(from, to, wide, high) {
  const way = less(to, from)
  const long = Math.hypot(...way)
  spin.setFromEuler(lie.set(-Math.atan2(way[1], Math.hypot(way[0], way[2])), Math.atan2(way[0], way[2]), 0, "YXZ"))
  lie.setFromQuaternion(spin, "XYZ")
  return { at: from.map((value, axis) => (value + to[axis]) / 2), turn: [lie.x, lie.y, lie.z], scale: [wide, high, long] }
}
export function beam(b, from, to, wide, high, options = {}) {
  const way = less(to, from)
  const long = Math.hypot(...way)
  const turn = [-Math.atan2(way[1], Math.hypot(way[0], way[2])), Math.atan2(way[0], way[2]), 0]
  const up = new THREE.Vector3(0, -high / 2, 0).applyEuler(lie.set(...turn, "YXZ")).toArray()
  b.box(wide, high, long, { grain: "z", ...options, at: add(from.map((value, axis) => (value + to[axis]) / 2), up), turn })
}

// A section of [across, up] points run along a path: a ridge of laid tiles, a moulding, a board.
// `path` is [{ at, across, up }].
function run(out, section, path, colour) {
  for (let step = 0; step < path.length - 1; step++) {
    const [one, two] = [path[step], path[step + 1]]
    for (let index = 0; index < section.length - 1; index++) {
      const [p, q] = [section[index], section[index + 1]]
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
      const shade = dim(colour, q[2] ?? 1)
      const corner = (on, [x, y]) => [add(add(on.at, on.across, x), on.up, y), unit(add(on.across.map((value) => value * dy), on.up, -dx)), shade]
      out.quad(corner(one, p), corner(one, q), corner(two, q), corner(two, p))
    }
  }
}
// Flat tiles laid in courses to make a ridge, each a little in or out from the one below, under a
// row of round ones.
function ridgeSection(half, high, course = 0.06) {
  const list = [[half, -0.12]]
  const count = Math.round(high / course)
  for (let index = 0; index < count; index++) {
    const wide = mix(half, half * 0.72, index / count) - (index % 2 ? 0.018 : 0)
    list.push([wide, index * course, 0.55], [wide, (index + 1) * course, index % 2 ? 0.72 : 1.05])
  }
  const r = half * 0.62
  for (let step = 0; step <= 6; step++) list.push([Math.cos((step / 6) * Math.PI) * r, high + Math.sin((step / 6) * Math.PI) * r * 1.05, 1.1])
  return [...list, ...list.slice(1, 1 + count * 2).reverse().map(([x, y], index) => [-x, y, index % 2 ? 0.55 : 1]), [-half, -0.12, 1]]
}

// The plaque that closes a ridge: shouldered, with a rim and a boss, and the round tile that looks
// out over it. It faces +z; `wide` across.
function ridgeEnd(b, wide, options, { at, turn, horn = 1, fine = true }) {
  if (!fine) return b.box(wide * 0.9, wide * 0.8, wide * 0.2, { ...options, at, turn, edge: 0 })
  b.group({ at, turn, scale: wide }, () => {
    const side = [[0.5, -0.12], [0.56, 0.06], [0.44, 0.18], [0.47, 0.42], [0.4, 0.6], [0.26, 0.74], [0.12, 0.86], [0, 0.9]]
    const outline = [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])]
    b.extrude(outline.map(([x, y]) => [x, -y]), 0.17, { ...options, turn: [Math.PI / 2, 0, 0], at: [0, 0, 0.02], edge: 0.035 })
    b.ball(0.17, { ...options, at: [0, 0.4, 0.17], scale: [1, 1, 0.62], detail: 2 })
    for (const x of [-1, 1]) b.ball(0.075, { ...options, at: [x * 0.3, 0.16, 0.18], detail: 1 })
    if (horn) b.tube([[0, 0.8, -0.35], [0, 0.88, 0.1], [0, 1.04, 0.52 * horn]], 0.115, { ...options, sides: 10, steps: 5, caps: true })
  })
}

// ---------------------------------------------------------------- the roof
//   w, d      metres across its eaves, along the ridge and from front to back
//   rise      from the eaves to the foot of the ridge
//   ridge     how long the ridge is: shorter than w, the ends are hipped below a gable; 0 a pyramid
//   over      how far the eaves stand out from the walls
//   lift      how far its corners turn up, and `sweep` how hollow its slopes are (0 straight)
//   pitch     from one row of round tiles to the next
//   stop      metres in from the eaves at which the slopes end (a pagoda's lower roofs)
//   back      false where nobody sees it from behind: it is then closed plainly
// It stands with its eaves at y = 0. What comes back says how high its underside is, and where the
// rafters and the end tiles go.
export function roof(b, { w, d, rise, ridge = w * 0.6, over = 2, lift = 0.5, sweep = 0.4, pitch = 0.3, course = 0.3, stop = Infinity, back = true, fine = true, tile = "#4b5762", timber, board, edgeBoard, plaster, gold, ridgeHigh = 0.6, seed = 1 }) {
  const [A, B, R] = [w / 2, d / 2, ridge / 2]
  const random = seeded(seed * 977 + 5)
  const corner = Math.min(A, B) * 0.92
  const rises = (q) => rise * ((1 - sweep) * (q / B) + sweep * (q / B) ** 2)
  // `e` is how far a place is from the corner, along the eaves.
  const turned = (e, q) => lift * Math.max(0, 1 - e / corner) ** 2.3 * Math.max(0, 1 - q / (B * 0.85)) ** 1.4
  const top = Math.min(stop, B)
  const gabled = R > 0.3 && stop === Infinity
  // Each slope in its own measure: `u` along its eaves from the middle, `q` in from them.
  const slopes = [
    { long: A, at: (u, q) => [u, rises(q) + turned(A - Math.abs(u), q), B - q], out: [0, 0, 1], turn: 0, seen: true, wide: (q) => Math.max(R, A - q), ends: (u) => Math.min(top, Math.abs(u) <= R ? B : A - Math.abs(u)) },
    { long: A, at: (u, q) => [-u, rises(q) + turned(A - Math.abs(u), q), q - B], out: [0, 0, -1], turn: Math.PI, seen: back, wide: (q) => Math.max(R, A - q), ends: (u) => Math.min(top, Math.abs(u) <= R ? B : A - Math.abs(u)) },
    ...[1, -1].map((side) => ({ long: B, at: (u, q) => [side * (A - q), rises(q) + turned(B - Math.abs(u), q), -side * u], out: [side, 0, 0], turn: (side * Math.PI) / 2, seen: true, wide: (q) => B - q, ends: (u) => Math.min(top, gabled ? A - R + 0.5 : B, B - Math.abs(u)) })),
  ]
  const normalAt = (slope, u, q) => {
    const across = less(slope.at(u + 0.05, q), slope.at(u - 0.05, q))
    const upward = less(slope.at(u, q + 0.05), slope.at(u, q - 0.05))
    const n = unit(cross(upward, across))
    return n[1] < 0 ? n.map((value) => -value) : n
  }
  const base = rgb(tile)
  const tiles = faces()
  const ends = []
  for (const slope of slopes) {
    const limit = slope === slopes[2] || slope === slopes[3] ? Math.min(top, gabled ? A - R + 0.5 : B) : top
    // The flat tiles between: a sheet that steps down at every course.
    const rows = slope.seen ? Math.max(2, Math.round((limit * Math.hypot(1, rise / B)) / course)) : 6
    const columns = slope.seen ? (fine ? 26 : 12) : 6
    const places = Array.from({ length: columns + 1 }, (_, column) => {
      const s = (column / columns) * 2 - 1
      return Math.sign(s) * (1 - (1 - Math.abs(s)) ** 1.5)
    })
    const pan = dim(base, 0.62)
    for (let row = 0; row < rows; row++) {
      const [q0, q1] = [(row / rows) * limit, ((row + 1) / rows) * limit]
      const lapped = 0.024
      const low = places.map((s) => [s * slope.wide(q0), q0])
      const high = places.map((s) => [s * slope.wide(q1), q1])
      for (let column = 0; column < columns; column++) {
        const point = ([u, q], raised, shade) => {
          const n = normalAt(slope, u, q)
          return [add(slope.at(u, q), n, raised), n, dim(pan, shade)]
        }
        out4(tiles, point(low[column], lapped, 1.1), point(low[column + 1], lapped, 1.1), point(high[column + 1], 0, 0.9), point(high[column], 0, 0.9))
        if (slope.seen) {
          const lip = ([u, q], raised) => [add(slope.at(u, q), normalAt(slope, u, q), raised), slope.out, dim(pan, 0.35)]
          out4(tiles, lip(low[column], -0.005), lip(low[column + 1], -0.005), lip(low[column + 1], lapped), lip(low[column], lapped))
        }
      }
    }
    if (!slope.seen) continue
    // The round tiles over their joints, from the eaves to the ridge, each lapping the one below.
    const count = Math.floor((slope.long * 2 - 0.2) / pitch)
    const [r, sides] = [pitch * 0.29, fine ? 4 : 3]
    for (let index = 0; index <= count; index++) {
      const u = (index - count / 2) * pitch
      const end = slope.ends(u)
      if (end < 0.12) continue
      const steps = Math.max(1, Math.round((end * Math.hypot(1, rise / B)) / (fine ? 0.36 : 1.2)))
      const ring = (q, radius, shade) => {
        const n = normalAt(slope, u, Math.max(0, q))
        const along = unit(less(slope.at(u, q + 0.05), slope.at(u, q - 0.05)))
        const across = unit(cross(n, along))
        const at = slope.at(u, q)
        return Array.from({ length: sides + 1 }, (_, side) => {
          const a = (side / sides - 0.5) * Math.PI
          const normal = unit(add(across.map((value) => value * Math.sin(a)), n, Math.cos(a)))
          return [add(at, normal, radius), normal, dim(base, shade)]
        })
      }
      for (let step = 0; step < steps; step++) {
        const [q0, q1] = [(step / steps) * end - (step ? 0 : 0.05), ((step + 1) / steps) * end]
        const shade = 0.86 + random() * 0.26
        const rings = fine ? [ring(q0, r * 1.1, 0.4), ring(q0 + 0.05, r * 1.1, shade), ring(q1, r, shade)] : [ring(q0, r, shade), ring(q1, r, shade)]
        for (let part = 0; part < rings.length - 1; part++) for (let side = 0; side < sides; side++) out4(tiles, rings[part][side], rings[part][side + 1], rings[part + 1][side + 1], rings[part + 1][side])
      }
      // Its end over the eaves is a round of its own.
      const face = add(slope.at(u, 0), slope.out, 0.05)
      ends.push({ at: [face[0], face[1] + r * 0.12, face[2]], turn: slope.turn, scale: r * 1.24 })
      // And between two of them the flat tile's lip hangs in a shallow curve.
      if (index < count) {
        const [from, to] = [slope.at(u, 0), slope.at(u + pitch, 0)]
        for (let part = 0; part < 4; part++) {
          const hung = (v) => 0.05 + 0.055 * Math.sin(Math.PI * v)
          const spot = (v, down) => [add(add(from.map((value, axis) => mix(value, to[axis], v)), slope.out, 0.035), [0, 1, 0], down), slope.out, dim(base, 0.85)]
          out4(tiles, spot(part / 4, 0.03), spot((part + 1) / 4, 0.03), spot((part + 1) / 4, -hung((part + 1) / 4)), spot(part / 4, -hung(part / 4)))
        }
      }
    }
  }
  tiles.into(b, { rough: 0.36, metal: 0.12, is: "clay", size: 1.4 })

  // Under the tiles: two boards along the eaves, and the ceiling the rafters carry.
  const eaves = -0.09
  const under = (e, q) => eaves - 0.24 + 0.2 * q + turned(e, q * 1.5)
  const boards = faces()
  const [fascia, ceiling] = [rgb(edgeBoard), rgb(board)]
  for (const slope of slopes) {
    if (!slope.seen && slope === slopes[1] && !back) continue
    const columns = fine ? 28 : 10
    const at = (s, q, y) => {
      const u = s * (slope.long - q)
      const [x, , z] = slope.at(u, q)
      return [x, y(slope.long - Math.abs(u), q), z]
    }
    for (let column = 0; column < columns; column++) {
      const [s0, s1] = [column, column + 1].map((index) => {
        const s = (index / columns) * 2 - 1
        return Math.sign(s) * (1 - (1 - Math.abs(s)) ** 1.5)
      })
      const strip = (q0, y0, q1, y1, normal, colour) => {
        const corner4 = (s, q, y) => [at(s, q, (e, inward) => turned(e, inward) + y), normal, colour]
        out4(boards, corner4(s0, q0, y0), corner4(s1, q0, y0), corner4(s1, q1, y1), corner4(s0, q1, y1))
      }
      const down = [0, -1, 0]
      strip(0, 0.02, 0, eaves, slope.out, dim(base, 0.5))
      strip(0.03, eaves, 0.05, eaves - 0.12, slope.out, fascia)
      strip(0.05, eaves - 0.12, 0.12, eaves - 0.12, down, dim(fascia, 0.6))
      strip(0.12, eaves - 0.12, 0.14, eaves - 0.24, slope.out, dim(fascia, 0.86))
      for (let step = 0; step < 3; step++) {
        const [q0, q1] = [mix(0.14, over + 0.25, step / 3), mix(0.14, over + 0.25, (step + 1) / 3)]
        const corner4 = (s, q) => [at(s, q, under), down, ceiling]
        out4(boards, corner4(s0, q0), corner4(s1, q0), corner4(s1, q1), corner4(s0, q1))
      }
    }
  }
  boards.into(b, { rough: 0.8 })

  // Two tiers of rafters under it, the outer one standing on the inner.
  const rafters = []
  const [thick, deep] = [pitch * 0.32, pitch * 0.4]
  for (const slope of slopes) {
    if (!slope.seen) continue
    const count = Math.floor((slope.long * 2 - 0.5) / (pitch * 0.92))
    for (let index = 0; index <= count; index++) {
      const u = (index - count / 2) * pitch * 0.92
      const e = slope.long - Math.abs(u)
      const span = (q0, q1, down) => {
        const last = Math.min(q1, e - 0.05)
        if (last - q0 < 0.12) return
        const place = (q) => {
          const [x, , z] = slope.at(u, q)
          return [x, under(e, q) - deep / 2 - down, z]
        }
        rafters.push(beamSpot(place(last), place(q0), thick, deep))
      }
      span(0.16, over * 0.62, 0)
      span(over * 0.52, over + 0.2, deep * 0.95)
    }
  }
  // The heavy rafter along each corner.
  const corners = [[1, 1], [-1, 1], ...(back ? [[1, -1], [-1, -1]] : [])]
  for (const [x, z] of corners) {
    const place = (q, down) => [x * (A - q), under(q, q) - down, z * (B - q)]
    beam(b, place(over + 0.2, 0.2), place(over * 0.5, 0.24), 0.2, 0.26, timber)
    beam(b, place(over * 0.62, 0.12), place(0.1, 0.1), 0.17, 0.2, timber)
    b.box(0.18, 0.21, 0.05, { ...gold, at: [x * (A - 0.08), under(0.1, 0.1) - 0.21, z * (B - 0.08)], turn: Math.atan2(x, z) })
  }

  // Ridges: laid tiles in courses, closed by a plaque.
  const ridges = faces()
  const stuff = { color: tile, rough: 0.4, metal: 0.1, is: "clay" }
  const half = ridgeHigh * 0.3
  if (gabled) {
    const along = Array.from({ length: 13 }, (_, step) => {
      const u = (step / 12) * 2 - 1
      return { at: [u * (R + 0.02), rise + 0.02 + ridgeHigh * 0.22 * Math.abs(u) ** 3, 0], across: [0, 0, 1], up: [0, 1, 0] }
    })
    run(ridges, ridgeSection(half, ridgeHigh), along, base)
    for (const x of [-1, 1]) ridgeEnd(b, ridgeHigh * 1.15, stuff, { at: [x * R, rise + ridgeHigh * 0.18, 0], turn: (x * Math.PI) / 2 })
    // Down both slopes beside each gable, and the board and its pendant under the tiles there.
    for (const x of [-1, 1]) {
      for (const z of back ? [1, -1] : [1]) {
        const slope = z > 0 ? slopes[0] : slopes[1]
        const u = x * z * (R - 0.42)
        const path = Array.from({ length: 9 }, (_, step) => {
          const q = mix(A - R + 0.35, B - 0.1, step / 8)
          return { at: slope.at(u, q), across: [1, 0, 0], up: normalAt(slope, u, q) }
        })
        run(ridges, ridgeSection(half * 0.72, ridgeHigh * 0.5), path, base)
        const foot = path[0]
        ridgeEnd(b, ridgeHigh * 0.72, stuff, { at: add(foot.at, [0, ridgeHigh * 0.08, z * 0.03]), turn: z > 0 ? 0 : Math.PI, horn: 0.8 })
      }
      gable(b, { x, R, foot: A - R, B, rises, timber, plaster, gold, back })
    }
  }
  // Out along each corner, the end of it turned up with the eaves.
  for (const [x, z] of corners) {
    const from = gabled ? A - R + 0.15 : Math.min(top, B)
    const path = Array.from({ length: 11 }, (_, step) => {
      const q = mix(from, 0.42, step / 10)
      return { at: [x * (A - q), rises(q) + turned(q, q), z * (B - q)], across: unit([z, 0, -x]), up: [0, 1, 0] }
    })
    run(ridges, ridgeSection(half * 0.72, ridgeHigh * 0.46), path, base)
    const foot = path[path.length - 1]
    ridgeEnd(b, ridgeHigh * 0.66, stuff, { at: add(foot.at, [x * 0.04, ridgeHigh * 0.06, z * 0.04]), turn: Math.atan2(x, z), horn: 0.9, fine })
  }
  ridges.into(b, { rough: 0.38, metal: 0.12, is: "clay" })
  return { rafters, ends, under: (q) => under(Infinity, q) }
}
const out4 = (out, a, b, c, d) => out.quad(a, b, c, d)

// The gable over a hipped end: plaster and struts set back under the tiles, a board along each
// slope of it, and a carved pendant where they meet.
function gable(b, { x, R, foot, B, rises, timber, plaster, gold }) {
  const wall = faces()
  const white = rgb(plaster.color)
  const deep = B - foot
  const at = x * (R - 0.62)
  const over = (z) => rises(B - Math.abs(z)) - 0.1
  for (let step = 0; step < 16; step++) {
    const [z0, z1] = [mix(-deep, deep, step / 16), mix(-deep, deep, (step + 1) / 16)]
    const point = (z, y) => [[at, y, z], [x, 0, 0], white]
    wall.quad(point(z0, rises(foot) - 0.1), point(z1, rises(foot) - 0.1), point(z1, over(z1)), point(z0, over(z0)))
  }
  wall.into(b, plaster)
  const high = rises(B) - rises(foot)
  b.box(0.16, high * 0.9, 0.2, { ...timber, at: [at + x * 0.05, rises(foot), 0] })
  for (const u of [0.1, 0.5]) b.box(0.18, 0.2, deep * 2 * (1 - u) * 0.94, { ...timber, at: [at + x * 0.06, rises(foot) + high * u, 0] })
  for (const z of [-1, 1]) {
    b.box(0.14, high * 0.42, 0.16, { ...timber, at: [at + x * 0.05, rises(foot) + high * 0.1, z * deep * 0.42] })
    const boards = faces()
    const colour = rgb(timber.color)
    for (let step = 0; step < 12; step++) {
      const [q0, q1] = [mix(foot - 0.1, B, step / 12), mix(foot - 0.1, B, (step + 1) / 12)]
      const deepAt = (q) => 0.34 + 0.12 * Math.abs((q - foot) / (B - foot) - 0.5)
      const point = (side, q, down, normal) => [[x * (R + side), rises(q) - 0.05 - down, z * (B - q)], normal, colour]
      for (const [side, normal] of [[0.02, [x, 0, 0]], [-0.08, [-x, 0, 0]]]) boards.quad(point(side, q0, 0, normal), point(side, q1, 0, normal), point(side, q1, deepAt(q1), normal), point(side, q0, deepAt(q0), normal))
      const down = [0, -1, 0]
      boards.quad(point(0.02, q0, deepAt(q0), down), point(0.02, q1, deepAt(q1), down), point(-0.08, q1, deepAt(q1), down), point(-0.08, q0, deepAt(q0), down))
    }
    boards.into(b, { rough: 0.5 })
  }
  const pendant = [[0, 0.1], [0.24, 0.02], [0.34, -0.16], [0.2, -0.3], [0.24, -0.46], [0.08, -0.52], [0, -0.74]]
  b.extrude([...pendant, ...pendant.slice(1, -1).reverse().map(([u, y]) => [-u, y])].map(([u, y]) => [u, -y]), 0.08, { ...timber, turn: [Math.PI / 2, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0], at: [x * (R + 0.02), rises(B) - 0.4, 0], edge: 0.02 })
  b.ball(0.09, { ...gold, at: [x * (R + 0.12), rises(B) - 0.5, 0], detail: 2, scale: [0.5, 1, 1] })
}

// ---------------------------------------------------------------- what is set down many times
// One rafter a metre each way, its outer end painted.
export function rafter(timber, end) {
  const b = createBuilder()
  b.box(1, 1, 1, { ...timber, at: [0, -0.5, 0], grain: "z" })
  b.slab(1, 1, { ...end, turn: [Math.PI / 2, 0, 0], at: [0, 0, 0.501] })
  return b.geometry()
}
// A round end tile one metre in radius, facing +z: a rim, a ring of beads and a boss.
export function endTile(color = "#59656f") {
  const b = createBuilder()
  const stuff = { color, rough: 0.42, metal: 0.12, sides: 12, turn: [Math.PI / 2, 0, 0] }
  b.lathe([[1, -0.2], [1, 0.18], [0.78, 0.16], [0.36, 0.12], [0.001, 0.3]], stuff)
  return b.geometry()
}

// A bracket set, the stack of arms and bearing blocks between a post and the eaves: it stands on
// y = 0 facing +z, `reach` metres out, and carries at `reach` + the wall.
export const BRACKET = 0.98
export function bracket({ timber, block, end, reach = 0.62 }) {
  const b = createBuilder({ edge: 0.008 })
  const masu = (size, at) => {
    b.cylinder(size * 0.707, size * 0.5, size * 0.38, { ...block, sides: 4, turn: Math.PI / 4, at, flat: true })
    b.box(size, size * 0.34, size, { ...block, at: [at[0], at[1] + size * 0.38, at[2]] })
  }
  // An arm: square above, its under side rising in a curve to each end.
  const arm = (half, high, wide, at, turn = 0, one = false) => {
    const under = [[half, high * 0.42], [half * 0.93, high * 0.18], [half * 0.8, high * 0.04], [half * 0.64, 0]]
    const near = one ? [[-0.1, 0], [-0.1, high]] : [...under.slice().reverse().map(([x, y]) => [-x, y]), [-half, high]]
    const outline = [[half, high], ...under, ...near]
    b.group({ at, turn }, () => {
      b.extrude(outline.map(([x, y]) => [x, -y]), wide, { ...timber, turn: [Math.PI / 2, 0, 0], at: [0, 0, -wide / 2], grain: "x", edge: 0.01 })
      for (const x of one ? [half] : [half, -half]) b.box(0.012, high * 0.52, wide * 0.8, { ...end, at: [x, high * 0.45, 0], edge: 0 })
    })
  }
  masu(0.42, [0, 0, 0])
  arm(0.62, 0.19, 0.15, [0, 0.27, 0])
  arm(reach, 0.19, 0.15, [0, 0.27, 0], -Math.PI / 2, true)
  for (const x of [-0.53, 0, 0.53]) masu(0.2, [x, 0.46, 0])
  masu(0.2, [0, 0.46, reach * 0.86])
  arm(0.82, 0.18, 0.14, [0, 0.61, 0])
  arm(0.62, 0.18, 0.14, [0, 0.61, reach * 0.86])
  for (const x of [-0.74, -0.37, 0, 0.37, 0.74]) masu(0.17, [x, 0.79, 0])
  for (const x of [-0.54, 0, 0.54]) masu(0.18, [x, 0.79, reach * 0.86])
  return b.geometry()
}

// ---------------------------------------------------------------- posts, rails, screens
// A round post on its stone, shod in bronze.
export function post(b, { at, high, r = 0.24, timber, stone, metal, shoe = 0.34, foot = true }) {
  const [x, y, z] = at
  if (foot) b.lathe([[r * 1.95, -0.1], [r * 2, 0.03], [r * 1.86, 0.1], [r * 1.5, 0.14], [0.001, 0.15]], { ...stone, at: [x, y, z], sides: 20 })
  const from = y + (foot ? 0.13 : 0)
  b.lathe([[r * 0.97, 0], [r, high * 0.3], [r * 0.985, high * 0.72], [r * 0.9, high - 0.04], [r * 0.84, high]], { ...timber, at: [x, from, z], sides: 20 })
  if (shoe) b.lathe([[r * 1.0, 0], [r * 1.075, 0], [r * 1.075, 0.035], [r * 1.04, 0.05], [r * 1.04, shoe - 0.05], [r * 1.075, shoe - 0.035], [r * 1.075, shoe], [r * 0.99, shoe]], { ...metal, at: [x, from, z], sides: 20 })
}

// The onion-shaped bronze cap of a rail's post, `r` across its neck.
export const cap = (b, r, at, metal) => b.lathe([[r * 1.12, 0], [r * 1.12, r * 0.9], [r * 1.28, r * 1.05], [r * 1.28, r * 1.3], [r * 0.82, r * 1.5], [r * 0.72, r * 1.85], [r * 1.2, r * 2.3], [r * 1.34, r * 2.9], [r * 1.05, r * 3.5], [r * 0.42, r * 4.1], [r * 0.1, r * 4.65], [0.001, r * 4.75]], { ...metal, at, sides: 16 })

// A veranda's rail along [x, z] points at height y: posts with caps, three rails, short struts.
export function rail(b, points, { y, high = 0.78, timber, metal, gap = 1.7 }) {
  const taken = new Set()
  const stand = (x, z, tall) => {
    const key = `${x.toFixed(2)},${z.toFixed(2)}`
    if (taken.has(key)) return
    taken.add(key)
    b.cylinder(0.065, 0.07, high + (tall ? 0.16 : -0.06), { ...timber, at: [x, y, z], sides: 14 })
    if (tall) cap(b, 0.066, [x, y + high + 0.14, z], metal)
  }
  for (let index = 0; index < points.length - 1; index++) {
    const [[x0, z0], [x1, z1]] = [points[index], points[index + 1]]
    const long = Math.hypot(x1 - x0, z1 - z0)
    const parts = Math.max(1, Math.round(long / gap))
    stand(x0, z0, true)
    stand(x1, z1, true)
    for (let part = 1; part < parts; part++) stand(mix(x0, x1, part / parts), mix(z0, z1, part / parts), false)
    for (const [up, thick, tall] of [[high - 0.06, 0.085, 0.075], [high * 0.56, 0.05, 0.08], [0.1, 0.07, 0.09]]) beam(b, [x0, y + up, z0], [x1, y + up, z1], thick, tall, timber)
  }
}

// One sliding screen, `w` by `h`, standing on y = 0 and facing +z: paper lit from behind, brighter
// low and to its middle, in a frame with its grid; boards at its foot.
export function screen(b, w, h, { timber, paper = "#ffc983", glow = 1, foot = 0.62, across = 4, up = 7, lamp = [0.5, 0.35] }) {
  const lit = faces()
  const warm = rgb(paper)
  const n = [0, 0, 1]
  const [cols, rows] = [4, 6]
  const point = (i, j) => {
    const [u, v] = [i / cols, j / rows]
    const near = Math.exp(-(((u - lamp[0]) * 1.1) ** 2 + ((v - lamp[1]) * 1.25) ** 2) * 1.9)
    const shade = 0.42 + 0.72 * near
    return [[(u - 0.5) * (w - 0.06), foot + v * (h - foot - 0.05), 0], n, [warm[0] * shade, warm[1] * shade ** 1.14, warm[2] * shade ** 1.6]]
  }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) lit.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
  lit.into(b, { glow, rough: 0.9, is: "paper", size: 2, dark: 0.8, light: 1.12 })
  const bar = (x, y, wide, high, deep) => b.box(wide, high, deep, { ...timber, at: [x, y, deep / 2 - 0.004], edge: 0 })
  for (const x of [-1, 1]) bar(x * (w / 2 - 0.022), 0, 0.044, h, 0.05)
  for (const y of [0, foot - 0.03, h - 0.06]) bar(0, y, w, 0.06, 0.046)
  bar(0, 0.05, w - 0.07, foot - 0.08, 0.018)
  for (let index = 1; index < across; index++) bar(((index / across) - 0.5) * (w - 0.07), foot, 0.013, h - foot - 0.05, 0.026)
  for (let index = 1; index < up; index++) bar(0, foot + (index / up) * (h - foot - 0.05), w - 0.07, 0.013, 0.024)
}
