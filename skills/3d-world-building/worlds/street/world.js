// A street after dark: shopfronts down both sides, windows lit from within, street lamps, strings
// of lights across the road, and a lit doorway where the street ends. It is here as an example
// of a world seen at night, where most of what shows gives light of its own (`glow` on a part)
// and a handful of real lamps light the road (LAMPS).
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The road runs down x = 0 and the home journey walks along it toward -z.
import { createBuilder, seeded } from "./build.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  road: "#4a4c53", line: "#d9d2b8", paving: "#8d8a86", kerb: "#a7a39c", ground: "#3a3c45",
  walls: ["#8a4b3f", "#c9a36a", "#5f6f80", "#d8cdb8", "#4f6b5a", "#9b6e8a", "#b5683f"],
  roofs: ["#3f4654", "#5c3b35", "#33403f", "#4d485c", "#2c3038"],
  cornice: "#e8e1d2", frame: "#2b2622", door: "#3a2a22", dark: "#262a36", lit: "#ffd9a0", litCool: "#cfe6ff", blind: "#e2a25c",
  goods: ["#a8433a", "#3d4f8a", "#e0b04a", "#2f6f6a", "#d8cdb8"], leaf: "#2f5a45", trunk: "#3a2e28",
  awnings: ["#2f6f6a", "#a8433a", "#e0b04a", "#3d4f8a"], neon: ["#7df9d3", "#ffb347", "#ff6b6b", "#8ab4ff"],
  cars: ["#7a2f2f", "#2f4a6a", "#c9c2b0", "#3a4048"], tyre: "#15161a", tail: "#ff4a3d", head: "#fff1c8",
  post: "#22252c", lamp: "#ffe2a8", bulb: "#ffd28a", wire: "#1a1c22", sky: "#ffcf7a",
}

const random = seeded(20261202)
const between = (low, high) => low + (high - low) * random()
const pick = (list) => list[Math.floor(random() * list.length)]

// The street's measures: the road, the pavements, and where the fronts of the buildings stand.
const ROAD = 5 // half its width
const FRONT = 9 // the building line, either side
const START = 34
const END = -228
export const VENUE = { z: -236 }
export const STRINGS = [-46, -112, -176]
export const EVERYTHING = 3.9

const b = createBuilder()

// ---------------------------------------------------------------- the road
// The town stands on one dark sheet of ground, so the street is part of a place and not a strip
// of houses in the air. The road and its pavements lie on top of it.
const LENGTH = START - END + 20
const MIDDLE = (START + END) / 2 - 5
b.slab(3000, 3000, { at: [0, -0.14, MIDDLE], color: PAINT.ground })
b.box(ROAD * 2, 0.1, LENGTH, { at: [0, -0.1, MIDDLE], color: PAINT.road })
for (let z = START; z > END; z -= 9) b.box(0.18, 0.012, 4, { at: [0, 0, z], color: PAINT.line })
for (const side of [-1, 1]) {
  b.box(FRONT - ROAD, 0.16, LENGTH, { at: [side * (ROAD + FRONT) / 2, 0, MIDDLE], color: PAINT.paving })
  b.box(0.25, 0.17, LENGTH, { at: [side * (ROAD + 0.12), 0, MIDDLE], color: PAINT.kerb })
}
// Two crossings: one under the middle string of lights, one at the venue's door.
for (const z of [STRINGS[1] + 8, VENUE.z + 14]) for (let x = -4.4; x < 4.5; x += 1.1) b.box(0.55, 0.012, 3, { at: [x, 0, z], color: PAINT.line })

