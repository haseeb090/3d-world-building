// A valley: natural ground, a river, woods, and two small built things. It is here as an example
// of open country, and of the three ways a world is made: a terrain (a height and a colour for
// every point), things scattered over it by the hundred (trees, rocks), and a few things built
// by hand that grow in as the visitor reaches them (a footbridge, a cabin).
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The home journey travels toward -z, down the valley.
import { createBuilder, seeded } from "./build.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

// The world's own colours. They belong to the place, not to the site's theme: grass is green
// under any palette, and the theme changes only the light that falls on it.
const PAINT = {
  grass: "#7fae5a", meadow: "#a3c96d", high: "#aab584", rock: "#8d8b82", sand: "#cdbd93", path: "#dccfa9",
  pine: "#2f6b4a", pineDark: "#235741", leaf: "#6fae52", leafLight: "#98cb6a", trunk: "#6b4a34",
  timber: "#9a6a47", timberDark: "#5e3b28", roof: "#3f4b52", stone: "#a9a79d", glass: "#a9d2e0", water: "#4f9bb0",
}

const random = seeded(20261128)
const noise = createNoise(7)
const between = (low, high) => low + (high - low) * random()

// The river's middle, as x for every z: it wanders, and everything else is placed from it.
export const river = (z) => 38 * Math.sin(z / 150) + 14 * Math.sin(z / 47 + 1.3)
const WATER_LEVEL = -1.1
const PATH = -15 // the footpath keeps this far to the left of the river

function height(x, z) {
  const away = Math.abs(x - river(z))
  const bank = smoothstep(16, 190, away)
  const hills = bank * (52 + 30 * noise.layered(x / 160, z / 160, 3))
  const rough = bank * 10 * (noise.layered(x / 45, z / 45, 4) - 0.5) + 0.8 * (noise.layered(x / 12, z / 12, 2) - 0.5)
  const channel = -3.4 * (1 - smoothstep(2, 11, away))
  return hills + rough + channel + 0.6
}
const steepAt = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2

export const TERRAIN = createTerrain({
  centre: [0, -300],
  size: [640, 960],
  cell: 4,
  height,
  paint(x, z, y, steep) {
    if (y < WATER_LEVEL + 0.3) return PAINT.sand
    if (Math.abs(x - (river(z) + PATH)) < 1.3) return PAINT.path
    if (steep > 0.8) return PAINT.rock
    if (y > 46) return PAINT.high
    return noise(x / 26, z / 26) > 0.55 ? PAINT.meadow : PAINT.grass
  },
})
export const heightAt = height

// A point on the ground, lifted by `up`: where to set a thing down, or stand the camera.
export const ground = (x, z, up = 0) => [x, height(x, z) + up, z]

// The places the journeys name.
export const BRIDGE = { x: river(-200), z: -200, built: 1.55 }
export const CABIN = { x: river(-420) + 28, z: -420, built: 2.6 }
CABIN.y = height(CABIN.x, CABIN.z)
// Everything stands by this moment of the home journey: what another page gives as `world`.
export const EVERYTHING = 3.9

// ---------------------------------------------------------------- built by hand
const b = createBuilder()

// A footbridge over the river: it grows in as the visitor comes up to it.
b.at(BRIDGE.built)
b.group({ at: [BRIDGE.x, 0, BRIDGE.z] }, () => {
  b.box(24, 0.24, 2.4, { at: [0, 1.0, 0], color: PAINT.timber })
  for (const side of [-1, 1]) {
    b.box(24, 0.12, 0.12, { at: [0, 2.0, side * 1.1], color: PAINT.timberDark })
    for (let post = -5; post <= 5; post++) b.box(0.14, 1.0, 0.14, { at: [post * 2.3, 1.1, side * 1.1], color: PAINT.timberDark })
  }
  for (const x of [-7, 0, 7]) for (const side of [-1, 1]) b.cylinder(0.2, 0.24, 3.4, { at: [x, -2.2, side * 0.9], color: PAINT.timberDark, sides: 8 })
})

// A cabin on the far bank, with a jetty.
b.at(CABIN.built)
b.group({ at: [CABIN.x, CABIN.y - 0.2, CABIN.z], turn: -0.5 }, () => {
  b.box(10, 0.6, 8, { color: PAINT.stone })
  b.box(8.4, 3.1, 6.2, { at: [0, 0.6, 0], color: PAINT.timber })
  b.roof(10.4, 8.2, 2.9, { at: [0, 3.7, 0], flare: 0.03, color: PAINT.roof })
  b.box(0.9, 2.6, 0.9, { at: [2.6, 4.2, -1.2], color: PAINT.stone })
  b.box(1.1, 2.1, 0.12, { at: [-1.4, 0.6, 3.12], color: PAINT.timberDark })
  for (const x of [1.3, 2.9]) b.box(1.1, 1.0, 0.1, { at: [x, 1.7, 3.12], color: PAINT.glass, glow: 0.5 })
  b.box(4.2, 0.2, 2.2, { at: [-1.4, 0.4, 4.2], color: PAINT.timberDark })
  for (const x of [-3.3, 0.5]) b.box(0.16, 2.6, 0.16, { at: [x, 0.6, 5.1], color: PAINT.timberDark })
})
b.at(CABIN.built + 0.15)
b.group({ at: [river(CABIN.z + 22) + 6, 0, CABIN.z + 22], turn: 0.2 }, () => {
  b.box(8, 0.18, 1.6, { at: [0, -0.5, 0], color: PAINT.timber })
  for (const x of [-3.4, 0, 3.4]) b.cylinder(0.13, 0.13, 2.4, { at: [x, -2.4, 0.6], color: PAINT.timberDark, sides: 6 })
})

