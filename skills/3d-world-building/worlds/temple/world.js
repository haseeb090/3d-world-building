// A mountain temple in the blue hour, just after rain: a wet path through a vermilion gate, stone
// lanterns along it, cedars in mist, a pond with a pagoda beyond it, and a hall lit from inside.
// What the buildings are made of is timber.js, what stands and grows about them garden.js, and the
// lanterns' light is Lanterns.js, since each of them lights in its own time.
//
// Metres. The visitor walks toward -z. The path, the court and the pond are all at y = 0, so that
// one MIRROR serves the three of them.
import { createBuilder } from "./build.js"
import { strew } from "./flora.js"
import { FIRE, boulder, cedar, fallenLeaf, flagstones, lantern, maple, mapleForm } from "./garden.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"
import { BRACKET, beam, bracket, endTile, post, rafter, rail, roof, screen } from "./timber.js"

const mix = (a, b, u) => a + (b - a) * u
const noise = createNoise(11)

export const GATE = { z: -14, high: 3.95 }
export const HALL = { z: -70, floor: 1.36, half: 8.6, deep: 13 }
export const POND = { x: -19.5, z: -41, rx: 10.5, rz: 13 }
export const PAGODA = { x: -37, z: -92 }
const PATH = { half: 1.7, from: 20, to: -50 }
const COURT = { half: 10.4, from: -49, to: -67 }
// When the last thing stands: the world of every page but the home page.
export const EVERYTHING = 3.9

// ---------------------------------------------------------------- the ground
const inside = (value, from, to, soft) => smoothstep(from - soft, from, value) * (1 - smoothstep(to, to + soft, value))
export const pondAt = (x, z) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) + 0.12 * (noise(x * 0.35, z * 0.35) - 0.5)
// How far a place belongs to the stones: the moss comes in over the path's edge, here more, there less.
const paved = (x, z) => Math.max(
  1 - smoothstep(-0.36, 0.06, Math.abs(x) - PATH.half - 0.36 * (noise(x * 0.9 + 5, z * 0.7) - 0.5)),
  inside(z, GATE.z - 3.7, GATE.z + 3.7, 0.8) * (1 - smoothstep(6.2, 7, Math.abs(x))),
  inside(z, COURT.to - 30, COURT.from, 0.9) * (1 - smoothstep(COURT.half, COURT.half + 1.2, Math.abs(x)))
)
function height(x, z) {
  const beside = Math.abs(x)
  const roll = noise.layered(x * 0.09 + 3, z * 0.09, 3)
  const bank = 0.13 + 0.36 * smoothstep(2.4, 9, beside) + (roll - 0.42) * 1.2 * smoothstep(3, 12, beside) + 0.3 * (noise.layered(x * 0.7, z * 0.5, 2) - 0.5) * smoothstep(1.6, 3.4, beside)
  const hills = 13 * smoothstep(16, 70, beside) ** 1.2 + 15 * smoothstep(-92, -150, z) + 11 * (noise.layered(x * 0.02 + 7, z * 0.034, 2) - 0.5) * smoothstep(24, 62, x)
  let y = mix(bank + hills, -0.085, paved(x, z))
  const pond = pondAt(x, z)
  // The pond's bed, and its shore held low and level round it.
  y = mix(Math.max(0.1, Math.min(y, 0.42)), y, smoothstep(1.0, 1.6, pond))
  return mix(-0.8, y, smoothstep(0.78, 1.02, pond))
}
// Where the maples stand: the ground under each is red with what it has dropped.
const PLACES = [[-7.2, -4.6, 0.3, 1], [9.0, -25.4, 3.0, 1.12], [-6.8, -35, 0.1, 0.95], [-33.4, -49.4, 0.2, 1.42], [-17.2, -58.2, 2.6, 1.05], [13.4, -58.5, 2.7, 1.2]]
const MOSS = [[0.36, "#355427"], [0.43, "#40652b"], [0.5, "#4f792f"], [0.57, "#668a35"], [0.64, "#7e943e"]]
export const TERRAIN = createTerrain({
  x: [[-95, 10], [-36, 1.6], [-9, 0.62], [-3.2, 0.22], [3.2, 0.22], [9, 0.7], [36, 3], [95, 11]],
  z: [[-165, 10], [-100, 3], [-66, 0.9], [12, 0.5], [30, 3]],
  height,
  is: "moss",
  steep: "rock",
  trod: "soil",
  from: 0.9,
  scale: 0.7,
  // Moss in all its greens, thin where needles lie on the bare floor between the cedars.
  paint: (x, z, y) => {
    if (paved(x, z) > 0.8 || y < 0) return ["#26261c", 1]
    const patchy = noise.layered(x * 0.55, z * 0.55, 3) + 0.24 * (noise(x * 2.3, z * 2.3) - 0.5)
    const bare = smoothstep(0.55, 0.68, noise.layered(x * 0.21 + 9, z * 0.21, 3)) * smoothstep(3.4, 6.5, Math.abs(x)) * smoothstep(1.3, 1.9, pondAt(x, z))
    const green = MOSS.reduce((from, [at, hex]) => (patchy > at ? hex : from), "#2f4522")
    const red = PLACES.reduce((most, [px, pz, , size]) => Math.max(most, 1 - Math.hypot(px - x, pz - z) / (4.4 * size)), 0)
    if (red + 0.9 * (noise.layered(x * 1.7, z * 1.7, 2) - 0.5) > 0.42) return [patchy > 0.5 ? "#4a3018" : "#3c2415", 0.5]
    return bare > 0.35 ? ["#4b3a26", bare] : [green, 0]
  },
})
const lie = (x, z) => TERRAIN.lieAt(x, z)
{
  // Moss at the height of a walker's eye is a nap, not a relief: its bumps lie lower than they are made.
  const made = TERRAIN.geometry.attributes.aSurf
  for (let index = 0; index < made.count; index++) made.setW(index, 20)
}

