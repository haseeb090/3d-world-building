// The board's copper. A trace is a line of [x, z] points, and it is laid as a board's are: straight,
// with turns of an eighth of a circle, side by side with its neighbours, and never touching one.
//
//   bundle({ spine, count, pitch, from, to, tune, wide, tone, flow })
//                one line drawn, `count` traces laid along it. `from` and `to` { wide, run } spread
//                its ends to a row of pads `wide` apart, after `run` metres straight out of them;
//                `slant` ends each lane so many metres short of the last; `tune` waves them
//   createRoom() what is taken on the board, so that whatever is laid next can ask first
//   stray()      a short trace that finds its own way out of a pad, and ends in a via
//   ribbons()    the traces as one mesh, each point knowing how far along its trace it is: that is
//                all a pulse of light needs (Board.js)
//
// Plain JavaScript, so the tests can hold that no two traces touch (circuit.test.mjs).

const unit = ([ax, az], [bx, bz]) => {
  const long = Math.hypot(bx - ax, bz - az) || 1
  return [(bx - ax) / long, (bz - az) / long]
}
const side = ([x, z]) => [z, -x]

// A line `by` metres to the side of another, turning where it turns.
export function beside(line, by) {
  return line.map((point, index) => {
    const before = side(index ? unit(line[index - 1], point) : unit(point, line[1]))
    const after = side(index < line.length - 1 ? unit(point, line[index + 1]) : unit(line[index - 1], point))
    const share = by / (1 + before[0] * after[0] + before[1] * after[1])
    return [point[0] + (before[0] + after[0]) * share, point[1] + (before[1] + after[1]) * share]
  })
}

// From a row of pads in to the lanes: straight out, then across. Each starts across at the same
// distance, so none meets the next.
function fan(at, way, off, { wide, run }, pitch) {
  const across = side(way)
  const place = (along, by) => [at[0] + way[0] * along + across[0] * by, at[1] + way[1] * along + across[1] * by]
  const gap = Math.abs(off * (wide - pitch))
  return gap < 1e-6 ? [place(0, off * wide)] : [place(0, off * wide), place(run, off * wide), place(run + gap, off * pitch)]
}

// Metres along a line, at each of its points.
export function metres(line) {
  const runs = [0]
  for (let at = 1; at < line.length; at++) runs.push(runs[at - 1] + Math.hypot(line[at][0] - line[at - 1][0], line[at][1] - line[at - 1][1]))
  return runs
}

// The light a trace throws round itself is far wider than its turns, its fans and its waves, and would
// fold over itself in them. It is drawn along a plainer line `under` the trace, each point of which is
// as far along as the trace has come there. What the trace is longer by lies in its waves.
function glowing(under, line, waves) {
  const far = ([ax, az], [bx, bz]) => Math.hypot(ax - bx, az - bz)
  let plain = under.filter((point, at) => !at || at === under.length - 1 || (far(point, under[at - 1]) > 0.4 && far(point, under.at(-1)) > 0.4))
  if (waves) {
    const way = unit(plain[0], plain[1])
    plain = [plain[0], ...waves.map((along) => [plain[0][0] + way[0] * along, plain[0][1] + way[1] * along]), ...plain.slice(1)]
  }
  const [runs, long] = [metres(plain), metres(line).at(-1)]
  const [more, share] = [long - runs.at(-1), long / runs.at(-1)]
  return { line: plain, runs: runs.map((run, at) => (waves ? run + (at > 1 ? more : 0) : run * share)) }
}

// Waves in the first straight of a trace, which make it as long as its neighbours, so that what they
// carry arrives together.
function waved(line, { start, waves, tall, step = 0.062 }) {
  const way = unit(line[0], line[1])
  const across = side(way)
  const c = 0.02
  const points = []
  for (let wave = 0; wave < waves; wave++) {
    const u = start + wave * 2 * step
    for (const [along, by] of [[0, 0], [c, c], [c, tall - c], [2 * c, tall], [step, tall], [step + c, tall - c], [step + c, c], [step + 2 * c, 0]]) {
      points.push([line[0][0] + way[0] * (u + along) + across[0] * by, line[0][1] + way[1] * (u + along) + across[1] * by])
    }
  }
  return { line: turned([line[0], ...points, ...line.slice(1)]), from: start, to: start + waves * 2 * step }
}

