// An evening desk at ten times life: ten centimetres of the real thing are a metre here, so a
// visitor stands as high as a coffee cup. Everything fixed is built below, in one geometry. What needs
// a material of its own (the walnut's figure, the tooled leather, the paper and its ink, the green
// glass, the pen, the rain on the window) is drawn by the page's own scene, desk/Desk.js, in the
// places desk/plan.js gives them both.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { BLOTTER, BULB, CUP, LAMP, LAPTOP, SCREEN, TOP, WELL, WINDOW } from "../desk/plan.js"
import { BOOK, leafAt, onPage } from "../desk/page.js"

const random = seeded(20261223)
const loose = (much) => (random() * 2 - 1) * much
const mix = (a, b, u) => a + (b - a) * u
const tone = new THREE.Color()
const mixed = (from, to, u) => `#${tone.set(from).lerp(new THREE.Color(to), Math.min(1, Math.max(0, u))).getHexString()}`

const PAINT = {
  brass: "#d8b668", brassOld: "#a98a48", porcelain: "#f3f0e7", gold: "#e2bf62",
  frame: "#38524f", curtain: "#1b5f6c", wall: "#2c4342", linen: "#1c2f52", leaf: "#efe8d6", edge: "#d9cfb6",
  alloy: "#aeb3b8", key: "#14161a", bezel: "#07080a", resin: "#0a0a0c", thread: "#efe7d2",
}

const b = createBuilder()

// ---------------------------------------------------------------- the room behind
// The wall under the window, the sill, the frame and its glazing bars, each with a moulded edge.
{
  const { z, from, to, sill, bars, rail, top } = WINDOW
  const paint = { color: PAINT.frame, rough: 0.42, is: "painted", size: 10, edge: 0.03 }
  b.box(to - from + 6, sill + 0.6, 0.4, { ...paint, at: [(from + to) / 2, -0.75, z + 0.4], color: PAINT.wall, rough: 0.7 })
  b.box(to - from + 3, 0.16, 0.72, { ...paint, at: [(from + to) / 2, sill - 0.22, z + 0.36], edge: 0.06 })
  const bar = (at, size, thick) => {
    b.box(size[0], size[1], 0.16, { ...paint, at: [at[0], at[1], z + 0.02], edge: 0.02 })
    b.box(size[0] * thick, size[1] * (thick === 1 ? 1 : 1), 0.12, { ...paint, at: [at[0], at[1], z + 0.16], edge: 0.045 })
  }
  for (const x of bars) bar([x, sill - 0.06], [0.3, top - sill], 0.5)
  b.box(to - from, 0.42, 0.24, { ...paint, at: [(from + to) / 2, sill - 0.06, z + 0.04], edge: 0.05 })
  b.box(to - from, 0.3, 0.16, { ...paint, at: [(from + to) / 2, rail, z + 0.02], edge: 0.02 })
  b.box(to - from, 0.13, 0.12, { ...paint, at: [(from + to) / 2, rail + 0.085, z + 0.16], edge: 0.045 })
}

// A heavy curtain drawn back to the left: folds of every width, gathered closer toward its edge.
{
  const rows = []
  const folds = 260
  for (let row = 0; row <= 10; row++) {
    const y = -0.9 + row * 1.15
    rows.push(Array.from({ length: folds }, (_, at) => {
      const u = at / (folds - 1)
      const deep = 0.17 + 0.09 * Math.sin(u * 9 + 1.7)
      const wave = Math.sin(u * 82 + 1.4 * Math.sin(u * 13 + 0.6) + 0.12 * Math.sin(y * 0.7 + u * 20))
      const wide = 4.6 - 0.25 * Math.cos(y * 0.33)
      return [-10.4 + u * wide + 0.05 * wave, y, -4.62 + deep * (wave + 0.3 * Math.sin(u * 190 + y * 0.3)) + 0.1 * Math.sin(u * 5)]
    }))
  }
  const cloth = { fine: 1, thick: 0.05, color: PAINT.curtain, is: "velvet", size: 6, rough: 0.9, sheen: 0.8, flip: true }
  b.skin(rows, cloth)
  // Its fellow, on the far side of the laptop, and the wall beyond them both.
  b.skin(rows.map((row) => row.map(([x, y, z]) => [2.6 - x * 1.04, y, z - 0.03])), { ...cloth, flip: false })
  for (const x of [-15, 15.8]) b.box(12, 11.5, 0.2, { at: [x, -4, WINDOW.z + 0.2], color: PAINT.wall, rough: 0.9 })
}

