// A fluent slanted hand, as the strokes a pen makes and in the order it makes them. Plain numbers,
// no three.js, so the tests can read it.
//
// Every letter is a few points the pen passes through: [x, y] or [x, y, way], where x-height is 1,
// the line it stands on is 0 and `way` is the direction of travel there in degrees (0 right, 90
// up). A point marked "stop" is one where the pen turns back on itself. The curve between them is
// the one John Hobby worked out for METAFONT, which bends as little as it can: a word is one such
// curve from its first letter to its last, so letters join as they do when written, and what a
// letter's joining stroke looks like depends on what came before it. The dots of its i's and the
// bars of its t's come after the word.
const S = "stop"
const LETTERS = {
  a: { wide: 0.98, path: [[0.3, 0.98, 6], [0.6, 0.86, S], [0.36, 1, 180], [0.05, 0.44, 268], [0.27, 0, 0], [0.6, 0.52, 70], [0.68, 0.98, S], [0.66, 0.3, 270], [0.83, 0, 6]] },
  b: { wide: 0.86, high: true, path: [[0.42, 1.6, 78], [0.34, 2.28, 180], [0.18, 1.7, 268], [0.16, 0.42, 270], [0.4, 0, 0], [0.65, 0.5, 90], [0.5, 0.94, 170], [0.46, 0.84, 290], [0.78, 0.86, 18]] },
  c: { wide: 0.68, path: [[0.3, 0.98, 6], [0.56, 0.84, S], [0.35, 1, 180], [0.04, 0.46, 268], [0.34, 0, 0]] },
  d: { wide: 1.0, path: [[0.3, 0.98, 6], [0.6, 0.86, S], [0.36, 1, 180], [0.05, 0.44, 268], [0.27, 0, 0], [0.6, 0.54, 70], [0.72, 2.1, S], [0.67, 0.3, 270], [0.84, 0, 6]] },
  e: { wide: 0.66, path: [[0.14, 0.34, 34], [0.5, 0.74, 88], [0.34, 1, 180], [0.05, 0.48, 268], [0.36, 0, 0]] },
  f: { wide: 0.62, path: [[0.44, 1.65, 80], [0.36, 2.3, 180], [0.2, 1.7, 267], [0.16, -0.6, 270], [0.28, -1.2, 0], [0.42, -0.62, 96], [0.2, 0.03, S], [0.52, 0.14, 24]] },
  g: { wide: 0.96, path: [[0.3, 0.98, 6], [0.6, 0.86, S], [0.36, 1, 180], [0.05, 0.44, 268], [0.27, 0, 0], [0.6, 0.52, 70], [0.68, 0.98, S], [0.66, -0.55, 268], [0.36, -1.22, 180], [0.26, -0.9, 80], [0.66, -0.12, 48]] },
  h: { wide: 1.02, path: [[0.42, 1.6, 78], [0.34, 2.28, 180], [0.18, 1.7, 268], [0.16, 0, S], [0.32, 0.66, 66], [0.55, 1, 0], [0.71, 0.7, 270], [0.7, 0.3, 270], [0.87, 0, 6]] },
  i: { wide: 0.56, path: [[0.28, 1, S], [0.26, 0.3, 270], [0.42, 0, 6]], after: [[[0.31, 1.52], [0.34, 1.58, 60], [0.36, 1.53, 300]]] },
  j: { wide: 0.52, path: [[0.28, 1, S], [0.27, -0.55, 268], [-0.02, -1.22, 180], [-0.12, -0.9, 80], [0.27, -0.12, 48]], after: [[[0.31, 1.52], [0.34, 1.58, 60], [0.36, 1.53, 300]]] },
  k: { wide: 0.94, path: [[0.42, 1.6, 78], [0.34, 2.28, 180], [0.18, 1.7, 268], [0.16, 0, S], [0.3, 0.58, 64], [0.55, 1, 0], [0.62, 0.78, 260], [0.26, 0.5, S], [0.5, 0.3, 306], [0.8, 0, 4]] },
  l: { wide: 0.54, path: [[0.44, 1.6, 78], [0.36, 2.28, 180], [0.2, 1.7, 268], [0.18, 0.34, 270], [0.38, 0, 6]] },
  m: { wide: 1.62, path: [[0.12, 0.92, 34], [0.26, 0.72, 272], [0.24, 0, S], [0.38, 0.66, 66], [0.58, 1, 0], [0.74, 0.7, 270], [0.72, 0, S], [0.88, 0.66, 66], [1.1, 1, 0], [1.26, 0.7, 270], [1.25, 0.3, 270], [1.42, 0, 6]] },
  n: { wide: 1.1, path: [[0.12, 0.92, 34], [0.26, 0.72, 272], [0.24, 0, S], [0.39, 0.66, 66], [0.61, 1, 0], [0.77, 0.7, 270], [0.76, 0.3, 270], [0.93, 0, 6]] },
  o: { wide: 0.86, high: true, path: [[0.3, 0.99, 6], [0.44, 0.96, S], [0.34, 1, 180], [0.04, 0.46, 268], [0.29, 0, 0], [0.6, 0.54, 90], [0.4, 0.98, 172], [0.42, 0.82, 308], [0.78, 0.88, 20]] },
  p: { wide: 0.98, path: [[0.28, 1.08, S], [0.22, -1.1, S], [0.28, 0.46, 82], [0.6, 1, 0], [0.82, 0.54, 270], [0.54, 0, 180], [0.3, 0.14, S], [0.62, 0.02, 14]] },
  q: { wide: 0.98, path: [[0.3, 0.98, 6], [0.6, 0.86, S], [0.36, 1, 180], [0.05, 0.44, 268], [0.27, 0, 0], [0.6, 0.52, 70], [0.68, 0.98, S], [0.64, -0.7, 270], [0.76, -1.2, 0], [0.88, -0.66, 96], [0.68, 0, S], [0.94, 0.12, 24]] },
  r: { wide: 0.76, high: true, path: [[0.12, 0.94, 34], [0.26, 0.74, 272], [0.24, 0, S], [0.36, 0.64, 68], [0.58, 1, 8], [0.68, 0.88, 300], [0.8, 0.9, 30]] },
  s: { wide: 0.7, path: [[0.36, 1.06, S], [0.4, 0.74, 300], [0.54, 0.32, 268], [0.29, 0, 180], [0.1, 0.13, S], [0.34, 0, 2]] },
  t: { wide: 0.58, path: [[0.32, 1.66, S], [0.26, 0.3, 270], [0.43, 0, 6]], after: [[[0, 1.06, 8], [0.36, 1.13, 4], [0.68, 1.17, 10]]] },
  u: { wide: 1.12, path: [[0.28, 1, S], [0.26, 0.32, 270], [0.46, 0, 0], [0.74, 0.48, 72], [0.82, 1, S], [0.79, 0.3, 270], [0.96, 0, 6]] },
  v: { wide: 0.98, high: true, path: [[0.1, 0.92, 34], [0.25, 0.7, 278], [0.42, 0, 0], [0.68, 0.58, 84], [0.6, 0.98, 140], [0.6, 0.84, 306], [0.92, 0.9, 22]] },
  w: { wide: 1.52, high: true, path: [[0.1, 0.92, 34], [0.25, 0.7, 272], [0.44, 0, 0], [0.72, 0.5, 74], [0.78, 0.98, S], [0.77, 0.34, 271], [0.96, 0, 0], [1.24, 0.58, 86], [1.15, 0.98, 140], [1.15, 0.84, 306], [1.46, 0.9, 22]] },
  x: { wide: 0.78, path: [[0.08, 0.86, 44], [0.22, 1, 0], [0.36, 0.56, 282], [0.6, 0, 4]], after: [[[0.7, 1.02, 210], [0.36, 0.5, 236], [0, -0.02, 214]]] },
  y: { wide: 1.02, path: [[0.12, 0.92, 34], [0.26, 0.72, 272], [0.27, 0.34, 271], [0.47, 0, 0], [0.74, 0.48, 72], [0.81, 1, S], [0.77, -0.55, 268], [0.46, -1.22, 180], [0.36, -0.9, 80], [0.76, -0.12, 48]] },
  z: { wide: 0.74, path: [[0.08, 0.84, 44], [0.26, 1, 0], [0.5, 0.78, 268], [0.1, 0.02, S], [0.34, 0.08, 350], [0.58, 0, 4]] },
  // Capitals stand by themselves: the pen lifts after them.
  A: { wide: 1.28, alone: [[[-0.1, 0.3, 280], [0.08, 0, 0], [0.5, 0.8, 62], [1.0, 2.14, S], [1.02, 0.4, 270], [1.22, 0, 8]], [[0.3, 0.74, 14], [0.7, 0.78, 0], [1.16, 0.86, 16]]] },
  E: { wide: 1.06, alone: [[[0.98, 1.66, 100], [0.66, 2.1, 180], [0.3, 1.66, 268], [0.62, 1.14, S], [0.08, 0.5, 268], [0.46, 0, 0], [1.0, 0.44, 56]]] },
  I: { wide: 0.86, alone: [[[0.04, 1.5, 80], [0.36, 1.98, 6], [0.7, 2.12, S], [0.58, 1.1, 266], [0.42, 0.26, 256], [0.1, 0, 180], [-0.06, 0.24, 80]]] },
  L: { wide: 1.1, alone: [[[0.94, 1.66, 98], [0.68, 2.12, 180], [0.44, 1.6, 266], [0.34, 0.5, 260], [0.08, 0.02, 190], [-0.02, 0.18, 70], [0.3, 0.14, 344], [0.7, 0, 0], [1.1, 0.3, 58]]] },
  R: { wide: 1.2, alone: [[[0.42, 1.9, S], [0.3, 0.4, 264], [0.04, 0, 184], [-0.12, 0.2, 84]], [[-0.02, 1.5, 74], [0.52, 2.12, 0], [0.98, 1.62, 268], [0.36, 1.06, S], [0.62, 0.86, 316], [0.92, 0.12, 304], [1.2, 0.02, 24]]] },
  T: { wide: 1.02, alone: [[[-0.02, 1.6, 84], [0.24, 1.98, 0], [0.66, 1.9, 352], [1.28, 2.14, 30]], [[0.74, 1.92, S], [0.6, 0.9, 264], [0.46, 0.26, 256], [0.16, 0, 180], [0.0, 0.24, 84]]] },
  Y: { wide: 1.24, alone: [[[-0.06, 1.74, 60], [0.14, 2.08, 0], [0.26, 1.5, 270], [0.52, 0.96, 0], [0.9, 1.5, 70], [1.04, 2.12, S], [0.94, 0.4, 266], [0.5, -0.9, 200], [0.34, -0.66, 60], [1.1, 0.14, 40]]] },
  ",": { wide: 0.34, alone: [[[0.14, 0.08], [0.18, 0.02, 270], [0.04, -0.34, 236]]] },
  ".": { wide: 0.38, alone: [[[0.12, 0.05], [0.16, 0.08, 40], [0.18, 0.03, 280]]] },
  "'": { wide: 0.24, alone: [[[0.18, 2.1], [0.2, 2.0, 270], [0.1, 1.72, 240]]] },
}
const SPACE = 0.66
const APART = 0.05 // added after every letter
const RAD = Math.PI / 180

