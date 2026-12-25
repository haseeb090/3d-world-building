# A whole world site: a tea house on a pond

Hollow Lane is an invented tea house. Five beats: across the pond in the evening, the deck, the counter inside, the pot on its table, and back out for the visit. Read it for how
a world is put together, for its scale, and for how the parts share their measures. **Do not give an owner this house with another name on it.** Theirs comes from their trade, their
place and what they told you.

What to notice:

- **The brief became a place** that says something: slow, near water, open to the garden. The light is an hour, not a filter.
- **The land is one function**, and the pond, the lane, the lawn, the trees and the reeds all ask it.
- **The house is built as a carpenter would**: posts, beams, screens in frames, shelves on brackets. Its measures are constants at the top, and the camera's keys use the same
  numbers.
- **Details are made once and placed often** (tins, cups, cushions), each a little different, and those across the room with fewer sides.
- **Every beat names its subject** (`subjects`): it is what a phone turns to.
- **The pond is put out indoors**, where nobody sees it: its mirror draws the place a second time.
- **Lamps** are a paper shade with its light in the middle of it: the paper is `thin`, so that it glows, and the two swing as one.
- **What moves**: the front screens slide open as the visitor comes across the deck, lanterns stir in the draught and swing when the mouse brushes them, leaves come down, the cup
  steams.
- **The lens** is used at the table alone.
- **A wrong address** gets a view of the house that no other page has, from the far side of the reeds.
- It needs, besides its own files: the engine, the light and picture files, `build.js`, `surface.js`, `patterns.js`, `ground.js`, `plants.js`, `water.js`, `air.js` and
  `moves.js`. Its theme is the one in `light-and-picture.md`, and its `public/brush.svg` is in `copy.md`.

**`components/journey/Home.js`**

```js
"use client"

import Journey from "./Journey"
import { key, smooth, stop, subjects, timeline } from "./rail"

const beats = [
  {
    name: "arrive",
    chapter: "The pond",
    words: (
      <>
        <h1>Tea, at the slow end of the lane</h1>
        <p>A house of oak and paper on the edge of a pond. Forty teas, nine tables, no hurry.</p>
      </>
    ),
  },
  {
    name: "deck",
    chapter: "The deck",
    side: "right",
    words: (
      <>
        <h2>Sit out over the water</h2>
        <p>The front slides open from the first warm day to the last. Cushions, a low table, and the reeds for company.</p>
      </>
    ),
  },
  {
    name: "counter",
    chapter: "The counter",
    side: "right",
    words: (
      <>
        <h2>Forty tins, all of them open</h2>
        <p>Lift a lid and breathe in before you choose. We buy from eleven growers and know every one by name.</p>
      </>
    ),
  },
  {
    name: "pot",
    chapter: "The pot",
    words: (
      <>
        <h2>Poured <span className="brushed">three times</span></h2>
        <p>The first cup is light, the second is round, and the third is the one you came for.</p>
      </>
    ),
  },
  {
    name: "visit",
    chapter: "Visit",
    words: (
      <>
        <h2>We keep a table by the water</h2>
        <p>Wednesday to Sunday, ten until dusk. Walk in, or ask us to hold the deck.</p>
        <a className="button" href="mailto:table@example.com">Hold a table</a>
      </>
    ),
  },
]
const at = timeline(beats)

const camera = [
  key(at("arrive"), [13.5, 1.7, 25.5], [1.5, 2.3, 2], 38),
  ...stop([5.4, 1.75, 8.6], [4.7, 1.7, 8.1], [0.2, 1.75, 1.6], 46, at("deck", 0.3), at("deck", 0.8)),
  ...stop([1.9, 2.02, 1.2], [1.5, 2.0, 0.8], [-1.7, 1.66, -3.4], 48, at("counter", 0.3), at("counter", 0.8)),
  ...stop([0.72, 1.52, 1.12], [0.84, 1.5, 1.04], [1.36, 1.05, 0.22], 30, at("pot", 0.3), at("pot", 0.8)),
  ...stop([-9.5, 3.4, 13.5], [-10.2, 3.6, 14.4], [0.4, 1.9, 2.4], 44, at("visit", 0.45), at("visit", 1)),
]
const notes = [
  { id: "kettle", at: [-1.1, 1.95, -2.4], from: at("counter", 0.35), to: at("counter", 0.75), title: "Kettle, 80°", detail: "for the greens" },
]

// What each view is of. All of it is sharp, but for the table: there the lens is set on the pot.
const subject = subjects([1.5, 1.9, 1], [2.9, 1.3, 2.6], [-2.1, 1.75, -3], [1.5, 1.1, 0.24], [1.5, 1.4, 1.4])
const focus = (t) => ({ at: subject(t), soft: 0.75 * smooth(3.05, 3.3, t) * (1 - smooth(3.8, 4.05, t)) })

const journey = { beats, camera, notes, focus }
export default function Home() {
  return <Journey journey={journey} />
}
```