// ---------------------------------------------------------------- the desk, for the light to come off
// The scene lays its figured top and its leather over these. (Greyer than what is seen: light that
// has come off them lies on the paper and the porcelain, which are to stay white.)
b.box(TOP.wide - 0.34, 0.3, TOP.deep - 0.34, { at: [TOP.at[0], -0.312, TOP.at[2]], color: "#30271f", rough: 0.6 })
b.box(BLOTTER.wide - 0.16, BLOTTER.high - 0.006, BLOTTER.deep - 0.16, { at: BLOTTER.at, color: "#38201d", rough: 0.6 })

// Under its front edge, three drawers: a bead run round each, a drop handle and a keyhole. (Paler than
// the top: only the light of the room comes to them.)
{
  const face = TOP.at[2] + TOP.deep / 2 - 0.36
  const wood = { color: "#9a7050", is: "wood", size: 3.4, rough: 0.34, grain: "x" }
  const bead = { ...wood, color: "#6b4326", rough: 0.9 }
  const brass = { color: PAINT.brass, metal: 1, rough: 0.22, sides: 32 }
  b.box(TOP.wide - 0.8, 2.1, 0.2, { ...wood, color: "#6f4f38", at: [TOP.at[0], -2.4, face - 0.1], edge: 0.02 })
  for (const x of [-5.3, 0, 5.3]) {
    const [wide, high, foot] = [4.9, 1.34, -1.86]
    b.box(wide, high, 0.06, { ...wood, at: [x, foot, face + 0.02], edge: 0.02 })
    for (const y of [foot - 0.03, foot + high - 0.03]) b.box(wide + 0.06, 0.06, 0.1, { ...bead, at: [x, y, face + 0.05], edge: 0.028 })
    for (const side of [-1, 1]) b.box(0.06, high, 0.1, { ...bead, grain: "y", at: [x + (side * wide) / 2, foot, face + 0.05], edge: 0.028 })
    const y = foot + high * 0.56
    for (const side of [-1, 1]) b.lathe([[0.17, 0], [0.175, 0.02], [0.15, 0.035], [0.12, 0.04], [0.105, 0.06], [0.06, 0.075], [0.045, 0.11], [0.055, 0.14], [0.04, 0.165], [0.001, 0.17]], { ...brass, at: [x + side * 0.62, y, face + 0.05], turn: [Math.PI / 2, 0, 0] })
    b.tube([[-0.62, 0.01, 0.17], [-0.69, -0.1, 0.18], [-0.6, -0.3, 0.17], [-0.24, -0.37, 0.16], [0, -0.35, 0.16], [0.24, -0.37, 0.16], [0.6, -0.3, 0.17], [0.69, -0.1, 0.18], [0.62, 0.01, 0.17]].map(([out, up, off]) => [x + out, y + up, face + 0.05 + off]), (u) => 0.03 + 0.026 * Math.exp(-(((u - 0.5) / 0.07) ** 2)), { ...brass, sides: 16, steps: 60 })
    b.lathe([[0.075, 0], [0.078, 0.014], [0.06, 0.024], [0.001, 0.026]], { ...brass, at: [x, foot + high * 0.82, face + 0.075], turn: [Math.PI / 2, 0, 0], scale: [1, 1, 1.5] })
    b.cylinder(0.022, 0.022, 0.004, { sides: 16, color: "#050404", rough: 0.9, at: [x, foot + high * 0.835, face + 0.1], turn: [Math.PI / 2, 0, 0] })
    b.box(0.018, 0.07, 0.004, { color: "#050404", rough: 0.9, at: [x, foot + high * 0.76, face + 0.1] })
  }
}