// ---------------------------------------------------------------- the curve through the points
// Hobby's velocity: how far out a control point stands, for the turns at each end.
const reach = (a, b) => (2 + Math.SQRT2 * (Math.sin(a) - Math.sin(b) / 16) * (Math.sin(b) - Math.sin(a) / 16) * (Math.cos(a) - Math.cos(b))) / (3 * (1 + 0.5 * (Math.sqrt(5) - 1) * Math.cos(a) + 0.5 * (3 - Math.sqrt(5)) * Math.cos(b)))
const turned = (angle) => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI

// The run of cubics through `knots` ([x, y, way or undefined], ways in radians), each
// [x0, y0, x1, y1, x2, y2, x3, y3].
function curve(knots) {
  const last = knots.length - 1
  const long = []
  const lies = []
  for (let at = 0; at < last; at++) {
    const [dx, dy] = [knots[at + 1][0] - knots[at][0], knots[at + 1][1] - knots[at][1]]
    long.push(Math.hypot(dx, dy) || 1e-6)
    lies.push(Math.atan2(dy, dx))
  }
  // The way through each point that has none: what makes the bend run evenly past it, solved for
  // all of them together (a line of equations, each of which knows only its neighbours).
  const bend = (at) => turned(lies[at] - lies[at - 1])
  const [low, mid, high, right] = [[], [], [], []]
  for (let at = 0; at <= last; at++) {
    const way = knots[at][2]
    if (way !== undefined) [low[at], mid[at], high[at], right[at]] = [0, 1, 0, turned(way - lies[Math.min(at, last - 1)])]
    else if (at === 0) [low[at], mid[at], high[at], right[at]] = [0, 1, 1, -(last > 1 ? bend(1) : 0)]
    else if (at === last) [low[at], mid[at], high[at], right[at]] = [1, 1, 0, 0]
    else {
      const [a, b] = [1 / long[at - 1], 1 / long[at]]
      ;[low[at], mid[at], high[at], right[at]] = [a, 2 * (a + b), b, -2 * bend(at) * a - (at + 1 < last ? bend(at + 1) * b : 0)]
    }
  }
  for (let at = 1; at <= last; at++) {
    const share = low[at] / mid[at - 1]
    mid[at] -= share * high[at - 1]
    right[at] -= share * right[at - 1]
  }
  const out = []
  for (let at = last; at >= 0; at--) out[at] = (right[at] - high[at] * (out[at + 1] ?? 0)) / mid[at]
  const run = []
  for (let at = 0; at < last; at++) {
    const leaves = out[at]
    const comes = at + 1 === last ? (knots[last][2] === undefined ? out[last] : -out[last]) : -bend(at + 1) - out[at + 1]
    const [one, two] = [reach(leaves, comes) * long[at], reach(comes, leaves) * long[at]]
    const [x0, y0] = knots[at]
    const [x3, y3] = knots[at + 1]
    run.push([x0, y0, x0 + Math.cos(lies[at] + leaves) * one, y0 + Math.sin(lies[at] + leaves) * one, x3 - Math.cos(lies[at] - comes) * two, y3 - Math.sin(lies[at] - comes) * two, x3, y3])
  }
  return run
}

