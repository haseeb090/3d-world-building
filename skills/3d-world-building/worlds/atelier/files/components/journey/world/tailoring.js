// How the coat is made: its pieces read from cut.data.js, drawn out as cloth, and when each of
// them leaves the table, closes round the form and is sewn. Coat.js puts it on the page.
//
// Every piece is one sheet with four shapes: flat on the table, a third and two thirds of the way
// there, and as it is worn. A point goes from the first to the last by the one curve through all
// four, so the cloth bends and does not stretch. Where two pieces meet they share their points: on
// the form there is no gap between them, and flat they are the pattern the coat was cut from. The
// two fronts have a fifth shape and a sixth, for the second page: thrown open, half way and all the
// way. (The belt's loops have them too: lying down with no belt in them, and gone with the front.)
//
// Three.js is used only for geometry, so the tests load this in Node.
import * as THREE from "three"
import { unzlibSync } from "three/examples/jsm/libs/fflate.module.js"
import { CUT } from "./cut.data.js"
import { CUSHION, FORM, TABLE } from "./world.js"

export const THICK = 0.0026 // the cloth
const FAR = 0.06 // metres from an edge past which nothing asks how far it is
const NEVER = 99
const { RE, RG, R1, R2, JN } = CUT.breaks
const ROUND = CUT.grids.find(({ name }) => name === "collar").cols - 1 // squares along the collar

// ---------------------------------------------------------------- the pieces, read
// Undoes what the program did: each number was kept as its difference from what the ones before
// it, along the row and in the row below, say it ought to be.
function unpack() {
  const bytes = unzlibSync(Uint8Array.from(atob(CUT.data), (letter) => letter.charCodeAt(0)))
  const high = bytes.length / 2
  let at = 0
  const take = (rows, cols, step) => {
    const whole = new Int32Array(rows * cols)
    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++, at++) {
        const z = bytes[at] | (bytes[high + at] << 8)
        const told = row && col ? whole[i - 1] + whole[i - cols] - whole[i - cols - 1] : col ? whole[i - 1] : row ? whole[i - cols] : 0
        whole[i] = told + ((z >>> 1) ^ -(z & 1))
      }
    }
    return Float32Array.from(whole, (value) => value * step)
  }
  const found = {}
  for (const { name, rows, cols, keys, same } of CUT.grids) {
    const three = (up, across, step) => [take(up, across, step), take(up, across, step), take(up, across, step)]
    const worn = three(rows, cols, 1e-4)
    const twin = same && found[`${name.slice(0, -1)}R`].flat
    const flat = twin ? [twin[0].map((value) => -value), twin[1]] : [take(rows, cols, 1e-4), take(rows, cols, 1e-4)]
    found[name] = { worn, flat, one: three(...keys, 5e-4), two: three(...keys, 5e-4), sees: [take(rows, cols, 1 / 63), take(rows, cols, 1 / 63)] }
  }
  for (const { name, kind, open, lit } of CUT.grids) {
    if (open) {
      const three = () => [take(...open, 2e-4), take(...open, 2e-4), take(...open, 2e-4)]
      const half = (name.endsWith("R") || kind === "loop") && three()
      const all = three()
      Object.assign(found[name], { half: half || all.map((axis) => axis.map((value) => value / 2)), open: all })
    }
    if (lit) found[name].lit = [take(...lit, 1 / 63), take(...lit, 1 / 63)]
  }
  found.form = [take(...CUT.form, 1 / 31), take(...CUT.form, 1 / 31)]
  return found
}

// A grid read at more points (or fewer), along the smooth curves through those it has.
export function finer(list, rows, cols, up, across) {
  const steps = (count, into) => Array.from({ length: into }, (_, step) => {
    const at = into > 1 ? (step / (into - 1)) * (count - 1) : 0
    const from = Math.min(Math.floor(at), Math.max(count - 2, 0))
    const x = at - from
    return [from, [((2 - x) * x - 1) * x * 0.5, ((3 * x - 5) * x * x + 2) * 0.5, ((4 - 3 * x) * x + 1) * x * 0.5, (x - 1) * x * x * 0.5]]
  })
  // One past either end, the curve goes on straight.
  const read = (get, count, [from, w]) => {
    const [b, c] = [get(from), get(Math.min(from + 1, count - 1))]
    return w[0] * (from > 0 ? get(from - 1) : 2 * b - c) + w[1] * b + w[2] * c + w[3] * (from + 2 < count ? get(from + 2) : 2 * c - b)
  }
  const [alongUp, alongAcross] = [steps(rows, up), steps(cols, across)]
  const half = new Float32Array(rows * across)
  for (let row = 0; row < rows; row++) for (let i = 0; i < across; i++) half[row * across + i] = read((col) => list[row * cols + col], cols, alongAcross[i])
  const out = new Float32Array(up * across)
  for (let i = 0; i < up; i++) for (let col = 0; col < across; col++) out[i * across + col] = read((row) => half[row * across + col], rows, alongUp[i])
  return out
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a) => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