// ---------------------------------------------------------------- the lamp's brass
{
  const brass = { color: PAINT.brass, is: "polished", size: 6, rough: 0.2, metal: 1 }
  const worn = { ...brass, color: PAINT.brassOld, rough: 0.34 }
  const [x, , z] = LAMP.foot
  b.group({ at: LAMP.foot }, () => {
    // A stepped foot, turned in one piece, with a dark felt under it.
    b.cylinder(0.84, 0.84, 0.02, { sides: 72, color: "#10130f", rough: 0.95 })
    b.lathe([[0.86, 0.02], [0.9, 0.035], [0.91, 0.06], [0.9, 0.09], [0.86, 0.108], [0.8, 0.114], [0.785, 0.13], [0.785, 0.17], [0.77, 0.185], [0.7, 0.195], [0.64, 0.215], [0.56, 0.25], [0.44, 0.28], [0.34, 0.297], [0.335, 0.33], [0.32, 0.345], [0.24, 0.355], [0.19, 0.38], [0.16, 0.43], [0.14, 0.5], [0.135, 0.52]], { ...brass, sides: 96 })
    // The column: a baluster with two turned rings.
    b.lathe([[0.135, 0.52], [0.175, 0.535], [0.185, 0.56], [0.175, 0.585], [0.13, 0.6], [0.105, 0.63], [0.1, 0.7], [0.115, 0.82], [0.135, 0.95], [0.138, 1.06], [0.12, 1.2], [0.095, 1.36], [0.082, 1.52], [0.078, 1.66], [0.1, 1.675], [0.125, 1.69], [0.13, 1.715], [0.125, 1.74], [0.1, 1.755], [0.076, 1.77], [0.07, 1.8], [0.068, 2.4]], { ...brass, sides: 56 })
  })
  // Its arm goes up behind the shade and over to the crown, and ends in a cap and a finial.
  const [sx, sy, sz] = LAMP.shade
  const crown = [sx, sy + LAMP.high * Math.cos(LAMP.tilt) + 0.03, sz + LAMP.high * Math.sin(LAMP.tilt)]
  b.tube([[x, 2.35, z], [x, 2.75, z - 0.01], [x + 0.005, 3.2, z - 0.05], [x + 0.02, 3.72, z + 0.0], [mix(x, sx, 0.35), 4.12, z + 0.2], [mix(x, sx, 0.75), 4.3, z + 0.55], [sx, 4.27, crown[2] - 0.08], [sx, crown[1] + 0.1, crown[2]]], 0.066, { ...brass, sides: 28, steps: 90 })
  b.group({ at: crown, turn: [LAMP.tilt, 0, 0] }, () => {
    b.lathe([[0.3, -0.045], [0.31, -0.02], [0.29, 0.005], [0.2, 0.03], [0.13, 0.05], [0.1, 0.09], [0.1, 0.13], [0.07, 0.15], [0.001, 0.155]], { ...brass, sides: 56, scale: [1.35, 1, 0.72] })
  })
  // The switch's chain: beads on a wire, and a small turned pull.
  const bead = [sx + 0.98, sy - 0.02, sz + 0.16]
  for (let at = -7; at < 27; at++) b.ball(0.0215, { ...brass, rough: 0.16, detail: 2, at: [bead[0] + 0.004 * Math.sin(at), bead[1] - at * 0.036, bead[2]] })
  b.lathe([[0.001, -0.2], [0.028, -0.195], [0.046, -0.165], [0.05, -0.13], [0.036, -0.085], [0.02, -0.055], [0.026, -0.04], [0.022, -0.02], [0.001, -0.012]], { ...worn, color: PAINT.brass, sides: 28, at: [bead[0], bead[1] - 27 * 0.036 + 0.01, bead[2]] })
}

