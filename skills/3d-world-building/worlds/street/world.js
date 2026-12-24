// A street after rain, late in the evening: five small shops down one side, a warehouse and a van
// on the other, tram rails that run to a hotel at the turn. It is here as an example of a place
// made of light: nearly all that is seen is a lamp, a lit window, a neon sign, or one of them
// given back by the wet road.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres. The
// road is level at y = 0, which is where the mirror lies; the visitor goes down it toward -z.
//   fronts.js   houses, shop fronts, awnings        neon.js     signs, as bent glass
//   rooms.js    what is behind the shop windows     blooms.js   what the florist sells
//   wheels.js   the baker's van, a bicycle
//   road.js     the wet ground, and what is seen in it
//   Evening.js  what moves: the shops lighting one after another, steam, the last drops
import * as THREE from "three"
import { BLOOMS } from "./blooms.js"
import { createBuilder, seeded } from "./build.js"
import { strew, tree } from "./flora.js"
import { awning, chimney, cornice, glowing, house, pane, shopfront } from "./fronts.js"
import { write } from "./letters.js"
import { DRAWN, capital, neon } from "./neon.js"
import { ROOMS, pendant, vase } from "./rooms.js"
import { beads, bicycle, van } from "./wheels.js"

export const EVERYTHING = 100
const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
export const ROAD = 3.3 // half as wide as it is
export const WALK = 5.6 // from the middle of the road to the fronts
const PAVE = 0.12 // how high the pavement stands
export const END = -36 // where the hotel stands
export const SIGN = { x: 0.87, y: PAVE + 4.14, r: 0.635 } // the middle of each hanging sign, out from the fronts, and half its size
const DOOR = [-0.35, PAVE, END] // the middle of its step

const b = createBuilder({ edge: 0.004 })
const panes = createBuilder() // glass, drawn after everything else
const floor = createBuilder({ edge: 0.004 }) // the wet ground, drawn by road.js
const both = (options, make) => b.group(options, () => panes.group(options, make))
const random = seeded(3)

// ---------------------------------------------------------------- the shops
// Down the left side, from the near end. Each has a stretch of the street that is its own to light:
// `lamp` is what hangs in its room (its colour, how strong, how far back from the window), `tube`
// what its sign gives, and `gilt` a greener gold for its letters, where they stand in amber light.
const BRICK = { is: "brick", color: "#6d3d2b", with: "#4d4640" }
const DARK = { is: "brick", color: "#4a332a", with: "#37322f" }
const STUCCO = { is: "plaster", color: "#a08d68" }
const PALE = { is: "plaster", color: "#6f8780" }
const GREY = { is: "plaster", color: "#8b8269" }
export const SHOPS = [
  { key: "bread", name: "BREAD", from: 3.2, wide: 6.6, paint: "#0d3f3c", trim: "#17605a", door: 5.45, sign: 3.5, lamp: ["#ffcb88", 42, 1.25], tube: ["#ffae48", 9], gilt: "#cdc05a", up: { wall: STUCCO, shutter: "#23443c", lit: [[1, 0]] } },
  { key: "books", name: "OLD AND NEW BOOKS", from: -3.4, wide: 6.8, paint: "#12271f", trim: "#1d3a2e", door: 1.25, sign: 2.6, lamp: ["#ffce90", 40, 1.25], tube: ["#22cdb8", 9], up: { wall: BRICK, head: "hood", lit: [[0, 2]], balcony: 1 } },
  { key: "flowers", name: "FLOWERS", from: -10.2, wide: 6, paint: "#7f9a8a", trim: "#93ab9b", door: 4.9, sign: 3.2, lamp: ["#fff0d0", 40, 1.25], tube: ["#ffc05c", 7], up: { wall: PALE, shutter: "#31463f", lit: [] } },
  { key: "lamps", name: "LAMPS", from: -16.2, wide: 6.2, paint: "#101617", trim: "#1a2526", door: 1.2, sign: 4.7, lamp: ["#ffdca4", 22, 1.7], tube: ["#ffbc58", 10], gilt: "#cdc05a", up: { wall: DARK, balcony: 0, lit: [[1, 1]] } },
  { key: "tailor", name: "TAILOR", from: -22.4, wide: 6.2, paint: "#33251a", trim: "#4b3826", door: 5.05, sign: 4.0, lamp: ["#f0f7e6", 34, 1.25], tube: ["#35d8c6", 9], up: { wall: GREY, head: "hood", lit: [] } },
]
let bouquets = []
for (const shop of SHOPS) {
  const { key, name, from, wide, paint, trim, door, sign } = shop
  both({ at: [-WALK, PAVE, from], turn: Math.PI / 2 }, () => {
    const windows = shopfront(b, panes, { wide, paint, trim, door, bars: key === "books" || key === "tailor" ? 2 : 1 })
    shop.windows = windows
    const places = ROOMS[key](b, { wide, windows })
    if (places) bouquets = places.map(({ at: [x, y, z], ...rest }) => ({ at: [-WALK + z, PAVE + y, from - x], ...rest }))
    house(b, { wide, seed: from, ...shop.up })
    chimney(b, { at: [wide - 0.1, 13.4, -0.9], tall: 2.2, wall: shop.up.wall.is === "brick" ? shop.up.wall : DARK })
    write(b, name, { size: 0.23, weight: 0.17, deep: 0.014, space: 0.42, at: [wide / 2, 3.045, 0.084], turn: [0.06, 0, 0], color: shop.gilt || "#e3b662", rough: 0.4, glow: 0.4 })
    if (key === "bread") awning(b, { from: 0.42, to: 4.72, y: 2.85, cloth: "#d8cdb0", stripe: "#1d5e57", ribs: 4 })
    if (key === "flowers") awning(b, { from: 0.42, to: 4.2, y: 2.85, cloth: "#1f5a4d", stripe: "#1f5a4d", ribs: 4, seed: 2 })
    hang(sign, key)
  })
}