// Which way each point of a sheet faces, from the points round it. Where a row has drawn in to one
// point it faces as the rows beyond do.
export function facing([x, y, z], rows, cols, out) {
  const normal = new Float32Array(rows * cols * 3)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const at = row * cols + col
      const [before, after] = [col ? 1 : 0, col < cols - 1 ? 1 : 0]
      let [nx, ny, nz, long] = [0, 0, 1, 0]
      for (let reach = 1; reach < 6 && long < 1e-9; reach++) {
        const [low, high] = [Math.max(row - reach, 0) * cols + col, Math.min(row + reach, rows - 1) * cols + col]
        let across = at
        if (Math.abs(x[at + after] - x[at - before]) + Math.abs(y[at + after] - y[at - before]) + Math.abs(z[at + after] - z[at - before]) < 1e-5) across = row < rows / 2 ? high : low
        const [ax, ay, az] = [x[across + after] - x[across - before], y[across + after] - y[across - before], z[across + after] - z[across - before]]
        const [bx, by, bz] = [x[high] - x[low], y[high] - y[low], z[high] - z[low]]
        nx = ay * bz - az * by
        ny = az * bx - ax * bz
        nz = ax * by - ay * bx
        long = Math.hypot(nx, ny, nz)
      }
      long = out / (long || 1)
      normal[at * 3] = nx * long
      normal[at * 3 + 1] = ny * long
      normal[at * 3 + 2] = nz * long
    }
  }
  return normal
}

// ---------------------------------------------------------------- what is sewn, and when
// Each line of stitches: the grid and the side it runs along (l and r run up, b and t across), from
// which point to which, how far in from the edge, and when in the ride the needle passes its two
// ends. A line is sewn on one of the two pieces a seam joins.
const pair = (lines) => ["R", "L"].flatMap((side, second) => lines.map(([grid, ...rest]) => [grid + side, ...rest.slice(0, -2), rest.at(-2) + second * 0.04, rest.at(-1) + second * 0.04]))
const SEAM = 0.0052
const EDGE = 0.0075
export const SEWN = [
  // The armholes and the shoulders first, then the long seams from the top to the hem, and the edges.
  ...pair([
    ["back", "l", R1 + 2 * R2, R1 + R2, SEAM, 2.08, 2.2],
    ["front", "r", R1, R1 + R2, SEAM, 2.14, 2.3],
    ["back", "l", R1 + R2, R1, SEAM, 2.2, 2.36],
    ["frontside", "t", 0, 14, SEAM, 2.24, 2.36],
    ["backside", "t", 0, 14, SEAM, 2.24, 2.36],
    ["front", "r", R1, 0, SEAM, 2.34, 2.92],
    ["back", "l", R1, 0, SEAM, 2.36, 2.92],
    ["frontside", "r", 74, 0, SEAM, 2.38, 2.94],
    ["top", "r", 46, 0, SEAM, 2.32, 2.76],
    ["lapel", "r", 2, 28, EDGE, 2.4, 2.72],
    ["lapel", "t", 13, JN / 2, EDGE, 2.72, 2.78],
    ["front", "l", RE, 0, EDGE, 2.42, 2.94],
    ["cuff", "t", 0, 56, EDGE, 2.48, 2.9],
    ["cuff", "b", 0, 56, EDGE, 2.48, 2.9],
    ["flap", "l", 9, 0, EDGE, 2.56, 2.64],
    ["flap", "b", 0, 14, EDGE, 2.64, 2.78],
    ["flap", "r", 0, 9, EDGE, 2.78, 2.86],
  ]),
  ["backR", "r", 102, 0, SEAM, 2.2, 2.86],
  ["collar", "l", 0, 13, EDGE, 2.44, 2.5],
  ["collar", "t", 0, ROUND, EDGE, 2.5, 2.78],
  ["collar", "r", 13, 0, EDGE, 2.78, 2.84],
  // The belt came sewn.
  ["belt", "t", 0, 158, EDGE, 0, 0],
  ["belt", "b", 0, 158, EDGE, 0, 0],
]
// Where the needle goes is worth watching on these, the first ones most.
const NEEDLES = ["frontR r", "frontL r", "lapelR r", "lapelL r", "frontR l", "collar t", "collar l", "collar r", "topL r", "topR r", "flapR b", "flapL b", "cuffR t", "cuffL t", "backR r", "frontsideR r", "frontsideL r", "backL l", "backR l"]

// Edges with nothing beyond them on the form that still are not free: the neck, which is inside the
// collar, the lapel's half of the seam to it, and where a flap is set into the coat.
const HIDDEN = { front: ["l", RG, 88], back: ["t", 0, 9], lapel: ["t", 0, JN / 2], collar: ["b", 0, ROUND], flap: ["t", 0, 14] }

// ---------------------------------------------------------------- the cloth
// What shows both its faces is wool on both; the rest is lined.
const UNLINED = new Set(["lapel", "collar", "belt", "loop"])
export const PIECES = Object.keys(CUT.pieces)
const kindOf = (name) => name.replace(/[LR]$/, "")
// A number of its own for each pair of pieces: how it happens to lie on the table and wave in the air.
export const looseness = (piece) => 0.4 + 0.37 * (PIECES.indexOf(piece.replace(/L$/, "R")) % 7)

