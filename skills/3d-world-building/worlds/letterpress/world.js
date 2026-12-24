import { createBuilder, seeded } from "./build.js"
import { HEAD, HIGH, LINES, RULES, SHEET, SMALL, cut, letterSolid } from "./type.js"

// A small print shop, about eight times life: the forme, big maple letters and small lead ones
// locked in an iron chase on the bed of a hand press; the brayer that inks it; the iron cylinder
// that rolls over the paper; cabinets of type behind. The sheet, the wet ink and the prints hung up
// to dry are drawn by Press.js, from the same letters (type.js).
//
// The bed lies on y = 0 and type stands HIGH above it. The reader is toward +z, the window to -x.

const random = seeded(7)
const some = (list) => list[Math.floor(random() * list.length)]
const PI = Math.PI

// ---------------------------------------------------------------- what things are made of
const MAPLE = { is: "wood", size: 0.8, rough: 0.38, bump: 0.2, dark: 0.7, light: 1.12 }
const OAK = { is: "wood", size: 5, rough: 0.5 }
const IRON = { is: "cast", size: 2.2, color: "#3a3734", rough: 0.5 }
const STEEL = { is: "brushed", size: 4, color: "#8d8f91", rough: 0.34 }
const BRASS = { is: "polished", color: "#d2a650", rough: 0.3 }
const LEADEN = { is: "cast", size: 1.2, color: "#8b9095", rough: 0.46 }
// The faces of one fount: some letters worked harder than others, and are browner for it.
const FACES = ["#cfa46b", "#a8743f", "#d6b07a", "#8f6236", "#c1905a", "#b5814a", "#9c6d3e"]
// What each letter has printed before, left in its cut sides.
const STAINS = ["#35476b", "#4a3c30", "#74331f", "#5d4a2c", "#6b4628", "#7d5a26"]
const GROUNDS = ["#7b5735", "#86613c", "#70502f", "#8d6843"]

const b = createBuilder({ edge: 0.008 })

// ---------------------------------------------------------------- the forme
const DEEP = 0.062 // how far a wooden letter stands off its block
const FLOOR = HIGH - DEEP
LINES.forEach(({ letters, y, high }, line) => {
  letters.forEach((placed, index) => {
    const [face, stain, ground] = [some(FACES), some(STAINS), some(GROUNDS)]
    const block = { ...MAPLE, at: [placed.x + placed.wide / 2, 0, HEAD + y + high / 2] }
    b.box(placed.wide - 0.004, FLOOR, high + 0.062, { ...block, color: ground, rough: 0.7, bump: 0.6, dark: 0.55, edge: 0.005, grain: "z" })
    if (placed.d) b.add(letterSolid(placed, DEEP, 0.007, 14), { ...MAPLE, ...cut(FLOOR), paint: (px, py, pz) => (pz > DEEP * 0.8 ? face : stain), color: face, grain: "y", vary: 1.4 })
  })
})
// The lead lines, a sort for each letter, and the strips that keep the lines apart.
for (const line of SMALL) for (const placed of line) {
  const high = placed.up * 1000
  b.box(placed.wide - 0.002, HIGH - 0.035, high, { ...LEADEN, at: [placed.x + placed.wide / 2, random() * 0.002, HEAD + placed.y + high * 0.3], edge: 0.004 })
  if (placed.d) b.add(letterSolid(placed, 0.035, 0.0011, 4), { ...LEADEN, ...cut(HIGH - 0.035), color: "#8f959b", rough: 0.55 })
}
for (const [x, y, w, h] of RULES) b.box(w, HIGH, h, { ...BRASS, at: [x, 0, HEAD + y], edge: 0.003 })
const crownOf = LINES[0].y + LINES[0].high
for (const [y, h] of [[LINES[1].y - 0.038, 0.012], [LINES[0].y - 0.038, 0.012], [crownOf + 0.047, 0.02], [crownOf + 0.118, 0.012], [-1.553, 0.03], [-1.6, 0.012]]) b.box(2.72, 0.11, h, { ...LEADEN, at: [0, 0, HEAD + y], edge: 0.002 })