// ---------------------------------------------------------------- the buildings
// What stands in a shop window is seen dark against the light behind it: three ways to dress
// one, each given the window's own measure (where its glass is, its middle, its width).
const DRESSING = [
  // Shelves of boxes and jars.
  (glass, middle, shop) => {
    for (const shelf of [0.7, 1.5]) {
      if (shelf > 0.7) b.box(0.1, 0.05, shop - 0.5, { at: [glass, shelf, middle], color: PAINT.frame })
      for (let across = -shop / 2 + 0.45; across < shop / 2 - 0.35; across += between(0.32, 0.6)) {
        b.box(0.1, between(0.18, 0.5), between(0.14, 0.28), { at: [glass, shelf + (shelf > 0.7 ? 0.05 : 0), middle + across], color: random() < 0.35 ? pick(PAINT.goods) : PAINT.frame })
      }
    }
  },
  // Coats on stands.
  (glass, middle, shop) => {
    for (let across = -shop / 2 + 0.9; across < shop / 2 - 0.7; across += between(1.2, 1.7)) {
      b.box(0.05, 0.4, 0.05, { at: [glass, 0.7, middle + across], color: PAINT.frame })
      b.cylinder(0.17, 0.27, 1.0, { at: [glass, 1.1, middle + across], color: pick(PAINT.goods), sides: 8 })
      b.ball(0.12, { at: [glass, 2.24, middle + across], color: PAINT.frame })
    }
  },
  // Plants in pots, tall and short.
  (glass, middle, shop) => {
    for (let across = -shop / 2 + 0.5; across < shop / 2 - 0.4; across += between(0.55, 0.95)) {
      const tall = random() < 0.4
      b.cylinder(0.13, 0.09, 0.22, { at: [glass, 0.7, middle + across], color: PAINT.frame, sides: 8 })
      if (tall) b.cone(0.2, between(0.8, 1.3), { at: [glass, 0.9, middle + across], color: PAINT.leaf, sides: 6 })
      else b.ball(between(0.18, 0.28), { at: [glass, 1.08, middle + across], color: PAINT.leaf, detail: 0 })
    }
  },
]

// One front, built facing the road: `side` is -1 on the left, 1 on the right. Everything on the
// face stands just proud of it, at x = side * (FRONT - a little).
function front(side, z, width) {
  const storeys = 2 + Math.floor(random() * 3)
  const height = 4.2 + (storeys - 1) * 3.3
  const depth = 12
  const face = (proud) => side * (FRONT - proud)
  b.box(depth, height, width, { at: [side * (FRONT + depth / 2), 0, z], color: pick(PAINT.walls) })
  b.box(0.5, 0.45, width + 0.3, { at: [face(0.2), height - 0.45, z], color: PAINT.cornice })
  // The shop: a window in a frame with glazing bars, what it sells standing in it, a door with a
  // light over it, a name board, an awning, and a sign that sticks out over the pavement. One
  // shop in six has shut for the night: its shutter is down and it gives no light.
  const shop = width * 0.55
  const middle = z - width * 0.12
  const shut = random() < 0.16
  b.box(0.16, 0.54, shop + 0.3, { at: [face(0.08), 0.16, middle], color: PAINT.frame })
  b.box(0.2, 0.16, shop + 0.3, { at: [face(0.1), 3.0, middle], color: PAINT.frame })
  for (const end of [-1, 1]) b.box(0.2, 2.3, 0.15, { at: [face(0.1), 0.7, middle + end * (shop / 2 + 0.07)], color: PAINT.frame })
  if (shut) {
    b.box(0.12, 2.3, shop, { at: [face(0.06), 0.7, middle], color: PAINT.dark })
    for (let y = 0.9; y < 2.95; y += 0.3) b.box(0.14, 0.05, shop, { at: [face(0.07), y, middle], color: PAINT.post })
  } else {
    b.box(0.12, 2.3, shop, { at: [face(0.06), 0.7, middle], color: random() < 0.85 ? PAINT.lit : PAINT.litCool, glow: 1 })
    const bars = Math.max(2, Math.round(shop / 1.8))
    for (let bar = 1; bar < bars; bar++) b.box(0.16, 2.3, 0.07, { at: [face(0.08), 0.7, middle - shop / 2 + (shop * bar) / bars], color: PAINT.frame })
    b.box(0.16, 0.06, shop, { at: [face(0.08), 2.45, middle], color: PAINT.frame })
    pick(DRESSING)(face(0.2), middle, shop)
  }
  b.box(0.14, 2.5, 1.2, { at: [face(0.07), 0.16, z + width * 0.32], color: PAINT.door })
  b.box(0.12, 0.36, 1.2, { at: [face(0.06), 2.7, z + width * 0.32], color: PAINT.lit, glow: shut ? 0 : 0.7 })
  b.box(0.12, 0.5, shop + 0.6, { at: [face(0.06), 3.45, middle], color: pick(PAINT.roofs) })
  if (!shut) for (let across = -shop * 0.24; across < shop * 0.24; across += between(0.3, 0.55)) b.box(0.14, 0.2, between(0.12, 0.3), { at: [face(0.07), 3.6, middle + across], color: PAINT.cornice, glow: 0.55 })
  if (random() < 0.6) b.box(1.8, 0.1, shop + 0.6, { at: [face(0.9), 3.15, middle], turn: [0, 0, side * 0.32], color: pick(PAINT.awnings) })
  if (random() < 0.7) b.box(0.12, 0.7, 1.6, { at: [face(0.9), 3.9, z + width * 0.32], turn: [0, Math.PI / 2, 0], color: pick(PAINT.neon), glow: 1 })
  // Upper floors: a sill under every window, two panes in each, a few lit and most not. Some of
  // the lit ones have a blind half down, and a few have a box of plants on the sill.
  for (let storey = 1; storey < storeys; storey++) {
    const y = 4.2 + (storey - 1) * 3.3 + 0.8
    for (let across = -width / 2 + 1.6; across < width / 2 - 1; across += 2.4) {
      const lit = random() < 0.4
      const pane = lit ? (random() < 0.8 ? PAINT.lit : PAINT.litCool) : PAINT.dark
      if (lit) for (const half of [-1, 1]) b.box(0.12, 1.6, 0.55, { at: [face(0.06), y, z + across + half * 0.31], color: pane, glow: 0.85 })
      else b.box(0.12, 1.6, 1.17, { at: [face(0.06), y, z + across], color: pane })
      b.box(0.24, 0.08, 1.45, { at: [face(0.12), y - 0.08, z + across], color: PAINT.cornice })
      if (lit && random() < 0.4) b.box(0.14, between(0.5, 1.0), 1.17, { at: [face(0.07), y + 1.6 - 1.0, z + across], color: PAINT.blind, glow: 0.45 })
      else if (random() < 0.14) b.box(0.3, 0.2, 1.2, { at: [face(0.2), y, z + across], color: PAINT.leaf })
    }
  }
  top(side * (FRONT + depth / 2), z, depth, width, height, true)
}

