// Four photographs, each stood up in its own depth (the depth kit): a lake at first light, a gorge,
// a forest at dawn, ridges at blue hour. Nothing else is built for the ride: the photographs are the
// world. The second page has a dark room of its own, where the lake stands taken apart on a bench.
//
// The photographs are stand-ins, made for this example: put the owner's own in their place
// (references/depth.md: which photographs work, how their depth is made and how they are cut).
import { createBuilder } from "./build.js"

// ---------------------------------------------------------------- the photographs
// Each is flown in its own metres, from where it was taken (journeys/home.js, `eyes`). What the
// camera passes closest to in one stays in front of the next: the larch, the gorge's walls, the ferns.
const file = (id) => `/depth/${id}/layers.json`

// The middle of the larch's trunk, from its root up, in the lake's metres.
const TRUNK = [[1.5, -1.18, -2.85], [1.58, -0.81, -2.86], [1.67, -0.47, -2.89], [1.8, -0.1, -2.91], [1.8, 0.72, -2.93], [1.72, 1.03, -2.84], [1.66, 1.37, -2.8], [1.61, 2.01, -2.81], [1.58, 2.29, -2.81]]

export const DEPTHS = [
  { id: "lake", layers: file("lake"), fov: 53, near: 2, far: 320, front: ["rocks", "larch"], mist: { colour: "#cfd8e2", floor: -1.6, top: 5 } },
  // Seen past the larch's trunk, on its right, until the trunk has gone by.
  { id: "gorge", layers: file("gorge"), fov: 62, near: 1.25, far: 34, front: ["left", "right", "wall", "moss"], door: { of: "lake", line: TRUNK }, mist: { colour: "#d5d9c4", floor: -1.5, top: 0.7 }, sun: { from: [0.56, 0.2], colour: "#fff3d2" } },
  // Seen between the gorge's walls, from where its river comes out.
  { id: "forest", layers: file("forest"), fov: 46, near: 1.8, far: 50, front: ["leaves", "spray"], door: { of: "gorge", line: [[-20, -0.2, -20], [20, -0.2, -20]], shore: true, soft: 0.05 }, mist: { colour: "#dccd97", floor: -3, top: 40 }, sun: { from: [0.99, 0.05], colour: "#fff2cc", bars: 0.7, reach: 0.9 } },
  { id: "ridges", layers: file("ridges"), fov: 32, near: 4, far: 228, mist: { colour: "#7f9cc4", floor: -12, top: 6 }, sun: { from: [0.43, 0.205], colour: "#ffc765" } },
].map((plate) => ({ past: 0.25, edge: 0.05, pointer: 0.03, fills: true, ...plate }))
export const EVERYTHING = 3.9

// ---------------------------------------------------------------- the room
// Off to one side, where the ride never looks. Each of the lake's sheets is a plate of glass, as large as
// it must be to be seen whole from one place: the ring at the near end (world/Plates.js prints them).
//   apart   metres from the ring to each plate, the nearest first
//   sky     how much more sky than the photograph's own frame has, in heights of it
export const ROOM = { at: [400, 1.25, 0], apart: [0.5, 0.72, 1.04, 1.5], fov: 53, shape: 1.5, sky: 0.2 }
const TALL = Math.tan((ROOM.fov * Math.PI) / 360)
const [X, EYE] = ROOM.at
const PAINT = { wall: "#33414f", floor: "#1b2129", iron: "#191c20", brass: "#c79f56", brassDark: "#8d6a34", glass: "#8fc4ba" }
const brass = { color: PAINT.brass, is: "brushed", rough: 0.24, metal: 1 }
const iron = { color: PAINT.iron, is: "cast", rough: 0.42, metal: 0.7 }

