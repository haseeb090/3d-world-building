// A coffee shop: one room, seen from inside. It is here as an example of an interior, which
// differs from open country in three ways: there is no terrain (a floor, walls with openings
// for the door and windows, a ceiling), the world has lamps of its own, and the scene is told
// (SETTING) that it is a room, so shadows are worked out over metres and the air is clear.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The door is in the front wall (+z) and the visitor walks in toward -z.
import { createBuilder, seeded } from "./build.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  floor: "#b98a5e", floorDark: "#a67a50", wall: "#f1e7d6", trim: "#5a3d2b", ceiling: "#f6efe2", counter: "#6b4631", top: "#e9e2d6",
  steel: "#b9bec2", steelDark: "#70767b", cup: "#fbf7ef", board: "#2a2622", chalk: "#efe9dc", cushion: "#c96b3c", cushion2: "#3f6f6a",
  wood: "#c79a6b", leaf: "#4d8a57", leafLight: "#74ad66", pot: "#c0704a", glass: "#bcd7de", bulb: "#ffe1a0", shade: "#2f2b28",
  jar: ["#d9b98a", "#8a5a3c", "#e6d8b8", "#5f3d2a", "#c98f58"], pavement: "#d6d2ca", road: "#a3a19d", facade: ["#f1e9da", "#e9dfcd", "#e3e8e8"], tree: "#6fae66",
}

const random = seeded(20261130)
const between = (low, high) => low + (high - low) * random()

// The room: 12 m across (x), 9 m deep (z), 3.4 m high.
const W = 6
const D = 4.5
const HIGH = 3.4
// The places the journeys name.
export const DOOR = { x: -4.4, z: D }
export const COUNTER = { x: 2.5, z: -2.5, top: 1.08 }
export const SEATS = { x: -1.6, z: 3.3 }
export const SHELVES = { x: 2.6, z: -4.3 }
export const EVERYTHING = 3.9

const b = createBuilder()

// ---------------------------------------------------------------- the room
b.box(W * 2, 0.1, D * 2, { at: [0, -0.1, 0], color: PAINT.floor })
// Boards: every third one a shade darker.
for (let x = -W + 0.3; x < W; x += 0.9) b.slab(0.3, D * 2, { at: [x, 0.004, 0], color: PAINT.floorDark })
b.box(W * 2 + 0.4, 0.12, D * 2 + 0.4, { at: [0, HIGH, 0], color: PAINT.ceiling })
// The front wall: the door on the left, one long window to the street.
b.wall([-W, D], [W, D], HIGH, { color: PAINT.wall, openings: [{ at: 1.0, width: 1.2, sill: 0, head: 2.35 }, { at: 3.1, width: 8.0, sill: 0.75, head: 2.85 }] })
b.wall([W, D], [W, -D], HIGH, { color: PAINT.wall, openings: [{ at: 1.2, width: 2.4, sill: 0.9, head: 2.7 }] })
b.wall([W, -D], [-W, -D], HIGH, { color: PAINT.wall })
b.wall([-W, -D], [-W, D], HIGH, { color: PAINT.wall })
// Frames round the openings, and the glass.
b.box(8.2, 0.08, 0.34, { at: [1.1, 0.75, D], color: PAINT.trim })
b.box(8.2, 0.1, 0.3, { at: [1.1, 2.85, D], color: PAINT.trim })
for (const x of [-2.9, -0.2, 2.5, 5.1]) b.box(0.07, 2.1, 0.07, { at: [x, 0.75, D], color: PAINT.trim })
b.box(0.08, 2.35, 1.2, { at: [-5.02, 0, D - 0.62], turn: 0.5, color: PAINT.trim })

// ---------------------------------------------------------------- the street outside
b.slab(60, 6, { at: [0, -0.06, D + 3.2], color: PAINT.pavement })
b.slab(60, 9, { at: [0, -0.08, D + 10.7], color: PAINT.road })
// The houses opposite are in their own shade (the sun is behind them), so they are kept low and
// pale: the window should show sky, not a dark wall.
for (let house = 0; house < 6; house++) {
  const width = between(7, 10)
  b.box(width, between(4.5, 6.5), 6, { at: [-24 + house * 9.6, 0, D + 17], color: PAINT.facade[house % 3] })
}
for (const x of [-9, -1, 8]) {
  b.cylinder(0.12, 0.16, 2.6, { at: [x, 0, D + 4.6], color: PAINT.trim, sides: 6 })
  b.ball(1.5, { at: [x, 3.6, D + 4.6], color: PAINT.tree })
}