// ---------------------------------------------------------------- what things are made of
const RED = { color: "#a92c17", is: "wood", rough: 0.42, vary: 0.04, dark: 0.94, light: 1.03, bump: 0.07 }
const DARK = { color: "#4a3527", is: "wood", rough: 0.46, dark: 0.78, light: 1.1, bump: 0.28 }
const BOARDS = { color: "#6d5340", is: "planks", rough: 0.2, vary: 0.16, dark: 0.74, light: 1.1, bump: 0.3 }
const WHITE = { color: "#cfcfc6", is: "plaster" }
const BRONZE = { color: "#8a6a35", is: "brushed", rough: 0.36 }
const GRANITE = { color: "#62676a", is: "concrete", size: 0.4, bump: 1.2, rough: 0.55 }
const OCHRE = { color: "#d9a640", rough: 0.6 }
const TILE = "#46525d"
const GOLD = "#ffd15e"

const b = createBuilder({ edge: 0.006 })
const rafters = { red: [], dark: [] }
const brackets = { red: [], dark: [] }
const ends = []
const moved = (spots, [x, y, z]) => spots.map((spot) => ({ ...spot, at: [spot.at[0] + x, spot.at[1] + y, spot.at[2] + z] }))

// ---------------------------------------------------------------- the gate
// Eight posts and four: three bays wide and two deep, the middle one open, its doors folded back.
{
  const [xs, zs] = [[-4.55, -1.95, 1.95, 4.55], [-2.35, 0, 2.35]]
  const { high } = GATE
  b.group({ at: [0, 0, GATE.z] }, () => {
    for (const x of xs) for (const z of zs) post(b, { at: [x, 0, z], high, r: z ? 0.22 : 0.26, timber: RED, stone: GRANITE, metal: BRONZE })
    // Ties from post to post, their ends running on past the corners in bronze shoes.
    for (const z of zs) {
      for (const [y, tall] of [[high - 0.18, 0.28], [high - 0.86, 0.2]]) {
        beam(b, [-5.05, y, z], [5.05, y, z], 0.14, tall, RED)
        for (const x of [-5.06, 5.06]) b.box(0.08, tall + 0.02, 0.165, { ...BRONZE, at: [x, y - tall / 2 - 0.01, z] })
      }
      for (const x of xs) for (const side of z ? [Math.sign(z)] : [-1, 1]) b.round(0.055, 0.03, { ...BRONZE, at: [x, high - 0.86, z + side * (z ? 0.215 : 0.255)], turn: [side * Math.PI / 2, 0, 0], sides: 14 })
    }
    for (const x of xs) for (const [y, tall] of [[high - 0.18, 0.28], [high - 0.86, 0.2]]) beam(b, [x, y, -2.8], [x, y, 2.8], 0.14, tall, RED)
    // Between the ties, plaster, and a strut under each bracket set.
    for (const z of [-2.35, 2.35]) b.box(9.1, 0.42, 0.06, { ...WHITE, at: [0, high - 0.76, z] })
    for (const x of [-4.55, 4.55]) b.box(0.06, 0.42, 4.7, { ...WHITE, at: [x, high - 0.76, 0] })
    // The side bays behind: boards below, a green lattice, plaster above.
    for (const side of [-1, 1]) {
      const x = side * 3.25
      b.box(2.1, 0.2, 0.2, { ...RED, at: [x, 0.16, 0] })
      b.box(2.1, 0.16, 0.18, { ...RED, at: [x, 1.12, 0] })
      b.box(2.1, 0.16, 0.18, { ...RED, at: [x, 2.42, 0] })
      b.box(2.1, 0.8, 0.07, { ...RED, is: "planks", at: [x, 0.34, 0] })
      b.box(2.1, 0.6, 0.06, { ...WHITE, at: [x, 2.56, 0] })
      b.box(1.95, 1.2, 0.03, { color: "#0f1712", at: [x, 1.25, -0.03] })
      for (let bar = 0; bar < 13; bar++) b.box(0.075, 1.16, 0.075, { color: "#24594a", rough: 0.5, at: [x - 0.84 + bar * 0.14, 1.27, 0.02], turn: Math.PI / 4 })
      // The low fence across its front, and the gable wall's boards.
      for (const z of [-2.35, 2.35]) {
        for (const y of [0.32, 0.92]) b.box(2.2, 0.1, 0.09, { ...RED, at: [x, y, z] })
        for (let bar = 0; bar < 9; bar++) b.box(0.06, 0.62, 0.05, { ...RED, at: [x - 0.96 + bar * 0.24, 0.34, z] })
      }
      b.box(0.08, 2.5, 4.4, { ...WHITE, at: [side * 4.55, 0.55, 0] })
      for (const y of [0.4, 1.7]) b.box(0.13, 0.18, 4.5, { ...RED, at: [side * 4.55, y, 0] })
      // A leaf of the door, in its frame and studded, folded back along the way through.
      b.group({ at: [side * 1.74, 0.14, -1.08], turn: (-side * Math.PI) / 2 }, () => {
        b.box(1.7, 2.9, 0.07, { ...RED, is: "planks", at: [0, 0, 0] })
        for (const x of [-0.8, 0.8]) b.box(0.13, 2.9, 0.12, { ...RED, at: [x, 0, 0] })
        for (const y of [0, 0.92, 1.86, 2.76]) b.box(1.7, 0.14, 0.13, { ...RED, at: [0, y, 0] })
        for (const y of [0.99, 1.93]) for (const x of [-0.54, -0.18, 0.18, 0.54]) b.ball(0.045, { ...BRONZE, at: [x, y, 0.07], detail: 1, scale: [1, 1, 0.6] })
      })
      // A bronze lantern on its chain, either side of the way through.
      hanging(side * 1.28, high - 1.42, 1.5)
    }
    const over = 2.25
    const base = high + BRACKET
    for (const x of [-4.55, -3.25, -1.95, -0.65, 0.65, 1.95, 3.25, 4.55]) for (const side of [1, -1]) brackets.red.push({ at: [x, high - 0.04, GATE.z + side * 2.35], turn: side > 0 ? 0 : Math.PI })
    for (const z of [-1.2, 0, 1.2]) for (const side of [1, -1]) brackets.red.push({ at: [side * 4.55, high - 0.04, GATE.z + z], turn: (side * Math.PI) / 2 })
    for (const z of [-2.35, 2.35]) b.box(9.1, 1.16, 0.06, { ...WHITE, at: [0, high, z] })
    for (const x of [-4.55, 4.55]) b.box(0.06, 1.16, 4.7, { ...WHITE, at: [x, high, 0] })
    let made
    const y = base + 0.02
    b.group({ at: [0, y, 0] }, () => {
      made = roof(b, { w: 9.1 + over * 2, d: 4.7 + over * 2, rise: 3.5, ridge: 9.0, over, lift: 0.62, sweep: 0.46, tile: TILE, timber: RED, board: "#c9c6b6", edgeBoard: "#8d2413", plaster: WHITE, gold: BRONZE, ridgeHigh: 0.62 })
    })
    rafters.red.push(...moved(made.rafters, [0, y, GATE.z]))
    ends.push(...moved(made.ends, [0, y, GATE.z]))
    // A boarded ceiling, so that the lanterns' light stays under the roof.
    b.box(9, 0.06, 4.6, { color: "#8a3a22", is: "planks", at: [0, high + 0.86, 0] })
  })
}
function hanging(x, y, z, size = 1, pane = { color: "#9c772f", glow: 4.5 }) {
  b.group({ at: [x, y, z], scale: size }, () => {
    b.cylinder(0.012, 0.012, 1.0, { color: "#2a2620", at: [0, 0.5, 0], sides: 6 })
    b.lathe([[0.02, 0.56], [0.05, 0.5], [0.1, 0.46], [0.27, 0.36], [0.285, 0.33], [0.2, 0.33]], { ...BRONZE, color: "#4c4433", sides: 6 })
    b.lathe([[0.155, 0.03], [0.165, 0.18], [0.155, 0.33]], { ...pane, rough: 0.9, sides: 6 })
    for (let side = 0; side < 6; side++) {
      const a = (side / 6) * Math.PI * 2
      b.box(0.02, 0.32, 0.02, { ...BRONZE, color: "#4c4433", at: [Math.sin(a) * 0.17, 0.02, Math.cos(a) * 0.17], turn: a })
    }
    b.lathe([[0.001, -0.05], [0.09, -0.04], [0.2, 0], [0.205, 0.03], [0.001, 0.035]], { ...BRONZE, color: "#4c4433", sides: 6 })
  })
}

