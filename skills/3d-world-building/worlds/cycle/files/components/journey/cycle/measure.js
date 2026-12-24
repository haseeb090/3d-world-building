// The bicycle's own measurements, in metres: x is the way it goes, y up, z to its right, which is the
// side its chain is on and the side a bicycle is looked at from. It stands on y = 0. Everything in
// this folder is worked out from these, so that what should meet does.
const turn = (degrees) => (degrees * Math.PI) / 180
const LEAN = turn(73) // the head tube and the seat tube both lean back to this
export const UP = [-Math.cos(LEAN), Math.sin(LEAN)]
export const FORWARD = [Math.sin(LEAN), Math.cos(LEAN)] // square to it

export const TYRE = 0.34 // from the axle to the ground
export const RIM = 0.3168 // to the rim's outer edge
export const TRACK = 0.3107 // to the middle of the band the brakes take hold of
export const REAR = [-0.4192, TYRE]
export const BOTTOM = [0, 0.27] // the axle the cranks turn on
export const FRONT = [0.5808, TYRE] // a metre from the rear one
export const LINE = 0.043 // how far out the chain runs
export const CRANK = 0.17

// Places on the two leaning lines: so many metres up it, so many forward of it, and so far out.
const on = (from) => (up, forward = 0, z = 0) => [from[0] + UP[0] * up + FORWARD[0] * forward, from[1] + UP[1] * up + FORWARD[1] * forward, z]
const RAKE = 0.045 // how far the front axle stands ahead of the line it is steered about
export const steer = on([FRONT[0] - FORWARD[0] * RAKE, FRONT[1] - FORWARD[1] * RAKE])
export const seat = on(BOTTOM)
// And on the lines from the rear axle: along a chain stay (from the cranks), up a seat stay.
const between = (a, b) => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [(b[0] - a[0]) / long, (b[1] - a[1]) / long, long]
}
const [cx, cy, chainLong] = between(BOTTOM, REAR)
export const CHAINSTAY = chainLong
export const chainstay = (along, z = 0) => [BOTTOM[0] + cx * along, BOTTOM[1] + cy * along, z]
const CLUSTER = seat(0.55)
const [sx, sy, seatLong] = between(REAR, CLUSTER)
export const SEATSTAY = seatLong
export const seatstay = (up, z = 0) => [REAR[0] + sx * up, REAR[1] + sy * up, z]

// Where the bars are held, and the saddle.
const [hx, hy] = steer(0.6055)
export const CLAMP = [hx + 0.1, hy, 0]
export const SADDLE = seat(0.703)