// Everything the coat is drawn from. `fine` 2 has three points between every two of the pattern's
// four corners, 1 only the pattern's own.
export function sew({ fine = 2 } = {}) {
  const read = unpack()
  // Every grid, read finer.
  const grids = CUT.grids.map((grid, index) => {
    const { name, rows, cols, keys, out } = grid
    const [up, across] = [(rows - 1) * fine + 1, (cols - 1) * fine + 1]
    const { worn, flat, one, two, sees } = read[name]
    const sheet = (list) => list.map((axis) => finer(axis, rows, cols, up, across))
    const between = (list) => list.map((axis) => finer(axis, ...keys, up, across))
    const made = { ...grid, index, kind: grid.kind, up, across, coarse: worn, worn: sheet(worn), flat: sheet(flat), one: between(one), two: between(two), sees: sheet(sees) }
    const area = (a, b) => made.flat[0][a] * made.flat[1][b] - made.flat[1][a] * made.flat[0][b]
    let hand = 0
    for (let row = 0; row < up - 1; row++) for (let col = 0; col < across - 1; col++) {
      const [a, b, c] = [row * across + col, row * across + col + 1, (row + 1) * across + col]
      hand += area(a, b) + area(b, c) + area(c, a)
    }
    made.up3 = Math.sign(hand) * out // whether its outside faces up on the table: 1, or -1 for a lapel
    made.wornN = facing(made.worn, up, across, out)
    made.oneN = facing(made.one, up, across, out)
    made.twoN = facing(made.two, up, across, out)
    if (grid.open) made.opens = Object.fromEntries(["half", "open"].map((shape) => [shape, read[name][shape].map((axis) => finer(axis, ...grid.open, up, across))]))
    made.lit = grid.lit ? read[name].lit.map((axis) => finer(axis, ...grid.lit, up, across)) : made.sees
    return made
  })
  const byName = Object.fromEntries(grids.map((grid) => [grid.name, grid]))

  // The four sides of a grid, as runs of points: from the first row up (l, r) or column across (b, t).
  const sideOf = (grid, side) => {
    const long = side === "l" || side === "r"
    const count = long ? grid.up : grid.across
    const [start, step] = side === "l" ? [0, grid.across] : side === "r" ? [grid.across - 1, grid.across] : side === "b" ? [0, 1] : [(grid.up - 1) * grid.across, 1]
    const into = side === "l" ? 1 : side === "r" ? -1 : side === "b" ? grid.across : -grid.across
    return { count, at: (i) => start + i * step, into, coarse: (count - 1) / fine }
  }

  // Seams: wherever two sides have the same two points of the pattern one after the other, they are
  // one line on the coat. What lies between is made the same for both, and so is the way it faces.
  const meets = new Map()
  for (const grid of grids) {
    grid.sides = {}
    for (const side of ["l", "r", "b", "t"]) {
      const run = sideOf(grid, side)
      grid.sides[side] = { ...run, kinds: new Array(run.coarse).fill("free") }
      const [first, last] = [...(HIDDEN[grid.kind]?.[0] === side ? HIDDEN[grid.kind].slice(1) : [0, 0])]
      grid.sides[side].kinds.fill("sewn", first, last)
      const key = (i) => {
        const at = side === "l" || side === "r" ? i * grid.cols + (side === "r" ? grid.cols - 1 : 0) : (side === "t" ? (grid.rows - 1) * grid.cols : 0) + i
        return grid.coarse.map((axis) => Math.round(axis[at] * 1e4)).join()
      }
      for (let i = 0; i < run.coarse; i++) {
        const [a, b] = [key(i), key(i + 1)]
        if (a === b) continue
        const name = a < b ? `${a} ${b}` : `${b} ${a}`
        if (!meets.has(name)) meets.set(name, [])
        meets.get(name).push({ grid, side, i, back: a > b })
      }
    }
  }
  for (const list of meets.values()) {
    if (list.length < 2) continue
    const joined = list.every(({ grid }) => grid.piece === list[0].grid.piece)
    for (const { grid, side, i } of list) grid.sides[side].kinds[i] = joined ? "one" : "sewn"
    for (let step = 0; step <= fine; step++) {
      const spots = list.map(({ grid, side, i, back }) => [grid, grid.sides[side].at(i * fine + (back ? fine - step : step))])
      // (A front and its lapel are one piece of cloth, and meet in every shape on the way too.)
      for (const shape of joined ? ["worn", "one", "two"] : ["worn"]) for (let axis = 0; axis < 3; axis++) {
        const middle = spots.reduce((sum, [grid, at]) => sum + grid[shape][axis][at], 0) / spots.length
        for (const [grid, at] of spots) grid[shape][axis][at] = middle
      }
      // (Laid open, the lapel's outside is the other face of the cloth.)
      if (joined) for (const normals of ["oneN", "twoN"]) {
        const middle = unit([0, 1, 2].map((axis) => spots.reduce((sum, [grid, at]) => sum + grid.up3 * grid[normals][at * 3 + axis], 0)))
        for (const [grid, at] of spots) grid[normals].set(middle.map((value) => value * grid.up3), at * 3)
      }
      const normals = spots.map(([grid, at]) => [...grid.wornN.subarray(at * 3, at * 3 + 3)])
      // Flat cloth runs on over a seam; the head of a sleeve stands up from it.
      if (!joined && normals.every((normal) => dot(normal, normals[0]) > 0.6)) {
        const middle = unit(normals.reduce((sum, normal) => sum.map((value, axis) => value + normal[axis]), [0, 0, 0]))
        for (const [grid, at] of spots) grid.wornN.set(middle, at * 3)
      }
    }
  }

  // Thrown open: how far the fronts have gone from where they are worn. The seam and the fold between
  // two that open stay closed; at every other the cloth has not moved.
  for (const grid of grids) {
    grid.half = grid.open = grid.worn
    if (grid.opens) for (const shape of ["half", "open"]) grid[shape] = grid.worn.map((axis, i) => axis.map((value, at) => value + grid.opens[shape][i][at]))
  }
  for (const list of meets.values()) {
    if (list.length < 2 || !list.every(({ grid }) => grid.opens)) continue
    for (let step = 0; step <= fine; step++) {
      const spots = list.map(({ grid, side, i, back }) => [grid, grid.sides[side].at(i * fine + (back ? fine - step : step))])
      for (const shape of ["half", "open"]) for (let axis = 0; axis < 3; axis++) {
        const middle = spots.reduce((sum, [grid, at]) => sum + grid[shape][axis][at], 0) / spots.length
        for (const [grid, at] of spots) grid[shape][axis][at] = middle
      }
    }
  }
  for (const grid of grids) for (const shape of ["half", "open"]) grid[`${shape}N`] = grid.opens ? facing(grid[shape], grid.up, grid.across, grid.out) : grid.wornN

  // How far along each side a point is, on the flat piece. (What is never sewn lies past the end of its
  // own side's line, so that what lies between the two is not sewn either.)
  const edged = new Set(SEWN.filter((line) => line[4] === EDGE).map(([name, side]) => `${name} ${side}`))
  for (const grid of grids) {
    for (const [name, side] of Object.entries(grid.sides)) {
      side.run = new Float32Array(side.count)
      for (let i = 1; i < side.count; i++) side.run[i] = side.run[i - 1] + Math.hypot(grid.flat[0][side.at(i)] - grid.flat[0][side.at(i - 1)], grid.flat[1][side.at(i)] - grid.flat[1][side.at(i - 1)])
      side.sewn = new Float32Array(side.count).fill(edged.has(`${grid.name} ${name}`) ? -NEVER - 10 : NEVER)
    }
  }
  const lines = []
  for (const [name, sideName, first, last, off, from, to] of SEWN) {
    const grid = byName[name]
    const side = grid.sides[sideName]
    const [a, b] = [first * fine, last * fine]
    const way = Math.sign(b - a)
    const length = Math.abs(side.run[b] - side.run[a])
    const points = []
    for (let i = a; i !== b + way; i += way) {
      const share = Math.abs(side.run[i] - side.run[a]) / length
      // (A line further in, along an edge, is marked by its time being kept below nothing.)
      const when = from + (to - from) * share
      side.sewn[i] = off === EDGE ? -when - 10 : Math.min(Math.abs(side.sewn[i]), when)
      // The line itself, `off` in from the edge.
      const at = side.at(i)
      const [p, q] = [at, at + side.into].map((spot) => grid.worn.map((axis) => axis[spot]))
      const across = Math.hypot(...minus(q, p)) || 1
      const n = [...grid.wornN.subarray(at * 3, at * 3 + 3)]
      points.push({ share, at: p.map((value, axis) => value + ((q[axis] - value) * off) / across + (n[axis] * THICK) / 2), n })
    }
    if (to > from) lines.push({ name: `${name} ${sideName}`, from, to, points, length, needle: NEEDLES.includes(`${name} ${sideName}`) })
  }

  // How far each point is from each side that is an edge of the cloth, across the flat piece.
  const edgesOf = (grid) => {
    const [u, v] = grid.flat
    const edge = new Float32Array(grid.up * grid.across * 4).fill(FAR)
    Object.entries(grid.sides).forEach(([name, side], which) => {
      const upright = name === "l" || name === "r"
      for (let row = 0; row < grid.up; row++) {
        for (let col = 0; col < grid.across; col++) {
          const here = row * grid.across + col
          const i0 = upright ? row : col
          let least = FAR
          const beside = side.at(i0)
          if (Math.hypot(u[here] - u[beside], v[here] - v[beside]) > FAR) continue
          for (let i = Math.max(0, i0 - 7 * fine); i < Math.min(side.count - 1, i0 + 7 * fine); i++) {
            if (side.kinds[Math.floor(i / fine)] === "one") continue
            const [a, b] = [side.at(i), side.at(i + 1)]
            const [x, y] = [u[b] - u[a], v[b] - v[a]]
            const long = x * x + y * y
            const along = long > 0 ? Math.min(1, Math.max(0, ((u[here] - u[a]) * x + (v[here] - v[a]) * y) / long)) : 0
            least = Math.min(least, Math.hypot(u[here] - u[a] - along * x, v[here] - v[a] - along * y))
          }
          edge[here * 4 + which] = least
        }
      }
    })
    return edge
  }

  // ---- drawn out: the outside, the inside, and the edge between them
  const insideOf = (grid) => (grid.opens ? grid.up * grid.across : grid.rows * grid.cols)
  const total = grids.reduce((sum, grid) => sum + grid.up * grid.across + insideOf(grid) + 10 * (grid.up + grid.across), 0)
  const list = { position: new Float32Array(total * 3), normal: new Int16Array(total * 4), aFlat: new Float32Array(total * 3), aFlatN: new Int16Array(total * 4), aOne: new Float32Array(total * 3), aTwo: new Float32Array(total * 3), aMidN: new Int16Array(total * 4), aHalf: new Float32Array(total * 3), aHalfN: new Int16Array(total * 4), aOpen: new Float32Array(total * 3), aOpenN: new Int16Array(total * 4), aEdge: new Float32Array(total * 4), aSeam: new Float32Array(total * 4), aTag: new Float32Array(total * 4) }
  const index = []
  const shadow = []
  let count = 0
  const HALF = THICK / 2
  const SHAPES = [["worn", "wornN", "position"], ["flat", null, "aFlat"], ["one", "oneN", "aOne"], ["two", "twoN", "aTwo"], ["half", "halfN", "aHalf"], ["open", "openN", "aOpen"]]
  const ways = new Float32Array(18)
  // One point of the cloth in all of its shapes. `rise` -1 to 1: from the inside of the cloth to its
  // outside. `out`: how far past its own edge it stands, `edge` saying which way that is in each shape.
  const vertex = (grid, at, rise, out, bulge, layer, edge) => {
    const three = count * 3
    const four = count * 4
    // (A lapel begins at a point, and is as thick as nothing there.)
    const half = HALF * (grid.kind === "lapel" && at % grid.across ? Math.min(1, Math.floor(at / grid.across) / (2 * fine)) : 1)
    SHAPES.forEach(([shape, normals, name], which) => {
      const sheet = grid[shape]
      const e = edge && edge[shape]
      const past = e ? half * out * (which === 0 || which > 3 ? bulge : which === 1 ? 0.7 : 1) : 0
      const n = normals ? grid[normals] : null
      let long = 0
      for (let axis = 0; axis < 3; axis++) {
        const up = n ? n[at * 3 + axis] : axis === 2 ? grid.up3 : 0
        list[name][three + axis] = (sheet[axis] ? sheet[axis][at] : 0) + up * half * rise + (e ? e[axis] * past : 0)
        const faces = e ? up * rise + e[axis] * out : up * Math.sign(rise)
        ways[which * 3 + axis] = faces
        long += faces * faces
      }
      long = Math.sqrt(long) || 1
      for (let axis = 0; axis < 3; axis++) ways[which * 3 + axis] /= long
    })
    // As worn, and thrown open, it is kept in the piece's own frame.
    const { back, to } = grid
    for (const [array, start, less] of [[list.position, three, true], [list.aHalf, three, true], [list.aOpen, three, true], [ways, 0, false], [ways, 12, false], [ways, 15, false]]) {
      const [x, y, z] = [array[start] - (less ? to[0] : 0), array[start + 1] - (less ? to[1] : 0), array[start + 2] - (less ? to[2] : 0)]
      for (let axis = 0; axis < 3; axis++) array[start + axis] = back[axis] * x + back[axis + 3] * y + back[axis + 6] * z
    }
    for (let axis = 0; axis < 3; axis++) {
      list.aHalf[three + axis] -= list.position[three + axis]
      list.aOpen[three + axis] -= list.position[three + axis]
    }
    const middle = Math.hypot(ways[6] + ways[9], ways[7] + ways[10], ways[8] + ways[11]) || 1
    for (let axis = 0; axis < 3; axis++) {
      list.normal[four + axis] = ways[axis] * 32767
      list.aFlatN[four + axis] = ways[3 + axis] * 32767
      list.aMidN[four + axis] = ((ways[6 + axis] + ways[9 + axis]) / middle) * 32767
      list.aHalfN[four + axis] = ways[12 + axis] * 32767
      list.aOpenN[four + axis] = ways[15 + axis] * 32767
    }
    for (let side = 0; side < 4; side++) list.aEdge[four + side] = edge ? (side === edge.which ? 0 : FAR) : grid.edge[at * 4 + side]
    grid.seam(at, list.aSeam, four)
    list.aTag[four] = PIECES.indexOf(grid.piece)
    list.aTag[four + 1] = grid.late(at)
    list.aTag[four + 2] = (layer === 1 && UNLINED.has(grid.kind) ? 0 : layer) + (grid.kind === "lapel" ? 8 : 0)
    const from = rise < 0 && !edge ? 1 : 0
    list.aTag[four + 3] = clamp(grid.sees[from][at])
    list.aOpenN[four + 3] = clamp(grid.lit[from][at]) * 32767
    return count++
  }

  const turned = new THREE.Matrix3()
  for (const grid of grids) {
    const { up, across, sides } = grid
    const { turn, to } = CUT.pieces[grid.piece]
    grid.to = to
    grid.back = turned.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(...turn).invert())).toArray()
    grid.edge = edgesOf(grid)
    grid.seam = (at, into, from) => {
      const [row, col] = [Math.floor(at / across), at % across]
      const x = grid.edge[at * 4] <= grid.edge[at * 4 + 1] ? sides.l : sides.r
      const y = grid.edge[at * 4 + 2] <= grid.edge[at * 4 + 3] ? sides.b : sides.t
      into[from] = x.run[row]
      into[from + 1] = y.run[col]
      into[from + 2] = x.sewn[row]
      into[from + 3] = y.sewn[col]
    }
    // It bends from its middle out: how late each point is to it. (A front and its lapel are one piece
    // of cloth, and bend as one.)
    const off = ([u, v], at) => Math.abs(u[at]) + 0.35 * Math.abs(v[at])
    const farthest = Math.max(...grids.filter(({ piece }) => piece === grid.piece).map(({ flat }) => flat[0].reduce((far, _, at) => Math.max(far, off(flat, at)), 0)))
    grid.late = (at) => off(grid.flat, at) / farthest

    // Its two faces. A grid that runs the other way round is turned to face out.
    const other = grid.out < 0
    const face = (rise, step, into) => {
      const first = count
      const [r, c] = [(up - 1) / step + 1, (across - 1) / step + 1]
      for (let row = 0; row < r; row++) for (let col = 0; col < c; col++) vertex(grid, row * step * across + col * step, rise, 0, 0, rise > 0 ? 0 : 1)
      const squares = (every, list) => {
        for (let row = 0; row < r - 1; row += every) for (let col = 0; col < c - 1; col += every) {
          const [a, b, d, e] = [first + row * c + col, first + row * c + col + every, first + (row + every) * c + col, first + (row + every) * c + col + every]
          if (other === rise > 0) list.push(a, e, b, a, d, e)
          else list.push(a, b, e, a, e, d)
        }
      }
      squares(1, into)
      if (rise > 0) squares(step === 1 ? fine : 1, shadow)
    }
    face(1, 1, index)
    face(-1, grid.opens ? 1 : fine, index) // (finer where the inside will be seen)

    // The edge, all round: a half round where it is free, and drawn in to nothing at a seam.
    Object.entries(sides).forEach(([, side], which) => {
      let before = null
      for (let i = 0; i < side.count; i++) {
        const kind = side.kinds[Math.min(Math.floor(i / fine), side.coarse - 1)]
        const last = side.kinds[Math.max(Math.floor((i - 1) / fine), 0)]
        if (kind === "one" && (last === "one" || i % fine)) {
          before = null
          continue
        }
        const at = side.at(i)
        const [prev, next] = [side.at(Math.max(i - 1, 0)), side.at(Math.min(i + 1, side.count - 1))]
        const out = (sheet, normals) => {
          const point = (spot) => [0, 1, 2].map((axis) => (sheet[axis] ? sheet[axis][spot] : 0))
          const n = normals ? [normals[at * 3], normals[at * 3 + 1], normals[at * 3 + 2]] : [0, 0, 1]
          const along = minus(point(next), point(prev))
          const beyond = minus(point(at), point(at + side.into))
          if (Math.hypot(...along) < 1e-7) return unit(beyond)
          const e = unit(cross(n, along))
          return dot(e, beyond) < 0 ? e.map((value) => -value) : e
        }
        const edge = { which, worn: out(grid.worn, grid.wornN), flat: out(grid.flat), one: out(grid.one, grid.oneN), two: out(grid.two, grid.twoN) }
        for (const shape of ["half", "open"]) edge[shape] = grid.opens ? out(grid[shape], grid[`${shape}N`]) : edge.worn
        const free = kind === "free" && last === "free" ? 1 : 0
        const ring = count
        for (const rise of [1, 0.5, 0, -0.5, -1]) vertex(grid, at, rise, Math.sqrt(1 - rise * rise), free, 2, edge)
        if (before !== null) {
          for (let k = 0; k < 4; k++) {
            const [a, b, c, d] = [before + k, before + k + 1, ring + k, ring + k + 1]
            const flat = (spot) => [0, 1, 2].map((axis) => list.aFlat[spot * 3 + axis])
            const outward = dot(cross(minus(flat(b), flat(a)), minus(flat(d), flat(a))), [0, 1, 2].map((axis) => list.aFlatN[b * 4 + axis])) > 0
            if (outward) index.push(a, b, d, a, d, c)
            else index.push(a, d, b, a, c, d)
          }
        }
        before = kind === "one" ? null : ring
      }
    })
  }
  for (const [name, array] of Object.entries(list)) list[name] = array.subarray(0, (array.length / total) * count)
  lines.sort((a, b) => NEEDLES.indexOf(a.name) - NEEDLES.indexOf(b.name))
  return { grids: byName, form: read.form, count, index, shadow, lines, ...list }
}