// ---------------------------------------------------------------- the hall
// Five bays of paper screens on a raised floor, a veranda round it, steps up to the middle.
{
  const { z, floor, half, deep } = HALL
  const bays = [-half, -5.1, -1.75, 1.75, 5.1, half]
  const high = 3.7
  const back = z - deep
  const walk = 1.9
  b.group({ at: [0, 0, 0] }, () => {
    // A stone edge, the dark under the floor, and the posts that hold it up.
    b.box(half * 2 + walk * 2 + 1.4, 0.4, 0.6, { ...GRANITE, at: [0, -0.1, z + walk + 0.55], edge: 0.03 })
    b.box(half * 2 + walk * 2 + 1.2, 0.36, deep + walk + 1, { color: "#2a2b27", is: "gravel", at: [0, -0.1, z - deep / 2 + walk / 2] })
    b.box(half * 2 + 2, floor - 0.2, 0.1, { color: "#14110e", at: [0, 0, z + 0.2] })
    for (let step = 0; step <= 14; step++) {
      const x = mix(-half - walk + 0.2, half + walk - 0.2, step / 14)
      if (Math.abs(x) > 2.4) post(b, { at: [x, 0.28, z + walk - 0.2], high: floor - 0.42, r: 0.11, timber: DARK, stone: GRANITE, shoe: 0 })
    }
    // The floor's boards, their ends to the front.
    b.box(half * 2 + walk * 2, 0.09, walk + 0.4, { ...BOARDS, at: [0, floor - 0.09, z + walk / 2 + 0.1], grain: "x" })
    for (const side of [-1, 1]) b.box(walk + 0.3, 0.09, deep, { ...BOARDS, at: [side * (half + walk / 2), floor - 0.09, z - deep / 2] })
    b.box(half * 2 + walk * 2 + 0.06, 0.24, 0.14, { ...DARK, at: [0, floor - 0.31, z + walk + 0.24] })
    for (const x of bays) post(b, { at: [x, floor, z], high, r: 0.21, timber: DARK, stone: GRANITE, metal: BRONZE, shoe: 0.22, foot: false })
    for (const side of [-1, 1]) for (let bay = 1; bay <= 4; bay++) post(b, { at: [side * half, floor, z - (deep * bay) / 4], high, r: 0.21, timber: DARK, shoe: 0, foot: false })
    for (const [y, tall] of [[floor + 0.02, 0.16], [floor + 2.52, 0.2], [floor + 3.1, 0.14], [floor + high - 0.2, 0.3]]) {
      beam(b, [-half - 0.5, y + tall / 2, z + 0.06], [half + 0.5, y + tall / 2, z + 0.06], 0.2, tall, DARK)
      for (const x of bays.slice(0, -1).concat(half)) if (y > floor + 1) b.round(0.05, 0.03, { ...BRONZE, at: [x, y + tall / 2, z + 0.24], turn: [Math.PI / 2, 0, 0], sides: 12 })
    }
    // Four screens to a bay, and a low lattice of paper over them.
    bays.slice(0, -1).forEach((x0, bay) => {
      const width = bays[bay + 1] - x0 - 0.42
      const middle = (x0 + bays[bay + 1]) / 2
      const near = 1 - Math.abs(bay - 2) * 0.14
      for (let index = 0; index < 4; index++) {
        const w = width / 4
        // The middle two of the middle bay are slid back behind the others: that is the door.
        const place = bay === 2 ? [0, 0.1, 2.9, 3][index] : index
        b.group({ at: [middle + (place - 1.5) * w, floor + 0.17, z + (index % 2 ? 0.02 : -0.05)] }, () => screen(b, w + 0.02, 2.36, { timber: { ...DARK, color: "#3a2a20" }, paper: GOLD, glow: 1.25 * near, lamp: [index < 2 ? 0.9 - index * 0.5 : 0.6 - (index - 2) * 0.5, 0.32], across: 3 }))
      }
      b.box(width, 0.38, 0.02, { color: GOLD, glow: 0.62 * near, rough: 0.9, at: [middle, floor + 2.72, z - 0.03] })
      for (let bar = 1; bar < 18; bar++) b.box(0.022, 0.4, 0.05, { ...DARK, at: [middle - width / 2 + (bar / 18) * width, floor + 2.71, z] })
      for (const y of [0.12, 0.25]) b.box(width, 0.018, 0.04, { ...DARK, at: [middle, floor + 2.72 + y, z] })
      b.box(width, 0.3, 0.05, { ...WHITE, at: [middle, floor + 3.23, z] })
    })
    room(z, floor)
    // The side walls: plaster between the posts, a dark dado.
    for (const side of [-1, 1]) {
      b.box(0.08, 2.4, deep, { ...WHITE, at: [side * half, floor + 1.1, z - deep / 2] })
      b.box(0.12, 1.0, deep, { ...DARK, is: "planks", at: [side * half, floor + 0.1, z - deep / 2] })
      for (const y of [1.08, 2.52, high - 0.2]) b.box(0.2, 0.18, deep, { ...DARK, at: [side * half, floor + y, z - deep / 2] })
    }
    b.box(half * 2, high + floor, 0.1, { color: "#1a1613", at: [0, 0, back] })
    // Steps, their cheeks, and the rail that runs down beside them.
    for (let step = 0; step < 6; step++) {
      const top = floor * (1 - (step + 1) / 7)
      b.box(4.6, 0.1, 0.42, { ...DARK, color: "#6d5340", rough: 0.24, at: [0, top - 0.1 + 0.02, z + walk + 0.42 + step * 0.36], edge: 0.012, grain: "x" })
      b.box(4.5, 0.12, 0.05, { color: "#1b1511", at: [0, top - 0.2, z + walk + 0.3 + step * 0.36] })
    }
    for (const side of [-1, 1]) {
      const x = side * 2.42
      beam(b, [x, floor - 0.12, z + walk + 0.2], [x, 0.16, z + walk + 2.5], 0.14, 0.42, DARK)
      b.cylinder(0.085, 0.09, 1.02, { ...DARK, at: [x, 0, z + walk + 2.62], sides: 16 })
      capped(x, 1.0, z + walk + 2.62)
      beam(b, [x, floor + 0.72, z + walk + 0.1], [x, 0.94, z + walk + 2.62], 0.085, 0.075, DARK)
      beam(b, [x, floor + 0.42, z + walk + 0.1], [x, 0.6, z + walk + 2.62], 0.05, 0.07, DARK)
      rail(b, [[x, z + walk + 0.1], [side * (half + walk - 0.08), z + walk + 0.1], [side * (half + walk - 0.08), z - deep + 0.4]], { y: floor, timber: DARK, metal: BRONZE })
    }
    for (const x of [-1, 1]) hanging(x * 3.42, floor + 2.55, z + 1.05, 1.15)
    const over = 3.2
    const y = floor + high + BRACKET + 0.02
    for (const x of [-half, -6.85, -5.1, -3.42, -1.75, 0, 1.75, 3.42, 5.1, 6.85, half]) brackets.dark.push({ at: [x, floor + high - 0.04, z], turn: 0 })
    for (const side of [-1, 1]) for (let bay = 1; bay < 8; bay++) brackets.dark.push({ at: [side * half, floor + high - 0.04, z - (deep * bay) / 8], turn: (side * Math.PI) / 2 })
    // Plaster behind the brackets, all the way up to the boards under the eaves.
    b.box(half * 2, 1.4, 0.06, { ...WHITE, at: [0, floor + high, z] })
    for (const side of [-1, 1]) b.box(0.06, 1.4, deep, { ...WHITE, at: [side * half, floor + high, z - deep / 2] })
    let made
    const at = [0, y, z - deep / 2]
    b.group({ at }, () => {
      made = roof(b, { w: (half + over) * 2, d: deep + over * 2, rise: 7.2, ridge: 14.6, over, lift: 0.95, sweep: 0.5, pitch: 0.36, course: 0.4, back: false, tile: TILE, timber: DARK, board: "#6b5a47", edgeBoard: "#3a2b21", plaster: WHITE, gold: BRONZE, ridgeHigh: 1.05 })
    })
    rafters.dark.push(...moved(made.rafters, at))
    ends.push(...moved(made.ends, at))
  })
}
// What is seen through the open door: a lit room, a gold screen painted with a pine across the back
// of it, a lantern hung before that and a low table with its bronzes.
function room(z, floor) {
  const back = z - 5.6
  b.box(6.4, 0.04, 5.6, { color: "#a87c3a", is: "planks", rough: 0.24, glow: 0.35, at: [0, floor, z - 2.9] })
  b.box(6.4, 0.06, 5.6, { color: "#7a4a22", glow: 0.35, at: [0, floor + 3.3, z - 2.9] })
  for (let bar = 0; bar < 7; bar++) b.box(6.4, 0.12, 0.12, { ...DARK, at: [0, floor + 3.18, z - 0.5 - bar * 0.85] })
  for (const side of [-1, 1]) b.box(0.06, 3.3, 5.6, { color: "#bd9f52", glow: 0.45, at: [side * 3.2, floor, z - 2.9] })
  b.box(6.4, 3.3, 0.06, { color: "#d1ad58", glow: 0.55, at: [0, floor, back] })
  for (const y of [0, 2.3, 3.0]) b.box(6.4, 0.16, 0.12, { ...DARK, at: [0, floor + y, back + 0.05] })
  for (let leaf = 0; leaf < 6; leaf++) {
    const x = (leaf - 2.5) * 0.66
    b.group({ at: [x, floor + 0.05, back + 0.75], turn: leaf % 2 ? 0.28 : -0.28 }, () => {
      b.box(0.68, 1.95, 0.03, { color: "#e1b74c", glow: 0.95 - 0.1 * Math.abs(leaf - 2.5), rough: 0.5 })
      for (const [w, h, px, py] of [[0.68, 0.05, 0, 0], [0.68, 0.05, 0, 1.9], [0.04, 1.95, -0.32, 0], [0.04, 1.95, 0.32, 0]]) b.box(w, h, 0.05, { color: "#2a1a12", at: [px, py, 0.01], edge: 0 })
    })
  }
  b.tube([[-1.5, floor + 0.1, back + 0.98], [-1.0, floor + 0.7, back + 0.98], [-0.2, floor + 1.0, back + 0.98], [0.5, floor + 1.35, back + 0.98], [1.5, floor + 1.45, back + 0.98]], (u) => 0.07 * (1 - 0.7 * u), { color: "#2c1d12", sides: 6, steps: 12 })
  for (const [x, y, r] of [[-1.25, 1.25, 0.3], [-0.7, 1.5, 0.36], [-0.1, 1.32, 0.26], [0.45, 1.68, 0.34], [1.05, 1.55, 0.3], [1.5, 1.72, 0.22], [0.2, 0.85, 0.2]]) {
    for (const [by, up, share] of [[-0.62, -0.06, 0.6], [0.6, -0.05, 0.66], [0, 0.05, 0.8]]) b.ball(1, { color: up > 0 ? "#3d5628" : "#2c3f1e", rough: 0.9, at: [x + by * r, floor + y + up, back + 0.97 + up * 0.1], scale: [r * share, r * share * 0.44, 0.03], detail: 2 })
  }
  // Its paper is dark and glows the more for it, or the room's lamp beside it would burn it white.
  hanging(0, floor + 1.85, z - 2.8, 1.7, { color: "#3d2e13", glow: 26 })
  b.box(1.5, 0.07, 0.5, { ...DARK, at: [0, floor + 0.42, z - 3.6] })
  for (const x of [-0.66, 0.66]) b.box(0.07, 0.42, 0.42, { ...DARK, at: [x, floor, z - 3.6] })
  b.lathe([[0.001, 0], [0.13, 0.01], [0.09, 0.06], [0.17, 0.16], [0.15, 0.26], [0.1, 0.3], [0.12, 0.33]], { ...BRONZE, at: [0, floor + 0.49, z - 3.6], sides: 16 })
  for (const x of [-0.5, 0.5]) {
    b.lathe([[0.001, 0], [0.09, 0.01], [0.03, 0.05], [0.025, 0.34], [0.06, 0.37], [0.001, 0.38]], { ...BRONZE, at: [x, floor + 0.49, z - 3.6], sides: 12 })
    b.lathe([[0.001, 0], [0.022, 0.03], [0.001, 0.11]], { color: "#ffe08a", glow: 5, at: [x, floor + 0.9, z - 3.6], sides: 8 })
  }
}
function capped(x, y, z) {
  b.lathe([[0.1, 0], [0.1, 0.09], [0.115, 0.1], [0.115, 0.125], [0.075, 0.14], [0.065, 0.17], [0.11, 0.215], [0.12, 0.27], [0.095, 0.325], [0.04, 0.375], [0.001, 0.43]], { ...BRONZE, at: [x, y, z], sides: 18 })
}

