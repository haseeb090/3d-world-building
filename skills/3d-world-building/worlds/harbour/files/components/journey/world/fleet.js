// Which boats lie in the harbour, where, and how each is made fast.
//   at      [x, z] of her middle, `turn` which way her bow points (0 toward +x)
//   draws   how much water she needs; `ground`: she has not got it at low water, and leans by `lean`
//   open    a small boat, that the water moves more
//   ropes   [[from: along her and across her, 0 to 1 and -1 to 1], [to: x, y, z], how much longer
//           than taut at low water] ...
import { EDGE, SLIP } from "./bay.js"
import { DRESS, buoy, dinghy, fishingBoat } from "./boats.js"
import { PAINT } from "./gear.js"
import { DECK, STAKE } from "./world.js"

const { ochre, oxblood, white, sea, cream, deepsea, green, mustard } = PAINT

export const FLEET = [
  { at: [3.05, 3.2], turn: -Math.PI / 2, ropes: [[[0.86, 1], [...EDGE, 12], 0.25], [[0.13, 1], [...EDGE, -1.5], 0.2], [[0.5, 1], [...EDGE, 5.3], 0.2]], make: () => fishingBoat({ side: oxblood, sheer: white, rail: PAINT.varnish, bottom: "#1b2a24", number: "KV 27", house: { wall: white, roof: "#2f4a4a" }, sail: PAINT.canvas, more: DRESS.nets, seed: 3 }) },
  { at: [-2.4, -27.2], turn: Math.PI, ropes: [[[0.86, -1], [-8.4, DECK + 0.6, -29.7], 0.2], [[0.13, -1], [3.3, DECK + 0.6, -29.2], 0.2]], make: () => fishingBoat({ side: white, sheer: sea, bottom: "#5c1d17", line: sea, number: "KV 81", ink: deepsea, house: { wall: "#c9cdc6", trim: PAINT.varnish, roof: sea }, sail: null, more: DRESS.creels, seed: 5, mast: 5.6 }) },
  { at: [-3.2, -34.4], turn: Math.PI + 0.02, ropes: [[[0.86, 1], [-8.4, DECK + 0.6, -32], 0.2], [[0.13, 1], [2.4, DECK + 0.6, -31.8], 0.2]], make: () => fishingBoat({ side: sea, sheer: ochre, bottom: "#5c1d17", number: "KV 9", house: { wall: ochre, trim: white, roof: deepsea }, sail: "#a8a08c", more: DRESS.boxes, seed: 7, mast: 6.4 }) },
  { at: [-15.5, -44], turn: 2.5, ropes: [[[0.95, 0], [-20.6, 0.25, -47.6], 0.4]], make: () => fishingBoat({ side: ochre, sheer: green, bottom: "#1b2a24", house: { wall: white, roof: green }, seed: 9, near: false }) },
  { at: [1.6, -48.2], turn: 2.1, ropes: [], make: () => fishingBoat({ side: green, sheer: cream, bottom: "#5c1d17", house: { wall: cream, roof: oxblood }, seed: 11, near: false }) },
  // Open boats: one drawn up on the shingle, one at the stair's foot, one out on a running line.
  { at: SLIP, turn: 0, ground: true, draws: 0.29, lean: 0.3, open: true, ropes: [[[0.98, 0], STAKE, 0.16]], make: () => dinghy({ seed: 2 }) },
  { at: [3.7, -6.6], turn: Math.PI / 2 + 0.06, draws: 0.29, open: true, ropes: [[[0.98, 0], [...EDGE, -11.5], 0.3]], make: () => dinghy({ side: white, sheer: sea, bottom: "#5c1d17", seed: 4 }) },
  { at: [-20, -23], turn: 2.2, draws: 0.29, open: true, ropes: [[[0.98, 0], [-23.4, 0.2, -25.6], 0.5]], make: () => dinghy({ side: mustard, sheer: white, seed: 6, near: false }) },
]
for (const [x, z, color] of [[-20.8, -47.8, white], [-23.6, -25.8, PAINT.red]]) FLEET.push({ at: [x, z], turn: x, draws: 0.3, open: true, ropes: [], make: () => buoy({ color }) })