// ---------------------------------------------------------------- old books
// One lies on another, spines to the visitor. Each spine is raised on the cords it was sewn on, and
// the scene lays its gilding there: SPINES says where, and whose (`row`). Of one that stands in a row
// with others (it has no title) only the spine is ever seen.
export const SPINES = []
function book({ at, turn, long, deep, thick, leather, bands, gilt = false, name, row = SPINES.length, steps = 150, across = 16 }) {
  const board = 0.045
  const skin = { color: leather, is: "leather", size: 6, rough: 0.42, bump: 0.8, dark: 0.55, light: 1.18 }
  const cords = Array.from({ length: bands }, (_, index) => (-0.5 + (index + 1) / (bands + 1) + (index === bands - 1 ? 0.012 : 0)) * long)
  const swell = (x) => cords.reduce((most, cord) => Math.max(most, Math.exp(-(Math.abs((x - cord) / 0.036) ** 3))), 0)
  b.group({ at, turn }, () => {
    // Two boards, wider than the leaves between them.
    b.box(long, board, deep, { ...skin, at: [0, 0, -deep / 2 - 0.03], edge: 0.016 })
    b.box(long, board, deep, { ...skin, at: [0, thick - board, -deep / 2 - 0.03], edge: 0.016 })
    // The leaves, their edges cut and coloured, hollowed at the fore edge.
    const [half, low, high] = [long / 2 - 0.05, board - 0.002, thick - board + 0.002]
    const count = name.title ? 26 : 1
    const rows = Array.from({ length: count + 1 }, (_, row) => {
      const y = mix(low, high, row / count)
      const back = -deep + 0.03 - 0.0 + 0.045 * Math.cos(((row / count) * 2 - 1) * (Math.PI / 2))
      const in2 = (row % 2) * 0.0035
      return [[half - in2, y, -0.05], [half - in2, y, back], [-half + in2, y, back], [-half + in2, y, -0.05]]
    })
    b.skin(rows, { closed: true, fine: 1, ...(gilt ? { color: PAINT.gold, metal: 1, rough: 0.34 } : { color: PAINT.edge, rough: 0.9, paint: (x, y) => (Math.round(((y - low) / (high - low)) * count) % 2 ? "#cdbf9d" : "#ece2c8") }), flat: true })
    // The spine, round, with a groove each side where the boards hinge.
    const spine = Array.from({ length: steps + 1 }, (_, step) => {
      const u = step / steps
      const x = (u - 0.5) * (long + 0.004)
      const end = Math.min(1, Math.min(u, 1 - u) * steps / 3)
      const out = 0.105 + 0.032 * swell(x) - 0.03 * (1 - end) ** 2
      return Array.from({ length: across + 1 }, (_, turnAt) => {
        const a = (turnAt / across) * Math.PI
        const flat = Math.sin(a) ** 0.72
        return [x, thick / 2 - Math.cos(a) * (thick / 2 + 0.004 + 0.008 * swell(x)), -0.06 + (0.06 + out) * flat]
      })
    })
    b.skin(spine, { ...skin, fine: 1 })
    // Head and tail bands: silk sewn over a cord.
    if (name.title) for (const side of [-1, 1]) b.tube([[side * (half + 0.012), low, -0.045], [side * (half + 0.016), thick / 2, -0.005], [side * (half + 0.012), high, -0.045]], 0.016, { sides: 8, steps: 20, color: name.silk, rough: 0.55, sheen: 0.3 })
  })
  SPINES.push({ at, turn, long, thick, cords, name, row, steps, out: 0.105 })
}
const STACK = [-5.05, 0, -1.75]
book({ at: [STACK[0], 0, STACK[2] + 0.02], turn: 0.13, long: 2.5, deep: 1.75, thick: 0.46, leather: "#4d1519", bands: 5, gilt: true, name: { title: "Walnut & Oak", by: "The Joiner", silk: "#c9a24a" } })
book({ at: [STACK[0] + 0.04, 0.46, STACK[2] - 0.04], turn: 0.2, long: 2.3, deep: 1.62, thick: 0.36, leather: "#16304f", bands: 5, name: { title: "On Ink", by: "A Short History", silk: "#d9d2bd" } })
book({ at: [STACK[0] - 0.03, 0.82, STACK[2] - 0.02], turn: 0.07, long: 2.12, deep: 1.5, thick: 0.42, leather: "#6b4122", bands: 4, gilt: true, name: { title: "The Glass House", by: "Letters", silk: "#7c1f24" } })
book({ at: [STACK[0] + 0.1, 1.24, STACK[2] - 0.08], turn: 0.26, long: 1.86, deep: 1.32, thick: 0.27, leather: "#d8c9a4", bands: 4, name: { title: "Rain", by: "Poems", silk: "#23422f" } })

// Along the wall at each end of the desk stands a case of them, shelf over shelf, in sets as they were
// bought. (The one at the left is narrow: only a very wide window shows it.)
for (const [side, to] of [[1, 1.1], [-1, -1.6]]) {
  const [front, from] = [11.2, -5.25]
  const paint = { color: PAINT.frame, rough: 0.5, is: "painted", size: 10, edge: 0.05 }
  const shelf = 2.9
  const LEATHERS = ["#8a2f31", "#2f5880", "#9c6335", "#d3c49d", "#2f6349", "#54392a"]
  b.box(0.2, 14, to - from + 3, { at: [side * (front + 1.9), -7, (from + to) / 2], color: PAINT.wall, rough: 0.9 })
  for (const z of [from, (from + to) / 2, to]) b.box(1.8, 12, 0.24, { ...paint, at: [side * (front + 0.88), -5.4, z] })
  for (const level of [-1, 0, 1]) {
    const y = 0.6 + level * shelf
    b.box(1.76, 0.2, to - from, { ...paint, at: [side * (front + 0.9), y - 0.2, (from + to) / 2] })
    for (const [start, end] of [[from + 0.14, (from + to) / 2 - 0.14], [(from + to) / 2 + 0.14, to - 0.14]]) {
      let z = start
      while (z < end - 0.3) {
        // A set: the same skin, the same height and the same gilding, volume after volume.
        const [row, leather] = [Math.floor(random() * 4), LEATHERS[Math.floor(random() * LEATHERS.length)]]
        const [long, thick, many] = [1.95 + random() * 0.55, 0.26 + random() * 0.24, 1 + Math.floor(random() * 4)]
        for (let volume = 0; volume < many && z + thick < end; volume++) {
          book({ at: [side * (front + 0.2 + random() * 0.03), y + long / 2, side > 0 ? z : z + thick], turn: [0, side * (-Math.PI / 2), -Math.PI / 2], long, deep: 1.35, thick, leather, bands: row < 2 ? 5 : 4, name: {}, row, steps: 76, across: 8 })
          z += thick + 0.012 + random() * 0.012
        }
      }
    }
  }
}

