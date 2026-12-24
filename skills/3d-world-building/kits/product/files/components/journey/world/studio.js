// The lights a photographer stands round a product, as a world's PANELS (bounce.js): a tall strip
// up and to the left that draws the long bright band down a can, a thinner one behind on the
// right for the far edge, a wide one overhead, and a large dim one by the camera that keeps metal
// from going black. Sized and set off by the product's own height, so one line lights any product
// at any scale:
//
//   import { softboxes } from "./studio.js"
//   export const PANELS = softboxes(BOTTLE.at, BOTTLE.height)
//   export const PANELS = softboxes(BOTTLE.at, BOTTLE.height, { colour: "#fff1dc", key: 1.3, turn: 0.4 })
//
// `turn` swings all of them about the product (radians), for one seen from another side; `key`,
// `edge`, `top`, `fill` are how strong each is, against 1. A world may write its own list in place of
// this (references/products.md): what is polished is only as good as what stands round it.
const BOXES = [
  { name: "key", at: [-2.5, 1.6, 1.9], size: [0.9, 3.6], power: 3.4 },
  { name: "edge", at: [2.4, 1.3, -1.7], size: [0.55, 3.4], power: 4.2 },
  { name: "top", at: [0.1, 3.3, 0.2], size: [3.2, 2], power: 1.7 },
  { name: "fill", at: [1.6, 1.2, 4.6], size: [4.2, 2.6], power: 0.42 },
]
export function softboxes([x, y, z], height, { colour = "#fff6ea", turn = 0, ...strength } = {}) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return BOXES.map(({ name, at: [dx, dy, dz], size, power }) => ({
    at: [x + (dx * c + dz * s) * height, y + dy * height, z + (dz * c - dx * s) * height],
    to: [x, y + height * 0.5, z],
    size: size.map((side) => side * height),
    color: colour,
    power: power * (strength[name] ?? 1),
  }))
}
