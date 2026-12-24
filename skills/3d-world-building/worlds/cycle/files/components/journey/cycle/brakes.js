import { createBuilder } from "../world/build.js"
import { PULLS } from "./bars.js"
import { brazed } from "./brazed.js"
import { CHROME, STEEL } from "./frame.js"
import { FORWARD, FRONT, REAR, TRACK, UP, seatstay, steer } from "./measure.js"
import { rod } from "./wheels.js"

// A pair of arms that close on the rim, hung from one bolt over the tyre. Both brakes are one shape,
// worked out where each stands: `down` is the way the arms hang, `out` the way they stand off the
// frame, and the shoes are set where the rim's band is, along it.
const METAL = { color: "#dcdfdf", metal: 1, rough: 0.13 }
function caliper(bolt, out, down, axle, pull) {
  const b = createBuilder({ edge: 0.0006 })
  const at = (side, low, off = 0) => [bolt[0] + down[0] * low + out[0] * (0.0215 + off), bolt[1] + down[1] * low + out[1] * (0.0215 + off), side]
  // How far down the arms' plane meets the rim's band.
  const [px, py] = [at(0, 0)[0] - axle[0], at(0, 0)[1] - axle[1]]
  const half = px * down[0] + py * down[1]
  const low = -half - Math.sqrt(half * half - (px * px + py * py - TRACK * TRACK))
  const across = [...out, 0]
  const limb = (list, off, wide) => ({ points: list.map(([side, far]) => at(side, far, off)), radius: (u) => [wide(u), 0.0044 - 0.0008 * u], side: across, square: 4, caps: 0.0012 })
  b.add(brazed([
    limb([[0.0255, -0.0335], [0.018, -0.0155], [0.002, -0.004], [-0.0165, -0.0005], [-0.0285, 0.0115], [-0.0308, 0.027], [-0.0268, low + 0.002]], 0.0042, (u) => 0.0058 + 0.0026 * Math.sin(Math.PI * Math.min(1, u * 1.35))),
    { points: [at(0, 0, -0.0065), at(0, 0, 0.0095)], radius: 0.0092, side: [0, 0, 1], caps: 0.0012 },
  ], { fillet: 0.006, sides: 28, fine: 0.0024 }).skin, METAL)
  b.add(brazed([
    limb([[-0.0205, -0.0165], [-0.004, -0.0085], [0.0135, -0.0052], [0.0262, 0.0055], [0.0308, 0.0225], [0.0268, low + 0.002]], -0.0042, (u) => 0.0056 + 0.0022 * Math.sin(Math.PI * Math.min(1, u * 1.35))),
    { points: [at(0.0165, -0.004, -0.0075), at(0.0165, -0.004, 0.0085)], radius: 0.0072, side: [0, 0, 1], caps: 0.0012 },
  ], { fillet: 0.006, sides: 28, fine: 0.0024 }).skin, METAL)
  rod(b, at(0, 0, -0.026), at(0, 0, 0.0128), 0.003, { sides: 14, ...STEEL })
  for (const [side, far, off, r] of [[0, 0, 0.0106, 0.0062], [0.0165, -0.004, 0.0094, 0.0044]]) rod(b, at(side, far, off), at(side, far, off + 0.004), r, { end: r * 0.94, sides: 6, ...CHROME })
  for (const [side, far, off, r] of [[0, 0, 0.0146, 0.0058], [0.0165, -0.004, 0.0134, 0.0041]]) rod(b, at(side, far, off - 0.0001), at(side, far, off), r, { end: 0.00001, sides: 6, ...CHROME })
  // The shoes: a holder and a block of rubber each, curved along the rim.
  const middle = at(0, low)
  const start = Math.atan2(middle[1] - axle[1], middle[0] - axle[0])
  for (const side of [1, -1]) {
    const curve = (r, z, span) => Array.from({ length: 7 }, (_, step) => {
      const turn = start + ((step / 6 - 0.5) * span) / TRACK
      return [axle[0] + Math.cos(turn) * r, axle[1] + Math.sin(turn) * r, z * side]
    })
    const block = (r, z, span, wide, deep, options) => b.add(brazed([{ points: curve(r, z, span), radius: [wide, deep], square: 4, caps: 0.0009 }], { sides: 14 }).skin, options)
    block(TRACK, 0.0149, 0.055, 0.0049, 0.0025, { color: "#202021", is: "rubber", size: 0.3, rough: 0.72 })
    block(TRACK, 0.0187, 0.052, 0.0056, 0.0022, METAL)
    rod(b, at(0.0195 * side, low, side > 0 ? -0.0042 : 0.0042), at(0.0335 * side, low, side > 0 ? -0.0042 : 0.0042), 0.0031, { sides: 12, ...STEEL })
    b.lathe([[0.0056, 0], [0.0056, 0.0024], [0.0046, 0.0036], [0.0024, 0.0036], [0.0022, 0.0018], [0.00001, 0.0018]], { at: at(0.031 * side, low, side > 0 ? -0.0042 : 0.0042), turn: [(Math.PI / 2) * side, 0, 0], sides: 18, ...CHROME })
  }
  // The cable: its screw on one arm, and the bare wire down to the bolt that holds it on the other.
  const end = at(0.0255, -0.0335, 0.0042)
  rod(b, end, pull, 0.0034, { end: 0.0038, sides: 16, ...CHROME })
  rod(b, end, at(0.027, 0.0005, 0.001), 0.0008, { sides: 6, ...STEEL })
  rod(b, at(0.0268, 0.0032, -0.009), at(0.0268, 0.0032, 0.0072), 0.0038, { sides: 6, ...CHROME })
  return b.geometry()
}
const [bx, by1] = steer(0.3565)
export const frontBrake = () => caliper([bx + FORWARD[0] * 0.003, by1 + FORWARD[1] * 0.003], FORWARD, [-UP[0], -UP[1]], FRONT, PULLS.front.at)
const bridge = seatstay(0.363)
const [ux, uy] = [(seatstay(1)[0] - REAR[0]), (seatstay(1)[1] - REAR[1])]
export const rearBrake = () => caliper(bridge, [-uy, ux], [-ux, -uy], REAR, PULLS.rear.at)