// ---------------------------------------------------------------- the cup
{
  const glaze = { color: PAINT.porcelain, rough: 0.1, sides: 88 }
  const [x, , z] = CUP.at
  // Saucer, with a well for the foot and a rolled lip.
  b.lathe([[0.001, 0.028], [0.24, 0.028], [0.26, 0.01], [0.3, 0.01], [0.33, 0.034], [0.5, 0.062], [0.66, 0.104], [0.765, 0.15], [0.785, 0.162], [0.788, 0.172], [0.776, 0.18], [0.75, 0.172], [0.64, 0.128], [0.49, 0.086], [0.34, 0.062], [0.31, 0.06], [0.29, 0.052], [0.001, 0.05]], { ...glaze, rough: 0.24, at: [x, 0, z] })
  const { radius: r, high: h } = CUP
  const thrown = (points) => new THREE.CatmullRomCurve3(points.map(([out, up]) => new THREE.Vector3(out, up, 0))).getPoints(26).map((point) => [point.x, point.y])
  b.lathe([
    [0.001, 0.02], [0.2, 0.02], [0.215, 0], [0.24, 0], [0.245, 0.03],
    ...thrown([[0.252, 0.05], [r * 0.72, 0.125], [r * 0.88, 0.25], [r * 0.95, 0.4], [r * 0.985, 0.53], [r + 0.004, h - 0.012]]),
    [r + 0.003, h - 0.003], [r - 0.008, h + 0.001], [r - 0.02, h - 0.004], [r - 0.028, h - 0.02],
    ...thrown([[r * 0.985 - 0.03, 0.53], [r * 0.95 - 0.032, 0.4], [r * 0.88 - 0.034, 0.26], [r * 0.7 - 0.03, 0.15], [0.18, 0.085], [0.001, 0.07]]),
  ], { ...glaze, at: [x, 0.05, z] })
  // A gilt line round the lip of each.
  const gilt = { sides: 88, at: [x, 0, z], color: PAINT.gold, metal: 1, rough: 0.22 }
  b.lathe([[r + 0.003, h + 0.01], [r + 0.0045, h + 0.012], [r + 0.0052, h + 0.028], [r + 0.003, h + 0.03]], gilt)
  b.lathe([[0.769, 0.18], [0.755, 0.174], [0.741, 0.168]], gilt)
  // The handle, an ear of clay pressed on at both ends.
  const turn = 0.55
  const ear = [[0.428, 0.5], [0.5, 0.548], [0.625, 0.53], [0.69, 0.42], [0.66, 0.3], [0.56, 0.2], [0.45, 0.165], [0.385, 0.172]]
  b.group({ at: [x, 0.05, z], turn }, () => {
    b.tube(ear.map(([out, up]) => [out, up, 0]), (u) => 0.034 + 0.014 * Math.abs(u * 2 - 1) ** 3, { ...glaze, sides: 18, steps: 48, scale: [1, 1, 1.25] })
  })
  // A silver spoon in the saucer.
  const silver = { color: "#d5d6d4", metal: 1, rough: 0.16 }
  b.group({ at: [x + 0.16, 0.174, z + 0.55], turn: [0, -0.12, 0.057] }, () => {
    const spoon = Array.from({ length: 34 }, (_, step) => {
      const u = step / 33
      const bowl = u < 0.32
      const v = bowl ? u / 0.32 : (u - 0.32) / 0.68
      const wide = bowl ? 0.115 * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02)) ** 0.62 : (0.022 + 0.034 * v ** 3 + 0.02 * Math.exp(-v * 9)) * Math.sqrt(Math.min(1, 1.0001 - Math.max(0, v - 0.9) / 0.1))
      const x0 = -0.62 + u * 1.17
      const deep = bowl ? 0.055 * Math.sin(Math.PI * v) : 0
      const y0 = bowl ? 0 : 0.055 * Math.sin(v * Math.PI * 0.9)
      return Array.from({ length: 11 }, (_, side) => {
        const s = side / 5 - 1
        return [x0, y0 - deep * (1 - s * s) + (bowl ? 0 : 0.006 * (1 - s * s)), s * wide]
      })
    })
    b.skin(spoon, { ...silver, fine: [1, 1], thick: 0.012, flip: true })
  })
}