// A sign on its iron arm, square to the front, so that it is read by whoever comes down the street.
function hang(x, key) {
  const iron = { is: "painted", color: "#0c1011", rough: 0.32 }
  b.group({ at: [x, SIGN.y - PAVE, 0], turn: -Math.PI / 2 }, () => {
    b.tube([[0, 0.78, 0], [0.5, 0.8, 0], [1.45, 0.78, 0]], 0.018, { ...iron, steps: 8 })
    b.tube([[0, 0.32, 0], [0.12, 0.62, 0], [0.42, 0.76, 0], [0.62, 0.78, 0]], 0.012, { ...iron, steps: 16 })
    b.tube([[1.45, 0.78, 0], [1.54, 0.84, 0], [1.5, 0.93, 0], [1.41, 0.9, 0], [1.43, 0.83, 0]], 0.012, { ...iron, steps: 20 })
    b.box(0.05, 0.62, 0.12, { at: [0.02, 0.24, 0], ...iron })
    for (const at of [0.42, 1.32]) b.box(0.014, 0.16, 0.014, { at: [at, 0.62, 0], ...iron })
    // The board, its rim, and the box its current comes from.
    b.group({ at: [SIGN.x, 0, 0] }, () => {
      const outline = Array.from({ length: 48 }, (_, step) => {
        const a = (step / 48) * TAU
        const out = (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** (-1 / 5)
        return [Math.cos(a) * out * SIGN.r, Math.sin(a) * out * SIGN.r]
      })
      b.extrude(outline, 0.05, { at: [0, 0, -0.03], turn: [Math.PI / 2, 0, 0], edge: 0.008, is: "painted", color: "#0b1415", rough: 0.62 })
      b.tube(outline.map(([px, py]) => [px * 0.985, py * 0.985, 0.024]), 0.011, { closed: true, steps: 96, sides: 6, is: "polished", color: "#a67c3c" })
      b.box(0.3, 0.1, 0.09, { at: [0, 0.64, -0.005], ...iron })
      b.group({ at: [0, 0, 0.02] }, () => neon(b, DRAWN[key], { glow: 2.6 }))
    })
  })
}
// The first house goes on toward the visitor, dark, and so does the wall past the last.
both({ at: [-WALK, PAVE, 11.2], turn: Math.PI / 2 }, () => {
  shopfront(b, panes, { wide: 8, paint: "#141a1b", trim: "#1c2425", door: 6.9 })
  b.box(8, 3.1, 0.3, { at: [4, 0, -1.6], color: "#050708" })
  house(b, { wide: 8, wall: DARK, bays: 4, lit: [[0, 1]], seed: 9 })
})
b.box(0.4, 13, 8.2, { at: [-WALK - 0.2, PAVE, -32.6], ...DARK })
// On it, what is left of a painted advertisement.
for (const [words, y] of [["LAMP OIL", 4.9], ["SOLD HERE", 3.6]]) write(b, words, { size: 0.92, weight: 0.19, deep: 0.004, space: 0.3, at: [-WALK, PAVE + y, -32.3], turn: Math.PI / 2, is: "brick", color: "#a39677", with: "#5d5648" })

// ---------------------------------------------------------------- the road
// The light and the shade are worked out from a plain copy that lies just under it.
const TAR = { is: "asphalt", color: "#24282a", size: 0.9, bump: 0.8 }
const NEAR = 24
floor.slab(ROAD * 2, NEAR + 30, { at: [0, 0, (NEAR - 30) / 2], ...TAR })
floor.slab(34, 8.4, { at: [9, 0, -31.8], ...TAR })
b.box(44, 0.1, NEAR + 40, { at: [8, -0.12, (NEAR - 40) / 2], edge: 0, color: "#1b1f21", rough: 0.9 })
const flat = (z0, z1, x0, x1, y, options) => {
  const [w, d, at] = [Math.abs(x1 - x0), Math.abs(z1 - z0), [(x0 + x1) / 2, 0, (z0 + z1) / 2]]
  floor.box(w, y, d, { at, edge: 0, ...options })
  b.box(w - 0.04, y - 0.01, d, { at, edge: 0, color: "#3b3f3f" })
}
for (const side of [-1, 1]) {
  const stop = side < 0 ? END : -27.8
  // Paving, laid in its own slabs, and the kerb in blocks of granite.
  flat(NEAR, stop, side * (ROAD + 0.16), side * (WALK + 0.3), PAVE, { is: "paving", color: "#4b4e4d", with: "#23282a", size: 0.62, rough: 0.42, bump: 0.7 })
  for (let z = NEAR - 0.5; z > stop + 0.4; z -= 0.92) floor.box(0.17, 0.135 + 0.004 * random(), 0.905, { at: [side * (ROAD + 0.075) + 0.004 * (random() - 0.5), -0.012, z - 0.45], edge: 0.018, is: "rock", size: 0.5, color: mixed("#5b5f60", "#3f4446", random()), rough: 0.34, bump: 0.5 })
  // A gutter of setts along its foot.
  floor.slab(0.36, NEAR + 27.8, { at: [side * (ROAD - 0.18), 0.003, (NEAR - 27.8) / 2], is: "cobble", color: "#33383a", with: "#0e1213", size: 0.42, rough: 0.34 })
}
flat(-27.8, -28, ROAD, 26, PAVE, { is: "paving", color: "#4b4e4d", with: "#23282a", size: 0.62, rough: 0.42 })
flat(END, END + 1.7, -WALK, 26, PAVE, { is: "paving", color: "#4b4e4d", with: "#23282a", size: 0.62, rough: 0.42, bump: 0.7 })
for (let x = -WALK + 2.3; x < 24; x += 0.92) floor.box(0.905, 0.136, 0.17, { at: [x + 0.45, -0.012, END + 1.78], edge: 0.018, is: "rock", size: 0.5, color: mixed("#5b5f60", "#3f4446", random()), rough: 0.34, bump: 0.5 })
function mixed(one, two, share) {
  return `#${new THREE.Color(one).lerp(new THREE.Color(two), share).getHexString()}`
}

// The rails: a bright head and a dark groove, let into the road, straight until the street turns.
const TRACK = -0.45
export const BEND = { x: TRACK + 8.6, z: -23.6, r: 8.6 }
const way = [...Array.from({ length: 48 }, (_, step) => [TRACK, NEAR - step, 0]), ...Array.from({ length: 41 }, (_, step) => { const a = (step / 40) * (Math.PI / 2); return [BEND.x - Math.cos(a) * BEND.r, BEND.z - Math.sin(a) * BEND.r, a] }), [24, BEND.z - BEND.r, Math.PI / 2]]
const strip = (into, off, wide, y, options) => into.skin([-0.5, 0.5].map((edge) => way.map(([x, z, a]) => { const out = off + edge * wide; return [x + Math.cos(a) * out, y, z + Math.sin(a) * out] })), { fine: 1, ...options })
for (const side of [-1, 1]) {
  const rail = side * 0.7175
  strip(floor, rail, 0.058, 0.004, { is: "polished", color: "#aab2b1" })
  strip(b, rail - side * 0.052, 0.04, 0.003, { color: "#020303", rough: 0.9 })
  strip(floor, rail - side * 0.082, 0.018, 0.004, { is: "polished", color: "#7d8584" })
}

// Iron let into the road: a manhole, a drain by the kerb, and the grate the steam comes from.
const CAST = { is: "cast", color: "#3b3f40", rough: 0.42 }
function manhole(x, z) {
  b.group({ at: [x, 0.002, z], turn: 0.4 }, () => {
    b.lathe([[0.35, 0], [0.35, 0.007], [0.385, 0.007], [0.385, 0]], { sides: 48, ...CAST })
    b.lathe([[0.001, 0.004], [0.34, 0.004], [0.34, 0]], { sides: 48, ...CAST })
    for (let row = -5; row <= 5; row++) for (let place = -5; place <= 5; place++) {
      const [px, pz] = [row * 0.058, place * 0.058]
      if (Math.hypot(px, pz) < 0.315) b.box(0.036, 0.006, 0.012, { at: [px, 0.003, pz], turn: (row + place) % 2 ? 0 : Math.PI / 2, ...CAST, edge: 0, rough: 0.3 })
    }
  })
}
manhole(1.35, 3.4)
manhole(0.3, -19.5)
export const GRATE = [-2.5, 0, -27.2]
b.group({ at: GRATE }, () => {
  b.box(1.24, 0.008, 0.74, { edge: 0.003, ...CAST })
  b.box(1.1, 0.0085, 0.6, { color: "#020303", rough: 1, edge: 0 })
  for (let bar = 0; bar < 15; bar++) b.box(0.03, 0.011, 0.6, { at: [-0.51 + bar * 0.073, 0, 0], ...CAST, edge: 0.003 })
  for (const z of [-0.1, 0.1]) b.box(1.1, 0.012, 0.03, { at: [0, 0, z], ...CAST, edge: 0.003 })
})
for (const [x, z] of [[-ROAD + 0.2, 1.1], [ROAD - 0.2, -14.5], [-ROAD + 0.2, -15.6]]) b.group({ at: [x, 0.004, z] }, () => {
  b.box(0.34, 0.006, 0.5, { edge: 0.003, ...CAST })
  for (let bar = 0; bar < 7; bar++) b.box(0.26, 0.0075, 0.028, { at: [0, 0, -0.19 + bar * 0.063], color: "#020303", rough: 1, edge: 0 })
})

// ---------------------------------------------------------------- the other side
// A warehouse of brick, with its iron stair, its shutter and one lamp over the loading door.
const IRON = { is: "painted", color: "#12181a", rough: 0.36 }
const [LONG, HIGH] = [22, 11.6]
b.group({ at: [WALK, PAVE, -13], turn: -Math.PI / 2 }, () => {
  // Along x from the far end (0) to the near one (LONG).
  const bays = [2.2, 5.4, 8.6, 11.8, 15, 18.2, 21]
  const glazed = bays.flatMap((x) => [4.6, 8.0].map((y) => [x - 0.85, y]))
  b.wall([0, -0.2], [LONG, -0.2], HIGH, { thick: 0.4, ...BRICK, openings: [{ at: 6.1, width: 3.1, sill: 0, head: 3.1 }, { at: 11.2, width: 1.3, sill: 0, head: 2.5 }] })
  b.box(LONG, 0.55, 0.06, { at: [LONG / 2, 0, 0.02], is: "concrete", color: "#4c5150", rough: 0.5 })
  for (const y of [3.7, 7.2, 10.7]) b.box(LONG, 0.16, 0.09, { at: [LONG / 2, y, 0.03], is: "brick", color: "#59301f", with: "#3b3632" })
  b.group({ at: [0, HIGH - 0.2, 0] }, () => cornice(b, LONG, 1.3, { is: "concrete", color: "#5d5f5a", rough: 0.6 }))
  for (const [x, y] of glazed) {
    // Iron windows of many small panes, set back under a flat arch.
    b.box(1.7, 2.1, 0.06, { at: [x + 0.85, y, 0.005], color: "#0a0d0e", rough: 0.5 })
    b.box(1.95, 0.24, 0.05, { at: [x + 0.85, y + 2.1, 0.02], is: "brick", color: "#6b3a28", with: "#3b3632" })
    b.box(1.95, 0.1, 0.2, { at: [x + 0.85, y - 0.1, 0.06], is: "concrete", color: "#5e605b", rough: 0.4 })
    for (let column = 0; column < 4; column++) for (let row = 0; row < 5; row++) {
      // Somebody is working late, two windows along; a few of the panes have been painted over.
      const lit = y < 6 && [4.55, 7.75, 14.15].some((at) => Math.abs(x - at) < 0.1) && random() > 0.12
      b.box(0.385, 0.385, 0.008, { at: [x + 0.2 + column * 0.425 + 0.01, y + 0.02 + row * 0.415, 0.035], turn: [0.03 * (random() - 0.5), 0.05 * (random() - 0.5), 0], edge: 0, color: lit ? mixed("#ffc76a", "#a8742a", row / 5 + 0.3 * random()) : "#080c0e", rough: 0.05, glow: lit ? 0.75 : 0 })
    }
  }
  // The roller shutter, its box and its rails.
  b.group({ at: [7.65, 0, -0.16] }, () => {
    for (let slat = 0; slat < 30; slat++) b.box(3.1, 0.1, 0.03, { at: [0, slat * 0.1, 0.012 * Math.sin(slat * 2.4) * 0.2], edge: 0.012, is: "painted", color: "#23474a", rough: 0.4, size: 2 })
    b.box(3.3, 0.36, 0.34, { at: [0, 2.95, 0.12], ...IRON })
    for (const x of [-1.58, 1.58]) b.box(0.09, 3, 0.14, { at: [x, 0, 0.1], ...IRON })
    b.box(0.5, 0.05, 0.05, { at: [0, 0.42, 0.04], ...IRON })
  })
  // The loading door, and its lamp on a bent arm.
  b.group({ at: [11.85, 0, -0.18] }, () => {
    for (let board = 0; board < 8; board++) b.box(0.158, 2.42, 0.05, { at: [-0.553 + board * 0.158, 0.03, 0], is: "wood", color: "#2c5150", rough: 0.4, edge: 0.006 })
    for (const y of [0.4, 1.9]) b.box(1.2, 0.09, 0.02, { at: [0, y, 0.035], ...IRON })
    b.box(0.03, 0.16, 0.05, { at: [0.42, 1.1, 0.05], ...IRON })
  })
  b.box(1.7, 0.14, 0.5, { at: [11.85, 0, 0.2], is: "concrete", color: "#5a5d5b", rough: 0.4, edge: 0.02 })
  b.tube([[11.85, 3.0, 0.02], [11.85, 3.3, 0.12], [11.85, 3.42, 0.42], [11.85, 3.28, 0.68], [11.85, 3.12, 0.72]], 0.017, { ...IRON, steps: 22 })
  pendant(b, { at: [11.85, 2.9, 0.72], shade: "dish", color: "#1c4d4a", lining: "#ffcf86", size: 1.05, glow: 6, top: 3.12 })
  // Bills pasted up between the doors, one over the corner of another.
  const bill = (x, y, w, h, tilt, ground, draw) => b.group({ at: [x, y, 0.004], turn: [0, 0, tilt] }, () => {
    b.box(w, h, 0.003, { is: "paper", color: ground, rough: 0.5, edge: 0 })
    draw(w, h)
  })
  const shape = (points, color, z = 0.0035) => b.extrude(points, 0.001, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], color, rough: 0.55 })
  const disc = (x, y, r, color, z) => shape(Array.from({ length: 28 }, (_, step) => [x + Math.cos((step / 28) * TAU) * r, y + Math.sin((step / 28) * TAU) * r]), color, z)
  const words = (text, y, size, color) => write(b, text, { size, weight: 0.17, deep: 0.001, at: [0, y, 0.0035], color, rough: 0.6 })
  bill(9.72, 1.22, 0.62, 0.92, 0.02, "#d9c99a", (w, h) => { disc(0, h * 0.6, 0.2, "#17605a"); disc(0.07, h * 0.64, 0.16, "#d9c99a", 0.005); words("MOON", 0.17, 0.12, "#17605a"); words("DANCE", 0.05, 0.08, "#17605a") })
  bill(10.36, 1.14, 0.6, 0.86, -0.03, "#17494c", (w, h) => { for (let ray = 0; ray < 9; ray++) { const a = (ray / 8) * Math.PI; shape([[Math.cos(a - 0.09) * 0.08, 0.36 + Math.sin(a - 0.09) * 0.08], [Math.cos(a) * 0.27, 0.36 + Math.sin(a) * 0.27], [Math.cos(a + 0.09) * 0.08, 0.36 + Math.sin(a + 0.09) * 0.08]], "#e9b13c") } disc(0, 0.36, 0.1, "#e9b13c"); words("MARKET", 0.2, 0.1, "#efe2ba"); words("SUNDAYS", 0.07, 0.075, "#efe2ba") })
  bill(10.02, 2.02, 0.7, 0.46, 0.015, "#e8dfc4", () => { words("TO LET", 0.24, 0.13, "#22383a"); words("ASK WITHIN", 0.09, 0.07, "#22383a") })
  // Pipes down the front.
  for (const x of [0.5, 10.8, 20.4]) {
    b.tube([[x, HIGH - 0.4, 0.14], [x, 5, 0.14], [x, 0.4, 0.14], [x, 0.18, 0.18], [x, 0.08, 0.3]], 0.055, { ...IRON, steps: 40, sides: 10 })
    for (let y = 1.2; y < HIGH; y += 2.1) b.box(0.18, 0.05, 0.2, { at: [x, y, 0.08], ...IRON })
  }
  stairs()
})
// The iron stair: three landings, two flights, a ladder drawn up at the foot.
function stairs() {
  const [x0, x1, deep] = [12.9, 17.9, 1.15]
  const levels = [3.95, 7.35]
  const bar = { ...IRON, edge: 0 }
  for (const y of levels) {
    for (const z of [0.06, deep]) b.box(x1 - x0, 0.12, 0.05, { at: [(x0 + x1) / 2, y - 0.12, z], ...bar })
    for (const x of [x0, x1]) b.box(0.05, 0.12, deep, { at: [x, y - 0.12, deep / 2], ...bar })
    for (let x = x0 + 0.06; x < x1; x += 0.075) b.box(0.014, 0.03, deep - 0.06, { at: [x, y - 0.03, deep / 2 + 0.02], ...bar })
    for (let z = 0.2; z < deep; z += 0.24) b.box(x1 - x0, 0.018, 0.012, { at: [(x0 + x1) / 2, y - 0.045, z], ...bar })
    for (const x of [x0 + 0.05, (x0 + x1) / 2, x1 - 0.05]) {
      b.tube([[x, y - 0.1, deep - 0.05], [x, y - 0.7, deep * 0.35], [x, y - 1.05, 0.04]], 0.02, { ...bar, steps: 6, sides: 6 })
    }
    // Rails round it.
    for (const up of [0.5, 1.02]) {
      b.cylinder(0.019, 0.019, x1 - x0, { at: [x0, y + up, deep], turn: [0, 0, -Math.PI / 2], sides: 8, ...bar })
      for (const x of [x0, x1]) b.cylinder(0.019, 0.019, deep, { at: [x, y + up, 0], turn: [Math.PI / 2, 0, 0], sides: 8, ...bar })
    }
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 32) b.box(0.012, 1.02, 0.012, { at: [x, y, deep], ...bar })
    for (const x of [x0, x1]) for (let z = 0.15; z < deep; z += 0.155) b.box(0.012, 1.02, 0.012, { at: [x, y, z], ...bar })
  }
  // The flight between them, and the ladder.
  const flight = (from, to, y0, y1, z) => {
    const [run, rise] = [to - from, y1 - y0]
    const long = Math.hypot(run, rise)
    for (const side of [-0.29, 0.29]) {
      b.box(long, 0.16, 0.025, { at: [(from + to) / 2, (y0 + y1) / 2 - 0.08, z + side], turn: [0, 0, Math.atan2(rise, run)], ...bar })
      b.box(long, 0.03, 0.03, { at: [(from + to) / 2, (y0 + y1) / 2 + 0.86, z + side], turn: [0, 0, Math.atan2(rise, run)], ...bar })
    }
    const steps = Math.round(rise / 0.21)
    for (let step = 1; step < steps; step++) {
      const [x, y] = [from + (run * step) / steps, y0 + (rise * step) / steps]
      b.box(0.24, 0.025, 0.56, { at: [x, y, z], ...bar })
      if (step % 3 === 0) for (const side of [-0.29, 0.29]) b.box(0.012, 0.88, 0.012, { at: [x, y, z + side], ...bar })
    }
  }
  flight(x0 + 1.0, x1 - 0.9, levels[0], levels[1], 0.75)
  flight(x0 + 0.9, x1 - 1.0, levels[1], HIGH, 0.4)
  for (const x of [x0 + 0.24, x0 + 0.66]) b.box(0.04, 3.1, 0.03, { at: [x, 2.05, deep + 0.06], ...bar })
  for (let y = 2.2; y < 5; y += 0.29) b.cylinder(0.012, 0.012, 0.42, { at: [x0 + 0.24, y, deep + 0.06], turn: [0, 0, -Math.PI / 2], sides: 6, ...bar })
}
// Round the corner the houses go on, asleep.
for (const [x, wall, lit, seed] of [[DOOR[0] + 6.4, GREY, [[0, 1], [1, 0]], 12], [DOOR[0] + 13.4, BRICK, [[1, 1]], 15]]) both({ at: [x, PAVE, END] }, () => {
  shopfront(b, panes, { wide: 7, paint: "#1b2a2b", door: seed === 12 ? 5.7 : 1.3 })
  b.box(7, 3.1, 0.2, { at: [3.5, 0, -1.7], color: "#081011" })
  house(b, { wide: 7, wall, lit, seed, head: "hood" })
})
// Past it, houses whose shops are shut for the night.
both({ at: [WALK, PAVE, -27.8], turn: -Math.PI / 2 }, () => {
  for (const [at, wide, paint, wall, lit] of [[0, 7.4, "#1b2f33", GREY, [[1, 1]]], [7.4, 7.4, "#2a2219", PALE, [[0, 0]]]]) both({ at: [at, 0, 0] }, () => {
    shopfront(b, panes, { wide, paint, door: at ? 1.3 : 6.1 })
    b.box(wide, 3.1, 0.2, { at: [wide / 2, 0, -1.7], is: "velvet", color: "#0d1c1d" })
    house(b, { wide, wall, lit, head: at ? "hood" : undefined, shutter: at ? undefined : "#2c3b38", seed: at + 4 })
  })
})
b.box(20, 13, 0.4, { at: [WALK + 10, PAVE, -27.6], ...DARK })