**`components/journey/world/index.js`**

```js
// Hollow Lane: a tea house on the edge of a pond, late in the afternoon.
import * as THREE from "three"
import { createDrift, createSteam } from "./air"
import { builder, seeded } from "./build"
import { WIND, blown, boulder, createGrass, createLand, createNoise, fromLine, planted } from "./ground"
import { spring, under } from "./moves"
import { barkMaterial, leafMaterial, reeds, tree } from "./plants"
import { createStuff, drawPatterns } from "./surface"
import { createWater } from "./water"

const PALETTE = {
  beam: { is: "wood", color: "#5a3b26", rough: 0.55 },
  oak: { is: "wood", color: "#a5835c", rough: 0.42 },
  deck: { is: "wood", color: "#94714c", rough: 0.62 },
  shingle: { is: "wood", color: "#5c5650", rough: 0.8 },
  floor: { is: "planks", color: "#84694c", rough: 0.34 },
  plaster: { is: "plaster", color: "#e6d9bf" },
  stone: { is: "rock", color: "#8b8575" },
  slab: { is: "concrete", color: "#8d8878" },
  linen: { is: "linen", color: "#2f6468" },
  ochre: { is: "linen", color: "#d19a35" },
  clay: { is: "clay", color: "#a2613c" },
  celadon: { color: "#86ab90", rough: 0.32, coat: 1 },
  cream: { color: "#efe5cd", rough: 0.36, coat: 0.9 },
  iron: { is: "cast", color: "#2c2e30", metal: 0.6, rough: 0.5 },
  tin: { is: "painted", color: "#24474a", rough: 0.3, metal: 0.2 },
  brass: { is: "brushed", color: "#c79a4b" },
  label: { is: "paper", color: "#efe3c4" },
  paper: { is: "paper", color: "#fff0cf", both: true, thin: 0.03 },
  lamp: { color: "#ffd28a", glow: 5 },
  tea: { color: "#b0671e", rough: 0.05 },
  pane: { glass: "window" },
}

// The land: level where the house stands, sunk where the pond lies, hills behind.
const POND = { at: [2, 14], wide: [13, 8] }
const lane = fromLine([[-34, 34], [-20, 22], [-13, 11], [-9.5, 4], [-7, 1]])
const noise = createNoise(4)
const pond = (x, z) => Math.hypot((x - POND.at[0]) / POND.wide[0], (z - POND.at[1]) / POND.wide[1]) + 0.13 * noise(x / 6, z / 6)
const height = (x, z) => {
  const far = Math.hypot(x, z)
  const hills = THREE.MathUtils.smoothstep(far, 30, 260) * (26 + 30 * noise(x / 120, z / 120)) * (z < 30 ? 1 : THREE.MathUtils.clamp(1 - (z - 30) / 220, 0.25, 1))
  const roll = THREE.MathUtils.smoothstep(far, 9, 40) * 0.9 * noise(x / 17 + 5, z / 17)
  const level = 0.12 + hills + roll
  return THREE.MathUtils.lerp(-1.3, level, THREE.MathUtils.smoothstep(pond(x, z), 0.82, 1.14))
}
const colour = (x, z, y, steep) => {
  const dry = 0.5 + 0.5 * noise(x / 9 + 3, z / 9)
  const tone = new THREE.Color("#5f6b2c").lerp(new THREE.Color("#8a8440"), dry)
  if (y > 6) tone.lerp(new THREE.Color("#4d5a2c"), THREE.MathUtils.smoothstep(y, 6, 20) * 0.8)
  return tone.lerp(new THREE.Color("#7a6d52"), THREE.MathUtils.clamp(Math.max(steep * 1.6 - 0.7, 1.2 - lane(x, z) * 0.9), 0, 1))
}
const bare = (x, z) => Math.max(1 - THREE.MathUtils.smoothstep(lane(x, z), 0.7, 1.5), 1 - THREE.MathUtils.smoothstep(pond(x, z), 0.98, 1.1), Math.abs(x) < 6.4 && z > -5 && z < 5 ? 1 : 0)

function house(b, lite) {
  const random = seeded(3)
  const FLOOR = 0.62

  // The deck and the floor, on posts that stand in the water.
  for (let row = 0; row < 24; row++) b.box(12.4, 0.035, 0.112, { is: "deck", at: [0, FLOOR - 0.035, 2.16 + row * 0.122], edge: 0.004 })
  b.box(12, 0.05, 6.2, { is: "floor", at: [0, FLOOR - 0.05, -1], grain: "x" })
  for (const z of [-4, 1.9, 4.9]) b.box(12.4, 0.2, 0.14, { is: "beam", at: [0, FLOOR - 0.24, z] })
  for (const x of [-6, -3, 0, 3, 6]) for (const z of [2, 4.8]) b.cylinder(0.1, 2.2, { is: "beam", at: [x, FLOOR - 2.3, z] })
  for (const [x, w] of [[-6.1, 0.4], [6.1, 0.4]]) b.box(w, 0.7, 6.4, { is: "slab", at: [x, -0.12, -1] })
  b.box(12.4, 0.7, 0.4, { is: "slab", at: [0, -0.12, -4.1] })
  for (let step = 0; step < 3; step++) b.box(1.7, 0.16, 0.42, { is: "slab", at: [-6.9 - step * 0.4, 0.44 - step * 0.17, 3.4], turn: Math.PI / 2, edge: 0.02 })

  // The frame.
  const [TOP, posts] = [3.1, [-6, -3, 0, 3, 6]]
  for (const x of posts) for (const z of [-4, 2, 4.9]) b.box(0.16, TOP - FLOOR, 0.16, { is: "beam", at: [x, FLOOR, z], edge: 0.012 })
  for (const z of [-4, 2, 4.9]) b.box(13.6, 0.24, 0.17, { is: "beam", at: [0, TOP, z], edge: 0.012 })
  for (const x of posts) b.box(0.15, 0.22, 10.6, { is: "beam", at: [x, TOP + 0.24, 0.45], edge: 0.012 })

  // Walls of plaster, with a window at each end and a long one at the back.
  b.wall(12, TOP + 0.3 - FLOOR, 0.12, [{ at: 7.6, wide: 3.2, sill: 1, high: 1.1 }], { is: "plaster", at: [-6, FLOOR, -4] })
  for (const [x, turn] of [[-6, Math.PI / 2], [6, Math.PI / 2]]) b.wall(6, TOP + 0.3 - FLOOR, 0.12, [{ at: 2.1, wide: 1.8, sill: 0.75, high: 1.4 }], { is: "plaster", at: [x, FLOOR, 2], turn })
  const frame = (b, wide, high, across, down, options) => b.group(options, () => {
    for (const x of [-wide / 2, wide / 2]) b.box(0.05, high, 0.05, { is: "beam", at: [x, 0, 0] })
    for (const y of [0, high - 0.05]) b.box(wide, 0.05, 0.05, { is: "beam", at: [0, y, 0] })
    for (let x = 1; x < across; x++) b.box(0.022, high, 0.03, { is: "beam", at: [-wide / 2 + (wide * x) / across, 0, 0], edge: 0.003 })
    for (let y = 1; y < down; y++) b.box(wide, 0.022, 0.03, { is: "beam", at: [0, (high * y) / down, 0], edge: 0.003 })
    b.box(wide - 0.05, high - 0.05, 0.006, { is: "pane", at: [0, 0.025, 0], edge: 0 })
  })
  frame(b, 3.2, 1.1, 5, 2, { at: [3.2, FLOOR + 1, -4] })
  for (const x of [-6, 6]) frame(b, 1.8, 1.4, 3, 3, { at: [x, FLOOR + 0.75, -1], turn: Math.PI / 2 })
  // The front slides: the two screens in the middle stand open behind their neighbours, and open further.
  const frameOf = (part, x) => frame(part, 1.42, 2.4, 3, 5, { at: [x, 0, 0] })
  for (const x of [-5.25, -3.75, 3.75, 5.25]) frame(b, 1.42, 2.4, 3, 5, { at: [x, FLOOR, 2] })
  const screens = [-0.75, 0.75].map((x) => b.moving({ at: [0, FLOOR, 1.9] }, (part) => frameOf(part, x)))

  // The roof: shingles, course over course, on a slope that eases outward to the eaves.
  const slope = (u) => [TOP + 0.42 + 2.5 * (1 - u) ** 1.35, 0.45 + 6.1 * u]
  for (const side of [-1, 1]) {
    const courses = lite ? 15 : 22
    for (let row = 0; row < courses; row++) {
      const [[y0, z0], [y1, z1]] = [slope(row / courses), slope((row + 1) / courses)]
      const pitch = Math.atan2(y0 - y1, z1 - z0)
      for (let x = -7.4 + (row % 2) * 0.09; x < 7.4; x += 0.19) {
        const lift = 0.16 * (Math.abs(x) / 7.4) ** 4
        b.box(0.18, 0.02, Math.hypot(y0 - y1, z1 - z0) * 1.7, { is: "shingle", edge: 0, at: [x, (y0 + y1) / 2 + 0.03 + lift + random(0, 0.008), side * ((z0 + z1) / 2 - 0.45) + 0.45], turn: [side * (pitch - 0.05), 0, random(-0.02, 0.02)], tint: new THREE.Color("#ffffff").multiplyScalar(random(0.62, 1.25)) })
      }
    }
    b.skin([0, 0.33, 0.66, 1].map((u) => [-1, -0.5, 0, 0.5, 1].map((x) => [x * 7.35 * side, slope(u)[0], side * (slope(u)[1] - 0.45) + 0.45])), { is: "beam" })
    for (let x = -7; x <= 7; x += 0.7) {
      const [[y0, z0], [y1, z1]] = [slope(0.02), slope(0.99)]
      b.tube([0, 0.3, 0.6, 1].map((u) => { const [y, z] = slope(u * 0.98 + 0.01); return [x, y - 0.1, side * (z - 0.45) + 0.45] }), 0.045, { is: "beam", sides: 4, steps: 8 })
    }
  }
  b.box(14.9, 0.16, 0.34, { is: "beam", at: [0, slope(0)[0] + 0.02, 0.45], edge: 0.03 })
  for (const x of [-6, 6]) b.plate([[-4.4, 0], [4.9, 0], [3.2, 0.62], [1.6, 1.5], [0.25, 2.5], [-1.1, 1.5], [-2.7, 0.62]], 0.1, { is: "plaster", at: [x, TOP + 0.28, 0.7], turn: Math.PI / 2 })

  // Behind the counter: shelves of tins and pots.
  b.box(5.4, 0.92, 0.62, { is: "beam", at: [-2.6, FLOOR, -2.5] })
  b.box(5.6, 0.055, 0.78, { is: "oak", at: [-2.6, FLOOR + 0.92, -2.5], edge: 0.014 })
  for (let panel = 0; panel < 9; panel++) b.box(0.54, 0.7, 0.03, { is: "oak", at: [-5 + panel * 0.6, FLOOR + 0.12, -2.17], grain: "y", edge: 0.01 })
  for (let row = 0; row < 4; row++) {
    const y = FLOOR + 0.62 + row * 0.5
    b.box(5.6, 0.035, 0.3, { is: "oak", at: [-2.75, y, -3.78] })
    for (let x = -5.4; x < 0; x += random(0.2, 0.27)) {
      const pick = random()
      const at = [x, y + 0.035, -3.78 + random(-0.03, 0.03)]
      if (pick < 0.55) tin(b, at, random)
      else if (pick < 0.75) b.turned([[0, 0], [0.05, 0], [0.085, 0.06], [0.08, 0.13], [0.045, 0.17], [0.05, 0.19], [0, 0.19]], { is: pick < 0.65 ? "celadon" : "clay", at, sides: 24 })
      else if (pick < 0.92) cups(b, at, random)
    }
  }
  // On the counter: a kettle, scales, jars.
  kettle(b, [-1.1, FLOOR + 0.975, -2.5])
  for (const [x, is] of [[-3.1, "celadon"], [-3.42, "cream"], [-3.74, "clay"]]) b.turned([[0, 0], [0.1, 0], [0.125, 0.05], [0.125, 0.24], [0.1, 0.28], [0.1, 0.3], [0.112, 0.3], [0.112, 0.33], [0.02, 0.35], [0.026, 0.38], [0, 0.39]], { is, at: [x, FLOOR + 0.975, -2.52] })
  // Tables: a low one by the open front, two on the deck.
  setting(b, [1.5, FLOOR, 0.2], random)
  setting(b, [-3.4, FLOOR, 0.1], random)
  setting(b, [3.6, FLOOR, 3.5], random)
  setting(b, [-1.6, FLOOR, 3.5], random)
  // Paper lamps, each on its cord.
  const lamps = [[-4.2, -1.4, 0.9], [-1.6, -1.2, 1.15], [1.6, -0.6, 0.95], [4.2, -1.2, 1.2]].map(([x, z, low]) => b.moving({ at: [x, TOP + 1.8, z] }, (part) => lampAt(part, low + 1.6)))
  return { screens, lamps }
}

function tin(b, [x, y, z], random) {
  const [r, h] = [random(0.06, 0.08), random(0.16, 0.24)]
  b.turned([[0, 0], [r, 0], [r, h], [r + 0.003, h], [r + 0.003, h + 0.03], [r - 0.004, h + 0.036], [0, h + 0.036]], { is: "tin", at: [x, y, z], edge: 0.003, sides: 20, tint: random() < 0.4 ? "#ffb95e" : random() < 0.5 ? "#ffffff" : "#c4f0cf" })
  b.turned([[r + 0.0012, h * 0.28], [r + 0.0012, h * 0.74]], { is: "label", at: [x, y, z], sides: 20 })
}
function cups(b, [x, y, z], random) {
  for (let index = 0; index < 2; index++) cup(b, [x, y + index * 0.032, z], random() < 0.5 ? "celadon" : "cream", { sides: 18, fine: 2 })
}
function cup(b, at, is, { full, ...own } = {}) {
  b.turned([[0, 0], [0.018, 0], [0.0185, 0.005], [0.024, 0.009], [0.035, 0.022], [0.041, 0.055], [0.0395, 0.0565], [0.038, 0.055], [0.032, 0.024], [0.02, 0.013], [0, 0.011]], { is, at, flowing: true, ...own })
  if (full) b.turned([[0, 0.044], [0.0385, 0.044]], { is: "tea", at, edge: 0 })
}
function kettle(b, [x, y, z]) {
  b.group({ at: [x, y, z] }, () => {
    b.turned([[0, 0], [0.1, 0], [0.13, 0.04], [0.135, 0.09], [0.112, 0.142], [0.055, 0.168]], { is: "iron", flowing: true })
    b.turned([[0.056, 0.166], [0.05, 0.178], [0.02, 0.194], [0.013, 0.204], [0.019, 0.216], [0, 0.226]], { is: "iron", flowing: true })
    b.tube([[0.11, 0.07, 0], [0.17, 0.1, 0], [0.2, 0.15, 0], [0.215, 0.165, 0]], (u) => 0.02 - 0.009 * u, { is: "iron" })
    b.tube([[-0.1, 0.13, 0], [-0.1, 0.24, 0], [0, 0.3, 0], [0.1, 0.24, 0], [0.1, 0.13, 0]], 0.008, { is: "brass" })
  })
}
function pot(b, at, is) {
  b.group({ at }, () => {
    b.turned([[0, 0], [0.045, 0]], { is, edge: 0 })
    b.turned([[0.045, 0], [0.05, 0.005], [0.076, 0.03], [0.084, 0.06], [0.072, 0.092], [0.046, 0.108], [0.044, 0.115]], { is, flowing: true })
    b.turned([[0.042, 0.112], [0.036, 0.121], [0.018, 0.129], [0.007, 0.132], [0.012, 0.142], [0.008, 0.15], [0, 0.152]], { is, flowing: true })
    b.tube([[0.07, 0.05, 0], [0.105, 0.064, 0], [0.122, 0.092, 0], [0.138, 0.108, 0]], (u) => 0.017 - 0.009 * u, { is })
    b.tube([[-0.068, 0.09, 0], [-0.115, 0.1, 0], [-0.13, 0.066, 0], [-0.105, 0.034, 0], [-0.074, 0.04, 0]], 0.0075, { is })
  })
}
// A low table with a pot and cups on it, and a cushion at each side.
function setting(b, at, random) {
  b.group({ at, turn: random(-0.12, 0.12) }, () => {
    b.box(1.15, 0.045, 0.72, { is: "oak", at: [0, 0.34, 0], edge: 0.012 })
    for (const x of [-0.48, 0.48]) for (const z of [-0.27, 0.27]) b.box(0.055, 0.34, 0.055, { is: "oak", at: [x, 0, z], edge: 0.008 })
    b.box(0.42, 0.012, 0.27, { is: "beam", at: [0.04, 0.385, 0], edge: 0.005 })
    pot(b, [0.06, 0.397, 0.01], random() < 0.5 ? "celadon" : "clay")
    cup(b, [-0.09, 0.397, 0.06], "cream", { full: true })
    cup(b, [0.33, 0.385, 0.16], "cream", { full: true })
    cup(b, [-0.31, 0.385, -0.12], "cream", { full: true })
    for (const [x, is] of [[-0.95, "linen"], [0.95, "ochre"]]) {
      const pad = new THREE.SphereGeometry(1, 32, 20)
      const { position } = pad.attributes
      const bend = (value) => Math.sign(value) * Math.abs(value) ** 0.42
      for (let index = 0; index < position.count; index++) position.setXYZ(index, bend(position.getX(index)) * 0.29, 0.06 + Math.abs(position.getY(index)) ** 0.7 * Math.sign(position.getY(index)) * 0.06, bend(position.getZ(index)) * 0.29)
      pad.computeVertexNormals()
      b.add(pad, { is, at: [x, 0, 0], turn: random(-0.2, 0.2) })
    }
  })
}
// A lamp hangs from its own origin, so that it swings about its nail. Its light is in the middle of it, comes through
// its paper, and swings with it.
function lampAt(b, low) {
  b.tube([[0, 0, 0], [0, 0.44 - low, 0]], 0.006, { is: "iron", sides: 5, steps: 2 })
  b.turned([[0.1, 0], [0.2, 0.1], [0.235, 0.22], [0.2, 0.34], [0.1, 0.44]], { is: "paper", at: [0, -low, 0], edge: 0.02 })
  for (let ring = 1; ring < 8; ring++) b.turned([[0.1 + 0.137 * Math.sin((ring / 8) * Math.PI) ** 0.8, 0], [0.104 + 0.137 * Math.sin((ring / 8) * Math.PI) ** 0.8, 0.003]], { is: "oak", at: [0, ring * 0.055 - low, 0], edge: 0 })
  b.ball(0.06, { is: "lamp", at: [0, 0.16 - low, 0] })
  b.keep(new THREE.PointLight("#ffcd94", 5, 9, 2)).position.y = 0.22 - low
}

export default async function createWorld({ lite, renderer }) {
  const group = new THREE.Group()
  const random = seeded(11)
  const b = builder(createStuff(PALETTE, { lite }))
  const { screens, lamps } = house(b, lite)
  group.add(b.done())

  const land = createLand({ height, colour, bare, size: 700, fine: lite ? 0.44 : 0.32, count: lite ? 200 : 280 })
  group.add(land)
  const water = createWater(new THREE.PlaneGeometry(34, 24), { deep: "#1d2c22", lite })
  water.mesh.rotation.x = -Math.PI / 2
  water.mesh.position.set(POND.at[0], -0.1, POND.at[1])
  group.add(water.mesh)

  // Where grass and trees may stand.
  const free = (x, z) => lane(x, z) > 1.3 && pond(x, z) > 1.12 && !(Math.abs(x) < 6.5 && z > -4.6 && z < 5.2)
  const grass = createGrass({ height, colour, about: [-3, 9], reach: 40, count: lite ? 8000 : 42000, grows: (x, z) => (free(x, z) ? 0.65 + 0.5 * noise(x / 4, z / 4) : 0) })
  grass.userData.fine = true
  group.add(grass)

  const [bark, leaves] = [barkMaterial(), leafMaterial()]
  // Four sorts: two that are seen near to, and the same two with fewer and larger leaves for the woods behind.
  const woods = [
    { seed: 2, high: 8.5, spread: 0.85, size: 0.95, cards: lite ? 800 : 1700, tints: ["#8f9a33", "#a88a2c", "#6f8a35"], spots: [[-10.5, -4, 1], [9.5, -3, 1.05], [-19, 5, 1.1], [18.5, 18, 0.8]] },
    { seed: 9, high: 11, spread: 0.6, size: 1.15, cards: lite ? 700 : 1400, tints: ["#5f7a36", "#7d8a37", "#4f6d33"], spots: [[3, -13, 1], [-5, -15, 1.15], [14, -11, 0.95], [-17, -10, 1], [22, 2, 0.9]] },
    { seed: 2, high: 8.5, spread: 0.85, size: 1.7, cards: 260, forks: 2, plain: true, tints: ["#8f9a33", "#a88a2c", "#6f8a35"], spots: [], far: true },
    { seed: 9, high: 11, spread: 0.6, size: 2, cards: 240, forks: 2, plain: true, tints: ["#5f7a36", "#7d8a37", "#4f6d33"], spots: [], far: true },
  ]
  for (let index = 0; index < (lite ? 120 : 320); index++) {
    const [turn, far] = [random(0, 6.28), random(34, 210)]
    const [x, z] = [Math.cos(turn) * far, Math.sin(turn) * far]
    if (lane(x, z) > 5 && noise(x / 40, z / 40) > -0.15) woods[2 + (index % 2)].spots.push([x, z, random(0.8, 1.4)])
  }
  for (const { tints, spots, far, ...shape } of woods) {
    const { wood, leaves: crown } = tree(shape)
    const placed = spots.map(([x, z, scale], index) => ({ at: [x, height(x, z) - 0.1, z], scale, turn: random(0, 6.28), tint: tints[index % tints.length] }))
    for (const plant of [planted(wood, bark, placed.map((spot) => ({ ...spot, tint: "#ffffff" }))), planted(crown, leaves, placed)]) {
      plant.userData.fine = far
      group.add(plant)
    }
  }
  const reed = blown(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), "0.03 * position.y * position.y")
  const beds = []
  for (let tries = 0; beds.length < (lite ? 160 : 420) && tries < 9000; tries++) {
    const [x, z] = [random(-16, 20), random(2, 27)]
    const edge = pond(x, z)
    if (edge > 0.86 && edge < 1.05 && noise(x / 3, z / 3) > -0.1 && !(Math.abs(x) < 7 && z < 7.5)) beds.push({ at: [x, -0.25, z], turn: random(0, 6.28), scale: random(0.6, 1.25), tint: random() < 0.5 ? "#a8ad55" : "#8b9a4a" })
  }
  const bed = planted(reeds({ seed: 3 }), reed, beds)
  bed.userData.fine = true
  group.add(bed)

  const rock = createStuff({ rock: { is: "rock", color: "#8d8778" } }).rock
  const set = []
  for (let tries = 0; set.length < 46 && tries < 4000; tries++) {
    const [x, z] = [random(-15, 19), random(1, 26)]
    const edge = pond(x, z)
    if (edge > 0.93 && edge < 1.12 && !(Math.abs(x) < 7 && z < 7)) set.push({ at: [x, height(x, z) + 0.03, z], turn: random(0, 6.28), scale: random(0.12, 0.62) })
  }
  group.add(planted(boulder(3, 10), rock, set, { far: boulder(3, 4), near: 14, parts: 3 }))

  // Leaves come down across the pond; the pot by the front steams.
  const falling = createDrift("leaf", { min: [-14, 0, 5], max: [16, 9, 24], count: lite ? 60 : 150 })
  const steam = createSteam({ at: [1.41, 1.06, 0.262], tall: 0.24, wide: 0.13, color: "#fff3e0", strength: 0.2 })
  group.add(falling.mesh, steam.mesh)

  // The screens slide as the visitor comes across the deck.
  const apart = (t) => 1.45 * THREE.MathUtils.smoothstep(t, 0.35, 1.15)
  let was = 0
  // A lantern the mouse brushes past is set swinging.
  const swings = lamps.map(() => spring({ rate: 0.55, loss: 0.07 }))
  let touched = -1
  await drawPatterns(renderer, lite)
  return {
    group,
    place: { min: [-6.6, 0.2, -4.6], max: [6.6, 6, 5.6], cells: [9, 4, 7], eye: [0.4, 1.9, 0.4] },
    reach: 44,
    step({ time, delta, t, camera, ride }) {
      for (const clock of [WIND, water.time, falling.time, steam.time]) clock.value = time
      screens.forEach((screen, index) => (screen.position.x = (index ? 1 : -1) * apart(t)))
      water.mesh.visible = t < 1.7 || t > 3.3 // (A mirror draws the whole place a second time, seen or not: it is put out indoors.)
      const now = t > 0.6 ? under(lamps, { camera, ride }) : -1
      if (now >= 0 && now !== touched) swings[now].push(0.13)
      touched = now
      lamps.forEach((lamp, index) => lamp.rotation.set(0.014 * Math.sin(time * 1.1 + index * 2), 0, 0.02 * Math.sin(time * 0.9 + index * 1.3) + swings[index].step(delta)))
    },
    // While they slide, the shadows are drawn again.
    stirs: (t) => apart(t) !== was && ((was = apart(t)), true),
  }
}
```

