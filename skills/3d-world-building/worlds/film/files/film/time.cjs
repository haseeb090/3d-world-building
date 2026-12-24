// How things move from one picture to the next.
// A curve through [t, ...values], without a corner at any of them.
function along(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1)
  const last = keys.length - 1
  if (t >= keys[last][0]) return keys[last].slice(1)
  const k = keys.findIndex(([at]) => at > t) - 1
  const [p, q] = [keys[k], keys[k + 1]]
  const span = q[0] - p[0]
  const u = (t - p[0]) / span
  // Finite differences, held flat where the curve turns, so it never runs past a value.
  const slope = (at, c) => {
    if (at === 0 || at === last) return 0
    const [before, after] = [(keys[at][c] - keys[at - 1][c]) / (keys[at][0] - keys[at - 1][0]), (keys[at + 1][c] - keys[at][c]) / (keys[at + 1][0] - keys[at][0])]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  }
  return p.slice(1).map((from, c) => {
    const to = q[c + 1]
    return from * (1 + 2 * u) * (1 - u) ** 2 + slope(k, c + 1) * span * u * (1 - u) ** 2 + to * u * u * (3 - 2 * u) + slope(k + 1, c + 1) * span * u * u * (u - 1)
  })
}
const ramp = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
// From rest to rest: a quarter to gather speed, a half at one speed, a quarter to slow down.
const travel = (u) => (u < 0.25 ? (u * u * 8) / 3 : u > 0.75 ? 1 - ((1 - u) * (1 - u) * 8) / 3 : (4 * u - 0.5) / 3)
const mixColour = (a, b, u) => a.map((value, k) => value + (b[k] - value) * u)

module.exports = { along, ramp, travel, mixColour }