// A street lamp of the old kind, and the same again by the turn.
export const POSTS = [[3.82, -4.9], [3.82, -24.6], [9.6, END + 1.4]]
for (const [x, z] of POSTS) b.group({ at: [x, PAVE, z] }, () => {
  b.lathe([[0.17, 0], [0.17, 0.08], [0.14, 0.12], [0.135, 0.5], [0.115, 0.56], [0.1, 0.62], [0.085, 0.9], [0.075, 0.95], [0.065, 1.1], [0.05, 2.7], [0.066, 2.74], [0.066, 2.8], [0.046, 2.86], [0.038, 4.5], [0.05, 4.56], [0.02, 4.7], [0.001, 4.74]], { sides: 18, ...IRON })
  for (let flute = 0; flute < 10; flute++) b.cylinder(0.008, 0.01, 1.5, { at: [Math.cos(flute * 0.628) * 0.058, 1.12, Math.sin(flute * 0.628) * 0.058], sides: 5, ...IRON })
  b.tube([[0, 4.35, 0], [-0.2, 4.62, 0], [-0.62, 4.78, 0], [-1.0, 4.66, 0], [-1.06, 4.5, 0]], 0.021, { ...IRON, steps: 30 })
  b.tube([[0, 4.0, 0], [-0.24, 4.2, 0], [-0.4, 4.45, 0], [-0.36, 4.62, 0], [-0.24, 4.6, 0]], 0.011, { ...IRON, steps: 26 })
  b.group({ at: [-1.06, 4.2, 0] }, () => {
    b.lathe([[0.31, 0.06], [0.3, 0.075], [0.16, 0.16], [0.08, 0.22], [0.05, 0.3], [0.03, 0.32]], { sides: 26, ...IRON, color: "#143331" })
    b.lathe([[0.29, 0.07], [0.15, 0.15], [0.02, 0.19]], { sides: 26, color: "#b9d6cf", rough: 0.4, glow: 0.7 })
    b.lathe([[0.001, -0.12], [0.07, -0.1], [0.12, -0.04], [0.14, 0.04], [0.14, 0.1]], { sides: 20, color: "#8ff5e2", glow: 4.2, rough: 0.1 })
  })
})

