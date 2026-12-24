// A designer's table against a cobalt wall, at six times life: a sheet of paper on it is six metres
// long. It is here as an example of a product that makes itself. The sheet is not in this file:
// how it folds is arithmetic (pleats.js), and it is drawn, with the light it is lit by, by the page's
// own component (Paper.js). This is everything that stands still round it: the table, the stand the
// shade is wrapped on, the tools, two small tries, and the window the sun comes in by.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. The top of
// the table is at y = 0, the wall behind it toward -z.
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { REST, SHADE, SHEET, createPaper } from "./pleats.js"
import { write } from "./letters.js"

const TAU = Math.PI * 2

// ---------------------------------------------------------------- where the paper lies and stands
const STAND = [1.5, 0, -2.85]
export const WALL = -4.45
export const PLACES = { lies: [0.15, 0, 0.62], stands: [STAND[0], 1.02, STAND[2]] }
// The bulb, a little above the middle of the shade.
export const BULB = [STAND[0], PLACES.stands[1] + SHADE.height * 0.66, STAND[2]]

const COBALT = "#0652c4"
const LINO = "#0849ae"
const BIRCH = "#e3cda6"
const OAK = "#b98a55"
const VERMILION = "#ee4214"
const STEEL = { color: "#eceef0", is: "brushed", metal: 0.25, rough: 0.38, size: 2 }
const BRIGHT = { color: "#e3e5e8", metal: 0.85, rough: 0.24 }
export const PAPER = { color: "#f7f5f0", is: "paper", size: 3, rough: 0.86, bump: 1.5, dark: 0.9, light: 1.05 }
// The same paper lying about. Its white leans to green by a hair: in a blue room plain white goes
// mauve in its shadows. (Paper.js puts that right for the sheet itself.)
const STOCK = { ...PAPER, color: "#f1f3e7" }

const b = createBuilder({ edge: 0.012 })
const round = (w, d, r, steps = 8) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([x, z, quarter]) => Array.from({ length: steps + 1 }, (_, step) => {
  const a = ((quarter + step / steps) * Math.PI) / 2
  return [x * (w / 2 - r) + Math.cos(a) * r, z * (d / 2 - r) + Math.sin(a) * r]
}))
const circle = (r, steps = 72) => Array.from({ length: steps }, (_, step) => [Math.cos((step / steps) * TAU) * r, Math.sin((step / steps) * TAU) * r])

// ---------------------------------------------------------------- the wall and the table
const PLASTER = { color: COBALT, is: "plaster", size: 2.6, rough: 0.9, bump: 0.8, edge: 0 }
b.box(70, 190, 0.4, { at: [0, -8, WALL - 0.21], ...PLASTER })
// Desk linoleum on birch plywood, its plies showing all along the edge.
const TOP = [15, 7.1]
const middle = [0.2, 0, -0.81]
b.extrude(round(...TOP, 0.32), 0.03, { at: [middle[0], -0.03, middle[2]], color: LINO, is: "rubber", size: 3, rough: 0.4, bump: 0.5, edge: 0.008 })
for (let ply = 0; ply < 11; ply++) {
  const pale = ply % 2 === 0
  b.extrude(round(TOP[0] - (pale ? 0 : 0.008), TOP[1] - (pale ? 0 : 0.008), 0.32), 0.019, { at: [middle[0], -0.05 - ply * 0.02, middle[2]], color: pale ? BIRCH : "#b98f5d", is: "wood", size: 2, rough: 0.6 })
}