// ---------------------------------------------------------------- the table, the air, the form
// Where the middle of each piece lies on the table: metres from the middle of the cloth, right and
// toward the visitor. The coat is cut double, as cloth is: each right-hand piece lies on its
// left-hand twin, which is face down, lining to lining. Left to right the half coat lies unrolled from
// the middle of its back to its front edge, and the sleeve after it.
const LAY = {
  back: [-0.744, -0.128], backside: [-0.44, -0.025], frontside: [0, -0.019], front: [0.39, -0.116],
  top: [0.763, -0.448], under: [0.763, 0.135], collar: [-0.166, -0.655],
  cuff: [-0.671, 0.588], flap: [-0.324, 0.572], loop: [-0.196, 0.572], belt: [-0.036, 0.711],
}
// Where each waits, off the form (metres right, up and toward the visitor for the left half of the
// coat; mirrored for the other), how far it is turned from its place, how far it is bent, and when: off
// the table from, waiting by; and closing from, closed by.
const FLIGHT = {
  back: { wait: [0.1, 0.05, -0.36], turn: 0.12, bend: 0.62, rise: [0.66, 1.24], close: [1.46, 1.74] },
  backside: { wait: [0.36, 0.01, -0.24], turn: 0.12, bend: 0.6, rise: [0.6, 1.2], close: [1.52, 1.8] },
  frontside: { wait: [0.4, 0.01, 0.16], turn: 0.05, bend: 0.62, rise: [0.55, 1.18], close: [1.58, 1.86] },
  front: { wait: [0.2, 0.02, 0.42], turn: 0.42, bend: 0.66, rise: [0.5, 1.16], close: [1.64, 1.92] },
  under: { wait: [0.33, 0.05, -0.02], turn: 0.1, bend: 0.7, rise: [0.7, 1.26], close: [1.68, 1.94] },
  top: { wait: [0.56, 0.1, 0.02], turn: 0.1, bend: 0.66, rise: [0.62, 1.22], close: [1.72, 1.98] },
  cuff: { wait: [0.56, -0.12, 0.1], turn: 0.2, bend: 0.6, rise: [0.76, 1.3], close: [1.8, 2.04] },
  collar: { wait: [0, 0.3, -0.04], turn: 0, bend: 0.62, rise: [0.72, 1.28], close: [2.12, 2.4] },
  flap: { wait: [0.66, -0.27, 0.12], turn: 0.1, bend: 0.8, rise: [0.8, 1.32], close: [2.3, 2.5] },
  loop: { wait: [0.3, 0, 0.1], turn: 0, bend: 0.8, rise: [0.82, 1.32], close: [1.84, 2.04] },
  belt: { wait: [0, 0.02, -0.3], turn: 0, bend: 0.62, rise: [2.96, 3.16], close: [3.16, 3.4] },
}
const TWIN = 0.1 // how much later the left-hand one of a pair gets up
// The lapels turn over as the fronts come home.
export const ROLL = [1.8, 2.02]
export const EVERYTHING_ON = 3.4