// Corners turned, not mitred, as copper is etched.
function turned(line, radius = 0.05) {
  return line.flatMap((point, index) => {
    if (!index || index === line.length - 1) return [point]
    const [back, on] = [line[index - 1], line[index + 1]]
    const [a, b] = [unit(point, back), unit(point, on)]
    if (a[0] * b[0] + a[1] * b[1] < -0.999) return []
    const r = Math.min(radius, Math.hypot(back[0] - point[0], back[1] - point[1]) * 0.45, Math.hypot(on[0] - point[0], on[1] - point[1]) * 0.45)
    const [p, q] = [a, b].map((way) => [point[0] + way[0] * r, point[1] + way[1] * r])
    return [p, [(p[0] + q[0]) / 4 + point[0] / 2, (p[1] + q[1]) / 4 + point[1] / 2], q]
  })
}

export function bundle({ spine, count, pitch = 0.075, from, to, tune, slant = 0, ...rest }) {
  return Array.from({ length: count }, (_, lane) => {
    const off = lane - (count - 1) / 2
    let line = beside(spine, off * pitch)
    // Each ends `slant` metres short of the one before.
    const [last, way] = [line.at(-1), unit(line.at(-1), line.at(-2))]
    line = [...line.slice(0, -1), [last[0] + way[0] * lane * slant, last[1] + way[1] * lane * slant]]
    const under = line
    if (from) line = [...fan(spine[0], unit(spine[0], spine[1]), off, from, pitch), ...line.slice(1)]
    if (to) line = [...line.slice(0, -1), ...fan(spine.at(-1), unit(spine.at(-1), spine.at(-2)), -off, to, pitch).reverse()]
    const waves = tune && waved(line, tune(lane))
    const made = waves ? waves.line : turned(line)
    return { line: made, glow: glowing(under, made, waves && [waves.from, waves.to]), wide: 0.028, tone: 0, flow: 1, lane, ...rest }
  })
}

// What is taken, as discs in squares of ground: a pad is a few of them, a trace a string of them.
const SQUARE = 0.25
export function createRoom() {
  const squares = new Map()
  let widest = 0
  const key = (x, z) => Math.floor(x / SQUARE) * 4096 + Math.floor(z / SQUARE)
  const room = {
    take(x, z, r, owner) {
      widest = Math.max(widest, r)
      const at = key(x, z)
      if (!squares.has(at)) squares.set(at, [])
      squares.get(at).push([x, z, r, owner])
    },
    // How much room there is round a place, up to `most` metres, leaving out what belongs to `owner`.
    round(x, z, most, owner) {
      let left = most
      const reach = Math.ceil((most + widest) / SQUARE)
      for (let i = -reach; i <= reach; i++) {
        for (let j = -reach; j <= reach; j++) {
          for (const [ox, oz, r, whose] of squares.get(key(x + i * SQUARE, z + j * SQUARE)) || []) {
            if (owner === undefined || whose !== owner) left = Math.min(left, Math.hypot(ox - x, oz - z) - r)
          }
        }
      }
      return left
    },
    takeLine(line, r, owner) {
      for (const [x, z] of along(line, 0.04)) room.take(x, z, r, owner)
    },
    takeBox(x, z, w, d, owner) {
      const r = Math.min(w, d, 0.12) / 2
      const [across, down] = [w, d].map((size) => Math.max(1, Math.ceil((size - 2 * r) / (r * 1.5))))
      for (let i = 0; i <= across; i++) for (let j = 0; j <= down; j++) room.take(x - w / 2 + r + ((w - 2 * r) * i) / across, z - d / 2 + r + ((d - 2 * r) * j) / down, r, owner)
    },
  }
  return room
}

// Places along a line, `step` metres apart.
export function along(line, step) {
  const out = [line[0]]
  for (let index = 1; index < line.length; index++) {
    const [a, b] = [line[index - 1], line[index]]
    const pieces = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let piece = 1; piece <= pieces; piece++) out.push([a[0] + ((b[0] - a[0]) * piece) / pieces, a[1] + ((b[1] - a[1]) * piece) / pieces])
  }
  return out
}

