// The paper and the twine, as plain numbers.
//
// The sheet lies flat on the counter, a rectangle with the bunch at the middle of its near edge. It closes as an
// umbrella does: every line of it that runs out from the bunch lifts, keeping its own length, and the two
// halves of the near edge come round to meet in front, one over the other. Closed, it is drawn in at the
// waist and opens over it like a trumpet, with small pleats where it is gathered.
const { PI, sin, cos, abs, exp, min, max } = Math
const mix = (a, b, t) => a + (b - a) * t
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// Half its width, how deep it is, and where it is tied: how far from the bunch along the sheet, how high over
// the counter, and how wide the waist is then.
export const SHEET = { wide: 1.1, deep: 1.22, from: 0.03, tie: 0.32, high: 0.92, waist: 0.17 }
const CORNER = Math.atan2(SHEET.wide, SHEET.deep)
export const ACROSS = 80 // cells round it, those of each side of a corner alike
export const OUT = 22 // cells from the bunch to its edge

// Which way (radians from straight back, right positive) and how far out (0 to 1) a cell's corner is.
const wayOf = (column) => {
  const third = [0.28 * ACROSS, 0.72 * ACROSS].map(Math.round)
  if (column <= third[0]) return mix(-PI / 2, -CORNER, column / third[0])
  if (column <= third[1]) return mix(-CORNER, CORNER, (column - third[0]) / (third[1] - third[0]))
  return mix(CORNER, PI / 2, (column - third[1]) / (ACROSS - third[1]))
}
const edgeOf = (way) => min(SHEET.wide / max(abs(sin(way)), 0.0001), SHEET.deep / max(cos(way), 0.0001))

// The whole sheet with `shut` 0 flat to 1 wrapped, as [x, y, z] from the foot of the bunch, row after row from the
// bunch outward, ACROSS + 1 points to a row. Written into `out` (three numbers a point). `open` 0 to 1: how
// much wider than for a small bunch it stands.
export function sheet(shut, out = new Float32Array((ACROSS + 1) * (OUT + 1) * 3), open = 0) {
  const { from, tie, high, waist } = SHEET
  for (let column = 0; column <= ACROSS; column++) {
    const way = wayOf(column)
    const side = sin(way) // -1 the left end of the near edge, 1 the right
    // The left comes over first and the right is laid on it.
    const here = ease(0.0, 1.0, shut * 1.22 - 0.11 * (1 + side))
    const edge = edgeOf(way)
    const turn = way * mix(1, 2.13, here)
    // From the tie outward, and from the tie in, each step leaning as far as the sheet has lifted.
    const steps = []
    for (let row = 0; row <= OUT; row++) steps.push(from + (edge - from) * (row / OUT))
    const lean = (s) => {
      const over = max(0, s - tie)
      const shutLean = s < tie ? PI - 0.4 * ease(0, 0.22, tie - s) : 0.24 + (0.36 + 0.3 * open) * ease(0.0, 0.45, over) + (0.34 - 0.1 * open) * ease(0.7, 1.35, over)
      return s < tie ? mix(PI / 2, PI - shutLean, here) : mix(PI / 2, shutLean, here)
    }
    const at = (s) => {
      let [r, y] = [mix(tie, waist, here), mix(0.012, high, here)]
      const count = 12
      const step = (s - tie) / count
      for (let i = 0; i < count; i++) {
        const mid = tie + step * (i + 0.5)
        const a = lean(mid)
        if (s < tie) (r += mix(1, -1, here) * step * sin(a)), (y += step * cos(a) * here)
        else (r += step * sin(a)), (y += step * cos(a))
      }
      return [r, y]
    }
    steps.forEach((s, row) => {
      let [r, y] = at(s)
      const away = abs(s - tie)
      // Gathered at the waist; creased all over; and flat it still remembers the roll at its two ends.
      const pleat = 0.05 * here * exp(-away / 0.2) * (0.35 + away * 3) * sin(turn * 9 + 1.5 * sin(turn * 2.3))
      const crease = 0.026 * here * ease(0.02, 0.5, away) * (abs(sin(turn * 2.7 + s * 3.1 + 0.6)) - 0.6 + 0.6 * abs(sin(turn * 5.3 - s * 5 + 2)) - 0.36)
      // The end laid over goes outside the one under it, and its free edge stands off a little.
      const lap = here * 0.035 * ease(0.55, 1, side) * (1 + 2.2 * ease(0.9, 1, side) * ease(0.1, 0.7, s - tie))
      r += pleat + crease + lap
      const end = ease(0.62, 1, (s * abs(side)) / SHEET.wide)
      y += (1 - here) * (0.16 * end * end + 0.004 * sin(way * 7 + s * 5))
      const point = (row * (ACROSS + 1) + column) * 3
      out[point] = r * sin(turn)
      out[point + 1] = max(0.008, y)
      out[point + 2] = -r * cos(turn)
    })
  }
  return out
}

// The twine: three times round the waist, and a bow in front. One line, from its first end to its last, as
// points from the foot of the bunch.
export function twine() {
  const { high, waist } = SHEET
  const points = []
  const r = waist + 0.034
  const TURNS = 3.25
  for (let i = 0; i <= 78; i++) {
    const u = i / 78
    const turn = PI / 2 + 0.05 + u * PI * 2 * TURNS
    points.push([cos(turn) * (r + 0.004 * sin(u * 40)), high - 0.045 + 0.09 * u + 0.006 * sin(turn * 2), sin(turn) * (r + 0.004 * sin(u * 40))])
  }
  const front = r + 0.012
  const put = (list) => list.forEach(([x, y, z]) => points.push([x, high + y, front + z]))
  put([[-0.05, 0.02, 0.005], [0.0, -0.005, 0.03]])
  put([[0.07, 0.07, 0.06], [0.2, 0.17, 0.085], [0.34, 0.175, 0.07], [0.4, 0.09, 0.05], [0.33, 0.0, 0.05], [0.17, -0.025, 0.06], [0.03, -0.005, 0.045]])
  put([[-0.09, 0.075, 0.065], [-0.23, 0.165, 0.085], [-0.37, 0.15, 0.065], [-0.41, 0.06, 0.045], [-0.32, -0.02, 0.045], [-0.16, -0.03, 0.055], [-0.02, 0.0, 0.05]])
  put([[0.035, -0.03, 0.055], [0.075, -0.13, 0.06], [0.085, -0.27, 0.04], [0.15, -0.4, 0.025], [0.17, -0.5, 0.03]])
  return points
}
// Its other end, from under the knot.
export function tail() {
  const { high, waist } = SHEET
  const front = waist + 0.046
  return [[0, 0, 0.02], [-0.04, -0.05, 0.045], [-0.075, -0.16, 0.05], [-0.14, -0.29, 0.035], [-0.135, -0.43, 0.02]].map(([x, y, z]) => [x, high + y, front + z])
}