// ---------------------------------------------------------------- strings of bulbs, across from house to house
// Each: where along the street, how high its two ends are, and how far the second lies nearer. It is
// switched with the shop a few metres before it.
export const STRINGS = [[6.4, 6.3, 6.5, 0.5], [0.6, 6.65, 6.2, -0.7], [-5.2, 6.3, 6.5, 0.4], [-11.4, 6.65, 6.2, -0.4], [-17.6, 6.3, 6.5, 0.8], [-24.2, 6.65, 6.2, -0.3]]
export const BULBS = 17
export const SAG = 4.2
STRINGS.forEach(([z, y0, y1, drift]) => {
  const along = (u) => [mix(-WALK, WALK, u), mix(y0, y1, u) - SAG * u * (1 - u), z + drift * (u - 0.5)]
  b.tube(Array.from({ length: 13 }, (_, step) => along(step / 12)), 0.007, { steps: 36, sides: 4, color: "#0a0c0d", rough: 0.6 })
  for (let bulb = 0; bulb < BULBS; bulb++) {
    const [x, y, at] = along((bulb + 0.5) / BULBS)
    b.cylinder(0.016, 0.019, 0.055, { at: [x, y - 0.062, at], sides: 6, color: "#121516", rough: 0.5 })
    b.lathe([[0.001, -0.075], [0.028, -0.062], [0.037, -0.034], [0.024, 0.0], [0.014, 0.016]], { at: [x, y - 0.075, at], sides: 9, color: "#ffc46a", glow: 5.5, rough: 0.1 })
  }
})