// What is on top of a house: a hipped roof, or a flat one with a chimney, and now and then a
// skylight with the light on below it. The first picture of the street is taken from above, so
// the roofs are half of it.
function top(x, z, depth, width, height, pots) {
  const roofing = pick(PAINT.roofs)
  if (random() < 0.45) {
    b.roof(depth + 0.5, width + 0.3, between(1.8, 3.2), { at: [x, height, z], color: roofing, flare: 0 })
  } else {
    b.slab(depth - 0.5, width - 0.3, { at: [x, height + 0.02, z], color: roofing })
    for (const end of [-1, 1]) b.box(depth, 0.5, 0.25, { at: [x, height, z + end * (width / 2 - 0.12)], color: PAINT.cornice })
    if (random() < 0.5) b.box(1.7, 0.22, 2.3, { at: [x + between(-3, 3), height, z + between(-width / 4, width / 4)], color: PAINT.lit, glow: 0.75 })
  }
  const stack = [x + between(-4, 4), z + between(-width / 3, width / 3)]
  b.box(1.0, 2.9, 0.7, { at: [stack[0], height - 0.4, stack[1]], color: PAINT.walls[0] })
  if (pots) for (const pot of [-0.22, 0.22]) b.cylinder(0.1, 0.12, 0.35, { at: [stack[0] + pot, height + 2.5, stack[1]], color: PAINT.roofs[1], sides: 6 })
}

for (const side of [-1, 1]) {
  for (let z = START; z > END + 6;) {
    const width = between(8, 13)
    front(side, z - width / 2, width - 0.3)
    z -= width
  }
}

// The town behind the fronts: two rows of houses a side with a lane between them. They are
// roofs and a few lit windows, and the air takes the far row.
for (const side of [-1, 1]) {
  for (let row = 0; row < 2; row++) {
    const near = FRONT + 17 + row * 21
    for (let z = START + 30; z > END - 60;) {
      const width = between(9, 17)
      const depth = between(10, 14)
      const tall = random() < 0.12
      const height = tall ? between(15, 21) : between(5.5, 10.5)
      const x = side * (near + depth / 2)
      const middle = z - width / 2
      b.box(depth, height, width - 1.4, { at: [x, 0, middle], color: pick(PAINT.walls) })
      // Windows on the face that looks back toward the street, and on the end that looks up it.
      for (let y = 3.4; y < height - 1.6; y += 3.2) {
        for (let across = -width / 2 + 2; across < width / 2 - 2; across += 2.6) {
          if (random() < (tall ? 0.5 : 0.3)) b.box(0.12, 1.5, 1.1, { at: [side * (near - 0.06), y, middle + across], color: random() < 0.8 ? PAINT.lit : PAINT.litCool, glow: 0.8 })
        }
        for (let across = -depth / 2 + 2; across < depth / 2 - 1.5; across += 2.8) {
          if (random() < (tall ? 0.45 : 0.2)) b.box(1.1, 1.5, 0.12, { at: [x + across, y, middle + (width - 1.4) / 2 + 0.06], color: PAINT.lit, glow: 0.8 })
        }
      }
      top(x, middle, depth, width - 1.4, height)
      z -= width
    }
  }
}