// ---------------------------------------------------------------- the pagoda
// Five roofs, each a little less than the one below, and a mast of bronze rings. It is only seen
// across the pond, through mist, so it is made of less.
{
  const p = createBuilder()
  const step = 0.9
  p.group({ at: [PAGODA.x, lie(PAGODA.x, PAGODA.z) + 0.9, PAGODA.z], turn: 0.5 }, () => {
    let y = 0
    p.box(9.6, 1.6, 9.6, { ...GRANITE, at: [0, -1.5, 0] })
    for (let storey = 0; storey < 5; storey++) {
      const half = 2.75 * step ** storey
      const next = half * step
      const over = 2.3 * 0.94 ** storey
      const tall = storey ? 2.0 * 0.95 ** storey : 3.1
      const last = storey === 4
      for (const x of [-1, -0.34, 0.34, 1]) for (const z of [-1, -0.34, 0.34, 1]) if (Math.abs(x) === 1 || Math.abs(z) === 1) p.cylinder(0.15, 0.16, tall, { ...RED, at: [x * half, y, z * half], sides: 8 })
      p.box(half * 2 - 0.1, tall + 0.92, half * 2 - 0.1, { ...WHITE, at: [0, y, 0] })
      for (const [up, thick] of [[0, 0.2], [tall * 0.62, 0.16], [tall - 0.2, 0.24]]) p.box(half * 2 + 0.36, thick, half * 2 + 0.36, { ...RED, at: [0, y + up, 0] })
      for (let side = 0; side < 4; side++) {
        p.group({ at: [0, y, 0], turn: (side * Math.PI) / 2 }, () => {
          p.box(half * 0.6, tall * 0.62, 0.08, { color: "#5a1a10", rough: 0.6, at: [0, 0.18, half] })
          p.box(0.09, tall * 0.62, 0.12, { ...RED, at: [0, 0.18, half] })
          for (const x of [-1, 1]) {
            const [wide, high] = [half * 0.42, tall * (storey ? 0.46 : 0.34)]
            p.box(wide, high, 0.06, { color: GOLD, glow: 1.25, rough: 0.9, at: [x * half * 0.67, tall * 0.18, half] })
            for (let bar = 0; bar < 5; bar++) p.box(0.06, high, 0.05, { color: "#2a1a12", at: [x * half * 0.67 + (bar / 4 - 0.5) * wide, tall * 0.18, half + 0.05] })
          }
          for (const x of [-1, -0.5, 0, 0.5, 1]) for (const [up, reach, wide] of [[0, 0.3, 0.42], [0.24, 0.62, 0.62], [0.48, 0.95, 0.9]]) p.box(wide, 0.17, reach * 2, { ...RED, at: [x * half, tall + up, half] })
        })
      }
      y += tall + 0.72
      const rise = last ? 2.7 : 2.45
      p.group({ at: [0, y, 0] }, () => {
        roof(p, { w: (half + over) * 2, d: (half + over) * 2, rise, ridge: 0, over, lift: 0.5, sweep: 0.4, pitch: 0.42, course: 0.5, stop: last ? Infinity : half + over - next + 0.1, fine: false, tile: TILE, timber: RED, board: "#b7b3a5", edgeBoard: "#8d2413", plaster: WHITE, gold: BRONZE, ridgeHigh: 0.4 })
      })
      const u = last ? 1 : (half + over - next) / (half + over)
      y += rise * (0.6 * u + 0.4 * u * u) - 0.05
      if (!last) rail(p, [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([x, z]) => [x * (next + 0.42), z * (next + 0.42)]), { y: y - 0.12, high: 0.6, timber: RED, metal: BRONZE, gap: 1.1 })
    }
    const mast = { ...BRONZE, color: "#5d5136" }
    p.box(0.9, 0.5, 0.9, { ...mast, at: [0, y - 0.25, 0] })
    p.lathe([[0.55, 0.2], [0.5, 0.55], [0.3, 0.75], [0.09, 0.85], [0.08, 7.2], [0.001, 7.6]], { ...mast, at: [0, y, 0], sides: 10 })
    for (let ring = 0; ring < 9; ring++) p.lathe([[0.1, 0], [0.62 - ring * 0.035, 0], [0.62 - ring * 0.035, 0.09], [0.1, 0.09]], { ...mast, at: [0, y + 1.15 + ring * 0.52, 0], sides: 14 })
    p.ball(0.24, { ...mast, at: [0, y + 6.35, 0], detail: 1 })
  })
  b.keep(p.geometry())
}

