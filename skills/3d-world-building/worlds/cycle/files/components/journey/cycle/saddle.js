import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { createBuilder } from "../world/build.js"
import { LEATHER, THREAD, stitch } from "./bars.js"
import { brazed } from "./brazed.js"
import { CHROME, STEEL, leaning } from "./frame.js"
import { SADDLE, seat } from "./measure.js"
import { rod } from "./wheels.js"

// The saddle and its post. The saddle is one hide stretched from its nose to the plate at its back,
// riveted at both ends, over two steel rails.
// Half of it, section by section from the tail to the nose: [how far along, then its top, over the
// shoulder and down the side, as (out, up)].
const HALF = [
  [-0.1435, [0, 0.0035], [0.027, 0.0022], [0.05, -0.0042], [0.064, -0.0165], [0.0668, -0.026]],
  [-0.137, [0, 0.0115], [0.03, 0.0104], [0.0565, 0.0036], [0.0716, -0.0118], [0.0742, -0.0288]],
  [-0.108, [0, 0.0092], [0.034, 0.0076], [0.063, -0.001], [0.0782, -0.0185], [0.0792, -0.0352]],
  [-0.068, [0, 0.0028], [0.031, 0.0006], [0.0565, -0.0084], [0.07, -0.0258], [0.0716, -0.0418]],
  [-0.022, [0, -0.0014], [0.0225, -0.0036], [0.0402, -0.0126], [0.0492, -0.0302], [0.0512, -0.0452]],
  [0.028, [0, -0.0026], [0.0156, -0.0046], [0.0272, -0.0132], [0.0332, -0.0302], [0.0348, -0.0448]],
  [0.076, [0, -0.0014], [0.0122, -0.0032], [0.0212, -0.0112], [0.026, -0.0265], [0.0274, -0.0402]],
  [0.114, [0, 0.0006], [0.0112, -0.0012], [0.0192, -0.0088], [0.0236, -0.0222], [0.0246, -0.0348]],
  [0.1335, [0, -0.0008], [0.0096, -0.0026], [0.0166, -0.0096], [0.0204, -0.0212], [0.0212, -0.0312]],
  [0.1415, [0, -0.0068], [0.0062, -0.0084], [0.0108, -0.0136], [0.0134, -0.0218], [0.014, -0.0288]],
]
const hide = HALF.map(([x, ...half]) => [...half.slice(1).reverse().map(([z, y]) => [x, y, -z]), ...half.map(([z, y]) => [x, y, z])])

export function saddle() {
  const b = createBuilder({ edge: 0.0005 })
  b.group({ at: [SADDLE[0] + 0.004, SADDLE[1] + 0.0505, 0], turn: [0, 0, 0.012] }, () => {
    b.skin(hide, { thick: 0.0042, fine: [4, 4], ...LEATHER, size: 0.5, rough: 0.4 })
    // A line of thread a finger's breadth in from the edge, down one side and up the other.
    for (const side of [1, -1]) {
      const edge = new THREE.CatmullRomCurve3(hide.slice(1, 9).map((row) => {
        const [low, high] = side > 0 ? [row[8], row[7]] : [row[0], row[1]]
        return new THREE.Vector3(...low).lerp(new THREE.Vector3(...high), 0.2)
      }))
      const count = Math.round(edge.getLength() / 0.0058)
      const up = new THREE.Vector3(0, 0.09, side).normalize()
      b.add(mergeGeometries(Array.from({ length: count }, (_, index) => stitch(edge.getPointAt((index + 0.5) / count).addScaledVector(up, 0.0011), edge.getTangentAt((index + 0.5) / count), up, 0.0036))), THREAD)
    }
    const rivet = (at, turn, wide = 0.0052) => b.lathe([[wide, -0.0008], [wide, 0.0003], [wide * 0.8, 0.0013], [wide * 0.4, 0.0019], [0.00001, 0.0021]], { at, turn, sides: 20, color: "#c98a52", metal: 1, rough: 0.24 })
    for (const z of [-0.052, -0.027, 0, 0.027, 0.052]) rivet([-0.1405, 0.0042 - (z / 0.052) ** 2 * 0.0084, z], [z * -7, 0, 1.12], 0.0049)
    rivet([0.1405, -0.011, 0], [0, 0, -1.25], 0.0046)
    // The plate at the back that holds the hide wide, the nose piece, and the rails between them.
    b.skin([[-0.1375, -0.004], [-0.128, -0.0125], [-0.117, -0.0165]].map(([x, y]) => [-0.068, -0.045, 0, 0.045, 0.068].map((z) => [x, y - (z / 0.068) ** 2 * 0.019, z * (1 - (x + 0.1375) * 3)])), { thick: 0.0022, fine: [3, 5], ...STEEL })
    for (const side of [1, -1]) b.tube([[-0.124, -0.0225, 0.034], [-0.103, -0.034, 0.0305], [-0.07, -0.0552, 0.0228], [-0.036, -0.0605, 0.022], [0.026, -0.0605, 0.0215], [0.066, -0.053, 0.0165], [0.1, -0.0325, 0.0095], [0.118, -0.0225, 0.0072]].map(([x, y, z]) => [x, y, z * side]), 0.0035, { sides: 10, steps: 32, ...CHROME })
    b.box(0.022, 0.012, 0.021, { at: [0.12, -0.0268, 0], edge: 0.003, ...STEEL })
    b.round(0.0038, 0.03, { at: [0.096, -0.0212, 0], turn: [0, 0, -Math.PI / 2 - 0.05], sides: 16, ...STEEL })
  })
  // The post, its head, and the two plates and bolt that hold the rails.
  b.add(brazed([
    { points: [seat(0.5, 0), seat(0.687, 0)], radius: 0.0136 },
    { points: [seat(0.672, 0), [SADDLE[0] + 0.001, SADDLE[1] - 0.0215, 0]], radius: 0.0136 },
    { points: [[SADDLE[0] - 0.002, SADDLE[1] - 0.0205, -0.0165], [SADDLE[0] - 0.002, SADDLE[1] - 0.0205, 0.0165]], radius: 0.0112, side: [1, 0, 0], caps: 0.0012 },
  ], { fillet: 0.01 }).skin, { color: "#dcdfdf", metal: 1, rough: 0.14 })
  for (const [y, tall] of [[-0.0165, 0.0062], [-0.0085, 0.0055]]) b.box(0.04, tall, 0.054, { at: [SADDLE[0] - 0.002, SADDLE[1] + y, 0], edge: 0.0018, ...CHROME })
  rod(b, [SADDLE[0] - 0.002, SADDLE[1] - 0.034, 0], [SADDLE[0] - 0.002, SADDLE[1] + 0.001, 0], 0.0034, { sides: 14, ...STEEL })
  leaning(b, seat(0.5832), () => b.lathe([[0.0136, 0], [0.0144, 0], [0.0144, 0.0011], [0.0136, 0.0011]], { sides: 40, ...CHROME }))
  return b.geometry()
}
