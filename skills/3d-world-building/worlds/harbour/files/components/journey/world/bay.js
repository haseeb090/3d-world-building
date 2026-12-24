// The lie of the bay: where the rock comes down to the water, how deep the harbour is, and where
// the things stand that several files ask for. Metres; y = 0 is low water; the open sea is toward -z.
import { ramp } from "../journeys/rig.js"
import { createNoise, smoothstep } from "./terrain.js"

export const QUAY = { x: 5, top: 4.1, from: 34, to: -12, back: 15 } // its face looks toward -x
export const STAIRS = { from: -11.2, to: -2.6, deep: 1.45 } // cut into the quay: its head and foot, as z
export const EDGE = [4.9, 4.13] // where a rope from a boat comes over the edge of the quay: x and y
export const SLIP = [9.2, -18.95] // where a boat is drawn up on the shingle: x and z
export const LIGHT = { at: [-17, 5.2, -104], lamp: 19.2 } // the lighthouse's foot, and how high its lamp stands over that
// Where the sun stands in the morning, over the water beside the quay, and at the end of the day, low
// over the firth behind the light: how far it is turned about the harbour (radians, a journey's
// `sunSpin`) and how high (theme.js, `sunY`). The clouds are lit once for each (shared/clouds.js).
export const SUN = [{ spin: -0.62, high: 0.3 }, { spin: -2.9, high: 0.07 }]
// The breakwater's line, from the headland to the light.
export const MOLE = [[-5.4, -76], [-8, -86], [-11.6, -95.4], [-15.2, -101]]

const noise = createNoise(23)
const { layered } = noise
export { noise }

// The foot of the rock, as x for every z: the town stands on what is to the right of it.
const FOOT = [[-190, 120], [-125, 44], [-106, 14], [-95, -2], [-86, -9], [-76, -9], [-64, -3], [-52, 5], [-40, 11], [-27, 14.5], [-12, 16], [-6, 19], [60, 20]]
export const foot = (z) => (ramp(FOOT, z - 5) + ramp(FOOT, z) * 2 + ramp(FOOT, z + 5)) / 4 + 2.4 * (layered(z / 9, 4.2, 2) - 0.5)

// Gneiss: it goes up from the water in broken ledges, and lies back into a hill.
function rock(x, z) {
  const past = x - foot(z)
  if (past < -18) return -99 // the bottom of the sea lies higher
  const inland = past + 5 * (layered(x / 13, z / 13, 3) - 0.5)
  let y = inland < 0 ? inland * 0.85 : inland < 5 ? inland * 1.15 : 5.75 + 27 * (1 - Math.exp(-(inland - 5) / 46)) + (inland - 5) * 0.09
  const shift = 2.2 * layered(x / 10 + 40, z / 10, 2)
  const course = y / 1.5 + shift
  y = y * 0.42 + 0.58 * 1.5 * (Math.floor(course) + smoothstep(0.5, 0.92, course - Math.floor(course)) - shift)
  return y + 1.5 * (layered(x / 4.5, z / 4.5, 4) - 0.5)
}

// How open to the sea a place is: 0 behind the breakwater, 1 outside it.
export function openAt(x, z) {
  const line = (x + 7) * 0.93 + (z + 78) * 0.36 // how far to the seaward side of the breakwater, above 0
  return Math.max(smoothstep(1, 16, line) * smoothstep(-74, -92, z), smoothstep(-102, -150, z), smoothstep(-34, -95, x) * 0.85)
}

// The bottom: shelving away from the quay, a bank of shingle in the corner at its end.
export function bed(x, z) {
  const deep = -2.4 - 1.9 * smoothstep(3, -18, x) - 6 * openAt(x, z) + 0.8 * (layered(x / 6, z / 6, 3) - 0.5)
  const cove = smoothstep(-31, -24.5, z) * (1 - smoothstep(-11.9, -10.8, z))
  const bank = ramp([[-3, -2.6], [2, -1.5], [8, 0.35], [15, 2.9], [18, 3.6]], x + 1.4 * (layered(x / 8, z / 8, 2) - 0.5)) + 0.22 * (layered(x / 1.7, z / 1.7, 2) - 0.5)
  return deep + (bank - deep) * cove
}

// The moor behind the town. (What stands over the water is in fells.js.)
const mound = (x, z, [cx, cz, wide, deep, high, turn = 0]) => {
  const [dx, dz] = [x - cx, z - cz]
  const [a, c] = [(dx * Math.cos(turn) + dz * Math.sin(turn)) / wide, (dz * Math.cos(turn) - dx * Math.sin(turn)) / deep]
  const far = a * a + c * c
  if (far > 4) return -20
  const own = (scale) => layered(x / (wide * scale) + cx, z / (deep * scale * 1.3) + cz, 4)
  return high * (1.15 * Math.exp(-far * 1.6) - 0.15) * (0.5 + 0.75 * own(0.3) + 0.5 * (own(0.11) - 0.5))
}
const MOOR = [[230, -190, 130, 170, 82, 0.2], [190, 60, 110, 130, 58, 0]]

export function natural(x, z) {
  const land = rock(x, z)
  const near = land > 4 ? land : Math.max(land, bed(x, z)) // (no bed reaches higher than 4)
  if (x > -75 && x < 60 && z > -150) return near
  return Math.max(near, ...MOOR.map((one) => mound(x, z, one)))
}