// A stroke as cubics: split where the pen turns back, each part a curve of its own.
function strokeOf(points) {
  const parts = [[]]
  points.forEach(([x, y, way], at) => {
    parts[parts.length - 1].push([x, y, typeof way === "number" ? way * RAD : undefined])
    if (way === S && at && at < points.length - 1) parts.push([[x, y]])
  })
  return parts.filter((part) => part.length > 1).flatMap(curve)
}

// ---------------------------------------------------------------- a line of writing
function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The strokes of one line, in x-heights, before it is slanted. No two of a letter are quite alike.
function lineOf(words, random) {
  const strokes = []
  let x = 0
  let end = 0
  const loose = (much) => (random() * 2 - 1) * much
  for (const word of words.split(" ")) {
    let path = null
    const after = []
    // Each letter a little taller or lower, wider or narrower, higher or lower on the line.
    const letters = [...word].map((letter) => ({ letter, shape: LETTERS[letter], sx: 1 + loose(0.05), sy: 1 + loose(0.045), dy: loose(0.03) }))
    letters.forEach(({ letter, shape, sx, sy, dy }, at) => {
      if (!shape) throw new Error(`the hand has no "${letter}"`)
      const set = (points) => points.map(([px, py, way], index) => [x + px * sx, py * sy + dy + (way === S || index === 0 ? loose(0.012) : 0), way])
      if (shape.path) {
        if (!path) {
          // The pen comes on to the paper a little before the letter, unless it starts at its top.
          const [first] = shape.path
          path = first[2] === S && first[1] > 0.9 && shape.path[1][1] < first[1] ? [[x + first[0] - 0.2, first[1] - 0.4 + dy, 58]] : [[x - 0.16, 0.12 + dy, 30]]
        }
        path.push(...set(shape.path))
        for (const more of shape.after || []) after.push(set(more))
      }
      if (shape.alone) {
        if (path) strokes.push(path)
        path = null
        shape.alone.forEach((points) => strokes.push(set(points)))
      }
      x += shape.wide * sx + APART
      const next = letters[at + 1]
      if (path && (!next || !next.shape?.path)) {
        // A word ends on a short flick up, or, from a letter that leaves high, just past it.
        const [ex, ey] = path[path.length - 1]
        if (!shape.high) path.push([ex + 0.3, ey + 0.32, 58])
        strokes.push(path)
        path = null
      }
      end = x
    })
    if (path) strokes.push(path)
    strokes.push(...after)
    x += SPACE
  }
  return { strokes, wide: end }
}

