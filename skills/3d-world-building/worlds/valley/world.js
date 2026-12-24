// A valley: natural ground, a river, woods, and two small built things. It is here as an example
// of open country, and of the three ways a world is made: a terrain (a height and a colour for
// every point), things scattered over it by the thousand (trees, grass, stones: flora.js), and a
// few things built by hand that grow in as the visitor reaches them (a footbridge, a cabin).
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The home journey travels toward -z, down the valley, into the low sun.
import { CatmullRomCurve3, Color, PlaneGeometry, Vector3 } from "three"
import { createBuilder, seeded } from "./build.js"
import { bush, fern, flowers, grass, pine, reeds, strew, tree } from "./flora.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

// The world's own colours. They belong to the place, not to the site's theme: grass is green
// under any palette, and the theme changes only the light that falls on it.
const PAINT = {
  grass: "#5f7338", meadow: "#8b8b47", high: "#7f7f4a", wood: "#222e1b", rock: "#8a867c", scree: "#777268", snow: "#eef2f6", sand: "#a3957a", path: "#a8946d",
  timber: "#8a6242", timberPale: "#a98258", timberDark: "#4f3626", roof: "#474a4c", stone: "#8f8b81", glass: "#ffd9a0", water: "#1f4a4a", shallow: "#7f9a7c",
}

const random = seeded(20261128)
const noise = createNoise(7)
const ridge = (x, z, octaves) => {
  let sum = 0
  let weight = 0
  for (let octave = 0, scale = 1, share = 1; octave < octaves; octave++, scale *= 2.07, share *= 0.5) {
    sum += (1 - Math.abs(2 * noise(x * scale + octave * 31.7, z * scale + octave * 12.3) - 1)) ** 2 * share
    weight += share
  }
  return sum / weight
}

// The river's middle, as x for every z: it wanders, and everything else is placed from it.
export const river = (z) => 38 * Math.sin(z / 150) + 14 * Math.sin(z / 47 + 1.3)
const WATER_LEVEL = -1.1
const PATH = -15 // the footpath keeps this far to the left of the river

// Low banks, wooded hills, and at the head of the valley the mountains it comes from.
function height(x, z) {
  const away = Math.abs(x - river(z))
  const bank = smoothstep(16, 200, away)
  const far = smoothstep(-420, -1050, z)
  const hills = bank * (46 + 44 * noise.layered(x / 170, z / 170, 3))
  const peaks = far * smoothstep(26, 330, away) * (70 + 330 * ridge(x / 420 + 3, z / 420, 6))
  const crags = smoothstep(90, 260, away) * 70 * ridge(x / 150, z / 150, 4)
  const rough = bank * 12 * (noise.layered(x / 45, z / 45, 4) - 0.5) + 0.8 * (noise.layered(x / 12, z / 12, 2) - 0.5)
  const channel = -3.4 * (1 - smoothstep(2, 11, away))
  return hills + peaks + crags + rough + channel + 0.6
}

// Where the woods close: groves by the river, deep on the slopes, with glades let into them.
const woods = (x, z) => smoothstep(0.42, 0.58, 0.9 * noise.layered(x / 88 + 5, z / 88, 3) + 0.2 * smoothstep(26, 120, Math.abs(x - river(z))))
const [tone, other] = [new Color(), new Color()]

export const TERRAIN = createTerrain({
  // Fine where the walk goes, along the river and its path, and coarse on the hills.
  x: [[-520, 16], [-70, 4], [-26, 0.9], [20, 0.9], [70, 4], [520, 16]],
  z: [[-1180, 15], [-540, 4], [-470, 2], [40, 2], [180, 9]],
  along: river,
  height,
  is: "turf",
  steep: "rock",
  trod: "gravel",
  from: 0.95,
  scale: 1.6,
  paint(x, z, y, steep) {
    if (y < WATER_LEVEL + 0.35) return [PAINT.sand, 1]
    const lie = y + 26 * (noise(x / 30, z / 30) - 0.5) - 34 * Math.max(0, steep - 0.9)
    if (lie > 212) return PAINT.snow
    if (steep > 0.95) return y > 120 ? PAINT.rock : PAINT.scree
    if (lie > 130) return PAINT.scree
    // The path is worn along two wheel tracks, and grass creeps in between them.
    const across = Math.abs(x - river(z) - PATH)
    if (across < 1.35 + 0.35 * noise(x / 1.7, z / 1.7)) return [PAINT.path, across < 0.3 ? 0.55 : 1]
    // Grass runs into meadow, and both into the dark floor of the woods.
    return tone.set(PAINT.grass)
      .lerp(other.set(PAINT.meadow), smoothstep(0.3, 0.7, noise.layered(x / 30, z / 30, 2)))
      .lerp(other.set(PAINT.high), smoothstep(36, 90, y))
      .lerp(other.set(PAINT.wood), 0.9 * woods(x, z))
  },
})
export const heightAt = height
const { lieAt } = TERRAIN
const steepAt = (x, z) => Math.hypot(lieAt(x + 2, z) - lieAt(x - 2, z), lieAt(x, z + 2) - lieAt(x, z - 2)) / 4