// ---------------------------------------------------------------- the counter
b.group({ at: [COUNTER.x, 0, COUNTER.z] }, () => {
  b.box(5.6, 1.02, 0.85, { color: PAINT.counter })
  b.box(5.8, 0.06, 1.0, { at: [0, 1.02, 0.03], color: PAINT.top })
  // The machine: a body, two group heads, a steam wand, cups warming on top.
  b.group({ at: [-1.5, COUNTER.top, -0.05] }, () => {
    b.box(1.0, 0.5, 0.56, { color: PAINT.steel })
    b.box(1.06, 0.07, 0.62, { at: [0, 0.5, 0], color: PAINT.steelDark })
    for (const x of [-0.24, 0.24]) {
      b.cylinder(0.07, 0.07, 0.1, { at: [x, 0.16, 0.33], color: PAINT.steelDark, sides: 10 })
      b.box(0.05, 0.03, 0.26, { at: [x, 0.13, 0.46], color: PAINT.shade })
    }
    b.tube([[0.46, 0.34, 0.3], [0.56, 0.24, 0.36], [0.58, 0.06, 0.4]], 0.013, { color: PAINT.steelDark })
    for (const x of [-0.3, -0.1, 0.1, 0.3]) b.lathe([[0, 0], [0.028, 0], [0.042, 0.07], [0.04, 0.075], [0, 0.07]], { at: [x, 0.57, 0], color: PAINT.cup, sides: 12 })
  })
  // A grinder, a till, and a case of pastries.
  b.cylinder(0.11, 0.13, 0.34, { at: [-0.55, COUNTER.top, -0.05], color: PAINT.shade, sides: 12 })
  b.cone(0.13, 0.22, { at: [-0.55, COUNTER.top + 0.56, -0.05], turn: [Math.PI, 0, 0], color: PAINT.glass, sides: 12 })
  b.box(0.36, 0.26, 0.3, { at: [0.5, COUNTER.top, 0.1], turn: 0.25, color: PAINT.shade })
  b.box(1.5, 0.5, 0.6, { at: [1.75, COUNTER.top, 0.02], color: PAINT.glass })
  for (let pastry = 0; pastry < 5; pastry++) b.ball(0.08, { at: [1.25 + pastry * 0.25, COUNTER.top + 0.12, 0.05], scale: [1.3, 0.7, 1], color: PAINT.jar[pastry % 2 ? 0 : 4] })
})
// Cups that are set out as the visitor reaches the counter.
b.at(1.25)
for (let cup = 0; cup < 3; cup++) {
  b.group({ at: [COUNTER.x + 0.15 + cup * 0.32, COUNTER.top + 0.06, COUNTER.z + 0.36] }, () => {
    b.cylinder(0.075, 0.075, 0.012, { color: PAINT.cup, sides: 14 })
    b.lathe([[0, 0.012], [0.03, 0.012], [0.048, 0.085], [0.045, 0.09], [0, 0.08]], { color: PAINT.cup, sides: 14 })
  })
}
b.at()

// ---------------------------------------------------------------- the back wall
for (const y of [1.55, 2.05, 2.55]) {
  b.box(5.0, 0.045, 0.3, { at: [SHELVES.x, y, SHELVES.z], color: PAINT.wood })
  for (let x = -2.2; x < 2.3; x += between(0.26, 0.4)) {
    const tall = between(0.16, 0.3)
    if (random() < 0.5) b.cylinder(0.075, 0.075, tall, { at: [SHELVES.x + x, y + 0.045, SHELVES.z], color: PAINT.jar[Math.floor(random() * 5)], sides: 10 })
    else b.box(0.15, tall, 0.1, { at: [SHELVES.x + x, y + 0.045, SHELVES.z], color: PAINT.jar[Math.floor(random() * 5)] })
  }
}
// A menu board, its lines chalked on.
b.group({ at: [-2.6, 1.5, -D + 0.12] }, () => {
  b.box(2.6, 1.5, 0.05, { color: PAINT.board })
  for (let line = 0; line < 6; line++) {
    b.box(between(0.8, 1.3), 0.035, 0.012, { at: [-0.45, 1.22 - line * 0.2, 0.03], color: PAINT.chalk })
    b.box(0.22, 0.035, 0.012, { at: [0.95, 1.22 - line * 0.2, 0.03], color: PAINT.chalk })
  }
})