const b = createBuilder({ edge: 0.0015 })
// A round room whose floor runs up into its wall, so that nothing stands behind the plates.
const cove = Array.from({ length: 13 }, (_, k) => [4.7 + 1.5 * Math.sin((k * Math.PI) / 24), 1.5 - 1.5 * Math.cos((k * Math.PI) / 24)])
b.lathe([[0.001, 9], [6.2, 9], ...cove.reverse(), [0.001, 0]], { at: [X, 0, -1], color: PAINT.wall, paint: (x, y) => (y < 0.4 ? PAINT.floor : PAINT.wall), rough: 0.5, sides: 96 })
b.group({ at: [X, 0, 0] }, () => {
  // The bench: an iron beam on two feet, a brass rail let into it.
  const [front, back] = [0.16, -1.72]
  const middle = (front + back) / 2
  b.box(0.1, 0.05, front - back, { ...iron, at: [0, 0.3, middle], edge: 0.004 })
  b.box(0.034, 0.008, front - back - 0.03, { ...brass, at: [0, 0.35, middle] })
  for (const z of [front - 0.16, back + 0.16]) {
    b.lathe([[0.03, 0.02], [0.022, 0.06], [0.018, 0.16], [0.024, 0.27], [0.04, 0.3]], { ...iron, at: [0, 0, z] })
    b.box(0.62, 0.022, 0.05, { ...iron, at: [0, 0, z], edge: 0.008 })
    for (const x of [-0.28, 0.28]) b.round(0.022, 0.012, { ...brass, at: [x, 0.022, z], edge: 0.003 })
  }
  // Each thing on it stands on one post, held where it is by a screw.
  const post = (z, top) => {
    b.box(0.092, 0.05, 0.062, { ...brass, at: [0, 0.352, z], edge: 0.004 })
    b.round(0.017, 0.026, { color: PAINT.brassDark, is: "knurl", rough: 0.3, metal: 1, at: [0.046, 0.377, z], turn: [0, 0, -Math.PI / 2], edge: 0.003 })
    b.round(0.017, 0.03, { ...brass, at: [0, 0.4, z], edge: 0.004 })
    b.cylinder(0.0085, 0.0085, top - 0.42, { color: PAINT.brass, rough: 0.22, metal: 1, at: [0, 0.42, z] })
    b.round(0.014, 0.034, { ...brass, at: [0, top - 0.034, z], edge: 0.004 })
  }
  // The ring to look through.
  post(0, EYE - 0.077)
  b.lathe([[0.07, -0.007], [0.078, -0.009], [0.081, 0], [0.078, 0.009], [0.07, 0.007], [0.068, 0], [0.07, -0.007]], { color: PAINT.brass, rough: 0.22, metal: 1, at: [0, EYE, 0], turn: [Math.PI / 2, 0, 0], sides: 72 })
  // The plates' stands, and the polished edges of the glass.
  for (const far of ROOM.apart) {
    const half = TALL * ROOM.shape * far
    const foot = EYE - TALL * far
    const top = EYE + TALL * far * (1 + 2 * ROOM.sky)
    const thin = 0.004 * far
    post(-far, foot - 0.02)
    b.box(half * 1.3, 0.017, 0.02, { ...brass, at: [0, foot - 0.02 - thin, -far], edge: 0.003 })
    const pane = { color: PAINT.glass, rough: 0.12, glow: 0.12, edge: 0 }
    for (const side of [-1, 1]) b.box(thin, top - foot + 2 * thin, 0.006, { ...pane, at: [side * (half + thin / 2), foot - thin, -far] })
    for (const y of [foot - thin, top]) b.box(half * 2, thin, 0.006, { ...pane, at: [0, y, -far] })
  }
})
export const BUILT = b.geometry()

export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
export const LAMPS = [
  { at: [X + 2.6, 4.2, 1.8], aim: [-2.7, -3.4, -2.6], wide: 0.42, soft: 0.8, color: "#ffe6c2", power: 120, reach: 16, shadow: true },
  { at: [X - 1.4, 4.6, -1.8], aim: [-3.4, -3, -3.2], wide: 0.8, soft: 1, color: "#86aede", power: 150, reach: 18 },
]
export const PANELS = [
  { at: [X + 2.4, 3.6, 2.4], to: [X, 0.9, -0.8], size: [0.5, 2.6], color: "#fff0d8", power: 3 },
  { at: [X - 3.6, 2.2, 0.6], to: [X, 0.9, -0.8], size: [0.5, 3], color: "#a9c8ec", power: 1.6 },
  { at: [X, 4.4, -1], to: [X, 0.5, -1], size: [1.6, 3], color: "#dfe9f4", power: 0.9 },
]
// The photographs bring their own light, and none of this touches them: it is the room's.
export const SETTING = {
  sun: 0, ambient: 0.22, fog: 0, mist: 0, sunHaze: 0, shadow: [4, 8], sunAt: 9, bias: [-0.0003, 0.01], near: 0.05,
  shadeBox: [X - 2.4, -0.1, -2.6, X + 2.4, 2.3, 0.9], bounce: 1, rim: 0,
  picture: { exposure: 1.1, contrast: 1.06, colour: 1, bloom: 0.4, reach: 0.12, corners: 0.6, vignette: 0.12 },
}
