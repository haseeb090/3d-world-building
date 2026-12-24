// A bottle of scent in clear shallow water, at about twenty times life. The bottle, the water and what
// stands in it are drawn by this site's own component (../scent/Scent.js). What is here stands in for
// them, out of sight inside them, so that the world's light knows there is pale sand under everything
// and stone in it; and the reeds. Nothing of the stones goes under the water here: there each is seen
// where the water bends it to, and what stood inside it would not be.
import { createBuilder } from "./build.js"
import { grass } from "./flora.js"
import { SLAB, STONES } from "../scent/still.js"

export const EVERYTHING = 3.9

const b = createBuilder()
b.box(36, 0.1, 12, { at: [9, -0.62, 1.5], color: "#d8d6c4" })
for (const { at, size, shade } of STONES) b.ball(1, { at: [at[0], 0, at[2]], scale: [size[0] * 0.75, (at[1] + size[1] * 0.7) / 2, size[2] * 0.75], color: shade > 0.7 ? "#6d7069" : "#2a3130" })
b.cylinder(SLAB.wide * 0.8, SLAB.wide * 0.8, 0.2, { at: [SLAB.at[0], SLAB.top - 0.3, SLAB.at[2]], scale: [1, 1, 0.7], color: "#7f8178" })
export const BUILT = b.geometry()

const rush = { height: 0.95, blades: 15, spread: 0.15, width: 0.011, bend: 0.14, colors: ["#35583a", "#86a85a", "#a9b476"] }
// Too fine for a shadow: it would only be scratches on the sand.
export const SCATTER = [
  { geometry: grass({ seed: 3, ...rush }), shadow: false, spots: [{ at: [5.0, -0.3, -4.4], scale: 3.5 }, { at: [-5.6, -0.4, -4.6], scale: 3.8, turn: 1 }, { at: [12.8, -0.3, -2.8], scale: 3.4, turn: 2 }, { at: [23.2, -0.3, -3.6], turn: 0.4, scale: 3.8 }, { at: [15.0, -0.3, -3.1], turn: 5, scale: 3.3 }, { at: [5.85, -0.3, -3.5], turn: 3, scale: 3.8 }, { at: [11.9, -0.3, -5.2], turn: 4, scale: 3 }] },
  { geometry: grass({ seed: 8, ...rush }), shadow: false, spots: [{ at: [6.55, -0.35, -4.7], turn: 2.2, scale: 3.4 }, { at: [-6.6, -0.4, -3.9], turn: 0.3, scale: 4.2 }, { at: [13.6, -0.3, -3.3], turn: 1.4, scale: 3.2 }, { at: [25.3, -0.35, -3.1], turn: 2.6, scale: 4.2 }] },
]

export const TERRAIN = null
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const MIRROR = { y: 0, strength: 1, scale: 1, reach: 0.02 }
export const SETTING = {
  near: 0.08, sunAt: 40, shadow: [11, 16], bias: [-0.0004, 0.02], fog: 1, mist: 0, floor: 0, sunHaze: 0, wind: 0.12,
  shadeBox: [4, -0.7, -3, 12, 2, 3], bounce: 1, rim: 0,
  picture: { exposure: 1, contrast: 1.15, colour: 1.05, bloom: 0.16, vignette: 0.14, corners: 0.25, reach: 0.25 },
}