const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => x * x * (3 - 2 * x)
const share = (t, [from, to]) => clamp((t - from) / (to - from))
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
const UP = new THREE.Vector3(0, 1, 0)
const OVER = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI)
const STANDS = new THREE.Quaternion().setFromAxisAngle(UP, FORM.turn)

// The three places of every piece, worked out once.
const PLACES = Object.fromEntries(PIECES.map((piece) => {
  const kind = kindOf(piece)
  const side = piece.endsWith("L") ? 1 : piece.endsWith("R") ? -1 : 0
  const { turn, to } = CUT.pieces[piece]
  const { wait, turn: opened } = FLIGHT[kind]
  const lies = { at: new THREE.Vector3(TABLE.lay[0] + LAY[kind][0] + (side > 0 ? 0.0035 : 0), TABLE.top + 0.0004 + THICK * (side < 0 ? 1.55 : 0.5), TABLE.lay[1] + LAY[kind][1] + (side > 0 ? 0.0045 : 0)), turn: side > 0 ? FLAT.clone().multiply(OVER) : FLAT.clone() }
  const worn = { at: new THREE.Vector3(...to).applyQuaternion(STANDS).add(new THREE.Vector3(...FORM.at)), turn: STANDS.clone().multiply(new THREE.Quaternion(...turn)) }
  const waits = {
    at: new THREE.Vector3(to[0] + (side || 0) * wait[0], to[1] + wait[1], to[2] + wait[2]).applyQuaternion(STANDS).add(new THREE.Vector3(...FORM.at)),
    turn: STANDS.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, (side || 0) * opened)).multiply(new THREE.Quaternion(...turn)),
  }
  return [piece, { kind, side, lies, waits, worn }]
}))