// A point on the ground, lifted by `up`: where to set a thing down, or stand the camera.
export const ground = (x, z, up = 0) => [x, height(x, z) + up, z]

// The places the journeys name.
export const BRIDGE = { x: river(-200), z: -200, built: 1.55 }
export const CABIN = { x: river(-420) + 28, z: -420, built: 2.6, turn: -0.5 }
CABIN.y = height(CABIN.x, CABIN.z)
// A place in the cabin's own measures: across its front, up from its foot, and out from its middle.
export const atCabin = (x, y, z) => [CABIN.x + x * Math.cos(CABIN.turn) + z * Math.sin(CABIN.turn), CABIN.y - 0.5 + y, CABIN.z - x * Math.sin(CABIN.turn) + z * Math.cos(CABIN.turn)]
// Everything stands by this moment of the home journey: what another page gives as `world`.
export const EVERYTHING = 3.9

// ---------------------------------------------------------------- built by hand
const b = createBuilder({ edge: 0.015 })
const timber = (color = PAINT.timber) => ({ color, is: "wood", rough: 0.78, bump: 0.7 })

// A footbridge over the river: it grows in as the visitor comes up to it. Two trestles stand in
// the water, a deck of loose boards on bearers, and a rail with a brace at every post.
b.at(BRIDGE.built)
b.group({ at: [BRIDGE.x, 0, BRIDGE.z] }, () => {
  for (const side of [-1, 1]) b.box(24.4, 0.34, 0.22, { at: [0, 0.72, side * 0.85], ...timber(PAINT.timberDark) })
  for (let board = 0; board < 82; board++) {
    const x = -12.1 + board * 0.299
    b.box(0.268, 0.075, 2.5 + (random() - 0.5) * 0.12, { at: [x, 1.06 + (random() - 0.5) * 0.012, (random() - 0.5) * 0.05], turn: (random() - 0.5) * 0.02, ...timber(random() < 0.3 ? PAINT.timberPale : PAINT.timber), grain: "z" })
  }
  for (const side of [-1, 1]) {
    b.box(24.6, 0.085, 0.17, { at: [0, 2.1, side * 1.14], ...timber(PAINT.timberPale) })
    b.box(24.2, 0.11, 0.05, { at: [0, 1.58, side * 1.14], ...timber() })
    for (let post = -5; post <= 5; post++) {
      b.box(0.13, 1.35, 0.13, { at: [post * 2.3, 0.78, side * 1.14], ...timber(PAINT.timberDark) })
      b.tube([[post * 2.3, 0.72, side * 1.72], [post * 2.3, 1.62, side * 1.2]], 0.04, { ...timber(PAINT.timberDark), sides: 6 })
    }
  }
  for (const x of [-6.2, 6.2]) {
    for (const side of [-1, 1]) b.cylinder(0.15, 0.19, 4.2, { at: [x, -3.4, side * 1.25], turn: [-side * 0.09, 0, 0], ...timber(PAINT.timberDark), sides: 10 })
    b.box(0.2, 0.26, 3.1, { at: [x, 0.44, 0], ...timber(PAINT.timberDark), grain: "z" })
    for (const side of [-1, 1]) b.tube([[x, -1.6, side * 1.4], [x, 0.4, -side * 1.1]], 0.06, { ...timber(PAINT.timberDark), sides: 6 })
  }
})