// The chase, and what is wedged between it and the type: wood furniture and steel quoins.
const OPEN = [-1.66, -1.9, 1.66, 2.12]
const rounded = ([x0, z0, x1, z1], r) => [[x1 - r, z0, -PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, PI / 2], [x0 + r, z0 + r, PI]].flatMap(([cx, , a], corner) => {
  const cz = corner === 0 || corner === 3 ? z0 + r : z1 - r
  return Array.from({ length: 6 }, (_, step) => [cx + Math.cos(a + (step / 5) * (PI / 2)) * r, cz + Math.sin(a + (step / 5) * (PI / 2)) * r])
})
b.extrude(rounded([-1.98, -2.22, 1.98, 2.44], 0.07), 0.155, { ...IRON, holes: [rounded(OPEN, 0.03)], edge: 0.014 })
const FURNITURE = ["#8a5630", "#a06a3a", "#74472a", "#94602f", "#7f5230"]
const furniture = (x0, z0, x1, z1, h = 0.12) => b.box(x1 - x0 - 0.006, h, z1 - z0 - 0.006, { ...MAPLE, color: some(FURNITURE), at: [(x0 + x1) / 2, 0, (z0 + z1) / 2], edge: 0.007 })
const foot = HEAD - 2.0
const crown = HEAD + SMALL[0][0].y + 0.2
furniture(-1.64, foot - 0.02, -1.5, crown + 0.02, 0.125)
furniture(-1.5, foot, -1.37, crown, 0.118)
furniture(1.37, foot, 1.5, crown, 0.122)
furniture(-1.64, OPEN[1] + 0.01, -0.3, foot - 0.02, 0.12)
furniture(-0.3, OPEN[1] + 0.01, 1.64, foot - 0.02, 0.116)
furniture(-1.64, crown + 0.02, 0.5, crown + 0.2, 0.124)
furniture(0.5, crown + 0.02, 1.5, crown + 0.2, 0.119)
furniture(-1.2, crown + 0.2, 1.64, crown + 0.27, 0.12)
// A quoin: two wedges that slide past each other, toothed where the key turns them.
function quoin(x, z, turn) {
  b.group({ at: [x, 0, z], turn }, () => {
    const teeth = (side) => Array.from({ length: 9 }, (_, k) => { const px = -0.17 + k * 0.0425; return [[px - 0.014, side * 0.004], [px, side * 0.016], [px + 0.014, side * 0.004]] }).flat()
    b.extrude([[-0.24, -0.066], [0.24, -0.066], [0.24, -0.02], ...teeth(-1).reverse(), [-0.24, 0.006]], 0.13, { ...STEEL, color: "#9b9d9f", edge: 0.004 })
    b.extrude([[-0.2, 0.066], [-0.2, 0.012], ...teeth(1), [0.27, -0.006], [0.27, 0.066]].reverse(), 0.126, { ...STEEL, color: "#7f8183", edge: 0.004 })
  })
}
for (const x of [-0.85, 0.75]) quoin(x, OPEN[3] - 0.075, 0)
for (const z of [-0.9, 0.7]) quoin(1.582, z, PI / 2)

// ---------------------------------------------------------------- the press
// Its bed, the two rails the cylinder runs on, and the racks its gears climb along.
b.box(5.3, 0.5, 19.2, { ...STEEL, color: "#5d6062", rough: 0.4, at: [0, -0.5, 2.4], edge: 0.02, grain: "z" })
b.box(5.0, 1.1, 18.8, { ...IRON, color: "#262a33", at: [0, -1.6, 2.4], edge: 0.04 })
for (const [x, z] of [[-2.1, -6.2], [2.1, -6.2]]) b.box(0.7, 5.6, 0.7, { ...IRON, color: "#262a33", at: [x, -7.2, z], edge: 0.06 })
for (const side of [-1, 1]) {
  b.box(0.2, HIGH, 19.2, { ...STEEL, color: "#a9abad", rough: 0.24, at: [side * 2.36, 0, 2.4], edge: 0.008, grain: "z" })
  const PITCH = 0.11
  const tooth = (k) => [[k * PITCH, 0.06], [k * PITCH + 0.018, 0.13], [k * PITCH + 0.05, 0.13], [k * PITCH + 0.068, 0.06]]
  b.add(rackOf(Array.from({ length: 150 }, (_, k) => tooth(k)).flat(), 0.16), { ...STEEL, color: "#77797b", at: [side * 2.57, 0, 9.5], turn: PI / 2 })
}
function rackOf(top, wide) {
  const c = createBuilder()
  const outline = [[top[0][0], -0.02], ...top, [top.at(-1)[0], -0.02]]
  c.extrude(outline.map(([x, y]) => [x, -y]), wide)
  const g = c.geometry()
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name)
  return g.rotateX(PI / 2).translate(0, 0, -wide / 2)
}