// Where a piece is at a moment of the ride: its middle, its turn, how far it is bent (0 flat, 1 as
// worn), how far off its own place it still is (`loose`, 1 to 0), and how far a lapel has turned.
const way = new THREE.Vector3()
export function poseOf(piece, t, out = { at: new THREE.Vector3(), turn: new THREE.Quaternion() }) {
  const { kind, side, lies, waits, worn } = PLACES[piece]
  const { rise, close, bend } = FLIGHT[kind]
  const later = side > 0 ? TWIN : 0
  const up = ease(share(t - later, rise))
  const shut = share(t, close)
  const home = ease(shut)
  // Up off the table first, then over in an arc, and down to where it waits.
  way.lerpVectors(lies.at, waits.at, 0.42)
  way.y = Math.max(lies.at.y, waits.at.y) + (kind === "belt" ? 0.1 : 0.55)
  const a = 1 - up
  out.at.set(0, 0, 0).addScaledVector(lies.at, a * a).addScaledVector(way, 2 * a * up).addScaledVector(waits.at, up * up)
  out.turn.copy(lies.turn).slerp(waits.turn, ease(clamp(up * 1.15 - 0.1)))
  if (shut > 0) {
    out.at.lerp(worn.at, home)
    out.turn.slerp(worn.turn, home)
  }
  // It closes a little past its shape, and settles back.
  const past = Math.sin(Math.PI * clamp((shut - 0.62) / 0.38)) * 0.05
  out.bend = shut > 0 ? bend + (1 - bend) * ease(clamp(shut / 0.8)) + past : bend * ease(clamp(up * 1.25 - 0.12))
  out.loose = 1 - home
  out.lifted = up
  out.roll = ease(share(t, ROLL))
  // On the table a left-hand piece lies face down.
  out.over = side > 0 ? -1 : 1
  return out
}