// A cabin of squared logs on the far bank: its porch faces the river, its lamps are lit, and a
// jetty stands in front of it.
b.at(CABIN.built)
b.group({ at: atCabin(0, 0, 0), turn: CABIN.turn }, () => {
  b.box(10.4, 1.0, 8.4, { color: PAINT.stone, is: "cobble", with: "#5b574f", size: 1.1 })
  const wall = (x, z, length, turn, gaps = []) => b.group({ at: [x, 1.0, z], turn }, () => {
    for (let course = 0; course < 11; course++) {
      const y = course * 0.285
      let from = -length / 2 - 0.22
      const cuts = gaps.filter(([, , sill, head]) => y + 0.14 > sill && y + 0.14 < head)
      for (const [at, wide] of [...cuts, [length / 2 + 0.22 + 0.5, 1]]) {
        const to = at - wide / 2
        if (to > from) b.box(to - from, 0.275, 0.24, { at: [(from + to) / 2, y, 0], ...timber(course % 3 ? PAINT.timber : "#7d5638"), edge: 0.05 })
        from = at + wide / 2
      }
    }
  })
  wall(0, 3.0, 8.4, 0, [[-1.6, 2.2, 0.75, 2.0], [1.6, 1.05, 0, 2.15]])
  wall(0, -3.0, 8.4, 0)
  wall(4.2, 0, 6.0, Math.PI / 2, [[0.6, 1.4, 0.9, 2.0]])
  wall(-4.2, 0, 6.0, Math.PI / 2, [[0, 1.4, 0.9, 2.0]])
  // Lit from within: the lamp's own colour on the panes, brighter low down.
  const pane = (x, y, z, w, h, turn = 0) => b.group({ at: [x, y, z], turn }, () => {
    b.add(new PlaneGeometry(w, h), { glow: 1.5, paint: (px, py) => (py > h * 0.22 ? "#ffb765" : "#ffd79a"), color: PAINT.glass, rough: 0.2 })
    for (const at of [-w / 2, 0, w / 2]) b.box(0.07, h + 0.12, 0.09, { at: [at, -h / 2 - 0.06, 0.03], ...timber("#e6dcc6") })
    for (const at of [-h / 2, 0, h / 2]) b.box(w + 0.12, 0.07, 0.09, { at: [0, at - 0.035, 0.03], ...timber("#e6dcc6") })
  })
  pane(-1.6, 2.38, 3.02, 2.2, 1.25)
  pane(4.22, 2.45, -0.6, 1.4, 1.1, Math.PI / 2)
  pane(-4.22, 2.45, 0, 1.4, 1.1, -Math.PI / 2)
  b.box(1.05, 2.12, 0.1, { at: [1.6, 1.0, 2.96], ...timber("#35503f"), grain: "y" })
  b.ball(0.05, { at: [1.22, 2.0, 3.06], color: "#c8a45a", metal: 1, rough: 0.3, detail: 2 })
  // The roof, shingled, its ridge along the house. The porch has its own, shallower, on rafters.
  const shingles = { color: PAINT.roof, is: "brick", with: "#26282a", size: 1.1, rough: 0.9 }
  for (const [side, long] of [[1, 4.5], [-1, 5]]) b.group({ at: [0, 6.35, 0], turn: [side * 0.62, 0, 0] }, () => b.box(9.8, 0.16, long, { at: [0, -0.1, side * (long / 2 - 0.05)], ...shingles }))
  b.group({ at: [0, 3.9, 3.05], turn: [0.2, 0, 0] }, () => {
    b.box(9.8, 0.1, 3.15, { at: [0, -0.1, 1.57], ...shingles })
    b.box(9.7, 0.03, 3.1, { at: [0, -0.13, 1.56], ...timber("#7d5747") })
    for (let rafter = -4; rafter <= 4; rafter++) b.box(0.09, 0.13, 3.04, { at: [rafter * 1.12, -0.26, 1.54], ...timber("#8a5b44") })
  })
  b.extrude([[-3.15, 0], [3.15, 0], [0, -2.25]], 0.2, { at: [4.18, 4.1, 0], turn: [Math.PI / 2, Math.PI / 2, 0], ...timber() })
  b.extrude([[-3.15, 0], [3.15, 0], [0, -2.25]], 0.2, { at: [-4.0, 4.1, 0], turn: [Math.PI / 2, Math.PI / 2, 0], ...timber() })
  b.box(1.0, 3.7, 1.0, { at: [2.6, 4.0, -1.4], color: PAINT.stone, is: "cobble", with: "#5b574f" })
  b.box(1.2, 0.16, 1.2, { at: [2.6, 7.7, -1.4], color: "#6d6a62", is: "concrete" })
  // The porch: boards, four posts on stone, a rail with a gap for the steps, two chairs, a mug left
  // on the rail, a box of geraniums under the window and a stack of firewood.
  for (let board = 0; board < 13; board++) b.box(8.8, 0.07, 0.185, { at: [0, 0.96, 3.2 + board * 0.2], ...timber(board % 4 ? PAINT.timberPale : PAINT.timber) })
  b.box(8.8, 0.24, 0.08, { at: [0, 0.74, 5.66], ...timber(PAINT.timberDark) })
  const POSTS = [-4.2, -1.95, 0.35, 4.2]
  for (const x of POSTS) {
    b.box(0.17, 2.02, 0.17, { at: [x, 1.0, 5.6], ...timber(PAINT.timberDark) })
    b.box(0.46, 1.9, 0.46, { at: [x, -0.94, 5.52], color: PAINT.stone, is: "cobble", with: "#5b574f" })
    for (const way of [-1, 1]) if (Math.abs(x + way * 0.5) < 4.4) b.tube([[x, 2.5, 5.6], [x + way * 0.5, 3.04, 5.6]], 0.042, { ...timber(PAINT.timberDark), sides: 7 })
  }
  b.box(8.9, 0.2, 0.18, { at: [0, 3.02, 5.6], ...timber(PAINT.timberDark) })
  const railing = (from, to, z, turn = 0) => b.group({ at: [from, 0, z], turn }, () => {
    const long = to - from
    b.box(long, 0.055, 0.14, { at: [long / 2, 1.94, 0], ...timber(PAINT.timberPale) })
    b.box(long, 0.06, 0.07, { at: [long / 2, 1.14, 0], ...timber() })
    for (let bar = 0.16; bar < long - 0.05; bar += 0.2) b.box(0.042, 0.75, 0.042, { at: [bar, 1.19, 0], ...timber() })
  })
  railing(-4.2, 0.35, 5.6)
  for (const x of [-4.2, 4.2]) railing(x, x + 2.4, 5.6, Math.PI / 2)
  for (const [step, [w, y, z]] of [[2.5, 0.6, 5.98], [2.9, 0.22, 6.42], [3.3, -0.2, 6.94]].entries()) b.box(w, 0.4, 0.56, { at: [2.28 + step * 0.03, y, z], color: PAINT.stone, is: "rock", size: 0.5, bump: 1.2, edge: 0.03 })
  for (const [x, z, turn] of [[-1.1, 4.35, 0.12], [-3.2, 4.5, -0.2]]) b.group({ at: [x, 1.03, z], turn }, () => {
    const red = timber("#a23c28")
    for (let slat = 0; slat < 5; slat++) {
      b.box(0.56, 0.028, 0.095, { at: [0, 0.4 - slat * 0.022, 0.26 - slat * 0.108], ...red })
      b.box(0.1, 0.9 - Math.abs(slat - 2) * 0.06, 0.026, { at: [(slat - 2) * 0.113, 0.3, -0.24], turn: [-0.34, 0, 0], ...red })
    }
    for (const side of [-1, 1]) {
      b.box(0.12, 0.028, 0.72, { at: [side * 0.35, 0.6, 0], ...red })
      b.box(0.045, 0.6, 0.09, { at: [side * 0.33, 0, 0.27], ...red })
      b.box(0.045, 0.6, 0.09, { at: [side * 0.33, 0, -0.26], ...red })
    }
  })
  b.group({ at: [-0.42, 1.995, 5.6], turn: 2.2 }, () => {
    b.lathe([[0.001, 0.006], [0.036, 0.006], [0.04, 0.012], [0.041, 0.082], [0.044, 0.086], [0.04, 0.086], [0.037, 0.014], [0.001, 0.012]], { color: "#b5321f", is: "painted" })
    b.tube([[0.04, 0.07, 0], [0.066, 0.064, 0], [0.068, 0.036, 0], [0.041, 0.024, 0]], 0.0052, { color: "#b5321f", is: "painted", sides: 8 })
  })
  b.box(2.3, 0.2, 0.24, { at: [-1.6, 1.5, 3.26], ...timber(PAINT.timberDark) })
  for (let log = 0; log < 42; log++) b.cylinder(0.1, 0.1, 0.55, { at: [3.0 + (log % 7) * 0.2 + (Math.floor(log / 7) % 2) * 0.1, 1.12 + Math.floor(log / 7) * 0.175, 3.35], turn: [Math.PI / 2, 0, 0], ...timber(log % 3 ? "#a9825a" : "#8b6644"), sides: 9 })
  // A lantern by the door, and one hung from the beam.
  for (const [x, y, z] of [[2.5, 2.42, 3.24], [-0.1, 2.5, 5.5]]) {
    const iron = { color: "#2b2b2b", metal: 1, rough: 0.6 }
    b.cylinder(0.055, 0.06, 0.2, { at: [x, y + 0.03, z], color: "#ffd08a", glow: 5, sides: 12 })
    b.box(0.19, 0.03, 0.19, { at: [x, y, z], ...iron })
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.box(0.012, 0.25, 0.012, { at: [x + i * 0.082, y + 0.02, z + j * 0.082], ...iron })
    b.cone(0.17, 0.11, { at: [x, y + 0.27, z], turn: Math.PI / 4, ...iron, sides: 4 })
    b.tube([[x, y + 0.37, z], [x, 3.03, z]], 0.006, { ...iron, sides: 5 })
  }
})

