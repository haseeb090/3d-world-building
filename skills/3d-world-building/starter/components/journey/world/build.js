// A builder for whatever a world is made of. Shapes are placed with a transform, each in its own
// colour, and merged into one geometry, so a whole world's fixed parts cost one draw call.
// It has no style of its own: how the result is shaded is chosen elsewhere (style.js), and what
// is built is entirely the world file's business. A building, a tree, a teacup and a mountain
// hut are all made the same way.
//
// Every shape is made standing on its own origin (its base at y = 0), then placed:
//   { at: [x, y, z], turn: radians about y, or [x, y, z] radians, scale: n or [x, y, z],
//     color: "#rrggbb", flat: true for hard facets,
//     paint: (x, y, z) => "#rrggbb" to colour it point by point (stripes, a planet, a gradient),
//     glow: 0 to 1 for light of its own (a lit window, a lantern, a sign): strongest at night, and
//           more than 1 for a lamp itself, which then blooms and lights what stands round it,
//     is: "wood", "brick", "brushed"...: what it is made of (surface.js lists them all). It is then
//           drawn with that stuff's grain, bumps and shine, and the colour stays the part's own.
//           `with` its second colour (mortar, veins, chips), `size` how much larger the pattern,
//     rough: 0 a mirror to 1 chalk, metal: 1 for bare metal: with a surface or without one,
//     through: 0 to 1, how much light comes through it (a leaf, a lampshade, a curtain),
//     edge: metres its edges are rounded by (box, extrude and lathe). Real things have no sharp edge,
//           and the line of light along a rounded one is most of what makes a thing look made.
//           createBuilder({ edge: 0.004 }) gives every box one, and createBuilder({ made: { is:
//           "brushed" } }) has every part start from that stuff. (`sway: true` is for what the
//           wind moves: flora.js.) }
//
// Which way a face looks decides which side is seen. A lathe profile listed from bottom to top
// faces outward. Any three.js geometry handed to `add` faces the way its own winding says: a
// surface made from (u, v) can come out inside-out, so look at it before building on it.
//
// Uses three.js only for geometry, so a world file can be loaded in Node by the tests.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { surfaceOf } from "./surface.js"

const ALWAYS = -100 // a birth before the journey starts: the part is simply there
const colour = new THREE.Color()
const euler = new THREE.Euler()
const quaternion = new THREE.Quaternion()
const position = new THREE.Vector3()
const scaling = new THREE.Vector3()
const pivot = new THREE.Vector3()
const byte = (value) => Math.min(255, Math.max(0, Math.round(value)))

// Where each point of a part lies on the pattern of what it is made of, in repeats of it. It is
// mapped flat, face by face, with the grain along the part's longest side; a shape that is turned
// or drawn out (a post, a pot, a pipe) is wrapped instead: `wrap` is how far one turn of its own
// uv reaches each way, in metres. What is laid in courses (brick, planks, tiles) is measured where
// it stands in its group and not from its own corner, so the courses run on from part to part.
function patternOf(geometry, surface, { matrix, wrap, seed, grain }) {
  const points = geometry.attributes.position
  const uv = geometry.attributes.uv
  const out = new Float32Array(points.count * 2)
  const shift = surface.laid ? [0, 0] : [(seed * 0.618034) % 1, (seed * 0.414214) % 1]
  const by = new THREE.Vector3().setFromMatrixScale(matrix)
  const at = new THREE.Vector3()
  // (Plain numbers from here on, and no small arrays: a world has a million of these corners, and
  // they are gone through while its page loads.)
  const measured = new Float32Array(points.count * 3)
  for (let index = 0; index < points.count; index++) {
    at.fromBufferAttribute(points, index)
    if (surface.laid) at.applyMatrix4(matrix)
    else at.multiply(by)
    measured[index * 3] = at.x
    measured[index * 3 + 1] = at.y
    measured[index * 3 + 2] = at.z
  }
  const { min, max } = new THREE.Box3().setFromArray(measured)
  const size = [max.x - min.x, max.y - min.y, max.z - min.z]
  const long = grain ? "xyz".indexOf(grain) : size.indexOf(Math.max(...size))
  const upright = surface.long && !wrap?.ends
  for (let corner = 0; corner < points.count; corner += 3) {
    const a = corner * 3
    const ux = measured[a + 3] - measured[a]
    const uy = measured[a + 4] - measured[a + 1]
    const uz = measured[a + 5] - measured[a + 2]
    const vx = measured[a + 6] - measured[a]
    const vy = measured[a + 7] - measured[a + 1]
    const vz = measured[a + 8] - measured[a + 2]
    const x = Math.abs(uy * vz - uz * vy)
    const y = Math.abs(uz * vx - ux * vz)
    const z = Math.abs(ux * vy - uy * vx)
    // The flat ends of a post are not wrapped.
    if (wrap && uv && (wrap.ends || y < 0.95 * Math.hypot(x, y, z))) {
      for (let index = corner; index < corner + 3; index++) {
        const round = uv.getX(index) * wrap.u * by.x
        const along = uv.getY(index) * wrap.v * by.y
        // Timber stands with its grain upright; what is turned or laid runs round.
        out[index * 2] = (upright ? along : round) / surface.span + shift[0]
        out[index * 2 + 1] = (upright ? round : along) / surface.span + shift[1]
      }
      continue
    }
    const facing = x >= y && x >= z ? 0 : y >= z ? 1 : 2
    const one = facing === 0 ? 1 : 0
    const two = facing === 2 ? 1 : 2
    const turned = surface.laid ? facing === 0 : two === long || (one !== long && size[two] > size[one])
    for (let index = corner; index < corner + 3; index++) {
      out[index * 2] = measured[index * 3 + (turned ? two : one)] / surface.span + shift[0]
      out[index * 2 + 1] = measured[index * 3 + (turned ? one : two)] / surface.span + shift[1]
    }
  }
  return out
}

