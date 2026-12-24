// Lettering cut or raised in a thing: the scale on a lens, a maker's mark, a number on a dial.
// Each letter is a few strokes of one width, as an engraver's machine draws them.
//
//   write(b, "50 mm  f/1.4", { size: 0.004, at: [0, 0.02, 0.05], turn: [0, 0, 0], color: "#f4f1e8" })
//     size     metres high its capitals stand       weight   its stroke, as a share of that (0.13)
//     deep     metres it stands off what it is on   space    between letters, as a share of size (0.22)
//     align    "left", "centre" or "right" of where it is put
//     round    metres: it runs round a cylinder of that radius standing on its origin (y up)
//     edge     metres: big letters that stand on a set, sawn from one piece. Their curves are true,
//              their joints clean, and this much is eased off their edges (then no round or ring)
//     ring     metres: it runs round a circle of that radius, lying flat, read from its middle (-)
//              or from outside (+); `lean` metres it rises for each metre outward, on a ring that slopes
// and whatever else a part takes (color, is, metal, rough, glow). It faces +z and reads along +x.
//
// It is for a few words, in the letters below: A to Z, a to z, figures and a few marks. (An accented letter is
// left out, with a warning.) A label with a design of its own is a picture (the product kit's artwork).
import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"

// Each letter on a grid 4 wide and 6 high: strokes of points, joined in order.
const LINES = {
  A: "00 26 40|0.8,2 3.2,2", B: "00 06 2.6,6 3.6,5.3 3.6,4 2.6,3.2 03|2.6,3.2 4,2.3 4,1 2.8,0 00", C: "4,5 3,6 1.2,6 0,4.6 0,1.4 1.2,0 3,0 4,1", D: "00 06 2.2,6 4,4.4 4,1.6 2.2,0 00", E: "40 00 06 46|03 3.2,3",
  F: "00 06 46|03 3.2,3", G: "4,5 3,6 1.2,6 0,4.6 0,1.4 1.2,0 3,0 4,1 4,2.8 2.4,2.8", H: "00 06|40 46|03 43", I: "20 26", J: "0.4,1 1.4,0 2.6,0 3.6,1 3.6,6", K: "00 06|46 0,2.4|1.4,3.6 40", L: "06 00 3.8,0",
  M: "00 06 2,2.2 46 40", N: "00 06 40 46", O: "1.3,0 0,1.5 0,4.5 1.3,6 2.7,6 4,4.5 4,1.5 2.7,0 1.3,0", P: "00 06 2.8,6 4,5.1 4,3.7 2.8,2.8 0,2.8", Q: "1.3,0 0,1.5 0,4.5 1.3,6 2.7,6 4,4.5 4,1.5 2.7,0 1.3,0|2.4,1.6 4.2,-0.4", R: "00 06 2.8,6 4,5.1 4,3.8 2.8,2.9 0,2.9|2.2,2.9 40",
  S: "3.8,5 2.9,6 1.1,6 0.1,5.1 0.1,4 1,3.2 3,2.8 3.9,2 3.9,0.9 2.9,0 1,0 0,1", T: "26 20|06 46", U: "06 0,1.4 1.2,0 2.8,0 4,1.4 46", V: "06 20 46", W: "06 1,0 2,4 3,0 46", X: "00 46|06 40", Y: "06 2,3 46|23 20", Z: "06 46 00 40",
  0: "1.4,0 0.2,1.5 0.2,4.5 1.4,6 2.6,6 3.8,4.5 3.8,1.5 2.6,0 1.4,0", 1: "0.8,4.8 2.2,6 2.2,0", 2: "0.2,4.8 1.2,6 2.8,6 3.8,5 3.8,3.8 0.1,0 4,0", 3: "0.4,6 3.7,6 1.8,3.7 2.8,3.7 3.9,2.7 3.9,1.1 2.8,0 1.1,0 0.1,0.9", 4: "3,0 3,6 0,1.7 4,1.7", 5: "3.6,6 0.6,6 0.3,3.3 1.4,3.8 2.7,3.8 3.9,2.7 3.9,1.1 2.8,0 1.1,0 0.1,0.8",
  6: "3.4,5.5 2.6,6 1.5,6 0.2,4.4 0.2,1.4 1.3,0 2.8,0 3.9,1.1 3.9,2.5 2.8,3.5 1.4,3.5 0.2,2.3", 7: "0.2,6 3.9,6 1.4,0", 8: "2,3.2 0.7,3.9 0.7,5.2 1.6,6 2.4,6 3.3,5.2 3.3,3.9 2,3.2 0.2,2.2 0.2,1 1.3,0 2.7,0 3.8,1 3.8,2.2 2,3.2", 9: "0.6,0.5 1.4,0 2.5,0 3.8,1.6 3.8,4.6 2.7,6 1.2,6 0.1,4.9 0.1,3.5 1.2,2.5 2.6,2.5 3.8,3.7",
  a: "3.2,3 2.4,4 1.2,4 0.2,3 0.2,1 1.2,0 2.2,0 3.2,1|3.2,4 3.2,0", b: "0.2,0 0.2,6|0.2,3 1.2,4 2.2,4 3.2,3 3.2,1 2.2,0 1.2,0 0.2,1", c: "3.2,3.2 2.3,4 1.2,4 0.2,3 0.2,1 1.2,0 2.3,0 3.2,0.8", d: "3.2,3 2.3,4 1.2,4 0.2,3 0.2,1 1.2,0 2.3,0 3.2,1|3.2,6 3.2,0", e: "0.2,2 3.2,2 3.2,3 2.3,4 1.2,4 0.2,3 0.2,1 1.2,0 2.4,0 3.1,0.7", f: "3,5.7 2.4,6 1.6,5.5 1.6,0|0.4,4 2.8,4",
  g: "3.2,3 2.4,4 1.2,4 0.2,3 0.2,1 1.2,0 2.2,0 3.2,1|3.2,4 3.2,-0.9 2.2,-1.9 1.1,-1.9 0.3,-1.3", h: "0.2,0 0.2,6|0.2,2.8 1.3,4 2.3,4 3.2,3 3.2,0", i: "1,0 1,4|1,5.5 1,5.7", j: "1.6,4 1.6,-1 0.8,-1.9 0,-1.9|1.6,5.5 1.6,5.7", k: "0.2,0 0.2,6|2.9,4 0.2,1.5|1.2,2.5 3.1,0", l: "1,6 1,0", m: "0.2,0 0.2,4|0.2,3 1.1,4 1.8,4 2.5,3.2 2.5,0|2.5,3.1 3.4,4 4.1,4 4.8,3.2 4.8,0", n: "0.2,0 0.2,4|0.2,2.8 1.3,4 2.3,4 3.2,3 3.2,0", o: "1.2,0 0.2,1 0.2,3 1.2,4 2.3,4 3.3,3 3.3,1 2.3,0 1.2,0",
  p: "0.2,4 0.2,-1.9|0.2,3 1.2,4 2.2,4 3.2,3 3.2,1 2.2,0 1.2,0 0.2,1", q: "3.2,3 2.4,4 1.2,4 0.2,3 0.2,1 1.2,0 2.2,0 3.2,1|3.2,4 3.2,-1.9", r: "0.2,0 0.2,4|0.2,2.7 1.2,4 2.4,4", s: "2.9,3.3 2.2,4 1,4 0.3,3.4 0.3,2.6 2.9,1.6 2.9,0.7 2.1,0 1,0 0.2,0.7", t: "1.4,5.4 1.4,0.6 2,0 2.7,0.1|0.3,4 2.7,4", u: "0.2,4 0.2,1 1.1,0 2.1,0 3.2,1.2|3.2,4 3.2,0", v: "0.1,4 1.6,0 3.1,4", w: "0.1,4 1.3,0 2.5,3.7 3.7,0 4.9,4", x: "0.2,0 3,4|0.2,4 3,0",
  y: "0.1,4 1.7,0.1|3.2,4 1.3,-1.1 0.5,-1.9 0,-1.9", z: "0.2,4 3,4 0.2,0 3.1,0",
  "&": "4,0 0.9,4.1 0.8,5 1.5,6 2.4,6 3.1,5.1 2.9,4.3 0.6,2.4 0.2,1.4 0.9,0.2 2,0 3.1,0.7 4,2.4", "!": "0.6,6 0.6,1.9|0.6,0 0.6,0.15", "?": "0.2,4.9 1.1,6 2.6,6 3.5,5.1 3.5,4.1 2,2.9 2,1.9|2,0 2,0.15",
  ".": "0.6,0 0.6,0.15", ",": "0.7,0.2 0.3,-0.9", ":": "0.7,0.7 0.7,0.9|0.7,3.3 0.7,3.5", "-": "0.6,2.8 3,2.8", "/": "0,-0.4 2.8,6.4", "+": "0.4,3 3.6,3|2,1.4 2,4.6", "%": "0.4,0 3.6,6|0.8,6 0.2,5.4 0.8,4.6 1.4,5.4 0.8,6|3.2,1.4 2.6,0.7 3.2,0 3.8,0.7 3.2,1.4", "'": "0.6,6 0.6,4.8", "=": "0.6,3.8 3.4,3.8|0.6,2 3.4,2", "<": "3.4,5 0.6,3 3.4,1", ">": "0.6,5 3.4,3 0.6,1", "(": "1.6,6.4 0.4,4.6 0.4,1.4 1.6,-0.4", ")": "0.4,6.4 1.6,4.6 1.6,1.4 0.4,-0.4", "°": "0.9,6 0.3,5.4 0.9,4.8 1.5,5.4 0.9,6",
}
// (Each starts at its own left edge: an I is one stroke wide and no more.)
const missed = new Set()
const strokes = (letter) => {
  if (letter !== " " && !LINES[letter] && !missed.has(letter)) missed.add(letter), console.warn(`letters.js has no "${letter}": it was left out`)
  const lines = (LINES[letter] ?? "").split("|").filter(Boolean).map((line) => line.split(" ").map((point) => (point.includes(",") ? point.split(",") : [...point]).map(Number)))
  const left = Math.min(...lines.flat().map(([x]) => x))
  return lines.map((line) => line.map(([x, y]) => [x - left, y]))
}
const wide = (letter) => (letter === " " ? 2.2 : Math.max(0, ...strokes(letter).flat().map(([x]) => x)))