// Its yard: stepping stones down to the jetty, a split-rail fence along the near side, and the block
// the firewood is split on, with the axe left in it.
{
  const way = new CatmullRomCurve3([[2.4, 7.7], [0.4, 10.2], [-5, 12.6], [-10.4, 14.8]].map(([x, z]) => new Vector3(...atCabin(x, 0, z))))
  for (let stone = 0; stone < 19; stone++) {
    const { x, z } = way.getPointAt(stone / 18)
    const [from, corners] = [random() * 6, 7 + Math.floor(random() * 3)]
    const shape = Array.from({ length: corners }, (_, corner) => {
      const angle = (corner / corners) * Math.PI * 2
      const wide = 0.33 * (0.78 + 0.36 * random())
      return [Math.cos(angle) * wide * 1.15, Math.sin(angle) * wide]
    })
    b.extrude(shape, 0.14, { at: [x + (random() - 0.5) * 0.16, height(x, z) - 0.07, z + (random() - 0.5) * 0.16], turn: from, color: random() < 0.4 ? "#a29d92" : "#b4aea2", is: "rock", size: 0.4, bump: 0.6, edge: 0.02 })
  }
  const fence = new CatmullRomCurve3([[river(CABIN.z + 24) + 9.5, CABIN.z + 24], [CABIN.x - 5, CABIN.z + 20.5], [CABIN.x + 8, CABIN.z + 15.5], [CABIN.x + 19, CABIN.z + 13], [CABIN.x + 31, CABIN.z + 12]].map(([x, z]) => new Vector3(x, 0, z)))
  const posts = Array.from({ length: 22 }, (_, post) => fence.getPointAt(post / 21)).map(({ x, z }) => new Vector3(x, height(x, z), z))
  posts.forEach((post, index) => {
    b.cylinder(0.07, 0.09, 1.45, { at: [post.x, post.y - 0.3, post.z], turn: [(random() - 0.5) * 0.09, random() * 3, (random() - 0.5) * 0.09], ...timber("#7d6a55"), sides: 8 })
    const next = posts[index + 1]
    if (next) for (const up of [0.45, 0.92]) b.tube([[post.x, post.y + up + (random() - 0.5) * 0.07, post.z], [next.x, next.y + up + (random() - 0.5) * 0.07, next.z]], 0.052, { ...timber(up < 0.6 ? "#7d6a55" : "#8d7a63"), sides: 7 })
  })
  b.group({ at: atCabin(5.9, 0, 5.6).map((value, axis) => (axis === 1 ? 0 : value)) }, () => {
    const [x, , z] = atCabin(5.9, 0, 5.6)
    const foot = height(x, z)
    b.cylinder(0.3, 0.33, 0.58, { at: [0, foot - 0.08, 0], ...timber("#8b6644"), sides: 14 })
    b.group({ at: [0.02, foot + 0.5, 0], turn: [0, 0.6, 0.5] }, () => {
      b.box(0.05, 0.74, 0.035, { at: [0, 0.02, 0], ...timber("#b08a5a") })
      b.box(0.17, 0.09, 0.03, { at: [-0.04, 0, 0], color: "#8f9499", metal: 1, rough: 0.35 })
    })
    for (let split = 0; split < 9; split++) b.cylinder(0.08, 0.08, 0.5, { at: [0.7 + random() * 0.9, foot + 0.06, -0.5 + random() * 1.2], turn: [Math.PI / 2, random() * 6, 0], ...timber(split % 2 ? "#a9825a" : "#c39a6a"), sides: 6 })
  })
}

