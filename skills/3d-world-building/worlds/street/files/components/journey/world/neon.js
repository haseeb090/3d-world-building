// Neon, as a glass bender makes it: a sign is a few lengths of thin tube, heated and bent to a
// drawing, each with an electrode at both ends, held off its board on little glass posts and
// wired one to the next. So a sign here is a drawing in lines, and the rest follows from it.
const TAU = Math.PI * 2

// Points along part of a circle.
export const arc = (x, y, r, from, to, count = 10, tall = r) => Array.from({ length: count + 1 }, (_, step) => {
  const a = from + ((to - from) * step) / count
  return [x + Math.cos(a) * r, y + Math.sin(a) * tall]
})
// A line with its corners bent round, as glass has to be.
export function bend(points, r = 0.05, closed = false) {
  const out = []
  points.forEach(([x, y], index) => {
    const before = points[(index - 1 + points.length) % points.length]
    const after = points[(index + 1) % points.length]
    if (!closed && (!index || index === points.length - 1)) return out.push([x, y])
    const [p, q] = [before, after].map(([ox, oy]) => {
      const far = Math.hypot(ox - x, oy - y)
      const share = Math.min(r, far * 0.48) / far
      return [x + (ox - x) * share, y + (oy - y) * share]
    })
    for (let step = 0; step <= 5; step++) {
      const [t, s] = [step / 5, 1 - step / 5]
      out.push([p[0] * s * s + 2 * x * s * t + q[0] * t * t, p[1] * s * s + 2 * y * s * t + q[1] * t * t])
    }
  })
  return closed ? [...out, [out[0][0] + 0.004, out[0][1]]] : out
}

const longOf = (path) => path.reduce((sum, point, index) => sum + (index ? Math.hypot(point[0] - path[index - 1][0], point[1] - path[index - 1][1]) : 0), 0)

// lines: [{ path: [[x, y, lift?], ...], color, core }]: `core` is the paler colour down the middle of
// the glass, where it is brightest; `lift` metres it passes in front of another. It faces +z,
// `off` metres clear of its board at z = 0.
export function neon(b, lines, { r = 0.008, off = 0.055, glow = 3, wire = true } = {}) {
  let last = null
  for (const { path, color, core, bright = 1 } of lines) {
    const [first, end] = [path[0], path[path.length - 1]]
    const run = [[first[0], first[1], 0.02], [first[0], first[1], off * 0.62], ...path.map(([x, y, lift = 0]) => [x, y, off + lift]), [end[0], end[1], off * 0.62], [end[0], end[1], 0.02]]
    const long = longOf(path)
    b.tube(run, r, { steps: Math.max(14, Math.round(long / 0.03)), sides: 8, color, glow: glow * bright, rough: 0.12, paint: core && ((x, y, z) => (z > off + r * 0.45 ? core : color)) })
    for (const [x, y] of [first, end]) {
      // The electrode: the end of the glass blacked out, in a rubber boot on the board.
      b.cylinder(r * 1.18, r * 1.18, off * 0.5, { at: [x, y, 0.02], turn: [Math.PI / 2, 0, 0], sides: 8, color: "#07090a", rough: 0.3 })
      b.cylinder(r * 1.9, r * 2.2, 0.026, { at: [x, y, 0], turn: [Math.PI / 2, 0, 0], sides: 12, color: "#0d0f10", rough: 0.6 })
      if (wire && last) {
        const [lx, ly] = last
        const sag = Math.min(0.05, Math.hypot(x - lx, y - ly) * 0.25)
        b.tube([[lx, ly, 0.014], [(lx + x) / 2, (ly + y) / 2 - sag, 0.01], [x, y, 0.014]], 0.0028, { steps: 6, sides: 4, color: "#0b0c0d", rough: 0.5 })
      }
      last = [x, y]
    }
    // Posts that hold it, each with a turn of wire round the tube.
    const posts = Math.max(1, Math.round(long / 0.34))
    for (let post = 0; post < posts; post++) {
      const [x, y, lift = 0] = path[Math.round(((post + 0.5) / posts) * (path.length - 1))]
      b.cylinder(0.0026, 0.004, off + lift - r, { at: [x, y, 0], turn: [Math.PI / 2, 0, 0], sides: 6, color: "#aebfbb", rough: 0.15 })
      b.cylinder(r * 1.12, r * 1.12, 0.004, { at: [x, y, off + lift], turn: [0, 0, Math.PI / 2], sides: 8, color: "#6d7675", metal: 1, rough: 0.3 })
    }
  }
}

const mirrored = (path) => path.map(([x, y, lift]) => [-x, y, lift])