// ---------------------------------------------------------------- the inkwell's brass and its ink
{
  const [x, , z] = WELL.at
  const brass = { color: PAINT.brass, metal: 1, rough: 0.2, sides: 56 }
  const top = WELL.high
  // The ink stands in a round well cut into the block.
  b.lathe([[0.001, 0.09], [0.19, 0.09], [0.215, 0.11], [0.22, 0.13], [0.22, WELL.ink], [0.205, WELL.ink - 0.006], [0.001, WELL.ink - 0.009]], { at: [x, 0, z], sides: 56, color: "#0a1230", rough: 0.07 })
  b.lathe([[0.235, top - 0.01], [0.262, top - 0.008], [0.27, top + 0.006], [0.262, top + 0.02], [0.24, top + 0.026], [0.238, top + 0.075], [0.226, top + 0.082], [0.214, top + 0.075], [0.214, top - 0.02]], { ...brass, at: [x, 0, z] })
  // The lid stands open on its hinge, behind.
  b.group({ at: [x, top + 0.082, z - 0.245], turn: [-1.92, 0, 0] }, () => {
    b.lathe([[0.001, 0.135], [0.03, 0.13], [0.036, 0.112], [0.024, 0.098], [0.05, 0.09], [0.12, 0.078], [0.19, 0.05], [0.226, 0.018], [0.246, 0.012], [0.248, 0], [0.236, -0.004], [0.214, 0.002], [0.18, 0.03], [0.001, 0.062]].reverse(), { ...brass, at: [0, 0, 0.245] })
  })
  b.cylinder(0.024, 0.024, 0.17, { ...brass, sides: 20, at: [x + 0.085, top + 0.075, z - 0.25], turn: [0, 0, Math.PI / 2] })
}

// ---------------------------------------------------------------- the notebook
{
  const { board, wide, high, at, turn } = BOOK
  const cloth = { color: PAINT.linen, is: "linen", size: 7, rough: 0.9, bump: 1.1 }
  b.group({ at, turn }, () => {
    for (const side of [-1, 1]) b.box(wide + 0.07, board, high + 0.12, { ...cloth, at: [side * ((wide + 0.07) / 2 + 0.05), 0, 0], edge: 0.013 })
    b.box(0.14, board * 0.7, high + 0.12, { ...cloth, at: [0, 0, 0], edge: 0.01 })
  })
  // The leaves: every one comes down into the fold, and their edges are seen one over another.
  const level = 26
  const down = high / 2
  for (const side of [-1, 1]) {
    const reachOf = Array.from({ length: level + 1 }, () => [wide - 0.004 - random() * 0.009 - (side < 0 ? 0.004 : 0), loose(0.005)])
    const point = (u, v, row) => onPage(side * u, v, leafAt(side, u, v, row / level * 0.985) - leafAt(side, u, v) - 0.001)
    const shades = Array.from({ length: level + 1 }, () => mixed("#f1ead8", "#cfc3a4", random() * 0.8))
    const wall = (list, flip) => {
      // What is seen between them is more paper, and not the board they lie on.
      b.skin(Array.from({ length: 9 }, (_, step) => list.map(([u, v]) => point(Math.min(u, wide - 0.024), v - Math.sign(v) * (Math.abs(v) > down - 0.01 ? 0.013 : 0), (step / 8) * (level - 0.5)))), { fine: 1, color: "#b3a685", rough: 0.95, flip })
      // One narrow band a leaf: its cut edge, and the shadowed gap over it.
      for (let row = 0; row < level; row++) {
        const rows = [row, row + 0.62].map((r) => list.map(([u, v]) => point(Math.min(u, reachOf[row][0]), v + Math.sign(v) * (Math.abs(v) > down - 0.01 ? reachOf[row][1] : 0), r)))
        const gap = [row + 0.62, row + 1].map((r) => list.map(([u, v]) => point(Math.min(u, reachOf[row][0] - 0.007), v - Math.sign(v) * (Math.abs(v) > down - 0.01 ? 0.007 : 0), r)))
        b.skin(rows, { fine: 1, thick: 0.008, color: shades[row], rough: 0.92, flip, flat: true })
        if (row < level - 1) b.skin(gap, { fine: 1, color: "#8b7f66", rough: 0.95, flip, flat: true })
      }
    }
    const along = Array.from({ length: 25 }, (_, step) => [0.004 + (wide - 0.004) * (step / 24) ** 1.4, down])
    wall(along, side > 0)
    wall(along.map(([u, v]) => [u, -v]), side < 0)
    wall(Array.from({ length: 13 }, (_, step) => [wide, -down + (high * step) / 12]), side > 0)
    // And the leaf under the one on top, seen where that curls.
    b.skin(Array.from({ length: 25 }, (_, step) => along.map(([u]) => point(Math.min(u, wide - 0.008), (step / 12 - 1) * (down - 0.004), level - 0.4))), { fine: 1, color: "#e9e0ca", rough: 0.94, flip: side < 0 })
  }
  // A silk ribbon to keep the place: down beside the fold, over the foot of the leaves and out on
  // the leather, its end cut to a swallow's tail.
  const silk = Array.from({ length: 64 }, (_, step) => {
    const s = step / 63
    return Array.from({ length: 9 }, (_, across) => {
      const a = across / 8
      const u = -0.014 - 0.08 * a
      if (s < 0.6) return onPage(u, -1 + (s / 0.6) * (down + 1.01), 0.005 + 0.004 * Math.sin(a * Math.PI))
      const t = (s - 0.6) / 0.4
      const lip = onPage(u, down + 0.01, 0.006)
      const [x, , z] = onPage(u - 0.16 * t * t + 0.03 * Math.sin(t * 5), down + 0.01 + 0.56 * t + (t > 0.94 ? -0.05 * (1 - Math.abs(a * 2 - 1)) * ((t - 0.94) / 0.06) : 0))
      const falls = 1 - Math.min(1, t / 0.2)
      return [x, 0.048 + (lip[1] - 0.048) * falls ** 1.7 + 0.03 * Math.exp(-(((t - 0.52) / 0.12) ** 2)) + 0.004 * Math.sin(a * 3 + t * 8), z]
    })
  })
  b.skin(silk, { fine: 1, thick: 0.004, color: "#0b6140", rough: 0.5, sheen: 0.9 })
  // The thread it is sewn with, down in the fold.
  for (const [from, to] of [[-0.86, -0.5], [-0.3, -0.04], [0.04, 0.3], [0.5, 0.86]]) b.tube([[0, 0, from], [0, 0.007, mix(from, to, 0.2)], [0, 0.007, mix(from, to, 0.8)], [0, 0, to]].map(([x, y, v]) => { const p = onPage(x + 0.0001, v); return [p[0], p[1] + y + 0.002, p[2]] }), 0.0075, { sides: 8, steps: 16, color: PAINT.thread, rough: 0.7 })
}