b.at(CABIN.built + 0.15)
export const JETTY = { x: river(CABIN.z + 9) + 7.5, z: CABIN.z + 9 }
b.group({ at: [JETTY.x, 0, JETTY.z], turn: 0.24 }, () => {
  for (let board = 0; board < 34; board++) b.box(0.27, 0.07, 1.7 + (random() - 0.5) * 0.1, { at: [-5 + board * 0.295, -0.42, 0], ...timber(board % 3 ? PAINT.timber : PAINT.timberPale), grain: "z" })
  for (const side of [-0.7, 0.7]) b.box(10, 0.16, 0.14, { at: [0, -0.58, side], ...timber(PAINT.timberDark) })
  for (const x of [-4.6, -1.5]) for (const side of [-1, 1]) b.cylinder(0.09, 0.11, 3.7, { at: [x, -3.2, side * 0.86], ...timber(PAINT.timberDark), sides: 9 })
  // A lantern hung from a post at its end, and a rowing boat tied up beside it.
  b.box(0.12, 2.3, 0.12, { at: [-4.7, -0.42, -0.8], ...timber(PAINT.timberDark) })
  b.box(0.1, 0.1, 0.62, { at: [-4.7, 1.8, -0.55], ...timber(PAINT.timberDark), grain: "z" })
  b.box(0.17, 0.25, 0.17, { at: [-4.7, 1.36, -0.32], color: "#ffcf85", glow: 6 })
  b.box(0.23, 0.05, 0.23, { at: [-4.7, 1.61, -0.32], color: "#2b2b2b", metal: 1, rough: 0.6 })
  b.box(0.23, 0.05, 0.23, { at: [-4.7, 1.31, -0.32], color: "#2b2b2b", metal: 1, rough: 0.6 })
  b.group({ at: [-2.2, WATER_LEVEL - 0.1, 1.95], turn: 0.05 }, () => {
    // Six planks a side, each lapping the one below it, and a rail round the top.
    const hull = (u, up) => {
      const wide = 0.7 * Math.sin(Math.PI * (0.03 + 0.94 * u) ** 0.85) ** 0.62
      const tall = 0.44 + 0.3 * (2 * u - 1) ** 2
      return [-1.8 + 3.6 * u + 0.12 * (up - 0.5) * (2 * u - 1), tall * up, wide * (1 - (1 - up) ** 2.4) ** 0.5]
    }
    for (const side of [-1, 1]) {
      for (let plank = 0; plank < 6; plank++) {
        const rows = Array.from({ length: 13 }, (_, step) => [plank / 6, (plank + 1.12) / 6].map((up, edge) => {
          const [x, y, z] = hull(step / 12, Math.min(1, up))
          return [x, y, side * (z + (edge ? 0 : 0.012))]
        }))
        b.skin(rows, { thick: 0.016, flip: side > 0, fine: [2, 1], ...timber(plank === 5 ? "#86321f" : "#e2d8c3"), rough: 0.5 })
      }
      // Lined, so that no plank's upper edge makes a thin bright ledge inside.
      b.skin(Array.from({ length: 13 }, (_, step) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((up) => {
        const [x, y, z] = hull(step / 12, up)
        return [x, y + 0.012, side * Math.max(0, z - 0.022)]
      })), { flip: side < 0, fine: [2, 2], ...timber("#e2d8c3"), rough: 0.5 })
      b.tube(Array.from({ length: 13 }, (_, step) => {
        const [x, y, z] = hull(step / 12, 1)
        return [x, y, side * z]
      }), 0.026, { ...timber(PAINT.timberDark), sides: 7 })
    }
    for (const x of [-0.8, 0.5]) b.box(0.26, 0.04, 1.2, { at: [x, 0.3, 0], ...timber(PAINT.timberPale), grain: "z" })
    b.box(3.0, 0.05, 0.42, { at: [0, 0.03, 0], ...timber("#7b5a3c") })
  })
})