**`app/layout.js`**

```js
import { Fraunces, Figtree } from "next/font/google"
import Link from "next/link"
import Stage from "@/components/journey/Stage"
import "@/components/journey/journey.css"
import "./globals.css"

const display = Fraunces({ subsets: ["latin"], variable: "--display", axes: ["opsz", "SOFT"] })
const text = Figtree({ subsets: ["latin"], variable: "--text" })

export const metadata = {
  title: "Hollow Lane Tea House",
  description: "A small tea house by a pond. Come up the lane, take a seat by the water, and stay for a pot.",
}
export const viewport = { themeColor: "#2a2f22" }

export default function Layout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${text.variable}`}>
      <body>
        <Stage />
        <header className="site-header">
          <Link href="/#top" className="site-name">Hollow Lane</Link>
          <Link href="/#visit" className="site-book">Plan a visit</Link>
        </header>
        {children}
        <footer className="site-footer">
          <p>Hollow Lane, on the mill pond</p>
          <p>Wednesday to Sunday, ten until dusk</p>
          <a href="mailto:table@example.com">table@example.com</a>
        </footer>
      </body>
    </html>
  )
}
```

**`app/globals.css`**

```css
:root {
  --ink: #fff8ea;
  --ground: #232a20;
  --shade: rgb(16 22 14 / 0.65);
  --leaf: #dfe8a8;
  --edge: clamp(1.25rem, 5vw, 5rem);
}
* { box-sizing: border-box; }
html { background: var(--ground); color: var(--ink); scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
body { margin: 0; isolation: isolate; font: 400 1.0625rem/1.6 var(--text), sans-serif; }
h1, h2 { margin: 0 0 1rem; font-family: var(--display), serif; font-weight: 420; font-variation-settings: "SOFT" 60; letter-spacing: -0.015em; line-height: 1.02; text-wrap: balance; }
h1 { font-size: clamp(2.9rem, min(7.4vw, 13.5vh), 6.6rem); }
h2 { font-size: clamp(2rem, min(4.2vw, 8.4vh), 3.5rem); }
p { margin: 0 0 1.25rem; max-width: 34ch; text-wrap: pretty; }
h1 + p { font-size: 1.2rem; }
a { color: inherit; }
.site-header { position: fixed; z-index: 2; inset: 0 0 auto; display: flex; justify-content: space-between; align-items: center; padding: 1.1rem var(--edge); }
.site-name { font: 500 1.35rem/1 var(--display), serif; text-decoration: none; }
.site-book, .button { padding: 0.7rem 1.2rem; border-radius: 2rem; background: var(--leaf); color: #26301c; font-weight: 600; font-size: 1rem; line-height: 1.1; text-decoration: none; transition: background 0.2s; }
.site-book:hover, .button:hover { background: #f2f7cd; }
/* After the last beat, whose words go up with the page to make room for it: so it is one slim line on a phone held on its side. */
.site-footer { position: relative; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.2rem 2rem; padding: 1.4rem var(--edge) 1.5rem; background: var(--ground); font-size: 1rem; }
.site-footer p { margin: 0; max-width: none; }
@media (max-height: 520px) { .site-footer { padding-block: 0.5rem; } }
:focus-visible { outline: 2px solid var(--leaf); outline-offset: 3px; }
/* One sweep of a brush under a phrase, drawn once its words are up. */
.brushed { position: relative; white-space: nowrap; }
.brushed::after { content: ""; position: absolute; z-index: -1; inset: 72% -0.12em -0.12em; background: var(--leaf); opacity: 0.85; mask: url("/brush.svg") center / 100% 100%; clip-path: inset(0 100% 0 0); }
[data-words="up"] .brushed::after { clip-path: inset(0); transition: clip-path 0.7s 0.55s cubic-bezier(0.3, 0.6, 0.2, 1); }
[data-phase="flat"] .brushed::after { clip-path: none; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
```

**`app/not-found.js`**

```js
"use client"

// A wrong address: a view of the world, what has happened, and the way home.
import Link from "next/link"
import Journey from "@/components/journey/Journey"
import { key } from "@/components/journey/rail"

const journey = {
  beats: [
    {
      name: "lost",
      words: (
        <>
          <h1>The lane stops here</h1>
          <p>The page has moved, or there is a slip in its address.</p>
          <Link className="button" href="/">Back to the pond</Link>
        </>
      ),
    },
  ],
  camera: [key(0.5, [-15, 1.5, 21], [-4.4, 3.1, -2], 40)],
  focus: () => ({ at: [-1.5, 2.4, 0] }),
}

export default function NotFound() {
  return <Journey journey={journey} />
}
```

`app/page.js` is one line: `export { default } from "@/components/journey/Home"`.