// ---------------------------------------------------------------- the path, the court, the stones over the pond
const STONE = ["#42484c", "#4d5254", "#394045", "#555651"]
const wet = { is: "wet", metal: 0.25, bump: 0.06, rough: 0.13, vary: 0.14, dark: 0.7, light: 1.2 }
flagstones(b, { within: [-2.4, GATE.z + 3.4, 2.4, PATH.from], size: 0.78, keep: (x, z, random) => Math.abs(x) < PATH.half - 0.28 + 0.22 * random(), colors: STONE, seed: 3, ...wet })
flagstones(b, { within: [-6.5, GATE.z - 3.4, 6.5, GATE.z + 3.4], size: 0.95, keep: (x) => Math.abs(x) < 5.9, colors: STONE, seed: 5, ...wet })
flagstones(b, { within: [-2.4, COURT.from - 0.4, 2.4, GATE.z - 3.4], size: 0.78, keep: (x, z, random) => Math.abs(x) < PATH.half - 0.28 + 0.22 * random(), colors: STONE, seed: 7, ...wet })
flagstones(b, { within: [-COURT.half, COURT.to, COURT.half, COURT.from - 0.4], size: 1.3, joint: 0.04, keep: (x) => Math.abs(x) < COURT.half - 0.6, colors: STONE, seed: 9, ...wet, bump: 0.018, rough: 0.1 })
// What lies between them: wet earth, with the water standing in it.
for (const [x, z, w, d] of [[0, (PATH.from + PATH.to) / 2, 3.5, PATH.from - PATH.to], [0, GATE.z, 12, 7], [0, (COURT.from + COURT.to) / 2, COURT.half * 2, COURT.from - COURT.to]]) b.slab(w, d, { color: "#1d211d", ...wet, at: [x, -0.028, z] })