// ---------------------------------------------------------------- the hotel at the turn
const CREAM = { is: "plaster", color: "#8f8a76" }
both({ at: [DOOR[0], PAVE, END] }, () => {
  const half = 6.4
  const openings = [{ at: half - 1.0, width: 2, sill: 0, head: 3.1 }, ...[-4.6, -2.75, 2.75, 4.6].map((x) => ({ at: half + x - 0.62, width: 1.24, sill: 0.85, head: 2.95 }))]
  b.wall([-half, -0.2], [half, -0.2], 3.9, { thick: 0.4, is: "concrete", color: "#5b6160", rough: 0.5, openings })
  // Courses of stone round the ground floor.
  for (let row = 0; row < 7; row++) for (const [from, to] of [[-half, -5.35], [-3.85, -3.5], [-2.0, -1.12], [1.12, 2.0], [3.5, 3.85], [5.35, half]]) b.box(to - from - 0.02, 0.5, 0.06, { at: [(from + to) / 2, 0.02 + row * 0.53, 0.02], is: "concrete", color: "#6a706d", rough: 0.42, edge: 0.018 })
  for (const x of [-4.6, -2.75, 2.75, 4.6]) {
    // Tall windows, their curtains drawn back and a lamp on the sill inside.
    glowing(b, 1.24, 2.1, { at: [x, 0.85, -0.62], lamp: [0.15, 0.24], color: "#ffc874", dim: "#5b3513", reach: 1.7, glow: 0.62 })
    for (const side of [-1, 1]) b.skin([0, 0.35, 0.7, 1].map((down) => Array.from({ length: 13 }, (_, fold) => [side * (0.62 - fold * 0.036 * (0.55 + 0.45 * Math.abs(down - 0.55) * 2)), 2.1 * (1 - down), 0.028 * Math.cos(fold * 1.9)])), { at: [x, 0.85, -0.36], flip: side > 0, fine: [3, 2], is: "velvet", size: 0.4, color: "#1f5a50", glow: 0.05, through: 0.4 })
    for (const side of [-1, 1]) b.box(0.07, 2.1, 0.1, { at: [x + side * 0.585, 0.85, -0.16], is: "painted", color: "#d9d2bb" })
    for (const y of [0.85, 1.95, 2.88]) b.box(1.24, 0.06, 0.08, { at: [x, y, -0.16], is: "painted", color: "#d9d2bb" })
    b.box(1.5, 0.1, 0.3, { at: [x, 0.76, 0.02], is: "concrete", color: "#7e837d", rough: 0.4, edge: 0.014 })
    pane(panes, 1.12, 2.0, { at: [x, 0.9, -0.14] })
    b.group({ at: [x + 0.18, 0.86, -0.45], scale: 1.1 }, () => {
      b.lathe([[0.001, 0], [0.07, 0], [0.05, 0.03], [0.02, 0.08], [0.045, 0.18], [0.012, 0.28], [0.012, 0.36]], { is: "polished", color: "#b98f45" })
      b.lathe([[0.17, 0.33], [0.1, 0.54], [0.095, 0.54], [0.165, 0.33], [0.17, 0.33]], { sides: 30, is: "linen", sheen: 0, color: "#f0cd8d", through: 0.8, glow: 1.6 })
    })
  }
  // A lantern each side of the door.
  for (const side of [-1, 1]) b.group({ at: [side * 1.56, 2.3, 0.05] }, () => {
    b.box(0.09, 0.3, 0.03, { at: [0, 0.02, 0.01], ...IRON })
    b.tube([[0, 0.12, 0.02], [0, 0.04, 0.12], [0, 0.0, 0.2]], 0.012, { ...IRON, steps: 10 })
    b.lathe([[0.001, -0.02], [0.05, 0], [0.055, 0.02]], { at: [0, 0, 0.2], sides: 6, flat: true, ...IRON })
    b.lathe([[0.05, 0.02], [0.085, 0.3], [0.08, 0.3]], { at: [0, 0, 0.2], sides: 6, flat: true, color: "#ffd596", glow: 1.5, rough: 0.2 })
    b.lathe([[0.1, 0.29], [0.1, 0.31], [0.04, 0.4], [0.02, 0.41], [0.02, 0.45], [0.001, 0.46]], { at: [0, 0, 0.2], sides: 6, flat: true, ...IRON })
    for (let rib = 0; rib < 6; rib++) b.tube([[Math.sin(rib * 1.047) * 0.054, 0.02, 0.2 + Math.cos(rib * 1.047) * 0.054], [Math.sin(rib * 1.047) * 0.089, 0.3, 0.2 + Math.cos(rib * 1.047) * 0.089]], 0.006, { ...IRON, steps: 1, sides: 5 })
  })
  // The steps, wet, and brass rails up them.
  for (let step = 0; step < 3; step++) b.box(3.2 - step * 0.34, 0.15, 1.25 - step * 0.36, { at: [0, step * 0.15, 0.625 - step * 0.18], is: "marble", color: "#8d9490", with: "#4d5553", rough: 0.16, edge: 0.014 })
  const brass = { is: "polished", color: "#c79b4e" }
  for (const x of [-1.22, 1.22]) {
    b.tube([[x, 0.12, 1.02], [x, 0.92, 1.02], [x, 1.06, 0.9], [x, 1.36, 0.2], [x, 1.36, 0.02]], 0.02, { ...brass, steps: 34, sides: 10 })
    b.ball(0.035, { at: [x, 0.98, 1.03], detail: 3, ...brass })
  }
  // The door: two leaves of glass and brass, folded back into the hall.
  const oak = { is: "wood", color: "#4a2d18", rough: 0.3 }
  for (const side of [-1, 1]) {
    b.box(0.14, 3.1, 0.42, { at: [side * 0.98, 0, -0.2], ...oak })
    b.group({ at: [side * 0.9, 0.45, -0.3], turn: side * 1.32 }, () => {
      const out = -side
      for (const x of [0.05, 0.78]) b.box(0.1, 2.05, 0.05, { at: [out * x, 0, 0], ...oak })
      for (const [y, tall] of [[0, 0.3], [1.0, 0.09], [1.96, 0.1]]) b.box(0.7, tall, 0.05, { at: [out * 0.415, y, 0], ...oak })
      b.box(0.62, 0.16, 0.012, { at: [out * 0.415, 0.07, 0.03], ...brass })
      b.tube([[out * 0.72, 0.84, 0.03], [out * 0.72, 0.88, 0.1], [out * 0.72, 1.24, 0.1], [out * 0.72, 1.28, 0.03]], 0.014, { ...brass, steps: 18 })
    })
  }
  b.box(2, 0.1, 0.4, { at: [0, 3.05, -0.2], ...oak })
  b.box(1.9, 0.09, 0.12, { at: [0, 2.5, -0.2], ...oak })
  for (const x of [-0.48, 0, 0.48]) b.box(0.03, 0.5, 0.05, { at: [x, 2.57, -0.2], ...oak })
  hall()
  // A canopy of iron and glass, bulbs all round its edge.
  b.group({ at: [0, 3.55, 0] }, () => {
    const [w, d] = [1.75, 1.65]
    for (const x of [-w, w]) b.box(0.05, 0.16, d, { at: [x, 0, d / 2], ...IRON })
    b.box(w * 2 + 0.05, 0.16, 0.05, { at: [0, 0, d], ...IRON })
    for (let bar = 0; bar <= 8; bar++) b.box(0.03, 0.04, d + 0.02, { at: [-w + (bar * w) / 4, 0.18, d / 2], turn: [-0.08, 0, 0], ...IRON })
    b.box(w * 2, 0.012, d, { at: [0, 0.2, d / 2], turn: [-0.08, 0, 0], color: "#31443f", rough: 0.08, through: 1, edge: 0 })
    const bulb = (x, z) => {
      b.cylinder(0.022, 0.022, 0.03, { at: [x, -0.02, z], ...brass, sides: 10 })
      b.ball(0.034, { at: [x, -0.045, z], detail: 2, color: "#ffc874", glow: 6 })
    }
    for (let at = 0; at <= 12; at++) bulb(-w + (at * w) / 6, d)
    for (let at = 1; at < 6; at++) for (const x of [-w, w]) bulb(x, (at * d) / 6)
    for (const x of [-w + 0.1, w - 0.1]) b.tube([[x, 0.18, d - 0.1], [x * 0.98, 0.9, d * 0.45], [x * 0.96, 1.35, 0.02]], 0.012, { ...IRON, steps: 8 })
  })
  b.group({ at: [-half, 0, 0] }, () => house(b, { wide: half * 2, base: 3.9, bays: 6, floors: 3, wall: CREAM, stone: "#7f8279", bar: "#b9b6a4", head: "hood", lit: [[0, 1], [1, 4], [2, 2]], pipe: 0.4, seed: 6 }))
  // HOTEL, in red, a letter to a storey's third.
  b.group({ at: [-2.35, 3.6, 0.36] }, () => {
    b.box(0.94, 5.2, 0.16, { at: [0, 0, -0.1], is: "painted", color: "#0d1213", rough: 0.6, edge: 0.03 })
    for (const y of [0.4, 2.6, 4.8]) for (const x of [-0.32, 0.32]) b.box(0.06, 0.06, 0.36, { at: [x, y, -0.28], ...IRON })
    // Each letter is a painted tray with its tubes inside it.
    ;[..."HOTEL"].forEach((letter, index) => write(b, letter, { size: 0.8, weight: 0.24, deep: 0.03, at: [0, 4.19 - index, -0.02], color: "#8c1208", rough: 0.5, glow: 0.32 }))
    ;[..."HOTEL"].forEach((letter, index) => neon(b, [0.6, 0.45].flatMap((size, line) => capital(letter, size, 4.2 - index * 1.0 + (0.6 - size) * 0.65, { color: "#ff1c0c", core: "#ff5a38", bright: line ? 0.85 : 1 })), { r: 0.017, off: 0.07, glow: 3, wire: false }))
  })
  b.box(half * 2, 14, 0.4, { at: [0, 0, -6.2], color: "#050707" })
  // A roof of slate, leaning back, with three windows let into it and its chimneys at either end.
  b.box(half * 2, 2.9, 0.2, { at: [0, 13.6, -0.62], turn: [-0.3, 0, 0], is: "tiles", color: "#2b3a3f", with: "#10171a", size: 1.3, rough: 0.3 })
  b.box(half * 2 + 0.2, 0.16, 0.5, { at: [0, 16.35, -1.5], is: "concrete", color: "#5d625e" })
  for (const x of [-4.2, 0, 4.2]) b.group({ at: [x, 13.95, -0.2] }, () => {
    const lit = x === 0
    b.box(1.3, 1.7, 1.2, { at: [0, 0, -0.6], is: "plaster", color: "#7f8279" })
    if (lit) glowing(b, 0.76, 1.2, { at: [0, 0.28, 0.006], lamp: [0.2, 0.7], reach: 1 })
    else b.box(0.76, 1.2, 0.01, { at: [0, 0.28, 0.002], color: "#070b0d", rough: 0.05, edge: 0 })
    for (const at of [-0.41, 0, 0.41]) b.box(at ? 0.07 : 0.03, 1.28, 0.05, { at: [at, 0.24, 0.02], is: "painted", color: "#b9b6a4", edge: 0 })
    for (const y of [0.22, 0.86, 1.46]) b.box(0.86, 0.06, 0.05, { at: [0, y, 0.02], is: "painted", color: "#b9b6a4", edge: 0 })
    b.group({ at: [-0.78, 1.7, 0] }, () => cornice(b, 1.56, 0.8, { is: "plaster", color: "#8f8d80", rough: 0.5 }))
  })
  for (const x of [-half + 0.9, half - 0.9]) chimney(b, { at: [x, 13.6, -1.7], wide: 1.5, tall: 3.7, pots: 4, wall: DARK })
  // Dressed stone up its corners.
  for (const side of [-1, 1]) for (let row = 0; row < 17; row++) b.box(row % 2 ? 0.36 : 0.56, 0.5, 0.07, { at: [side * (half - (row % 2 ? 0.18 : 0.28)), 4.12 + row * 0.53, 0.02], is: "concrete", color: "#7f8279", rough: 0.45, edge: 0.016 })
})
// The hall behind the door: a chequered floor, a desk with its lamp, keys on their hooks, the stair.
function hall() {
  b.box(9, 0.45, 5.6, { at: [0, 0, -3.2], is: "tiles", color: "#c9c0a4", with: "#1e2624", size: 1.8, rough: 0.12 })
  b.box(9, 0.2, 5.6, { at: [0, 3.45, -3.2], is: "plaster", color: "#a5946d" })
  b.box(9, 3.3, 0.2, { at: [0, 0.4, -5.6], is: "plaster", color: "#8a7a4c" })
  for (const x of [-1.9, 2.6]) b.box(0.2, 3.3, 5.6, { at: [x, 0.4, -3.2], is: "plaster", color: "#7f7046" })
  const oak = { is: "wood", color: "#5b371d", rough: 0.26 }
  b.box(4.3, 1.0, 0.05, { at: [0.35, 0.45, -5.47], ...oak })
  b.box(4.3, 0.07, 0.1, { at: [0.35, 1.45, -5.45], ...oak })
  // The desk.
  b.box(1.35, 1.0, 0.6, { at: [-0.9, 0.45, -4.35], ...oak, edge: 0.012 })
  b.box(1.5, 0.05, 0.72, { at: [-0.9, 1.45, -4.35], is: "marble", color: "#28403b", with: "#0f1c1a", rough: 0.12, edge: 0.012 })
  b.group({ at: [-1.15, 1.5, -4.35] }, () => {
    b.lathe([[0.001, 0], [0.1, 0], [0.06, 0.03], [0.014, 0.05], [0.012, 0.3]], { is: "polished", color: "#b98f45" })
    b.lathe([[0.18, 0.28], [0.1, 0.46], [0.095, 0.46], [0.175, 0.28], [0.18, 0.28]], { sides: 30, color: "#1f8f68", glow: 0.9, rough: 0.1 })
    b.ball(0.04, { at: [0, 0.31, 0], color: "#ffdf9f", glow: 7 })
  })
  b.lathe([[0.001, 0], [0.05, 0], [0.052, 0.01], [0.03, 0.035], [0.008, 0.045], [0.006, 0.06]], { at: [-0.6, 1.5, -4.2], is: "polished", color: "#c79b4e" })
  b.box(1.5, 0.95, 0.06, { at: [-0.95, 1.85, -5.46], ...oak, color: "#3f2512" })
  for (let row = 0; row < 4; row++) for (let place = 0; place < 7; place++) {
    b.box(0.17, 0.19, 0.03, { at: [-1.58 + place * 0.21, 1.9 + row * 0.225, -5.42], color: "#1a100a", rough: 0.8 })
    if ((row * 7 + place * 3) % 5) b.cylinder(0.012, 0.02, 0.09, { at: [-1.58 + place * 0.21, 1.93 + row * 0.225, -5.38], sides: 8, is: "polished", color: "#c79b4e" })
  }
  // The stair, going up to the right, a runner down the middle of it.
  for (let step = 0; step < 13; step++) {
    b.box(1.35, 0.18 * (step + 1), 0.28, { at: [1.55, 0.45, -3.2 - step * 0.19], ...oak })
    b.box(0.82, 0.012, 0.29, { at: [1.55, 0.45 + 0.18 * (step + 1), -3.195 - step * 0.19], is: "carpet", color: "#1c6157" })
    b.box(0.82, 0.18, 0.012, { at: [1.55, 0.45 + 0.18 * step, -3.05 - step * 0.19], is: "carpet", color: "#1c6157" })
    b.lathe([[0.02, 0], [0.028, 0.1], [0.016, 0.3], [0.026, 0.55], [0.018, 0.8]], { at: [0.92, 0.45 + 0.18 * (step + 1), -3.2 - step * 0.19], sides: 10, is: "painted", color: "#d5cbac" })
  }
  b.box(0.07, 0.06, 3.4, { at: [0.92, 2.6, -4.4], turn: [0.757, 0, 0], ...oak })
  b.slab(1.1, 2.6, { at: [-0.05, 0.456, -1.9], is: "carpet", color: "#1c6157" })
  pendant(b, { at: [0, 2.35, -2.1], shade: "globe", bulb: "#ffdca0", size: 1.6, glow: 8, top: 3.5 })
}

