// Where the rails run: one curve on the plan, measured in metres from the tunnel's mouth. Below 0 is
// inside the rock, 0 to VIADUCT crosses the gorge, and the rest is the ledge round to the halt and on
// up the valley. The rails, the stonework, the masts, the cut in the hillside and every bogie of the
// train are all placed from it, so they cannot disagree. The heads of the rails are at y = 0.
import { smoothstep } from "./terrain.js"

export const VIADUCT = 150
export const HALT = [246, 336] // the platform, from end to end
export const DECK = 0.42 // and how high it is over the rails

// How sharply it bends, by the metre: left to right across the gorge, on round to face up the
// valley, straight at the halt, then away along the slope.
const BENDS = [[-4, VIADUCT + 2, -1 / 105], [VIADUCT + 2, 224, -1 / 92], [352, 470, -1 / 260], [500, 640, 1 / 210]]
const bend = (s) => BENDS.reduce((sum, [from, to, much]) => sum + much * smoothstep(from - 5, from + 5, s) * (1 - smoothstep(to - 5, to + 5, s)), 0)

const FROM = -170
const TO = 800
const points = new Float64Array((TO - FROM + 1) * 3) // x, z, heading, every metre
{
  const middle = VIADUCT / 2 - FROM
  const walk = (way) => {
    let [x, z, turn] = [0, 0, 0]
    for (let index = middle; index >= 0 && index <= TO - FROM; index += way) {
      points.set([x, z, turn], index * 3)
      const half = turn + (way * bend(FROM + index + way * 0.25)) / 2
      x += way * Math.cos(half)
      z += way * Math.sin(half)
      turn += way * bend(FROM + index + way * 0.5)
    }
  }
  walk(1)
  walk(-1)
}

// The place `s` metres along, `off` metres to the right of it as the train goes and `up` over the rails.
export function onLine(s, off = 0, up = 0) {
  const { x, z, turn } = lineAt(s)
  return [x - Math.sin(turn) * off, up, z + Math.cos(turn) * off]
}
export function lineAt(s) {
  const at = Math.min(TO - FROM - 1.001, Math.max(0, s - FROM))
  const [a, u] = [Math.floor(at) * 3, at % 1]
  const read = (k) => points[a + k] + (points[a + 3 + k] - points[a + k]) * u
  return { x: read(0), z: read(1), turn: read(2) }
}
// A part built along +x is turned to lie along the line by this (radians about y).
export const yaw = (s) => -lineAt(s).turn

// How far a place is from the line and where along it that is, for the ground it is cut into.
export function nearLine(x, z, from = FROM, to = TO) {
  let best = Infinity
  let at = from
  const look = (start, end, step) => {
    for (let s = Math.max(FROM, start); s <= Math.min(TO - 1, end); s += step) {
      const index = Math.round(s - FROM) * 3
      const far = (points[index] - x) ** 2 + (points[index + 1] - z) ** 2
      if (far < best) [best, at] = [far, s]
    }
  }
  look(from, to, 16)
  look(at - 16, at + 16, 1)
  const index = Math.round(at - FROM) * 3
  const [dx, dz, turn] = [x - points[index], z - points[index + 1], points[index + 2]]
  return { off: -Math.sin(turn) * dx + Math.cos(turn) * dz, s: at + Math.cos(turn) * dx + Math.sin(turn) * dz, away: Math.sqrt(best) }
}