// ---------------------------------------------------------------- the ink
// On a table by the window: a stone slab the ink is rolled out on, its tin, and the knife. The film
// of ink itself is drawn by Press.js, wet.
export const SLAB = { at: [-4.7, 0.02, -3.7], wide: 2.7, long: 3.0 }
b.box(3.6, 0.16, 5.4, { ...OAK, size: 3, color: "#6b4629", at: [-4.75, -0.26, -4], edge: 0.03, grain: "z" })
b.box(3.2, 0.7, 5.0, { ...OAK, size: 3, color: "#573821", at: [-4.75, -0.96, -4], edge: 0.02, grain: "z" })
for (const x of [-6.2, -3.3]) for (const z of [-6.35, -1.65]) b.box(0.34, 6.9, 0.34, { ...OAK, color: "#573821", at: [x, -7.2, z], edge: 0.03 })
b.box(SLAB.wide, 0.12, SLAB.long, { is: "marble", size: 2, color: "#cfcabd", rough: 0.4, at: [SLAB.at[0], SLAB.at[1] - 0.12, SLAB.at[2]], edge: 0.02 })
tin(-5.75, -0.1, -6.05, 0.46, 0.5, "#e2361a", true)
tin(-4.75, -0.1, -6.2, 0.4, 0.62, "#1d4fd6")
tin(-3.75, -0.1, -6.15, 0.42, 0.44, "#e8aa1c")
// (a tin wears its own colour, and shows it where it is open)
function tin(x, y, z, r, h, color, open = false) {
  b.group({ at: [x, y, z] }, () => {
    b.lathe([[0.0001, 0], [r, 0], [r, h], [r - 0.02, h + 0.02], [r - 0.035, h], [r - 0.035, h - 0.05], [0.0001, h - (open ? 0.12 : 0.03)]], { is: "brushed", color: "#a9abab", rough: 0.3, sides: 48, edge: 0.008 })
    b.lathe([[r + 0.004, h * 0.14], [r + 0.004, h * 0.86]], { sides: 48, is: "card", color, rough: 0.55 })
    if (open) b.lathe([[r - 0.04, h - 0.1], [r * 0.5, h - 0.085], [0.0001, h - 0.1]], { sides: 36, is: "rubber", color, rough: 0.2 })
  })
}

// ---------------------------------------------------------------- the room
b.slab(180, 80, { is: "planks", size: 6, color: "#4a3626", at: [0, -7.2, 0] })
b.box(180, 26, 0.4, { is: "plaster", size: 6, color: "#4a606c", at: [0, -7.2, -16.6], edge: 0 })
// Cabinets of type: shallow drawers, each with a brass frame for its label and a pull.
function cabinet(x, z, tone) {
  b.group({ at: [x, 0, z] }, () => {
    b.box(5.5, 8.6, 3, { ...OAK, color: tone, at: [0, -7.2, -0.12], edge: 0.03 })
    b.box(5.8, 0.18, 3.5, { ...OAK, color: tone, at: [0, 1.4, 0], edge: 0.05 })
    for (let row = 0; row < 11; row++) {
      const y = 0.92 - row * 0.46
      b.box(5.1, 0.4, 0.14, { ...OAK, color: tone, at: [0, y, 1.42], edge: 0.02, vary: 2 })
      for (const px of [-1.35, 1.35]) {
        b.box(0.62, 0.2, 0.03, { ...BRASS, at: [px, y + 0.11, 1.49], edge: 0.012 })
        b.box(0.5, 0.12, 0.02, { is: "paper", color: "#e9dfc6", at: [px, y + 0.15, 1.503], edge: 0 })
        b.cushion(0.3, 0.12, 0.16, { ...BRASS, at: [px, y, 1.54], puff: 0.6, sides: 10 })
      }
    }
  })
}
const OAKS = ["#6d482b", "#5d3c24", "#74502f", "#64422a"]
;[-14.6, -8.8, -3.0, 2.8, 8.6, 14.4].forEach((x, index) => cabinet(x, -14, OAKS[index % 4]))
// Ink in tins along the top of them, but none where the copy stands.
for (const [color, x] of [["#e2361a", -8.1], ["#1d4fd6", -7.1], ["#e8aa1c", -6.2], ["#1c7a52", -1.6], ["#e2361a", -0.6], ["#f0ead9", 11.7], ["#1d4fd6", 12.7]]) tin(x, 1.58, -13.3 + random() * 0.4, 0.38 + random() * 0.06, 0.52 + random() * 0.2, color)

