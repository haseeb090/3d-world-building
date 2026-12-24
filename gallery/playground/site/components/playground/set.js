// The playground's studio as plain numbers, and the small store the page and the scene share: the
// page says which product stands on which paper, Studio.js draws it. No browser and no three.js
// here, so the test loads it in Node.
import { contrast, mix } from "../journey/theme.js"
import { SHAPES } from "../journey/world/shapes.js"

// A roll of backdrop paper for every hue (degrees), as a photographer's shelf has them: full and
// deep, and the reds and oranges deeper still, since those turn to skin and salmon in the light.
const ROLLS = [
  [0, "#9c2a22"], [18, "#a83c1a"], [32, "#bf5f12"], [42, "#d98d10"], [50, "#e9ae0c"], [60, "#dfc018"], [78, "#a5ad22"],
  [100, "#5f9a35"], [140, "#2f8553"], [165, "#268a75"], [185, "#1c7f8f"], [205, "#2676b0"], [222, "#2b5fb0"], [240, "#3a4ba6"],
  [265, "#51409a"], [290, "#6a3488"], [320, "#872c68"], [345, "#97283f"], [360, "#9c2a22"],
]
const GREY = "#8d9396"

export const INK = { dark: "#15191b", light: "#f6f4ee" }
export const inkOn = (paper) => (contrast(INK.dark, paper) >= contrast(INK.light, paper) ? "dark" : "light")

export const toHex = (rgb) => "#" + rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")

export function hueOf(r, g, b) {
  const high = Math.max(r, g, b)
  const span = high - Math.min(r, g, b) || 1
  const hue = high === r ? (g - b) / span : high === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return (hue * 60 + 360) % 360
}

// The paper the label's leading colour asks for: the roll of its hue, deeper for a dark label. A
// picture of greys gets a grey one.
export function paperOf(rgb) {
  if (!rgb) return GREY
  const hue = hueOf(...rgb)
  const next = ROLLS.findIndex(([at]) => at >= hue) || 1
  const [[from, one], [to, other]] = [ROLLS[next - 1], ROLLS[next]]
  return readable(mix(mix(one, other, (hue - from) / (to - from)), "#000000", 0.4 * (1 - Math.max(...rgb) / 255)))
}

// A paper on which one of the two inks reads at five to one or more, in the studio's uneven light:
// a middle tone is taken a little lighter or darker until it does.
export const READS = 5
export function readable(paper) {
  const way = inkOn(paper) === "dark" ? "#ffffff" : "#000000"
  let shade = paper
  for (let step = 1; step <= 20 && contrast(INK[inkOn(shade)], shade) < READS; step++) shade = mix(paper, way, step * 0.03)
  return shade
}

export const STAGES = [
  { id: "label", name: "From the label" },
  { id: "paper", name: "Paper white", paper: "#e9e8e3" },
  { id: "sky", name: "Sky", paper: "#62a9dc" },
  { id: "sage", name: "Sage", paper: "#94ac8b" },
  { id: "night", name: "Night", paper: "#0b0e10", pool: "#1b6470" },
  { id: "own", name: "Your colour" },
]

// What the studio is hung with: the paper's colour, whether the lights are down, the ink the page
// is set in, and at night the colour of the light on the wall.
export function stageOf(id, { lead = null, own = "#3d6fb8" } = {}) {
  const stage = STAGES.find((item) => item.id === id)
  const paper = stage.paper || (stage.id === "own" ? readable(own) : paperOf(lead))
  return { id: stage.id, paper, night: Boolean(stage.pool), ink: inkOn(paper), pool: stage.pool || paper }
}

// How each form stands in the studio: its height in metres (a metre at the most, high or wide), how
// wide it is as it turns, the way it rests, how it moves of its own (`spin` round, `rock` to and
// fro, for what has one good side), where it is seen from, how far its middle lies `aside` of its foot,
// and how much of the softboxes it is given (`shine`): a wide flat face shows little but the lamp in it.
const STANDS = {
  can: { turn: -0.12, spin: 0.22 },
  bottle: { turn: -0.12, spin: 0.22 },
  jar: { turn: -0.12, spin: 0.22 },
  tube: { turn: -0.2, spin: 0.22 },
  pouch: { turn: -0.3, spin: 0.2 },
  card: { turn: -0.36, spin: 0.2, eye: [0, 0.86, 3.4], shine: 0.6 },
  box: { turn: -0.55, spin: 0.2, eye: [0, 1.05, 3.5], shine: 0.4 },
  // Glass is turned from the key light, or its screen shows nothing but the lamp.
  phone: { turn: 0.44, rock: 0.24, shine: 0.75 },
  tablet: { turn: 0.4, rock: 0.22, shine: 0.75 },
  laptop: { turn: 0.42, rock: 0.2, shine: 0.75, open: 1, eye: [0, 1.15, 3.4], wide: 1.14, aside: -0.09 },
}
export function standOf(form) {
  const [w, h, d] = SHAPES[form].size
  const height = Math.min(1, h / w)
  const { wide = 1, ...stand } = STANDS[form]
  return { eye: [0, 0.74, 3.5], aside: 0, shine: 1, ...stand, height, width: Math.hypot(w, d * 0.8) * (height / h) * wide }
}

// The store. `product` is what the page asks for (world/Products.js words, a `key` that changes with it,
// and `drops`, the labels dropped so far: one more, and it is laid on in sight); `shown` is the form
// that stands there now.
const now = { product: null, shown: null, stage: stageOf("label") }
const watchers = new Set()
export const getSet = () => now
export function setSet(next) {
  Object.assign(now, next)
  watchers.forEach((watcher) => watcher())
}
export function watchSet(watcher) {
  watchers.add(watcher)
  return () => watchers.delete(watcher)
}