// ---------------------------------------------------------------- the van, and what stands about
export const VAN = [2.18, 0, -8.6]
b.group({ at: VAN, turn: 0.02 }, () => van(b))

// The florist's, out on the pavement: a low step, and tins and pots on it and before it.
b.box(0.5, 0.2, 2.9, { at: [-WALK + 0.42, PAVE, -12.35], is: "wood", color: "#6a4d30", rough: 0.42, edge: 0.01 })
;["whites", "spires", "yellows", "suns", "rounds", "whites"].forEach((kind, place) => outside(kind, -WALK + 0.42, 0.2, -11.15 - place * 0.48, 0.14, 0.3, place * 2))
;["puffs", "blues", "creams", "ambers", "ferns", "sprays", "puffs"].forEach((kind, place) => outside(kind, -WALK + 0.86 + 0.05 * (place % 2), 0, -10.95 - place * 0.45, 0.135, 0.25, place + 1))
function outside(kind, x, up, z, r, h, look) {
  vase(b, [x, PAVE + up, z], r, h, look)
  bouquets.push({ at: [x, PAVE + up + h * 0.82, z], kind, across: r * 2.7 })
}
// Somebody's bicycle, left against the wall by the hotel.
b.group({ at: [-WALK + 0.42, PAVE, -31.4], turn: [0.13, Math.PI / 2 - 0.05, 0] }, () => bicycle(b))
// The baker's crates.
for (const [x, y, z, turn] of [[-5.0, 0, -2.75, 0.06], [-5.03, 0.27, -2.72, -0.05], [-4.98, 0.54, -2.78, 0.1]]) b.group({ at: [x, PAVE + y, z], turn }, () => {
  const deal = { is: "wood", color: "#8a6a42", rough: 0.55, edge: 0.003 }
  for (const side of [-1, 1]) for (const up of [0.02, 0.1, 0.18]) {
    b.box(0.6, 0.065, 0.012, { at: [0, up, side * 0.2], ...deal })
    b.box(0.012, 0.065, 0.4, { at: [side * 0.3, up, 0], ...deal })
  }
  for (const px of [-0.28, 0.28]) for (const pz of [-0.18, 0.18]) b.box(0.03, 0.25, 0.03, { at: [px, 0, pz], ...deal })
  b.box(0.58, 0.01, 0.38, { at: [0, 0.01, 0], ...deal })
})
// Iron posts along the kerb where the street narrows.
for (const z of [-15.3, -23.2, -26.4]) b.lathe([[0.075, 0], [0.075, 0.05], [0.055, 0.09], [0.045, 0.7], [0.06, 0.74], [0.06, 0.78], [0.04, 0.83], [0.058, 0.88], [0.05, 0.94], [0.001, 0.97]], { at: [-ROAD - 0.42, PAVE, z], sides: 18, ...IRON })