// ---------------------------------------------------------------- the drying line
// Further along the shop, for the second page: two cords along a wall, and a dozen prints pegged to
// them. HUNG says where each hangs, by the middle of its top edge; Press.js draws the paper.
export const FACE = 0.7 // which way that wall looks, radians round from the reader
const [ALONG, OUT] = [[Math.cos(FACE), -Math.sin(FACE)], [Math.sin(FACE), Math.cos(FACE)]]
const onWall = (along, up, out) => [36 + ALONG[0] * along + OUT[0] * out, up, 4 + ALONG[1] * along + OUT[1] * out]
b.box(56, 22, 0.4, { is: "plaster", size: 6, color: "#4a606c", at: onWall(16, -7.2, -0.2), turn: FACE, edge: 0 })
const LINES_UP = [6.7, 1.95]
export const HUNG = Array.from({ length: 12 }, (_, k) => {
  const row = k < 9 ? 0 : 1 // nine on the upper cord; the lower stops short, and leaves the wall bare
  const along = (row ? k - 9 : k + 1) * 3.72 + row * 0.5 + (random() - 0.5) * 0.24
  return { at: onWall(along, LINES_UP[row] + 0.04 - 0.05 * Math.sin(along * 1.7), 0.58), turn: FACE + (random() - 0.5) * 0.08, curl: 0.1 + random() * 0.14, swing: (random() - 0.35) * 0.09, along, row }
})
for (const [row, up] of LINES_UP.entries()) {
  b.tube(Array.from({ length: 70 }, (_, k) => { const along = -8 + k * 0.66; return onWall(along, up - 0.05 * Math.sin(along * 1.7), 0.55) }), 0.016, { sides: 8, steps: 140, is: "twill", size: 0.6, color: "#cbbf9f", rough: 0.85 })
  for (const { at, turn } of HUNG.filter((print) => print.row === row)) for (const side of [-1.12, 1.12]) peg([at[0] + Math.cos(turn) * side, at[1] - 0.04, at[2] - Math.sin(turn) * side], turn + (random() - 0.5) * 0.2)
}
// A clothes peg: two sticks of beech pinched by a spring.
function peg(at, turn) {
  b.group({ at, turn: [(random() - 0.5) * 0.12, turn, (random() - 0.5) * 0.14] }, () => {
    const stick = [[0.012, -0.24], [0.05, -0.24], [0.066, -0.1], [0.062, 0.02], [0.03, 0.3], [0.012, 0.3], [0.02, 0.1], [0.026, 0.02], [0.012, -0.02]]
    for (const side of [-1, 1]) b.extrude(stick.map(([z, y]) => [z * side, y]), 0.086, { ...MAPLE, color: "#d9b884", at: [-0.043, 0, 0], turn: [-PI / 2, 0, -PI / 2], edge: 0.006 })
    b.round(0.022, 0.1, { ...STEEL, at: [-0.05, 0.03, 0], turn: [0, 0, -PI / 2], sides: 16 })
  })
}

export const BUILT = b.geometry()
export const EVERYTHING = 4