const EIGHTH = Math.SQRT1_2
const veer = ([x, z], way) => [(x - z * way) * EIGHTH, (z + x * way) * EIGHTH]

// Out of a pad the way it points, across, and on again: as far as there is room, and a via where
// it stops. `runs` are its three straights, `bend` 1 or -1. Neighbours given the same numbers lie side
// by side. `owner` is whose pads it may pass. Gives back { line, wide, via }, or null for want of room.
export function stray(room, at, way, { runs, bend, wide = 0.026, clear = 0.028, owner }) {
  const steps = [[...at, 0]]
  let going = way
  walk: for (const [leg, run] of runs.entries()) {
    if (leg) going = veer(going, leg === 1 ? bend : -bend)
    for (let gone = 0; gone < run; gone += 0.03) {
      const [x, z] = steps.at(-1)
      const next = [x + going[0] * 0.03, z + going[1] * 0.03, leg]
      if (room.round(next[0], next[1], 0.12, owner) < wide / 2 + clear) break walk
      steps.push(next)
    }
  }
  // Back to the last place with room for a via.
  while (steps.length > 9 && room.round(...steps.at(-1).slice(0, 2), 0.14, owner) < 0.05 + clear) steps.pop()
  if (steps.length < 10) return null
  const line = steps.filter((step, index) => !index || index === steps.length - 1 || steps[index + 1][2] !== step[2]).map(([x, z]) => [x, z])
  const via = line.at(-1)
  room.takeLine(line, wide / 2)
  room.take(...via, 0.05)
  const made = turned(line)
  return { line: made, glow: glowing(line, made), wide, via }
}

// Every trace as a raised ribbon with sloping sides. `route` holds, for each point: metres along; the
// whole length (below 0 where the light runs the other way); the trace's `group`, and past the point how
// far it is out of step there; its tone, and 2 more where it leads home. `across` runs from -1 to 1.
// `spread` metres to each side it is a flat strip and no ribbon; `glow` lays it for the light round it.
export function ribbons(routes, { high = 0.006, spread = 0, glow = false } = {}) {
  const [position, normal, route, across, corners] = [[], [], [], [], []]
  // Seen from the end: up one side, over the top, down the other.
  const shape = spread ? [[-1, 0, 0], [1, 0, 0]] : [[-1, 0, -0.75], [-0.7, 1, -0.12], [0.7, 1, 0.12], [1, 0, 0.75]]
  for (const { wide, tone, flow, group, home, ...trace } of routes) {
    const { line, runs = metres(line) } = glow ? trace.glow : trace
    const long = runs.at(-1)
    const half = spread || wide / 2
    line.forEach((point, at) => {
      const before = side(at ? unit(line[at - 1], point) : unit(point, line[1]))
      const after = side(at < line.length - 1 ? unit(point, line[at + 1]) : unit(line[at - 1], point))
      const share = 1 / Math.max(0.5, 1 + before[0] * after[0] + before[1] * after[1])
      const out = [(before[0] + after[0]) * share, (before[1] + after[1]) * share]
      // A spread strip runs on past both its ends, as the light does.
      const past = spread && (at === 0 ? -spread : at === line.length - 1 ? spread : 0)
      const way = past ? unit(line[Math.max(0, at - 1)], line[Math.max(1, at)]) : [0, 0]
      for (const [by, up, lean] of shape) {
        position.push(point[0] + out[0] * by * half + way[0] * past, up * high, point[1] + out[1] * by * half + way[1] * past)
        const [nx, nz] = [out[0] * lean, out[1] * lean]
        const size = Math.hypot(nx, 1 - Math.abs(lean) * 0.6, nz)
        normal.push(nx / size, (1 - Math.abs(lean) * 0.6) / size, nz / size)
        route.push(runs[at] + past, long * flow, group, tone + (home ? 2 : 0))
        across.push(by)
      }
      if (!at) return
      const here = position.length / 3 - shape.length
      const back = here - shape.length
      for (let strip = 0; strip < shape.length - 1; strip++) corners.push(back + strip, here + strip, back + strip + 1, back + strip + 1, here + strip, here + strip + 1)
    })
  }
  return { position, normal, route, across, corners }
}