export const BUILT = b.geometry()

// ---------------------------------------------------------------- scattered
// Each kind is built once, standing on its own origin, and set down many times.
const pine = createBuilder()
pine.cylinder(0.16, 0.26, 2.4, { color: PAINT.trunk, sides: 6 })
pine.cone(2.2, 3.6, { at: [0, 1.5, 0], color: PAINT.pineDark, sides: 7 })
pine.cone(1.7, 3.2, { at: [0, 3.4, 0], color: PAINT.pine, sides: 7 })
pine.cone(1.1, 2.8, { at: [0, 5.2, 0], color: PAINT.pine, sides: 7 })

const broadleaf = createBuilder()
broadleaf.cylinder(0.18, 0.3, 2.8, { color: PAINT.trunk, sides: 6 })
broadleaf.ball(2.0, { at: [0, 4.2, 0], color: PAINT.leaf })
broadleaf.ball(1.45, { at: [1.2, 3.4, 0.5], color: PAINT.leafLight })
broadleaf.ball(1.3, { at: [-1.0, 3.5, -0.6], color: PAINT.leaf })

const rock = createBuilder()
rock.ball(1, { color: PAINT.rock, detail: 0, flat: true, scale: [1.3, 0.7, 1] })

// Somewhere on the ground that passes `fits`, tried until one is found.
const TINTS = ["#ffffff", "#e9f2dc", "#d7e6cb", "#f4efd9"]
function strew(count, fits, size, tall = true) {
  const spots = []
  for (let tries = 0; spots.length < count && tries < count * 40; tries++) {
    const x = between(-290, 290)
    const z = between(-760, 150)
    const away = Math.abs(x - river(z))
    if (!fits(away, x, z)) continue
    // Nothing tall between the path and the far bank: that is the view the walk is for.
    if (tall && x - river(z) > PATH - 9 && x - river(z) < 13) continue
    // Clear of the path, the bridge and the cabin.
    if (Math.abs(x - (river(z) + PATH)) < 3.5 || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 16 || Math.hypot(x - CABIN.x, z - CABIN.z) < 13) continue
    spots.push({ at: ground(x, z, -0.15), turn: between(0, Math.PI * 2), scale: between(size[0], size[1]), tint: TINTS[Math.floor(random() * TINTS.length)] })
  }
  return spots
}

// What grows beside the path: tufts of long grass and meadow flowers. They are small and there
// are many, so they are put only where the walk passes close enough to see them, a few strides
// either side of it, and each is a handful of triangles.
const tuft = createBuilder()
for (let blade = 0; blade < 9; blade++) {
  const around = (blade / 9) * Math.PI * 2 + (blade % 2) * 0.4
  const out = blade ? 0.06 + (blade % 3) * 0.05 : 0
  tuft.cone(0.035, 0.34 + ((blade * 5) % 7) * 0.07, { at: [Math.cos(around) * out, 0, Math.sin(around) * out], turn: [Math.sin(around) * out * 3.2, 0, -Math.cos(around) * out * 3.2], color: blade % 2 ? PAINT.leafLight : PAINT.leaf, sides: 3 })
}
const flower = createBuilder()
flower.cone(0.02, 0.5, { color: PAINT.leaf, sides: 3 })
flower.ball(0.055, { at: [0, 0.52, 0], color: "#ffffff" })

function verge(count, clear, reach, tints) {
  const spots = []
  for (let index = 0; index < count; index++) {
    const z = between(-480, -30)
    const x = river(z) + PATH + (random() < 0.5 ? -1 : 1) * between(clear, reach)
    // Not in the water, and not up through the planks of the bridge.
    if (height(x, z) < WATER_LEVEL + 0.5 || (Math.abs(z - BRIDGE.z) < 2.6 && x > BRIDGE.x - 13.5)) continue
    spots.push({ at: ground(x, z, -0.05), turn: between(0, Math.PI * 2), scale: between(0.8, 1.3), tint: tints[Math.floor(random() * tints.length)] })
  }
  return spots
}

export const SCATTER = [
  { geometry: pine.geometry(), spots: strew(520, (away, x, z) => away > 34 && steepAt(x, z) < 0.85 && random() < smoothstep(20, 150, away) + 0.25, [0.8, 1.8]) },
  { geometry: broadleaf.geometry(), spots: strew(110, (away) => away > 13 && away < 80, [0.8, 1.4]) },
  { geometry: rock.geometry(), spots: strew(140, (away, x, z) => away < 26 || steepAt(x, z) > 0.7, [0.4, 1.9], false) },
  { geometry: tuft.geometry(), spots: verge(1100, 2.6, 9, ["#ffffff", "#dcebb8", "#c4dd9a"]) },
  { geometry: flower.geometry(), spots: verge(320, 3.4, 8, ["#ffffff", "#ffe27a", "#c9d4ff"]) },
]

// A river: it moves, but gently.
export const WATER = [{ at: [0, WATER_LEVEL, -300], size: [260, 980], color: PAINT.water, waves: 0.6 }]

// Seed and pollen catching the morning light, wherever the visitor is.
export const AIR = [{ kind: "dust", count: 340, box: [44, 18, 44], size: 0.08, color: "#fff6d6", drift: 0.8, shy: 0.1 }]

// A world file names all eight things the scene takes (TERRAIN, BUILT, SCATTER, WATER, AIR,
// LAMPS, ASSETS, SETTING), empty where it has none. Open country is lit by the sun and the sky
// alone, and the scene's own settings suit it.
export const LAMPS = []
export const ASSETS = []
// The morning's mist still lies along the river, in banks that drift.
export const SETTING = { mist: 2.5, mistTop: 7 }