// ---------------------------------------------------------------- what is chalked on the pieces
// Where the waist crosses each piece, and where the buttons and the pockets will be: found on the
// pattern by looking for the point of the cloth that is there on the finished coat. A place on a
// right-hand piece; its twin's is the mirror of it.
const WAIST = 1.03
export function chalked({ grids }) {
  const nearest = (grid, [x, y, z]) => {
    let [best, least] = [0, Infinity]
    for (let at = 0; at < grid.up * grid.across; at++) {
      const far = (grid.worn[0][at] - x) ** 2 + (grid.worn[1][at] - y) ** 2 + (grid.worn[2][at] - z) ** 2
      if (far < least) [best, least] = [at, far]
    }
    return [grid.flat[0][best], grid.flat[1][best]]
  }
  const waists = Object.fromEntries(["front", "frontside", "backside", "back"].map((kind) => {
    const { up, across, worn, flat } = grids[`${kind}R`]
    const [left, right] = [0, across - 1].map((col) => {
      let row = 0
      while (row < up - 2 && worn[1][(row + 1) * across + col] < WAIST) row++
      const at = row * across + col
      const share = (WAIST - worn[1][at]) / (worn[1][at + across] - worn[1][at])
      return [0, 1].map((axis) => flat[axis][at] + (flat[axis][at + across] - flat[axis][at]) * share)
    })
    const slope = (right[1] - left[1]) / (right[0] - left[0])
    return [kind, [left[1] - slope * left[0], slope]]
  }))
  const flap = grids.flapR
  const corners = [0, flap.across - 1].map((col) => flap.worn.map((axis) => axis[(flap.up - 1) * flap.across + col]))
  return { waists, buttons: CUT.buttons.slice(0, 6).map((button) => nearest(grids.frontR, button)), pocket: corners.map((corner) => nearest(grids.frontsideR, corner)) }
}