export const BUILT = b.geometry()

// ---------------------------------------------------------------- scattered
// Nothing tall between the path and the far bank: that is the view the walk is for. And all of it
// keeps clear of the path, the bridge and the cabin.
const open = (x, z, tall = true) => {
  const across = x - river(z)
  if (tall && across > PATH - 9 && across < 15) return false
  return Math.abs(across - PATH) > 2.2 && Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > 15 && Math.hypot(x - CABIN.x, z - CABIN.z) > 12 && !(x > river(z) - 26 && x < CABIN.x + 8 && z > CABIN.z - 6 && z < CABIN.z + 42)
}
const away = (x, z) => Math.abs(x - river(z))
const wood = (x, z, y) => open(x, z) && y < 150 && steepAt(x, z) < 1.1
// Where the ride passes close: along the river, and wider at the head of the valley, where it comes down.
const near = (x, z) => z < 130 && z > -520 && away(x, z) < (z > -110 ? 125 : 70)

const GREENS = ["#ffffff", "#e3ecd2", "#cfdcc0", "#f3ecd0"]
const all = { ground: lieAt, tints: GREENS, sink: 0.15 }
// The woods: a closed roof of them on the slopes, each with its lighter shape for a phone.
const pines = (seed, count, keep, look, tall, tints = GREENS) => ({ geometry: pine({ seed, height: 15, ...look }), lite: pine({ seed, height: 15, tiers: 6, spread: look.spread, colors: look.colors }), spots: strew({ ...all, tints, count, within: [-430, -1120, 430, 160], keep, size: tall, seed: 10 + seed, apart: 4.4 }) })
const leafy = (seed, count, options, size) => ({ geometry: tree({ seed, height: 10, leaves: 1500, ...options }), lite: tree({ seed, height: 10, ...options, leaves: 260 }), spots: strew({ ...all, count, within: [-90, -540, 90, 90], keep: (x, z, y) => wood(x, z, y) && away(x, z) > 14 && 0.7, size, seed: 40 + seed, apart: 6 }) })
const deep = (x, z, y) => (away(x, z) > 24 && !near(x, z) ? woods(x, z) * wood(x, z, y) : 0)

// Grass and flowers are small and there are many, so they stand only where the walk passes close
// enough to see them.
const clear = (x, z, room) => Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > 11.5 && Math.hypot(x - CABIN.x, z - CABIN.z) > room
const verge = (count, reach, keep = () => 1, seed = 1) => strew({
  ground: lieAt, count, within: [-80, -492, 24, -20], seed, size: [0.7, 1.35], sink: 0.03, tints: ["#ffffff", "#e8eccb", "#d6dfb4", "#f6e9bf"],
  keep: (x, z, y) => {
    const across = Math.abs(x - river(z) - PATH)
    return across < reach && y > WATER_LEVEL + 0.3 && smoothstep(0.5, 1.5, across) * keep(x, z, y) * (1 - 0.7 * smoothstep(reach * 0.5, reach, across)) * clear(x, z, 8)
  },
})
// The meadows beyond it, on both banks: wider tufts, and fewer, out to the edge of the woods.
const lea = (count, seed, keep = () => 1) => strew({
  ground: lieAt, count, within: [-108, -500, 58, -14], seed, size: [0.7, 1.4], sink: 0.04, tints: ["#ffffff", "#eef0cf", "#d3dcb0", "#f6e6b4"],
  keep: (x, z, y) => y > WATER_LEVEL + 0.5 && smoothstep(3, 15, Math.abs(x - river(z) - PATH)) * (1 - smoothstep(44, 62, away(x, z))) * (1 - woods(x, z)) * keep(x, z) * clear(x, z, 7.5),
})
// Thick again round the cabin, where the second page walks down to the water.
const yard = (x, z) => smoothstep(27, 17, Math.hypot(x - CABIN.x + 9, z - CABIN.z - 9)) * (Math.abs(x - river(z)) > 8 ? 1 : 0)
const drift = (scale, off, from) => (x, z) => (noise(x / scale + off, z / scale - off) > from ? 1 : 0)
const stones = (seed) => {
  const rock = createBuilder()
  rock.ball(1, { color: PAINT.rock, detail: 3, is: "rock", size: 0.5, scale: [1.3, 0.8, 1] })
  const built = rock.geometry()
  const points = built.attributes.position
  // Broken out of round, and its faces found again.
  for (let index = 0; index < points.count; index++) {
    const [x, y, z] = [points.getX(index), points.getY(index), points.getZ(index)]
    const push = 0.72 + 0.5 * noise.layered(x * 1.3 + seed * 5 + y, z * 1.3 + y * 0.7, 3)
    points.setXYZ(index, x * push, y * push, z * push)
  }
  built.computeVertexNormals()
  return built
}