// ---------------------------------------------------------------- tables and chairs
const chair = (x, z, turn) => b.group({ at: [x, 0, z], turn }, () => {
  b.box(0.4, 0.035, 0.4, { at: [0, 0.45, 0], color: PAINT.wood })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.035, 0.45, 0.035, { at: [sx * 0.17, 0, sz * 0.17], color: PAINT.trim })
  b.box(0.4, 0.34, 0.03, { at: [0, 0.6, -0.185], color: PAINT.wood })
})
const table = (x, z) => {
  b.group({ at: [x, 0, z] }, () => {
    b.cylinder(0.26, 0.28, 0.03, { color: PAINT.steelDark, sides: 14 })
    b.cylinder(0.035, 0.035, 0.72, { at: [0, 0.03, 0], color: PAINT.steelDark, sides: 8 })
    b.cylinder(0.4, 0.4, 0.035, { at: [0, 0.74, 0], color: PAINT.top, sides: 20 })
  })
}
for (const [x, z] of [[-3.0, 0.2], [-0.6, -0.4], [-3.6, -2.4]]) {
  table(x, z)
  chair(x - 0.62, z, Math.PI / 2)
  chair(x + 0.62, z, -Math.PI / 2)
}
// A bench under the long window with cushions, and two tables drawn up to it.
b.box(7.6, 0.44, 0.5, { at: [1.1, 0, D - 0.42], color: PAINT.counter })
for (let cushion = 0; cushion < 6; cushion++) b.box(1.15, 0.1, 0.46, { at: [-2.05 + cushion * 1.26, 0.44, D - 0.42], color: cushion % 2 ? PAINT.cushion2 : PAINT.cushion })
for (const x of [SEATS.x, 1.6]) {
  table(x, D - 1.15)
  chair(x, D - 1.85, 0)
}

// ---------------------------------------------------------------- plants
const plant = (x, z, size) => b.group({ at: [x, 0, z], scale: size }, () => {
  b.lathe([[0, 0], [0.2, 0], [0.26, 0.36], [0.22, 0.38], [0, 0.34]], { color: PAINT.pot, sides: 14 })
  for (let leaf = 0; leaf < 7; leaf++) {
    const angle = (leaf / 7) * Math.PI * 2
    b.ball(0.2, { at: [Math.cos(angle) * 0.2, 0.62 + (leaf % 3) * 0.2, Math.sin(angle) * 0.2], scale: [1, 1.5, 1], color: leaf % 2 ? PAINT.leaf : PAINT.leafLight, detail: 0, flat: true })
  }
})
plant(-5.3, -3.8, 2.1)
plant(5.4, 3.7, 1.6)
plant(5.3, -3.9, 1.2)

// ---------------------------------------------------------------- lamps
// Shades hung on cords. Each is also a light of the world's own (LAMPS, below).
const HUNG = [[1.0, -2.2], [2.5, -2.2], [4.0, -2.2], [-3.0, 0.2], [-0.6, -0.4], [-3.6, -2.4]]
for (const [x, z] of HUNG) {
  b.cylinder(0.008, 0.008, 1.0, { at: [x, 2.38, z], color: PAINT.shade, sides: 5 })
  b.cone(0.2, 0.2, { at: [x, 2.2, z], color: PAINT.shade, sides: 16 })
  b.ball(0.055, { at: [x, 2.2, z], color: PAINT.bulb, detail: 1, glow: 1 })
}

export const BUILT = b.geometry()

export const LAMPS = HUNG.map(([x, z]) => ({ at: [x, 2.12, z], color: PAINT.bulb, power: 5, reach: 7 }))

// The morning sun through the long window, a shaft a pane: the dust below turns in it.
export const BEAMS = [-1.55, 1.15, 3.8].map((x) => ({ through: [x, 1.8, D - 0.05], size: [2.55, 2.0], length: 5.2, color: "#ffe9c2", strength: 0.06 }))

// A room: clear air, plenty of light from the sky through the windows, shadows worked out over
// a few metres with hardly any offset, and a camera that can stand close to things.
export const ASSETS = []
export const SETTING = { sun: 0.85, ambient: 1.7, fog: 0, shadow: [9, 13], sunAt: 40, bias: [-0.0003, 0.02], near: 0.05 }

// Dust turning in the light from the windows, held between the floor and the ceiling.
export const AIR = [{ kind: "dust", count: 220, box: [12, 3, 12], band: [0.15, 2.9], size: 0.022, drift: 0.18, fall: -0.01, color: "#fff1d2", shy: 0.1 }]

// A world file names all eight things the scene takes. A room has no terrain, no water, and
// nothing set down by the hundred.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
