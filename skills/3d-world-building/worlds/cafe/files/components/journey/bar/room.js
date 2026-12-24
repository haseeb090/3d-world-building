// The measures of the bar, in metres. What is built (world/world.js), what stands on the counter
// (Bar.js), what the chrome gives back (reflect.js) and the camera all read them from here.
// Plain numbers, so the tests can load it.

export const ROOM = { west: -4.6, east: 6.4, back: -2.9, front: 6.8, high: 4.3 }

// Three arched windows in the west wall, by the z of their middles.
export const WINDOWS = { at: [-1.35, 1.0, 3.35], wide: 1.8, sill: 0.5, spring: 2.7, thick: 0.4 }

// The counter: its front runs along z = 0 from the right, sweeps round a quarter circle and goes
// back to the wall.
export const COUNTER = { high: 1.08, deep: 0.74, round: 1.2, turn: -0.5, far: 5.2, top: 0.05, over: 0.035 }

// Points along a line `out` metres in front of the counter's face (behind it, below 0), each with
// the way it faces and how far along it is: { x, z, nx, nz, s }.
export function counterLine(out = 0, pace = 0.1, { from = COUNTER.far, back = ROOM.back } = {}) {
  const { round, turn } = COUNTER
  const line = []
  let s = 0
  const put = (x, z, nx, nz) => {
    const last = line[line.length - 1]
    if (last) s += Math.hypot(x - last.x, z - last.z)
    line.push({ x, z, nx, nz, s })
  }
  const run = (length, make) => {
    const steps = Math.max(1, Math.round(length / pace))
    for (let step = line.length ? 1 : 0; step <= steps; step++) make(step / steps)
  }
  run(from - turn, (u) => put(from + (turn - from) * u, out, 0, 1))
  run(((round + out) * Math.PI) / 2, (u) => {
    const a = (u * Math.PI) / 2
    put(turn - Math.sin(a) * (round + out), -round + Math.cos(a) * (round + out), -Math.sin(a), Math.cos(a))
  })
  run(-round - back, (u) => put(turn - round - out, -round + (back + round) * u, -1, 0))
  return line
}

// The machine stands on the bend, turned toward the room.
export const MACHINE = { at: [-0.98, COUNTER.high, -0.56], turn: 0.25 }

// The way to the sun: low, through the windows. home.js turns the engine's sun round to it.
export const SUN_SPIN = -0.52

// The pastries: where each stand is, how wide, how high its plate, and the size of the glass over it.
export const STANDS = {
  caneles: { at: [-0.25, COUNTER.high, -0.41], r: 0.106, high: 0.135, dome: [0.093, 0.135] },
  croissants: { at: [0.1, COUNTER.high, -0.34], r: 0.17, high: 0.05, dome: [0.154, 0.2] },
  tarts: { at: [0.5, COUNTER.high, -0.33], r: 0.146, high: 0.045, dome: [0.131, 0.125] },
}
// The tables by the windows, each with its chairs: [x, z, the way it faces]. The first is where the
// cup is taken to, and stands so that a bar of the window lays its shadow across the marble.
export const TABLES = [
  { at: [-3.36, 0, 0.68], chairs: [[-3.325, 1.62, Math.PI + 0.1], [-3.99, 0.56, 1.5]] },
  { at: [-3.42, 0, -1.28], chairs: [[-3.3, -1.86, 0.2], [-2.86, -0.86, -2.2]] },
  { at: [-4.2, 0, 2.78], chairs: [[-4.2, 3.4, Math.PI - 0.1]] },
]
// Where the cup stands on it.
export const SERVED = [TABLES[0].at[0] + 0.02, 0.7515, TABLES[0].at[2] - 0.05]