// Every point of a box with rounded edges, three to a triangle: which corner of the box it is at (a
// sign for each axis) and the face it lies on. At each corner there are three, one on each face that
// meets there.
const EDGED = (() => {
  const points = []
  const put = (list) => {
    // Turned to face outward, whichever way round it was given.
    const [a, b, c] = list.map(([signs, face]) => signs.map((sign, axis) => sign * (axis === face ? 1 : 0.9)))
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const out = (u[1] * v[2] - u[2] * v[1]) * (a[0] + b[0] + c[0]) + (u[2] * v[0] - u[0] * v[2]) * (a[1] + b[1] + c[1]) + (u[0] * v[1] - u[1] * v[0]) * (a[2] + b[2] + c[2])
    points.push(...(out >= 0 ? list : [list[0], list[2], list[1]]))
  }
  const quad = (a, b, c, d) => (put([a, b, c]), put([a, c, d]))
  const signs = (axis, side, i, j) => {
    const out = [i, j]
    out.splice(axis, 0, side)
    return out
  }
  for (let face = 0; face < 3; face++) for (const side of [-1, 1]) quad([signs(face, side, -1, -1), face], [signs(face, side, 1, -1), face], [signs(face, side, 1, 1), face], [signs(face, side, -1, 1), face])
  // The slope along each edge, between the two faces that share it.
  for (let along = 0; along < 3; along++) {
    const [one, two] = [0, 1, 2].filter((axis) => axis !== along)
    for (const i of [-1, 1]) for (const j of [-1, 1]) quad([signs(along, -1, i, j), one], [signs(along, 1, i, j), one], [signs(along, 1, i, j), two], [signs(along, -1, i, j), two])
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) put([[[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]])
  return points
})()

// A box whose edges are rounded by `edge` metres: a narrow slope along each, whose shading runs
// from one face to the next, so it catches the light as a round edge does.
export function edgedBox(w, h, d, edge) {
  const e = Math.min(edge, w * 0.49, h * 0.49, d * 0.49)
  const half = [w / 2, h / 2, d / 2]
  const points = new Float32Array(EDGED.length * 3)
  const normals = new Float32Array(EDGED.length * 3)
  for (let index = 0; index < EDGED.length; index++) {
    const [signs, face] = EDGED[index]
    for (let axis = 0; axis < 3; axis++) points[index * 3 + axis] = signs[axis] * (half[axis] - (axis === face ? 0 : e))
    normals[index * 3 + face] = signs[face]
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.BufferAttribute(points, 3))
  built.setAttribute("normal", new THREE.BufferAttribute(normals, 3))
  return built.translate(0, h / 2, 0)
}

// A turned profile with its corners eased by `edge` metres and its flats kept flat to the light:
// without it the shading of a sharp corner runs all along the faces that meet there. One that ends
// where it began is a ring (a tube with walls), and its first corner is eased too.
export function eased(profile, edge) {
  const last = profile.length - 1
  const ring = Math.hypot(profile[0][0] - profile[last][0], profile[0][1] - profile[last][1]) < 1e-9
  const out = []
  const list = ring ? profile.slice(0, last) : profile
  list.forEach((point, index) => {
    const before = index ? list[index - 1] : ring && list[list.length - 1]
    const after = index < list.length - 1 ? list[index + 1] : ring && list[0]
    if (!before || !after) return out.push(point)
    const [back, on] = [before, after].map((other) => [other[0] - point[0], other[1] - point[1]])
    const [long, far] = [Math.hypot(...back), Math.hypot(...on)]
    const bend = Math.acos(Math.min(1, Math.max(-1, -(back[0] * on[0] + back[1] * on[1]) / (long * far))))
    if (!(bend > 0.3)) return out.push(point)
    const e = Math.min(edge, long * 0.3, far * 0.3)
    const by = (way, length, amount) => [point[0] + (way[0] / length) * amount, point[1] + (way[1] / length) * amount]
    const [a, c] = [by(back, long, e), by(on, far, e)]
    out.push(by(back, long, e * 1.5), a, [0.25 * (a[0] + c[0]) + 0.5 * point[0], 0.25 * (a[1] + c[1]) + 0.5 * point[1]], c, by(on, far, e * 1.5))
  })
  return ring ? [...out, out[0]] : out
}

// A surface through rows of points, as a smooth sheet of triangles (see `skin` below).
const DOWN = new THREE.Vector3()
const ACROSS = new THREE.Vector3()
export function skinned(rows, { closed = false, caps = false, thick = 0, fine = 4, flip = false } = {}) {
  const [along, over] = [fine, fine].flat().slice(0, 2)
  const smooth = (points, steps, round) => {
    if (steps <= 1 || points.length < 3) return points
    const curve = new THREE.CatmullRomCurve3(points, round)
    const count = (points.length - (round ? 0 : 1)) * steps
    return Array.from({ length: count + (round ? 0 : 1) }, (_, step) => curve.getPoint(step / count))
  }
  const wide = rows.map((row) => smooth(row.map((point) => new THREE.Vector3(...point)), over, closed))
  const columns = wide[0].map((_, column) => smooth(wide.map((row) => row[column]), along, false))
  const [high, count] = [columns[0].length, columns.length]
  const at = (row, column) => columns[(column + count) % count][row]
  const last = closed ? count : count - 1
  const normals = []
  for (let row = 0; row < high; row++) {
    for (let column = 0; column < count; column++) {
      DOWN.subVectors(at(Math.min(high - 1, row + 1), column), at(Math.max(0, row - 1), column))
      ACROSS.subVectors(at(row, closed ? column + 1 : Math.min(count - 1, column + 1)), at(row, closed ? column - 1 : Math.max(0, column - 1)))
      normals.push(new THREE.Vector3().crossVectors(DOWN, ACROSS))
    }
  }
  // Where a row closes to a point there is nothing to cross: it faces as the row beside it does.
  for (let row = 0; row < high; row++) {
    for (let column = 0; column < count; column++) {
      const own = normals[row * count + column]
      if (own.lengthSq() > 1e-18) own.normalize()
      else {
        const beside = row ? row - 1 : 1
        for (let other = 0; other < count; other++) own.add(DOWN.copy(normals[beside * count + other]).normalize())
        own.normalize()
      }
    }
  }
  // A ring faces outward, whichever way round it was given.
  let turned = flip
  if (closed) {
    let out = 0
    for (let row = 0; row < high; row++) {
      const middle = new THREE.Vector3()
      for (let column = 0; column < count; column++) middle.addScaledVector(at(row, column), 1 / count)
      for (let column = 0; column < count; column++) out += DOWN.subVectors(at(row, column), middle).dot(normals[row * count + column])
    }
    turned = out < 0 !== flip
  }
  if (turned) for (const normal of normals) normal.negate()
  const lengths = [0, 0]
  for (let row = 1; row < high; row++) lengths[0] = lengths[0] + at(row, count >> 1).distanceTo(at(row - 1, count >> 1))
  for (let column = 1; column <= last; column++) lengths[1] += at(high >> 1, column).distanceTo(at(high >> 1, column - 1))
  const points = []
  const facing = []
  const uvs = []
  const put = (point, normal, u, v) => {
    points.push(point.x, point.y, point.z)
    facing.push(normal.x, normal.y, normal.z)
    uvs.push(u, v)
  }
  const sheet = (off, back) => {
    const one = (row, column) => {
      const normal = normals[row * count + (column % count)]
      put(off ? at(row, column).clone().addScaledVector(normal, -off) : at(row, column), back ? normal.clone().negate() : normal, row / (high - 1), column / last)
    }
    for (let row = 0; row < high - 1; row++) {
      for (let column = 0; column < last; column++) {
        const square = [[row, column], [row + 1, column], [row + 1, column + 1], [row, column], [row + 1, column + 1], [row, column + 1]]
        for (const [r, c] of turned !== back ? square.reverse() : square) one(r, c)
      }
    }
  }
  sheet(0, false)
  if (thick) {
    sheet(thick, true)
    // Its rims, from one side to the other.
    const rim = (from, to, inward) => {
      const [a, b] = [from, to].map(([row, column]) => [at(row, column), normals[row * count + (column % count)]])
      const [c, d] = [a, b].map(([point, normal]) => point.clone().addScaledVector(normal, -thick))
      const out = DOWN.subVectors(b[0], a[0]).cross(ACROSS.subVectors(c, a[0])).normalize().clone()
      const turn = out.dot(ACROSS.subVectors(a[0], inward)) < 0
      if (turn) out.negate()
      const list = [a[0], b[0], d, a[0], d, c]
      for (const point of turn ? list.reverse() : list) put(point, out, 0, 0)
    }
    for (let column = 0; column < last; column++) {
      rim([0, column], [0, column + 1], at(1, column))
      rim([high - 1, column], [high - 1, column + 1], at(high - 2, column))
    }
    if (!closed) for (let row = 0; row < high - 1; row++) {
      rim([row, 0], [row + 1, 0], at(row, 1))
      rim([row, count - 1], [row + 1, count - 1], at(row, count - 2))
    }
  } else if (caps && closed) {
    for (const [row, inside] of [[0, 1], [high - 1, high - 2]]) {
      const middle = new THREE.Vector3()
      for (let column = 0; column < count; column++) middle.addScaledVector(at(row, column), 1 / count)
      const within = new THREE.Vector3()
      for (let column = 0; column < count; column++) within.addScaledVector(at(inside, column), 1 / count)
      const out = middle.clone().sub(within).normalize()
      for (let column = 0; column < count; column++) {
        const list = [middle, at(row, column), at(row, column + 1)]
        if (DOWN.subVectors(list[1], middle).cross(ACROSS.subVectors(list[2], middle)).dot(out) < 0) list.reverse()
        for (const point of list) put(point, out, 0, 0)
      }
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  built.userData.lengths = lengths
  return built
}

export function createBuilder({ edge: everyEdge = 0, made = {}, sway = false, mapped = false } = {}) {
  const parts = []
  const stack = [new THREE.Matrix4()]
  let born = ALWAYS

  const place = ({ at = [0, 0, 0], turn = 0, scale = 1 } = {}) => {
    const [rx, ry, rz] = Array.isArray(turn) ? turn : [0, turn, 0]
    const [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale]
    return new THREE.Matrix4().compose(position.set(at[0], at[1], at[2]), quaternion.setFromEuler(euler.set(rx, ry, rz, "YXZ")), scaling.set(sx, sy, sz))
  }

  // Any three.js geometry, placed, coloured and kept for the merge.
  function add(geometry, given = {}) {
    const options = { ...made, ...given }
    if (mapped && !geometry.attributes.uv) geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 2), 2))
    const set = place(options)
    const matrix = stack[stack.length - 1].clone().multiply(set)
    const built = geometry.index ? geometry.toNonIndexed() : geometry
    const count = built.attributes.position.count
    // What it is made of, as the numbers each of its points carries into the material.
    const surface = surfaceOf(options)
    if (surface.layer) {
      // Laid with others, it is measured where it stands in its group, at the group's own size.
      const by = surface.laid ? new THREE.Matrix4().makeScale(...new THREE.Vector3().setFromMatrixScale(stack[stack.length - 1]).toArray()).multiply(set) : matrix
      built.setAttribute("aUv", new THREE.BufferAttribute(patternOf(built, surface, { matrix: by, wrap: options.wrap, seed: parts.length + 1, grain: options.grain }), 2))
    } else built.setAttribute("aUv", new THREE.BufferAttribute(new Float32Array(count * 2), 2))
    const fill = (bytes, normalized) => {
      const array = new Uint32Array(count).fill(new Uint32Array(Uint8Array.from(bytes).buffer)[0])
      return new THREE.BufferAttribute(new Uint8Array(array.buffer), 4, normalized)
    }
    built.setAttribute("aSurf", fill([surface.layer, byte(surface.rough * 255), surface.metal < 0 ? byte(128 - surface.metal * 127) : byte(surface.metal * 127), byte(surface.bump * 64)], false))
    built.setAttribute("aTone", fill([byte(surface.dark * 100), byte(surface.light * 100), surface.colours + 4 * Math.round((options.through || 0) * 60), byte(surface.vary * 200)], false))
    colour.set(options.color || "#ffffff")
    if (surface.second) colour.set(surface.second)
    else colour.multiplyScalar(surface.share)
    built.setAttribute("aWith", fill([byte(Math.sqrt(colour.r) * 255), byte(Math.sqrt(colour.g) * 255), byte(Math.sqrt(colour.b) * 255), 0], true))
    // Colours are worked out on the shape as it was made, before it is placed: `paint(x, y, z)`
    // sees the shape's own coordinates, so a striped tower is striped wherever it stands.
    const colours = new Float32Array(count * 3)
    const points = built.attributes.position
    colour.set(options.color || "#ffffff")
    // (What grows brings the colour of each of its points: flora.js.)
    if (options.colours) colours.set(options.colours)
    else for (let index = 0; index < count; index++) {
      if (options.paint) colour.set(options.paint(points.getX(index), points.getY(index), points.getZ(index)))
      colours[index * 3] = colour.r
      colours[index * 3 + 1] = colour.g
      colours[index * 3 + 2] = colour.b
    }
    built.setAttribute("color", new THREE.BufferAttribute(colours, 3))
    if (sway) built.setAttribute("aSway", new THREE.BufferAttribute(Array.isArray(options.sways) ? new Float32Array(options.sways) : new Float32Array(count).fill(options.sways || 0), 1))
    built.applyMatrix4(matrix)
    // Mirrored (a scale below 0), its triangles would face inward: each is turned round, with all
    // that its corners carry.
    if (matrix.determinant() < 0) {
      for (const { array, itemSize } of Object.values(built.attributes)) {
        for (let corner = 0; corner < count; corner += 3) {
          for (let part = 0; part < itemSize; part++) {
            const [one, two] = [(corner + 1) * itemSize + part, (corner + 2) * itemSize + part]
            const held = array[one]
            array[one] = array[two]
            array[two] = held
          }
        }
      }
    }
    if (options.flat) built.computeVertexNormals()
    pivot.setFromMatrixPosition(matrix)
    const pivots = new Float32Array(count * 3)
    for (let index = 0; index < count * 3; index += 3) {
      pivots[index] = pivot.x
      pivots[index + 1] = pivot.y
      pivots[index + 2] = pivot.z
    }
    // When on the journey the part appears, and the point it grows from (style.js).
    built.setAttribute("aBorn", new THREE.BufferAttribute(new Float32Array(count).fill(born), 1))
    built.setAttribute("aPivot", new THREE.BufferAttribute(pivots, 3))
    // How much light it gives of its own: a lit window, a lantern, a sign, a screen (style.js).
    built.setAttribute("aGlow", new THREE.BufferAttribute(new Float32Array(count).fill(options.glow || 0), 1))
    if (!mapped) built.deleteAttribute("uv")
    parts.push(built)
  }

  const api = {
    // (A copy of it is what is placed: the same one may be set down again.)
    add: (geometry, options) => add(geometry.index ? geometry : geometry.clone(), options),

    // Something already built, as it is.
    keep(geometry) {
      parts.push(geometry)
    },

    // Everything built from here on appears at `t` on the home journey's timeline, growing from
    // its own origin. Leave it alone and things are simply there.
    at(t = ALWAYS) {
      born = t
    },

    // Whatever `make` builds is placed as one thing: a chair built once, set down ten times. A
    // scale of [-1, 1, 1] makes its mirror image, for the other side of what has two.
    group(options, make) {
      stack.push(stack[stack.length - 1].clone().multiply(place(options)))
      make()
      stack.pop()
    },

    box(w, h, d, options = {}) {
      const edge = options.edge ?? everyEdge
      add(edge > 0 ? edgedBox(w, h, d, edge) : new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), options)
    },

    // A stuffed thing: a cushion, a mattress, a bag of flour, a loaf. `puff` 0 is nearly a box
    // and 1 nearly a ball.
    cushion(w, h, d, options = {}) {
      const power = 2 / (2 + 6 * (1 - (options.puff ?? 0.4)))
      const built = new THREE.SphereGeometry(1, options.sides || 28, Math.round((options.sides || 28) / 2))
      const points = built.attributes.position
      const bend = (value) => Math.sign(value) * Math.abs(value) ** power
      for (let index = 0; index < points.count; index++) {
        const [x, y, z] = [points.getX(index), points.getY(index), points.getZ(index)]
        points.setXYZ(index, (bend(x) * w) / 2, (bend(y) * h) / 2 + h / 2, (bend(z) * d) / 2)
      }
      built.computeVertexNormals()
      add(built, options)
    },

    // An upright cylinder; give two radii for a taper, and `sides` for a post of few faces.
    cylinder(top, bottom, h, options = {}) {
      add(new THREE.CylinderGeometry(top, bottom, h, options.sides || 16).translate(0, h / 2, 0), { wrap: { u: Math.PI * (top + bottom), v: h }, ...options })
    },

    // A disc, a lid, a knob, a coin, a wheel: an upright cylinder whose rims are rounded by
    // `edge` metres.
    round(radius, h, options = {}) {
      const e = Math.min(options.edge ?? 0.004, radius * 0.45, h * 0.45)
      // A point just inside each rim keeps the flat faces flat to the light.
      const arc = [0, 1, 2, 3].map((step) => (step / 3) * (Math.PI / 2))
      const under = arc.map((turn) => [radius - e + e * Math.sin(turn), e - e * Math.cos(turn)])
      const over = arc.map((turn) => [radius - e + e * Math.cos(turn), h - e + e * Math.sin(turn)])
      api.lathe([[0.00001, 0], [radius - e * 1.2, 0], ...under, ...over, [radius - e * 1.2, h], [0.00001, h]], { sides: 40, ...options, edge: 0 })
    },

    cone(radius, h, options = {}) {
      add(new THREE.ConeGeometry(radius, h, options.sides || 12).translate(0, h / 2, 0), { wrap: { u: Math.PI * radius, v: h }, ...options })
    },

    // A ball, centred on its origin. `detail` 0 is a faceted stone, 2 a smooth globe.
    ball(radius, options = {}) {
      add(new THREE.IcosahedronGeometry(radius, options.detail ?? 1), options)
    },

    // A profile of [radius, height] points turned about the vertical: a vase, a lantern, a cup,
    // a column, a bell. `edge` eases its corners by so many metres: a turned part's, a bottle's
    // foot. A profile that ends where it began is a ring with walls. With `sides: 4` it is a
    // four-sided thing (see `roof`).
    lathe(given, options = {}) {
      const sides = options.sides || 24
      const profile = options.edge ? eased(given, options.edge) : given
      const built = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides)
      // Its own uv counts the profile's points: made to follow how long the profile runs.
      const runs = profile.map((_, index) => (index ? Math.hypot(profile[index][0] - profile[index - 1][0], profile[index][1] - profile[index - 1][1]) : 0))
      const total = runs.reduce((sum, run) => sum + run, 0) || 1
      let run = 0
      const share = runs.map((step) => (run += step) / total)
      const uv = built.attributes.uv
      for (let index = 0; index < uv.count; index++) uv.setY(index, share[index % profile.length])
      add(built, { wrap: { u: 2 * Math.PI * Math.max(...profile.map(([r]) => r)), v: total }, ...options })
    },

    // A flat outline of [x, z] points standing `h` high: a floor plan, a gable end, a letter.
    // `holes` are outlines cut out of it, `edge` rounds its rims.
    extrude(outline, h, options = {}) {
      const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))
      for (const hole of options.holes || []) shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))))
      const e = Math.min(options.edge || 0, h * 0.45)
      add(new THREE.ExtrudeGeometry(shape, e ? { depth: h - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2 } : { depth: h, bevelEnabled: false }).translate(0, 0, e).rotateX(-Math.PI / 2), options)
    },

    // A round section run along [x, y, z] points: a rail, a branch, a rope, a pipe. `radius` may be
    // a function of how far along it is (0 to 1), for what tapers or swells; `caps` closes its ends.
    tube(points, radius, options = {}) {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), Boolean(options.closed))
      const steps = options.steps || points.length * 8
      if (typeof radius !== "function" && !options.caps) {
        add(new THREE.TubeGeometry(curve, steps, radius, options.sides || 8, Boolean(options.closed)), { wrap: { u: curve.getLength(), v: 2 * Math.PI * radius, ends: true }, ...options })
        return
      }
      const { normals, binormals } = curve.computeFrenetFrames(steps, false)
      const sides = options.sides || 12
      const rows = normals.map((normal, step) => {
        const at = curve.getPointAt(step / steps)
        const r = typeof radius === "function" ? radius(step / steps) : radius
        return Array.from({ length: sides }, (_, side) => {
          const a = (side / sides) * Math.PI * 2
          return at.clone().addScaledVector(normal, Math.cos(a) * r).addScaledVector(binormals[step], Math.sin(a) * r).toArray()
        })
      })
      api.skin(rows, { closed: true, fine: 1, ...options })
    },

    // A surface through rows of [x, y, z] points, every row as many of them: a hull, a blade, a
    // petal, a saddle, the side of a bag. It runs smoothly from each point to the next.
    //   closed   each row is a ring (a bottle, an arm), and `caps: true` closes its two ends
    //   thick    metres: it has another side, that far behind the first (a shell, a shade, card)
    //   fine     how many steps from one point to the next (4), or [from row to row, along a row];
    //            1 keeps it to the points given
    //   flip     true to face the other way, where a sheet that is not a ring came out inside-out
    skin(rows, options = {}) {
      const built = skinned(rows, options)
      const [u, v] = built.userData.lengths
      add(built, { wrap: { u, v, ends: true }, ...options })
    },

    // A flat sheet lying on the ground, facing up: a floor, a rug, a tabletop's inlay.
    slab(w, d, options) {
      add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), options)
    },

    // A hipped roof on a w by d plan, `rise` high, whose slopes sweep in a curve and whose eaves
    // turn up by `flare` (0 for straight slopes): temple halls, pagodas, pavilions, tents.
    roof(w, d, rise, options = {}) {
      const flare = options.flare ?? 0.18
      const profile = []
      for (let step = 0; step <= 14; step++) {
        const t = step / 14
        profile.push([Math.max(0.001, 1 - t), rise * t ** 1.7 + flare * rise * (1 - t) ** 6])
      }
      // Four sides turned about the vertical make a pyramid whose corners lie on the axes: turned
      // an eighth of a circle and stretched, its edges lie along the plan's.
      const built = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 4).rotateY(Math.PI / 4).scale(w / Math.SQRT2, 1, d / Math.SQRT2)
      add(built, { flat: true, ...options })
    },

    // A wall from one [x, z] to another, with holes left for doors and windows:
    //   openings: [{ at: metres from the start, width, sill: 0 for a door, head }]
    // `paint(x, y, z)` sees the wall's own measure: x along it from the start, y up from its base.
    wall(from, to, height, options = {}) {
      const { thick = 0.2, openings = [] } = options
      const length = Math.hypot(to[0] - from[0], to[1] - from[1])
      const turn = -Math.atan2(to[1] - from[1], to[0] - from[0])
      api.group({ at: [from[0], options.base || 0, from[1]], turn }, () => {
        const piece = (start, end, bottom, top) => {
          if (end - start > 0.001 && top - bottom > 0.001) add(new THREE.BoxGeometry(end - start, top - bottom, thick).translate((start + end) / 2, (bottom + top) / 2, 0), { ...options, at: undefined, turn: undefined, scale: undefined })
        }
        let along = 0
        for (const { at, width, sill = 0, head = height } of [...openings].sort((a, b) => a.at - b.at)) {
          piece(along, at, 0, height)
          piece(at, at + width, 0, sill)
          piece(at, at + width, head, height)
          along = at + width
        }
        piece(along, length, 0, height)
      })
    },

    // How many vertices have been built: a test can hold the figure.
    get vertices() {
      return parts.reduce((sum, part) => sum + part.attributes.position.count, 0)
    },

    // The one geometry, or nothing where nothing was built.
    geometry() {
      if (!parts.length) return null
      const merged = mergeGeometries(parts, false)
      merged.computeBoundingSphere()
      return merged
    },
  }
  return api
}

// A seeded random: the same world on every load, so that a test can hold its size and a note
// pinned to a tree is still pinned to it tomorrow.
export function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