// ---------------------------------------------------------------- what moves
export const MOVING = []
const part = (id, make, more = {}) => {
  const c = createBuilder({ edge: 0.008 })
  make(c)
  MOVING.push({ id, geometry: c.geometry(), ...more })
}
export const ROLLER = { radius: 0.27, wide: 2.1 }
export const DRUM = { radius: 1.02, wide: 4.4 }

// The brayer: a roller, a steel yoke, and a handle of turned wood bound in leather. Its origin is
// the middle of the roller.
part("roller", (c) => {
  // Ink on its face; its ends are bare rubber round a steel core.
  const [r, half] = [ROLLER.radius, ROLLER.wide / 2]
  c.group({ turn: [0, 0, PI / 2] }, () => {
    c.lathe([[r, -half + 0.012], [r, half - 0.012]], { sides: 80, color: "#b81f0a", is: "leather", size: 1.5, rough: 0.3, bump: 0.3, vary: 0, dark: 1, light: 1 })
    for (const side of [-1, 1]) {
      c.lathe([[0.0001, 0], [r - 0.012, 0], [r, 0.012], [r, 0.02]], { sides: 80, color: "#2b211d", is: "rubber", rough: 0.55, at: [0, -side * half, 0], turn: [side > 0 ? 0 : PI, 0, 0] })
      c.lathe([[0.0001, 0], [0.12, 0], [0.12, 0.012]], { ...STEEL, sides: 40, at: [0, -side * (half + 0.006), 0], turn: [side > 0 ? 0 : PI, 0, 0] })
    }
  })
}, { finish: { clearcoat: 1, clearcoatRoughness: 0.1 } })
part("brayer", (c) => {
  const out = ROLLER.wide / 2 + 0.07
  for (const side of [-1, 1]) {
    c.round(0.075, 0.07, { ...STEEL, at: [side * (out - 0.045), 0, 0], turn: [0, 0, -side * PI / 2], edge: 0.012 })
    c.round(0.045, 0.05, { ...BRASS, at: [side * (out + 0.02), 0, 0], turn: [0, 0, -side * PI / 2], edge: 0.012 })
  }
  // The yoke: a flat strap bent round behind the roller.
  const r = 0.16
  const [w, far] = [out, 0.52]
  const bend = (grow) => {
    const [x, z] = [w + grow, far + grow]
    const arc = Array.from({ length: 15 }, (_, step) => [x - (r + grow) + Math.sin((step / 14) * PI / 2) * (r + grow), z - (r + grow) + Math.cos((step / 14) * PI / 2) * (r + grow)])
    const right = [...arc, [x, -0.05]]
    return [...right.map(([px, pz]) => [-px, pz]).reverse(), ...right]
  }
  c.group({ at: [0, 0, 0], turn: [-0.5, 0, 0] }, () => {
    const [outer, inner] = [bend(0.03), bend(0)]
    c.extrude([...outer, ...inner.reverse()], 0.13, { ...STEEL, color: "#9c9ea0", rough: 0.28, edge: 0.008, at: [0, -0.065, 0] })
    c.group({ at: [0, 0, far], turn: [PI / 2, 0, 0] }, () => {
      c.lathe([[0.0001, 0], [0.17, 0], [0.17, 0.06], [0.12, 0.1], [0.12, 0.3], [0.135, 0.34], [0.0001, 0.34]], { ...BRASS, sides: 36, edge: 0.012 })
      c.lathe([[0.0001, 0.33], [0.125, 0.33], [0.15, 0.42], [0.135, 0.52], [0.0001, 0.52]], { ...MAPLE, color: "#9c5f2f", sides: 36, edge: 0.012, rough: 0.28 })
      c.lathe([[0.0001, 0.5], [0.14, 0.5], [0.185, 0.72], [0.2, 0.95], [0.18, 1.2], [0.15, 1.34], [0.0001, 1.34]], { is: "leather", size: 1.6, color: "#7a3f22", sides: 40, rough: 0.5 })
      for (const y of [0.52, 1.32]) c.lathe([[0.135, y - 0.02], [0.165, y - 0.02], [0.165, y + 0.02], [0.135, y + 0.02], [0.135, y - 0.02]], { ...BRASS, sides: 36, edge: 0.006 })
      c.lathe([[0.0001, 1.33], [0.14, 1.33], [0.17, 1.46], [0.15, 1.58], [0.08, 1.66], [0.0001, 1.68]], { ...MAPLE, color: "#9c5f2f", sides: 36, rough: 0.28 })
    })
  })
})