export const SCATTER = [
  pines(1, 52000, deep, { tiers: 10, spread: 6.6, colors: ["#13271b", "#4d7040"] }, [0.6, 1.4]),
  pines(2, 44000, deep, { tiers: 12, spread: 5.2, colors: ["#183024", "#5f8350"] }, [0.55, 1.6]),
  pines(3, 9000, deep, { tiers: 9, spread: 6, colors: ["#3c5525", "#a3b255"] }, [0.6, 1.25]),
  pines(4, 60000, (x, z, y) => (away(x, z) > 24 && near(x, z) ? 0.5 * woods(x, z) * wood(x, z, y) : 0), { tiers: 19, needles: true, spread: 6.4 }, [0.65, 1.4]),
  // Geraniums, in the box under the cabin's window.
  { geometry: bush({ seed: 20, height: 0.3, spread: 0.44, leaves: 70, leaf: 0.075, colors: ["#2f4f24", "#6f9140"], flowers: "#cf2f1d", blooms: 26 }), spots: Array.from({ length: 6 }, (_, pot) => ({ at: atCabin(-2.55 + pot * 0.38, 1.66, 3.27), turn: pot })) },
  leafy(1, 230, { form: "tall", spread: 4.6, bark: "#c9c4b6", colors: ["#56752f", "#a9b650"], trunk: 0.28 }, [0.8, 1.35]),
  leafy(2, 210, { form: "round", spread: 7.5, leaves: 2200, colors: ["#3f6229", "#96a94a"] }, [0.6, 1.2]),
  ...[{ seed: 3 }, { seed: 6, flowers: "#f0c42e", blooms: 130 }, { seed: 8, flowers: "#fbf6e8", blooms: 130 }].map((look, index) => ({ geometry: bush({ height: 1.3, spread: 2.1, leaves: 620, leaf: 0.2, colors: ["#2b4a22", "#7d9444"], ...look }), spots: strew({ ...all, count: [700, 500, 420][index], within: [-90, -540, 90, 80], keep: (x, z) => open(x, z) && near(x, z) && away(x, z) > 17 && 0.6 * drift(24, index * 13, 0.5)(x, z), size: [0.45, 1.3], seed: 71 + index * 100, apart: 1.4 }) })),
  { geometry: fern({ length: 0.9 }), near: 45, spots: strew({ ...all, count: 1500, within: [-70, -490, 60, 0], keep: (x, z) => open(x, z) && away(x, z) > 22 && 0.7, size: [0.6, 1.3], seed: 72 }) },
  { geometry: reeds({ colors: ["#4a5a2c", "#a9ab60", "#c2ae78"] }), near: 90, spots: strew({ ...all, count: 34000, within: [-70, -520, 70, 20], keep: (x, z, y) => y > WATER_LEVEL - 0.5 && y < WATER_LEVEL + 0.3 && noise(x / 9, z / 9) > 0.42 && Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > 9, size: [0.6, 1.15], seed: 73, apart: 0.45 }) },
  { geometry: stones(4), spots: strew({ ground: lieAt, count: 2600, within: [-70, -520, 70, 40], keep: (x, z, y) => away(x, z) > 4 && away(x, z) < 14 && Math.abs(x - river(z) - PATH) > 2.4 && y < 0.6 && noise(x / 6, z / 6) > 0.5, size: [0.16, 0.75], seed: 74, sink: 0.12, tilt: 0.5 }) },
  { geometry: stones(9), spots: strew({ ground: lieAt, count: 1100, within: [-300, -1000, 300, 40], keep: (x, z) => steepAt(x, z) > 0.7 && open(x, z) && 0.5, size: [0.8, 3.4], seed: 75, sink: 1, tilt: 0.5 }) },
  { geometry: grass({ seed: 1, blades: 24, height: 0.36, spread: 0.85, width: 0.018, colors: ["#3b4e20", "#94a34a", "#c2ae6c"] }), near: 44, spots: verge(330000, 17, () => 1, 81) },
  { geometry: grass({ seed: 2, blades: 12, height: 0.68, spread: 0.5, heads: 5, colors: ["#3f5122", "#9da352", "#c0a868"] }), near: 48, spots: verge(60000, 17, (x, z) => (noise(x / 7, z / 7) > 0.5 ? 1 : 0), 82) },
  { geometry: grass({ seed: 3, blades: 40, height: 0.44, spread: 1.5, width: 0.022, heads: 3, colors: ["#3b4e20", "#94a04a", "#c2ae6c"] }), near: 62, spots: lea(120000, 86) },
  { geometry: grass({ seed: 5, blades: 30, height: 0.4, spread: 0.95, width: 0.018, heads: 1, colors: ["#3b4e20", "#94a34a", "#c2ae6c"] }), near: 40, spots: strew({ ground: lieAt, count: 14000, within: [CABIN.x - 38, CABIN.z - 20, CABIN.x + 20, CABIN.z + 38], seed: 90, size: [0.7, 1.35], sink: 0.03, tints: ["#ffffff", "#e8eccb", "#d6dfb4", "#f6e9bf"], keep: (x, z, y) => (y > WATER_LEVEL + 0.35 ? yard(x, z) * clear(x, z, 7) : 0) }) },
  { geometry: flowers({ seed: 4, color: "#fbf6e6", middle: "#e3a92f", height: 0.46, spread: 0.8, stems: 8 }), near: 46, spots: lea(9000, 87, drift(13, 4, 0.56)) },
  { geometry: flowers({ seed: 5, color: "#5468d4", middle: "#2f3566", height: 0.5, spread: 0.8, stems: 7, petals: 6 }), near: 46, spots: lea(9000, 88, drift(11, 21, 0.58)) },
  { geometry: flowers({ seed: 6, color: "#f2c53d", middle: "#b9791c", height: 0.4, spread: 0.8, stems: 8, petals: 5 }), near: 46, spots: lea(9000, 89, drift(12, 47, 0.57)) },
  { geometry: flowers({ seed: 1, color: "#fbf6e6", middle: "#e3a92f", height: 0.5 }), near: 34, spots: verge(7000, 15, (x, z) => (noise(x / 11 + 9, z / 11) > 0.55 ? 1 : 0), 83) },
  { geometry: flowers({ seed: 2, color: "#5b6fd0", middle: "#2f3566", height: 0.55, petals: 6 }), near: 34, spots: verge(6000, 15, (x, z) => (noise(x / 9 + 40, z / 9) > 0.58 ? 1 : 0), 84) },
  { geometry: flowers({ seed: 3, color: "#f2c53d", middle: "#b9791c", height: 0.42, petals: 5 }), near: 34, spots: verge(6000, 15, (x, z) => (noise(x / 10, z / 10 + 60) > 0.58 ? 1 : 0), 85) },
]