export const TERRAIN = null
export const BUILT = b.geometry()
export const PANES = panes.geometry()
export const FLOOR = floor.geometry()
// Where the water stands deepest: [x, z] and how far it reaches each way. The first four lie
// where the page opens, on a wide window and on a tall one: the red sign and the baker's window
// are seen in them.
export const POOLS = [[1.4, 8.4, 1.15, 3.4], [-0.75, 10.2, 1.0, 2.2], [1.3, 13.4, 0.9, 2.8], [-0.75, 14.6, 1.0, 2.2], [-1.9, 1.2, 1.1, 2.6], [1.45, 1.3, 1.0, 1.8], [0.8, -2.6, 0.9, 1.9], [-2.2, -7.4, 1.0, 2.8], [0.6, -13.4, 1.3, 2.2], [-1.7, -18.2, 1.3, 2.2], [0.9, -24.4, 2.0, 2.5], [-1.9, -29.2, 2.2, 1.7], [2.2, -31.2, 2.0, 1.4]].map((pool) => new THREE.Vector4(...pool))

// ---------------------------------------------------------------- what is set down by the piece
const PLANES = [[4.35, -13.4, 0], [4.3, -19.6, 2.1], [4.5, 6.4, 4.4]]
const crown = (options) => tree({ seed: 7, height: 8.6, spread: 5.6, clear: 0.36, trunk: 0.15, colors: ["#35502a", "#a98a34", "#6d7a30"], bark: "#7b7a62", ...options })
const drop = createBuilder()
const bead = new THREE.OctahedronGeometry(1) // so small that eight sides are round
drop.add(bead.setAttribute("normal", bead.attributes.position.clone()), { color: "#b7c8c4", rough: 0.03 })
// A leaf of the plane trees, flat on the wet road.
const fallen = createBuilder()
const lobes = [[0, -0.62], [0.03, -0.36], [0.3, -0.42], [0.26, -0.2], [0.52, -0.06], [0.27, 0.06], [0.34, 0.32], [0.13, 0.22], [0, 0.52]]
fallen.extrude([...lobes, ...lobes.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x * 0.13, z * 0.13]), 0.002, { color: "#b57a2a", rough: 0.42 })
export const SCATTER = [
  { geometry: crown({ leaves: 2600, leaf: 0.2 }), lite: crown({ leaves: 700, leaf: 0.3 }), spots: PLANES.map(([x, z, turn]) => ({ at: [x, PAVE, z], turn, scale: 1 + 0.06 * Math.sin(z) })) },
  ...Object.entries(BLOOMS).map(([kind, make]) => ({ geometry: make(), afloat: true, shadow: false, spots: bouquets.filter((place) => place.kind === kind).map(({ at, across }, index) => ({ at, turn: index * 1.7, scale: across / 0.36 })) })),
  { geometry: drop.geometry(), afloat: true, shadow: false, spots: beads(1000).map(({ at, ...spot }) => ({ ...spot, at: [VAN[0] + at[0], VAN[1] + at[1], VAN[2] + at[2]] })) },
  { geometry: fallen.geometry(), afloat: true, shadow: false, spots: strew({ count: 110, within: [-3.1, -26, 3.2, 12], ground: () => 0.002, size: [0.6, 1.15], tints: ["#ffffff", "#d8c090", "#8d9a5a"], seed: 12, apart: 0.25 }) },
]