// It is the top of a plan chest: shallow drawers for sheets this size, blue on the same pale board, a
// finger hole in the head of each. A tall window sees down its front.
const FRONT = middle[2] + TOP[1] / 2 - 0.2
b.box(TOP[0] - 0.5, 5.7, FRONT - WALL - 0.4, { at: [middle[0], -6, (FRONT + WALL) / 2 - 0.1], color: "#052358", rough: 0.9, edge: 0 })
const [across, tall] = [4.78, 0.5]
const drawer = [[across / 2, tall / 2], [-across / 2, tall / 2], [-across / 2, -tall / 2], ...Array.from({ length: 17 }, (_, step) => {
  const a = Math.PI * (1 - step / 16)
  return [Math.cos(a) * 0.2, Math.sin(a) * 0.2 - tall / 2]
}), [across / 2, -tall / 2]]
for (let row = 0; row < 9; row++) for (let column = -1; column <= 1; column++) {
  b.group({ at: [middle[0] + column * 4.85, -0.55 - tall / 2 - row * 0.57, FRONT - 0.1], turn: [Math.PI / 2, 0, 0] }, () => {
    b.extrude(drawer, 0.086, { color: BIRCH, is: "wood", size: 2, rough: 0.6, edge: 0 })
    b.extrude(drawer, 0.014, { at: [0, 0.086, 0], color: LINO, is: "rubber", size: 3, rough: 0.45, bump: 0.5, edge: 0.004 })
  })
}

// The wall as it is seen, the ceiling and the floor: Paper.js draws them, for the light the shade
// throws on them. (The one above stands just behind, for the light that is worked out from BUILT.)
const r = createBuilder({ edge: 0 })
r.box(70, 190, 3, { at: [0, -8, WALL - 1.5], ...PLASTER })
r.box(70, 0.2, 44, { at: [0, 7.8, WALL + 22], ...PLASTER })
r.box(70, 0.2, 40, { at: [0, -6.2, 8], color: "#0a2f78", rough: 0.9 })
export const ROOM = r.geometry()

// ---------------------------------------------------------------- the stand
b.group({ at: STAND }, () => {
  b.extrude(circle(0.5), 0.17, { color: OAK, is: "wood", size: 2.2, rough: 0.42, edge: 0.03 })
  // The bulb: a globe of white glass.
  const globe = []
  const [r, up] = [0.225, BULB[1]]
  for (let step = 0; step <= 22; step++) {
    const a = -1.13 + (step / 22) * (Math.PI / 2 + 1.13)
    globe.push([Math.max(0.0001, Math.cos(a) * r), up + Math.sin(a) * r])
  }
  b.lathe([[0.09, up - r * 1.3], [0.092, up - r * 1.02], ...globe], { sides: 56, color: "#fff6e6", rough: 0.2, glow: 3.2 })
})

// What holds the bulb and the shade is a thing of its own: the bulb is so near and so wide that
// none of it would throw a shadow anyone could see, so its lamps are not shown it (Paper.js).
const h = createBuilder({ edge: 0.012 })
// Where the ring stands, and how wide it is: just inside the creases that fold in, at that height.
export const RING = PLACES.stands[1] + SHADE.height * 0.3
export const ROUND = SHADE.inner * Math.sqrt(1 - 4 * 0.3 * 0.7 * Math.sin(SHADE.twist / 2) ** 2) - 0.02
h.group({ at: STAND }, () => {
  h.round(0.085, 0.035, { at: [0, 0.17, 0], ...BRIGHT, edge: 0.01 })
  h.cylinder(0.034, 0.034, RING - 0.17, { at: [0, 0.17, 0], sides: 24, ...BRIGHT })
  // The ring the shade is wrapped on, below its waist, on three arms.
  h.tube(circle(ROUND, 48).map(([x, z]) => [x, RING, z]), 0.013, { closed: true, steps: 144, sides: 10, ...BRIGHT })
  for (let arm = 0; arm < 3; arm++) {
    const a = 0.6 + (arm / 3) * TAU
    h.tube([[0.05, RING + 0.05, 0], [0.3, RING + 0.04, 0], [ROUND, RING, 0]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), 0.012, { steps: 16, sides: 8, ...BRIGHT })
  }
  // Turned oak between two steel collars.
  const top = BULB[1] - 0.3
  h.lathe([[0.0001, RING - 0.03], [0.07, RING - 0.03], [0.07, RING + 0.09], [0.0001, RING + 0.09]], { sides: 40, ...BRIGHT, edge: 0.01 })
  h.lathe([[0.0001, RING + 0.09], [0.105, RING + 0.09], [0.125, top - 0.02], [0.0001, top - 0.02]], { sides: 48, color: OAK, is: "wood", size: 1.4, rough: 0.45, edge: 0.015 })
  h.lathe([[0.0001, top - 0.02], [0.118, top - 0.02], [0.118, top + 0.03], [0.0001, top + 0.03]], { sides: 40, ...BRIGHT, edge: 0.008 })
})
export const HOLDER = h.geometry()