// The cylinder, with a gear at each end, and the carriage that holds it down on its rails.
part("cylinder", (c) => {
  const [r, half] = [DRUM.radius, DRUM.wide / 2]
  c.group({ turn: [0, 0, PI / 2] }, () => {
    c.lathe([[0.0001, -half], [r, -half], [r, -half + 0.2], [r - 0.03, -half + 0.21], [r - 0.03, -half + 0.26], [r - 0.004, -half + 0.27], [r - 0.004, half - 0.27], [r - 0.03, half - 0.26], [r - 0.03, half - 0.21], [r, half - 0.2], [r, half], [0.0001, half]], { is: "brushed", size: 5, color: "#77797c", rough: 0.32, sides: 96, edge: 0.01 })
    const TEETH = 60
    const gear = Array.from({ length: TEETH }, (_, k) => [[0, 1], [0.24, 1.055], [0.52, 1.055], [0.76, 1]].map(([part, grow]) => { const a = ((k + part) / TEETH) * PI * 2; return [Math.cos(a) * r * grow, Math.sin(a) * r * grow] })).flat()
    for (const side of [-1, 1]) {
      const holes = Array.from({ length: 5 }, (_, k) => Array.from({ length: 18 }, (_, s) => { const a = (k / 5) * PI * 2; const h = -(s / 18) * PI * 2; return [Math.cos(a) * 0.58 + Math.cos(h) * 0.2, Math.sin(a) * 0.58 + Math.sin(h) * 0.2] }))
      c.extrude(gear, 0.16, { ...STEEL, color: "#86888b", at: [0, side > 0 ? half + 0.03 : -half - 0.19, 0], holes, edge: 0.01 })
      c.lathe([[0.0001, 0], [0.24, 0], [0.24, 0.1], [0.14, 0.12], [0.14, 0.42], [0.0001, 0.42]], { ...STEEL, at: [0, side * (half + 0.12), 0], turn: [side > 0 ? 0 : PI, 0, 0], sides: 36, edge: 0.012 })
    }
  })
})
const COBALT = { is: "painted", color: "#1b49c4", rough: 0.26 }
part("carriage", (c) => {
  const half = DRUM.wide / 2
  for (const side of [-1, 1]) {
    c.group({ at: [side * (half + 0.36), 0, 0], turn: [0, side * PI / 2, 0] }, () => {
      // (x along the bed, y up from the middle of the cylinder)
      const plate = [[-0.95, -1.12], [0.95, -1.12], [1.02, -0.9], [0.62, -0.1], [0.42, 0.3], [0.2, 0.44], [-0.2, 0.44], [-0.42, 0.3], [-0.62, -0.1], [-1.02, -0.9]]
      c.extrude(plate.map(([x, y]) => [x, -y]).reverse(), 0.14, { ...COBALT, turn: [PI / 2, 0, 0], at: [0, 0, 0], edge: 0.03 })
      c.round(0.3, 0.1, { ...COBALT, at: [0, 0, 0.12], turn: [PI / 2, 0, 0], edge: 0.03 })
      c.round(0.15, 0.09, { ...BRASS, at: [0, 0, 0.2], turn: [PI / 2, 0, 0], edge: 0.02 })
      for (const x of [-0.72, 0.72]) c.round(0.12, 0.08, { ...STEEL, at: [x, -0.94, 0.12], turn: [PI / 2, 0, 0], edge: 0.02 })
    })
  }
  // Ties across, and the bar it is pushed by.
  for (const z of [-0.72, 0.72]) c.round(0.055, DRUM.wide + 0.9, { ...STEEL, at: [-half - 0.45, -0.9, z], turn: [0, 0, -PI / 2], edge: 0.01 })
  for (const side of [-1, 1]) c.tube([[side * (half + 0.36), 0.3, 0.1], [side * (half + 0.34), 0.62, 0.7], [side * (half + 0.2), 0.7, 1.18]], 0.055, { ...STEEL, sides: 14, caps: true })
  c.lathe([[0.0001, -half - 0.3], [0.09, -half - 0.3], [0.1, -half + 0.2], [0.115, 0], [0.1, half - 0.2], [0.09, half + 0.3], [0.0001, half + 0.3]], { ...MAPLE, color: "#a8683a", sides: 28, edge: 0.02, turn: [0, 0, PI / 2], at: [0, 0.7, 1.2], rough: 0.28 })
})