// A river: it moves, but gently, and gives back the far bank and the sky.
export const WATER = [{ at: [0, WATER_LEVEL, -500], size: [260, 1340], color: PAINT.water, shallow: PAINT.shallow, waves: 0.32, clear: 1.6, foam: 0.35, flow: [0, 0.5] }]
export const MIRROR = { y: WATER_LEVEL, strength: 1, scale: 0.5 }

// Seed and pollen catching the morning light, wherever the visitor is.
export const AIR = [
  { kind: "dust", count: 340, box: [44, 18, 44], size: 0.06, color: "#ffefc4", drift: 0.8, shy: 0.1 },
  // Smoke from the cabin's chimney.
  { kind: "dust", at: atCabin(2.6, 11.4, -1.4), box: [1.3, 7, 1.3], count: 70, size: 1.1, fall: -0.7, drift: 0.7, glow: 0, color: "#e4e2da", opacity: 0.1, maxPx: 120 },
]

// A world file names all eight things the scene takes (TERRAIN, BUILT, SCATTER, WATER, AIR,
// LAMPS, ASSETS, SETTING), empty where it has none.
export const LAMPS = []
export const ASSETS = []
// The morning's mist still lies along the river, in banks that drift, and the sun comes through it.
export const SETTING = {
  mist: 2.6, mistTop: 7, fog: 0.42, sunHaze: 0.3, shadow: [58, 560], soft: 1.6, ambient: 1.25,
  clouds: { cover: 0.5, tall: 0.5, size: 1.5, soft: 0.55 },
  picture: { exposure: 1.05, contrast: 1.08, colour: 1.1, shadows: "#6c8b9a", lights: "#fff4e0", bloom: 0.5, reach: 1.6, corners: 0.6, shafts: 0.2 },
}