// Writing, laid out: `lines` of words, each on its own line. In metres, x to the right and y down
// the page from the first line's foot:
//   size     metres of x-height          leading  metres from line to line
//   slant    how far it leans (0.37)     seed     which writing of it this is
//   nib      [broad, fine, angle]: the width of its edge and of its thinnest line, in x-heights,
//            and the angle that edge is held at, in degrees
// Gives { strokes, long, wide, at(t) }: each stroke a list of [x, y, half its width, when], and
// when, like `long`, counts what the pen travels, on the paper and over it. at(t, out) is where its
// point is then: { x, y, lift, down }.
export function write(lines, { size = 0.05, leading = 0.2, slant = 0.37, seed = 3, nib = [0.25, 0.026, 34], indent = [] } = {}) {
  const random = seeded(seed)
  const strokes = []
  let wide = 0
  let clock = 0
  let from = null
  const lifts = []
  lines.forEach((words, row) => {
    const line = lineOf(words, random)
    const left = (indent[row] || 0) + (random() - 0.5) * size * 0.5
    const drift = [random() * 6.28, random() * 6.28]
    wide = Math.max(wide, left + line.wide * size)
    for (const points of line.strokes) {
      const list = []
      for (const [x0, y0, x1, y1, x2, y2, x3, y3] of strokeOf(points)) {
        const about = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2)
        const steps = Math.max(2, Math.ceil(about / 0.09))
        for (let step = list.length ? 1 : 0; step <= steps; step++) {
          const t = step / steps
          const [a, b, c, d] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
          const x = a * x0 + b * x1 + c * x2 + d * x3
          // The line itself is not quite level.
          const y = a * y0 + b * y1 + c * y2 + d * y3 + 0.05 * Math.sin(x * 0.31 + drift[0]) + 0.03 * Math.sin(x * 0.83 + drift[1])
          list.push([left + (x + y * slant) * size, row * leading - y * size])
        }
      }
      // Broad across the nib's edge and fine along it; a little more where the hand comes down.
      const [broad, fine, angle] = nib
      const made = list.map(([x, y], at) => {
        const [before, next] = [list[Math.max(0, at - 1)], list[Math.min(list.length - 1, at + 1)]]
        const way = Math.atan2(before[1] - next[1], next[0] - before[0])
        const press = Math.max(0, -Math.sin(way))
        return [x, y, (fine + broad * Math.abs(Math.sin(way - angle * RAD)) * (0.36 + 0.64 * press)) * size * 0.5, 0]
      })
      // A pen does not jump from thick to thin.
      const eased = made.map((_, at) => (made[Math.max(0, at - 2)][2] + 2 * made[Math.max(0, at - 1)][2] + 3 * made[at][2] + 2 * made[Math.min(made.length - 1, at + 1)][2] + made[Math.min(made.length - 1, at + 2)][2]) / 9)
      made.forEach((point, at) => (point[2] = eased[at] * Math.min(1, 0.72 + at * 0.14, 0.62 + (made.length - 1 - at) * 0.16)))
      if (from) {
        const away = Math.hypot(made[0][0] - from[0], made[0][1] - from[1])
        const takes = size * 0.5 + away * 0.62
        lifts.push({ from: clock, to: clock + takes, a: from, b: made[0], high: Math.min(size * 1.6, size * 0.35 + away * 0.16) })
        clock += takes
      }
      made.forEach((point, at) => {
        if (at) clock += Math.hypot(point[0] - made[at - 1][0], point[1] - made[at - 1][1])
        point[3] = clock
      })
      from = made[made.length - 1]
      strokes.push(made)
    }
  })
  const at = (t, out = {}) => {
    const lift = lifts.find((one) => t > one.from && t < one.to)
    if (lift) {
      const u = (t - lift.from) / (lift.to - lift.from)
      const s = u * u * (3 - 2 * u)
      return Object.assign(out, { x: lift.a[0] + (lift.b[0] - lift.a[0]) * s, y: lift.a[1] + (lift.b[1] - lift.a[1]) * s, lift: lift.high * Math.sin(Math.PI * u) ** 1.2, down: 0 })
    }
    const stroke = strokes.find((one) => t <= one[one.length - 1][3]) || strokes[strokes.length - 1]
    let [low, top] = [0, stroke.length - 1]
    while (top - low > 1) {
      const half = (low + top) >> 1
      if (stroke[half][3] <= t) low = half
      else top = half
    }
    const u = Math.min(1, Math.max(0, (t - stroke[low][3]) / Math.max(1e-9, stroke[top][3] - stroke[low][3])))
    return Object.assign(out, { x: stroke[low][0] + (stroke[top][0] - stroke[low][0]) * u, y: stroke[low][1] + (stroke[top][1] - stroke[low][1]) * u, lift: 0, down: 1 })
  }
  return { strokes, long: clock, wide, at }
}