// ---------------------------------------------------------------- the light
// One low window, to the left of the reader and a little before the press: sunlight cut to its
// panes (Press.js puts the panes on these two). The first lights the press and has sharp shadows;
// the second, from the same place, goes past it to the table and the far wall.
const WINDOW = [-12, 4.8, 4.8]
export const LAMPS = [
  { at: WINDOW, aim: [12, -3.2, -5], wide: 0.42, soft: 0.1, color: "#fff1dc", power: 1150, reach: 44, shadow: true },
  { at: WINDOW, aim: [7.4, -0.6, -13], wide: 0.58, soft: 0.1, color: "#ffe6c2", power: 3000, reach: 44 },
  { at: [20, 10, 34], aim: [22, -7, -34], wide: 0.4, soft: 0.1, color: "#fff1dc", power: 12500, reach: 110, shadow: true }, // another window, for the drying line
]
// [x0, y0, x1, y1] of each pane, in each lamp's own view (0 to 1, y up).
export const PANES = [
  [[0.2, 0.2, 0.795, 0.9], [0.822, 0.2, 1.3, 0.9], [0.2, -0.2, 0.795, 0.175], [0.822, -0.2, 1.3, 0.175]],
  [0.17, 0.385, 0.6].flatMap((x) => [[x, 0.02, x + 0.185, 0.235], [x, 0.265, x + 0.185, 0.455], [x, 0.485, x + 0.185, 0.68]]),
  [0.128, 0.24, 0.352, 0.464, 0.576, 0.688].flatMap((x) => [0.06, 0.37, 0.68].map((y) => [x, y, x + 0.099, y + 0.285])),
]
// What is bright and wet gives back the window's two lights, and what is iron the pale wall round it.
export const PANELS = [
  { at: [-5.5, 4.6, -8], to: [0, 0.2, 0], size: [0.55, 3], color: "#fff6e8", power: 4.2 },
  { at: [-3.9, 4.6, -8.2], to: [0, 0.2, 0], size: [0.55, 3], color: "#fff6e8", power: 4.2 },
  { at: [-7.5, 3.4, 2.4], to: [0, 0.8, 0], size: [3.4, 3], color: "#fff1dc", power: 2.6 },
  { at: [1.5, 7.5, -1], to: [0, 0, 0], size: [5, 1.1], color: "#dfe8f2", power: 1.1 },
  { at: [7.5, 3.0, 4], to: [0, 0.8, 0], size: [1.2, 4], color: "#ffd2a0", power: 0.8 },
]
export const BEAMS = []
// Dust, where the window shows it.
export const AIR = [{ kind: "dust", count: 200, box: [9, 6, 10], size: 0.009, drift: 0.05, fall: -0.002, color: "#ffe9c8", glow: 0.25, opacity: 0.42, shy: 0.1 }]
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const ASSETS = []

// The sun is left out: the window is the light, whatever the hour of the palette.
export const SETTING = {
  sun: 0, ambient: 1, fog: 3, shadow: [4.6, 8], sunAt: 16, bias: [-0.0004, 0.02], near: 0.05, sunY: 0.24, evenFog: true,
  shadeBox: [-6.6, -0.6, -6.6, 6.6, 3.4, 6], bounce: 1, rim: 0,
  picture: { exposure: 1.1, contrast: 1.08, colour: 1.05, bloom: 0.4, reach: 0.2, corners: 0.6, vignette: 0.24 },
}
export { SHEET }