export const WATER = []
// The last drops: off the awnings, the iron stair and the strings, each to where it lands.
export const DRIPS = []
const dripping = (at, to) => DRIPS.push({ at, to, every: 2.6 + 4.2 * random(), late: 9 * random() })
for (const [from, to] of [[2.6, -1.4], [-10.8, -14.2]]) for (let place = 0; place < 9; place++) dripping([-WALK + 1.41, PAVE + 2.01, mix(from, to, (place + random()) / 9)], PAVE)
for (let place = 0; place < 8; place++) dripping([WALK - 1.15, PAVE + 3.82, mix(-0.1, 4.9, random())], PAVE)
STRINGS.forEach(([z]) => { for (let place = 0; place < 5; place++) dripping([mix(-2.6, 2.6, random()), 5.3, z], 0) })
export const AIR = []

// ---------------------------------------------------------------- light
// The first sixteen are followed as they come off things (bounce.js), and the first few are
// stopped by walls. `shop` is whose lamp it is: Evening.js brings it up with the rest of that shop.
const middleOf = (windows) => windows.reduce((big, one) => (one[1] - one[0] > big[1] - big[0] ? one : big)).reduce((a, z) => (a + z) / 2)
export const LAMPS = [
  // (The lamp shop's comes last of them, past those that walls stop: among so many shades it would
  // draw rings of shadow on the wall behind.)
  ...SHOPS.map(({ key, from, windows, lamp: [color, power, deep] }, shop) => ({ at: [-WALK - deep, PAVE + 2.3, from - middleOf(windows)], color, power, reach: key === "lamps" ? 6 : 9, shop })).sort((one, two) => (one.reach < 9) - (two.reach < 9)),
  ...SHOPS.map(({ from, sign, tube: [color, power] }, shop) => ({ at: [-WALK + 2.0, PAVE + 3.5, from - sign + 0.9], color, power, reach: 8, shop, tube: true })),
  { at: [DOOR[0], 2.9, END - 2.2], color: "#ffbf73", power: 40, reach: 11 },
  { at: [DOOR[0], 3.35, END + 1.0], color: "#ffbf73", power: 13, reach: 9 },
  { at: [DOOR[0] - 2.2, 6.2, END + 2.3], color: "#ff2412", power: 9, reach: 11 },
  { at: [POSTS[0][0] - 1.06, 4.0, POSTS[0][1]], aim: [-0.1, -1, 0.05], wide: 1.25, soft: 0.9, color: "#8ff0df", power: 20, reach: 12 },
  { at: [WALK - 0.72, 2.75, -1.15], aim: [-0.25, -1, 0], wide: 1.1, soft: 0.8, color: "#ffc67a", power: 46, reach: 8 },
  ...POSTS.slice(1).map(([x, z]) => ({ at: [x - 1.06, 4.0, z], aim: [-0.1, -1, 0.05], wide: 1.25, soft: 0.9, color: "#8ff0df", power: 22, reach: 11 })),
]

export const ASSETS = []
export const MIRROR = { y: 0, strength: 1, scale: 1, reach: 0.16 }
export const BEAMS = []
export const SETTING = {
  sun: 1, ambient: 1, fog: 9, evenFog: true, mist: 0,
  shadow: [26, 60], sunAt: 60, bias: [-0.0004, 0.05], near: 0.08,
  shadeBox: [-10, -0.2, -42, 7, 9, 12], shade: 1, rim: 0.12, bounce: 1, lampShade: 4,
  picture: { exposure: 1.25, contrast: 1.08, colour: 1.05, vignette: 0.16, bloom: 1.1 },
}