// The drawings, about a metre across, each round its own middle.
const AMBER = { color: "#ffae1e", core: "#ffe08c" }
const TEAL = { color: "#19cdb8", core: "#a6fff0" }
const WHITE = { color: "#ffe2b0", core: "#fff6df" }
const LEAF = { color: "#2fd07a", core: "#b8ffd0" }
export const DRAWN = {
  // One length of tube, twisted twice round itself like the dough.
  bread: [{ ...AMBER, path: [[0.23, -0.31, 0.02], [0.11, -0.17, 0.01], [0, -0.06], [-0.05, 0.02], [0, 0.11, 0.02], [0.11, 0.24, 0.01], [0.27, 0.34], [0.43, 0.3], [0.51, 0.13], [0.48, -0.08], [0.35, -0.27], [0.18, -0.38], [0, -0.41], [-0.18, -0.38], [-0.35, -0.27], [-0.48, -0.08], [-0.51, 0.13], [-0.43, 0.3], [-0.27, 0.34], [-0.11, 0.24], [0, 0.11], [0.05, 0.02, 0.01], [0, -0.06, 0.02], [-0.11, -0.17, 0.02], [-0.23, -0.31, 0.02]] }],
  books: [
    { ...TEAL, path: [[0.012, -0.3], [0.1, -0.24], [0.26, -0.2], [0.42, -0.22], [0.5, -0.24], [0.515, -0.2], [0.51, 0.2], [0.5, 0.26], [0.42, 0.28], [0.26, 0.29], [0.1, 0.25], [0.012, 0.18], [0.012, -0.24]] },
    { ...TEAL, path: mirrored([[0.012, -0.3], [0.1, -0.24], [0.26, -0.2], [0.42, -0.22], [0.5, -0.24], [0.515, -0.2], [0.51, 0.2], [0.5, 0.26], [0.42, 0.28], [0.26, 0.29], [0.1, 0.25], [0.012, 0.18], [0.012, -0.24]]) },
    ...[-1, 1].flatMap((side) => [0.15, 0.04, -0.07].map((y, line) => ({ ...WHITE, bright: 0.8, path: [[side * 0.12, y + 0.02], [side * 0.26, y + 0.045], [side * (line === 2 ? 0.32 : 0.41), y + 0.035]] }))),
  ],
  flowers: [
    { ...AMBER, path: [[0.01, 0.02], [-0.13, 0.08], [-0.2, 0.2], [-0.2, 0.42], [-0.17, 0.42], [-0.1, 0.3], [-0.02, 0.46], [0.02, 0.46], [0.1, 0.3], [0.17, 0.42], [0.2, 0.42], [0.2, 0.2], [0.13, 0.08], [0.03, 0.02]] },
    { ...LEAF, path: [[0, -0.05], [0.012, -0.22], [0, -0.5]] },
    { ...LEAF, path: [[-0.03, -0.44], [-0.14, -0.36], [-0.25, -0.18], [-0.28, 0], [-0.25, 0], [-0.14, -0.12], [-0.05, -0.28]] },
    { ...LEAF, path: [[0.05, -0.36], [0.15, -0.3], [0.24, -0.16], [0.26, -0.04], [0.23, -0.04], [0.13, -0.13], [0.05, -0.24]] },
  ],
  lamps: [
    { ...WHITE, bright: 0.8, path: [[0, 0.52], [0.004, 0.4], [0, 0.3]] },
    { ...TEAL, path: bend([[0.0, 0.27], [0.1, 0.27], [0.4, -0.06], [-0.4, -0.06], [-0.1, 0.27], [-0.012, 0.27]], 0.06) },
    { ...AMBER, path: arc(0, -0.09, 0.14, Math.PI * 0.98, TAU * 1.01, 14) },
    ...[-0.62, -0.32, 0, 0.32, 0.62].map((a) => ({ ...AMBER, path: [[Math.sin(a) * 0.32, -0.1 - Math.cos(a) * 0.32], [Math.sin(a) * 0.38, -0.1 - Math.cos(a) * 0.38], [Math.sin(a) * 0.48, -0.1 - Math.cos(a) * 0.48]] })),
  ],
  tailor: [
    ...[1, -1].map((side) => ({ ...TEAL, path: [[side * 0.2, 0.5, side > 0 ? 0.014 : 0], [side * 0.1, 0.22, side > 0 ? 0.014 : 0], [0, 0, side > 0 ? 0.014 : 0], [side * -0.07, -0.14], ...arc(side * -0.19, -0.29, 0.13, side > 0 ? 0.9 : Math.PI - 0.9, side > 0 ? 0.9 + TAU * 0.96 : Math.PI - 0.9 - TAU * 0.96, 16, 0.16)] })),
    { ...WHITE, path: arc(0, -0.02, 0.022, 0, TAU * 0.97, 10) },
  ],
}

// Capitals for the tall sign, on a grid 1 wide and 1.3 high from their own foot.
const CAPITALS = {
  H: [[[0, 0], [0, 1.3]], [[1, 1.3], [1, 0]], [[0.08, 0.65], [0.92, 0.65]]],
  O: [bend([[0.5, 0], [1, 0], [1, 1.3], [0, 1.3], [0, 0]], 0.42, true)],
  T: [[[0, 1.3], [1, 1.3]], [[0.5, 1.2], [0.5, 0]]],
  E: [bend([[1, 1.3], [0, 1.3], [0, 0], [1, 0]], 0.1), [[0.1, 0.65], [0.82, 0.65]]],
  L: [bend([[0, 1.3], [0, 0], [0.95, 0]], 0.1)],
}
// One letter `size` metres wide, in as many tubes side by side as `double` says, centred on x.
export const capital = (letter, size, foot, part) => CAPITALS[letter].map((path) => ({ ...part, path: path.flatMap(([x, y], index) => {
  const at = [(x - 0.5) * size, foot + y * size]
  if (path.length !== 2 || index) return [at]
  const [ex, ey] = path[1]
  return [at, [((x + ex) / 2 - 0.5) * size, foot + ((y + ey) / 2) * size]]
}) }))