// Stones to cross the pond by, each a boulder cut flat a hand above the water.
export const STEPS = [[-18.0, -31.0, 0.6], [-19.0, -32.3, 0.52], [-20.4, -33.2, 0.66], [-21.2, -34.8, 0.54], [-22.7, -35.9, 0.62], [-23.2, -37.7, 0.56], [-24.6, -39.0, 0.66], [-24.8, -40.9, 0.54], [-26.1, -42.3, 0.62], [-26.3, -44.2, 0.56], [-27.3, -45.8, 0.6]]

// ---------------------------------------------------------------- lanterns
// In the order the visitor comes to them; home.js says when each comes on, by its place here.
const along = [1.2, -3.4, -8, -20.6, -25.8, -31, -36.2, -41.4, -46.6]
export const LANTERNS = [
  ...along.flatMap((z, index) => [-1, 1].map((side) => {
    const x = side * (2.52 + 0.1 * noise(index * 3.1, side * 5))
    const at = [x, 0, z + side * 0.35]
    return { at: [at[0], lie(at[0], at[2]) - 0.06, at[2]], turn: noise(index, side) * 0.5, scale: 0.96 + 0.1 * noise(side * 3, index) }
  })),
  // Off the path, where the moss goes down to the pond, and by the pond, each under a maple. `leaves`
  // is where its light is caught again: on the ground and the great trunk before it, or among the leaves.
  { at: [-9.3, lie(-9.3, -34.3) - 0.06, -34.3], turn: 0.2, scale: 1.02, leaves: [-10.7, 2.4, -30.3], bright: 12 },
  { at: [-28.2, lie(-28.2, -48.4) - 0.06, -48.4], turn: 0.4, scale: 1.05, leaves: [-30.2, 3.3, -47.2], bright: 26 },
  { at: [-19.6, lie(-19.6, -55.4) - 0.06, -55.4], turn: 0.1, scale: 1.05, leaves: [-18.6, 2.7, -56.6], bright: 12 },
  { at: [-5.2, -0.03, -60.6], turn: 0.1, scale: 1.12 },
  { at: [5.2, -0.03, -60.6], turn: 0.3, scale: 1.12 },
]
export const flameOf = ({ at, scale }) => [at[0], at[1] + FIRE * scale, at[2]]

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down by the hundred
const clearOf = (x, z, wide) => LANTERNS.every(({ at }) => Math.hypot(at[0] - x, at[2] - z) > wide) && STEPS.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > wide)
// What must stay open: the way in, the gate, the court, the walk to the pond, the pond itself, and
// the view over it to the pagoda.
const SHORE = [-15.1, -28.1]
const beside = (x, z, [ax, az], [bx, bz]) => {
  const long = Math.hypot(bx - ax, bz - az)
  return [((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long, Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / long, long]
}
const open = (x, z) => {
  if (Math.abs(x) < 3.9 && z > -50) return true
  if (Math.abs(x) < 9 && Math.abs(z - GATE.z) < 7) return true
  if (Math.abs(x) < (z > -64 ? 10.9 : 15) && z < -48 && z > -90) return true
  if (pondAt(x, z) < 1.14) return true
  for (const [from, to] of [[[0.9, -21.2], SHORE], [SHORE, [-3.4, -51.5]]]) {
    const [on, off, long] = beside(x, z, from, to)
    if (on > -1 && on < long + 2 && off < 2.3) return true
  }
  // Nor a trunk behind the words of the first view.
  const [right, off] = [x + 0.5, 9.5 - z]
  if (off > 2 && off < 15 && right / off > 0.3 && right / off < 0.92) return true
  const [far, wide, all] = beside(x, z, SHORE, [PAGODA.x, PAGODA.z])
  return far > -2 && far < all + 9 && wide < 4 + far * 0.13
}
export const MAPLE = mapleForm({ seed: 3, height: 5.6, spread: 8, tiers: 14, reach: [2.4, 0.4] })
export const MAPLES = PLACES.map(([x, z, turn, scale]) => ({ at: [x, lie(x, z) - 0.05, z], turn, scale }))
const under = (x, z, wide) => MAPLES.some(({ at }) => Math.hypot(at[0] - x, at[2] - z) < wide)
// Some cedars stand where the eye wants them: between the pond and the court, to keep the hall for
// later, and before the pagoda as it is seen from the gate.
const PLANTED = [[-11.9, -51.6], [-13.4, -54.8], [-11.6, -58.6], [-14.4, -60.2], [-9.6, -48.2], [-10.6, -49.9], [-11.1, -54.0], [-11.2, -20.2]]
export const CEDARS = [...PLANTED.map(([x, z], index) => ({ at: [x, lie(x, z) - 0.1, z], turn: index, scale: 0.9 + 0.06 * index })), ...strew({ count: 900, within: [-34, -100, 30, 22], ground: lie, sink: 0.1, keep: (x, z) => !open(x, z) && clearOf(x, z, 1.7) && !under(x, z, 2.6) && PLANTED.every(([px, pz]) => Math.hypot(px - x, pz - z) > 3), apart: 4.6, size: [0.82, 1.2], tints: ["#ffffff", "#d9e2e0", "#efe4da"], seed: 4 })]
// Beyond the gate the wood closes again: only the second page looks back at it.
const BEHIND = [[5.0, 24.5], [-0.9, 26], [3.5, 36], [-2.1, 35], [5.9, 44], [0.7, 47]]
export const FAR = [...strew({ count: 1500, within: [-90, -150, 90, 34], ground: lie, sink: 0.2, keep: (x, z) => (x > 30 || x < -34 || z < -100) && !open(x, z), apart: 5.2, size: [0.8, 1.25], seed: 9 }), ...BEHIND.map(([x, z], index) => ({ at: [x, 0.2, z], scale: 0.95 + 0.06 * index }))]
const fallen = { size: [0.7, 1.25], tints: ["#96160e", "#a02c0e", "#9a7210", "#7e1210"], tilt: 0.14 }
const leafy = strew({ count: 6500, within: [-34, -64, 12, 14], ground: (x, z) => (paved(x, z) > 0.5 ? 0.004 : lie(x, z) + 0.01), keep: (x, z, y, random) => clearOf(x, z, 0.4) && pondAt(x, z) > 1.05 && under(x, z, 5.5 + 4 * random() ** 2) && !(Math.abs(x) < 6 && Math.abs(z - GATE.z) < 5), ...fallen, seed: 12 })
const afloat = strew({ count: 900, within: [-31, -55, -8, -28], ground: () => 0.006, keep: (x, z, y, random) => pondAt(x, z) < 0.98 && random() < (under(x, z, 9) ? 0.7 : 0.1), ...fallen, tilt: 0, seed: 18 })
const rocks = [
  [-3.9, -0.2, 0.55], [3.3, -1.2, 0.42], [-3.6, -6.1, 0.6], [4.0, -7.0, 0.7], [-3.4, -19.2, 0.5], [3.5, -23.4, 0.62], [4.2, -24.3, 0.4], [3.4, -33.6, 0.5], [-3.5, -28.6, 0.6], [-3.6, -39, 0.55], [3.6, -44.4, 0.6],
  [-13.2, -29.6, 0.85], [-12.2, -30.5, 0.6], [-17.2, -29.4, 0.5], [-29.6, -43.2, 1.0], [-29.9, -47.6, 0.9], [-28.6, -49.9, 0.7], [-24.4, -53.4, 0.95], [-21.6, -54.6, 0.7], [-16.4, -54.4, 0.9], [-13.4, -52.2, 1.1], [-10.2, -47.2, 0.8], [-9.2, -43.5, 1.0], [-9.0, -38.2, 0.7], [-10.3, -33.6, 0.9],
  // Up the far bank of the pond, among the ferns.
  [-30.6, -38.4, 0.8], [-32.4, -41.4, 1.5], [-33.7, -42.3, 1.0], [-32.9, -45.2, 0.9], [-36.0, -46.8, 1.8], [-37.4, -48.2, 1.2], [-39.5, -53.4, 1.9],
].map(([x, z, size], index) => ({ at: [x, lie(x, z) + size * 0.06, z], turn: index * 1.7, scale: [size * 1.25, size, size * 1.1] }))
export const FERNS = [
  ...strew({ count: 1300, within: [-42, -62, 14, 16], ground: lie, keep: (x, z) => Math.abs(x) > 3.1 && pondAt(x, z) > 1.1 && !(Math.abs(x) < 11 && z < -48) && !(Math.abs(x) < 7 && Math.abs(z - GATE.z) < 4.5) && !(z > -1 && x > 3.4) && clearOf(x, z, 1) && noise(x * 0.42, z * 0.42) > (x < -8 && pondAt(x, z) < 2.3 ? 0.4 : 0.56), apart: 0.95, size: [0.75, 1.35], seed: 21 }),
  // And where the visitor turns off to the pond.
  ...[[-10.4, -28.8, 1.1], [-11.5, -29.2, 0.85], [-9.4, -29.5, 0.9]].map(([x, z, scale]) => ({ at: [x, lie(x, z), z], turn: x, scale })),
]
// Sword leaves in the shallows, in clumps along the shore.
export const BLADES = strew({ count: 700, within: [-32, -56, -7, -27], ground: () => -0.06, keep: (x, z) => Math.abs(pondAt(x, z) - 0.97) < 0.05 && noise(x * 0.5 + 4, z * 0.5) > 0.6 && Math.hypot(x + 15, z + 28.6) > 3.2 && STEPS.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > 1.2), apart: 0.42, size: [0.7, 1.2], seed: 33 })
// Banks of mist: [where, metres across, metres high, how thick]. The furthest first.
export const MISTS = [
  [[-40, -3, -108], 110, 40, 0.8],
  [[4, -3, -104], 120, 38, 0.6],
  [[-34, -1.2, -77], 58, 11, 0.55],
  [[50, -2, -62], 80, 19, 0.6],
  [[24, -1.2, -70], 40, 11, 0.5],
  [[-27, -0.8, -61], 40, 6, 0.4],
  [[19, -1, -46], 34, 9, 0.45],
  [[16, -1, -30], 30, 8, 0.4],
  [[17, -1, -13], 32, 8, 0.4],
  [[-17, -1, -14], 30, 8, 0.36],
]
export const SCATTER = [
  ...[cedar({ seed: 2, girth: 1.25 }), cedar({ seed: 5, girth: 1.0, height: 27 })].map((geometry, index) => ({ geometry, spots: CEDARS.filter((_, at) => at % 2 === index) })),
  { geometry: maple(MAPLE), spots: MAPLES },
  ...[1, 2].map((seed) => ({ geometry: boulder({ seed }), spots: rocks.filter((_, at) => at % 2 === seed - 1) })),
  { geometry: lantern(), spots: LANTERNS },
  { geometry: rafter(RED, OCHRE), spots: rafters.red, afloat: true },
  { geometry: rafter(DARK, { color: "#cfcab8", rough: 0.7 }), spots: rafters.dark, afloat: true },
  { geometry: bracket({ timber: RED, block: RED, end: OCHRE }), spots: brackets.red, afloat: true },
  { geometry: bracket({ timber: DARK, block: DARK, end: { color: "#cfcab8", rough: 0.7 } }), spots: brackets.dark, afloat: true },
  { geometry: endTile(), spots: ends, afloat: true },
  { geometry: fallenLeaf(), spots: [...leafy, ...afloat], shadow: false, afloat: true },
  // The stones over the pond, their tops a hand above the water.
  ...[4, 9, 14].map((seed, kind) => ({ geometry: boulder({ seed, color: "#6a706e", faces: 15, top: 0.17 }), spots: STEPS.map(([x, z, r], index) => ({ at: [x, -0.06, z], turn: index * 2.3, scale: [r * 2.5, 1.1, r * 2.2] })).filter((_, index) => index % 3 === kind) })),
]

export const WATER = [{ at: [POND.x, 0, POND.z], size: [POND.rx * 2 + 3, POND.rz * 2 + 3], color: "#0d1f22", shallow: "#2b3c30", waves: 0.05, foam: 0, clear: 0.9 }]
export const MIRROR = { y: 0, strength: 1, scale: 0.6, reach: 0.02 }
export const AIR = []
export const LAMPS = [
  // In the room, so that what comes out by the door falls over the steps and the wet court.
  { at: [0, HALL.floor + 2, HALL.z - 1.4], color: "#ffcb66", power: 40, reach: 17 },
  { at: [-3.2, HALL.floor + 2, HALL.z + 3.2], color: "#ffcb66", power: 22, reach: 18 },
  { at: [3.2, HALL.floor + 2, HALL.z + 3.2], color: "#ffcb66", power: 22, reach: 18 },
  { at: [-1.28, GATE.high - 1.3, GATE.z + 1.5], color: "#ffc862", power: 13, reach: 11 },
  { at: [1.28, GATE.high - 1.3, GATE.z + 1.5], color: "#ffc862", power: 13, reach: 11 },
]
export const ASSETS = []

export const SETTING = {
  fog: 6,
  mist: 1.4,
  mistTop: 5,
  sunHaze: 0.1,
  near: 0.15,
  shadow: [46, 60],
  sunAt: 120,
  bias: [-0.0004, 0.06],
  shadeBox: [-15, -0.6, -76, 15, 12, 10],
  bounce: 1.1,
  soft: 2.4,
  wind: 0.5,
  picture: { exposure: 1, contrast: 1.08, colour: 1.06, vignette: 0.24, bloom: 0.55 },
}