// A stroke with its corners turned: a slight one becomes a curve as long as there is room for, a
// sharp one is only blunted.
function bent(line, blunt) {
  const closed = line.length > 3 && Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 1e-6
  const list = closed ? line.slice(0, -1) : line
  const out = []
  list.forEach(([x, y], index) => {
    if (!closed && (index === 0 || index === list.length - 1)) return out.push([x, y])
    const [ax, ay] = list[(index - 1 + list.length) % list.length]
    const [cx, cy] = list[(index + 1) % list.length]
    const [before, after] = [Math.hypot(ax - x, ay - y), Math.hypot(cx - x, cy - y)]
    const along = ((x - ax) * (cx - x) + (y - ay) * (cy - y)) / (before * after)
    const [s, e] = [before, after].map((long) => (along > 0.3 ? 0.5 : Math.min(0.5, blunt / long)))
    const [sx, sy, ex, ey] = [x + (ax - x) * s, y + (ay - y) * s, x + (cx - x) * e, y + (cy - y) * e]
    for (let step = 0; step <= 8; step++) {
      const [t, r] = [step / 8, 1 - step / 8]
      out.push([sx * r * r + 2 * x * r * t + ex * t * t, sy * r * r + 2 * y * r * t + ey * t * t])
    }
  })
  return closed ? [...out, out[0]] : out
}
// One letter in the round: how far each point of a fine grid is from its strokes, the line where
// that is half a stroke, and that outline given its depth.
function sawn(lines, half, deep, edge) {
  const cell = half / 6
  const flat = lines.flat()
  const [left, low] = [0, 1].map((k) => Math.min(...flat.map((p) => p[k])) - half - cell * 2)
  const [across, up] = [[0, left], [1, low]].map(([k, from]) => Math.ceil((Math.max(...flat.map((p) => p[k])) + half + cell * 2 - from) / cell) + 1)
  const far = new Float32Array(across * up)
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    const [x, y] = [left + i * cell, low + j * cell]
    let near = Infinity
    for (const line of lines) for (let k = 1; k < line.length; k++) {
      const [[ax, ay], [bx, by]] = [line[k - 1], line[k]]
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
      near = Math.min(near, Math.hypot(x - ax - dx * t, y - ay - dy * t))
    }
    far[j * across + i] = near - half
  }
  // The outline crosses each cell from one side to another, the letter always on its left.
  const next = new Map()
  const place = new Map()
  const cut = (i, j, k, l) => {
    const [a, b] = [far[j * across + i], far[l * across + k]]
    const name = `${i + k},${j + l}`
    if (!place.has(name)) place.set(name, [left + (i + (k - i) * (a / (a - b))) * cell, low + (j + (l - j) * (a / (a - b))) * cell])
    return name
  }
  for (let j = 0; j < up - 1; j++) for (let i = 0; i < across - 1; i++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
    const inside = corners.map(([x, y]) => far[y * across + x] < 0)
    const [ins, outs] = [[], []]
    corners.forEach((corner, k) => {
      const [here, there] = [inside[k], inside[(k + 1) % 4]]
      if (here !== there) (here ? outs : ins).push(cut(...corner, ...corners[(k + 1) % 4]))
    })
    outs.forEach((name, k) => next.set(name, ins[(k + (outs.length > 1 ? 1 : 0)) % ins.length]))
  }
  const loops = []
  while (next.size) {
    const loop = []
    let name = next.keys().next().value
    while (next.has(name)) {
      loop.push(place.get(name))
      const to = next.get(name)
      next.delete(name)
      name = to
    }
    // Where the outline passes a crossing of the grid it has two points in one place: one of them goes,
    // or each would find the other in line with it and the corner there be lost with both.
    const apart = loop.reduce((kept, point) => {
      if (!kept.length || Math.hypot(point[0] - kept.at(-1)[0], point[1] - kept.at(-1)[1]) > cell * 0.08) kept.push(point)
      return kept
    }, [])
    // Straight runs need only their ends.
    loops.push(apart.filter(([x, y], k) => {
      const [ax, ay] = apart[(k - 1 + apart.length) % apart.length]
      const [cx, cy] = apart[(k + 1) % apart.length]
      return Math.abs((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) > cell * cell * 0.004
    }))
  }
  const area = (loop) => loop.reduce((sum, [x, y], k) => sum + x * loop[(k + 1) % loop.length][1] - y * loop[(k + 1) % loop.length][0], 0)
  const within = ([x, y], loop) => loop.reduce((odd, [ax, ay], k) => {
    const [cx, cy] = loop[(k + 1) % loop.length]
    return ay > y !== cy > y && x < ((cx - ax) * (y - ay)) / (cy - ay) + ax ? !odd : odd
  }, false)
  const big = Math.sign(area(loops.reduce((one, two) => (Math.abs(area(one)) > Math.abs(area(two)) ? one : two))))
  const whole = loops.filter((loop) => Math.sign(area(loop)) === big)
  const holes = loops.filter((loop) => Math.sign(area(loop)) !== big && loop.length > 2)
  const path = (loop) => loop.map(([x, y]) => new THREE.Vector2(x, y))
  const shapes = whole.map((loop) => {
    const shape = new THREE.Shape(path(loop))
    shape.holes = holes.filter((hole) => within(hole[0], loop)).map((hole) => new THREE.Path(path(hole)))
    return shape
  })
  const e = Math.min(edge, deep * 0.45, half * 0.6)
  const made = toCreasedNormals(new THREE.ExtrudeGeometry(shapes, { depth: deep - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 4 }).translate(0, 0, e), 0.75)
  // Front and back are flat to their very edge.
  const { position, normal } = made.attributes
  for (let k = 0; k < position.count; k += 3) {
    const z = position.getZ(k)
    if (Math.abs(position.getZ(k + 1) - z) + Math.abs(position.getZ(k + 2) - z) > 1e-6 || (z > 1e-6 && z < deep - 1e-6)) continue
    for (let c = 0; c < 3; c++) normal.setXYZ(k + c, 0, 0, z > deep / 2 ? 1 : -1)
  }
  return made
}