// Its cord, woven, vermilion: the one hot colour in the room. It wanders off the back of the table.
const cord = [[-0.44, 0.05, 0.12], [-0.6, 0.028, 0.17], [-0.95, 0.024, 0.34], [-1.4, 0.024, 0.3], [-1.72, 0.024, -0.08], [-2.05, 0.024, -0.42], [-2.4, 0.024, -0.36], [-2.68, 0.024, -0.56], [-2.78, 0.024, -1.0], [-2.78, 0.022, -1.42], [-2.78, -0.05, -1.55], [-2.78, -0.9, -1.56]]
b.group({ at: STAND }, () => {
  b.tube(cord, 0.024, { steps: 170, sides: 10, color: VERMILION, is: "twill", size: 1.1, with: "#a92410", bump: 0.6 })
})

// ---------------------------------------------------------------- the tools
// A steel rule, its marks cut and inked.
b.group({ at: [-4.35, 0, 0.62], turn: Math.PI / 2 + 0.19 }, () => {
  b.box(2.35, 0.012, 0.21, { ...STEEL, edge: 0.003, size: 3 })
  b.round(0.032, 0.0125, { at: [1.08, 0.0002, 0], color: "#0b3d9c", rough: 0.8, edge: 0.001, sides: 28 })
  for (let mark = 0; mark <= 70; mark++) {
    const long = mark % 10 === 0 ? 0.075 : mark % 5 === 0 ? 0.055 : 0.034
    b.box(0.0035, 0.0006, long, { at: [-1.13 + mark * 0.03, 0.0119, 0.102 - long / 2], color: "#17191d", rough: 0.8, edge: 0 })
    if (mark % 10 === 0 && mark < 70) write(b, String(mark / 10), { at: [-1.13 + mark * 0.03 + 0.02, 0.0125, 0.028], turn: [-Math.PI / 2, 0, 0], size: 0.045, weight: 0.13, deep: 0.0006, align: "left", color: "#17191d", rough: 0.8 })
  }
})

// A bone folder: what presses the creases. Flat, one end round and one end drawn to a point.
b.group({ at: [1.15, 0, 2.32], turn: 0.09 }, () => {
  const outline = []
  for (let step = 0; step <= 14; step++) {
    const a = Math.PI / 2 + (step / 14) * Math.PI
    outline.push([-0.5 + Math.cos(a) * 0.075, Math.sin(a) * 0.085])
  }
  outline.push([0.1, -0.078], [0.38, -0.05], [0.53, -0.012], [0.545, 0.004], [0.52, 0.02], [0.36, 0.05], [0.08, 0.078])
  b.extrude(outline, 0.032, { color: "#efe6d0", rough: 0.32, is: "plastic", size: 2, edge: 0.013 })
})

// A pencil with six sides, sharpened by hand.
b.group({ at: [2.95, 0.036, 2.42], turn: -0.3 }, () => {
  b.group({ turn: [0, 0, Math.PI / 2] }, () => {
    b.cylinder(0.04, 0.04, 1.02, { at: [0, -0.5, 0], sides: 6, flat: true, color: "#f2efe8", rough: 0.4 })
    b.cylinder(0.0405, 0.0405, 0.09, { at: [0, -0.5, 0], sides: 6, flat: true, color: VERMILION, rough: 0.4 })
    b.cylinder(0.013, 0.039, 0.15, { at: [0, 0.52, 0], sides: 24, color: "#d9b27c", is: "wood", size: 0.8 })
    b.cylinder(0.002, 0.0135, 0.05, { at: [0, 0.67, 0], sides: 16, color: "#24262b", rough: 0.45 })
  })
})

