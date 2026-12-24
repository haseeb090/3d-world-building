// A white room with one wall open to a morning sky. It is here as the place for a piece of software to
// stand in: the app is glass (panes/screens.js), drawn by the page's own component (panes/Panes.js), and
// this is only what stands still round it. The sun comes in low through the opening, from behind the
// glass and to the left, so the slabs are lit from the back as a window is, and their colours lie on the
// floor in front of them.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. The floor is at
// y = 0; the app faces +z, and the open wall is behind it.
import { createBuilder } from "./build.js"

const WHITE = "#f4f4f2"
const PLASTER = { color: WHITE, is: "plaster", size: 2.4, rough: 0.9, bump: 0.35, dark: 0.975, light: 1.012, glow: 0.26 }
// From x, to x, how high, and the z of the room's side of the wall.
export const OPENING = [-5.5, 6, 6.6, -3]
export const FLOOR = { at: [0, 5], size: [34, 19.4], made: { color: "#dfe2e4", is: "painted", size: 9, rough: 0.42, bump: 0.2, dark: 0.985, light: 1.01 } }

const [left, right, top, wall] = OPENING
const b = createBuilder({ edge: 0.006 })
export const DEEP = 0.55 // how thick the wall is
b.box(12, 10.2, DEEP, { at: [left - 6, -0.2, wall - DEEP / 2], ...PLASTER })
b.box(14, 10.2, DEEP, { at: [right + 7, -0.2, wall - DEEP / 2], ...PLASTER })
b.box(right - left + 0.02, 10 - top, DEEP, { at: [(left + right) / 2, top, wall - DEEP / 2], ...PLASTER })
// What the light comes off, under the floor that is drawn (panes/Panes.js).
b.box(FLOOR.size[0], 0.1, FLOOR.size[1], { at: [FLOOR.at[0], -0.13, FLOOR.at[1]], color: FLOOR.made.color, rough: 0.9, edge: 0 })

export const BUILT = b.geometry()
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const MIRROR = { y: 0, strength: 0.9, scale: 0.75 }

export const SETTING = {
  sun: 1, ambient: 1, fog: 0, evenFog: true,
  shadow: [9, 14], sunAt: 40, bias: [-0.0003, 0.015], near: 0.05,
  shade: 0.4, shadeBox: [-8, -0.2, -4, 8, 6, 10], rim: 0, bounce: 1.1, soft: 2.2,
  clouds: { cover: 0.36, tall: 0.3, size: 1.5, drift: 0.8, soft: 0.8 },
  picture: { exposure: 1, contrast: 1.04, colour: 1.05, vignette: 0.06, bloom: 0.35, corners: 0.4, reach: 0.3 },
}
export const EVERYTHING = 4