// The venue across the end of the street: the visitor's next step, lit up. Glass doors under a
// canopy edged with bulbs, a lit case either side of them, and a clock tower over the roof.
b.group({ at: [0, 0, VENUE.z - 6] }, () => {
  b.box(34, 13, 12, { color: PAINT.walls[0] })
  b.box(34.4, 0.6, 0.6, { at: [0, 12.4, 6], color: PAINT.cornice })
  b.box(7, 4.2, 0.2, { at: [0, 0, 6.05], color: PAINT.lit, glow: 1 })
  for (const x of [-2.33, 0, 2.33]) b.box(0.12, 4.2, 0.26, { at: [x, 0, 6.05], color: PAINT.frame })
  b.box(7, 0.1, 0.26, { at: [0, 3.0, 6.05], color: PAINT.frame })
  b.box(9, 0.5, 2.4, { at: [0, 4.6, 7], color: PAINT.frame })
  for (let x = -4.3; x < 4.4; x += 0.72) b.ball(0.1, { at: [x, 4.52, 8.15], color: PAINT.bulb, glow: 1, detail: 0 })
  b.box(8.6, 0.9, 0.12, { at: [0, 5.1, 8.25], color: PAINT.neon[0], glow: 1 })
  b.box(1.1, 6, 0.2, { at: [-6.2, 5.6, 6.6], color: PAINT.neon[1], glow: 1 })
  for (const x of [-6, 6]) {
    b.box(1.9, 2.6, 0.16, { at: [x, 1.0, 6.05], color: PAINT.frame })
    b.box(1.6, 2.3, 0.2, { at: [x, 1.15, 6.05], color: PAINT.litCool, glow: 0.7 })
  }
  for (const step of [0, 1]) b.box(10 - step * 1.2, 0.16, 2.4 - step * 0.8, { at: [0, step * 0.16, 7.2 - step * 0.4], color: PAINT.kerb })
  for (const x of [-13, -9, 9, 13]) for (const y of [6.5, 9.6]) {
    for (const half of [-1, 1]) b.box(0.62, 1.8, 0.15, { at: [x + half * 0.36, y, 6.05], color: PAINT.lit, glow: 0.8 })
    b.box(1.7, 0.1, 0.3, { at: [x, y - 0.1, 6.1], color: PAINT.cornice })
  }
  b.box(5.4, 9, 5.4, { at: [0, 13, 0], color: PAINT.walls[0] })
  b.box(6, 0.5, 6, { at: [0, 21.6, 0], color: PAINT.cornice })
  b.cylinder(1.7, 1.7, 0.16, { at: [0, 18.4, 2.72], turn: [Math.PI / 2, 0, 0], color: PAINT.lit, glow: 0.9, sides: 24 })
  b.box(0.1, 1.2, 0.06, { at: [0, 18.4, 2.92], color: PAINT.frame })
  b.box(0.9, 0.1, 0.06, { at: [0.4, 18.36, 2.92], color: PAINT.frame })
  b.roof(6.2, 6.2, 5.5, { at: [0, 22.1, 0], color: PAINT.roofs[0], flare: 0 })
})