// ---------------------------------------------------------------- paper that is not the sheet
// The two ends cut off square stock to give the sheet its lean: long thin triangles, not quite flat.
// One still lies where it was cut.
const offcut = (at, turn) => b.group({ at, turn }, () => {
  const [w, h] = [Math.abs(SHEET.lean) * 1.1, SHEET.high]
  b.skin(Array.from({ length: 13 }, (_, step) => {
    const v = step / 12
    const lift = 0.012 + 0.16 * Math.max(0, v - 0.55) ** 2
    return [0, 0.5, 1].map((a) => [a * w * Math.max(0.004, 1 - v), lift + 0.02 * a * v, h * (0.5 - v)])
  }), { thick: 0.007, fine: 1, ...STOCK })
})
offcut([-3.72, 0, 0.66], 0.02)
offcut([5.5, 0, 0.8], -2.6)

// Two small tries, folded from the same lines: one stands, one has rolled over.
const tried = (pose, options) => {
  const paper = createPaper(1)
  paper.set({ ...REST, curl: 0, ...pose }, { lies: [0, 0, 0], stands: [0, 0, 0] })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(paper.position.slice(), 3))
  geometry.setAttribute("normal", new THREE.BufferAttribute(paper.normal.slice(), 3))
  geometry.setAttribute("uv", new THREE.BufferAttribute(paper.flat.slice(), 2))
  b.add(geometry, { wrap: { u: 1, v: 1 }, ...STOCK, size: 1.5, through: 0.25, ...options })
}
tried({ pleat: 1, tip: 1, roll: 1, move: 1 }, { at: [3.1, 0, -2.45], scale: 0.34, turn: 0.4 })
tried({ pleat: 1, tip: 1, roll: 1, move: 1 }, { at: [4.5, 0.28, -2.6], scale: 0.235, turn: [Math.PI / 2, 0.9, 0] })

// More of the same stock, squared up at the back of the table.
for (let sheet = 0; sheet < 9; sheet++) {
  b.box(2.05, 0.0075, 1.5, { at: [4.6 + 0.02 * Math.sin(sheet * 2.4), sheet * 0.0085, -2.95 + 0.018 * Math.cos(sheet * 3.1)], turn: -0.12 + 0.012 * Math.sin(sheet * 1.7), ...STOCK, edge: 0 })
}

export const BUILT = b.geometry()

// The window the sun comes in by, out of the picture on the left: only its shadow is seen. It lays
// one slanting patch of light over the table and up the wall, behind the stand.
const w = createBuilder({ edge: 0 })
const SIDE = -8.9
w.box(0.05, 24, 9, { at: [SIDE, -2, -1.42 - 4.5] })
w.box(0.05, 12, 16, { at: [SIDE, 11.4, 6.58] })
w.box(0.05, 14, 0.055, { at: [SIDE, -2, -0.62] })
export const WINDOW = w.geometry()
export const MIRROR = { y: 0, strength: 0.45, scale: 0.6, reach: 0.012 }

// Hard light from the left, low, as from a tall window: it draws every line on the paper.
export const SETTING = {
  sun: 1, ambient: 1, fog: 0, shadow: [7, 9.5], sunAt: 16, bias: [-0.0003, 0.024], near: 0.05, evenFog: true, soft: 1.25,
  shadeBox: [-7.6, -0.3, WALL - 0.1, 7.6, 4.2, 3], bounce: 1, rim: 0,
  picture: { exposure: 1.1, contrast: 1.06, colour: 1.04, bloom: 0.45, reach: 0.22, corners: 0.4, vignette: 0.2 },
}
export const LAMPS = []
export const AIR = []
export const EVERYTHING = 4
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
