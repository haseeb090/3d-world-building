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
  road: "#4a4c53", line: "#d9d2b8", paving: "#8d8a86", kerb: "#a7a39c",
  walls: ["#8a4b3f", "#c9a36a", "#5f6f80", "#d8cdb8", "#4f6b5a", "#9b6e8a", "#b5683f"],
  cornice: "#e8e1d2", frame: "#2b2622", door: "#3a2a22", dark: "#262a36", lit: "#ffd9a0", litCool: "#cfe6ff",
  awnings: ["#2f6f6a", "#a8433a", "#e0b04a", "#3d4f8a"], neon: ["#7df9d3", "#ffb347", "#ff6b6b", "#8ab4ff"],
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
const LENGTH = START - END + 20
const MIDDLE = (START + END) / 2 - 5
b.box(ROAD * 2, 0.1, LENGTH, { at: [0, -0.1, MIDDLE], color: PAINT.road })
for (let z = START; z > END; z -= 9) b.box(0.18, 0.012, 4, { at: [0, 0, z], color: PAINT.line })
for (const side of [-1, 1]) {
  b.box(FRONT - ROAD, 0.16, LENGTH, { at: [side * (ROAD + FRONT) / 2, 0, MIDDLE], color: PAINT.paving })
  b.box(0.25, 0.17, LENGTH, { at: [side * (ROAD + 0.12), 0, MIDDLE], color: PAINT.kerb })
}

// ---------------------------------------------------------------- the buildings
// One front, built facing the road: `side` is -1 on the left, 1 on the right. Everything on the
// face stands just proud of it, at x = side * (FRONT - a little).
function front(side, z, width) {
  const storeys = 2 + Math.floor(random() * 3)
  const height = 4.2 + (storeys - 1) * 3.3
  const depth = 12
  const face = (proud) => side * (FRONT - proud)
  b.box(depth, height, width, { at: [side * (FRONT + depth / 2), 0, z], color: pick(PAINT.walls) })
  b.box(0.5, 0.45, width + 0.3, { at: [face(0.2), height - 0.45, z], color: PAINT.cornice })
  // The shop: a window lit from within, a door, an awning, and a sign that sticks out over the
  // pavement.
  const shop = width * 0.55
  b.box(0.16, 0.15, shop + 0.3, { at: [face(0.08), 0.55, z - width * 0.12], color: PAINT.frame })
  b.box(0.12, 2.3, shop, { at: [face(0.06), 0.7, z - width * 0.12], color: PAINT.lit, glow: 1 })
  b.box(0.14, 2.5, 1.2, { at: [face(0.07), 0.16, z + width * 0.32], color: PAINT.door })
  b.box(1.8, 0.1, shop + 0.6, { at: [face(0.9), 3.15, z - width * 0.12], turn: [0, 0, side * 0.32], color: pick(PAINT.awnings) })
  if (random() < 0.7) b.box(0.12, 0.7, 1.6, { at: [face(0.9), 3.6, z + width * 0.32], turn: [0, Math.PI / 2, 0], color: pick(PAINT.neon), glow: 1 })
  // Upper floors: a few windows lit, most not.
  for (let storey = 1; storey < storeys; storey++) {
    const y = 4.2 + (storey - 1) * 3.3 + 0.8
    for (let across = -width / 2 + 1.6; across < width / 2 - 1; across += 2.4) {
      const lit = random() < 0.4
      b.box(0.12, 1.6, 1.2, { at: [face(0.06), y, z + across], color: lit ? (random() < 0.8 ? PAINT.lit : PAINT.litCool) : PAINT.dark, glow: lit ? 0.85 : 0 })
    }
  }
}
for (const side of [-1, 1]) {
  for (let z = START; z > END + 6;) {
    const width = between(8, 13)
    front(side, z - width / 2, width - 0.3)
    z -= width
  }
}

// The venue across the end of the street: the visitor's next step, lit up.
b.group({ at: [0, 0, VENUE.z - 6] }, () => {
  b.box(34, 13, 12, { color: PAINT.walls[0] })
  b.box(34.4, 0.6, 0.6, { at: [0, 12.4, 6], color: PAINT.cornice })
  b.box(7, 4.2, 0.2, { at: [0, 0, 6.05], color: PAINT.lit, glow: 1 })
  b.box(9, 0.5, 2.4, { at: [0, 4.6, 7], color: PAINT.frame })
  b.box(8.6, 0.9, 0.12, { at: [0, 5.1, 8.25], color: PAINT.neon[0], glow: 1 })
  b.box(1.1, 6, 0.2, { at: [-6.2, 5.6, 6.6], color: PAINT.neon[1], glow: 1 })
  for (const x of [-13, -9, 9, 13]) for (const y of [6.5, 9.6]) b.box(1.4, 1.8, 0.15, { at: [x, y, 6.05], color: PAINT.lit, glow: 0.8 })
})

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

// A fine rain, lit only as much as the night is: the lamps and windows do the rest.
export const AIR = [{ kind: "rain", count: 1300, color: "#7f8da0", opacity: 0.42 }]

// Night: the moon dim, the air a little thick, shadows worked out over the street's width.
export const ASSETS = []
export const SETTING = { sun: 0.4, ambient: 0.75, fog: 1.6, shadow: [30, 90], sunAt: 160, bias: [-0.0003, 0.08], near: 0.1 }