// ---------------------------------------------------------------- the kerbside
// Trees on the right-hand pavement, each wound with small lights, and cars parked under them.
// The walk keeps to the left of the road, so that side is left clear.
for (const z of [16, -17, -62, -84, -128, -150, -200]) {
  const x = ROAD + 1.0
  b.slab(1.1, 1.1, { at: [x, 0.165, z], color: PAINT.frame })
  b.cylinder(0.07, 0.1, 2.3, { at: [x, 0.16, z], color: PAINT.trunk, sides: 6 })
  const crown = [[0, 3.1, 0, 0.85], [0.35, 2.7, 0.3, 0.6], [-0.3, 2.75, -0.35, 0.62]]
  for (const [dx, y, dz, radius] of crown) b.ball(radius, { at: [x + dx, y, z + dz], color: PAINT.leaf, detail: 1, flat: true })
  for (let bulb = 0; bulb < 14; bulb++) {
    const [dx, y, dz, radius] = pick(crown)
    const around = between(0, Math.PI * 2), up = between(-0.5, 0.9)
    const out = Math.sqrt(1 - up * up) * radius * 1.03
    b.ball(0.045, { at: [x + dx + Math.cos(around) * out, y + up * radius * 1.03, z + dz + Math.sin(around) * out], color: PAINT.bulb, glow: 1, detail: 0 })
  }
}
// A car: a body, a cabin with dark glass, four wheels, lamps front and back. It faces down the
// street, so the walk sees its tail. One of them has its lights on.
function car(z, colour, running) {
  b.group({ at: [ROAD - 1.15, 0, z] }, () => {
    b.box(1.8, 0.6, 4.2, { at: [0, 0.3, 0], color: colour })
    b.box(1.62, 0.56, 2.2, { at: [0, 0.9, 0.25], color: colour })
    b.box(1.66, 0.36, 1.9, { at: [0, 1.0, 0.25], color: PAINT.dark })
    b.box(1.5, 0.36, 2.24, { at: [0, 1.0, 0.25], color: PAINT.dark })
    for (const x of [-0.8, 0.8]) for (const along of [-1.35, 1.35]) b.cylinder(0.32, 0.32, 0.2, { at: [x + 0.1, 0.32, along], turn: [0, 0, Math.PI / 2], color: PAINT.tyre, sides: 12 })
    for (const x of [-0.62, 0.62]) {
      b.box(0.4, 0.14, 0.06, { at: [x, 0.62, 2.1], color: PAINT.tail, glow: running ? 1 : 0.3 })
      b.box(0.36, 0.16, 0.06, { at: [x, 0.58, -2.1], color: PAINT.head, glow: running ? 1 : 0 })
    }
  })
}
;[-8, -52, -72, -140, -186].forEach((z, index) => car(z, PAINT.cars[index % PAINT.cars.length], index === 2))

// ---------------------------------------------------------------- lamps
// Posts on alternate sides. Each head glows; the lamps nearest the stops also light the road.
export const POSTS = []
for (let z = START - 6, index = 0; z > END + 10; z -= 21, index++) {
  const side = index % 2 ? 1 : -1
  POSTS.push([side * (ROAD + 0.6), z])
  b.cylinder(0.09, 0.12, 4.8, { at: [side * (ROAD + 0.6), 0.16, z], color: PAINT.post, sides: 8 })
  b.box(1.0, 0.08, 0.08, { at: [side * (ROAD + 0.1), 4.9, z], color: PAINT.post })
  b.ball(0.26, { at: [side * (ROAD - 0.35), 4.75, z], color: PAINT.lamp, glow: 1 })
}

// ---------------------------------------------------------------- strings of lights
// A wire sagging across the road, with a bulb every metre and a bit along it.
for (const z of STRINGS) {
  const sag = (x) => 6.4 - 1.2 * (1 - (x / FRONT) ** 2)
  const points = [-FRONT, -FRONT / 2, 0, FRONT / 2, FRONT].map((x) => [x, sag(x), z])
  b.tube(points, 0.02, { color: PAINT.wire, sides: 4 })
  for (let x = -FRONT + 0.8; x < FRONT; x += 1.25) b.ball(0.11, { at: [x, sag(x) - 0.14, z], color: PAINT.bulb, glow: 1, detail: 0 })
}

export const BUILT = b.geometry()

// The real lights: a handful, because each is paid for by every lit pixel. The rest of the
// street's light is the glow of its windows, signs and lamp heads.
export const LAMPS = [
  ...POSTS.filter((post, index) => index % 2 === 0).slice(0, 6).map(([x, z]) => ({ at: [x * 0.9, 4.4, z], color: PAINT.lamp, power: 140, reach: 22 })),
  { at: [0, 3.2, VENUE.z + 4], color: PAINT.lit, power: 70, reach: 18 },
]

// No ground beyond the street, no water, nothing set down by the hundred.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []

// The rain shows in the light under every lamp: a cone of lit air from the head to the road.
export const BEAMS = POSTS.map(([x, z]) => {
  const side = Math.sign(x)
  return { from: [side * (ROAD - 0.35), 4.7, z], to: [side * (ROAD - 1.1), -0.4, z], width: [0.5, 6.4], color: PAINT.lamp, strength: 0.14, when: "night" }
})

// A fine rain, lit only as much as the night is: the lamps and windows do the rest.
export const AIR = [{ kind: "rain", count: 1300, color: "#7f8da0", opacity: 0.42, shy: 0.06 }]

// Night: the moon dim, the air a little thick, shadows worked out over the street's width.
export const ASSETS = []
export const SETTING = { sun: 0.4, ambient: 0.75, fog: 1.6, shadow: [30, 90], sunAt: 160, bias: [-0.0003, 0.08], near: 0.1 }