// Pins hold the two layers together, and come out before the cloth gets up: the piece each is in, where
// on it, and which way it points.
export const PINS = [
  ["back", -0.045, 0.5, 0.4], ["back", 0.075, 0.42, -0.9], ["back", -0.07, 0.1, 1.5], ["back", 0.02, -0.2, 0.2], ["back", -0.09, -0.44, 1.3],
  ["backside", 0.06, 0.4, -0.7], ["backside", -0.03, 0.12, 1.4], ["backside", 0.09, -0.18, -1.5], ["backside", -0.09, -0.4, 0.5], ["backside", 0.12, -0.44, -0.6],
  ["frontside", -0.05, 0.36, 0.8], ["frontside", 0.05, 0.05, -1.4], ["frontside", -0.09, -0.22, 1.5], ["frontside", 0.1, -0.42, -0.5],
  ["front", -0.09, 0.45, 0.6], ["front", 0.12, 0.36, -1.2], ["front", -0.03, 0.02, 1.5], ["front", 0.1, -0.24, -1.4], ["front", -0.05, -0.52, 0.3],
  ["top", -0.09, 0.14, 1.2], ["top", 0.08, 0.02, -1.4], ["top", -0.07, -0.22, 0.6], ["under", 0.03, 0.06, 1.1], ["under", 0.06, -0.18, -0.4],
  ["cuff", -0.12, 0.004, 0.3], ["cuff", 0.12, -0.008, -0.4], ["flap", 0, 0.004, 0.2],
]
// Where a pin is: through the cloth, then over to the pincushion one after another.
export function pinAt(index, t, out) {
  const [kind, x, y, turn] = PINS[index]
  const over = ease(share(t, [0.24 + index * 0.007, 0.44 + index * 0.007]))
  // (Its head lies on the cloth, which is never quite flat: Coat.js, coatPlace. Its point is under it.)
  const phase = looseness(`${kind}R`)
  const lies = TABLE.top + 0.0004 + THICK * 2.05 + 0.0022 * (1 + Math.sin(x * 8 + phase * 7) * Math.sin(y * 6 + phase * 3))
  one.set(TABLE.lay[0] + LAY[kind][0] + x, lies + 0.0009, TABLE.lay[1] + LAY[kind][1] - y)
  spun.setFromEuler(tilted.set(-0.085, turn, 0, "YXZ"))
  // Its place on the cushion: a turn further round for each, leaning out as a crowded pin does.
  const [a, r] = [index * 2.4 + 0.7, 0.031 * Math.sqrt((index + 0.6) / PINS.length)]
  const [cx, cz] = CUSHION
  homes.set(TABLE.lay[0] + cx + Math.cos(a) * r * 1.2, TABLE.top + 0.021 + 0.026 * Math.sqrt(1 - (r / 0.0375) ** 2), TABLE.lay[1] + cz + Math.sin(a) * r * 1.2)
  laid.setFromUnitVectors(three.set(0, 0, 1), two.set(Math.cos(a) * r * 18, 1, Math.sin(a) * r * 18).normalize())
  // Up out of the cloth head first, over, and down point first.
  homes.sub(one)
  one.addScaledVector(homes, over)
  one.y += Math.sin(Math.PI * over) * (0.16 + 0.12 * homes.length())
  return out.compose(one, spun.slerp(laid, ease(clamp(over * 1.6 - 0.1))), sized.setScalar(1))
}

// ---------------------------------------------------------------- the small things
const [one, two, three] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
const [spun, laid, tilted] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()]
const [homes, sized] = [new THREE.Vector3(), new THREE.Vector3()]
const onForm = (point, out) => out.set(...point).applyQuaternion(STANDS).add(two.set(...FORM.at))

// Where a button is: in its row on the table, then in the air, then on the coat, one after another.
// `open` (0 to 1) is how far the coat is thrown open: the outer ones stay with the front beneath.
export function buttonAt(index, t, out, open = 0) {
  const radius = CUT.buttons[index][6]
  const [x, y, z, nx, ny, nz] = CUT.buttons[index].map((worn, i) => (index < 6 && open > 0 && i < 6 ? (1 - open) * (1 - 2 * open) * worn + 4 * open * (1 - open) * CUT.opened[index][i] + open * (2 * open - 1) * CUT.opened[index][i + 6] : worn))
  const over = ease(share(t, [2.36 + index * 0.035, 2.66 + index * 0.035]))
  const [row, column] = index < 6 ? [index % 2, Math.floor(index / 2)] : [(index - 6) % 2, 3 + Math.floor((index - 6) / 2)]
  one.set(TABLE.lay[0] - 0.11 + column * 0.042, TABLE.top + radius * 0.2, TABLE.lay[1] + 0.568 + row * 0.04)
  three.set(nx, ny, nz).applyQuaternion(STANDS).normalize()
  onForm([x + nx * THICK * 0.6, y + ny * THICK * 0.6, z + nz * THICK * 0.6], homes)
  laid.setFromUnitVectors(UP, three)
  // It comes to the coat from straight in front of it.
  const near = Math.min(1, over * 1.25)
  const at = homes.clone().addScaledVector(three, 0.2 * (1 - over) + 0.35 * Math.sin(Math.PI * near) * (1 - over))
  at.lerp(one, 1 - near)
  at.y += Math.sin(Math.PI * over) * 0.25 * (1 - over)
  spun.set(0, 0, 0, 1).slerp(laid, near)
  return out.compose(at, spun, sized.setScalar(radius * 2))
}

// Where the needle on a line of stitches is, and how bright: it runs along +z of the frame it is
// given, over cloth that faces +y. 0 before it starts and once it is done.
export function needleAt(line, t, out) {
  const { from, to, points } = line
  if (t <= from || t >= to) return 0
  const at = (t - from) / (to - from)
  let i = 1
  while (i < points.length - 1 && points[i].share < at) i++
  const [a, b] = [points[i - 1], points[i]]
  const x = (at - a.share) / (b.share - a.share || 1)
  onForm(a.at.map((value, axis) => value + (b.at[axis] - value) * x), homes)
  const ahead = one.set(...points[Math.min(i + 2, points.length - 1)].at).sub(two.set(...points[Math.max(i - 3, 0)].at)).applyQuaternion(STANDS).normalize().clone()
  const up = one.set(...a.n).lerp(two.set(...b.n), x).applyQuaternion(STANDS)
  up.addScaledVector(ahead, -up.dot(ahead)).normalize()
  out.makeBasis(three.crossVectors(up, ahead), up, ahead).setPosition(homes)
  return Math.min(1, Math.min(at, 1 - at) * 30)
}
