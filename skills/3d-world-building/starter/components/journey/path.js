// A camera path: keys of { t, pos, look, fov } joined by a spline that knows how far apart in
// time its keys are, and never overshoots them. Keys bunched together or spread out leave the
// speed steady, and a fast stretch running into a slow one does not carry on past the key and
// come back. Keys must be in increasing t.
function hermite(p0, p1, m0, m1, u) {
  const u2 = u * u
  const u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1
}

// The slope at a key, from the runs either side of it: their average, held to three times the
// gentler one, and flat where the path turns round.
function slope(into, out) {
  if (into * out <= 0) return 0
  const limit = 3 * Math.min(Math.abs(into), Math.abs(out))
  return Math.sign(into) * Math.min(Math.abs(into + out) / 2, limit)
}

export function samplePath(keys, t, pos, look) {
  const last = keys.length - 1
  let index = 0
  while (index < last - 1 && t > keys[index + 1].t) index += 1
  const a = keys[index]
  const b = keys[Math.min(index + 1, last)]
  const span = Math.max(b.t - a.t, 1e-6)
  const u = Math.min(1, Math.max(0, (t - a.t) / span))
  const before = keys[Math.max(index - 1, 0)]
  const after = keys[Math.min(index + 2, last)]
  for (const list of ["pos", "look"]) {
    const target = list === "pos" ? pos : look
    for (let axis = 0; axis < 3; axis++) {
      const run = (b[list][axis] - a[list][axis]) / span
      const into = before === a ? run : (a[list][axis] - before[list][axis]) / Math.max(a.t - before.t, 1e-6)
      const out = after === b ? run : (after[list][axis] - b[list][axis]) / Math.max(after.t - b.t, 1e-6)
      target[axis] = hermite(a[list][axis], b[list][axis], slope(into, run) * span, slope(run, out) * span, u)
    }
  }
  // A stop: two keys that look the same way from where they stand. The look point then rides
  // with the camera, so the view cannot turn between them, whatever the rail does before and
  // after. (Left to its own spline it drifts a little wherever the next move turns sharply.)
  if (a !== b && [0, 1, 2].every((axis) => Math.abs(a.look[axis] - a.pos[axis] - (b.look[axis] - b.pos[axis])) < 1e-9)) {
    for (let axis = 0; axis < 3; axis++) look[axis] = pos[axis] + a.look[axis] - a.pos[axis]
  }
  const fovA = a.fov ?? 50
  const fovB = b.fov ?? 50
  return fovA + (fovB - fovA) * (u * u * (3 - 2 * u))
}

// ---------------------------------------------------------------- the pace of a rail
// How much the picture changes along a rail, in degrees of view for each beat of travel: the turn
// of the view, the travel across what is looked at, and the lens, taken as one. The timeline is
// held to a speed by it (store's stepRide), so a move plays as a steady pan however hard the
// page is scrolled. Tabulated once for each rail: `rate(t)` is that pace, and `edge(t)` how many
// degrees of view lie between t and the nearest place the rail rests.
const PACE_STEP = 0.01
const REST = 12 // degrees a beat: slower than this is a dwell
const DEGREES = 180 / Math.PI
const paces = new WeakMap()

export function pacePath(keys) {
  let pace = paces.get(keys)
  if (pace) return pace
  const count = Math.ceil(keys[keys.length - 1].t / PACE_STEP) + 1
  const rates = new Float32Array(count)
  const edges = new Float32Array(count)
  const sample = (t) => {
    const pos = [0, 0, 0]
    const look = [0, 0, 0]
    const fov = samplePath(keys, t, pos, look)
    const dir = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]]
    const reach = Math.hypot(dir[0], dir[1], dir[2]) || 1
    // How far off the thing looked at lies: down the view to the ground, and never nearer than
    // a building across the street. Travel shifts the picture by its length over that distance.
    const depth = Math.min(4000, Math.max(40, pos[1] / Math.max(-dir[1] / reach, 0.12)))
    return { pos, dir: dir.map((value) => value / reach), depth, fov }
  }
  let from = sample(0)
  for (let index = 0; index < count; index++) {
    const to = sample((index + 1) * PACE_STEP)
    const turn = Math.acos(Math.min(1, Math.max(-1, from.dir[0] * to.dir[0] + from.dir[1] * to.dir[1] + from.dir[2] * to.dir[2]))) * DEGREES
    const travel = (Math.hypot(to.pos[0] - from.pos[0], to.pos[1] - from.pos[1], to.pos[2] - from.pos[2]) / Math.min(from.depth, to.depth)) * DEGREES
    rates[index] = Math.hypot(turn, travel, (to.fov - from.fov) / 2) / PACE_STEP
    from = to
  }
  let run = 0
  for (let index = 0; index < count; index++) edges[index] = run = rates[index] < REST ? 0 : run + rates[index] * PACE_STEP
  run = 0
  for (let index = count - 1; index >= 0; index--) edges[index] = Math.min(edges[index], (run = rates[index] < REST ? 0 : run + rates[index] * PACE_STEP))
  const read = (table) => (t) => {
    const x = Math.min(count - 1, Math.max(0, t / PACE_STEP - 0.5))
    const index = Math.floor(x)
    return table[index] + (table[Math.min(index + 1, count - 1)] - table[index]) * (x - index)
  }
  pace = { rate: read(rates), edge: read(edges) }
  paces.set(keys, pace)
  return pace
}

export const clamp01 = (value) => Math.min(1, Math.max(0, value))

export const smooth = (edge0, edge1, value) => {
  const u = clamp01((value - edge0) / (edge1 - edge0))
  return u * u * (3 - 2 * u)
}

// 0 until `born`, then up to 1 over `span` beats, with a small spring past it on the way.
export function pop(t, born, span = 0.3) {
  const u = clamp01((t - born) / span) - 1
  return Math.max(0.0001, 1 + 2.1 * u * u * u + 1.1 * u * u)
}

// 0 outside [start, end], 1 in the middle, eased over `soft` beats at each end.
export const window01 = (start, end, soft, value) => smooth(start, start + soft, value) * (1 - smooth(end - soft, end, value))