// ---------------------------------------------------------------- the laptop's lower half
// Cut from one piece: a shallow well for the keys, a hollow to lift the lid by.
{
  const { at, turn, wide, deep, high, foot } = LAPTOP
  const alloy = { color: PAINT.alloy, metal: 1, rough: 0.4, is: "cast", size: 0.7, bump: 0.12 }
  b.group({ at, turn }, () => {
    const corner = 0.13
    const outline = (inset) => {
      const [w, d, r] = [wide / 2 - inset, deep / 2 - inset, corner - inset]
      return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], quarter) => Array.from({ length: 9 }, (_, step) => {
        const a = quarter * (Math.PI / 2) + (step / 8) * (Math.PI / 2)
        return [sx * (w - r) + Math.cos(a) * r, sz * (d - r) + Math.sin(a) * r]
      }))
    }
    const bay = [[-1.32, -0.86], [1.32, -0.86], [1.32, 0.2], [-1.32, 0.2]]
    const thumb = Array.from({ length: 13 }, (_, step) => [-0.26 + 0.52 * (step / 12), deep / 2 - 0.05 * Math.sin((step / 12) * Math.PI)])
    const body = outline(0)
    const nearest = body.filter(([x, z]) => !(z > deep / 2 - 0.001 && Math.abs(x) < 0.26))
    // (The hollow is cut out of the front edge between two of the outline's points.)
    const cutAt = nearest.findIndex(([x, z]) => z > deep / 2 - 0.02 && x < 0)
    nearest.splice(cutAt, 0, ...thumb.reverse())
    b.extrude(nearest, high - foot, { ...alloy, at: [0, foot, 0], holes: [bay.slice().reverse()], edge: 0.014 })
    b.box(2.66, 0.05, 1.08, { at: [0, foot + 0.02, -0.33], color: "#17191c", rough: 0.6 })
    // Keys: five rows and a low one over them, set apart by hair lines.
    const rows = [[14, 0.105, []], [14, 0.165, [[13, 1.45]]], [14, 0.165, [[0, 1.45]]], [13, 0.165, [[0, 1.72], [12, 1.72]]], [12, 0.165, [[0, 2.2], [11, 2.2]]], [9, 0.165, [[4, 5.2], [3, 1.25], [5, 1.25]]]]
    let z = -0.845
    for (const [count, tall, broad] of rows) {
      const wides = Array.from({ length: count }, (_, index) => broad.find(([which]) => which === index)?.[1] ?? 1)
      const unit = (2.62 - 0.026 * (count - 1)) / wides.reduce((sum, each) => sum + each, 0)
      let x = -1.31
      for (const each of wides) {
        const w = unit * each
        b.box(w, 0.042, tall, { at: [x + w / 2, high - 0.046, z + tall / 2], color: PAINT.key, rough: 0.5, edge: 0.0085 })
        x += w + 0.026
      }
      z += tall + 0.024
    }
    // The pad under the hand: glass, let in flush, with a dark line round it.
    b.box(1.16, 0.002, 0.7, { at: [0, high - 0.001, 0.65], color: "#4c5054", metal: 1, rough: 0.5 })
    b.box(1.146, 0.002, 0.686, { at: [0, high, 0.65], color: "#a3a8ad", metal: 1, rough: 0.34 })
    b.cylinder(0.034, 0.034, wide - 0.5, { sides: 18, at: [(wide - 0.5) / 2, high - 0.012, -deep / 2 + 0.03], turn: [0, 0, Math.PI / 2], color: "#54585c", metal: 1, rough: 0.45 })
    for (const [fx, fz] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]]) b.cylinder(0.08, 0.07, foot + 0.004, { sides: 24, at: [fx, 0, fz], color: "#0d0e10", rough: 0.9 })
    // Two ports in its side.
    for (const pz of [-0.72, -0.5]) b.box(0.012, 0.028, 0.092, { at: [-wide / 2 + 0.001, 0.045, pz], color: "#030304", rough: 0.8, edge: 0.005 })
  })
}