export function write(b, words, { size = 0.01, weight = 0.13, deep = 0.0004, space = 0.22, align = "centre", round = 0, ring = 0, lean = 0, edge = 0, at, turn, scale, ...part } = {}) {
  const unit = size / 6
  const half = (size * weight) / 2
  const letters = [...String(words)]
  const total = letters.reduce((sum, letter) => sum + wide(letter) * unit, 0) + (letters.length - 1) * space * size
  let from = align === "left" ? 0 : align === "right" ? -total : -total / 2
  if (edge && !round && !ring) {
    b.group({ at, turn, scale }, () => letters.forEach((letter) => {
      // (The dot of a heavy i or j stands higher, clear of the stroke under it.)
      const lift = "ij".includes(letter) ? Math.max(0, weight * 6 - 0.95) : 0
      const lines = strokes(letter).map((line, index) => bent(line, 0.45).map(([x, y]) => [from + x * unit, (y + (index ? lift : 0)) * unit]))
      if (lines.length) b.add(sawn(lines, half, deep, edge), part)
      from += wide(letter) * unit + space * size
    }))
    return total
  }
  const points = []
  const put = (x, y, z) => points.push(x, y, z)
  // Each stroke is a flat ribbon with round ends, standing `deep` off its ground.
  const disc = (x, y) => {
    for (let side = 0; side < 10; side++) {
      const [a, c] = [(side / 10) * Math.PI * 2, ((side + 1) / 10) * Math.PI * 2]
      const [ax, ay, cx, cy] = [x + Math.cos(a) * half, y + Math.sin(a) * half, x + Math.cos(c) * half, y + Math.sin(c) * half]
      put(x, y, deep); put(ax, ay, deep); put(cx, cy, deep)
      put(ax, ay, 0); put(cx, cy, 0); put(cx, cy, deep)
      put(ax, ay, 0); put(cx, cy, deep); put(ax, ay, deep)
    }
  }
  for (const letter of letters) {
    for (const line of strokes(letter)) {
      const run = line.map(([x, y]) => [from + x * unit, y * unit])
      run.forEach(([x, y], index) => {
        disc(x, y)
        if (!index) return
        // (Cut short where it goes round something, so that it follows it.)
        const [px, py] = run[index - 1]
        const long = Math.hypot(x - px, y - py)
        const [nx, ny] = [(-(y - py) / long) * half, ((x - px) / long) * half]
        const pieces = round || ring ? Math.max(1, Math.ceil(Math.abs(x - px) / (Math.abs(round || ring) * 0.05))) : 1
        for (let piece = 0; piece < pieces; piece++) {
          const [s, e] = [piece / pieces, (piece + 1) / pieces]
          const [ax, ay, cx, cy] = [px + (x - px) * s, py + (y - py) * s, px + (x - px) * e, py + (y - py) * e]
          put(ax - nx, ay - ny, deep); put(cx - nx, cy - ny, deep); put(cx + nx, cy + ny, deep)
          put(ax - nx, ay - ny, deep); put(cx + nx, cy + ny, deep); put(ax + nx, ay + ny, deep)
          for (const way of [1, -1]) {
            const list = [[ax + nx * way, ay + ny * way, 0], [cx + nx * way, cy + ny * way, 0], [cx + nx * way, cy + ny * way, deep], [ax + nx * way, ay + ny * way, deep]]
            for (const corner of way < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) put(...list[corner])
          }
        }
      })
    }
    from += wide(letter) * unit + space * size
  }
  const built = new THREE.BufferGeometry()
  const places = new Float32Array(points)
  if (round || ring) {
    for (let index = 0; index < places.length; index += 3) {
      const [x, y, z] = places.subarray(index, index + 3)
      if (round) {
        const a = x / round
        places.set([Math.sin(a) * (round + z), y, Math.cos(a) * (round + z)], index)
      } else {
        // Flat on a ring, its feet toward the middle where it is read from there.
        const radius = Math.abs(ring)
        const a = (x / radius) * Math.sign(ring)
        const r = radius + (ring > 0 ? y : -y)
        const up = z + (r - radius) * lean
        places.set(ring > 0 ? [Math.sin(a) * r, up, -Math.cos(a) * r] : [-Math.sin(a) * r, up, Math.cos(a) * r], index)
      }
    }
  }
  built.setAttribute("position", new THREE.BufferAttribute(places, 3))
  built.computeVertexNormals()
  b.add(built, { at, turn, scale, ...part })
  return total
}