export const BUILT = b.geometry()
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const ASSETS = []

// ---------------------------------------------------------------- light
export const LAMPS = [
  // The one real light: the tube under the green shade, thrown down and forward over the page.
  { at: [BULB[0], BULB[1] - 0.1, BULB[2]], color: "#fff3e2", power: 92, reach: 26, aim: [0.1, -1, 0.16], wide: 1.26, soft: 0.4, shadow: true },
  // What comes through the glass: a little green on whatever stands near it.
  { at: [LAMP.shade[0], LAMP.shade[1] + 1.25, LAMP.shade[2] + 0.5], color: "#2fc07a", power: 1.5, reach: 7 },
  // And the rest of the room, a long way behind the visitor: only so much that nothing is lost.
  { at: [-2.5, 5.2, 8.2], color: "#f0e6d4", power: 34, reach: 26 },
  { at: [9, 4.6, 4.6], color: "#dfe8e6", power: 80, reach: 22 },
]

// Seen only in what shines, and as soft light: the window's evening, the white under the shade, the
// green above it, and a pale wall somewhere behind the visitor.
export const PANELS = [
  { at: [BULB[0], LAMP.shade[1] + 0.02, BULB[2]], to: [BULB[0] + 0.05, 0, BULB[2] + 0.35], size: [2.5, 1.25], color: "#fff1da", power: 5 },
  { at: [2.0, 3.6, WINDOW.z + 0.3], to: [1.6, 2.6, 2], size: [10, 4.6], color: "#5f93bf", power: 0.55 },
  { at: [LAMP.shade[0], LAMP.shade[1] + 0.45, LAMP.shade[2] + 0.8], to: [LAMP.shade[0] + 0.3, 2.6, 6], size: [2.4, 0.7], color: "#1f9d62", power: 0.9 },
  { at: [-3.5, 4.6, 8.5], to: [-1.5, 0.5, 0], size: [4.4, 2.6], color: "#f3e6d0", power: 1.7 },
  // The laptop's screen, out until its lid is up (desk/Desk.js turns it on).
  { at: [5.53, 1.16, -3.04], to: [4.37, 2.07, -0.43], size: [SCREEN.wide, SCREEN.high], color: "#9fccea", power: 0.0001 },
]
export const SCREEN_PANEL = 4

export const MIRROR = { y: 0, strength: 1, scale: 0.5, reach: 0.01 }

export const AIR = [{ kind: "dust", count: 90, box: [6, 3.2, 5], at: [-0.6, 0, 0.8], band: [0.3, 3], size: 0.006, drift: 0.05, fall: -0.002, color: "#ffeccb", glow: 0.3, opacity: 0.45, shy: 0.1 }]

export const SETTING = {
  sun: 0.2, ambient: 0.9, fog: 0, shadow: [7, 11], sunAt: 9, bias: [-0.0003, 0.014], near: 0.05, sunY: 0.62,
  evenFog: true, shadeBox: [-7, -0.1, -5, 7.2, 4.7, 4], bounce: 1.3, rim: 0,
  picture: { exposure: 1.08, contrast: 1.1, colour: 1.04, bloom: 0.5, reach: 0.16, corners: 0.75, vignette: 0.24 },
}

// The second page has the whole desk standing from its start.
export const EVERYTHING = 100
